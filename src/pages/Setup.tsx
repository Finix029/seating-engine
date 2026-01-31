import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Database, Users, Building2, Settings2, CheckCircle2, AlertCircle, Loader2, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { initializeDatabase } from "@/integrations/firebase/seed";

interface SetupResult {
  rules: number;
  halls: number;
  students: number;
  exams: number;
  admin: boolean;
  errors: string[];
}

export default function Setup() {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SetupResult | null>(null);
  
  // Form state
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [seedRules, setSeedRules] = useState(true);
  const [seedHalls, setSeedHalls] = useState(true);
  const [seedStudents, setSeedStudents] = useState(true);
  const [seedExams, setSeedExams] = useState(true);
  const [studentCount, setStudentCount] = useState(100);

  const handleSetup = async () => {
    if (!adminEmail || !adminPassword) {
      toast({
        title: "Missing credentials",
        description: "Please enter admin email and password.",
        variant: "destructive",
      });
      return;
    }

    if (adminPassword.length < 6) {
      toast({
        title: "Password too short",
        description: "Password must be at least 6 characters.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const setupResult = await initializeDatabase({
        rules: seedRules,
        halls: seedHalls,
        students: seedStudents,
        exams: seedExams,
        studentCount,
        adminEmail,
        adminPassword,
      });

      setResult(setupResult);

      if (setupResult.errors.length === 0) {
        toast({
          title: "Setup complete!",
          description: "Database initialized successfully. You can now log in.",
        });
      } else {
        toast({
          title: "Setup completed with warnings",
          description: setupResult.errors.join(", "),
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Setup failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container flex h-16 items-center">
          <Link to="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            <span className="text-sm">Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Setup Form */}
      <div className="flex flex-1 items-center justify-center p-4">
        <Card className="w-full max-w-lg border-2">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
              <Database className="h-8 w-8 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl">Database Setup</CardTitle>
            <CardDescription>
              Initialize Firebase with an admin account and sample data
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Admin Credentials */}
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Admin Account</h3>
              <div className="space-y-2">
                <Label htmlFor="email">Admin Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@college.edu"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Admin Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Min 6 characters"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                />
              </div>
            </div>

            {/* Seed Options */}
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Seed Data</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="rules"
                    checked={seedRules}
                    onCheckedChange={(checked) => setSeedRules(!!checked)}
                  />
                  <Label htmlFor="rules" className="flex items-center gap-2">
                    <Settings2 className="h-4 w-4 text-muted-foreground" />
                    Seating Rules (3 default rules)
                  </Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="halls"
                    checked={seedHalls}
                    onCheckedChange={(checked) => setSeedHalls(!!checked)}
                  />
                  <Label htmlFor="halls" className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    Exam Halls (6 sample halls)
                  </Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="exams"
                    checked={seedExams}
                    onCheckedChange={(checked) => setSeedExams(!!checked)}
                  />
                  <Label htmlFor="exams" className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    Sample Exams (4 exams)
                  </Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="students"
                    checked={seedStudents}
                    onCheckedChange={(checked) => setSeedStudents(!!checked)}
                  />
                  <Label htmlFor="students" className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    Sample Students
                  </Label>
                </div>
                {seedStudents && (
                  <div className="ml-7 space-y-2">
                    <Label htmlFor="count">Number of Students</Label>
                    <Input
                      id="count"
                      type="number"
                      min={10}
                      max={500}
                      value={studentCount}
                      onChange={(e) => setStudentCount(Number(e.target.value))}
                      className="w-32"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Result */}
            {result && (
              <div className={`rounded-lg border p-4 ${result.errors.length > 0 ? 'border-warning bg-warning/10' : 'border-primary bg-primary/10'}`}>
                <h4 className="mb-2 font-semibold text-foreground">Setup Results</h4>
                <ul className="space-y-1 text-sm">
                  {result.admin && (
                    <li className="flex items-center gap-2 text-primary">
                      <CheckCircle2 className="h-4 w-4" /> Admin account created
                    </li>
                  )}
                  {result.rules > 0 && (
                    <li className="flex items-center gap-2 text-primary">
                      <CheckCircle2 className="h-4 w-4" /> {result.rules} rules added
                    </li>
                  )}
                  {result.halls > 0 && (
                    <li className="flex items-center gap-2 text-primary">
                      <CheckCircle2 className="h-4 w-4" /> {result.halls} halls added
                    </li>
                  )}
                  {result.exams > 0 && (
                    <li className="flex items-center gap-2 text-primary">
                      <CheckCircle2 className="h-4 w-4" /> {result.exams} exams added
                    </li>
                  )}
                  {result.students > 0 && (
                    <li className="flex items-center gap-2 text-primary">
                      <CheckCircle2 className="h-4 w-4" /> {result.students} students added
                    </li>
                  )}
                  {result.errors.map((error, i) => (
                    <li key={i} className="flex items-center gap-2 text-destructive">
                      <AlertCircle className="h-4 w-4" /> {error}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                onClick={handleSetup}
                disabled={loading}
                className="flex-1"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Setting up...
                  </>
                ) : (
                  "Initialize Database"
                )}
              </Button>
              {result && result.errors.length === 0 && (
                <Button variant="outline" onClick={() => navigate("/login")}>
                  Go to Login
                </Button>
              )}
            </div>

            <p className="text-center text-xs text-muted-foreground">
              Note: Make sure Firebase Authentication and Firestore are enabled in your Firebase Console.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
