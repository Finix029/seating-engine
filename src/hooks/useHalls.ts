// React Query hooks for Halls
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getHalls, 
  getHallById, 
  addHall, 
  updateHall, 
  deleteHall 
} from '@/integrations/firebase';
import type { HallDoc } from '@/integrations/firebase';

export const hallKeys = {
  all: ['halls'] as const,
  detail: (id: string) => ['halls', id] as const,
};

export function useHalls() {
  return useQuery({
    queryKey: hallKeys.all,
    queryFn: getHalls,
  });
}

export function useHall(id: string) {
  return useQuery({
    queryKey: hallKeys.detail(id),
    queryFn: () => getHallById(id),
    enabled: !!id,
  });
}

export function useAddHall() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (hall: Omit<HallDoc, 'createdAt' | 'updatedAt'>) => addHall(hall),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: hallKeys.all });
    },
  });
}

export function useUpdateHall() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<HallDoc> }) => updateHall(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: hallKeys.all });
      queryClient.invalidateQueries({ queryKey: hallKeys.detail(id) });
    },
  });
}

export function useDeleteHall() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => deleteHall(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: hallKeys.all });
    },
  });
}
