-- Edit an existing invoice (customer data + items) atomically, server-side.
-- Reverses the old effects (stock, customer totals/balance, auto waste logs) and re-applies the new ones.
CREATE OR REPLACE FUNCTION public.update_invoice(
  p_invoice_id     text,
  p_customer_id    uuid,
  p_customer_name  text,
  p_customer_type  text,
  p_customer_phone text,
  p_discount       numeric,
  p_tax            numeric,
  p_items          jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv      public.invoices%ROWTYPE;
  v_old_sales numeric;
  v_item     jsonb;
  v_qty      numeric;
  v_price    numeric;
  v_mtype    text;
  v_line     numeric;
  v_pid      bigint;
  v_pname    text;
  v_subtotal numeric := 0;
  v_disc     numeric;
  v_tax      numeric;
  v_total    numeric;
  v_paid     numeric;
  v_rem      numeric;
  v_status   text;
BEGIN
  IF auth.uid() IS NULL OR public.get_user_role() NOT IN ('admin', 'sales') THEN
    RAISE EXCEPTION 'غير مصرح لك بتعديل الفواتير';
  END IF;

  SELECT * INTO v_inv FROM public.invoices WHERE id = p_invoice_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'الفاتورة غير موجودة'; END IF;
  IF v_inv.status = 'refunded' THEN RAISE EXCEPTION 'لا يمكن تعديل فاتورة مرتجعة'; END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'يجب أن تحتوي الفاتورة على منتج واحد على الأقل';
  END IF;

  -- 1) Reverse old effects
  SELECT COALESCE(SUM(total), 0) INTO v_old_sales
    FROM public.invoice_items WHERE invoice_id = p_invoice_id AND movement_type = 'sale';

  -- deleting auto-created waste logs restores their stock via trigger
  DELETE FROM public.waste_logs WHERE notes = 'مسجل تلقائياً من الفاتورة رقم: ' || p_invoice_id;
  -- deleting sale items restores their stock via trigger
  DELETE FROM public.invoice_items WHERE invoice_id = p_invoice_id;

  IF v_inv.customer_id IS NOT NULL THEN
    UPDATE public.customers
       SET total_purchases = GREATEST(0, COALESCE(total_purchases, 0) - v_old_sales),
           balance         = GREATEST(0, COALESCE(balance, 0) - COALESCE(v_inv.remaining, 0))
     WHERE id = v_inv.customer_id;
  END IF;

  -- 2) New customer data on the invoice (must be set before inserting items: the item trigger reads it)
  UPDATE public.invoices
     SET customer_id    = p_customer_id,
         customer_name  = COALESCE(NULLIF(trim(p_customer_name), ''), 'عميل نقدي'),
         customer_type  = COALESCE(NULLIF(p_customer_type, ''), v_inv.customer_type),
         customer_phone = COALESCE(p_customer_phone, '')
   WHERE id = p_invoice_id;

  -- 3) New items (triggers adjust stock / waste logs / customer total_purchases)
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_pid   := (v_item->>'product_id')::bigint;
    v_qty   := (v_item->>'qty')::numeric;
    v_price := COALESCE((v_item->>'price')::numeric, 0);
    v_mtype := COALESCE(NULLIF(v_item->>'movement_type', ''), 'sale');

    IF v_qty IS NULL OR v_qty <= 0 THEN RAISE EXCEPTION 'الكمية يجب أن تكون أكبر من صفر'; END IF;
    IF v_price < 0 THEN RAISE EXCEPTION 'السعر غير صالح'; END IF;
    IF v_mtype NOT IN ('sale', 'gift', 'waste') THEN RAISE EXCEPTION 'نوع الحركة غير صالح'; END IF;

    SELECT name INTO v_pname FROM public.products WHERE id = v_pid;
    IF NOT FOUND THEN RAISE EXCEPTION 'منتج غير موجود (%)', v_pid; END IF;

    v_line := CASE WHEN v_mtype = 'sale' THEN round(v_qty * v_price, 2) ELSE 0 END;
    v_subtotal := v_subtotal + v_line;

    INSERT INTO public.invoice_items (invoice_id, product_id, name, qty, price, total, movement_type)
    VALUES (p_invoice_id, v_pid, COALESCE(NULLIF(v_item->>'name', ''), v_pname),
            v_qty, CASE WHEN v_mtype = 'sale' THEN v_price ELSE 0 END, v_line, v_mtype);
  END LOOP;

  IF EXISTS (
    SELECT 1 FROM public.products p
     WHERE p.id IN (SELECT (e->>'product_id')::bigint FROM jsonb_array_elements(p_items) e)
       AND p.stock < 0
  ) THEN
    RAISE EXCEPTION 'الكمية المطلوبة أكبر من المخزون المتاح';
  END IF;

  -- 4) Totals & payment
  v_disc  := GREATEST(COALESCE(p_discount, 0), 0);
  v_tax   := GREATEST(COALESCE(p_tax, 0), 0);
  v_total := GREATEST(round(v_subtotal - v_disc + ((v_subtotal - v_disc) * v_tax / 100), 2), 0);

  IF COALESCE(v_inv.remaining, 0) > 0 OR v_inv.payment_method = 'deferred' THEN
    v_paid := LEAST(COALESCE(v_inv.paid, 0), v_total);
    v_rem  := v_total - v_paid;
  ELSE
    v_paid := v_total;
    v_rem  := 0;
  END IF;

  IF v_rem > 0 AND p_customer_id IS NULL THEN
    RAISE EXCEPTION 'اختر العميل للفاتورة الآجلة';
  END IF;

  v_status := CASE WHEN v_rem = 0 THEN 'paid' WHEN v_paid = 0 THEN 'deferred' ELSE 'partial' END;

  UPDATE public.invoices
     SET subtotal = v_subtotal, discount = v_disc, tax = v_tax,
         total = v_total, paid = v_paid, remaining = v_rem, status = v_status
   WHERE id = p_invoice_id;

  IF p_customer_id IS NOT NULL AND v_rem > 0 THEN
    UPDATE public.customers SET balance = COALESCE(balance, 0) + v_rem WHERE id = p_customer_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.update_invoice(text, uuid, text, text, text, numeric, numeric, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_invoice(text, uuid, text, text, text, numeric, numeric, jsonb) TO authenticated;
