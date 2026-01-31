// React Query hooks for Students
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getStudents, 
  getStudentById, 
  getStudentByRollNumber,
  addStudent, 
  updateStudent, 
  deleteStudent,
  bulkAddStudents,
  bulkUpdateStudentSubjects
} from '@/integrations/firebase';
import type { StudentDoc } from '@/integrations/firebase';

export const studentKeys = {
  all: ['students'] as const,
  detail: (id: string) => ['students', id] as const,
  byRollNumber: (rollNumber: string) => ['students', 'roll', rollNumber] as const,
};

export function useStudents() {
  return useQuery({
    queryKey: studentKeys.all,
    queryFn: getStudents,
  });
}

export function useStudent(id: string) {
  return useQuery({
    queryKey: studentKeys.detail(id),
    queryFn: () => getStudentById(id),
    enabled: !!id,
  });
}

export function useStudentByRollNumber(rollNumber: string) {
  return useQuery({
    queryKey: studentKeys.byRollNumber(rollNumber),
    queryFn: () => getStudentByRollNumber(rollNumber),
    enabled: !!rollNumber,
  });
}

export function useAddStudent() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (student: Omit<StudentDoc, 'createdAt' | 'updatedAt'>) => addStudent(student),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.all });
    },
  });
}

export function useUpdateStudent() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<StudentDoc> }) => updateStudent(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: studentKeys.all });
      queryClient.invalidateQueries({ queryKey: studentKeys.detail(id) });
    },
  });
}

export function useDeleteStudent() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => deleteStudent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.all });
    },
  });
}

export function useBulkAddStudents() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (students: Omit<StudentDoc, 'createdAt' | 'updatedAt'>[]) => bulkAddStudents(students),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.all });
    },
  });
}

export function useBulkUpdateStudentSubjects() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ studentIds, subject }: { studentIds: string[]; subject: string }) =>
      bulkUpdateStudentSubjects(studentIds, subject),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.all });
    },
  });
}
