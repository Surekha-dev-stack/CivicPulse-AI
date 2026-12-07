import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus, Search, FileText, Clock, Activity, CheckCircle2, Bell, Bot, MapPin, Camera, Sparkles, Send, Trash2,
  ZoomIn, ZoomOut, LocateFixed, Building2, Copy, ListChecks, Brain, Mic, Radar, LineChart as LineIcon, Map as MapIcon,
  ShieldCheck, User, LogOut, Mail, Phone, Check, ArrowUpRight, Construction, Droplets, Trash, Car, Lightbulb, HeartPulse, CircleHelp, Waves,
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  CATEGORIES, DEPARTMENTS, STATUSES, AREAS, analyzeComplaint, chatReply, computeStats, nextComplaintId, setStatus, SUGGESTIONS,
  type Analysis, type Category, type Complaint, type Lang, type Priority, type Status,
} from "@/lib/civic-data";
import { PageHeader, DemoBadge, StatusPill, PriorityPill, btnPrimary, btnGhost, inputCls, card, type Page } from "./civic-ui";

export interface Ctx {
  complaints: Complaint[];
  update: (fn: (list: Complaint[]) => Complaint[]) => void;
  go: (p: Page) => void;
  back: () => void;
  user: { name: string; email: string; phone?: string; role: "citizen" | "admin" } | null;
  logout: () => void;
  trackId: string;
  setTrackId: (id: string) => void;
}

export const CAT_ICON: Record<Category, typeof Construction> = {
  "Road damage": Construction, "Water shortage": Droplets, "Drainage problems": Waves, "Garbage collection": Trash,
  "Traffic congestion": Car, "Streetlight problems": Lightbulb, "Public health": HeartPulse, Other: CircleHelp,
};
const CAT_COLOR: Record<Category, string> = {
  "Road damage": "var(--chart-4)", "Water shortage": "var(--chart-1)", "Drainage problems": "var(--chart-2)",
  "Garbage collection": "var(--chart-3)", "Traffic congestion": "var(--destructive)", "Streetlight problems": "var(--warning)",
  "Public health": "var(--chart-5)", Other: "var(--muted-foreground)",
};
const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const header = (ctx: Ctx, page: Page) => ({ onBack: ctx.back, onHome: () => ctx.go("home"), page });

