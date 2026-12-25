import { queryClient } from "@/config/queryClient";
export const attendancePendingsKeys = {
  all: ["attendance", "pendings"] as const,
  user: (userId: string) => ["attendance", "pendings", userId] as const,
};
export function invalidateAttendancePendings() {
  return queryClient.invalidateQueries({
    queryKey: attendancePendingsKeys.all,
  });
}
