import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, ArrowRight, Upload, MapPin, MessageSquare, X, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";

const SubmitComplaint = () => {
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [uploadedImages, setUploadedImages] = useState<{ url: string; path: string }[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    
    // Validate file
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid File",
        description: "Please upload an image file (JPG, PNG, or WebP)",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Image must be less than 5MB",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Authentication Required",
          description: "Please log in to upload images",
          variant: "destructive",
        });
        navigate("/auth");
        return;
      }

      // Create unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from('complaint-images')
        .upload(fileName, file);

      if (error) throw error;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('complaint-images')
        .getPublicUrl(data.path);

      setUploadedImages([...uploadedImages, { url: publicUrl, path: data.path }]);
      toast({
        title: "Image Uploaded",
        description: "Image uploaded successfully",
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const removeImage = async (path: string) => {
    try {
      const { error } = await supabase.storage
        .from('complaint-images')
        .remove([path]);

      if (error) throw error;

      setUploadedImages(uploadedImages.filter(img => img.path !== path));
      toast({
        title: "Image Removed",
        description: "Image removed successfully",
      });
    } catch (error) {
      console.error("Remove error:", error);
      toast({
        title: "Remove Failed",
        description: "Failed to remove image",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast({
          title: "Authentication Required",
          description: "Please log in to submit a complaint",
          variant: "destructive",
        });
        navigate("/auth");
        return;
      }

      // Use first image URL or null
      const imageUrl = uploadedImages.length > 0 ? uploadedImages[0].url : null;

      const { data: complaint, error: insertError } = await supabase
        .from("complaints")
        .insert({
          citizen_id: user.id,
          title,
          description,
          category,
          location,
          status: "pending",
          image_url: imageUrl,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Trigger urgency analysis
      const { error: analysisError } = await supabase.functions.invoke("analyze-urgency", {
        body: {
          complaintId: complaint.id,
          title,
          description,
          category,
          location,
        },
      });

      if (analysisError) {
        console.error("Failed to analyze urgency:", analysisError);
      }

      toast({
        title: "Complaint Submitted!",
        description: `Your complaint ID is ${complaint.id.slice(0, 8)}`,
      });
      
      navigate("/dashboard");
    } catch (error) {
      console.error("Error submitting complaint:", error);
      toast({
        title: "Submission Failed",
        description: "Please try again later",
        variant: "destructive",
      });
    }
  };

  const canProceed = () => {
    if (step === 1) return title && description && category;
    if (step === 2) return true; // Image is optional
    if (step === 3) return location;
    return false;
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        {/* Try AI Assistant Banner */}
        <div className="mb-6 p-4 bg-primary/10 border border-primary rounded-lg flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-3">
            <MessageSquare className="h-5 w-5 text-primary" />
            <div>
              <p className="font-semibold text-foreground">Try our AI Assistant!</p>
              <p className="text-sm text-muted-foreground">Get help filing your complaint through conversation</p>
            </div>
          </div>
          <Button onClick={() => navigate("/chat-complaint")} variant="outline">
            Try AI Chat
          </Button>
        </div>

        <div className="mb-8 animate-fade-in">
          <button
            onClick={() => (step > 1 ? setStep(step - 1) : navigate("/dashboard"))}
            className="flex items-center text-muted-foreground hover:text-foreground transition-colors mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </button>
          <h1 className="text-3xl font-bold text-foreground mb-2">File a Complaint</h1>
          <p className="text-muted-foreground">Help us make your community better</p>
        </div>

        {/* Progress Indicator */}
        <div className="flex items-center justify-center mb-8 animate-fade-in">
          <div className="flex items-center space-x-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all duration-300 ${
                    i === step
                      ? "bg-primary text-primary-foreground shadow-lg scale-110"
                      : i < step
                      ? "bg-success text-success-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {i}
                </div>
                {i < 3 && (
                  <div
                    className={`w-16 h-1 mx-2 transition-all duration-300 ${
                      i < step ? "bg-success" : "bg-muted"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <Card className="shadow-lg animate-scale-in">
          <CardContent className="p-8">
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-semibold mb-2">Complaint Details</h2>
                  <p className="text-muted-foreground">Tell us what's wrong</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    placeholder="Brief description of the issue"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="infrastructure">Infrastructure</SelectItem>
                      <SelectItem value="sanitation">Sanitation</SelectItem>
                      <SelectItem value="roads">Roads</SelectItem>
                      <SelectItem value="water">Water Supply</SelectItem>
                      <SelectItem value="electricity">Electricity</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Provide detailed information about the issue..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={6}
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-semibold mb-2">Upload Evidence</h2>
                  <p className="text-muted-foreground">Add photos to support your complaint (optional)</p>
                </div>

                <div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={isUploading || uploadedImages.length >= 3}
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className={`border-2 border-dashed border-border rounded-lg p-12 text-center hover:border-primary transition-colors cursor-pointer block ${
                      isUploading || uploadedImages.length >= 3 ? "opacity-50 cursor-not-allowed" : ""
                    }`}
                  >
                    {isUploading ? (
                      <Loader2 className="h-12 w-12 mx-auto mb-4 text-primary animate-spin" />
                    ) : (
                      <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    )}
                    <p className="text-muted-foreground mb-2">
                      {isUploading ? "Uploading..." : "Click to browse or drag and drop images here"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Supported formats: JPG, PNG, WebP (Max 5MB, up to 3 images)
                    </p>
                  </label>
                </div>

                {/* Image Previews */}
                {uploadedImages.length > 0 && (
                  <div className="grid grid-cols-3 gap-4">
                    {uploadedImages.map((img, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={img.url}
                          alt={`Upload ${index + 1}`}
                          className="w-full h-32 object-cover rounded-lg border border-border"
                        />
                        <button
                          onClick={() => removeImage(img.path)}
                          className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-semibold mb-2">Location</h2>
                  <p className="text-muted-foreground">Where is the issue located?</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Address / Landmark *</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input
                      id="location"
                      placeholder="Sector 12, Near City Mall, Patiala"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="h-64 bg-muted rounded-lg flex items-center justify-center">
                  <p className="text-muted-foreground">Interactive map will be displayed here</p>
                </div>
              </div>
            )}

            <div className="flex justify-between mt-8 pt-6 border-t border-border">
              {step > 1 && (
                <Button variant="outline" onClick={() => setStep(step - 1)}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Previous
                </Button>
              )}
              
              {step < 3 ? (
                <Button
                  onClick={() => setStep(step + 1)}
                  disabled={!canProceed()}
                  className="ml-auto"
                >
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button onClick={handleSubmit} disabled={!canProceed()} className="ml-auto">
                  Submit Complaint
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SubmitComplaint;
