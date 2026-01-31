import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, 
  MapPin, 
  Building2, 
  Grid3X3,
  Calendar,
  Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HallVisualization } from "@/components/seating/HallVisualization";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/contexts/AuthContext";
import { useStudent } from "@/hooks/useStudents";
import { useAllocationsForStudent } from "@/hooks/useAllocations";
import { useExams } from "@/hooks/useExams";
import { useHalls } from "@/hooks/useHalls";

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

function formatExamDate(ts: any) {
  const d = tsToDate(ts);
  return d ? d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) : "-";
}

function studentMatchesExam(student: any, exam: any) {
  if (!student || !exam) return false;

  const examDepartments = Array.isArray(exam?.departments) ? (exam.departments as string[]) : [];
  const examYears = Array.isArray(exam?.years) ? (exam.years as number[]) : undefined;
  const examSubjects = Array.isArray(exam?.subjects) ? (exam.subjects as string[]) : [];

  const studentDepartment = student?.department as string | undefined;
  const studentYear = student?.year as number | undefined;

  const studentSubjects: string[] = Array.isArray(student?.subjects)
    ? (student.subjects as string[])
    : student?.subject
      ? [String(student.subject)]
      : [];

  const deptOk = examDepartments.length === 0 || (!!studentDepartment && examDepartments.includes(studentDepartment));
  const yearOk = !examYears || examYears.length === 0 || (typeof studentYear === "number" && examYears.includes(studentYear));
  const subjectOk = examSubjects.length === 0 || studentSubjects.some((s) => examSubjects.includes(s));

  return deptOk && yearOk && subjectOk;
}

