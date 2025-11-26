import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Plus, Filter } from "lucide-react";
import Navbar from "@/components/Navbar";
import ComplaintCard, { Complaint } from "@/components/ComplaintCard";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const Dashboard = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [urgencyFilter, setUrgencyFilter] = useState<string>("all");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          navigate('/auth');
          return;
        }

        const { data, error } = await supabase
          .from('complaints')
          .select('*')
          .eq('citizen_id', user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;

        const formattedComplaints: Complaint[] = (data || []).map(complaint => ({
          id: complaint.id,
          title: complaint.title,
          description: complaint.description,
          status: complaint.status as any,
          location: complaint.location,
          date: new Date(complaint.created_at).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          }),
          category: complaint.category,
          imageUrl: complaint.image_url || undefined,
          urgency_level: complaint.urgency_level as any,
          urgency_score: complaint.urgency_score || undefined,
          urgency_reasoning: complaint.urgency_reasoning || undefined,
        }));

        setComplaints(formattedComplaints);
      } catch (error: any) {
        toast({
          title: "Error loading complaints",
          description: error.message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchComplaints();

    // Set up real-time subscription
    const channel = supabase
      .channel('user-complaints')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'complaints',
        },
        async (payload) => {
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) return;

          if (payload.eventType === 'INSERT') {
            const newComplaint = payload.new as any;
            if (newComplaint.citizen_id === user.id) {
              setComplaints(prev => [{
                id: newComplaint.id,
                title: newComplaint.title,
                description: newComplaint.description,
                status: newComplaint.status,
                location: newComplaint.location,
                date: new Date(newComplaint.created_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                }),
                category: newComplaint.category,
                imageUrl: newComplaint.image_url || undefined,
                urgency_level: newComplaint.urgency_level,
                urgency_score: newComplaint.urgency_score || undefined,
                urgency_reasoning: newComplaint.urgency_reasoning || undefined,
              }, ...prev]);
            }
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as any;
            if (updated.citizen_id === user.id) {
              setComplaints(prev => prev.map(c => c.id === updated.id ? {
                id: updated.id,
                title: updated.title,
                description: updated.description,
                status: updated.status,
                location: updated.location,
                date: new Date(updated.created_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                }),
                category: updated.category,
                imageUrl: updated.image_url || undefined,
                urgency_level: updated.urgency_level,
                urgency_score: updated.urgency_score || undefined,
                urgency_reasoning: updated.urgency_reasoning || undefined,
              } : c));
            }
          } else if (payload.eventType === 'DELETE') {
            const deleted = payload.old as any;
            if (deleted.citizen_id === user.id) {
              setComplaints(prev => prev.filter(c => c.id !== deleted.id));
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [navigate, toast]);

  const filteredComplaints = complaints.filter((complaint) => {
    const statusMatch = statusFilter === "all" || complaint.status === statusFilter;
    const urgencyMatch = urgencyFilter === "all" || complaint.urgency_level === urgencyFilter;
    return statusMatch && urgencyMatch;
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 animate-fade-in">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">My Complaints</h1>
            <p className="text-muted-foreground">Track and manage your submitted complaints</p>
          </div>

          <Link to="/submit-complaint">
            <Button size="lg">
              <Plus className="h-5 w-5 mr-2" />
              New Complaint
            </Button>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-4 mb-6 animate-fade-in">
          <Filter className="h-5 w-5 text-muted-foreground" />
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
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-5">
                  <Skeleton className="h-6 w-3/4 mb-3" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-full mb-4" />
                  <Skeleton className="h-8 w-20" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="text-center py-16 animate-fade-in">
            <p className="text-lg text-muted-foreground mb-4">
              {complaints.length === 0 ? "No complaints yet" : "No complaints match your filters"}
            </p>
            <Link to="/submit-complaint">
              <Button variant="outline">Submit Your First Complaint</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredComplaints.map((complaint, index) => (
              <div
                key={complaint.id}
                className="animate-scale-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <ComplaintCard complaint={complaint} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
