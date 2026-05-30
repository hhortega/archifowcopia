-- Create clients table for client management
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name TEXT NOT NULL,
    rfc TEXT NOT NULL UNIQUE,
    contact_name TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    address TEXT NOT NULL,
    contract_number TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Create index for search performance
CREATE INDEX IF NOT EXISTS idx_clients_company_name ON public.clients(company_name);
CREATE INDEX IF NOT EXISTS idx_clients_rfc ON public.clients(rfc);
CREATE INDEX IF NOT EXISTS idx_clients_contact_email ON public.clients(contact_email);

-- Enable RLS
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Authenticated users can view all clients
DROP POLICY IF EXISTS "authenticated_users_view_clients" ON public.clients;
CREATE POLICY "authenticated_users_view_clients"
ON public.clients
FOR SELECT
TO authenticated
USING (true);

-- RLS Policy: Authenticated users can create clients
DROP POLICY IF EXISTS "authenticated_users_create_clients" ON public.clients;
CREATE POLICY "authenticated_users_create_clients"
ON public.clients
FOR INSERT
TO authenticated
WITH CHECK (true);

-- RLS Policy: Authenticated users can update clients
DROP POLICY IF EXISTS "authenticated_users_update_clients" ON public.clients;
CREATE POLICY "authenticated_users_update_clients"
ON public.clients
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- RLS Policy: Authenticated users can delete clients
DROP POLICY IF EXISTS "authenticated_users_delete_clients" ON public.clients;
CREATE POLICY "authenticated_users_delete_clients"
ON public.clients
FOR DELETE
TO authenticated
USING (true);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_clients_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_clients_updated_at_trigger ON public.clients;
CREATE TRIGGER update_clients_updated_at_trigger
    BEFORE UPDATE ON public.clients
    FOR EACH ROW
    EXECUTE FUNCTION public.update_clients_updated_at();

-- Insert mock data for testing
DO $$
BEGIN
    INSERT INTO public.clients (id, company_name, rfc, contact_name, contact_email, contact_phone, address, contract_number)
    VALUES 
        (gen_random_uuid(), 'Constructora Monterrey S.A. de C.V.', 'CMO850615ABC', 'Ing. Roberto Martínez García', 'roberto.martinez@constructoramty.com.mx', '+52 81 8356 4789', 'Av. Constitución 2450, Col. Obispado, Monterrey, N.L. 64060', 'CONT-2025-001'),
        (gen_random_uuid(), 'Desarrollos Urbanos del Norte', 'DUN920823XYZ', 'Arq. María Elena Rodríguez', 'maria.rodriguez@desarrollosnorte.mx', '+52 81 8123 5678', 'Blvd. Díaz Ordaz 150, Col. Santa María, San Pedro Garza García, N.L. 66220', 'CONT-2025-002'),
        (gen_random_uuid(), 'Inmobiliaria San Pedro', 'ISP880412DEF', 'Lic. Carlos Hernández López', 'carlos.hernandez@inmobiliariasp.com', '+52 81 8378 9012', 'Av. Vasconcelos 345, Col. Del Valle, San Pedro Garza García, N.L. 66220', 'CONT-2025-003'),
        (gen_random_uuid(), 'Grupo Constructor Nuevo León', 'GCN910705GHI', 'Ing. Patricia Sánchez Morales', 'patricia.sanchez@gcnl.mx', '+52 81 8145 6789', 'Av. Lázaro Cárdenas 3000, Col. Residencial San Agustín, San Pedro Garza García, N.L. 66260', 'CONT-2025-004')
    ON CONFLICT (rfc) DO NOTHING;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Mock data insertion failed: %', SQLERRM;
END $$;