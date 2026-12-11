-- ============================================================
-- المزامنة التلقائية مع Google Sheets (تشغّل مرة واحدة في SQL Editor)
-- استبدل القيم الثلاث بين الأقواس قبل التشغيل، ولا ترفع الملف بعد التعبئة.
--   [PROJECT-ID]      -> معرّف مشروع Supabase
--   [WEBHOOK-SECRET]  -> أي كلمة سر طويلة عشوائية (نفس القيمة في secrets الدالة)
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE OR REPLACE FUNCTION public.trigger_google_sheets_sync()
RETURNS trigger AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://[PROJECT-ID].supabase.co/functions/v1/sync-google-sheets',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', '[WEBHOOK-SECRET]'
    ),
    body := jsonb_build_object(
      'table', TG_TABLE_NAME,
      'type', TG_OP,
      'record', to_jsonb(NEW)
    )
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- لا تُفشل عملية البيع/الحفظ لو المزامنة فشلت
  RAISE WARNING 'google sheets sync failed: %', SQLERRM;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_product_change_sync
  AFTER INSERT OR UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.trigger_google_sheets_sync();

CREATE OR REPLACE TRIGGER on_customer_change_sync
  AFTER INSERT OR UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.trigger_google_sheets_sync();

CREATE OR REPLACE TRIGGER on_invoice_change_sync
  AFTER INSERT OR UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.trigger_google_sheets_sync();
