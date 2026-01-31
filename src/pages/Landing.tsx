import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BrandLogo } from "@/components/BrandLogo";
import { 
  Shield, 
  Zap, 
  Users, 
  Building2, 
  BarChart3,
  CheckCircle2,
  ArrowRight
} from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "Automated Allocation",
    description: "Generate optimized seating plans for thousands of students in seconds",
  },
  {
    icon: Shield,
    title: "Malpractice Prevention",
    description: "Smart rules to prevent same-department and same-subject adjacency",
  },
  {
    icon: Building2,
    title: "Hall Management",
    description: "Configure multiple halls with custom layouts and blocked seats",
  },
  {
    icon: BarChart3,
    title: "Analytics & Reports",
    description: "Comprehensive reports with hall utilization and seat allocation stats",
  },
];

const benefits = [
  "Maximize hall capacity utilization",
  "Reduce administrative workload by 80%",
  "Student-friendly seat finder with visual maps",
  "Export to PDF and Excel formats",
  "Role-based access for different users",
  "Mobile-responsive design",
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <BrandLogo className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">Intelligent Exam Seating Engine</h1>
            </div>
          </div>
          <Link to="/login">
            <Button>Sign In</Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b border-border bg-card py-20">
        <div className="container text-center">
          <div className="mx-auto max-w-3xl">
            <h1 className="mb-6 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Intelligent Exam Seating{" "}
              <span className="text-primary">Made Simple</span>
            </h1>
            <p className="mb-8 text-lg text-muted-foreground">
              Automate your exam seating arrangements, minimize malpractice, and maximize 
              hall utilization with our comprehensive seating management system.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link to="/login">
                <Button size="lg" className="gap-2">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/student/seat-finder">
                <Button size="lg" variant="outline">
                  Find Your Seat
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold text-foreground">Key Features</h2>
            <p className="text-muted-foreground">
              Everything you need to manage exam seating efficiently
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <Card key={feature.title} className="border-2 transition-colors hover:border-primary/20">
                <CardContent className="p-6">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="mb-2 font-semibold text-foreground">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}


      {/* Footer */}
      <footer className="border-t border-border bg-card py-8">
        <div className="container text-center text-sm text-muted-foreground">
          <p>© 2026 Intelligent Exam Seating Engine. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
