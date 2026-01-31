// React Query hooks for Exams
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getExams, 
  getExamById, 
  addExam, 
  updateExam, 
  deleteExam 
} from '@/integrations/firebase';
import type { ExamDoc } from '@/integrations/firebase';

export const examKeys = {
  all: ['exams'] as const,
  detail: (id: string) => ['exams', id] as const,
};

export function useExams() {
  return useQuery({
    queryKey: examKeys.all,
    queryFn: getExams,
  });
}

export function useExam(id: string) {
  return useQuery({
    queryKey: examKeys.detail(id),
    queryFn: () => getExamById(id),
    enabled: !!id,
  });
}

export function useAddExam() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (exam: Omit<ExamDoc, 'createdAt' | 'updatedAt'>) => addExam(exam),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: examKeys.all });
    },
  });
}

export function useUpdateExam() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ExamDoc> }) => updateExam(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: examKeys.all });
      queryClient.invalidateQueries({ queryKey: examKeys.detail(id) });
    },
  });
}

export function useDeleteExam() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => deleteExam(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: examKeys.all });
    },
  });
}
