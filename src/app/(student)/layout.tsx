import { StudentShell } from "@/components/student/StudentShell";

/** The student portal: dashboard, results, study lists, jobs and account pages share one sidebar. */
export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return <StudentShell>{children}</StudentShell>;
}
