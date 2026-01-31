// Database initialization and seeding utilities
import { 
  addRule, 
  addHall, 
  bulkAddStudents,
  getRules,
  getHalls,
  getStudents,
  getExams,
  addExam,
  addUser
} from './collections';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { Timestamp } from 'firebase/firestore';
import { auth } from './config';
import type { StudentDoc, HallDoc, RuleDoc, ExamDoc } from './types';

// Default seating rules
export const defaultRules: Omit<RuleDoc, 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'Prevent Same Department Adjacency',
    description: 'Students from the same department will not be seated adjacent to each other (left, right, front, back)',
    enabled: true,
    type: 'department_adjacency',
  },
  {
    name: 'Prevent Same Subject Proximity',
    description: 'Students with the same subject will be distributed across the hall to minimize proximity',
    enabled: true,
    type: 'subject_proximity',
  },
  {
    name: 'Randomized Seating Order',
    description: 'Shuffle student order before allocation to prevent predictable patterns',
    enabled: false,
    type: 'randomization',
  },
];

// Sample halls
export const sampleHalls: Omit<HallDoc, 'createdAt' | 'updatedAt'>[] = [
  { name: 'Hall A-101', block: 'A', floor: 1, rows: 8, columns: 10, capacity: 80, blockedSeats: [], isActive: true },
  { name: 'Hall A-102', block: 'A', floor: 1, rows: 6, columns: 8, capacity: 48, blockedSeats: [{ row: 3, column: 4 }], isActive: true },
  { name: 'Hall B-201', block: 'B', floor: 2, rows: 10, columns: 12, capacity: 120, blockedSeats: [], isActive: true },
  { name: 'Hall B-202', block: 'B', floor: 2, rows: 7, columns: 9, capacity: 63, blockedSeats: [{ row: 1, column: 1 }, { row: 1, column: 9 }], isActive: true },
  { name: 'Hall C-301', block: 'C', floor: 3, rows: 8, columns: 8, capacity: 64, blockedSeats: [], isActive: true },
  { name: 'Auditorium', block: 'Main', floor: 0, rows: 15, columns: 20, capacity: 300, blockedSeats: [], isActive: true },
];

// Sample exams
export const sampleExams: Omit<ExamDoc, 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'Midterm Semester 3 - Mathematics',
    subjects: ['Mathematics'],
    departments: ['CS', 'EC', 'ME', 'CE', 'EE', 'IT'],
    date: Timestamp.fromDate(new Date('2026-02-15')),
    startTime: '09:00',
    endTime: '12:00',
    status: 'scheduled',
  },
  {
    name: 'Final Semester 3 - Data Structures',
    subjects: ['Data Structures'],
    departments: ['CS', 'IT'],
    date: Timestamp.fromDate(new Date('2026-02-20')),
    startTime: '14:00',
    endTime: '17:00',
    status: 'scheduled',
  },
  {
    name: 'Midterm Semester 5 - Machine Learning',
    subjects: ['Machine Learning'],
    departments: ['CS', 'IT', 'EC'],
    date: Timestamp.fromDate(new Date('2026-02-18')),
    startTime: '09:00',
    endTime: '12:00',
    status: 'scheduled',
  },
  {
    name: 'Practical - Database Systems',
    subjects: ['Database Systems'],
    departments: ['CS', 'IT'],
    date: Timestamp.fromDate(new Date('2026-02-22')),
    startTime: '10:00',
    endTime: '13:00',
    status: 'scheduled',
  },
];

// Sample students generator
const departments = ['CS', 'EC', 'ME', 'CE', 'EE', 'IT'] as const;
const subjects: Record<typeof departments[number], string[]> = {
  CS: ['Data Structures', 'Algorithms', 'Machine Learning', 'Database Systems', 'Operating Systems'],
  EC: ['Digital Electronics', 'Signal Processing', 'VLSI Design', 'Communication Systems'],
  ME: ['Thermodynamics', 'Fluid Mechanics', 'Machine Design', 'Manufacturing'],
  CE: ['Structural Analysis', 'Concrete Technology', 'Surveying', 'Geotechnical Engineering'],
  EE: ['Power Systems', 'Control Systems', 'Electrical Machines', 'Power Electronics'],
  IT: ['Web Development', 'Network Security', 'Cloud Computing', 'Software Engineering'],
};

