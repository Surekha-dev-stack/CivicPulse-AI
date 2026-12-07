import { useCallback, useEffect, useState } from "react";
import {
  Activity, Home, LayoutDashboard, Plus, Search, Bot, LineChart, Map as MapIcon, ShieldCheck, User, LogOut, Menu, X, Lightbulb,
  Eye, EyeOff, ArrowRight, Sparkles, Zap, Users, Clock3, Leaf, Mail, Phone, MapPin, Brain, FileText, CheckCircle2,
} from "lucide-react";
import heroAsset from "@/assets/hero-city.jpg.asset.json";
import { loadComplaints, saveComplaints, computeStats, type Complaint } from "@/lib/civic-data";
import { BackButton, DemoBadge, btnPrimary, btnGhost, inputCls, card, type Page } from "./civic-ui";
import {
  DashboardPage, ReportPage, TrackPage, ChatPage, AdminPage, MapPage, AnalyticsPage, InnovationPage, ProfilePage, INNOVATIONS, type Ctx,
} from "./CivicPages";

type User = NonNullable<Ctx["user"]>;
interface StoredUser extends User { password: string }
const USERS_KEY = "civicpulse.users.v1";
const SESSION_KEY = "civicpulse.session.v1";
const DEMO_ADMIN = { email: "admin@civicpulse.demo", password: "Admin@123" };
const NEEDS_LOGIN: Page[] = ["dashboard", "profile", "admin"];

