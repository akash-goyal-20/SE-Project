-- Add admin role to existing user
INSERT INTO public.user_roles (user_id, role)
VALUES ('116a5542-a1da-4bda-bf59-85d1d05c048f', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;