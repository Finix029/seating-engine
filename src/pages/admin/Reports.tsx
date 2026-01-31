import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Calendar, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { HallVisualization } from "@/components/seating/HallVisualization";
import { useReports } from "@/hooks/useReports";
import { useExams } from "@/hooks/useExams";
import { useHalls } from "@/hooks/useHalls";
import { useStudents } from "@/hooks/useStudents";
import { useAllAllocations } from "@/hooks/useAllocations";
import type { ReportDoc } from "@/integrations/firebase";
import type { Department } from "@/types";

function formatTimestamp(ts: any) {
  try {
    const d = ts?.toDate?.() ? ts.toDate() : null;
    if (!d) return "";
    return d.toLocaleString();
  } catch {
    return "";
  }
}

function tsToMillis(ts: any): number {
  try {
    const d = ts?.toDate?.() ? ts.toDate() : null;
    return d ? d.getTime() : 0;
  } catch {
    return 0;
  }
}

function reportSummary(r: ReportDoc) {
  const subjects = (r.subjects ?? []).filter(Boolean).join(", ");
  const depts = (r.departments ?? []).filter(Boolean).join(", ");
  const years = (r.years ?? []).length ? ` • Years: ${(r.years ?? []).join(", ")}` : "";
  const filters = [subjects ? `Subjects: ${subjects}` : "", depts ? `Depts: ${depts}` : ""]
    .filter(Boolean)
    .join(" • ");

  const stats = `${r.studentsAllocated} students • ${r.hallsUsed} hall(s) • ${r.utilizationPercent}% utilized • ${r.ruleViolations} violation(s)`;
  return `${filters}${filters ? " • " : ""}${stats}${years}`;
}

function buildHallSeats(params: {
  hall: any;
  allocations: any[];
  studentById: Map<string, any>;
}) {
  const { hall, allocations, studentById } = params;
  if (!hall) return [] as any[];

  const blockedSet = new Set(
    ((hall as any).blockedSeats ?? []).map((s: any) => `${s.row},${s.column}`)
  );
  const allocationByPos = new Map<string, any>();
  allocations.forEach((a) => {
    if (typeof a?.row !== "number" || typeof a?.column !== "number") return;
    allocationByPos.set(`${a.row},${a.column}`, a);
  });

  const out: any[] = [];
  const rows = Number((hall as any).rows ?? 0);
  const columns = Number((hall as any).columns ?? 0);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const key = `${r},${c}`;
      const isBlocked = blockedSet.has(key);
      const allocation = allocationByPos.get(key);
      const student = allocation?.studentId ? studentById.get(String(allocation.studentId)) : undefined;

      out.push({
        row: r,
        column: c,
        seatNumber: `${String.fromCharCode(65 + r)}${c + 1}`,
        isBlocked,
        ...(allocation && !isBlocked
          ? {
              studentId: String(allocation.studentId),
              rollNumber: student?.rollNumber ?? "",
              studentName: student?.name ?? "",
              department: (student?.department as Department | undefined) ?? undefined,
            }
          : {}),
      });
    }
  }
  return out;
}

