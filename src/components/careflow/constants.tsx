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
export const viewCopy: Record<ViewId, { title: string; detail: string }> = {
  overview: { title: "Operations overview", detail: "Today’s clinic activity at a glance." },
  appointments: { title: "Appointments", detail: "Recent arrivals, newest first. Times are in UTC." },
  patients: { title: "Patients", detail: "Fictional records · select a patient to inspect their journey." },
  queue: { title: "Patient Queue", detail: "Priority-sorted patients currently moving through OPD." },
  triage: { title: "Triage", detail: "Record observations before consultation." },
  consultation: { title: "Consultations", detail: "Review triage notes and record findings." },
  pharmacy: { title: "Pharmacy", detail: "Monitor medicine stock and fulfill prescriptions." },
  billing: { title: "Billing", detail: "Review line items, then mark the visit paid to discharge the patient." },
  services: { title: "Services", detail: "Consultation and lab fees." },
  audit: { title: "Activity log", detail: "Recent activity visible to your role." },
  analytics: { title: "Analytics", detail: "Visits and medicine stock." },
  users: { title: "Staff", detail: "Staff access and role assignments." },
  departments: { title: "Departments", detail: "Department staffing and utilization." },
  settings: { title: "Settings", detail: "Current access and record policies." },
};
export { Activity, ShieldCheck };
