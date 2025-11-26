import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("=== Update Complaint Status Request Started ===");
    
    const authHeader = req.headers.get('Authorization');
    console.log("Authorization header present:", !!authHeader);
    
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const { complaintId, newStatus, adminNotes } = await req.json();
    console.log("Request body:", { complaintId, newStatus, adminNotes });
    
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      console.error("Missing environment variables");
      throw new Error('Missing environment variables');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    // Get current user
    console.log("Fetching current user...");
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      console.error("User authentication failed:", userError);
      throw new Error('Unauthorized');
    }
    console.log("User authenticated:", user.id);

    // Verify user is admin
    console.log("Checking admin role...");
    const { data: roles, error: roleError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .single();

    if (roleError || !roles) {
      console.error("Admin verification failed:", roleError);
      throw new Error('Unauthorized: Admin access required');
    }
    console.log("Admin verified");

    // Get current complaint
    console.log("Fetching complaint...");
    const { data: complaint, error: complaintError } = await supabase
      .from('complaints')
      .select('status')
      .eq('id', complaintId)
      .single();

    if (complaintError || !complaint) {
      console.error("Complaint fetch failed:", complaintError);
      throw new Error('Complaint not found');
    }

    const oldStatus = complaint.status;
    console.log("Current status:", oldStatus, "→ New status:", newStatus);

    // Update complaint status
    console.log("Updating complaint status...");
    const { error: updateError } = await supabase
      .from('complaints')
      .update({ status: newStatus })
      .eq('id', complaintId);

    if (updateError) {
      console.error("Update failed:", updateError);
      throw updateError;
    }
    console.log("Status updated successfully");

    // Create status history entry
    console.log("Creating status history entry...");
    const { error: historyError } = await supabase
      .from('status_history')
      .insert({
        complaint_id: complaintId,
        old_status: oldStatus,
        new_status: newStatus,
        changed_by: user.id,
        admin_notes: adminNotes
      });

    if (historyError) {
      console.error('Error creating status history:', historyError);
    } else {
      console.log("Status history created");
    }

    console.log(`=== Success: ${oldStatus} → ${newStatus} for complaint ${complaintId} ===`);

    return new Response(
      JSON.stringify({ success: true, oldStatus, newStatus }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('=== Error in update-complaint-status ===');
    console.error('Error details:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