export default function Reports() {
  const { data: reports = [], isLoading, isError } = useReports();
  const { data: exams = [] } = useExams();
  const { data: halls = [] } = useHalls();
  const { data: students = [] } = useStudents();
  const { data: allAllocations = [], isLoading: loadingAllocs } = useAllAllocations();

  const hallById = useMemo(() => new Map<string, any>((halls as any[]).map((h) => [String(h.id), h])), [halls]);
  const studentById = useMemo(
    () => new Map<string, any>((students as any[]).map((s) => [String(s.id), s])),
    [students]
  );

  const allocationsByExamId = useMemo(() => {
    const byExam: Record<string, any[]> = {};
    (allAllocations as any[]).forEach((a) => {
      if (!a?.examId) return;
      const examId = String(a.examId);
      byExam[examId] ||= [];
      byExam[examId].push(a);
    });
    return byExam;
  }, [allAllocations]);

  const derivedReports = useMemo(() => {
    if ((reports as any[]).length > 0) return [] as any[];
    if (loadingAllocs) return [] as any[];

    const examById = new Map<string, any>((exams as any[]).map((e) => [e.id, e]));
    const hallById = new Map<string, any>((halls as any[]).map((h) => [h.id, h]));

    const byExam: Record<string, any[]> = {};
    (allAllocations as any[]).forEach((a) => {
      if (!a?.examId) return;
      byExam[a.examId] ||= [];
      byExam[a.examId].push(a);
    });

    const rows = Object.entries(byExam).map(([examId, allocs]) => {
      const exam = examById.get(examId);
      const hallIds = Array.from(new Set(allocs.map((a: any) => a.hallId).filter(Boolean)));
      const hallsUsed = hallIds.length;
      const studentsAllocated = allocs.length;

      const seatsAvailable = hallIds.reduce((sum, hid) => {
        const h = hallById.get(hid);
        if (!h) return sum;
        const blocked = (h.blockedSeats ?? []).length;
        const rows = Number(h.rows ?? 0);
        const cols = Number(h.columns ?? 0);
        const cap = Number(h.capacity ?? 0);
        const computed = rows > 0 && cols > 0 ? rows * cols - blocked : cap;
        return sum + (Number.isFinite(computed) ? computed : 0);
      }, 0);

      const utilizationPercent = seatsAvailable > 0 ? Math.round((studentsAllocated / seatsAvailable) * 100) : 0;
      const createdAt = allocs
        .slice()
        .sort((a: any, b: any) => tsToMillis(b.createdAt) - tsToMillis(a.createdAt))[0]?.createdAt;

      return {
        id: `derived:${examId}`,
        type: "seating_plan",
        examId,
        examName: exam?.name ?? "Seating Plan",
        subjects: (exam?.subjects ?? []).filter(Boolean),
        departments: (exam?.departments ?? []).filter(Boolean),
        years: (exam?.years ?? []).filter((y: any) => typeof y === "number"),
        studentsAllocated,
        hallsUsed,
        utilizationPercent,
        ruleViolations: 0,
        createdAt,
        derived: true,
      };
    });

    rows.sort((a: any, b: any) => tsToMillis(b.createdAt) - tsToMillis(a.createdAt));
    return rows;
  }, [reports, exams, halls, allAllocations, loadingAllocs]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Reports</h1>
        <p className="text-muted-foreground">
          Saved seating plans (latest first)
        </p>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center h-40">
          <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {!isLoading && isError && (
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="text-lg">Could not load reports</CardTitle>
            <CardDescription>Check your Firebase connection and try again.</CardDescription>
          </CardHeader>
        </Card>
      )}

      {!isLoading && !isError && reports.length === 0 && derivedReports.length === 0 && !loadingAllocs && (
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="text-lg">No saved plans yet</CardTitle>
            <CardDescription>Generate a seating plan and click “Save to Database” to create a report entry.</CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Reports Grid */}
      {!isLoading && !isError && (reports.length > 0 || derivedReports.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {(reports.length > 0 ? reports : derivedReports).map((report: any) => (
            <Card key={report.id} className="border-2 transition-colors hover:border-primary/20">
              <CardHeader>
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg">{report.examName || "Seating Plan"}</CardTitle>
                    <CardDescription>{reportSummary(report as ReportDoc)}</CardDescription>
                    {(report as any).derived && (
                      <div className="mt-1 text-xs text-muted-foreground">
                        Derived from allocations (report entry may not have been written).
                      </div>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-3">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" disabled={loadingAllocs}>
                        View seating chart
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-5xl">
                      <DialogHeader>
                        <DialogTitle>{report.examName || "Seating Plan"}</DialogTitle>
                        <DialogDescription>
                          Seating chart rendered from saved allocations (no image upload).
                        </DialogDescription>
                      </DialogHeader>

                      {(() => {
                        const examId = String(report.examId ?? "");
                        const allocs = allocationsByExamId[examId] ?? [];
                        if (allocs.length === 0) {
                          return (
                            <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                              No allocations found for this exam yet.
                            </div>
                          );
                        }

                        const hallIds = Array.from(
                          new Set(allocs.map((a: any) => a?.hallId).filter(Boolean).map((x: any) => String(x)))
                        );

                        return (
                          <div className="space-y-8">
                            {hallIds.map((hallId) => {
                              const hall = hallById.get(hallId);
                              const hallAllocs = allocs.filter((a: any) => String(a?.hallId) === hallId);

                              if (!hall) {
                                return (
                                  <div key={hallId} className="rounded-lg border border-border p-4">
                                    <div className="text-sm font-medium">Hall: {hallId}</div>
                                    <div className="text-sm text-muted-foreground">
                                      Hall details not found.
                                    </div>
                                  </div>
                                );
                              }

                              const seats = buildHallSeats({
                                hall,
                                allocations: hallAllocs,
                                studentById,
                              });

                              return (
                                <div key={hallId} className="space-y-3">
                                  <div className="flex flex-wrap items-end justify-between gap-2">
                                    <div>
                                      <div className="text-base font-semibold">{hall.name}</div>
                                      <div className="text-sm text-muted-foreground">
                                        Block {hall.block ?? "-"} • Floor {hall.floor ?? "-"} • {hallAllocs.length} seats allocated
                                      </div>
                                    </div>
                                  </div>
                                  <div className="rounded-lg border border-border p-4">
                                    <HallVisualization
                                      rows={Number(hall.rows ?? 0)}
                                      columns={Number(hall.columns ?? 0)}
                                      seats={seats}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </DialogContent>
                  </Dialog>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  Saved: {formatTimestamp((report as ReportDoc).createdAt) || ""}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
