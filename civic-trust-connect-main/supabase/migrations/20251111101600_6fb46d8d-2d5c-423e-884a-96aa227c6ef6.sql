-- Allow admins to delete complaints
CREATE POLICY "Admins can delete complaints"
ON complaints FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));