// Seating Allocation Algorithm
// Optimizes exam seating to minimize malpractice and maximize hall utilization

import type { Department } from '@/types';

export interface StudentForAllocation {
  id: string;
  rollNumber: string;
  name: string;
  department: Department;
  subject: string;
}

export interface HallForAllocation {
  id: string;
  name: string;
  block: string;
  floor: number;
  rows: number;
  columns: number;
  capacity: number;
  blockedSeats: { row: number; column: number }[];
}

export interface SeatingRuleConfig {
  preventDepartmentAdjacency: boolean;
  preventSubjectProximity: boolean;
  randomizeOrder: boolean;
}

export interface SeatAssignment {
  examId: string;
  hallId: string;
  studentId: string;
  row: number;
  column: number;
  seatNumber: string;
  studentName: string;
  rollNumber: string;
  department: Department;
  subject: string;
}

export interface AllocationResult {
  success: boolean;
  allocations: SeatAssignment[];
  statistics: {
    totalStudents: number;
    studentsAllocated: number;
    studentsUnallocated: number;
    hallsUsed: number;
    totalSeatsUsed: number;
    totalSeatsAvailable: number;
    utilizationPercent: number;
    ruleViolations: number;
    violations: RuleViolation[];
  };
  hallAllocations: HallAllocationSummary[];
}

export interface HallAllocationSummary {
  hallId: string;
  hallName: string;
  seatsUsed: number;
  seatsAvailable: number;
  utilizationPercent: number;
  departmentDistribution: Record<Department, number>;
}

export interface RuleViolation {
  type: 'department_adjacency' | 'subject_proximity';
  hallId: string;
  seatNumber: string;
  description: string;
}

// Generate seat number from row and column (e.g., A1, B5)
function getSeatNumber(row: number, column: number): string {
  return `${String.fromCharCode(65 + row)}${column + 1}`;
}

// Check if a seat is blocked
function isSeatBlocked(
  row: number, 
  column: number, 
  blockedSeats: { row: number; column: number }[]
): boolean {
  return blockedSeats.some(seat => seat.row === row && seat.column === column);
}

// Get adjacent seat positions (up, down, left, right)
function getAdjacentPositions(row: number, column: number): { row: number; column: number }[] {
  return [
    { row: row - 1, column }, // up
    { row: row + 1, column }, // down
    { row, column: column - 1 }, // left
    { row, column: column + 1 }, // right
  ];
}

// Get diagonal positions (for subject proximity check)
function getDiagonalPositions(row: number, column: number): { row: number; column: number }[] {
  return [
    { row: row - 1, column: column - 1 },
    { row: row - 1, column: column + 1 },
    { row: row + 1, column: column - 1 },
    { row: row + 1, column: column + 1 },
  ];
}

// Shuffle array using Fisher-Yates algorithm
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Sort students to maximize department distribution
function sortStudentsForDistribution(students: StudentForAllocation[]): StudentForAllocation[] {
  // Group by department
  const byDepartment: Record<string, StudentForAllocation[]> = {};
  students.forEach(student => {
    if (!byDepartment[student.department]) {
      byDepartment[student.department] = [];
    }
    byDepartment[student.department].push(student);
  });

  // Interleave departments for better distribution
  const departments = Object.keys(byDepartment);
  const result: StudentForAllocation[] = [];
  let hasMore = true;

  while (hasMore) {
    hasMore = false;
    for (const dept of departments) {
      if (byDepartment[dept].length > 0) {
        result.push(byDepartment[dept].shift()!);
        hasMore = true;
      }
    }
  }

  return result;
}

