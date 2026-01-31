import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Grid3X3, 
  Calendar,
  TrendingUp,
  AlertTriangle,
  ArrowRight
} from "lucide-react";
import { Link } from "react-router-dom";
import { useStudents } from "@/hooks/useStudents";
import { useHalls } from "@/hooks/useHalls";
import { useSubjects } from "@/hooks/useSubjects";
import { useExams } from "@/hooks/useExams";
import { useReports } from "@/hooks/useReports";
import type { ExamDoc, HallDoc, StudentDoc } from "@/integrations/firebase";

function tsToDate(ts: any): Date | null {
  try {
    if (!ts) return null;
    if (typeof ts?.toDate === "function") return ts.toDate();
    if (ts instanceof Date) return ts;
    return null;
  } catch {
    return null;
  }
}

function formatDateShort(d: Date | null): string {
  if (!d) return "";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function safeNumber(n: unknown, fallback = 0): number {
  return typeof n === "number" && Number.isFinite(n) ? n : fallback;
}

function countBy<T>(items: T[], keyFn: (item: T) => string | number | null | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  items.forEach((item) => {
    const k = keyFn(item);
    const key = k === null || k === undefined || String(k).trim() === "" ? "(unknown)" : String(k);
    out[key] = (out[key] ?? 0) + 1;
  });
  return out;
}

export default function Dashboard() {
  const { data: students = [], isLoading: studentsLoading, isError: studentsError } = useStudents();
  const { data: halls = [], isLoading: hallsLoading, isError: hallsError } = useHalls();
  const { data: subjects = [], isLoading: subjectsLoading, isError: subjectsError } = useSubjects();
  const { data: exams = [], isLoading: examsLoading, isError: examsError } = useExams();
  const { data: reports = [], isLoading: reportsLoading, isError: reportsError } = useReports();

  const isLoading = studentsLoading || hallsLoading || subjectsLoading || examsLoading || reportsLoading;
  const hasError = studentsError || hallsError || subjectsError || examsError || reportsError;

  const activeHalls: (HallDoc & { id?: string })[] = (halls as any[]).filter((h) => h?.isActive !== false);
  const totalSeats = activeHalls.reduce((sum, h: any) => sum + safeNumber(h.capacity), 0);

  const studentsWithoutSubject = (students as (StudentDoc & { id?: string })[]).filter(
    (s) => !String((s as any)?.subject ?? "").trim()
  ).length;
  const studentsByDept = countBy(students as any[], (s) => (s as any)?.department);
  const biggestDept = Object.entries(studentsByDept).sort((a, b) => b[1] - a[1])[0];

  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const upcomingExams = (exams as any[])
    .map((e) => ({ ...e, _date: tsToDate((e as any).date) }))
    .filter((e) => {
      const d = e._date;
      return !!d && d >= startOfToday && ((e as any).status === "scheduled" || (e as any).status === "ongoing");
    })
    .sort((a, b) => (a._date?.getTime?.() ?? 0) - (b._date?.getTime?.() ?? 0));

  const nextExam = upcomingExams[0] as (ExamDoc & { id?: string; _date?: Date | null }) | undefined;
  const lastReport = (reports as any[])[0] as any | undefined;

  const savedPlansCount = (reports as any[]).length;
  const latestUtilPercent = typeof lastReport?.utilizationPercent === "number" ? lastReport.utilizationPercent : null;

  const stats = [
    {
      title: "Total Students",
      value: studentsLoading ? "—" : String((students as any[]).length),
      description: "Imported into the database",
      icon: Users,
      trend: studentsLoading
        ? ""
        : studentsWithoutSubject > 0
          ? `${studentsWithoutSubject} missing subject`
          : biggestDept
            ? `Largest dept: ${biggestDept[0]} (${biggestDept[1]})`
            : "",
      link: "/admin/students",
    },
    {
      title: "Exam Halls",
      value: hallsLoading ? "—" : String(activeHalls.length),
      description: "Active halls",
      icon: Grid3X3,
      trend: hallsLoading ? "" : `${totalSeats} total seats`,
      link: "/admin/halls",
    },
    {
      title: "Seat Utilization",
      value: reportsLoading ? "—" : latestUtilPercent === null ? "—" : `${latestUtilPercent}%`,
      description: "From latest saved plan",
      icon: TrendingUp,
      trend: reportsLoading ? "" : `${savedPlansCount} saved plan(s)` ,
      link: "/admin/reports",
    },
    {
      title: "Upcoming Exams",
      value: examsLoading ? "—" : String(upcomingExams.length),
      description: "Scheduled/ongoing",
      icon: Calendar,
      trend: examsLoading
        ? ""
        : nextExam
          ? `Next: ${formatDateShort((nextExam as any)._date ?? tsToDate((nextExam as any).date))}`
          : "No upcoming exams",
      link: "/admin/seating",
    },
  ];

  const recentReports = (reports as any[]).slice(0, 3);

  const reportExamIds = new Set((reports as any[]).map((r) => (r as any)?.examId).filter(Boolean));
  const pendingItems: string[] = [];
  if (!studentsLoading && (students as any[]).length === 0) pendingItems.push("No students imported yet. Import a CSV in Students.");
  if (!subjectsLoading && (subjects as any[]).length === 0) pendingItems.push("No subjects created yet. Add subjects in Subjects & Exams.");
  if (!hallsLoading && activeHalls.length === 0) pendingItems.push("No active halls configured yet. Add/activate halls in Halls.");
  if (!examsLoading && (exams as any[]).length === 0) pendingItems.push("No exams created yet. Create an exam in Subjects & Exams.");
  if (!examsLoading && nextExam?.id && !reportExamIds.has(nextExam.id)) {
    pendingItems.push(`No saved seating plan for next exam: ${(nextExam as any).name || "(unnamed)"}`);
  }
  if (!reportsLoading && savedPlansCount === 0) pendingItems.push("No saved seating plans yet. Generate a plan and click Save to Database.");

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of the exam seating management system
        </p>
      </div>

      {!isLoading && hasError && (
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="text-lg">Dashboard data couldn’t be loaded</CardTitle>
            <CardDescription>Check Firebase connectivity and refresh.</CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="border-2 transition-colors hover:border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-primary">{stat.trend}</span>
                <Link to={stat.link}>
                  <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs">
                    View <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Quick Actions */}
        <Card className="border-2">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common administrative tasks</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Link to="/admin/students">
              <Button variant="outline" className="w-full justify-start gap-3">
                <Users className="h-4 w-4" />
                Add or Import Students
              </Button>
            </Link>
            <Link to="/admin/exams">
              <Button variant="outline" className="w-full justify-start gap-3">
                <Calendar className="h-4 w-4" />
                Create Subjects & Exams
              </Button>
            </Link>
            <Link to="/admin/seating">
              <Button variant="outline" className="w-full justify-start gap-3">
                <Grid3X3 className="h-4 w-4" />
                Generate Seating Plan
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Recent Allocations */}
        <Card className="border-2">
          <CardHeader>
            <CardTitle>Recent Allocations</CardTitle>
            <CardDescription>Latest seating plans generated</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {!reportsLoading && recentReports.length === 0 && (
                <div className="text-sm text-muted-foreground">No saved plans yet.</div>
              )}

              {recentReports.map((r: any) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between border-b border-border pb-4 last:border-0 last:pb-0"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">{r.examName || "Seating Plan"}</p>
                    <p className="text-xs text-muted-foreground">
                      {safeNumber(r.hallsUsed)} hall(s) • {safeNumber(r.studentsAllocated)} students • {safeNumber(r.utilizationPercent)}% utilized
                    </p>
                  </div>
                  <Badge variant="secondary">Saved</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts Section */}
      <Card className="border-2 border-destructive/30 bg-destructive/5">
        <CardHeader className="flex flex-row items-center gap-4 pb-2">
          <AlertTriangle className="h-5 w-5 text-destructive" />
          <div>
            <CardTitle className="text-base">Pending Actions</CardTitle>
            <CardDescription>Items requiring your attention</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-foreground">
            {!isLoading && pendingItems.length === 0 && (
              <li className="text-muted-foreground">No pending actions.</li>
            )}
            {!isLoading && pendingItems.slice(0, 3).map((txt) => (
              <li key={txt} className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-destructive" />
                <span>{txt}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
