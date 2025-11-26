import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import StatusUpdateDialog from "@/components/StatusUpdateDialog";
import DeleteComplaintDialog from "@/components/DeleteComplaintDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { 
  MapPin, 
  Calendar, 
  User, 
  AlertCircle, 
  Clock,
  ArrowLeft,
  FileText,
  Trash2
} from "lucide-react";

interface ComplaintDetail {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  status: string;
  urgency_level: string;
  urgency_score: number;
  urgency_reasoning: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  citizen_id: string;
  citizen_name?: string;
}

interface StatusHistoryEntry {
  id: string;
  old_status: string | null;
  new_status: string;
  changed_at: string;
  admin_notes: string | null;
  changed_by: string;
  changed_by_name?: string;
}

const ComplaintDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState<ComplaintDetail | null>(null);
  const [statusHistory, setStatusHistory] = useState<StatusHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    checkAdminStatus();
    fetchComplaintDetails();
  }, [id]);

  const checkAdminStatus = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .single();

    setIsAdmin(!!roles);
  };

  const fetchComplaintDetails = async () => {
    if (!id) return;

    try {
      // Fetch complaint details
      const { data: complaintData, error: complaintError } = await supabase
        .from("complaints")
        .select("*")
        .eq("id", id)
        .single();

      if (complaintError) throw complaintError;

      // Fetch citizen profile
      const { data: citizenProfile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", complaintData.citizen_id)
        .single();

      setComplaint({
        ...complaintData,
        citizen_name: citizenProfile?.full_name || "Unknown"
      });

      // Fetch status history
      const { data: historyData, error: historyError } = await supabase
        .from("status_history")
        .select("*")
        .eq("complaint_id", id)
        .order("changed_at", { ascending: false });

      if (historyError) throw historyError;

      // Fetch admin names for status history
      if (historyData && historyData.length > 0) {
        const adminIds = [...new Set(historyData.map(h => h.changed_by))];
        const { data: adminProfiles } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", adminIds);

        const adminMap = new Map(adminProfiles?.map(p => [p.id, p.full_name]) || []);
        
        setStatusHistory(historyData.map(entry => ({
          ...entry,
          changed_by_name: adminMap.get(entry.changed_by) || "Unknown"
        })));
      }
    } catch (error: any) {
      console.error("Error fetching complaint details:", error);
      toast.error("Failed to load complaint details");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus: string, notes: string) => {
    if (!complaint) return;

    const validStatuses = ['pending', 'in-progress', 'resolved'];
    if (!validStatuses.includes(newStatus)) {
      toast.error("Invalid status value");
      return;
    }
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error("You must be logged in to update complaints");
        return;
      }

      const oldStatus = complaint.status;

      // Update complaint status
      const { error: updateError } = await supabase
        .from('complaints')
        .update({ status: newStatus })
        .eq('id', complaint.id);

      if (updateError) {
        throw new Error(`Failed to update complaint: ${updateError.message}`);
      }

      // Insert status history
      const { error: historyError } = await supabase
        .from('status_history')
        .insert({
          complaint_id: complaint.id,
          old_status: oldStatus,
          new_status: newStatus,
          changed_by: user.id,
          admin_notes: notes || null,
        });

      if (historyError) {
        throw new Error(`Failed to create status history: ${historyError.message}`);
      }

      toast.success("Status updated successfully");
      setShowStatusDialog(false);
      fetchComplaintDetails();
    } catch (error: any) {
      console.error("Error updating status:", error);
      toast.error(error.message || "Failed to update status");
    }
  };

  const handleDelete = async () => {
    if (!complaint) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error("You must be logged in");
        return;
      }

      // Delete status_history first
      await supabase
        .from('status_history')
        .delete()
        .eq('complaint_id', complaint.id);

      // Delete the complaint
      const { error } = await supabase
        .from('complaints')
        .delete()
        .eq('id', complaint.id);

      if (error) throw error;

      toast.success("Complaint deleted successfully");
      navigate('/admin');
    } catch (error: any) {
      console.error("Error deleting complaint:", error);
      toast.error(error.message || "Failed to delete complaint");
    }
  };

  const getStatusColor = (status: string) => {
    const normalizedStatus = status.replace('_', '-');
    switch (normalizedStatus) {
      case "resolved": return "bg-success text-success-foreground";
      case "in-progress": return "bg-info text-info-foreground";
      case "pending": return "bg-warning text-warning-foreground";
      case "rejected": return "bg-destructive text-destructive-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getUrgencyColor = (level: string) => {
    switch (level) {
      case "critical": return "bg-destructive text-destructive-foreground";
      case "high": return "bg-warning text-warning-foreground";
      case "medium": return "bg-info text-info-foreground";
      case "low": return "bg-success text-success-foreground";
      default: return "bg-muted text-muted-foreground";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-8 w-32 mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Skeleton className="h-96 w-full" />
            </div>
            <div>
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Complaint Not Found</h2>
            <Button onClick={() => navigate(-1)}>Go Back</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <Button 
          variant="outline" 
          onClick={() => navigate(-1)}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-2xl mb-2">{complaint.title}</CardTitle>
                    <div className="flex flex-wrap gap-2">
                      <Badge className={getStatusColor(complaint.status)}>
                        {complaint.status.replace("_", " ")}
                      </Badge>
                      <Badge className={getUrgencyColor(complaint.urgency_level)}>
                        {complaint.urgency_level} urgency
                      </Badge>
                      <Badge variant="outline">{complaint.category}</Badge>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-2">
                      <Button onClick={() => setShowStatusDialog(true)}>
                        Update Status
                      </Button>
                      <Button 
                        variant="destructive"
                        onClick={() => setShowDeleteDialog(true)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {complaint.image_url && (
                  <div className="rounded-lg overflow-hidden border border-border bg-muted/30 flex items-center justify-center max-h-[600px]">
                    <img 
                      src={complaint.image_url} 
                      alt="Complaint evidence" 
                      className="w-full h-auto max-h-[600px] object-contain"
                    />
                  </div>
                )}

                <div>
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Description
                  </h3>
                  <p className="text-muted-foreground whitespace-pre-wrap">
                    {complaint.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    <span>{complaint.location}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <User className="h-4 w-4" />
                    <span>{complaint.citizen_name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>Filed: {new Date(complaint.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>Updated: {new Date(complaint.updated_at).toLocaleDateString()}</span>
                  </div>
                </div>

                {complaint.urgency_reasoning && (
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      AI Urgency Analysis (Score: {complaint.urgency_score}/100)
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {complaint.urgency_reasoning}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Status History */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Status History</CardTitle>
              </CardHeader>
              <CardContent>
                {statusHistory.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No status changes yet</p>
                ) : (
                  <div className="space-y-4">
                    {statusHistory.map((entry) => (
                      <div key={entry.id} className="border-l-2 border-primary pl-4 pb-4 last:pb-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={getStatusColor(entry.new_status)} variant="outline">
                            {entry.new_status.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-1">
                          Changed by: {entry.changed_by_name}
                        </p>
                        <p className="text-xs text-muted-foreground mb-2">
                          {new Date(entry.changed_at).toLocaleString()}
                        </p>
                        {entry.admin_notes && (
                          <p className="text-sm bg-muted/50 p-2 rounded">
                            {entry.admin_notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {isAdmin && showStatusDialog && (
        <StatusUpdateDialog
          open={showStatusDialog}
          onOpenChange={setShowStatusDialog}
          currentStatus={complaint.status as any}
          onUpdate={handleStatusUpdate}
          complaintId={complaint.id}
        />
      )}

      {isAdmin && (
        <DeleteComplaintDialog
          open={showDeleteDialog}
          onOpenChange={setShowDeleteDialog}
          onConfirm={handleDelete}
          complaintId={complaint.id}
          complaintTitle={complaint.title}
        />
      )}
    </div>
  );
};

export default ComplaintDetail;