// Calculate score for placing a student at a specific seat (lower is better)
function calculatePlacementScore(
  student: StudentForAllocation,
  row: number,
  column: number,
  seatGrid: (SeatAssignment | null)[][],
  hall: HallForAllocation,
  rules: SeatingRuleConfig
): number {
  let score = 0;

  // Check adjacent seats for department/subject conflicts
  const adjacentPositions = getAdjacentPositions(row, column);
  
  for (const pos of adjacentPositions) {
    if (pos.row >= 0 && pos.row < hall.rows && pos.column >= 0 && pos.column < hall.columns) {
      const adjacentSeat = seatGrid[pos.row]?.[pos.column];
      if (adjacentSeat) {
        // Penalize same department adjacency
        if (rules.preventDepartmentAdjacency && adjacentSeat.department === student.department) {
          score += 100;
        }
        // Penalize same subject adjacency
        if (rules.preventSubjectProximity && adjacentSeat.subject === student.subject) {
          score += 50;
        }
      }
    }
  }

  // Check diagonal positions for subject proximity
  if (rules.preventSubjectProximity) {
    const diagonalPositions = getDiagonalPositions(row, column);
    for (const pos of diagonalPositions) {
      if (pos.row >= 0 && pos.row < hall.rows && pos.column >= 0 && pos.column < hall.columns) {
        const diagonalSeat = seatGrid[pos.row]?.[pos.column];
        if (diagonalSeat && diagonalSeat.subject === student.subject) {
          score += 25;
        }
      }
    }
  }

  return score;
}

// Find the best seat for a student in a hall
function findBestSeat(
  student: StudentForAllocation,
  seatGrid: (SeatAssignment | null)[][],
  hall: HallForAllocation,
  rules: SeatingRuleConfig
): { row: number; column: number } | null {
  let bestSeat: { row: number; column: number } | null = null;
  let bestScore = Infinity;

  for (let row = 0; row < hall.rows; row++) {
    for (let column = 0; column < hall.columns; column++) {
      // Skip if seat is occupied or blocked
      if (seatGrid[row][column] !== null) continue;
      if (isSeatBlocked(row, column, hall.blockedSeats)) continue;

      const score = calculatePlacementScore(student, row, column, seatGrid, hall, rules);
      
      if (score < bestScore) {
        bestScore = score;
        bestSeat = { row, column };
      }
    }
  }

  return bestSeat;
}

