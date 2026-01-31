import { useMemo, useState } from "react";
import { Plus, Building2, Grid3X3, MapPin, Pencil, Trash2, MoreHorizontal, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ExamHall } from "@/types";
import { useAddHall, useDeleteHall, useHalls, useUpdateHall } from "@/hooks/useHalls";
import { useToast } from "@/hooks/use-toast";
import { HallVisualization } from "@/components/seating/HallVisualization";

function parseBlockedSeats(input: string, rows: number, columns: number) {
  const errors: string[] = [];
  const blocked: { row: number; column: number }[] = [];
  const seen = new Set<string>();

  const tokens = input
    .split(/[,\n\r\t ]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  for (const token of tokens) {
    const m = /^([A-Za-z])(\d+)$/.exec(token);
    if (!m) {
      errors.push(`Invalid seat code: ${token} (use A1, B3, etc.)`);
      continue;
    }

    const row = m[1].toUpperCase().charCodeAt(0) - 65;
    const column = Number(m[2]) - 1;

    if (Number.isNaN(column)) {
      errors.push(`Invalid seat code: ${token}`);
      continue;
    }

    if (row < 0 || row >= rows || column < 0 || column >= columns) {
      errors.push(`Seat out of range: ${token} (grid is ${rows}x${columns})`);
      continue;
    }

    const key = `${row}:${column}`;
    if (seen.has(key)) continue;
    seen.add(key);
    blocked.push({ row, column });
  }

  return { blockedSeats: blocked, errors };
}

export default function Halls() {
  const { toast } = useToast();
  const { data: halls = [], isLoading } = useHalls();
  const addHall = useAddHall();
  const updateHall = useUpdateHall();
  const deleteHall = useDeleteHall();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingHall, setEditingHall] = useState<ExamHall | null>(null);

  const [name, setName] = useState("");
  const [block, setBlock] = useState("");
  const [floor, setFloor] = useState<number>(0);
  const [rows, setRows] = useState<number>(8);
  const [columns, setColumns] = useState<number>(10);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [blockedSeatsText, setBlockedSeatsText] = useState<string>("");

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [layoutHall, setLayoutHall] = useState<ExamHall | null>(null);

  const isBusy = addHall.isPending || updateHall.isPending || deleteHall.isPending;

  const resetForm = () => {
    setName("");
    setBlock("");
    setFloor(0);
    setRows(8);
    setColumns(10);
    setIsActive(true);
    setBlockedSeatsText("");
    setEditingHall(null);
  };

  const openCreate = () => {
    resetForm();
    setFormMode("create");
    setIsFormOpen(true);
  };

  const openEdit = (hall: ExamHall) => {
    setFormMode("edit");
    setEditingHall(hall);
    setName(hall.name);
    setBlock(hall.block);
    setFloor(hall.floor);
    setRows(hall.rows);
    setColumns(hall.columns);
    setIsActive(hall.isActive !== false);
    setBlockedSeatsText(
      (hall.blockedSeats ?? [])
        .map((s) => `${String.fromCharCode(65 + s.row)}${s.column + 1}`)
        .join(", ")
    );
    setIsFormOpen(true);
  };

  const onSubmit = async () => {
    const trimmedName = name.trim();
    const trimmedBlock = block.trim();

    if (!trimmedName || !trimmedBlock) {
      toast({
        title: "Missing fields",
        description: "Hall name and block are required.",
        variant: "destructive",
      });
      return;
    }

    if (rows <= 0 || columns <= 0) {
      toast({
        title: "Invalid grid",
        description: "Rows and columns must be greater than 0.",
        variant: "destructive",
      });
      return;
    }

    const parsed = parseBlockedSeats(blockedSeatsText, rows, columns);
    if (parsed.errors.length > 0) {
      toast({
        title: "Fix blocked seats",
        description: parsed.errors.slice(0, 2).join(" "),
        variant: "destructive",
      });
      return;
    }

    const capacity = rows * columns;

    try {
      if (formMode === "create") {
        await addHall.mutateAsync({
          name: trimmedName,
          block: trimmedBlock,
          floor,
          rows,
          columns,
          capacity,
          blockedSeats: parsed.blockedSeats,
          isActive,
        });
        toast({ title: "Hall added", description: trimmedName });
      } else if (editingHall?.id) {
        await updateHall.mutateAsync({
          id: editingHall.id,
          data: {
            name: trimmedName,
            block: trimmedBlock,
            floor,
            rows,
            columns,
            capacity,
            blockedSeats: parsed.blockedSeats,
            isActive,
          },
        });
        toast({ title: "Hall updated", description: trimmedName });
      }

      setIsFormOpen(false);
      resetForm();
    } catch (err: any) {
      const code = err?.code ? String(err.code) : "";
      const message = err?.message ? String(err.message) : "";
      toast({
        title: "Save failed",
        description: code || message ? `${code ? `${code}: ` : ""}${message}` : "Check Firestore rules / network.",
        variant: "destructive",
      });
    }
  };

  const onConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      await deleteHall.mutateAsync(confirmDeleteId);
      toast({ title: "Hall deleted" });
    } catch (err: any) {
      const code = err?.code ? String(err.code) : "";
      const message = err?.message ? String(err.message) : "";
      toast({
        title: "Delete failed",
        description: code || message ? `${code ? `${code}: ` : ""}${message}` : "Check Firestore rules / network.",
        variant: "destructive",
      });
    } finally {
      setConfirmDeleteId(null);
    }
  };

  const totalSeats = useMemo(
    () => halls.reduce((acc, hall) => acc + (hall.capacity ?? hall.rows * hall.columns), 0),
    [halls]
  );
  const blockedSeats = useMemo(
    () => halls.reduce((acc, hall) => acc + (hall.blockedSeats?.length ?? 0), 0),
    [halls]
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Exam Halls</h1>
          <p className="text-muted-foreground">
            Configure and manage examination halls
          </p>
        </div>
        <Button className="gap-2" onClick={openCreate} disabled={isBusy}>
          <Plus className="h-4 w-4" />
          Add Hall
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-2">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-foreground">{halls.length}</div>
            <p className="text-sm text-muted-foreground">Total Halls</p>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-foreground">{totalSeats}</div>
            <p className="text-sm text-muted-foreground">Total Capacity</p>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-foreground">{totalSeats - blockedSeats}</div>
            <p className="text-sm text-muted-foreground">Available Seats</p>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-foreground">{blockedSeats}</div>
            <p className="text-sm text-muted-foreground">Blocked Seats</p>
          </CardContent>
        </Card>
      </div>

      {/* Halls Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {isLoading && (
          <Card className="border-2">
            <CardContent className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading halls...
            </CardContent>
          </Card>
        )}
        {halls.map((hall) => (
          <Card key={hall.id} className="border-2 transition-colors hover:border-primary/20">
            <CardHeader className="flex flex-row items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Building2 className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">{hall.name}</CardTitle>
                  <CardDescription className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    Block {hall.block}, Floor {hall.floor}
                  </CardDescription>
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem className="gap-2" onClick={() => setLayoutHall(hall)}>
                    <Grid3X3 className="h-4 w-4" />
                    View Layout
                  </DropdownMenuItem>
                  <DropdownMenuItem className="gap-2" onClick={() => openEdit(hall)}>
                    <Pencil className="h-4 w-4" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem className="gap-2 text-destructive" onClick={() => setConfirmDeleteId(hall.id)}>
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">
                  {hall.rows} × {hall.columns} Grid
                </Badge>
                <Badge variant="secondary">
                  {hall.capacity} Seats
                </Badge>
                {hall.isActive === false && (
                  <Badge variant="outline" className="border-muted-foreground/30 bg-muted/30 text-muted-foreground">
                    Inactive
                  </Badge>
                )}
                {hall.blockedSeats.length > 0 && (
                  <Badge variant="outline" className="border-warning/30 bg-warning/10 text-warning">
                    {hall.blockedSeats.length} Blocked
                  </Badge>
                )}
              </div>

              {/* Mini Grid Preview */}
              <div className="mt-4 overflow-hidden rounded-md border border-border bg-muted/30 p-2">
                <div 
                  className="grid gap-0.5"
                  style={{ 
                    gridTemplateColumns: `repeat(${Math.min(hall.columns, 12)}, minmax(0, 1fr))` 
                  }}
                >
                  {Array.from({ length: Math.min(hall.rows * hall.columns, 60) }).map((_, i) => {
                    const row = Math.floor(i / hall.columns);
                    const col = i % hall.columns;
                    const isBlocked = hall.blockedSeats.some(
                      (seat) => seat.row === row && seat.column === col
                    );
                    return (
                      <div
                        key={i}
                        className={`aspect-square rounded-sm ${
                          isBlocked ? "bg-destructive/20" : "bg-primary/20"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Add New Hall Card */}
        <Card
          className="flex min-h-[200px] cursor-pointer flex-col items-center justify-center border-2 border-dashed transition-colors hover:border-primary/50 hover:bg-muted/30"
          onClick={openCreate}
        >
          <Plus className="mb-2 h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium text-muted-foreground">Add New Hall</p>
        </Card>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog
        open={isFormOpen}
        onOpenChange={(o) => {
          setIsFormOpen(o);
          if (!o) resetForm();
        }}
      >
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>{formMode === "create" ? "Add Exam Hall" : "Edit Exam Hall"}</DialogTitle>
            <DialogDescription>
              Define the hall grid and optionally block unusable seats.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Hall Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Hall A-101" />
            </div>
            <div className="space-y-2">
              <Label>Block</Label>
              <Input value={block} onChange={(e) => setBlock(e.target.value)} placeholder="e.g., A" />
            </div>
            <div className="space-y-2">
              <Label>Floor</Label>
              <Input type="number" value={floor} onChange={(e) => setFloor(Number(e.target.value))} />
            </div>
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <p className="text-sm font-medium text-foreground">Active</p>
                <p className="text-xs text-muted-foreground">Inactive halls are ignored in seating.</p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
            <div className="space-y-2">
              <Label>Rows</Label>
              <Input type="number" value={rows} onChange={(e) => setRows(Math.max(1, Number(e.target.value)))} />
            </div>
            <div className="space-y-2">
              <Label>Columns</Label>
              <Input type="number" value={columns} onChange={(e) => setColumns(Math.max(1, Number(e.target.value)))} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Blocked Seats (optional)</Label>
            <Textarea
              value={blockedSeatsText}
              onChange={(e) => setBlockedSeatsText(e.target.value)}
              placeholder="Enter seat codes separated by comma/space/newline. Example: A1, A2, B5"
              rows={3}
            />
            <p className="text-xs text-muted-foreground">
              Seat codes are based on the grid: row letters (A, B, C...) and column numbers (1, 2, 3...).
            </p>
          </div>

          <DialogFooter>
            <Button onClick={onSubmit} disabled={isBusy} className="gap-2">
              {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog
        open={!!confirmDeleteId}
        onOpenChange={(o) => {
          if (!o) setConfirmDeleteId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete hall?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the hall. Seating plans using this hall may be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void onConfirmDelete()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Layout viewer */}
      <Dialog
        open={!!layoutHall}
        onOpenChange={(o) => {
          if (!o) setLayoutHall(null);
        }}
      >
        <DialogContent className="sm:max-w-[900px]">
          <DialogHeader>
            <DialogTitle>Hall Layout</DialogTitle>
            <DialogDescription>
              {layoutHall ? `${layoutHall.name} • Block ${layoutHall.block} • Floor ${layoutHall.floor}` : ""}
            </DialogDescription>
          </DialogHeader>
          {layoutHall && (
            <HallVisualization
              rows={layoutHall.rows}
              columns={layoutHall.columns}
              seats={(layoutHall.blockedSeats ?? []).map((bs) => ({
                row: bs.row,
                column: bs.column,
                seatNumber: `${String.fromCharCode(65 + bs.row)}${bs.column + 1}`,
                isBlocked: true,
              }))}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
