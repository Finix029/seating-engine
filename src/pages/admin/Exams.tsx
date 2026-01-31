import { useMemo, useState } from "react";
import { CalendarDays, Plus, Trash2 } from "lucide-react";
import { Timestamp } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAddExam, useDeleteExam, useExams } from "@/hooks/useExams";
import { useAddSubject, useDeleteSubject, useSubjects } from "@/hooks/useSubjects";
import { useStudents } from "@/hooks/useStudents";
import { DEPARTMENT_NAMES, type Department } from "@/types";

function formatExamDate(ts: any) {
  try {
    const d: Date = ts?.toDate?.() ?? new Date(ts);
    return d.toLocaleDateString();
  } catch {
    return "-";
  }
}

export default function Exams() {
  const { toast } = useToast();

  const { data: subjects = [], isLoading: loadingSubjects } = useSubjects();
  const addSubject = useAddSubject();
  const deleteSubject = useDeleteSubject();

  const { data: exams = [], isLoading: loadingExams } = useExams();
  const addExam = useAddExam();
  const deleteExam = useDeleteExam();

  const { data: students = [], isLoading: loadingStudents } = useStudents();

  const [newSubjectName, setNewSubjectName] = useState("");

  const [examName, setExamName] = useState("");
  const [examDate, setExamDate] = useState<string>("");
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedDepartments, setSelectedDepartments] = useState<Department[]>([]);
  const [selectedYears, setSelectedYears] = useState<number[]>([]);

  const subjectNames = useMemo(() => {
    return subjects
      .map((s: any) => (s?.name ?? "").trim())
      .filter(Boolean)
      .sort((a: string, b: string) => a.localeCompare(b));
  }, [subjects]);

  const matchingStudentsCount = useMemo(() => {
    if (loadingStudents) return null;
    if (selectedSubjects.length === 0 || selectedDepartments.length === 0 || selectedYears.length === 0) return null;

    const subjectSet = new Set(selectedSubjects.map((s) => s.trim()).filter(Boolean));
    const deptSet = new Set(selectedDepartments);
    const yearSet = new Set(selectedYears);

    return (students as any[]).filter((s) => {
      const subj = String((s as any)?.subject ?? "").trim();
      const dept = (s as any)?.department;
      const yr = (s as any)?.year;
      return subjectSet.has(subj) && deptSet.has(dept) && yearSet.has(yr);
    }).length;
  }, [students, loadingStudents, selectedSubjects, selectedDepartments, selectedYears]);

  const onCreateSubject = async () => {
    const name = newSubjectName.trim();
    if (!name) return;

    const exists = subjectNames.some((s) => s.toLowerCase() === name.toLowerCase());
    if (exists) {
      toast({
        title: "Subject already exists",
        description: "Use the existing subject name.",
        variant: "destructive",
      });
      return;
    }

    try {
      await addSubject.mutateAsync({ name });
      setNewSubjectName("");
      toast({ title: "Subject created", description: name });
    } catch {
      toast({
        title: "Failed to create subject",
        description: "Check Firestore rules / network.",
        variant: "destructive",
      });
    }
  };

  const onDeleteSubject = async (id: string) => {
    try {
      await deleteSubject.mutateAsync(id);
      toast({ title: "Subject deleted" });
    } catch {
      toast({
        title: "Failed to delete subject",
        description: "The subject may be in use.",
        variant: "destructive",
      });
    }
  };

  const onCreateExam = async () => {
    const name = examName.trim();
    if (
      !name ||
      !examDate ||
      !startTime ||
      !endTime ||
      selectedSubjects.length === 0 ||
      selectedDepartments.length === 0 ||
      selectedYears.length === 0
    ) {
      toast({
        title: "Missing fields",
        description: "Provide name, date, time, at least one subject, at least one department, and at least one year.",
        variant: "destructive",
      });
      return;
    }

    try {
      const dateTs = Timestamp.fromDate(new Date(`${examDate}T00:00:00`));
      await addExam.mutateAsync({
        name,
        date: dateTs,
        startTime,
        endTime,
        subjects: selectedSubjects,
        departments: selectedDepartments,
        years: selectedYears,
        status: "scheduled",
      });

      setExamName("");
      setExamDate("");
      setStartTime("");
      setEndTime("");
      setSelectedSubjects([]);
      setSelectedDepartments([]);
      setSelectedYears([]);

      toast({ title: "Exam created", description: `${name} (${selectedSubjects.join(", ")})` });
    } catch {
      toast({
        title: "Failed to create exam",
        description: "Check Firestore rules / network.",
        variant: "destructive",
      });
    }
  };

  const onDeleteExam = async (id: string) => {
    try {
      await deleteExam.mutateAsync(id);
      toast({ title: "Exam deleted" });
    } catch {
      toast({
        title: "Failed to delete exam",
        description: "Check Firestore rules / network.",
        variant: "destructive",
      });
    }
  };

  const isBusy =
    loadingSubjects ||
    loadingStudents ||
    loadingExams ||
    addSubject.isPending ||
    deleteSubject.isPending ||
    addExam.isPending ||
    deleteExam.isPending;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Subjects & Exams</h1>
        <p className="text-muted-foreground">
          Create subjects, map students to subjects, then create exams.
        </p>
      </div>

      <Card className="border-2">
        <CardHeader>
          <CardTitle>Subjects</CardTitle>
          <CardDescription>Create subjects that you will map to students.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              placeholder="e.g., Data Structures"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
            />
            <Button
              className="gap-2"
              onClick={() => void onCreateSubject()}
              disabled={isBusy || !newSubjectName.trim()}
            >
              <Plus className="h-4 w-4" />
              Add Subject
            </Button>
          </div>

          <div className="rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Subject</TableHead>
                  <TableHead className="w-[60px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="text-muted-foreground">
                      No subjects yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  subjects.map((s: any) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => void onDeleteSubject(s.id)}
                          disabled={isBusy}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="border-2">
        <CardHeader>
          <CardTitle>Create Exam</CardTitle>
          <CardDescription>
            Create one exam slot with multiple departments and multiple subjects (same time).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              placeholder="Exam name (e.g., DS Midterm)"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
            />
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
            </div>
            <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-border p-3">
              <p className="mb-2 text-sm font-medium text-foreground">Subjects (select 1+)</p>
              {subjectNames.length === 0 ? (
                <p className="text-sm text-muted-foreground">Create subjects above first.</p>
              ) : (
                <div className="grid gap-2">
                  {subjectNames.map((s) => {
                    const checked = selectedSubjects.includes(s);
                    return (
                      <label key={s} className="flex cursor-pointer items-center gap-2 text-sm">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) => {
                            const nextChecked = v === true;
                            setSelectedSubjects((prev) =>
                              nextChecked ? Array.from(new Set([...prev, s])) : prev.filter((x) => x !== s)
                            );
                          }}
                        />
                        <span className="text-foreground">{s}</span>
                      </label>
                    );
                  })}
                </div>
              )}
              {selectedSubjects.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedSubjects.map((s) => (
                    <Badge key={s} variant="outline">
                      {s}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-border p-3">
              <p className="mb-2 text-sm font-medium text-foreground">Departments (select 1+)</p>
              <div className="grid gap-2">
                {(Object.keys(DEPARTMENT_NAMES) as Department[]).map((dept) => {
                  const checked = selectedDepartments.includes(dept);
                  return (
                    <label key={dept} className="flex cursor-pointer items-center gap-2 text-sm">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) => {
                          const nextChecked = v === true;
                          setSelectedDepartments((prev) =>
                            nextChecked ? Array.from(new Set([...prev, dept])) : prev.filter((x) => x !== dept)
                          );
                        }}
                      />
                      <span className="text-foreground">{dept}</span>
                      <span className="text-muted-foreground">— {DEPARTMENT_NAMES[dept]}</span>
                    </label>
                  );
                })}
              </div>
              {selectedDepartments.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedDepartments.map((d) => (
                    <Badge key={d} variant="secondary">
                      {d}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-border p-3">
              <p className="mb-2 text-sm font-medium text-foreground">Years (select 1+)</p>
              <div className="grid gap-2">
                {[1, 2, 3, 4].map((yr) => {
                  const checked = selectedYears.includes(yr);
                  return (
                    <label key={yr} className="flex cursor-pointer items-center gap-2 text-sm">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) => {
                          const nextChecked = v === true;
                          setSelectedYears((prev) =>
                            nextChecked ? Array.from(new Set([...prev, yr])) : prev.filter((x) => x !== yr)
                          );
                        }}
                      />
                      <span className="text-foreground">Year {yr}</span>
                    </label>
                  );
                })}
              </div>
              {selectedYears.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedYears
                    .slice()
                    .sort((a, b) => a - b)
                    .map((yr) => (
                      <Badge key={yr} variant="outline">
                        Year {yr}
                      </Badge>
                    ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-muted-foreground">
              {matchingStudentsCount === null ? (
                <span>Select subjects, departments and years to see eligible students.</span>
              ) : (
                <span>
                  Eligible students for this exam: <span className="font-medium text-foreground">{matchingStudentsCount}</span>
                </span>
              )}
            </div>
            {matchingStudentsCount !== null && matchingStudentsCount === 0 && (
              <Badge variant="destructive" className="w-fit">
                No matching students
              </Badge>
            )}
          </div>

          <Button className="gap-2" onClick={() => void onCreateExam()} disabled={isBusy}>
            <Plus className="h-4 w-4" />
            Create Exam
          </Button>
        </CardContent>
      </Card>

      <Card className="border-2">
        <CardHeader>
          <CardTitle>Exams</CardTitle>
          <CardDescription>These exams will appear in Seating Plan.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Name</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Subjects</TableHead>
                  <TableHead>Departments</TableHead>
                  <TableHead>Years</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[60px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exams.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-muted-foreground">
                      No exams yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  exams.map((e: any) => (
                    <TableRow key={e.id}>
                      <TableCell className="font-medium">{e.name}</TableCell>
                      <TableCell className="text-muted-foreground">{formatExamDate(e.date)}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          {(e.subjects ?? []).slice(0, 3).map((s: string) => (
                            <Badge key={s} variant="outline">
                              {s}
                            </Badge>
                          ))}
                          {(e.subjects ?? []).length > 3 && (
                            <Badge variant="outline">+{(e.subjects ?? []).length - 3}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          {(e.departments ?? []).slice(0, 3).map((d: string) => (
                            <Badge key={d} variant="secondary">
                              {d}
                            </Badge>
                          ))}
                          {(e.departments ?? []).length > 3 && (
                            <Badge variant="secondary">+{(e.departments ?? []).length - 3}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          {(e.years ?? []).slice(0, 4).map((yr: number) => (
                            <Badge key={yr} variant="outline">
                              Y{yr}
                            </Badge>
                          ))}
                          {(e.years ?? []).length > 4 && (
                            <Badge variant="outline">+{(e.years ?? []).length - 4}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{e.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => void onDeleteExam(e.id)}
                          disabled={isBusy}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
