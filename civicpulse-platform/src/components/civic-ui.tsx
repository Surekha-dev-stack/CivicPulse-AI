import type { ReactNode } from "react";
import { ArrowLeft, ChevronRight, FlaskConical } from "lucide-react";
import type { Priority, Status } from "@/lib/civic-data";

export type Page =
  | "home" | "login" | "register" | "dashboard" | "report" | "track" | "chat"
  | "analytics" | "map" | "admin" | "profile" | "innovation";

export const PAGE_LABEL: Record<Page, string> = {
  home: "Home", login: "Login", register: "Create Account", dashboard: "Dashboard", report: "Report an Issue",
  track: "Track Complaint", chat: "Ask CivicPulse AI", analytics: "Analytics", map: "Smart City Map",
  admin: "Admin Command Centre", profile: "Profile", innovation: "Innovation Centre",
};

export function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button onClick={onBack} className="inline-flex items-center gap-2 rounded-xl glass px-4 py-2 text-sm font-semibold hover:border-primary/60 hover:text-primary transition">
      <ArrowLeft size={17} /> Back
    </button>
  );
}

export function PageHeader({ eyebrow, title, subtitle, onBack, onHome, page, actions }: {
  eyebrow: string; title: string; subtitle?: string; onBack: () => void; onHome: () => void; page: Page; actions?: ReactNode;
}) {
  return (
    <div className="mb-7 animate-fade-up">
      <div className="flex flex-wrap items-center gap-4">
        <BackButton onBack={onBack} />
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
          <button onClick={onHome} className="hover:text-primary">Home</button>
          <ChevronRight size={13} />
          <span className="text-foreground">{PAGE_LABEL[page]}</span>
        </nav>
      </div>
      <div className="mt-5 grid gap-4 sm:flex sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-[0.2em] text-primary">{eyebrow}</p>
          <h2 className="font-display text-3xl md:text-4xl font-bold mt-1">{title}</h2>
          {subtitle && <p className="text-muted-foreground mt-2">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
      </div>
    </div>
  );
}

export function DemoBadge({ children = "Demo data" }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-1 text-[11px] font-bold text-warning">
      <FlaskConical size={12} /> {children}
    </span>
  );
}

export function StatusPill({ status }: { status: Status }) {
  const cls = status === "Resolved" ? "bg-success/15 text-success" : status === "In Progress" ? "bg-info/15 text-info" : status === "Assigned" ? "bg-primary/15 text-primary" : "bg-warning/15 text-warning";
  return <span className={`text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap ${cls}`}>{status}</span>;
}

export function PriorityPill({ priority }: { priority: Priority }) {
  const cls = priority === "High" ? "bg-destructive/15 text-destructive" : priority === "Medium" ? "bg-warning/15 text-warning" : "bg-success/15 text-success";
  return <span className={`text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${cls}`}>{priority}</span>;
}

export const btnPrimary = "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-brand px-5 py-3 text-sm font-bold text-primary-foreground shadow-glow hover:brightness-110 transition";
export const btnGhost = "inline-flex items-center justify-center gap-2 rounded-xl glass px-5 py-3 text-sm font-bold hover:border-primary/60 hover:text-primary transition";
export const inputCls = "w-full rounded-xl border border-input bg-background/60 px-4 py-3 text-sm outline-hidden focus:ring-2 focus:ring-ring placeholder:text-muted-foreground";
export const card = "glass rounded-2xl";