const firstNames = ['Rahul', 'Priya', 'Amit', 'Sneha', 'Vikram', 'Ananya', 'Karthik', 'Meera', 'Arjun', 'Divya', 'Rohit', 'Pooja', 'Suresh', 'Kavya', 'Aditya', 'Nisha', 'Varun', 'Shreya', 'Rajesh', 'Anjali'];
const lastNames = ['Sharma', 'Patel', 'Kumar', 'Reddy', 'Singh', 'Gupta', 'Nair', 'Joshi', 'Verma', 'Iyer', 'Menon', 'Das', 'Rao', 'Pillai', 'Bhat', 'Hegde', 'Choudhury', 'Banerjee', 'Mishra', 'Pandey'];

export function generateSampleStudents(count: number = 100): Omit<StudentDoc, 'createdAt' | 'updatedAt'>[] {
  const students: Omit<StudentDoc, 'createdAt' | 'updatedAt'>[] = [];
  
  for (let i = 0; i < count; i++) {
    const dept = departments[i % departments.length];
    const year = (i % 4) + 1;
    const subjectList = subjects[dept];
    const subject = subjectList[i % subjectList.length];
    const firstName = firstNames[i % firstNames.length];
    const lastName = lastNames[Math.floor(i / firstNames.length) % lastNames.length];
    
    students.push({
      rollNumber: `${dept}2024${String(i + 1).padStart(3, '0')}`,
      name: `${firstName} ${lastName}`,
      department: dept,
      year,
      subject,
      password: 'student123', // Default password for demo
    });
  }
  
  return students;
}

// Initialize database with default data
export async function initializeDatabase(options: {
  rules?: boolean;
  halls?: boolean;
  students?: boolean;
  exams?: boolean;
  studentCount?: number;
  adminEmail?: string;
  adminPassword?: string;
} = {}) {
  const { 
    rules = true, 
    halls = true, 
    students = false, 
    exams = true,
    studentCount = 100,
    adminEmail,
    adminPassword
  } = options;
  
  const results = {
    rules: 0,
    halls: 0,
    students: 0,
    exams: 0,
    admin: false,
    errors: [] as string[],
  };

  // Create admin user if credentials provided
  if (adminEmail && adminPassword) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, adminEmail, adminPassword);
      await addUser({
        email: adminEmail,
        name: 'Admin',
        role: 'admin',
      });
      results.admin = true;
      console.log('✓ Admin user created');
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
        console.log('→ Admin user already exists');
      } else {
        results.errors.push(`Admin creation failed: ${err.message}`);
      }
    }
  }

  // Seed rules
  if (rules) {
    try {
      const existingRules = await getRules();
      if (existingRules.length === 0) {
        for (const rule of defaultRules) {
          await addRule(rule);
          results.rules++;
        }
        console.log(`✓ Added ${results.rules} seating rules`);
      } else {
        console.log('→ Rules already exist, skipping...');
      }
    } catch (err: any) {
      results.errors.push(`Rules seeding failed: ${err.message}`);
    }
  }

  // Seed halls
  if (halls) {
    try {
      const existingHalls = await getHalls();
      if (existingHalls.length === 0) {
        for (const hall of sampleHalls) {
          await addHall(hall);
          results.halls++;
        }
        console.log(`✓ Added ${results.halls} exam halls`);
      } else {
        console.log('→ Halls already exist, skipping...');
      }
    } catch (err: any) {
      results.errors.push(`Halls seeding failed: ${err.message}`);
    }
  }

  // Seed students
  if (students) {
    try {
      const existingStudents = await getStudents();
      if (existingStudents.length === 0) {
        const sampleStudents = generateSampleStudents(studentCount);
        await bulkAddStudents(sampleStudents);
        results.students = sampleStudents.length;
        console.log(`✓ Added ${results.students} students`);
      } else {
        console.log('→ Students already exist, skipping...');
      }
    } catch (err: any) {
      results.errors.push(`Students seeding failed: ${err.message}`);
    }
  }

  // Seed exams
  if (exams) {
    try {
      const existingExams = await getExams();
      if (existingExams.length === 0) {
        for (const exam of sampleExams) {
          await addExam(exam);
          results.exams++;
        }
        console.log(`✓ Added ${results.exams} exams`);
      } else {
        console.log('→ Exams already exist, skipping...');
      }
    } catch (err: any) {
      results.errors.push(`Exams seeding failed: ${err.message}`);
    }
  }

  return results;
}

export { defaultRules as seedRules, sampleHalls as seedHalls, sampleExams as seedExams };
