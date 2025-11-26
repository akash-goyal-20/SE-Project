-- Drop the policy that allows citizens to update their own complaints
-- This ensures only admins can update complaint status and other fields
DROP POLICY IF EXISTS "Citizens can update their own complaints" ON complaints;