-- Installment payments for deferred invoices (no fixed schedule).
-- Run this once in the Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.invoice_payments (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  invoice_id text NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  payment_method text,
  note text,
  paid_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS invoice_payments_invoice_idx ON public.invoice_payments(invoice_id);

ALTER TABLE public.invoice_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated to view invoice payments" ON public.invoice_payments;
CREATE POLICY "Allow authenticated to view invoice payments" ON public.invoice_payments
  FOR SELECT TO authenticated USING (true);
-- No direct INSERT/UPDATE/DELETE policies: payments are written only through record_invoice_payment().

-- Records one payment atomically: updates the invoice (paid / remaining / status),
-- reduces the customer's balance, and logs the payment.
CREATE OR REPLACE FUNCTION public.record_invoice_payment(
  p_invoice_id text,
  p_amount     numeric,
  p_method     text DEFAULT 'cash',
  p_note       text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv    public.invoices%ROWTYPE;
  v_amount numeric;
  v_paid   numeric;
  v_rem    numeric;
  v_status text;
BEGIN
  IF auth.uid() IS NULL OR public.get_user_role() NOT IN ('admin', 'sales') THEN
    RAISE EXCEPTION 'غير مصرح لك بتسجيل الدفعات';
  END IF;

  v_amount := round(COALESCE(p_amount, 0), 2);
  IF v_amount <= 0 THEN RAISE EXCEPTION 'المبلغ يجب أن يكون أكبر من صفر'; END IF;

  SELECT * INTO v_inv FROM public.invoices WHERE id = p_invoice_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'الفاتورة غير موجودة'; END IF;
  IF v_inv.status = 'refunded' THEN RAISE EXCEPTION 'لا يمكن تسجيل دفعة على فاتورة مرتجعة'; END IF;
  IF COALESCE(v_inv.remaining, 0) <= 0 THEN RAISE EXCEPTION 'الفاتورة مسددة بالكامل'; END IF;
  IF v_amount > round(v_inv.remaining, 2) THEN
    RAISE EXCEPTION 'المبلغ أكبر من المتبقي على الفاتورة (%)', round(v_inv.remaining, 2);
  END IF;

  v_paid := round(COALESCE(v_inv.paid, 0) + v_amount, 2);
  v_rem  := round(v_inv.remaining - v_amount, 2);
  v_status := CASE WHEN v_rem <= 0 THEN 'paid' ELSE 'partial' END;

  UPDATE public.invoices
     SET paid = v_paid, remaining = v_rem, status = v_status
   WHERE id = p_invoice_id;

  IF v_inv.customer_id IS NOT NULL THEN
    UPDATE public.customers
       SET balance = GREATEST(0, COALESCE(balance, 0) - v_amount)
     WHERE id = v_inv.customer_id;
  END IF;

  INSERT INTO public.invoice_payments (invoice_id, customer_id, amount, payment_method, note, created_by)
  VALUES (p_invoice_id, v_inv.customer_id, v_amount, COALESCE(NULLIF(p_method, ''), 'cash'), NULLIF(trim(p_note), ''), auth.uid());

  RETURN jsonb_build_object('paid', v_paid, 'remaining', v_rem, 'status', v_status);
END;
$$;

REVOKE ALL ON FUNCTION public.record_invoice_payment(text, numeric, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_invoice_payment(text, numeric, text, text) TO authenticated;
