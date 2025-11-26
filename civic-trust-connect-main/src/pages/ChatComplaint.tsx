import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import ChatInterface from "@/components/ChatInterface";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, FileText } from "lucide-react";
import { useChatbot } from "@/hooks/useChatbot";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const ChatComplaint = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { messages, sendMessage, isLoading, complaintData, reset } = useChatbot();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitComplaint = async () => {
    if (!complaintData) return;

    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast({
          title: "Authentication required",
          description: "Please log in to submit a complaint",
          variant: "destructive",
        });
        navigate("/auth");
        return;
      }

      // Insert complaint
      const { data: complaint, error: insertError } = await supabase
        .from("complaints")
        .insert({
          citizen_id: user.id,
          title: complaintData.title,
          description: complaintData.description,
          category: complaintData.category,
          location: complaintData.location,
          status: "pending",
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Trigger urgency analysis
      const { error: analysisError } = await supabase.functions.invoke("analyze-urgency", {
        body: {
          complaintId: complaint.id,
          title: complaintData.title,
          description: complaintData.description,
          category: complaintData.category,
          location: complaintData.location,
        },
      });

      if (analysisError) {
        console.error("Failed to analyze urgency:", analysisError);
      }

      toast({
        title: "Complaint submitted successfully!",
        description: `Your complaint ID is ${complaint.id}`,
      });

      navigate("/dashboard");
    } catch (error) {
      console.error("Error submitting complaint:", error);
      toast({
        title: "Failed to submit complaint",
        description: "Please try again later",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8">
        <Button
          variant="ghost"
          onClick={() => navigate("/submit-complaint")}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Manual Form
        </Button>

        <div className="max-w-4xl mx-auto">
          <Card className="shadow-card animate-fade-in">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-6 w-6 text-primary" />
                AI Assistant - File Your Complaint
              </CardTitle>
              <CardDescription>
                Chat with our AI assistant to easily file your complaint. The AI will guide you through the process.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[500px] border border-border rounded-lg overflow-hidden">
                <ChatInterface
                  messages={messages}
                  onSendMessage={sendMessage}
                  isLoading={isLoading}
                />
              </div>

              {complaintData && (
                <div className="mt-6 p-4 bg-success-light border border-success rounded-lg animate-scale-in">
                  <h3 className="font-semibold text-success-foreground mb-3">
                    Complaint Ready for Submission
                  </h3>
                  <div className="space-y-2 text-sm">
                    <p>
                      <strong>Title:</strong> {complaintData.title}
                    </p>
                    <p>
                      <strong>Category:</strong> {complaintData.category}
                    </p>
                    <p>
                      <strong>Location:</strong> {complaintData.location}
                    </p>
                    <p>
                      <strong>Description:</strong> {complaintData.description}
                    </p>
                  </div>
                  <div className="flex gap-3 mt-4">
                    <Button onClick={handleSubmitComplaint} disabled={isSubmitting} className="flex-1">
                      {isSubmitting ? "Submitting..." : "Submit Complaint"}
                    </Button>
                    <Button variant="outline" onClick={reset} disabled={isSubmitting}>
                      Start Over
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ChatComplaint;
