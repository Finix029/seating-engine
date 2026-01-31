// React Query hooks for Seat Allocations
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getAllocations, 
  getAllocationsByHall,
  getAllocationsForStudent,
  getStudentAllocation,
  addAllocation,
  bulkAddAllocations,
  deleteAllocationsByExam
} from '@/integrations/firebase';
import type { AllocationDoc } from '@/integrations/firebase';

export const allocationKeys = {
  all: ['allocations'] as const,
  byExam: (examId: string) => ['allocations', 'exam', examId] as const,
  byHall: (examId: string, hallId: string) => ['allocations', 'exam', examId, 'hall', hallId] as const,
  byStudent: (examId: string, studentId: string) => ['allocations', 'exam', examId, 'student', studentId] as const,
  forStudent: (studentId: string) => ['allocations', 'student', studentId] as const,
};

export function useAllocations(examId?: string) {
  return useQuery({
    queryKey: examId ? allocationKeys.byExam(examId) : allocationKeys.all,
    queryFn: () => getAllocations(examId),
    enabled: !!examId,
  });
}

export function useAllAllocations() {
  return useQuery({
    queryKey: allocationKeys.all,
    queryFn: () => getAllocations(),
  });
}

export function useAllocationsByHall(examId: string, hallId: string) {
  return useQuery({
    queryKey: allocationKeys.byHall(examId, hallId),
    queryFn: () => getAllocationsByHall(examId, hallId),
    enabled: !!examId && !!hallId,
  });
}

export function useStudentAllocation(examId: string, studentId: string) {
  return useQuery({
    queryKey: allocationKeys.byStudent(examId, studentId),
    queryFn: () => getStudentAllocation(examId, studentId),
    enabled: !!examId && !!studentId,
  });
}

export function useAllocationsForStudent(studentId?: string) {
  return useQuery({
    queryKey: studentId ? allocationKeys.forStudent(studentId) : allocationKeys.all,
    queryFn: () => getAllocationsForStudent(studentId as string),
    enabled: !!studentId,
  });
}

export function useAddAllocation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (allocation: Omit<AllocationDoc, 'createdAt'>) => addAllocation(allocation),
    onSuccess: (_, allocation) => {
      queryClient.invalidateQueries({ queryKey: allocationKeys.byExam(allocation.examId) });
    },
  });
}

// Alias for useAddAllocation
export function useCreateAllocation() {
  return useAddAllocation();
}

export function useBulkAddAllocations() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (allocations: Omit<AllocationDoc, 'createdAt'>[]) => bulkAddAllocations(allocations),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: allocationKeys.all });
    },
  });
}

export function useDeleteAllocationsByExam() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (examId: string) => deleteAllocationsByExam(examId),
    onSuccess: (_, examId) => {
      queryClient.invalidateQueries({ queryKey: allocationKeys.byExam(examId) });
    },
  });
}
