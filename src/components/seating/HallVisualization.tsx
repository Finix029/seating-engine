import { cn } from "@/lib/utils";
import { Department, DEPARTMENT_COLORS } from "@/types";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface SeatData {
  row: number;
  column: number;
  seatNumber: string;
  studentId?: string;
  rollNumber?: string;
  studentName?: string;
  department?: Department;
  isBlocked?: boolean;
  isHighlighted?: boolean;
}

interface HallVisualizationProps {
  rows: number;
  columns: number;
  seats: SeatData[];
  highlightedSeat?: { row: number; column: number };
}

const departmentBgColors: Record<Department, string> = {
  CS: "bg-dept-cs",
  EC: "bg-dept-ec",
  ME: "bg-dept-me",
  CE: "bg-dept-ce",
  EE: "bg-dept-ee",
  IT: "bg-dept-it",
};

export function HallVisualization({ rows, columns, seats, highlightedSeat }: HallVisualizationProps) {
  const getSeatAt = (row: number, col: number) => {
    return seats.find((s) => s.row === row && s.column === col);
  };

  return (
    <div className="space-y-4">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-muted/30 p-3">
        <span className="text-sm font-medium text-foreground">Departments:</span>
        {Object.entries(departmentBgColors).map(([dept, color]) => (
          <div key={dept} className="flex items-center gap-1.5">
            <div className={cn("h-4 w-4 rounded", color)} />
            <span className="text-xs text-muted-foreground">{dept}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <div className="h-4 w-4 rounded bg-muted" />
          <span className="text-xs text-muted-foreground">Empty</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="h-4 w-4 rounded border-2 border-primary bg-primary/20" />
          <span className="text-xs text-muted-foreground">Your Seat</span>
        </div>
      </div>

      {/* Board indicator */}
      <div className="mx-auto w-3/4 rounded-t-lg border-2 border-b-0 border-foreground/20 bg-foreground/5 py-2 text-center text-sm font-medium text-muted-foreground">
        BOARD / FRONT
      </div>

      {/* Seating Grid */}
      <div className="overflow-x-auto">
        <div 
          className="mx-auto grid gap-1.5"
          style={{ 
            gridTemplateColumns: `auto repeat(${columns}, minmax(0, 1fr))`,
            width: "fit-content",
            minWidth: "100%",
            maxWidth: `${(columns + 1) * 48}px`
          }}
        >
          {/* Column Headers */}
          <div className="h-8 w-8" /> {/* Empty corner */}
          {Array.from({ length: columns }, (_, col) => (
            <div 
              key={col} 
              className="flex h-8 items-center justify-center text-xs font-medium text-muted-foreground"
            >
              {col + 1}
            </div>
          ))}

          {/* Rows */}
          {Array.from({ length: rows }, (_, row) => (
            <>
              {/* Row Label */}
              <div 
                key={`row-${row}`} 
                className="flex h-10 w-8 items-center justify-center text-xs font-medium text-muted-foreground"
              >
                {String.fromCharCode(65 + row)}
              </div>

              {/* Seats */}
              {Array.from({ length: columns }, (_, col) => {
                const seat = getSeatAt(row, col);
                const isHighlighted = highlightedSeat?.row === row && highlightedSeat?.column === col;
                const isEmpty = !seat || !seat.studentId;
                const isBlocked = seat?.isBlocked;

                return (
                  <Tooltip key={`${row}-${col}`}>
                    <TooltipTrigger asChild>
                      <div
                        className={cn(
                          "flex h-10 w-full min-w-[36px] cursor-default items-center justify-center rounded text-xs font-medium transition-all",
                          isEmpty && "bg-muted text-muted-foreground",
                          isBlocked && "bg-destructive/20 text-destructive",
                          seat?.department && departmentBgColors[seat.department],
                          seat?.department && "text-primary-foreground",
                          isHighlighted && "ring-2 ring-primary ring-offset-2 ring-offset-background scale-110 z-10",
                          !isEmpty && !isBlocked && "hover:opacity-80"
                        )}
                      >
                        {isBlocked ? "X" : isEmpty ? "-" : (seat?.rollNumber || "-")}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      {isEmpty ? (
                        <p>Empty Seat</p>
                      ) : isBlocked ? (
                        <p>Blocked Seat</p>
                      ) : (
                        <div className="space-y-1">
                          <p className="font-semibold">{seat?.studentName}</p>
                          <p className="text-xs opacity-80">{seat?.rollNumber}</p>
                          <p className="text-xs opacity-80">Seat: {seat?.seatNumber}</p>
                        </div>
                      )}
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </>
          ))}
        </div>
      </div>

      {/* Back indicator */}
      <div className="mx-auto w-3/4 rounded-b-lg border-2 border-t-0 border-foreground/10 bg-muted/30 py-2 text-center text-sm text-muted-foreground">
        BACK / EXIT
      </div>
    </div>
  );
}
