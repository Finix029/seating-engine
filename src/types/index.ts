// Core types for the Exam Seating System
// These types are used throughout the frontend and align with Firebase Firestore documents

export type UserRole = 'admin' | 'student' | 'invigilator' | 'management';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  studentId?: string; // Reference to student if role is 'student'
}

export type Department = 'CS' | 'EC' | 'ME' | 'CE' | 'EE' | 'IT';

export interface Student {
  id: string;
  rollNumber: string;
  name: string;
  department: Department;
  year: number;
  subject: string;
  password?: string;
  email?: string;
}

export interface SeatPosition {
  row: number;
  column: number;
}

export interface ExamHall {
  id: string;
  name: string;
  block: string;
  floor: number;
  rows: number;
  columns: number;
  capacity: number;
  blockedSeats: SeatPosition[];
  isActive?: boolean;
}

export interface Exam {
  id: string;
  name: string;
  date: string; // ISO string or formatted date
  startTime: string;
  endTime: string;
  subjects: string[];
  departments?: string[];
  years?: number[];
  status?: 'scheduled' | 'ongoing' | 'completed';
}

export interface SeatAllocation {
  id: string;
  examId: string;
  hallId: string;
  studentId: string;
  row: number;
  column: number;
  seatNumber: string;
}

export interface SeatingRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  type: 'department_adjacency' | 'subject_proximity' | 'randomization';
}

export interface DashboardStats {
  totalStudents: number;
  totalHalls: number;
  seatsUtilized: number;
  totalSeats: number;
  upcomingExams: number;
  ruleViolations: number;
}

// Department color mapping for visualization
export const DEPARTMENT_COLORS: Record<Department, string> = {
  CS: 'bg-dept-cs',
  EC: 'bg-dept-ec',
  ME: 'bg-dept-me',
  CE: 'bg-dept-ce',
  EE: 'bg-dept-ee',
  IT: 'bg-dept-it',
};

export const DEPARTMENT_NAMES: Record<Department, string> = {
  CS: 'Computer Science',
  EC: 'Electronics & Communication',
  ME: 'Mechanical Engineering',
  CE: 'Civil Engineering',
  EE: 'Electrical Engineering',
  IT: 'Information Technology',
};
