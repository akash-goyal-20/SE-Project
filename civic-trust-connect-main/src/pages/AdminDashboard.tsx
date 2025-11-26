import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import StatusBadge, { ComplaintStatus } from "@/components/StatusBadge";
import UrgencyBadge, { UrgencyLevel } from "@/components/UrgencyBadge";
import StatusUpdateDialog from "@/components/StatusUpdateDialog";
import DeleteComplaintDialog from "@/components/DeleteComplaintDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Filter, AlertCircle, Trash2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface AdminComplaint {
  id: string;
  title: string;
  category: string;
  citizen_id: string;
  created_at: string;
  status: ComplaintStatus;
  location: string;
  urgency_level: UrgencyLevel;
  urgency_score: number;
  urgency_reasoning: string | null;
}

const AdminDashboard = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [urgencyFilter, setUrgencyFilter] = useState<string>("all");
  const [complaints, setComplaints] = useState<AdminComplaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState<AdminComplaint | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteComplaint, setDeleteComplaint] = useState<AdminComplaint | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    checkAdminStatus();
    fetchComplaints();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('admin-complaints')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'complaints' },
        () => {
          fetchComplaints();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const checkAdminStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        navigate("/auth");
        return;
      }

      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .single();

      if (!roles) {
        toast({
          title: "Access Denied",
          description: "You need admin privileges to access this page",
          variant: "destructive",
        });
        navigate("/dashboard");
      } else {
        setIsAdmin(true);
      }
    } catch (error) {
      console.error("Error checking admin status:", error);
      navigate("/auth");
    }
  };

  const fetchComplaints = async () => {
    try {
      const { data, error } = await supabase
        .from("complaints")
        .select("*")
        .order("urgency_score", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;

      setComplaints((data || []) as AdminComplaint[]);
    } catch (error) {
      console.error("Error fetching complaints:", error);
      toast({
        title: "Error",
        description: "Failed to load complaints",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusUpdate = async (complaintId: string, newStatus: ComplaintStatus, adminNotes: string) => {
    const validStatuses = ['pending', 'in-progress', 'resolved'];
    if (!validStatuses.includes(newStatus)) {
      toast({
        title: "Error",
        description: "Invalid status value",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        toast({
          title: "Authentication Required",
          description: "You must be logged in to update complaint status",
          variant: "destructive",
        });
        return;
      }

      // Fetch current status
      const { data: complaint, error: fetchError } = await supabase
        .from('complaints')
        .select('status')
        .eq('id', complaintId)
        .single();

      if (fetchError) {
        throw new Error(`Failed to fetch complaint: ${fetchError.message}`);
      }

      const oldStatus = complaint.status;

      // Update complaint status
      const { error: updateError } = await supabase
        .from('complaints')
        .update({ status: newStatus })
        .eq('id', complaintId);

      if (updateError) {
        throw new Error(`Failed to update complaint: ${updateError.message}`);
      }

      // Insert status history
      const { error: historyError } = await supabase
        .from('status_history')
        .insert({
          complaint_id: complaintId,
          old_status: oldStatus,
          new_status: newStatus,
          changed_by: user.id,
          admin_notes: adminNotes || null,
        });

      if (historyError) {
        throw new Error(`Failed to create status history: ${historyError.message}`);
      }

      toast({
        title: "Status Updated",
        description: "Complaint status has been updated successfully",
      });

      setIsDialogOpen(false);
      setSelectedComplaint(null);
      fetchComplaints();
    } catch (error: any) {
      console.error("Error updating status:", error);
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update complaint status. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (complaintId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        toast({
          title: "Authentication Required",
          description: "You must be logged in to delete complaints",
          variant: "destructive",
        });
        return;
      }

      // Delete status_history first
      await supabase
        .from('status_history')
        .delete()
        .eq('complaint_id', complaintId);

      // Delete the complaint
      const { error } = await supabase
        .from('complaints')
        .delete()
        .eq('id', complaintId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Complaint deleted successfully",
      });

      setIsDeleteDialogOpen(false);
      setDeleteComplaint(null);
      fetchComplaints();
    } catch (error: any) {
      console.error("Error deleting complaint:", error);
      toast({
        title: "Delete Failed",
        description: error.message || "Failed to delete complaint",
        variant: "destructive",
      });
    }
  };

  const filteredComplaints = complaints.filter((complaint) => {
    const matchesSearch =
      complaint.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      complaint.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || complaint.status === statusFilter;
    const matchesUrgency = urgencyFilter === "all" || complaint.urgency_level === urgencyFilter;
    return matchesSearch && matchesStatus && matchesUrgency;
  });

  const criticalCount = complaints.filter(c => c.urgency_level === "critical").length;

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 animate-fade-in">
          <h1 className="text-3xl font-bold text-foreground mb-2">Admin Dashboard</h1>
          <p className="text-black">Manage and review citizen complaints</p>
        </div>

        {/* Critical Alert Banner */}
        {criticalCount > 0 && (
          <div className="mb-6 p-4 bg-destructive/10 border border-destructive rounded-lg flex items-center gap-3 animate-scale-in">
            <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
            <div>
              <p className="font-semibold text-destructive">
                {criticalCount} Critical Complaint{criticalCount > 1 ? "s" : ""} Require Immediate Attention
              </p>
              <p className="text-sm text-black">
                These complaints involve immediate safety or health hazards
              </p>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <div className="p-6 rounded-lg bg-warning-light border border-warning animate-scale-in">
            <p className="text-sm font-medium text-warning-foreground mb-2">Pending</p>
            <p className="text-3xl font-bold text-warning-foreground">
              {complaints.filter((c) => c.status === "pending").length}
            </p>
          </div>
          <div className="p-6 rounded-lg bg-info-light border border-info animate-scale-in" style={{ animationDelay: '0.1s' }}>
            <p className="text-sm font-medium text-black mb-2">In Progress</p>
            <p className="text-3xl font-bold text-black">
              {complaints.filter((c) => c.status === "in-progress").length}
            </p>
          </div>
          <div className="p-6 rounded-lg bg-success-light border border-success animate-scale-in" style={{ animationDelay: '0.2s' }}>
            <p className="text-sm font-medium text-black mb-2">Resolved</p>
            <p className="text-3xl font-bold text-black">
              {complaints.filter((c) => c.status === "resolved").length}
            </p>
          </div>
          <div className="p-6 rounded-lg bg-destructive/10 border border-destructive animate-scale-in" style={{ animationDelay: '0.3s' }}>
            <p className="text-sm font-medium text-destructive mb-2">Critical</p>
            <p className="text-3xl font-bold text-destructive">{criticalCount}</p>
          </div>
          <div className="p-6 rounded-lg bg-card border border-border animate-scale-in" style={{ animationDelay: '0.4s' }}>
            <p className="text-sm font-medium text-black mb-2">Total</p>
            <p className="text-3xl font-bold text-foreground">{complaints.length}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6 animate-fade-in">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-5 w-5 text-black" />
            <Input
              placeholder="Search by ID or title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-black" />
            <Select value={urgencyFilter} onValueChange={setUrgencyFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by urgency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Urgency</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Complaints Table */}
        <div className="bg-card rounded-lg border border-border shadow-card overflow-hidden animate-scale-in">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-black uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-black uppercase tracking-wider">
                    Title
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-black uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-black uppercase tracking-wider">
                    Urgency
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-black uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-black uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-black uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-black">
                      Loading complaints...
                    </td>
                  </tr>
                ) : filteredComplaints.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-black">
                      No complaints found
                    </td>
                  </tr>
                ) : (
                  filteredComplaints.map((complaint) => (
                    <tr
                      key={complaint.id}
                      onClick={() => navigate(`/admin/complaint/${complaint.id}`)}
                      className="hover:bg-muted/30 transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-mono text-foreground">
                          {complaint.id.slice(0, 8)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium text-foreground">
                          {complaint.title}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-black">{complaint.category}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <UrgencyBadge
                          level={complaint.urgency_level}
                          score={complaint.urgency_score}
                          reasoning={complaint.urgency_reasoning || undefined}
                          showScore
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-black">
                          {new Date(complaint.created_at).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={complaint.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/admin/complaint/${complaint.id}`);
                            }}
                          >
                            View
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedComplaint(complaint);
                              setIsDialogOpen(true);
                            }}
                          >
                            Update Status
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteComplaint(complaint);
                              setIsDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selectedComplaint && (
        <StatusUpdateDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          currentStatus={selectedComplaint.status}
          complaintId={selectedComplaint.id}
          onUpdate={(newStatus, notes) => handleStatusUpdate(selectedComplaint.id, newStatus, notes)}
        />
      )}

      {deleteComplaint && (
        <DeleteComplaintDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
          onConfirm={() => handleDelete(deleteComplaint.id)}
          complaintId={deleteComplaint.id}
          complaintTitle={deleteComplaint.title}
        />
      )}
    </div>
  );
};

export default AdminDashboard;
