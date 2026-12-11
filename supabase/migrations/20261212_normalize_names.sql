-- Prevent duplicate-looking customers caused by stray spaces in names.
-- Trims and collapses whitespace in customers.name and invoices.customer_name on every insert/update.
CREATE OR REPLACE FUNCTION public.normalize_name_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_TABLE_NAME = 'customers' THEN
    NEW.name := btrim(regexp_replace(COALESCE(NEW.name, ''), '\s+', ' ', 'g'));
  ELSIF TG_TABLE_NAME = 'invoices' THEN
    NEW.customer_name := btrim(regexp_replace(COALESCE(NEW.customer_name, ''), '\s+', ' ', 'g'));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS a_normalize_customer_name ON public.customers;
CREATE TRIGGER a_normalize_customer_name
  BEFORE INSERT OR UPDATE OF name ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.normalize_name_columns();

DROP TRIGGER IF EXISTS a_normalize_invoice_customer_name ON public.invoices;
CREATE TRIGGER a_normalize_invoice_customer_name
  BEFORE INSERT OR UPDATE OF customer_name ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.normalize_name_columns();

-- One-time cleanup of existing rows
UPDATE public.customers SET name = btrim(regexp_replace(name, '\s+', ' ', 'g')) WHERE name IS DISTINCT FROM btrim(regexp_replace(name, '\s+', ' ', 'g'));
UPDATE public.invoices  SET customer_name = btrim(regexp_replace(customer_name, '\s+', ' ', 'g')) WHERE customer_name IS DISTINCT FROM btrim(regexp_replace(customer_name, '\s+', ' ', 'g'));