// Check for rule violations after allocation
function checkRuleViolations(
  allocations: SeatAssignment[],
  halls: HallForAllocation[],
  rules: SeatingRuleConfig
): RuleViolation[] {
  const violations: RuleViolation[] = [];
  
  // Group allocations by hall
  const allocationsByHall: Record<string, SeatAssignment[]> = {};
  allocations.forEach(alloc => {
    if (!allocationsByHall[alloc.hallId]) {
      allocationsByHall[alloc.hallId] = [];
    }
    allocationsByHall[alloc.hallId].push(alloc);
  });

  // Check each hall
  for (const [hallId, hallAllocations] of Object.entries(allocationsByHall)) {
    const hall = halls.find(h => h.id === hallId);
    if (!hall) continue;

    // Create seat grid for this hall
    const seatGrid: (SeatAssignment | null)[][] = Array(hall.rows)
      .fill(null)
      .map(() => Array(hall.columns).fill(null));

    hallAllocations.forEach(alloc => {
      seatGrid[alloc.row][alloc.column] = alloc;
    });

    // Check each seat for violations
    for (const alloc of hallAllocations) {
      const adjacentPositions = getAdjacentPositions(alloc.row, alloc.column);
      
      for (const pos of adjacentPositions) {
        if (pos.row >= 0 && pos.row < hall.rows && pos.column >= 0 && pos.column < hall.columns) {
          const adjacentSeat = seatGrid[pos.row]?.[pos.column];
          if (adjacentSeat) {
            // Check department adjacency
            if (rules.preventDepartmentAdjacency && adjacentSeat.department === alloc.department) {
              violations.push({
                type: 'department_adjacency',
                hallId,
                seatNumber: alloc.seatNumber,
                description: `${alloc.rollNumber} (${alloc.department}) is adjacent to ${adjacentSeat.rollNumber} (${adjacentSeat.department})`,
              });
            }
          }
        }
      }
    }
  }

  // Remove duplicate violations (each violation is reported twice - once for each seat)
  const uniqueViolations: RuleViolation[] = [];
  const seen = new Set<string>();
  
  for (const violation of violations) {
    const key = `${violation.type}-${violation.hallId}-${violation.description.split(' ').sort().join('-')}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueViolations.push(violation);
    }
  }

  return uniqueViolations;
}

// Main allocation function
export function allocateSeating(
  examId: string,
  students: StudentForAllocation[],
  halls: HallForAllocation[],
  rules: SeatingRuleConfig
): AllocationResult {
  // Prepare students list
  let studentsToAllocate = [...students];
  
  // Apply randomization if enabled
  if (rules.randomizeOrder) {
    studentsToAllocate = shuffleArray(studentsToAllocate);
  }
  
  // Sort for optimal department distribution
  studentsToAllocate = sortStudentsForDistribution(studentsToAllocate);

  // Sort halls by capacity (largest first for better utilization)
  const sortedHalls = [...halls]
    .filter(h => h.capacity > 0)
    .sort((a, b) => b.capacity - a.capacity);

  const allocations: SeatAssignment[] = [];
  const unallocatedStudents: StudentForAllocation[] = [];
  const hallAllocations: HallAllocationSummary[] = [];

  // Track which students have been allocated
  const allocatedStudentIds = new Set<string>();

  // Allocate students to halls
  for (const hall of sortedHalls) {
    // Calculate available seats
    const availableSeats = hall.rows * hall.columns - hall.blockedSeats.length;
    if (availableSeats <= 0) continue;

    // Create seat grid for this hall
    const seatGrid: (SeatAssignment | null)[][] = Array(hall.rows)
      .fill(null)
      .map(() => Array(hall.columns).fill(null));

    // Mark blocked seats
    // (we handle this in findBestSeat)

    const hallStudentAllocations: SeatAssignment[] = [];
    const departmentCount: Record<Department, number> = {
      CS: 0, EC: 0, ME: 0, CE: 0, EE: 0, IT: 0
    };

    // Allocate students to this hall
    for (const student of studentsToAllocate) {
      if (allocatedStudentIds.has(student.id)) continue;
      if (hallStudentAllocations.length >= availableSeats) break;

      const bestSeat = findBestSeat(student, seatGrid, hall, rules);
      
      if (bestSeat) {
        const assignment: SeatAssignment = {
          examId,
          hallId: hall.id,
          studentId: student.id,
          row: bestSeat.row,
          column: bestSeat.column,
          seatNumber: getSeatNumber(bestSeat.row, bestSeat.column),
          studentName: student.name,
          rollNumber: student.rollNumber,
          department: student.department,
          subject: student.subject,
        };

        seatGrid[bestSeat.row][bestSeat.column] = assignment;
        hallStudentAllocations.push(assignment);
        allocations.push(assignment);
        allocatedStudentIds.add(student.id);
        departmentCount[student.department]++;
      }
    }

    // Record hall allocation summary
    if (hallStudentAllocations.length > 0) {
      hallAllocations.push({
        hallId: hall.id,
        hallName: hall.name,
        seatsUsed: hallStudentAllocations.length,
        seatsAvailable: availableSeats,
        utilizationPercent: Math.round((hallStudentAllocations.length / availableSeats) * 100),
        departmentDistribution: departmentCount,
      });
    }
  }

  // Find unallocated students
  for (const student of students) {
    if (!allocatedStudentIds.has(student.id)) {
      unallocatedStudents.push(student);
    }
  }

  // Check for rule violations
  const violations = checkRuleViolations(allocations, halls, rules);

  // Calculate total available seats
  const totalSeatsAvailable = sortedHalls.reduce((sum, hall) => {
    return sum + (hall.rows * hall.columns - hall.blockedSeats.length);
  }, 0);

  return {
    success: unallocatedStudents.length === 0,
    allocations,
    statistics: {
      totalStudents: students.length,
      studentsAllocated: allocations.length,
      studentsUnallocated: unallocatedStudents.length,
      hallsUsed: hallAllocations.length,
      totalSeatsUsed: allocations.length,
      totalSeatsAvailable,
      utilizationPercent: totalSeatsAvailable > 0 
        ? Math.round((allocations.length / totalSeatsAvailable) * 100) 
        : 0,
      ruleViolations: violations.length,
      violations,
    },
    hallAllocations,
  };
}

// Validate allocation before saving
export function validateAllocation(result: AllocationResult): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (result.statistics.studentsUnallocated > 0) {
    errors.push(`${result.statistics.studentsUnallocated} students could not be allocated. Need more seats.`);
  }

  if (result.statistics.ruleViolations > 10) {
    errors.push(`High number of rule violations (${result.statistics.ruleViolations}). Consider adding more halls.`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
