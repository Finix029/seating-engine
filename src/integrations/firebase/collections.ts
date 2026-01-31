// Firestore collection references and helpers
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy,
  Timestamp,
  writeBatch,
  type DocumentData,
  type QueryConstraint
} from 'firebase/firestore';
import { db } from './config';
import type { StudentDoc, HallDoc, ExamDoc, AllocationDoc, UserDoc, RuleDoc, SubjectDoc, ReportDoc } from './types';

function stripUndefined<T extends Record<string, any>>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

// Collection names
export const COLLECTIONS = {
  STUDENTS: 'students',
  SUBJECTS: 'subjects',
  HALLS: 'halls',
  EXAMS: 'exams',
  ALLOCATIONS: 'allocations',
  REPORTS: 'reports',
  USERS: 'users',
  RULES: 'rules',
} as const;

// ===================
// SUBJECTS
// ===================
export const subjectsRef = collection(db, COLLECTIONS.SUBJECTS);

export async function getSubjects() {
  const snapshot = await getDocs(query(subjectsRef, orderBy('name')));
  return snapshot.docs.map(d => ({ id: d.id, ...(d.data() as SubjectDoc) }));
}

export async function addSubject(subject: Omit<SubjectDoc, 'createdAt' | 'updatedAt'>) {
  const now = Timestamp.now();
  return addDoc(subjectsRef, {
    ...subject,
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateSubject(id: string, data: Partial<SubjectDoc>) {
  const docRef = doc(db, COLLECTIONS.SUBJECTS, id);
  return updateDoc(docRef, {
    ...data,
    updatedAt: Timestamp.now(),
  });
}

export async function deleteSubject(id: string) {
  const docRef = doc(db, COLLECTIONS.SUBJECTS, id);
  return deleteDoc(docRef);
}

// ===================
// STUDENTS
// ===================
export const studentsRef = collection(db, COLLECTIONS.STUDENTS);

export async function getStudents() {
  const snapshot = await getDocs(query(studentsRef, orderBy('rollNumber')));
  return snapshot.docs.map(d => ({ id: d.id, ...(d.data() as StudentDoc) }));
}

export async function getStudentById(id: string) {
  const docRef = doc(db, COLLECTIONS.STUDENTS, id);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...(snapshot.data() as StudentDoc) };
}

export async function getStudentByRollNumber(rollNumber: string) {
  const q = query(studentsRef, where('rollNumber', '==', rollNumber));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  const docSnap = snapshot.docs[0];
  return { id: docSnap.id, ...(docSnap.data() as StudentDoc) };
}

export async function addStudent(student: Omit<StudentDoc, 'createdAt' | 'updatedAt'>) {
  const now = Timestamp.now();
  return addDoc(studentsRef, {
    ...stripUndefined(student as any),
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateStudent(id: string, data: Partial<StudentDoc>) {
  const docRef = doc(db, COLLECTIONS.STUDENTS, id);
  return updateDoc(docRef, {
    ...data,
    updatedAt: Timestamp.now(),
  });
}

export async function bulkUpdateStudentSubjects(studentIds: string[], subject: string) {
  // Firestore limits a write batch to 500 operations.
  const MAX_BATCH_SIZE = 500;
  const now = Timestamp.now();
  const normalized = (subject ?? '').trim();

  for (let i = 0; i < studentIds.length; i += MAX_BATCH_SIZE) {
    const chunk = studentIds.slice(i, i + MAX_BATCH_SIZE);
    const batch = writeBatch(db);

    chunk.forEach((id) => {
      const ref = doc(db, COLLECTIONS.STUDENTS, id);
      batch.update(ref, {
        subject: normalized,
        updatedAt: now,
      });
    });

    await batch.commit();
  }
}

export async function deleteStudent(id: string) {
  const docRef = doc(db, COLLECTIONS.STUDENTS, id);
  return deleteDoc(docRef);
}

export async function bulkAddStudents(students: Omit<StudentDoc, 'createdAt' | 'updatedAt'>[]) {
  // Firestore limits a write batch to 500 operations.
  const MAX_BATCH_SIZE = 500;
  const now = Timestamp.now();

  for (let i = 0; i < students.length; i += MAX_BATCH_SIZE) {
    const chunk = students.slice(i, i + MAX_BATCH_SIZE);
    const batch = writeBatch(db);

    chunk.forEach((student) => {
      const docRef = doc(studentsRef);
      batch.set(docRef, {
        ...stripUndefined(student as any),
        createdAt: now,
        updatedAt: now,
      });
    });

    await batch.commit();
  }
}

// ===================
// HALLS
// ===================
export const hallsRef = collection(db, COLLECTIONS.HALLS);

export async function getHalls() {
  const snapshot = await getDocs(query(hallsRef, orderBy('name')));
  return snapshot.docs.map(d => ({ id: d.id, ...(d.data() as HallDoc) }));
}

export async function getHallById(id: string) {
  const docRef = doc(db, COLLECTIONS.HALLS, id);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...(snapshot.data() as HallDoc) };
}

export async function addHall(hall: Omit<HallDoc, 'createdAt' | 'updatedAt'>) {
  const now = Timestamp.now();
  return addDoc(hallsRef, {
    ...hall,
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateHall(id: string, data: Partial<HallDoc>) {
  const docRef = doc(db, COLLECTIONS.HALLS, id);
  return updateDoc(docRef, {
    ...data,
    updatedAt: Timestamp.now(),
  });
}

export async function deleteHall(id: string) {
  const docRef = doc(db, COLLECTIONS.HALLS, id);
  return deleteDoc(docRef);
}

// ===================
// EXAMS
// ===================
export const examsRef = collection(db, COLLECTIONS.EXAMS);

export async function getExams() {
  const snapshot = await getDocs(query(examsRef, orderBy('date', 'desc')));
  return snapshot.docs.map(d => ({ id: d.id, ...(d.data() as ExamDoc) }));
}

export async function getExamById(id: string) {
  const docRef = doc(db, COLLECTIONS.EXAMS, id);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) return null;
  return { id: snapshot.id, ...(snapshot.data() as ExamDoc) };
}

export async function addExam(exam: Omit<ExamDoc, 'createdAt' | 'updatedAt'>) {
  const now = Timestamp.now();
  return addDoc(examsRef, {
    ...exam,
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateExam(id: string, data: Partial<ExamDoc>) {
  const docRef = doc(db, COLLECTIONS.EXAMS, id);
  return updateDoc(docRef, {
    ...data,
    updatedAt: Timestamp.now(),
  });
}

export async function deleteExam(id: string) {
  const docRef = doc(db, COLLECTIONS.EXAMS, id);
  return deleteDoc(docRef);
}

// ===================
// ALLOCATIONS
// ===================
export const allocationsRef = collection(db, COLLECTIONS.ALLOCATIONS);

export async function getAllocations(examId?: string) {
  let q;
  if (examId) {
    q = query(allocationsRef, where('examId', '==', examId));
  } else {
    q = query(allocationsRef);
  }
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => ({ id: d.id, ...(d.data() as AllocationDoc) }));
}

export async function getAllocationsByHall(examId: string, hallId: string) {
  const q = query(
    allocationsRef, 
    where('examId', '==', examId),
    where('hallId', '==', hallId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => ({ id: d.id, ...(d.data() as AllocationDoc) }));
}

export async function getAllocationsForStudent(studentId: string) {
  const q = query(allocationsRef, where('studentId', '==', studentId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => ({ id: d.id, ...(d.data() as AllocationDoc) }));
}

export async function getStudentAllocation(examId: string, studentId: string) {
  const q = query(
    allocationsRef,
    where('examId', '==', examId),
    where('studentId', '==', studentId)
  );
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  const docSnap = snapshot.docs[0];
  return { id: docSnap.id, ...(docSnap.data() as AllocationDoc) };
}

export async function addAllocation(allocation: Omit<AllocationDoc, 'createdAt'>) {
  const now = Timestamp.now();
  return addDoc(allocationsRef, {
    ...allocation,
    createdAt: now,
  });
}

export async function bulkAddAllocations(allocations: Omit<AllocationDoc, 'createdAt'>[]) {
  // Firestore limits a write batch to 500 operations.
  const MAX_BATCH_SIZE = 500;
  const now = Timestamp.now();

  for (let i = 0; i < allocations.length; i += MAX_BATCH_SIZE) {
    const chunk = allocations.slice(i, i + MAX_BATCH_SIZE);
    const batch = writeBatch(db);

    chunk.forEach((allocation) => {
      const docRef = doc(allocationsRef);
      batch.set(docRef, {
        ...allocation,
        createdAt: now,
      });
    });

    await batch.commit();
  }
}

export async function deleteAllocationsByExam(examId: string) {
  const q = query(allocationsRef, where('examId', '==', examId));
  const snapshot = await getDocs(q);
  
  const batch = writeBatch(db);
  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });
  
  return batch.commit();
}

// ===================
// REPORTS
// ===================
export const reportsRef = collection(db, COLLECTIONS.REPORTS);

export async function getReports() {
  const snapshot = await getDocs(query(reportsRef, orderBy('createdAt', 'desc')));
  return snapshot.docs.map(d => ({ id: d.id, ...(d.data() as ReportDoc) }));
}

export async function addReport(report: Omit<ReportDoc, 'createdAt'>) {
  return addDoc(reportsRef, {
    ...stripUndefined(report as any),
    createdAt: Timestamp.now(),
  });
}

// ===================
// RULES
// ===================
export const rulesRef = collection(db, COLLECTIONS.RULES);

export async function getRules() {
  const snapshot = await getDocs(rulesRef);
  return snapshot.docs.map(d => ({ id: d.id, ...(d.data() as RuleDoc) }));
}

export async function updateRule(id: string, data: Partial<RuleDoc>) {
  const docRef = doc(db, COLLECTIONS.RULES, id);
  return updateDoc(docRef, {
    ...data,
    updatedAt: Timestamp.now(),
  });
}

export async function addRule(rule: Omit<RuleDoc, 'createdAt' | 'updatedAt'>) {
  const now = Timestamp.now();
  return addDoc(rulesRef, {
    ...rule,
    createdAt: now,
    updatedAt: now,
  });
}

// ===================
// USERS
// ===================
export const usersRef = collection(db, COLLECTIONS.USERS);

export async function getUserByEmail(email: string) {
  const q = query(usersRef, where('email', '==', email));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  const docSnap = snapshot.docs[0];
  return { id: docSnap.id, ...(docSnap.data() as UserDoc) };
}

export async function addUser(user: Omit<UserDoc, 'createdAt' | 'updatedAt'>) {
  const now = Timestamp.now();
  return addDoc(usersRef, {
    ...user,
    createdAt: now,
    updatedAt: now,
  });
}
