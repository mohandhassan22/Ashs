-- Atomic invoice refund, runs server-side so the frontend never needs the service_role key.
CREATE OR REPLACE FUNCTION public.refund_invoice(p_invoice_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv public.invoices%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR public.get_user_role() NOT IN ('admin', 'sales') THEN
    RAISE EXCEPTION 'غير مصرح لك بإرجاع الفواتير';
  END IF;

  SELECT * INTO v_inv FROM public.invoices WHERE id = p_invoice_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'الفاتورة غير موجودة';
  END IF;
  IF v_inv.status = 'refunded' THEN
    RAISE EXCEPTION 'الفاتورة مرتجعة بالفعل';
  END IF;

  UPDATE public.invoices SET status = 'refunded', remaining = 0 WHERE id = p_invoice_id;

  UPDATE public.products p
     SET stock = COALESCE(p.stock, 0) + i.q
    FROM (SELECT product_id, SUM(qty) AS q
            FROM public.invoice_items WHERE invoice_id = p_invoice_id
           GROUP BY product_id) i
   WHERE p.id = i.product_id;

  IF v_inv.customer_id IS NOT NULL THEN
    UPDATE public.customers
       SET balance = GREATEST(0, COALESCE(balance, 0) - COALESCE(v_inv.remaining, 0)),
           total_purchases = GREATEST(0, COALESCE(total_purchases, 0) - COALESCE(v_inv.total, 0))
     WHERE id = v_inv.customer_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.refund_invoice(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.refund_invoice(text) TO authenticated;