const readUsers = (): StoredUser[] => { try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); } catch { return []; } };

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [trackId, setTrackId] = useState("");
  const [menu, setMenu] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setComplaints(loadComplaints());
    try { const s = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY); if (s) setUser(JSON.parse(s)); } catch { /* ignore */ }
    const initial = (window.history.state?.cpPage as Page) || "home";
    window.history.replaceState({ ...window.history.state, cpPage: initial, cpDepth: 0 }, "");
    setPage(initial);
    const onPop = (e: PopStateEvent) => { setPage((e.state?.cpPage as Page) || "home"); window.scrollTo({ top: 0 }); };
    window.addEventListener("popstate", onPop);
    setReady(true);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const update = useCallback((fn: (l: Complaint[]) => Complaint[]) => setComplaints((prev) => { const next = fn(prev); saveComplaints(next); return next; }), []);

  const go = useCallback((p: Page) => {
    setMenu(false);
    const depth = (window.history.state?.cpDepth ?? 0) + 1;
    window.history.pushState({ cpPage: p, cpDepth: depth }, "");
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  const back = useCallback(() => {
    if ((window.history.state?.cpDepth ?? 0) > 0) window.history.back();
    else { window.history.replaceState({ cpPage: user ? "dashboard" : "home", cpDepth: 0 }, ""); setPage(page === "dashboard" || !user ? "home" : "dashboard"); }
  }, [user, page]);

  const login = (u: User, remember: boolean) => {
    setUser(u);
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(u));
    go(u.role === "admin" ? "admin" : "dashboard");
  };
  const logout = () => { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); setUser(null); go("home"); };

  const ctx: Ctx = { complaints, update, go, back, user, logout, trackId, setTrackId };
  const gated = NEEDS_LOGIN.includes(page) && !user;
  const adminBlocked = page === "admin" && user && user.role !== "admin";

  if (!ready) return <div className="min-h-screen" />;
  if (page === "login" || page === "register" || gated) return <AuthPage mode={page === "register" ? "register" : "login"} go={go} back={back} onLogin={login} notice={gated ? "Please sign in to continue." : ""} />;
  if (page === "home") return <Landing go={go} user={user} complaints={complaints} />;

  const side: { p: Page; label: string; icon: typeof Home }[] = [
    { p: "home", label: "Home", icon: Home }, { p: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { p: "report", label: "Report an Issue", icon: Plus }, { p: "track", label: "Track Complaint", icon: Search },
    { p: "chat", label: "AI Assistant", icon: Bot }, { p: "map", label: "Smart City Map", icon: MapIcon },
    { p: "analytics", label: "Analytics", icon: LineChart }, { p: "innovation", label: "Innovation Centre", icon: Lightbulb },
    { p: "admin", label: "Admin Centre", icon: ShieldCheck }, { p: "profile", label: "Profile", icon: User },
  ];
  const Side = () => (
    <nav className="space-y-1">
      {side.map((s) => <button key={s.p} onClick={() => go(s.p)} className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${page === s.p ? "bg-gradient-brand text-primary-foreground shadow-glow" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"}`}><s.icon size={18} />{s.label}</button>)}
      {user ? <button onClick={logout} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground hover:text-destructive"><LogOut size={18} />Logout</button>
        : <button onClick={() => go("login")} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-primary"><User size={18} />Login</button>}
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="hidden lg:block sticky top-0 h-screen border-r border-border bg-sidebar/70 backdrop-blur-xl p-5 overflow-y-auto">
        <Logo onClick={() => go("home")} />
        <div className="mt-8"><Side /></div>
      </aside>
      <div className="min-w-0">
        <header className="lg:hidden sticky top-0 z-40 glass border-x-0 border-t-0 px-5 py-3 flex items-center justify-between">
          <Logo onClick={() => go("home")} />
          <button aria-label="Menu" onClick={() => setMenu(!menu)} className="p-2">{menu ? <X /> : <Menu />}</button>
        </header>
        {menu && <div className="lg:hidden fixed inset-x-0 top-[65px] z-40 bg-popover border-b border-border p-4 max-h-[80vh] overflow-y-auto"><Side /></div>}
        <main className="max-w-7xl mx-auto px-5 py-8">
          {adminBlocked ? (
            <div className="max-w-lg"><BackButton onBack={back} />
              <div className={`${card} p-8 mt-6 text-center`}><ShieldCheck size={40} className="mx-auto text-warning" /><h2 className="font-display text-2xl font-bold mt-3">Admin access only</h2>
                <p className="text-muted-foreground mt-2 text-sm">Citizen accounts can't open the Admin Command Centre. Sign out and use the demo admin login shown on the login page.</p>
                <button onClick={() => { logout(); }} className={`${btnPrimary} mt-5`}>Sign out</button></div></div>
          ) : (
            <div key={page}>
              {page === "dashboard" && <DashboardPage ctx={ctx} />}
              {page === "report" && <ReportPage ctx={ctx} />}
              {page === "track" && <TrackPage ctx={ctx} />}
              {page === "chat" && <ChatPage ctx={ctx} />}
              {page === "admin" && <AdminPage ctx={ctx} />}
              {page === "map" && <MapPage ctx={ctx} />}
              {page === "analytics" && <AnalyticsPage ctx={ctx} />}
              {page === "innovation" && <InnovationPage ctx={ctx} />}
              {page === "profile" && <ProfilePage ctx={ctx} />}
            </div>
          )}
          <p className="mt-14 pt-6 border-t border-border text-xs text-muted-foreground">CivicPulse AI prototype • Complaints are saved in this browser only (local storage), not in a cloud database.</p>
        </main>
      </div>
    </div>
  );
}

function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-3 text-left">
      <div className="w-10 h-10 rounded-xl bg-gradient-brand flex items-center justify-center text-primary-foreground shadow-glow"><Activity size={22} /></div>
      <div><p className="font-display text-lg font-bold leading-none">CivicPulse <span className="text-primary">AI</span></p><p className="text-[9px] tracking-[0.25em] text-muted-foreground mt-1">SMART CITY PLATFORM</p></div>
    </button>
  );
}

// ---------------- Landing ----------------
function Landing({ go, user, complaints }: { go: (p: Page) => void; user: User | null; complaints: Complaint[] }) {
  const [menu, setMenu] = useState(false);
  const scrollTo = (id: string) => { setMenu(false); document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); };
  const s = computeStats(complaints);
  const links = [{ l: "Home", f: () => window.scrollTo({ top: 0, behavior: "smooth" }) }, { l: "Features", f: () => scrollTo("features") }, { l: "How It Works", f: () => scrollTo("how") }, { l: "Innovation Centre", f: () => go("innovation") }];
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 glass border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-5 py-3.5 flex items-center justify-between">
          <Logo onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} />
          <nav className="hidden lg:flex items-center gap-7">{links.map((x) => <button key={x.l} onClick={x.f} className="text-sm font-semibold text-muted-foreground hover:text-primary transition">{x.l}</button>)}</nav>
          <div className="hidden lg:flex gap-3">
            {user ? <button onClick={() => go("dashboard")} className={btnPrimary}>My Dashboard</button> : <>
              <button onClick={() => go("login")} className={`${btnGhost} py-2.5`}>Login</button>
              <button onClick={() => go("register")} className={`${btnPrimary} py-2.5`}>Get Started</button></>}
          </div>
          <button className="lg:hidden p-2" aria-label="Menu" onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
        </div>
        {menu && <div className="lg:hidden px-5 pb-4 space-y-1">{links.map((x) => <button key={x.l} onClick={x.f} className="block w-full text-left py-2 font-semibold">{x.l}</button>)}
          <button onClick={() => go(user ? "dashboard" : "login")} className="block w-full text-left py-2 font-semibold text-primary">{user ? "My Dashboard" : "Login"}</button></div>}
      </header>

      <section className="relative overflow-hidden">
        <img src={heroAsset.url} alt="Futuristic smart city skyline at night with glowing data networks" className="absolute inset-0 w-full h-full object-cover opacity-50" />
        <div className="absolute inset-0 bg-linear-to-r from-background via-background/80 to-background/20" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-background to-transparent" />
        <div className="relative max-w-7xl mx-auto px-5 py-20 md:py-32">
          <div className="max-w-2xl animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full glass px-4 py-2 text-xs font-bold text-primary"><Sparkles size={14} /> AI-POWERED SMART CITY MANAGEMENT</div>
            <h1 className="font-display text-4xl md:text-6xl font-bold leading-[1.05] mt-6">Building Smarter Cities with <span className="text-gradient">Artificial Intelligence</span></h1>
            <p className="mt-5 text-lg md:text-xl text-muted-foreground">Report Problems. Track Progress. Build a Better City.</p>
            <div className="flex flex-wrap gap-3 mt-8">
              <button onClick={() => go(user ? "dashboard" : "register")} className={`${btnPrimary} px-6 py-3.5`}>Get Started <ArrowRight size={18} /></button>
              <button onClick={() => go("report")} className={`${btnGhost} px-6 py-3.5`}><Plus size={18} /> Report a Problem</button>
            </div>
            <div className="grid grid-cols-3 gap-4 mt-12 max-w-lg">
              {[[s.total, "Complaints logged"], [s.resolved, "Resolved"], ["8", "Departments"]].map(([v, l]) => <div key={l as string}><p className="font-display text-3xl font-bold text-gradient">{v}</p><p className="text-xs text-muted-foreground mt-1">{l}</p></div>)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-3">Figures include sample demo complaints.</p>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-5">
        <section id="features" className="py-16 scroll-mt-20">
          <p className="text-xs font-bold tracking-[0.2em] text-primary">FEATURES</p>
          <h2 className="font-display text-3xl md:text-4xl font-bold mt-2">Everything a smart city needs</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
            {[
              { i: FileText, t: "Instant Reporting", d: "Submit issues with photo, location and priority in seconds.", p: "report" as Page },
              { i: Brain, t: "AI Analysis", d: "Smart suggestions for category, department and duplicates.", p: "report" as Page },
              { i: MapIcon, t: "Smart City Map", d: "See every reported issue plotted across the city.", p: "map" as Page },
              { i: Bot, t: "Multilingual Assistant", d: "Ask questions in English, Telugu or Hindi.", p: "chat" as Page },
              { i: Search, t: "Live Tracking", d: "Follow each complaint through a five-stage timeline.", p: "track" as Page },
              { i: LineChart, t: "Analytics", d: "Trends, departments and area-wise insights.", p: "analytics" as Page },
              { i: ShieldCheck, t: "Admin Command Centre", d: "Authorities assign, prioritise and resolve.", p: "admin" as Page },
              { i: Lightbulb, t: "Innovation Centre", d: "Predictive intelligence and future-ready ideas.", p: "innovation" as Page },
            ].map((f) => (
              <button key={f.t} onClick={() => go(f.p)} className={`${card} p-6 text-left hover:-translate-y-1 hover:shadow-glow hover:border-primary/50 transition`}>
                <div className="w-12 h-12 rounded-xl bg-primary/15 text-primary flex items-center justify-center"><f.i size={22} /></div>
                <h3 className="font-display font-bold mt-4">{f.t}</h3><p className="text-sm text-muted-foreground mt-1.5">{f.d}</p>
              </button>
            ))}
          </div>
        </section>

        <section id="how" className="py-16 scroll-mt-20">
          <p className="text-xs font-bold tracking-[0.2em] text-primary">HOW IT WORKS</p>
          <h2 className="font-display text-3xl md:text-4xl font-bold mt-2">From problem to solution in four steps</h2>
          <div className="grid md:grid-cols-4 gap-5 mt-8">
            {[["01", "Report", "Describe the issue, add a photo and location."], ["02", "AI Analyses", "Category, department and priority are suggested."], ["03", "Authorities Act", "Complaint is assigned to the right department."], ["04", "Track & Resolve", "Follow progress until it's resolved."]].map(([n, t, d]) => (
              <div key={n} className={`${card} p-6 relative overflow-hidden`}><p className="font-display text-5xl font-bold text-gradient opacity-80">{n}</p><h3 className="font-display text-xl font-bold mt-3">{t}</h3><p className="text-sm text-muted-foreground mt-2">{d}</p></div>
            ))}
          </div>
        </section>

        <section className="py-16">
          <div className={`${card} p-8 md:p-12 grid lg:grid-cols-2 gap-10 items-center relative overflow-hidden`}>
            <div className="absolute -left-20 -bottom-20 w-72 h-72 rounded-full bg-primary/15 blur-3xl" />
            <div className="relative"><p className="text-xs font-bold tracking-[0.2em] text-primary">BENEFITS</p>
              <h2 className="font-display text-3xl md:text-4xl font-bold mt-2">Why CivicPulse AI?</h2>
              <p className="text-muted-foreground mt-4">A single transparent channel between citizens and city authorities — faster responses, better decisions, cleaner neighbourhoods.</p>
              <button onClick={() => go("innovation")} className={`${btnPrimary} mt-6`}>Visit Innovation Centre <ArrowRight size={17} /></button></div>
            <div className="relative grid sm:grid-cols-2 gap-4">
              {[{ i: Zap, t: "Faster resolution", d: "Right department, first time." }, { i: Users, t: "Citizen voice", d: "Every complaint is visible and tracked." }, { i: Clock3, t: "Transparency", d: "Clear timelines for every stage." }, { i: Leaf, t: "Cleaner city", d: "Data-driven sanitation and health." }].map((b) => (
                <div key={b.t} className="rounded-2xl bg-background/40 p-5"><b.i className="text-primary" size={22} /><h3 className="font-semibold mt-3">{b.t}</h3><p className="text-sm text-muted-foreground mt-1">{b.d}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section className="pb-16">
          <h2 className="font-display text-2xl font-bold mb-5">Innovation highlights</h2>
          <div className="flex gap-3 flex-wrap">{INNOVATIONS.map((f) => <button key={f.title} onClick={() => go("innovation")} className="rounded-full glass px-4 py-2 text-sm flex items-center gap-2 hover:text-primary"><f.icon size={15} className="text-primary" />{f.title}</button>)}</div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="max-w-7xl mx-auto px-5 py-12 grid md:grid-cols-4 gap-8 text-sm">
          <div className="md:col-span-2"><Logo onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} /><p className="text-muted-foreground mt-4 max-w-sm">AI-powered civic issue reporting and smart city management platform. Building smarter communities together.</p></div>
          <div><p className="font-semibold mb-3">Navigate</p><ul className="space-y-2 text-muted-foreground">
            {([["Report a Problem", "report"], ["Track Complaint", "track"], ["Smart City Map", "map"], ["Analytics", "analytics"], ["Ask CivicPulse AI", "chat"]] as [string, Page][]).map(([l, p]) => <li key={p}><button onClick={() => go(p)} className="hover:text-primary">{l}</button></li>)}</ul></div>
          <div><p className="font-semibold mb-3">Contact</p><ul className="space-y-2 text-muted-foreground">
            <li className="flex gap-2 items-center"><Mail size={15} /> support@civicpulse.demo</li><li className="flex gap-2 items-center"><Phone size={15} /> 1800-000-0000 (demo)</li><li className="flex gap-2 items-center"><MapPin size={15} /> Nellore, Andhra Pradesh</li></ul></div>
        </div>
        <p className="text-center text-xs text-muted-foreground pb-8">© {new Date().getFullYear()} CivicPulse AI • Prototype for demonstration</p>
      </footer>
    </div>
  );
}

// ---------------- Auth ----------------
function AuthPage({ mode, go, back, onLogin, notice }: { mode: "login" | "register"; go: (p: Page) => void; back: () => void; onLogin: (u: User, remember: boolean) => void; notice: string }) {
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [info, setInfo] = useState(notice);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim());

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!emailOk) er["email"] = "Enter a valid email address.";
    if (f.password.length < 6) er["password"] = "Password must be at least 6 characters.";
    if (mode === "register") {
      if (f.name.trim().length < 2) er["name"] = "Enter your full name.";
      if (!/^[6-9]\d{9}$/.test(f.phone.trim())) er["phone"] = "Enter a valid 10-digit mobile number.";
      if (f.password !== f.confirm) er["confirm"] = "Passwords do not match.";
    }
    setErrors(er);
    if (Object.keys(er).length) return;
    const email = f.email.trim().toLowerCase();
    if (mode === "login") {
      if (email === DEMO_ADMIN.email && f.password === DEMO_ADMIN.password) return onLogin({ name: "Demo Administrator", email, role: "admin" }, remember);
      const u = readUsers().find((x) => x.email === email && x.password === f.password);
      if (!u) return setErrors({ password: "Email or password is incorrect." });
      const { password: _p, ...pub } = u; onLogin(pub, remember);
    } else {
      const users = readUsers();
      if (users.some((x) => x.email === email) || email === DEMO_ADMIN.email) return setErrors({ email: "An account with this email already exists." });
      const nu: StoredUser = { name: f.name.trim().slice(0, 80), email, phone: f.phone.trim(), role: "citizen", password: f.password };
      localStorage.setItem(USERS_KEY, JSON.stringify([...users, nu]));
      setInfo("Account created. Please sign in.");
      setF((p) => ({ ...p, password: "", confirm: "" }));
      go("login");
    }
  };
  const err = (k: string) => errors[k] && <p className="text-destructive text-xs mt-1.5">{errors[k]}</p>;
  const pw = (k: "password" | "confirm", label: string) => (
    <div><label className="block text-sm font-semibold mb-2">{label}</label>
      <div className="relative"><input type={show ? "text" : "password"} value={f[k]} onChange={(e) => set(k, e.target.value)} className={`${inputCls} pr-11`} placeholder="••••••••" />
        <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute right-3 top-3 text-muted-foreground hover:text-primary">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>{err(k)}</div>
  );

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <img src={heroAsset.url} alt="Smart city at night" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/40 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12">
          <h2 className="font-display text-4xl font-bold">Your Smart City.<br /><span className="text-gradient">Your Voice. Your Future.</span></h2>
          <div className="mt-6 space-y-2 text-sm text-muted-foreground">{["Report civic issues in seconds", "Track progress in real time", "Get help from the AI assistant"].map((t) => <p key={t} className="flex gap-2 items-center"><CheckCircle2 size={16} className="text-primary" />{t}</p>)}</div>
        </div>
      </div>
      <div className="flex flex-col p-6 md:p-10">
        <div className="flex items-center justify-between gap-3">
          <BackButton onBack={back} />
          <button onClick={() => go("home")} className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1.5"><Home size={15} /> Back to Home</button>
        </div>
        <div className="flex-1 flex items-center justify-center py-10">
          <form onSubmit={submit} noValidate className={`${card} w-full max-w-md p-7 md:p-8 space-y-4 animate-fade-up`}>
            <div className="text-center mb-2">
              <div className="w-12 h-12 mx-auto rounded-xl bg-gradient-brand flex items-center justify-center text-primary-foreground shadow-glow"><Activity size={24} /></div>
              {mode === "login" ? <><h1 className="font-display text-2xl font-bold mt-4 tracking-wide">WELCOME TO CIVICPULSE AI</h1><p className="text-sm text-muted-foreground mt-1">Your Smart City. Your Voice. Your Future.</p></>
                : <><h1 className="font-display text-2xl font-bold mt-4">Create your account</h1><p className="text-sm text-muted-foreground mt-1">Join CivicPulse AI as a citizen.</p></>}
            </div>
            {info && <p className="rounded-xl bg-primary/10 text-primary text-sm p-3">{info}</p>}
            {mode === "register" && <div><label className="block text-sm font-semibold mb-2">Full name</label><input value={f.name} maxLength={80} onChange={(e) => set("name", e.target.value)} className={inputCls} placeholder="Your full name" />{err("name")}</div>}
            <div><label className="block text-sm font-semibold mb-2">Email</label><input type="email" value={f.email} maxLength={255} onChange={(e) => set("email", e.target.value)} className={inputCls} placeholder="you@example.com" />{err("email")}</div>
            {mode === "register" && <div><label className="block text-sm font-semibold mb-2">Mobile number</label><input inputMode="numeric" value={f.phone} maxLength={10} onChange={(e) => set("phone", e.target.value.replace(/\D/g, ""))} className={inputCls} placeholder="10-digit mobile number" />{err("phone")}</div>}
            {pw("password", "Password")}
            {mode === "register" && pw("confirm", "Confirm password")}
            {mode === "login" && (
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-primary w-4 h-4" /> Remember me</label>
                <button type="button" onClick={() => setInfo(emailOk ? `Demo: a password reset link would be sent to ${f.email.trim()}. Email sending isn't connected in this prototype.` : "Enter your email above, then press Forgot password.")} className="text-primary font-semibold">Forgot password?</button>
              </div>
            )}
            <button type="submit" className={`${btnPrimary} w-full py-3.5`}>{mode === "login" ? "Sign In" : "Register"}</button>
            {mode === "login" ? <p className="text-center text-sm text-muted-foreground">New here? <button type="button" onClick={() => go("register")} className="text-primary font-semibold">Create Account</button></p>
              : <p className="text-center text-sm text-muted-foreground"><button type="button" onClick={() => go("login")} className="text-primary font-semibold">← Back to Login</button></p>}
            {mode === "login" && (
              <div className="rounded-xl border border-warning/30 bg-warning/5 p-3 text-xs space-y-1.5">
                <DemoBadge>Demo admin access</DemoBadge>
                <p className="text-muted-foreground">Email: <span className="text-foreground font-mono">{DEMO_ADMIN.email}</span> • Password: <span className="text-foreground font-mono">{DEMO_ADMIN.password}</span></p>
                <button type="button" onClick={() => setF((p) => ({ ...p, email: DEMO_ADMIN.email, password: DEMO_ADMIN.password }))} className="text-primary font-semibold">Fill demo admin login</button>
              </div>
            )}
            <p className="text-[11px] text-center text-muted-foreground">Prototype: accounts are stored in this browser only.</p>
          </form>
        </div>
      </div>
    </div>
  );
}
