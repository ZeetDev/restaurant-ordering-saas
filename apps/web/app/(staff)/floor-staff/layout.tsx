import { FloorStaffShell } from "@/components/floor-staff/floor-staff-shell";

export default function FloorStaffLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <FloorStaffShell>{children}</FloorStaffShell>;
}
