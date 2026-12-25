import {
  Activity,
  BarChart3,
  Boxes,
  Building2,
  CalendarDays,
  ClipboardList,
  HeartPulse,
  LayoutDashboard,
  PackageSearch,
  Receipt,
  Settings,
  ShieldCheck,
  Stethoscope,
  UserCog,
  Users,
} from "lucide-react";
import type { ComponentType } from "react";
import type { Priority, Role, Stage } from "../../lib/types";

export const roles: Role[] = ["Reception", "Nurse", "Doctor", "Pharmacy", "Cashier", "Admin"];
export const navItems = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "appointments", label: "Appointments", icon: CalendarDays },
  { id: "queue", label: "Queue", icon: ClipboardList },
  { id: "patients", label: "Patients", icon: Users },
  { id: "billing", label: "Billing", icon: Receipt },
  { id: "pharmacy", label: "Pharmacy", icon: PackageSearch },
  { id: "triage", label: "Triage", icon: HeartPulse },
  { id: "consultation", label: "Consultations", icon: Stethoscope },
  { id: "services", label: "Services", icon: Boxes },
  { id: "audit", label: "Activity log", icon: Activity },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "users", label: "Staff", icon: UserCog },
  { id: "departments", label: "Departments", icon: Building2 },
  { id: "settings", label: "Settings", icon: Settings },
] as const satisfies { id: string; label: string; icon: ComponentType<{ size?: number }> }[];
export const stageLabel: Record<Stage, string> = { registration: "Registration", waiting: "Waiting", triage: "Triage", consultation: "Consultation", pharmacy: "Pharmacy", billing: "Billing", discharged: "Discharged" };
export const priorityLabel: Record<Priority, string> = { critical: "Critical", urgent: "Urgent", soon: "Soon", routine: "Routine" };
export type ViewId = (typeof navItems)[number]["id"];
export const viewCopy = {
  appointments: { title: "Appointments", detail: "Recent arrivals, newest first · Times in UTC" },
  services: { title: "Services", detail: "Consultation and laboratory fees in MMK" },
  analytics: { title: "Analytics", detail: "Recent visits and current medicine stock" },
  users: { title: "Staff", detail: "Roles, departments and availability" },
  departments: { title: "Departments", detail: "Doctors, recent visits and capacity" },
  settings: { title: "Settings", detail: "Staff access and record policies" },
};
export { Activity, ShieldCheck };
