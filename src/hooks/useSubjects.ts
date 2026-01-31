import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addSubject, deleteSubject, getSubjects } from "@/integrations/firebase";
import type { SubjectDoc } from "@/integrations/firebase";

export const subjectKeys = {
  all: ["subjects"] as const,
};

export function useSubjects() {
  return useQuery({
    queryKey: subjectKeys.all,
    queryFn: getSubjects,
  });
}

export function useAddSubject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (subject: Omit<SubjectDoc, "createdAt" | "updatedAt">) => addSubject(subject),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: subjectKeys.all });
    },
  });
}

export function useDeleteSubject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteSubject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: subjectKeys.all });
    },
  });
}
