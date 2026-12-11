# تفعيل النسخ الاحتياطي التلقائي على Google Sheets

1. Google Cloud: أنشئ Service Account وفعّل Google Sheets API و Drive API، ثم أنشئ مفتاح JSON.
2. في Supabase > Edge Functions > Secrets أضف:
   - GOOGLE_SERVICE_ACCOUNT_EMAIL = client_email من ملف JSON
   - GOOGLE_PRIVATE_KEY = private_key من ملف JSON
   - WEBHOOK_SECRET = كلمة سر عشوائية طويلة
3. انشر الدالة: `supabase functions deploy sync-google-sheets --no-verify-jwt`
4. شغّل `database_webhooks.sql` في SQL Editor بعد استبدال PROJECT-ID و WEBHOOK-SECRET.
5. من التطبيق: الإعدادات > النسخ الاحتياطي، اكتب الإيميل واضغط "تفعيل". هيتعمل الشيت ويتشارك معاك.