export default function SeatFinder() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const studentId = user?.studentId;

  const { data: student, isLoading: loadingStudent } = useStudent(studentId || "");
  const { data: allocations = [], isLoading: loadingAllocations } = useAllocationsForStudent(studentId);
  const { data: exams = [], isLoading: loadingExams } = useExams();
  const { data: halls = [], isLoading: loadingHalls } = useHalls();

  const allocationsByExamId = useMemo(() => {
    const m = new Map<string, any>();
    (allocations as any[]).forEach((a) => {
      if (a?.examId) m.set(String(a.examId), a);
    });
    return m;
  }, [allocations]);

  const hallsById = useMemo(() => {
    const m = new Map<string, any>();
    (halls as any[]).forEach((h) => {
      if (h?.id) m.set(String(h.id), h);
    });
    return m;
  }, [halls]);

  const assignedExams = useMemo(() => {
    // Only show exams where a seat is assigned (i.e., an allocation exists for the student).
    const assignedExamIds = Array.from(allocationsByExamId.keys());
    if (assignedExamIds.length === 0) return [] as any[];

    const examById = new Map<string, any>((exams as any[]).map((e) => [String(e?.id), e]));
    const resolved = assignedExamIds
      .map((id) => examById.get(id) ?? { id, name: "Exam", date: null })
      .filter((e) => {
        // If we have an exam doc, optionally enforce student eligibility matching.
        // If exam doc is missing (fallback), keep it so the student can still see their seat.
        const hasDoc = !!(e as any)?.date || (e as any)?.name !== "Exam";
        return student && hasDoc ? studentMatchesExam(student, e) : true;
      });

    resolved.sort((a, b) => {
      const da = tsToDate(a?.date)?.getTime() ?? Number.POSITIVE_INFINITY;
      const db = tsToDate(b?.date)?.getTime() ?? Number.POSITIVE_INFINITY;
      return da - db;
    });

    return resolved;
  }, [allocationsByExamId, exams, student]);

  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);

  useEffect(() => {
    if (selectedExamId) return;
    const first = assignedExams[0]?.id as string | undefined;
    if (first) {
      setSelectedExamId(first);
      return;
    }
    const firstAllocationExamId = (allocations as any[])[0]?.examId as string | undefined;
    if (firstAllocationExamId) {
      setSelectedExamId(firstAllocationExamId);
    }
  }, [allocations, assignedExams, selectedExamId]);

  const selectedExam = useMemo(() => {
    const all = exams as any[];
    if (!selectedExamId) return null;
    return all.find((e) => String(e?.id) === String(selectedExamId)) ?? null;
  }, [exams, selectedExamId]);

  const selectedAllocation = selectedExamId ? (allocationsByExamId.get(String(selectedExamId)) as any | undefined) : undefined;
  const selectedHall = selectedAllocation?.hallId ? (hallsById.get(String(selectedAllocation.hallId)) as any | undefined) : undefined;

  const highlight = selectedAllocation
    ? { row: selectedAllocation.row as number, column: selectedAllocation.column as number }
    : null;

  const seats = (() => {
    if (!selectedHall || !highlight) return [];
    const blockedSet = new Set(
      ((selectedHall as any).blockedSeats ?? []).map((s: any) => `${s.row},${s.column}`)
    );
    const out: any[] = [];
    for (let r = 0; r < (selectedHall as any).rows; r++) {
      for (let c = 0; c < (selectedHall as any).columns; c++) {
        const isBlocked = blockedSet.has(`${r},${c}`);
        const isHighlighted = r === highlight.row && c === highlight.column;
        out.push({
          row: r,
          column: c,
          seatNumber: `${String.fromCharCode(65 + r)}${c + 1}`,
          isBlocked,
          ...(isHighlighted
            ? {
                studentId: studentId || "current",
                rollNumber: (student as any)?.rollNumber ?? "",
                studentName: (student as any)?.name ?? "",
                department: (student as any)?.department,
                isHighlighted: true,
              }
            : {}),
        });
      }
    }
    return out;
  })();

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
              <p className="text-xs text-muted-foreground">Find Your Seat</p>
            </div>
          </div>
          <Link to="/">
            <Button variant="ghost" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Home
            </Button>
          </Link>
        </div>
      </header>

      <main className="container py-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">My Seat</h2>
              <p className="text-sm text-muted-foreground">
                View only the exams where a seat is assigned.
              </p>
            </div>
            <Button variant="outline" onClick={() => void logout().then(() => navigate("/login"))}>
              Sign out
            </Button>
          </div>

          {!loadingStudent && student && (
            <div className="grid gap-4 md:grid-cols-3">
              <Card className="border-2 md:col-span-1">
                <CardHeader>
                  <CardTitle className="text-lg">Student Details</CardTitle>
                  <CardDescription>Your profile information</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div className="text-muted-foreground">Name</div>
                    <div className="col-span-2 font-medium text-foreground">{(student as any)?.name ?? ""}</div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div className="text-muted-foreground">Roll No</div>
                    <div className="col-span-2 font-mono font-medium text-foreground">{(student as any)?.rollNumber ?? ""}</div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div className="text-muted-foreground">Department</div>
                    <div className="col-span-2 font-medium text-foreground">{(student as any)?.department ?? ""}</div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div className="text-muted-foreground">Year</div>
                    <div className="col-span-2 font-medium text-foreground">{(student as any)?.year ?? "-"}</div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-2 md:col-span-2">
                <CardHeader>
                  <CardTitle className="text-lg">Summary</CardTitle>
                  <CardDescription>Quick view of your assigned seats</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-sm text-muted-foreground">Assigned exams</p>
                    <p className="text-2xl font-bold text-foreground">{assignedExams.length}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Selected seat</p>
                    <p className="text-lg font-semibold text-foreground">
                      {selectedAllocation?.seatNumber ? selectedAllocation.seatNumber : "-"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {selectedHall?.name ? `Hall: ${selectedHall.name}` : ""}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {(loadingStudent || loadingAllocations || loadingExams || loadingHalls) && (
            <Card className="border-2">
              <CardHeader>
                <CardTitle className="text-lg">Loading…</CardTitle>
                <CardDescription>Fetching your exams and seating plan.</CardDescription>
              </CardHeader>
            </Card>
          )}

          {!loadingAllocations && !loadingStudent && !!student && (allocations as any[]).length === 0 && (
            <Card className="border-2">
              <CardHeader>
                <CardTitle className="text-lg">No seat assigned yet</CardTitle>
                <CardDescription>
                  The admin hasn’t saved a seating plan for you yet.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>

        {/* Upcoming exams + seat view */}
        {!loadingStudent && !loadingAllocations && !!student && assignedExams.length > 0 && (
          <div className="mx-auto mt-8 max-w-6xl space-y-6">
            <div className="grid gap-6 lg:grid-cols-4">
              <Card className="border-2 lg:col-span-1">
                <CardHeader>
                  <CardTitle className="text-lg">Seat Assigned</CardTitle>
                  <CardDescription>
                    Select an exam to view your seat.
                  </CardDescription>
                </CardHeader>
                <CardContent className="max-h-[520px] space-y-2 overflow-auto pr-1">
                  {assignedExams.map((e) => {
                    const id = String((e as any)?.id);
                    const isSelected = String(selectedExamId) === id;

                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelectedExamId(id)}
                        className={
                          "w-full rounded-lg border p-3 text-left transition hover:bg-muted/50 " +
                          (isSelected ? "border-primary bg-primary/5" : "border-border")
                        }
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-medium text-foreground">{(e as any)?.name ?? "Exam"}</p>
                            <p className="text-xs text-muted-foreground">{formatExamDate((e as any)?.date)}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <Badge variant="default">Seat assigned</Badge>
                            {!!(e as any)?.startTime && (
                              <span className="text-xs text-muted-foreground">
                                {(e as any).startTime}{(e as any)?.endTime ? ` - ${(e as any).endTime}` : ""}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </CardContent>
              </Card>

              <div className="space-y-6 lg:col-span-3">
                {/* Selected exam details */}
                <Card className="border-2">
                  <CardHeader>
                    <CardTitle className="text-lg">Exam Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground">Exam</p>
                      <p className="font-semibold text-foreground">{(selectedExam as any)?.name ?? "Exam"}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <p className="text-foreground">{formatExamDate((selectedExam as any)?.date)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <p className="text-foreground">
                        {(selectedExam as any)?.startTime ?? ""}{" "}
                        {(selectedExam as any)?.endTime ? `- ${(selectedExam as any).endTime}` : ""}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {!selectedAllocation && (
                  <Card className="border-2">
                    <CardHeader>
                      <CardTitle className="text-lg">Seat not assigned yet</CardTitle>
                      <CardDescription>
                        The admin hasn’t saved a seating plan for this exam yet.
                      </CardDescription>
                    </CardHeader>
                  </Card>
                )}

                {selectedAllocation && selectedHall && highlight && (
                  <>
                    <Card className="border-2 border-primary">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl">
                          <MapPin className="h-5 w-5 text-primary" />
                          Your Seat Location
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-6 md:grid-cols-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                              <Building2 className="h-6 w-6 text-primary" />
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Hall</p>
                              <p className="text-lg font-bold text-foreground">{(selectedHall as any)?.name ?? ""}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                              <MapPin className="h-6 w-6 text-primary" />
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Location</p>
                              <p className="text-lg font-bold text-foreground">
                                Block {(selectedHall as any)?.block ?? "-"}, Floor {(selectedHall as any)?.floor ?? "-"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
                              <Grid3X3 className="h-6 w-6 text-primary-foreground" />
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Seat Number</p>
                              <p className="text-2xl font-bold text-primary">{selectedAllocation.seatNumber ?? ""}</p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border-2">
                      <CardHeader>
                        <CardTitle>Hall Layout</CardTitle>
                        <CardDescription>
                          Your seat is highlighted in the map below.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <HallVisualization
                          rows={(selectedHall as any).rows}
                          columns={(selectedHall as any).columns}
                          seats={seats}
                          highlightedSeat={highlight}
                        />
                      </CardContent>
                    </Card>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
