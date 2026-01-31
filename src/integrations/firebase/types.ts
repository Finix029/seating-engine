// Firebase/Firestore document types
import type { Timestamp } from 'firebase/firestore';

// Student document in Firestore
export interface StudentDoc {
  rollNumber: string;
  name: string;
  department: 'CS' | 'EC' | 'ME' | 'CE' | 'EE' | 'IT';
  year: number;
  subject: string;
  password?: string;
  email?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Subject document in Firestore
export interface SubjectDoc {
  name: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Exam Hall document in Firestore
export interface HallDoc {
  name: string;
  block: string;
  floor: number;
  rows: number;
  columns: number;
  capacity: number;
  blockedSeats: { row: number; column: number }[];
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Exam document in Firestore
export interface ExamDoc {
  name: string;
  date: Timestamp;
  startTime: string;
  endTime: string;
  subjects: string[];
  departments: string[];
  years?: number[];
  status: 'scheduled' | 'ongoing' | 'completed';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Seat Allocation document in Firestore
export interface AllocationDoc {
  examId: string;
  hallId: string;
  studentId: string;
  row: number;
  column: number;
  seatNumber: string;
  createdAt: Timestamp;
}

// Report document (used to list saved seating plans)
export interface ReportDoc {
  type: 'seating_plan';
  examId: string;
  examName: string;
  subjects: string[];
  departments: string[];
  years?: number[];
  studentsAllocated: number;
  hallsUsed: number;
  utilizationPercent: number;
  ruleViolations: number;
  chartImageUrl?: string;
  chartImageHallId?: string;
  createdAt: Timestamp;
}

// User document for authentication
export interface UserDoc {
  email: string;
  name: string;
  role: 'admin' | 'student' | 'invigilator' | 'management';
  studentId?: string; // Reference to student document if role is 'student'
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Seating Rule document
export interface RuleDoc {
  name: string;
  description: string;
  enabled: boolean;
  type: 'department_adjacency' | 'subject_proximity' | 'randomization';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