function StatCards({ complaints }: { complaints: Complaint[] }) {
  const s = computeStats(complaints);
  const items = [
    { label: "Total complaints", value: s.total, icon: FileText, cls: "text-primary bg-primary/15" },
    { label: "Pending", value: s.pending, icon: Clock, cls: "text-warning bg-warning/15" },
    { label: "In progress", value: s.inProgress, icon: Activity, cls: "text-info bg-info/15" },
    { label: "Resolved", value: s.resolved, icon: CheckCircle2, cls: "text-success bg-success/15" },
  ];
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((it, i) => (
        <div key={it.label} className={`${card} p-5 hover:-translate-y-1 hover:shadow-glow transition animate-fade-up`} style={{ animationDelay: `${i * 60}ms` }}>
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${it.cls}`}><it.icon size={22} /></div>
          <p className="font-display text-3xl font-bold mt-4">{it.value}</p>
          <p className="text-sm text-muted-foreground mt-1">{it.label}</p>
        </div>
      ))}
    </div>
  );
}

function ComplaintRow({ c, onOpen }: { c: Complaint; onOpen?: () => void }) {
  const Icon = CAT_ICON[c.category];
  return (
    <button onClick={onOpen} className="w-full text-left py-4 grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center hover:bg-accent/30 rounded-xl px-3 transition">
      <div className="flex gap-3 min-w-0">
        <div className="w-10 h-10 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><Icon size={19} /></div>
        <div className="min-w-0">
          <p className="font-semibold truncate">{c.title}</p>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">{c.id} • {c.category} • {fmt(c.createdAt)}{c.sample ? " • sample" : ""}</p>
          <p className="text-xs text-muted-foreground mt-0.5 flex gap-1 items-center truncate"><MapPin size={12} className="shrink-0" /> {c.location}</p>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1.5 shrink-0"><StatusPill status={c.status} /><PriorityPill priority={c.priority} /></div>
    </button>
  );
}

// ---------------- Dashboard ----------------
export function DashboardPage({ ctx }: { ctx: Ctx }) {
  const { complaints } = ctx;
  const open = (id: string) => { ctx.setTrackId(id); ctx.go("track"); };
  const notes = complaints.flatMap((c) => c.history.slice(-1).map((h) => ({ c, h }))).sort((a, b) => b.h.at.localeCompare(a.h.at)).slice(0, 5);
  const byStatus = STATUSES.map((s) => ({ name: s, value: complaints.filter((c) => c.status === s).length }));
  return (
    <>
      <PageHeader {...header(ctx, "dashboard")} eyebrow="CITIZEN PORTAL" title={`Welcome back${ctx.user ? "" : ""}`} subtitle="Your civic activity overview."
        actions={<>
          <button onClick={() => ctx.go("report")} className={btnPrimary}><Plus size={17} /> Quick Report</button>
          <button onClick={() => ctx.go("track")} className={btnGhost}><Search size={17} /> Track Complaint</button>
          <button onClick={() => ctx.go("chat")} className={btnGhost}><Bot size={17} /> AI Assistant</button>
        </>} />
      <StatCards complaints={complaints} />
      <div className="grid lg:grid-cols-3 gap-5 mt-6">
        <section className={`${card} p-5 lg:col-span-2`}>
          <div className="flex justify-between items-center mb-2"><h3 className="font-display text-lg font-bold">Recent complaints</h3><button onClick={() => ctx.go("track")} className="text-primary text-sm font-bold">Track →</button></div>
          <div className="divide-y divide-border">{complaints.slice(0, 5).map((c) => <ComplaintRow key={c.id} c={c} onOpen={() => open(c.id)} />)}</div>
        </section>
        <section className={`${card} p-5`}>
          <h3 className="font-display text-lg font-bold flex items-center gap-2 mb-3"><Bell size={18} className="text-primary" /> Notifications</h3>
          <ul className="space-y-3">
            {notes.map(({ c, h }) => (
              <li key={c.id + h.at}><button onClick={() => open(c.id)} className="w-full text-left rounded-xl bg-background/40 p-3 hover:bg-accent/40 transition">
                <p className="text-sm font-semibold">{c.id} is now <span className="text-primary">{h.status}</span></p>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{c.title} • {fmt(h.at)}</p>
              </button></li>
            ))}
          </ul>
        </section>
      </div>
      <div className="grid lg:grid-cols-3 gap-5 mt-5">
        <section className={`${card} p-5`}>
          <h3 className="font-display text-lg font-bold mb-3">Status overview</h3>
          <div className="h-56"><ResponsiveContainer><PieChart><Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
            {byStatus.map((_, i) => <Cell key={i} fill={`var(--chart-${(i % 5) + 1})`} />)}</Pie><Tooltip contentStyle={tooltipStyle} /></PieChart></ResponsiveContainer></div>
        </section>
        <section className={`${card} p-5 lg:col-span-2`}>
          <div className="flex justify-between items-center mb-3"><h3 className="font-display text-lg font-bold">Smart City Map</h3><button onClick={() => ctx.go("map")} className="text-primary text-sm font-bold">Open map →</button></div>
          <MiniMap complaints={complaints} onPick={(c) => open(c.id)} />
        </section>
      </div>
    </>
  );
}
const tooltipStyle = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" };

// ---------------- Report ----------------
export function ReportPage({ ctx }: { ctx: Ctx }) {
  const [f, setF] = useState({ title: "", description: "", category: "", location: "", area: AREAS[0] ?? "Other", priority: "Medium" as Priority });
  const [photo, setPhoto] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [submitted, setSubmitted] = useState<Complaint | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.title.trim().length < 5) e["title"] = "Enter a title of at least 5 characters.";
    if (f.description.trim().length < 15) e["description"] = "Describe the problem in at least 15 characters.";
    if (!f.category) e["category"] = "Choose a category.";
    if (f.location.trim().length < 3) e["location"] = "Enter the location.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const runAnalysis = () => {
    if (!f.title.trim() && !f.description.trim()) { setErrors({ description: "Add a title or description to analyse." }); return; }
    setAnalysis(analyzeComplaint(f, ctx.complaints));
  };
  const onPhoto = (file?: File) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { setErrors((e) => ({ ...e, photo: "Photo must be under 4 MB." })); return; }
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 640 / img.width); const cv = document.createElement("canvas");
        cv.width = img.width * s; cv.height = img.height * s; cv.getContext("2d")?.drawImage(img, 0, 0, cv.width, cv.height);
        setPhoto(cv.toDataURL("image/jpeg", 0.7));
      };
      img.src = String(r.result);
    };
    r.readAsDataURL(file);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const cat = f.category as Category;
    const now = new Date().toISOString();
    const c: Complaint = {
      id: nextComplaintId(ctx.complaints), title: f.title.trim(), description: f.description.trim(), category: cat,
      location: f.location.trim(), area: f.area, priority: f.priority, status: "Submitted", department: DEPARTMENTS[cat],
      createdAt: now, ...(photo ? { photo } : {}), x: 12 + Math.round(Math.random() * 76), y: 15 + Math.round(Math.random() * 70),
      sample: false, history: [{ status: "Submitted", at: now }],
    };
    ctx.update((list) => [c, ...list]);
    setSubmitted(c);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (submitted) return (
    <>
      <PageHeader {...header(ctx, "report")} eyebrow="CITIZEN SERVICES" title="Complaint submitted" />
      <div className={`${card} p-7 max-w-3xl animate-fade-up`}>
        <div className="flex items-center gap-3 text-success"><CheckCircle2 size={30} /><p className="font-display text-xl font-bold">Your complaint was registered successfully.</p></div>
        <p className="mt-4 text-muted-foreground">Complaint ID</p>
        <p className="font-display text-4xl font-bold text-gradient">{submitted.id}</p>
        <dl className="grid sm:grid-cols-2 gap-4 mt-6 text-sm">
          {[["Title", submitted.title], ["Category", submitted.category], ["Location", `${submitted.location} (${submitted.area})`], ["Priority", submitted.priority], ["Department", submitted.department], ["Submitted", fmt(submitted.createdAt)]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-background/40 p-3"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-semibold mt-0.5">{v}</dd></div>
          ))}
        </dl>
        <p className="text-sm mt-4 text-muted-foreground">{submitted.description}</p>
        {submitted.photo && <img src={submitted.photo} alt="Submitted issue" className="mt-4 rounded-xl max-h-64 object-cover" />}
        <div className="flex flex-wrap gap-3 mt-6">
          <button onClick={() => { ctx.setTrackId(submitted.id); ctx.go("track"); }} className={btnPrimary}>Track this complaint <ArrowUpRight size={16} /></button>
          <button onClick={() => { setSubmitted(null); setF({ title: "", description: "", category: "", location: "", area: AREAS[0] ?? "Other", priority: "Medium" }); setPhoto(""); setAnalysis(null); }} className={btnGhost}>Report another</button>
          <button onClick={() => ctx.go("dashboard")} className={btnGhost}>Go to dashboard</button>
        </div>
      </div>
    </>
  );

  const err = (k: string) => errors[k] && <p className="text-destructive text-xs mt-1.5">{errors[k]}</p>;
  return (
    <>
      <PageHeader {...header(ctx, "report")} eyebrow="CITIZEN SERVICES" title="Report a Civic Issue" subtitle="Tell us about the problem in your neighbourhood." />
      <div className="grid lg:grid-cols-5 gap-5">
        <form onSubmit={submit} noValidate className={`${card} p-6 md:p-7 space-y-5 lg:col-span-3`}>
          <div><label className="block font-semibold text-sm mb-2">Complaint title *</label>
            <input value={f.title} maxLength={100} onChange={(e) => set("title", e.target.value)} placeholder="Example: Large pothole near main road" className={inputCls} />{err("title")}</div>
          <div><label className="block font-semibold text-sm mb-2">Description *</label>
            <textarea value={f.description} maxLength={1000} onChange={(e) => set("description", e.target.value)} rows={4} placeholder="Explain the problem and its impact..." className={`${inputCls} resize-none`} />{err("description")}</div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="block font-semibold text-sm mb-2">Category *</label>
              <select value={f.category} onChange={(e) => set("category", e.target.value)} className={inputCls}>
                <option value="">Select a category</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>{err("category")}</div>
            <div><label className="block font-semibold text-sm mb-2">Priority</label>
              <select value={f.priority} onChange={(e) => set("priority", e.target.value)} className={inputCls}><option>Low</option><option>Medium</option><option>High</option></select></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="block font-semibold text-sm mb-2">Location *</label>
              <div className="relative"><MapPin className="absolute left-3 top-3.5 text-muted-foreground" size={17} />
                <input value={f.location} maxLength={150} onChange={(e) => set("location", e.target.value)} placeholder="Street or landmark" className={`${inputCls} pl-10`} /></div>{err("location")}</div>
            <div><label className="block font-semibold text-sm mb-2">Area</label>
              <select value={f.area} onChange={(e) => set("area", e.target.value)} className={inputCls}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></div>
          </div>
          <div><label className="block font-semibold text-sm mb-2">Upload photograph</label>
            <label className="border-2 border-dashed border-input rounded-xl p-6 flex flex-col items-center cursor-pointer hover:border-primary transition">
              {photo ? <img src={photo} alt="Preview" className="max-h-40 rounded-lg" /> : <><Camera size={28} className="text-primary mb-2" /><span className="font-semibold text-sm">Choose an issue photograph</span><span className="text-xs text-muted-foreground mt-1">JPG or PNG, up to 4 MB</span></>}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
            </label>{err("photo")}</div>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className={`${btnPrimary} flex-1`}>Submit complaint <ArrowUpRight size={17} /></button>
            <button type="button" onClick={runAnalysis} className={btnGhost}><Sparkles size={17} /> Analyse with AI</button>
          </div>
        </form>
        <AnalysisPanel analysis={analysis} onApply={(a) => setF((p) => ({ ...p, category: a.category, priority: a.priority }))} onOpen={(id) => { ctx.setTrackId(id); ctx.go("track"); }} />
      </div>
    </>
  );
}

function AnalysisPanel({ analysis, onApply, onOpen }: { analysis: Analysis | null; onApply: (a: Analysis) => void; onOpen: (id: string) => void }) {
  return (
    <aside className={`${card} p-6 lg:col-span-2 h-fit relative overflow-hidden`}>
      <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-primary/20 blur-3xl" />
      <div className="relative flex items-center justify-between gap-2">
        <h3 className="font-display text-lg font-bold flex items-center gap-2"><Brain size={19} className="text-primary" /> AI Complaint Analysis</h3>
        <DemoBadge>Simulated demo</DemoBadge>
      </div>
      {!analysis ? (
        <p className="relative text-sm text-muted-foreground mt-4">Fill in the title, description and location, then press <strong className="text-foreground">Analyse with AI</strong> to get a suggested category, department, priority, summary, possible duplicates and next steps.</p>
      ) : (
        <div className="relative space-y-4 mt-4 text-sm animate-fade-up">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-background/40 p-3"><p className="text-xs text-muted-foreground">Suggested category</p><p className="font-semibold mt-0.5">{analysis.category}</p></div>
            <div className="rounded-xl bg-background/40 p-3"><p className="text-xs text-muted-foreground">Priority</p><div className="mt-1"><PriorityPill priority={analysis.priority} /></div></div>
            <div className="rounded-xl bg-background/40 p-3 col-span-2"><p className="text-xs text-muted-foreground">Suggested department</p><p className="font-semibold mt-0.5 flex items-center gap-2"><Building2 size={15} className="text-primary" />{analysis.department}</p></div>
          </div>
          <div><p className="text-xs text-muted-foreground">Confidence (rule-based)</p><div className="h-2 rounded-full bg-muted mt-1.5"><div className="h-2 rounded-full bg-gradient-brand" style={{ width: `${analysis.confidence}%` }} /></div></div>
          <div><p className="text-xs text-muted-foreground mb-1">Summary</p><p>{analysis.summary}</p></div>
          <div><p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><Copy size={12} /> Possible duplicates</p>
            {analysis.duplicates.length ? analysis.duplicates.map((d) => <button key={d.id} onClick={() => onOpen(d.id)} className="block w-full text-left rounded-lg bg-warning/10 px-3 py-2 mt-1 hover:bg-warning/20"><span className="font-semibold">{d.id}</span> — {d.title}</button>) : <p className="text-success">No similar open complaints found.</p>}</div>
          <div><p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><ListChecks size={12} /> Recommended next steps</p>
            <ol className="space-y-1.5">{analysis.steps.map((s, i) => <li key={s} className="flex gap-2"><span className="text-primary font-bold">{i + 1}.</span>{s}</li>)}</ol></div>
          <button onClick={() => onApply(analysis)} className={`${btnGhost} w-full`}><Check size={16} /> Apply suggestions to form</button>
          <p className="text-[11px] text-muted-foreground">Demo results from keyword rules in the browser — not a real AI model.</p>
        </div>
      )}
    </aside>
  );
}

// ---------------- Track ----------------
export function TrackPage({ ctx }: { ctx: Ctx }) {
  const [q, setQ] = useState(ctx.trackId);
  const [error, setError] = useState("");
  const found = ctx.complaints.find((c) => c.id.toLowerCase() === ctx.trackId.trim().toLowerCase());
  const search = (e: React.FormEvent) => {
    e.preventDefault();
    const hit = ctx.complaints.find((c) => c.id.toLowerCase() === q.trim().toLowerCase());
    setError(hit ? "" : `No complaint found with ID “${q.trim()}”.`);
    ctx.setTrackId(hit ? hit.id : "");
  };
  const advance = (c: Complaint) => {
    const i = STATUSES.indexOf(c.status);
    if (i < STATUSES.length - 1) ctx.update((list) => list.map((x) => (x.id === c.id ? setStatus(x, STATUSES[i + 1] ?? "Resolved") : x)));
  };
  return (
    <>
      <PageHeader {...header(ctx, "track")} eyebrow="REAL-TIME TRACKING" title="Track Complaint" subtitle="Enter your complaint ID to see its progress." />
      <form onSubmit={search} className={`${card} p-4 flex flex-col sm:flex-row gap-3`}>
        <div className="relative flex-1"><Search className="absolute left-3 top-3.5 text-muted-foreground" size={17} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. CP-2026-1001" className={`${inputCls} pl-10`} /></div>
        <button className={btnPrimary}>Track</button>
      </form>
      {error && <p className="mt-3 text-destructive text-sm">{error}</p>}
      {!found && (
        <div className="mt-5"><p className="text-sm text-muted-foreground mb-2">Or pick one of the recent complaints:</p>
          <div className="flex flex-wrap gap-2">{ctx.complaints.slice(0, 6).map((c) => <button key={c.id} onClick={() => { setQ(c.id); ctx.setTrackId(c.id); setError(""); }} className="rounded-full glass px-3 py-1.5 text-xs font-semibold hover:text-primary">{c.id}</button>)}</div></div>
      )}
      {found && (
        <div className="grid lg:grid-cols-5 gap-5 mt-5 animate-fade-up">
          <section className={`${card} p-6 lg:col-span-2`}>
            <div className="flex items-center gap-2 flex-wrap"><p className="font-display text-2xl font-bold text-gradient">{found.id}</p>{found.sample && <DemoBadge>Sample</DemoBadge>}</div>
            <h3 className="font-semibold text-lg mt-2">{found.title}</h3>
            <p className="text-sm text-muted-foreground mt-2">{found.description}</p>
            {found.photo && <img src={found.photo} alt="Issue" className="mt-3 rounded-xl max-h-48 object-cover" />}
            <dl className="grid grid-cols-2 gap-3 mt-5 text-sm">
              {[["Category", found.category], ["Location", found.location], ["Submitted", fmt(found.createdAt)], ["Department", found.department]].map(([k, v]) => <div key={k} className="rounded-xl bg-background/40 p-3"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-semibold mt-0.5">{v}</dd></div>)}
              <div className="rounded-xl bg-background/40 p-3"><dt className="text-xs text-muted-foreground">Priority</dt><dd className="mt-1"><PriorityPill priority={found.priority} /></dd></div>
              <div className="rounded-xl bg-background/40 p-3"><dt className="text-xs text-muted-foreground">Status</dt><dd className="mt-1"><StatusPill status={found.status} /></dd></div>
            </dl>
          </section>
          <section className={`${card} p-6 lg:col-span-3`}>
            <div className="flex justify-between items-center gap-2 flex-wrap mb-6"><h3 className="font-display text-lg font-bold">Status timeline</h3>
              {found.status !== "Resolved" && <button onClick={() => advance(found)} className={btnGhost}><Activity size={16} /> Demo: move to next stage</button>}</div>
            <ol className="relative">
              {STATUSES.map((s, i) => {
                const h = found.history.find((x) => x.status === s);
                const cur = found.status === s;
                return (
                  <li key={s} className="flex gap-4 pb-7 last:pb-0 relative">
                    {i < STATUSES.length - 1 && <span className={`absolute left-[17px] top-9 w-0.5 h-[calc(100%-2.25rem)] ${h ? "bg-primary" : "bg-border"}`} />}
                    <span className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${h ? "bg-gradient-brand text-primary-foreground" : "bg-muted text-muted-foreground"} ${cur ? "ring-4 ring-primary/30" : ""}`}>{h ? <Check size={16} /> : i + 1}</span>
                    <div><p className={`font-semibold ${h ? "" : "text-muted-foreground"}`}>{s}{cur && <span className="ml-2 text-xs text-primary">Current</span>}</p>
                      <p className="text-xs text-muted-foreground">{h ? fmt(h.at) : "Pending"}</p></div>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      )}
    </>
  );
}

