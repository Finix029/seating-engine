import { useMemo, useRef, useState } from "react";
import { 
  Search, 
  Plus, 
  Upload, 
  Download, 
  MoreHorizontal,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import type { Student, Department } from "@/types";
import { DEPARTMENT_NAMES } from "@/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useStudents, useBulkAddStudents, useUpdateStudent, useBulkUpdateStudentSubjects } from "@/hooks/useStudents";
import { useToast } from "@/hooks/use-toast";
import { parseStudentsCsvFile, type ParsedStudentRow } from "@/lib/studentsCsv";
import { useSubjects } from "@/hooks/useSubjects";

const departmentColors: Record<Department, string> = {
  CS: "bg-dept-cs/10 text-dept-cs border-dept-cs/20",
  EC: "bg-dept-ec/10 text-dept-ec border-dept-ec/20",
  ME: "bg-dept-me/10 text-dept-me border-dept-me/20",
  CE: "bg-dept-ce/10 text-dept-ce border-dept-ce/20",
  EE: "bg-dept-ee/10 text-dept-ee border-dept-ee/20",
  IT: "bg-dept-it/10 text-dept-it border-dept-it/20",
};

export default function Students() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [bulkSubject, setBulkSubject] = useState<string>("__none__");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [csvFileName, setCsvFileName] = useState<string>("");
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [csvPreview, setCsvPreview] = useState<ParsedStudentRow[]>([]);
  const [csvStudents, setCsvStudents] = useState<ParsedStudentRow[]>([]);
  const [isParsing, setIsParsing] = useState(false);

  const { data: students = [], isLoading } = useStudents();
  const bulkAdd = useBulkAddStudents();
  const updateStudent = useUpdateStudent();
  const bulkUpdateSubjects = useBulkUpdateStudentSubjects();
  const { data: subjects = [] } = useSubjects();

  const subjectNames = useMemo(() => {
    return subjects
      .map((s: any) => (s?.name ?? "").trim())
      .filter(Boolean)
      .sort((a: string, b: string) => a.localeCompare(b));
  }, [subjects]);

  const filteredStudents = useMemo(() => {
    return (students as Student[]).filter((student) => {
      const matchesSearch =
        student.name.toLowerCase().includes(search.toLowerCase()) ||
        student.rollNumber.toLowerCase().includes(search.toLowerCase());
      const matchesDepartment = departmentFilter === "all" || student.department === departmentFilter;
      const matchesYear = yearFilter === "all" || String(student.year) === yearFilter;
      return matchesSearch && matchesDepartment && matchesYear;
    });
  }, [departmentFilter, search, students, yearFilter]);

  const bulkTargetStudentIds = useMemo(() => {
    return filteredStudents.map((s) => s.id).filter(Boolean) as string[];
  }, [filteredStudents]);

  const onBulkAssignSubject = async () => {
    if (subjectNames.length === 0) {
      toast({
        title: "Create subjects first",
        description: "Go to Subjects & Exams and add subject names.",
        variant: "destructive",
      });
      return;
    }

    if (bulkTargetStudentIds.length === 0) {
      toast({
        title: "No students in filter",
        description: "Adjust filters (department/year/search) to select students.",
        variant: "destructive",
      });
      return;
    }

    const nextSubject = bulkSubject === "__none__" ? "" : bulkSubject;

    try {
      await bulkUpdateSubjects.mutateAsync({ studentIds: bulkTargetStudentIds, subject: nextSubject });
      toast({
        title: "Subjects updated",
        description: `Updated ${bulkTargetStudentIds.length} student(s).`,
      });
    } catch (err: any) {
      const code = err?.code ? String(err.code) : "";
      const message = err?.message ? String(err.message) : "";
      toast({
        title: "Bulk update failed",
        description: code || message ? `${code ? `${code}: ` : ""}${message}` : "Check Firestore rules / network.",
        variant: "destructive",
      });
    }
  };

  const distinctSubjectsCount = useMemo(() => {
    return new Set((students as Student[]).map((s) => (s.subject ?? "").trim()).filter(Boolean)).size;
  }, [students]);

  const onPickCsv = async (file: File) => {
    setIsParsing(true);
    setCsvFileName(file.name);
    setCsvErrors([]);
    setCsvPreview([]);
    setCsvStudents([]);

    try {
      const parsed = await parseStudentsCsvFile(file);
      setCsvErrors(parsed.errors);
      setCsvPreview(parsed.preview);
      setCsvStudents(parsed.students);

      if (parsed.students.length > 0) {
        toast({
          title: "CSV loaded",
          description: `Parsed ${parsed.students.length} student(s). Review and import.`,
        });
      }
    } catch (e: any) {
      setCsvErrors([e?.message ?? "Failed to parse CSV"]);
    } finally {
      setIsParsing(false);
    }
  };

  const onImportCsv = async () => {
    if (csvStudents.length === 0) return;
    if (csvErrors.length > 0) {
      toast({
        title: "Fix CSV errors",
        description: "Resolve CSV issues before importing.",
        variant: "destructive",
      });
      return;
    }

    try {
      await bulkAdd.mutateAsync(csvStudents);
      toast({
        title: "Students imported",
        description: `Imported ${csvStudents.length} student(s) into Firestore.`,
      });
      setCsvFileName("");
      setCsvErrors([]);
      setCsvPreview([]);
      setCsvStudents([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err: any) {
      const code = err?.code ? String(err.code) : "";
      const message = err?.message ? String(err.message) : "";
      toast({
        title: "Import failed",
        description:
          code || message
            ? `${code ? `${code}: ` : ""}${message}`
            : "Could not import students. Check Firestore rules / network.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Students</h1>
          <p className="text-muted-foreground">
            Manage student registrations and exam enrollments
          </p>
        </div>
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onPickCsv(f);
            }}
          />
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => fileInputRef.current?.click()}
            disabled={isParsing}
          >
            {isParsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Import CSV
          </Button>
          <Button className="gap-2" disabled>
            <Plus className="h-4 w-4" />
            Add Student
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-2">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-foreground">{students.length}</div>
            <p className="text-sm text-muted-foreground">Total Students</p>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-foreground">6</div>
            <p className="text-sm text-muted-foreground">Departments</p>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-foreground">4</div>
            <p className="text-sm text-muted-foreground">Years</p>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-foreground">{distinctSubjectsCount}</div>
            <p className="text-sm text-muted-foreground">Subjects</p>
          </CardContent>
        </Card>
      </div>

      {(csvFileName || csvErrors.length > 0 || csvPreview.length > 0) && (
        <Card className="border-2">
          <CardHeader>
            <CardTitle>CSV Import</CardTitle>
            <CardDescription>
              Expected columns: rollNumber, name, department, year (optional: subject, email, password)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">File</p>
                <p className="text-sm text-muted-foreground">{csvFileName || "No file selected"}</p>
              </div>
              <Button
                onClick={onImportCsv}
                disabled={bulkAdd.isPending || csvStudents.length === 0 || csvErrors.length > 0}
                className="gap-2"
              >
                {bulkAdd.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Import {csvStudents.length > 0 ? `(${csvStudents.length})` : ""}
              </Button>
            </div>

            {csvErrors.length > 0 && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>CSV errors</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-5">
                    {csvErrors.slice(0, 6).map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {csvPreview.length > 0 && (
              <div className="rounded-lg border border-border p-3">
                <p className="mb-2 text-sm font-medium text-foreground">Preview (first {csvPreview.length})</p>
                <div className="grid gap-2">
                  {csvPreview.map((s) => (
                    <div key={s.rollNumber} className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                      <span className="font-mono text-foreground">{s.rollNumber}</span>
                      <span className="text-foreground">{s.name}</span>
                      <Badge variant="outline" className={departmentColors[s.department]}>
                        {s.department}
                      </Badge>
                      <span>Year {s.year}</span>
                      {s.subject && <span>• {s.subject}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {subjectNames.length === 0 && (
        <Alert>
          <AlertTitle>Next step: create subjects</AlertTitle>
          <AlertDescription>
            Go to <span className="font-medium">Subjects & Exams</span> and add subject names, then map students to subjects here.
          </AlertDescription>
        </Alert>
      )}

      {/* Filters */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle>Student List</CardTitle>
          <CardDescription>View and manage all registered students</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading students...
            </div>
          )}
          <div className="mb-4 flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name or roll number..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Filter by department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {Object.entries(DEPARTMENT_NAMES).map(([key, name]) => (
                  <SelectItem key={key} value={key}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={yearFilter} onValueChange={setYearFilter}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder="Filter by year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Years</SelectItem>
                <SelectItem value="1">Year 1</SelectItem>
                <SelectItem value="2">Year 2</SelectItem>
                <SelectItem value="3">Year 3</SelectItem>
                <SelectItem value="4">Year 4</SelectItem>
              </SelectContent>
            </Select>

            <Select value={bulkSubject} onValueChange={setBulkSubject}>
              <SelectTrigger className="w-full sm:w-[240px]">
                <SelectValue placeholder="Bulk assign subject" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">No subject</SelectItem>
                {subjectNames.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={() => void onBulkAssignSubject()}
              disabled={bulkUpdateSubjects.isPending || subjectNames.length === 0 || bulkTargetStudentIds.length === 0}
              className="gap-2"
            >
              {bulkUpdateSubjects.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Apply to {bulkTargetStudentIds.length}
            </Button>
            <Button variant="outline" className="gap-2" disabled>
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>

          {/* Table */}
          <div className="rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Roll Number</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Year</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell className="font-mono text-sm">{student.rollNumber}</TableCell>
                    <TableCell className="font-medium">{student.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={departmentColors[student.department]}>
                        {student.department}
                      </Badge>
                    </TableCell>
                    <TableCell>Year {student.year}</TableCell>
                    <TableCell>
                      {subjectNames.length === 0 ? (
                        <span className="text-muted-foreground">{student.subject || "-"}</span>
                      ) : (
                        <Select
                          value={(student.subject ?? "").trim() || "__none__"}
                          onValueChange={(v) => {
                            const next = v === "__none__" ? "" : v;
                            if (!student.id) return;
                            updateStudent.mutate(
                              { id: student.id, data: { subject: next } },
                              {
                                onError: (err: any) => {
                                  const code = err?.code ? String(err.code) : "";
                                  const message = err?.message ? String(err.message) : "";
                                  toast({
                                    title: "Failed to update subject",
                                    description:
                                      code || message
                                        ? `${code ? `${code}: ` : ""}${message}`
                                        : "Check Firestore rules / network.",
                                    variant: "destructive",
                                  });
                                },
                              }
                            );
                          }}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder="Select subject" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">No subject</SelectItem>
                            {subjectNames.map((s) => (
                              <SelectItem key={s} value={s}>
                                {s}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem className="gap-2">
                            <Pencil className="h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-2 text-destructive">
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 text-sm text-muted-foreground">
            Showing {filteredStudents.length} of {students.length} students
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
