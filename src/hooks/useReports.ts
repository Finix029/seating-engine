import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addReport, getReports } from "@/integrations/firebase";
import type { ReportDoc } from "@/integrations/firebase";

export const reportKeys = {
  all: ["reports"] as const,
};

export function useReports() {
  return useQuery({
    queryKey: reportKeys.all,
    queryFn: getReports,
  });
}

export function useAddReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (report: Omit<ReportDoc, "createdAt">) => addReport(report),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportKeys.all });
    },
  });
}
