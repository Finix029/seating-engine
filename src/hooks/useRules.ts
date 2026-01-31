// React Query hooks for Seating Rules
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getRules, updateRule, addRule } from '@/integrations/firebase';
import type { RuleDoc } from '@/integrations/firebase';

export const ruleKeys = {
  all: ['rules'] as const,
};

export function useRules() {
  return useQuery({
    queryKey: ruleKeys.all,
    queryFn: getRules,
  });
}

export function useUpdateRule() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<RuleDoc> }) => updateRule(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ruleKeys.all });
    },
  });
}

export function useAddRule() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (rule: Omit<RuleDoc, 'createdAt' | 'updatedAt'>) => addRule(rule),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ruleKeys.all });
    },
  });
}
