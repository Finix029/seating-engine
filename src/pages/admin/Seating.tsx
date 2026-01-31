import { useState, useMemo } from "react";
import { Play, Download, RefreshCw, Eye, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { HallVisualization } from "@/components/seating/HallVisualization";
import { useStudents } from "@/hooks/useStudents";
import { useHalls } from "@/hooks/useHalls";
import { useExams } from "@/hooks/useExams";
import { useRules } from "@/hooks/useRules";
import { useAllocations, useBulkAddAllocations, useDeleteAllocationsByExam } from "@/hooks/useAllocations";
import { useAddReport } from "@/hooks/useReports";
import { 
  allocateSeating, 
  validateAllocation,
  type StudentForAllocation, 
  type HallForAllocation,
  type AllocationResult,
} from "@/lib/seatingAlgorithm";
import type { Department } from "@/types";
import { useToast } from "@/hooks/use-toast";

export default function Seating() {
  const [selectedExam, setSelectedExam] = useState<string>("");
  const [selectedHall, setSelectedHall] = useState<string>("all");
  const [isGenerating, setIsGenerating] = useState(false);
  const [allocationResult, setAllocationResult] = useState<AllocationResult | null>(null);
  const [viewHall, setViewHall] = useState<string>("all");
  
  const { toast } = useToast();
  
  // Fetch data from Firebase
  const { data: students = [], isLoading: loadingStudents } = useStudents();
  const { data: halls = [], isLoading: loadingHalls } = useHalls();
  const { data: exams = [], isLoading: loadingExams } = useExams();
  const { data: rules = [], isLoading: loadingRules } = useRules();
  const { data: savedAllocations = [], isLoading: loadingAllocations } = useAllocations(selectedExam || undefined);
  
  const bulkAddAllocations = useBulkAddAllocations();
  const deleteAllocationsByExam = useDeleteAllocationsByExam();
  const addReport = useAddReport();

  const isLoading = loadingStudents || loadingHalls || loadingExams || loadingRules;

  // Get active rules
  const activeRules = useMemo(() => {
    const ruleConfig = {
      preventDepartmentAdjacency: true,
      preventSubjectProximity: true,
      randomizeOrder: true,
    };
    
    rules.forEach(rule => {
      if (rule.isActive) {
        if (rule.type === 'department_adjacency') {
          ruleConfig.preventDepartmentAdjacency = true;
        }
        if (rule.type === 'subject_proximity') {
          ruleConfig.preventSubjectProximity = true;
        }
        if (rule.type === 'randomize') {
          ruleConfig.randomizeOrder = true;
        }
      }
    });
    
    return ruleConfig;
  }, [rules]);

  // Get selected exam details
  const selectedExamData = useMemo(() => {
    return exams.find(e => e.id === selectedExam);
  }, [exams, selectedExam]);

  // Prepare students for allocation
  const studentsForAllocation: StudentForAllocation[] = useMemo(() => {
    if (!selectedExamData) return [];

    const examSubjects = (selectedExamData.subjects ?? []).map(s => (s ?? '').trim()).filter(Boolean);
    if (examSubjects.length === 0) return [];

    const examDepartments = (selectedExamData.departments ?? []).map(d => (d ?? '').trim()).filter(Boolean);
    const examYears = (selectedExamData.years ?? []).filter((y: any) => typeof y === 'number');

    return students
      .filter(s => {
        const sSubject = (s.subject ?? '').trim();
        if (!examSubjects.includes(sSubject)) return false;

        if (examDepartments.length === 0) return true;
        if (!examDepartments.includes(String(s.department))) return false;

        if (examYears.length === 0) return true;
        return examYears.includes(Number(s.year));
      })
      .map(s => ({
        id: s.id!,
        rollNumber: s.rollNumber,
        name: s.name,
        department: s.department,
        subject: (s.subject ?? '').trim(),
      }));
  }, [students, selectedExamData]);

  // Prepare halls for allocation
  const hallsForAllocation: HallForAllocation[] = useMemo(() => {
    const availableHalls = halls.filter(h => h.isActive !== false);
    
    if (selectedHall === 'all') {
      return availableHalls.map(h => ({
        id: h.id!,
        name: h.name,
        block: h.block,
        floor: h.floor,
        rows: h.rows,
        columns: h.columns,
        capacity: h.capacity,
        blockedSeats: h.blockedSeats || [],
      }));
    }
    
    const hall = availableHalls.find(h => h.id === selectedHall);
    if (!hall) return [];
    
    return [{
      id: hall.id!,
      name: hall.name,
      block: hall.block,
      floor: hall.floor,
      rows: hall.rows,
      columns: hall.columns,
      capacity: hall.capacity,
      blockedSeats: hall.blockedSeats || [],
    }];
  }, [halls, selectedHall]);

  // Get current hall visualization data
  const currentVisualization = useMemo(() => {
    if (!allocationResult || allocationResult.allocations.length === 0) return null;
    
    const hallId = viewHall === 'all' 
      ? allocationResult.hallAllocations[0]?.hallId 
      : viewHall;
    
    const hall = hallsForAllocation.find(h => h.id === hallId);
    if (!hall) return null;
    
    const hallAllocations = allocationResult.allocations.filter(a => a.hallId === hallId);
    
    const seats = hallAllocations.map(a => ({
      row: a.row,
      column: a.column,
      seatNumber: a.seatNumber,
      studentId: a.studentId,
      rollNumber: a.rollNumber,
      studentName: a.studentName,
      department: a.department,
      isBlocked: false,
    }));
    
    // Add blocked seats
    hall.blockedSeats.forEach(bs => {
      if (!seats.find(s => s.row === bs.row && s.column === bs.column)) {
        seats.push({
          row: bs.row,
          column: bs.column,
          seatNumber: `${String.fromCharCode(65 + bs.row)}${bs.column + 1}`,
          studentId: '',
          rollNumber: '',
          studentName: '',
          department: 'CS' as Department,
          isBlocked: true,
        });
      }
    });
    
    return {
      hallId: hall.id,
      hallName: hall.name,
      rows: hall.rows,
      columns: hall.columns,
      seats,
    };
  }, [allocationResult, viewHall, hallsForAllocation]);

  // Handle generate allocation
  const handleGenerate = async () => {
    if (!selectedExam) {
      toast({
        title: "Select an exam",
        description: "Please select an exam to generate the seating plan.",
        variant: "destructive",
      });
      return;
    }

    if (studentsForAllocation.length === 0) {
      toast({
        title: "No students",
        description: "No students match this exam filters (subject/department/year). Map subjects or adjust exam settings.",
        variant: "destructive",
      });
      return;
    }

    if (hallsForAllocation.length === 0) {
      toast({
        title: "No halls",
        description: "There are no active halls available.",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    
    try {
      // Generate allocation
      const result = allocateSeating(
        selectedExam,
        studentsForAllocation,
        hallsForAllocation,
        activeRules
      );
      
      setAllocationResult(result);
      setViewHall(result.hallAllocations[0]?.hallId || 'all');
      
      // Validate result
      const validation = validateAllocation(result);
      
      if (validation.valid) {
        toast({
          title: "Seating plan generated!",
          description: `Successfully allocated ${result.statistics.studentsAllocated} students across ${result.statistics.hallsUsed} hall(s).`,
        });
      } else {
        toast({
          title: "Seating plan generated with warnings",
          description: validation.errors.join(' '),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Generation failed",
        description: "An error occurred while generating the seating plan.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Handle save allocation to Firebase
  const handleSaveAllocation = async () => {
    if (!allocationResult || !selectedExam) return;
    
    try {
      // Delete existing allocations for this exam
      await deleteAllocationsByExam.mutateAsync(selectedExam);
      
      // Save new allocations
      await bulkAddAllocations.mutateAsync(
        allocationResult.allocations.map((allocation) => ({
          examId: allocation.examId,
          hallId: allocation.hallId,
          studentId: allocation.studentId,
          row: allocation.row,
          column: allocation.column,
          seatNumber: allocation.seatNumber,
        }))
      );

      // Save a report entry (best-effort: don't fail the whole save if this fails)
      try {
        const years = (selectedExamData?.years ?? []).filter((y: any) => typeof y === "number");
        await addReport.mutateAsync({
          type: "seating_plan",
          examId: selectedExam,
          examName: selectedExamData?.name ?? "",
          subjects: (selectedExamData?.subjects ?? []).map((s) => (s ?? "").trim()).filter(Boolean),
          departments: (selectedExamData?.departments ?? []).map((d) => (d ?? "").trim()).filter(Boolean),
          years: years.length > 0 ? years : undefined,
          studentsAllocated: allocationResult.statistics.studentsAllocated,
          hallsUsed: allocationResult.statistics.hallsUsed,
          utilizationPercent: allocationResult.statistics.utilizationPercent,
          ruleViolations: allocationResult.statistics.ruleViolations,
        });
      } catch (err: any) {
        const code = err?.code ? String(err.code) : "";
        const message = err?.message ? String(err.message) : "";
        console.error("Report creation failed:", err);
        toast({
          title: "Saved plan, but report entry failed",
          description:
            code === "permission-denied"
              ? "Firestore denied writing to the reports collection (permission-denied). Update Firestore rules to allow admins to write reports."
              : (message || code || "The seating plan was saved, but it could not be added to Reports."),
          variant: "destructive",
        });
      }
      
      toast({
        title: "Seating plan saved!",
        description: `Saved ${allocationResult.allocations.length} seat allocations to database.`,
      });
    } catch (error) {
      toast({
        title: "Save failed",
        description: "An error occurred while saving the seating plan.",
        variant: "destructive",
      });
    }
  };

  const handleLoadSaved = async () => {
    if (!selectedExam) {
      toast({
        title: "Select an exam",
        description: "Please select an exam first.",
        variant: "destructive",
      });
      return;
    }

    if (!savedAllocations || savedAllocations.length === 0) {
      toast({
        title: "No saved plan",
        description: "No saved allocations found for this exam.",
        variant: "destructive",
      });
      return;
    }

    const studentById = new Map<string, any>((students ?? []).map((s: any) => [s.id, s]));
    const hallById = new Map<string, any>((halls ?? []).map((h: any) => [h.id, h]));

    const allocations = (savedAllocations as any[])
      .map((a) => {
        const s = studentById.get(a.studentId);
        if (!s) return null;
        return {
          examId: a.examId,
          hallId: a.hallId,
          studentId: a.studentId,
          row: a.row,
          column: a.column,
          seatNumber: a.seatNumber,
          studentName: s.name,
          rollNumber: s.rollNumber,
          department: s.department as Department,
          subject: (s.subject ?? "").trim(),
        };
      })
      .filter(Boolean);

    const byHall: Record<string, any[]> = {};
    allocations.forEach((a: any) => {
      byHall[a.hallId] ||= [];
      byHall[a.hallId].push(a);
    });

    const hallAllocations = Object.entries(byHall)
      .map(([hallId, hallAllocs]) => {
        const hall = hallById.get(hallId);
        const rows = hall?.rows ?? 0;
        const cols = hall?.columns ?? 0;
        const blocked = (hall?.blockedSeats ?? []).length;
        const seatsAvailable = rows * cols - blocked;

        const distribution: Record<Department, number> = {
          CS: 0,
          EC: 0,
          ME: 0,
          CE: 0,
          EE: 0,
          IT: 0,
        };

        hallAllocs.forEach((a: any) => {
          distribution[a.department as Department] = (distribution[a.department as Department] ?? 0) + 1;
        });

        const util = seatsAvailable > 0 ? Math.round((hallAllocs.length / seatsAvailable) * 100) : 0;

        return {
          hallId,
          hallName: hall?.name ?? hallId,
          seatsUsed: hallAllocs.length,
          seatsAvailable,
          utilizationPercent: util,
          departmentDistribution: distribution,
        };
      })
      .sort((a, b) => a.hallName.localeCompare(b.hallName));

    const totalSeatsAvailable = hallAllocations.reduce((sum: number, h: any) => sum + (h.seatsAvailable ?? 0), 0);

    const result: AllocationResult = {
      success: true,
      allocations: allocations as any,
      statistics: {
        totalStudents: allocations.length,
        studentsAllocated: allocations.length,
        studentsUnallocated: 0,
        hallsUsed: hallAllocations.length,
        totalSeatsUsed: allocations.length,
        totalSeatsAvailable,
        utilizationPercent:
          totalSeatsAvailable > 0 ? Math.round((allocations.length / totalSeatsAvailable) * 100) : 0,
        ruleViolations: 0,
        violations: [],
      },
      hallAllocations: hallAllocations as any,
    };

    setAllocationResult(result);
    setViewHall(result.hallAllocations[0]?.hallId || "all");
    toast({
      title: "Loaded saved plan",
      description: `Loaded ${allocations.length} saved allocation(s).`,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Seating Plan</h1>
          <p className="text-muted-foreground">
            Generate and view exam seating allocations
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" disabled>
            <Download className="h-4 w-4" />
            Export PDF
          </Button>
          <Button variant="outline" className="gap-2" disabled>
            <Download className="h-4 w-4" />
            Export Excel
          </Button>
        </div>
      </div>

      {/* Data Status */}
      {(students.length === 0 || halls.length === 0 || exams.length === 0) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Setup Required</AlertTitle>
          <AlertDescription>
            {students.length === 0 && "No students found. "}
            {halls.length === 0 && "No halls found. "}
            {exams.length === 0 && "No exams found. "}
            Please add data from the respective pages first.
          </AlertDescription>
        </Alert>
      )}

      {/* Generation Controls */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle>Generate Seating Plan</CardTitle>
          <CardDescription>
            Select an exam and generate optimized seating allocation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Exam</label>
              <Select value={selectedExam} onValueChange={setSelectedExam}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Exam" />
                </SelectTrigger>
                <SelectContent>
                  {exams.map(exam => (
                    <SelectItem key={exam.id} value={exam.id!}>
                      {exam.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Halls</label>
              <Select value={selectedHall} onValueChange={setSelectedHall}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Hall" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Active Halls</SelectItem>
                  {halls.filter(h => h.isActive !== false).map(hall => (
                    <SelectItem key={hall.id} value={hall.id!}>
                      {hall.name} ({hall.capacity} seats)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button 
              onClick={handleGenerate} 
              disabled={isGenerating || !selectedExam}
              className="gap-2"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Generate Plan
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => void handleLoadSaved()}
              disabled={!selectedExam || loadingAllocations}
              className="gap-2"
            >
              <Eye className="h-4 w-4" />
              Load Saved
            </Button>
            {allocationResult && (
              <Button 
                variant="outline"
                onClick={handleSaveAllocation}
                disabled={bulkAddAllocations.isPending}
                className="gap-2"
              >
                <CheckCircle2 className="h-4 w-4" />
                Save to Database
              </Button>
            )}
          </div>
          
          {/* Active Rules Info */}
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="text-sm text-muted-foreground">Active Rules:</span>
            {activeRules.preventDepartmentAdjacency && (
              <Badge variant="secondary">No Same Department Adjacent</Badge>
            )}
            {activeRules.preventSubjectProximity && (
              <Badge variant="secondary">Subject Distribution</Badge>
            )}
            {activeRules.randomizeOrder && (
              <Badge variant="secondary">Randomized Order</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats Summary */}
      {allocationResult && (
        <div className="grid gap-4 md:grid-cols-5">
          <Card className="border-2">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-foreground">
                {allocationResult.statistics.studentsAllocated}
              </div>
              <p className="text-sm text-muted-foreground">Students Allocated</p>
            </CardContent>
          </Card>
          <Card className="border-2">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-foreground">
                {allocationResult.statistics.hallsUsed}
              </div>
              <p className="text-sm text-muted-foreground">Halls Used</p>
            </CardContent>
          </Card>
          <Card className="border-2">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-foreground">
                {allocationResult.statistics.totalSeatsUsed}
              </div>
              <p className="text-sm text-muted-foreground">Seats Used</p>
            </CardContent>
          </Card>
          <Card className="border-2">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-primary">
                {allocationResult.statistics.utilizationPercent}%
              </div>
              <p className="text-sm text-muted-foreground">Utilization</p>
            </CardContent>
          </Card>
          <Card className="border-2">
            <CardContent className="p-4">
              <div className={`text-2xl font-bold ${
                allocationResult.statistics.ruleViolations > 0 
                  ? 'text-destructive' 
                  : 'text-primary'
              }`}>
                {allocationResult.statistics.ruleViolations}
              </div>
              <p className="text-sm text-muted-foreground">Rule Violations</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Unallocated Warning */}
      {allocationResult && allocationResult.statistics.studentsUnallocated > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Insufficient Capacity</AlertTitle>
          <AlertDescription>
            {allocationResult.statistics.studentsUnallocated} students could not be allocated. 
            Total available seats: {allocationResult.statistics.totalSeatsAvailable}, 
            Total students: {allocationResult.statistics.totalStudents}.
            Please add more halls or increase hall capacity.
          </AlertDescription>
        </Alert>
      )}

      {/* Hall Allocations Summary */}
      {allocationResult && allocationResult.hallAllocations.length > 1 && (
        <Card className="border-2">
          <CardHeader>
            <CardTitle>Hall-wise Allocation Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {allocationResult.hallAllocations.map(ha => (
                <Card key={ha.hallId} className="border">
                  <CardContent className="p-4">
                    <h4 className="font-semibold">{ha.hallName}</h4>
                    <p className="text-sm text-muted-foreground mb-2">
                      {ha.seatsUsed} / {ha.seatsAvailable} seats ({ha.utilizationPercent}%)
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(ha.departmentDistribution)
                        .filter(([_, count]) => count > 0)
                        .map(([dept, count]) => (
                          <Badge key={dept} variant="outline" className="text-xs">
                            {dept}: {count}
                          </Badge>
                        ))}
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="mt-2 w-full"
                      onClick={() => setViewHall(ha.hallId)}
                    >
                      View Hall
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Hall Visualization */}
      {currentVisualization && (
        <Card className="border-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>{currentVisualization.hallName}</CardTitle>
              <CardDescription>
                {currentVisualization.rows} rows × {currentVisualization.columns} columns • 
                {currentVisualization.seats.filter(s => !s.isBlocked).length} seats allocated
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {allocationResult && allocationResult.hallAllocations.length > 1 && (
                <Select value={viewHall} onValueChange={setViewHall}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {allocationResult.hallAllocations.map(ha => (
                      <SelectItem key={ha.hallId} value={ha.hallId}>
                        {ha.hallName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Button variant="outline" size="sm" className="gap-2">
                <Eye className="h-4 w-4" />
                Full Screen
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <HallVisualization
              rows={currentVisualization.rows}
              columns={currentVisualization.columns}
              seats={currentVisualization.seats}
            />
          </CardContent>
        </Card>
      )}

      {/* No Allocation Yet */}
      {!allocationResult && (
        <Card className="border-2 border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Play className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Seating Plan Generated</h3>
            <p className="text-muted-foreground max-w-md">
              Select an exam and click "Generate Plan" to create an optimized seating arrangement 
              that minimizes cheating possibilities by ensuring no adjacent students from the same department.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
