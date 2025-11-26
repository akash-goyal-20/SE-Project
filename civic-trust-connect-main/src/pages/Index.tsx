import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { FileText, TrendingUp, Users, Shield, CheckCircle, Clock } from "lucide-react";
import Navbar from "@/components/Navbar";
import heroImage from "@/assets/hero-image.jpg";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/40 z-10 " />
        <img
          src={heroImage}
          alt="Modern civic engagement"
          className="absolute inset-0 w-full h-full object-cover"
        />

        <div className="relative z-20 container mx-auto px-4 py-24 md:py-32">
          <div className="max-w-3xl animate-fade-in">
            <h1 className="text-4xl md:text-6xl font-bold text-primary-foreground mb-6 leading-tight">
              Your Voice Matters.<br />Make It Heard.
            </h1>
            <p className="text-lg md:text-xl text-primary-foreground/90 mb-8 leading-relaxed">
              CivicVoice empowers citizens to report issues, track resolutions, and build better communities together.
              Transparent, efficient, and built on trust.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/submit-complaint">
                <Button size="lg" className="text-lg px-8">
                  <FileText className="mr-2 h-5 w-5" />
                  File a Complaint
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button size="lg" variant="outline" className="text-lg px-8 bg-background/90 hover:bg-background border-white/30 text-black hover:text-foreground">
                  View Your Complaints
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center animate-slide-up">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-success-light mb-4">
                <CheckCircle className="h-8 w-8 text-success" />
              </div>
              <h3 className="text-3xl font-bold text-foreground mb-2">2,847</h3>
              <p className="text-muted-foreground">Complaints Resolved</p>
            </div>
            <div className="text-center animate-slide-up" style={{ animationDelay: '0.1s' }}>
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-info-light mb-4">
                <Clock className="h-8 w-8 text-info" />
              </div>
              <h3 className="text-3xl font-bold text-foreground mb-2">48 hrs</h3>
              <p className="text-muted-foreground">Average Response Time</p>
            </div>
            <div className="text-center animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-warning-light mb-4">
                <Users className="h-8 w-8 text-warning" />
              </div>
              <h3 className="text-3xl font-bold text-foreground mb-2">12,450</h3>
              <p className="text-muted-foreground">Active Citizens</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16 animate-fade-in">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              How CivicVoice Works
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Simple, transparent, and effective. We make civic engagement effortless.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-xl bg-card border border-border shadow-card transition-all duration-300 hover:shadow-lg hover:-translate-y-1 animate-scale-in">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 mb-4">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-3">
                File Your Complaint
              </h3>
              <p className="text-muted-foreground">
                Submit issues with photos and location. Our guided form makes it quick and easy.
              </p>
            </div>

            <div className="p-8 rounded-xl bg-card border border-border shadow-card transition-all duration-300 hover:shadow-lg hover:-translate-y-1 animate-scale-in" style={{ animationDelay: '0.1s' }}>
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-secondary/10 mb-4">
                <TrendingUp className="h-6 w-6 text-secondary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-3">
                Track Progress
              </h3>
              <p className="text-muted-foreground">
                Real-time updates on your complaint status. Know exactly what's happening.
              </p>
            </div>

            <div className="p-8 rounded-xl bg-card border border-border shadow-card transition-all duration-300 hover:shadow-lg hover:-translate-y-1 animate-scale-in" style={{ animationDelay: '0.2s' }}>
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-success/10 mb-4">
                <Shield className="h-6 w-6 text-success" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-3">
                Get Results
              </h3>
              <p className="text-muted-foreground">
                Officials review and resolve issues efficiently. Your voice drives change.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-6 animate-fade-in">
            Ready to Make a Difference?
          </h2>
          <p className="text-lg text-primary-foreground/90 mb-8 max-w-2xl mx-auto animate-fade-in">
            Join thousands of citizens building better communities through civic engagement.
          </p>
          <Link to="/auth">
            <Button size="lg" variant="outline" className="bg-background text-primary hover:bg-background/90 text-lg px-8 animate-scale-in border-primary-foreground/30">
              Get Started Now
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-border bg-muted/30">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>&copy; 2025 CivicVoice. Building trust through transparency.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