// ---------------- Chat ----------------
interface Msg { from: "user" | "bot"; text: string }
export function ChatPage({ ctx }: { ctx: Ctx }) {
  const [lang, setLang] = useState<Lang>("en");
  const greet: Record<Lang, string> = { en: "Hello! I'm CivicPulse AI. Ask me about reporting or tracking civic problems.", te: "నమస్కారం! నేను CivicPulse AI. పౌర సమస్యల గురించి అడగండి.", hi: "नमस्ते! मैं CivicPulse AI हूँ। नागरिक समस्याओं के बारे में पूछिए।" };
  const [msgs, setMsgs] = useState<Msg[]>([{ from: "bot", text: greet.en }]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs, typing]);
  const send = (t: string) => {
    const m = t.trim(); if (!m || typing) return;
    setMsgs((p) => [...p, { from: "user", text: m.slice(0, 500) }]); setText(""); setTyping(true);
    setTimeout(() => { setMsgs((p) => [...p, { from: "bot", text: chatReply(m, lang) }]); setTyping(false); }, 900);
  };
  return (
    <>
      <PageHeader {...header(ctx, "chat")} eyebrow="AI ASSISTANT" title="ASK CIVICPULSE AI" subtitle="Get help with civic problems in English, Telugu or Hindi."
        actions={<><DemoBadge>Simulated responses</DemoBadge></>} />
      <div className={`${card} flex flex-col h-[70vh] max-w-4xl`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <div className="flex gap-1 rounded-xl bg-background/50 p-1">
            {(["en", "te", "hi"] as Lang[]).map((l) => <button key={l} onClick={() => { setLang(l); setMsgs([{ from: "bot", text: greet[l] }]); }} className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${lang === l ? "bg-gradient-brand text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{l === "en" ? "English" : l === "te" ? "తెలుగు" : "हिन्दी"}</button>)}
          </div>
          <button onClick={() => setMsgs([{ from: "bot", text: greet[lang] }])} className="text-sm text-muted-foreground hover:text-destructive flex items-center gap-1.5"><Trash2 size={15} /> Clear conversation</button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {msgs.map((m, i) => (
            <div key={i} className={`flex gap-2 ${m.from === "user" ? "justify-end" : ""}`}>
              {m.from === "bot" && <div className="w-8 h-8 shrink-0 rounded-full bg-gradient-brand text-primary-foreground flex items-center justify-center"><Bot size={16} /></div>}
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${m.from === "user" ? "bg-gradient-brand text-primary-foreground" : "bg-background/60"}`}>
                {m.text}{m.from === "bot" && i > 0 && <span className="block text-[10px] mt-1 opacity-60">Demo response</span>}</div>
            </div>
          ))}
          {typing && <div className="flex gap-2"><div className="w-8 h-8 rounded-full bg-gradient-brand text-primary-foreground flex items-center justify-center"><Bot size={16} /></div>
            <div className="rounded-2xl bg-background/60 px-4 py-3 flex gap-1">{[0, 1, 2].map((d) => <span key={d} className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${d * 150}ms` }} />)}</div></div>}
          <div ref={endRef} />
        </div>
        <div className="p-4 border-t border-border space-y-3">
          <div className="flex flex-wrap gap-2">{SUGGESTIONS[lang].map((s) => <button key={s} onClick={() => send(s)} className="rounded-full glass px-3 py-1.5 text-xs hover:text-primary">{s}</button>)}</div>
          <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2">
            <input value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Type your question..." className={inputCls} />
            <button aria-label="Send" className={`${btnPrimary} px-4`}><Send size={17} /></button>
          </form>
        </div>
      </div>
    </>
  );
}

// ---------------- Admin ----------------
export function AdminPage({ ctx }: { ctx: Ctx }) {
  const [q, setQ] = useState(""); const [cat, setCat] = useState("All"); const [sel, setSel] = useState<string | null>(null);
  const rows = ctx.complaints.filter((c) => (cat === "All" || c.category === cat) && `${c.id} ${c.title} ${c.location}`.toLowerCase().includes(q.toLowerCase()));
  const selected = ctx.complaints.find((c) => c.id === sel);
  const patch = (id: string, fn: (c: Complaint) => Complaint) => ctx.update((list) => list.map((c) => (c.id === id ? fn(c) : c)));
  return (
    <>
      <PageHeader {...header(ctx, "admin")} eyebrow="AUTHORITY ACCESS" title="Admin Command Centre" subtitle="Manage, assign and resolve citizen complaints." actions={<DemoBadge>Demo admin access</DemoBadge>} />
      <StatCards complaints={ctx.complaints} />
      <div className={`${card} p-4 mt-5 flex flex-col md:flex-row gap-3`}>
        <div className="relative flex-1"><Search className="absolute left-3 top-3.5 text-muted-foreground" size={17} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ID, title or location" className={`${inputCls} pl-10`} /></div>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={`${inputCls} md:w-60`}><option>All</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <div className="grid xl:grid-cols-3 gap-5 mt-5">
        <div className={`${card} overflow-x-auto xl:col-span-2`}>
          <table className="w-full text-sm min-w-[720px]">
            <thead><tr className="text-left text-xs text-muted-foreground border-b border-border">{["ID", "Complaint", "Priority", "Department", "Status"].map((h) => <th key={h} className="p-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} onClick={() => setSel(c.id)} className={`border-b border-border/60 cursor-pointer hover:bg-accent/30 ${sel === c.id ? "bg-accent/40" : ""}`}>
                  <td className="p-3 font-semibold whitespace-nowrap">{c.id}</td>
                  <td className="p-3"><p className="font-medium">{c.title}</p><p className="text-xs text-muted-foreground">{c.category} • {c.area}</p></td>
                  <td className="p-3"><PriorityPill priority={c.priority} /></td>
                  <td className="p-3" onClick={(e) => e.stopPropagation()}><select value={c.department} onChange={(e) => patch(c.id, (x) => ({ ...x, department: e.target.value }))} className="rounded-lg border border-input bg-background/60 px-2 py-1.5 text-xs">{Object.values(DEPARTMENTS).map((d) => <option key={d}>{d}</option>)}</select></td>
                  <td className="p-3" onClick={(e) => e.stopPropagation()}><select value={c.status} onChange={(e) => patch(c.id, (x) => setStatus(x, e.target.value as Status))} className="rounded-lg border border-input bg-background/60 px-2 py-1.5 text-xs">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="p-8 text-center text-muted-foreground">No complaints match your filters.</p>}
        </div>
        <aside className={`${card} p-5 h-fit`}>
          {selected ? (<>
            <p className="font-display text-xl font-bold text-gradient">{selected.id}</p>
            <h3 className="font-semibold mt-1">{selected.title}</h3>
            <p className="text-sm text-muted-foreground mt-2">{selected.description}</p>
            {selected.photo && <img src={selected.photo} alt="Issue" className="mt-3 rounded-xl max-h-40 object-cover" />}
            <div className="mt-4 space-y-2 text-sm">
              <p className="flex gap-2"><MapPin size={15} className="text-primary shrink-0 mt-0.5" />{selected.location}</p>
              <p className="flex gap-2"><Building2 size={15} className="text-primary shrink-0 mt-0.5" />{selected.department}</p>
              <p className="flex gap-2"><Clock size={15} className="text-primary shrink-0 mt-0.5" />Submitted {fmt(selected.createdAt)}</p>
            </div>
            <div className="mt-4"><p className="text-xs text-muted-foreground mb-1.5">Priority</p><div className="flex gap-2">{(["Low", "Medium", "High"] as Priority[]).map((p) => <button key={p} onClick={() => patch(selected.id, (x) => ({ ...x, priority: p }))} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${selected.priority === p ? "bg-gradient-brand text-primary-foreground" : "glass"}`}>{p}</button>)}</div></div>
            <button onClick={() => patch(selected.id, (x) => setStatus(x, "Resolved"))} disabled={selected.status === "Resolved"} className={`${btnPrimary} w-full mt-5 disabled:opacity-50`}><CheckCircle2 size={16} /> Mark as resolved</button>
          </>) : <p className="text-sm text-muted-foreground">Select a complaint from the table to see its details.</p>}
        </aside>
      </div>
    </>
  );
}

// ---------------- Map ----------------
function MapCanvas({ complaints, zoom = 1, selected, onPick }: { complaints: Complaint[]; zoom?: number; selected?: string | undefined; onPick: (c: Complaint) => void }) {
  return (
    <div className="relative w-full h-full overflow-hidden rounded-xl bg-[oklch(0.19_0.05_255)]">
      <div className="absolute inset-0 transition-transform duration-300 origin-center" style={{ transform: `scale(${zoom})` }}>
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <defs><pattern id="g" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="oklch(1 0 0 / 0.05)" strokeWidth="0.2" /></pattern></defs>
          <rect width="100" height="100" fill="url(#g)" />
          <path d="M-5 70 C 20 60, 40 85, 60 70 S 90 55, 105 62" stroke="oklch(0.55 0.12 230 / 0.5)" strokeWidth="4" fill="none" />
          {[["M0 40H100", 1.4], ["M0 20H100", 0.7], ["M0 85H100", 0.7], ["M45 0V100", 1.4], ["M20 0V100", 0.7], ["M75 0V100", 0.7], ["M0 0L100 100", 0.6]].map(([d, w]) => <path key={d as string} d={d as string} stroke="oklch(0.8 0.15 210 / 0.25)" strokeWidth={w as number} />)}
          {[[8, 5, 9, 11], [25, 24, 15, 12], [52, 5, 18, 12], [80, 22, 15, 14], [55, 46, 15, 18], [5, 45, 12, 20], [80, 75, 15, 8]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="1" fill="oklch(1 0 0 / 0.04)" />)}
        </svg>
        {complaints.map((c) => {
          const Icon = CAT_ICON[c.category];
          return (
            <button key={c.id} onClick={() => onPick(c)} title={`${c.id} — ${c.title}`} className="absolute -translate-x-1/2 -translate-y-full group" style={{ left: `${c.x}%`, top: `${c.y}%` }}>
              <span className={`flex items-center justify-center w-8 h-8 rounded-full rounded-br-none rotate-45 border-2 shadow-lg transition ${selected === c.id ? "scale-125 border-foreground" : "border-background group-hover:scale-110"}`} style={{ background: CAT_COLOR[c.category] }}>
                <Icon size={14} className="-rotate-45 text-background" /></span>
              {c.status !== "Resolved" && c.priority === "High" && <span className="absolute inset-0 rounded-full animate-ping" style={{ background: CAT_COLOR[c.category], opacity: 0.3 }} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
function MiniMap({ complaints, onPick }: { complaints: Complaint[]; onPick: (c: Complaint) => void }) {
  return <div className="h-56"><MapCanvas complaints={complaints} onPick={onPick} /></div>;
}
export function MapPage({ ctx }: { ctx: Ctx }) {
  const [zoom, setZoom] = useState(1); const [cat, setCat] = useState<string>("All"); const [q, setQ] = useState(""); const [sel, setSel] = useState<Complaint | null>(null);
  const list = ctx.complaints.filter((c) => (cat === "All" || c.category === cat) && `${c.id} ${c.title} ${c.location}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader {...header(ctx, "map")} eyebrow="CITY OVERVIEW" title="Smart City Map" subtitle="Explore reported civic issues across the city." actions={<DemoBadge>Demo map — not a real street map</DemoBadge>} />
      <div className="flex flex-wrap gap-2 mb-4">
        {["All", ...CATEGORIES].map((c) => <button key={c} onClick={() => setCat(c)} className={`rounded-full px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 ${cat === c ? "bg-gradient-brand text-primary-foreground" : "glass hover:text-primary"}`}>
          {c !== "All" && <span className="w-2 h-2 rounded-full" style={{ background: CAT_COLOR[c as Category] }} />}{c}</button>)}
      </div>
      <div className="grid lg:grid-cols-3 gap-5">
        <div className={`${card} p-3 lg:col-span-2 relative h-[460px] md:h-[560px]`}>
          <MapCanvas complaints={list} zoom={zoom} selected={sel?.id} onPick={setSel} />
          <div className="absolute top-6 left-6 right-6 sm:right-auto sm:w-72"><div className="relative"><Search className="absolute left-3 top-3 text-muted-foreground" size={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search location or ID" className={`${inputCls} pl-9 py-2.5 bg-popover/90`} /></div></div>
          <div className="absolute bottom-6 right-6 flex flex-col gap-2">
            {[{ i: ZoomIn, f: () => setZoom((z) => Math.min(2.5, z + 0.25)), l: "Zoom in" }, { i: ZoomOut, f: () => setZoom((z) => Math.max(1, z - 0.25)), l: "Zoom out" }, { i: LocateFixed, f: () => setZoom(1), l: "Reset view" }].map(({ i: I, f, l }) =>
              <button key={l} aria-label={l} onClick={f} className="w-10 h-10 rounded-xl bg-popover/90 border border-border flex items-center justify-center hover:text-primary"><I size={18} /></button>)}
          </div>
        </div>
        <aside className={`${card} p-5 h-fit`}>
          {sel ? (<>
            <div className="flex justify-between items-start gap-2"><p className="font-display text-xl font-bold text-gradient">{sel.id}</p><StatusPill status={sel.status} /></div>
            <h3 className="font-semibold mt-1">{sel.title}</h3><p className="text-sm text-muted-foreground mt-2">{sel.description}</p>
            <div className="mt-3 space-y-1.5 text-sm"><p className="flex gap-2"><MapPin size={15} className="text-primary mt-0.5 shrink-0" />{sel.location}</p><p className="flex gap-2"><Building2 size={15} className="text-primary mt-0.5 shrink-0" />{sel.department}</p></div>
            <button onClick={() => { ctx.setTrackId(sel.id); ctx.go("track"); }} className={`${btnPrimary} w-full mt-5`}>View timeline</button>
          </>) : (<>
            <h3 className="font-display font-bold mb-2">{list.length} complaint locations</h3>
            <div className="divide-y divide-border max-h-96 overflow-y-auto">{list.map((c) => <ComplaintRow key={c.id} c={c} onOpen={() => setSel(c)} />)}</div>
          </>)}
        </aside>
      </div>
    </>
  );
}

// ---------------- Analytics ----------------
export function AnalyticsPage({ ctx }: { ctx: Ctx }) {
  const [area, setArea] = useState("All");
  const data = ctx.complaints.filter((c) => area === "All" || c.area === area);
  const byCat = CATEGORIES.map((c) => ({ name: c.split(" ")[0], full: c, value: data.filter((x) => x.category === c).length })).filter((x) => x.value);
  const months = useMemo(() => {
    const base = [14, 18, 22, 19, 27, 31]; const now = new Date();
    return base.map((b, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1); const isNow = i === 5;
      return { month: d.toLocaleString("en", { month: "short" }), reported: b + (isNow ? data.length : 0), resolved: Math.round(b * 0.7) + (isNow ? data.filter((c) => c.status === "Resolved").length : 0) }; });
  }, [data]);
  const s = computeStats(data);
  const pvr = [{ name: "Pending", value: s.pending }, { name: "In progress", value: s.inProgress }, { name: "Resolved", value: s.resolved }];
  const depts = Object.values(DEPARTMENTS).slice(0, 7).map((d) => { const rows = data.filter((c) => c.department === d); return { name: d.split(" ")[0], resolved: rows.filter((c) => c.status === "Resolved").length, open: rows.filter((c) => c.status !== "Resolved").length }; }).filter((d) => d.resolved + d.open);
  const areas = AREAS.filter((a) => a !== "Other").map((a) => ({ name: a, value: ctx.complaints.filter((c) => c.area === a).length }));
  const ChartCard = ({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) => <section className={`${card} p-5 ${className}`}><h3 className="font-display font-bold mb-3">{title}</h3><div className="h-64">{children}</div></section>;
  const axis = { stroke: "var(--muted-foreground)", fontSize: 11 };
  return (
    <>
      <PageHeader {...header(ctx, "analytics")} eyebrow="SMART ANALYTICS" title="Analytics Dashboard" subtitle="Complaint trends and department performance."
        actions={<><DemoBadge>Includes sample data</DemoBadge><select value={area} onChange={(e) => setArea(e.target.value)} className="rounded-xl border border-input bg-background/60 px-3 py-2 text-sm"><option>All</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></>} />
      <StatCards complaints={data} />
      <div className="grid lg:grid-cols-2 gap-5 mt-5">
        <ChartCard title="Complaints by category"><ResponsiveContainer><BarChart data={byCat}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="name" tick={axis} /><YAxis allowDecimals={false} tick={axis} /><Tooltip contentStyle={tooltipStyle} labelFormatter={(_, p) => p?.[0]?.payload?.full ?? ""} />
          <Bar dataKey="value" name="Complaints" radius={[8, 8, 0, 0]}>{byCat.map((c) => <Cell key={c.full} fill={CAT_COLOR[c.full]} />)}</Bar></BarChart></ResponsiveContainer></ChartCard>
        <ChartCard title="Monthly complaint trends (earlier months are sample data)"><ResponsiveContainer><LineChart data={months}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="month" tick={axis} /><YAxis tick={axis} /><Tooltip contentStyle={tooltipStyle} /><Legend />
          <Line type="monotone" dataKey="reported" name="Reported" stroke="var(--chart-1)" strokeWidth={3} dot={{ r: 4 }} /><Line type="monotone" dataKey="resolved" name="Resolved" stroke="var(--chart-3)" strokeWidth={3} dot={{ r: 4 }} /></LineChart></ResponsiveContainer></ChartCard>
        <ChartCard title="Pending vs resolved"><ResponsiveContainer><PieChart><Pie data={pvr} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>{["var(--warning)", "var(--info)", "var(--success)"].map((c) => <Cell key={c} fill={c} />)}</Pie><Tooltip contentStyle={tooltipStyle} /><Legend /></PieChart></ResponsiveContainer></ChartCard>
        <ChartCard title="Department performance"><ResponsiveContainer><BarChart data={depts}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="name" tick={axis} /><YAxis allowDecimals={false} tick={axis} /><Tooltip contentStyle={tooltipStyle} /><Legend />
          <Bar dataKey="resolved" name="Resolved" stackId="a" fill="var(--chart-3)" /><Bar dataKey="open" name="Open" stackId="a" fill="var(--chart-2)" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard>
        <ChartCard title="Area-wise complaints" className="lg:col-span-2"><ResponsiveContainer><BarChart data={areas} layout="vertical" margin={{ left: 30 }}><CartesianGrid stroke="var(--border)" horizontal={false} /><XAxis type="number" allowDecimals={false} tick={axis} /><YAxis type="category" dataKey="name" tick={axis} width={110} /><Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="value" name="Complaints" fill="var(--chart-1)" radius={[0, 8, 8, 0]} /></BarChart></ResponsiveContainer></ChartCard>
      </div>
    </>
  );
}

// ---------------- Innovation ----------------
export const INNOVATIONS = [
  { icon: Brain, title: "AI Complaint Analysis", text: "Suggests category, department and priority from the complaint text.", page: "report" as Page },
  { icon: Copy, title: "Duplicate Complaint Detection", text: "Flags similar open complaints in the same area to avoid repeat work.", page: "report" as Page },
  { icon: Radar, title: "Predictive Intelligence", text: "Spots rising trends by area and category before they become crises.", page: "analytics" as Page },
  { icon: MapIcon, title: "Smart City Mapping", text: "Visualises every complaint location with category-coded markers.", page: "map" as Page },
  { icon: Mic, title: "Voice-Based Reporting", text: "Concept: report problems by speaking in your own language. Planned feature.", page: "chat" as Page },
  { icon: Activity, title: "Real-Time Complaint Tracking", text: "A five-stage timeline from submission to resolution.", page: "track" as Page },
  { icon: LineIcon, title: "Smart Analytics", text: "Charts for categories, trends, departments and areas.", page: "analytics" as Page },
];
export function InnovationPage({ ctx }: { ctx: Ctx }) {
  return (
    <>
      <PageHeader {...header(ctx, "innovation")} eyebrow="WHAT MAKES US DIFFERENT" title="Innovation Centre" subtitle="The intelligent features powering CivicPulse AI." />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {INNOVATIONS.map((f, i) => (
          <button key={f.title} onClick={() => ctx.go(f.page)} className={`${card} p-6 text-left group hover:-translate-y-1 hover:shadow-glow hover:border-primary/50 transition animate-fade-up relative overflow-hidden`} style={{ animationDelay: `${i * 60}ms` }}>
            <div className="absolute -right-10 -top-10 w-32 h-32 rounded-full bg-primary/10 blur-2xl group-hover:bg-primary/25 transition" />
            <div className="relative w-12 h-12 rounded-xl bg-gradient-brand text-primary-foreground flex items-center justify-center"><f.icon size={22} /></div>
            <h3 className="relative font-display text-lg font-bold mt-4">{f.title}</h3>
            <p className="relative text-sm text-muted-foreground mt-2">{f.text}</p>
            <p className="relative text-sm text-primary font-semibold mt-4">Explore →</p>
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground mt-6">AI features in this prototype are simulated in the browser for demonstration.</p>
    </>
  );
}

// ---------------- Profile ----------------
export function ProfilePage({ ctx }: { ctx: Ctx }) {
  const u = ctx.user;
  const mine = ctx.complaints.filter((c) => !c.sample);
  return (
    <>
      <PageHeader {...header(ctx, "profile")} eyebrow="ACCOUNT" title="Profile" />
      <div className="grid lg:grid-cols-3 gap-5">
        <section className={`${card} p-6`}>
          <div className="w-16 h-16 rounded-2xl bg-gradient-brand text-primary-foreground flex items-center justify-center"><User size={30} /></div>
          <h3 className="font-display text-xl font-bold mt-4">{u?.name}</h3>
          <p className="text-xs mt-1 inline-flex items-center gap-1 text-primary"><ShieldCheck size={13} />{u?.role === "admin" ? "Demo administrator" : "Citizen"}</p>
          <div className="mt-4 space-y-2 text-sm text-muted-foreground"><p className="flex gap-2 items-center"><Mail size={15} />{u?.email}</p>{u?.phone && <p className="flex gap-2 items-center"><Phone size={15} />{u.phone}</p>}</div>
          <button onClick={ctx.logout} className={`${btnGhost} w-full mt-6 hover:text-destructive`}><LogOut size={16} /> Logout</button>
        </section>
        <section className={`${card} p-6 lg:col-span-2`}>
          <h3 className="font-display text-lg font-bold">Complaints you submitted on this device</h3>
          {mine.length ? <div className="divide-y divide-border mt-2">{mine.map((c) => <ComplaintRow key={c.id} c={c} onOpen={() => { ctx.setTrackId(c.id); ctx.go("track"); }} />)}</div>
            : <div className="text-center py-10"><p className="text-muted-foreground">You haven't reported anything yet.</p><button onClick={() => ctx.go("report")} className={`${btnPrimary} mt-4`}><Plus size={16} /> Report an issue</button></div>}
        </section>
      </div>
    </>
  );
}
