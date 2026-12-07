// Demo data + prototype logic for CivicPulse AI. Everything here runs in the browser;
// persistence is localStorage only (same device), never a cloud database.

export const STATUSES = ["Submitted", "Under Review", "Assigned", "In Progress", "Resolved"] as const;
export type Status = (typeof STATUSES)[number];
export type Priority = "Low" | "Medium" | "High";

export const CATEGORIES = [
  "Road damage",
  "Water shortage",
  "Drainage problems",
  "Garbage collection",
  "Traffic congestion",
  "Streetlight problems",
  "Public health",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const DEPARTMENTS: Record<Category, string> = {
  "Road damage": "Roads & Buildings",
  "Water shortage": "Water Supply Board",
  "Drainage problems": "Sewerage & Drainage",
  "Garbage collection": "Sanitation Department",
  "Traffic congestion": "Traffic Police",
  "Streetlight problems": "Electrical Department",
  "Public health": "Public Health Department",
  Other: "Municipal Commissioner Office",
};

export const AREAS = ["Nawabpet", "Main Road", "Bus Stand", "Magunta Layout", "Stonehousepet", "Vedayapalem", "Other"];

export interface Complaint {
  id: string;
  title: string;
  description: string;
  category: Category;
  location: string;
  area: string;
  priority: Priority;
  status: Status;
  department: string;
  createdAt: string;
  photo?: string;
  x: number; // demo map position, percent
  y: number;
  sample: boolean;
  history: { status: Status; at: string }[];
}

const day = 86400000;
const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * day).toISOString();
const hist = (upTo: Status, daysAgo: number) =>
  STATUSES.slice(0, STATUSES.indexOf(upTo) + 1).map((s, i) => ({ status: s, at: iso(Math.max(daysAgo - i, 0)) }));

function sample(
  n: number, title: string, description: string, category: Category, location: string, area: string,
  priority: Priority, status: Status, daysAgo: number, x: number, y: number,
): Complaint {
  return {
    id: `CP-2026-${String(1000 + n)}`, title, description, category, location, area, priority, status,
    department: DEPARTMENTS[category], createdAt: iso(daysAgo), x, y, sample: true, history: hist(status, daysAgo),
  };
}

export const SAMPLE_COMPLAINTS: Complaint[] = [
  sample(1, "Large pothole on main road", "Deep pothole near the junction causing two-wheeler accidents during rain.", "Road damage", "Main Road junction", "Main Road", "High", "In Progress", 6, 42, 38),
  sample(2, "Drainage overflow near market", "Drain is blocked and dirty water is overflowing onto the street and shops.", "Drainage problems", "Nawabpet market street", "Nawabpet", "High", "Under Review", 3, 25, 60),
  sample(3, "Garbage accumulation at bus stand", "Garbage has not been collected for five days; strong smell and stray dogs.", "Garbage collection", "Near RTC Bus Stand", "Bus Stand", "Medium", "Resolved", 20, 62, 28),
  sample(4, "No water supply for three days", "Residents of the colony have not received municipal water for three days.", "Water shortage", "Magunta Layout, 4th lane", "Magunta Layout", "High", "Assigned", 4, 72, 66),
  sample(5, "Heavy traffic congestion at signal", "Signal not working at peak hours, long queues and honking every evening.", "Traffic congestion", "Stonehousepet signal", "Stonehousepet", "Medium", "Submitted", 1, 48, 75),
  sample(6, "Streetlights not working", "Entire stretch of road is dark at night, unsafe for women and children.", "Streetlight problems", "Vedayapalem main street", "Vedayapalem", "Medium", "Resolved", 35, 15, 30),
  sample(7, "Mosquito breeding in stagnant water", "Stagnant water in vacant plot, many dengue fever cases nearby.", "Public health", "Behind Nawabpet school", "Nawabpet", "High", "In Progress", 9, 32, 48),
  sample(8, "Road cracks after pipeline work", "Road dug up for pipeline was not repaired properly.", "Road damage", "Magunta Layout main road", "Magunta Layout", "Low", "Resolved", 50, 80, 45),
];

const KEY = "civicpulse.complaints.v1";

export function loadComplaints(): Complaint[] {
  if (typeof window === "undefined") return SAMPLE_COMPLAINTS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return SAMPLE_COMPLAINTS;
    const parsed = JSON.parse(raw) as Complaint[];
    return Array.isArray(parsed) ? parsed : SAMPLE_COMPLAINTS;
  } catch {
    return SAMPLE_COMPLAINTS;
  }
}

export function saveComplaints(list: Complaint[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage full (large photos): retry without photos.
    try { window.localStorage.setItem(KEY, JSON.stringify(list.map(({ photo: _p, ...c }) => c))); } catch { /* ignore */ }
  }
}

export function nextComplaintId(list: Complaint[]): string {
  const year = new Date().getFullYear();
  const max = list.reduce((m, c) => Math.max(m, Number(c.id.split("-").pop()) || 0), 1000);
  return `CP-${year}-${max + 1}`;
}

export function computeStats(list: Complaint[]) {
  const resolved = list.filter((c) => c.status === "Resolved").length;
  const inProgress = list.filter((c) => c.status === "In Progress").length;
  return { total: list.length, resolved, inProgress, pending: list.length - resolved - inProgress };
}

export function setStatus(c: Complaint, status: Status): Complaint {
  return { ...c, status, history: [...c.history.filter((h) => STATUSES.indexOf(h.status) < STATUSES.indexOf(status)), { status, at: new Date().toISOString() }] };
}

// ---------- Simulated AI analysis (keyword rules, not a real model) ----------
const KEYWORDS: [Category, string[]][] = [
  ["Road damage", ["pothole", "road", "crack", "pit", "asphalt", "footpath"]],
  ["Water shortage", ["water supply", "no water", "tap", "water shortage", "drinking water", "pipeline leak"]],
  ["Drainage problems", ["drain", "sewage", "overflow", "flood", "gutter", "manhole"]],
  ["Garbage collection", ["garbage", "trash", "waste", "dump", "litter", "smell"]],
  ["Traffic congestion", ["traffic", "signal", "jam", "congestion", "parking"]],
  ["Streetlight problems", ["streetlight", "street light", "dark", "lamp", "light not"]],
  ["Public health", ["mosquito", "dengue", "fever", "health", "stagnant", "disease", "hospital"]],
];

export interface Analysis {
  category: Category;
  department: string;
  priority: Priority;
  confidence: number;
  summary: string;
  duplicates: Complaint[];
  steps: string[];
}

export function analyzeComplaint(input: { title: string; description: string; location: string; category?: string }, existing: Complaint[]): Analysis {
  const text = `${input.title} ${input.description}`.toLowerCase();
  let best: Category = (CATEGORIES as readonly string[]).includes(input.category ?? "") ? (input.category as Category) : "Other";
  let bestScore = 0;
  for (const [cat, words] of KEYWORDS) {
    const score = words.filter((w) => text.includes(w)).length;
    if (score > bestScore) { best = cat; bestScore = score; }
  }
  const urgent = ["accident", "danger", "urgent", "children", "dengue", "overflow", "days", "unsafe", "injur"].filter((w) => text.includes(w)).length;
  const priority: Priority = urgent >= 2 ? "High" : urgent === 1 || best === "Public health" ? "Medium" : "Low";
  const firstSentence = (input.description.split(/[.!?]/)[0] || input.title).trim();
  const summary = `${best} reported at ${input.location || "an unspecified location"}: ${firstSentence.slice(0, 120)}${firstSentence.length > 120 ? "…" : ""}.`;
  const locWords = input.location.toLowerCase().split(/[\s,]+/).filter((w) => w.length > 3);
  const duplicates = existing.filter((c) => c.category === best && c.status !== "Resolved" && locWords.some((w) => c.location.toLowerCase().includes(w))).slice(0, 3);
  const steps = [
    `Route to ${DEPARTMENTS[best]} for inspection`,
    priority === "High" ? "Schedule a site visit within 24 hours" : "Schedule a site visit within 3 working days",
    duplicates.length ? `Link with ${duplicates.length} similar open complaint(s) to avoid duplicate work` : "No similar open complaints — create a new work order",
    "Notify the citizen when status changes",
  ];
  return { category: best, department: DEPARTMENTS[best], priority, confidence: Math.min(95, 60 + bestScore * 12), summary, duplicates, steps };
}

// ---------- Simulated chatbot ----------
export type Lang = "en" | "te" | "hi";
const REPLIES: Record<Lang, { keys: string[]; reply: string }[]> = {
  en: [
    { keys: ["report", "complain", "submit"], reply: "To report an issue, open “Report an Issue”, choose a category, add a title, location, description and an optional photo, then press Submit. You'll get a complaint ID like CP-2026-1009." },
    { keys: ["track", "status", "id"], reply: "Open “Track Complaint” and enter your complaint ID. You'll see a timeline: Submitted → Under Review → Assigned → In Progress → Resolved." },
    { keys: ["pothole", "road"], reply: "Road damage goes to the Roads & Buildings department. Add a clear photo and a nearby landmark — high-priority potholes are usually inspected within 24 hours." },
    { keys: ["water"], reply: "Water shortage complaints go to the Water Supply Board. Mention how many days supply has been missing and how many households are affected." },
    { keys: ["garbage", "waste"], reply: "Garbage issues are handled by the Sanitation Department. Tip: separate wet and dry waste, and report missed pickups with the street name." },
    { keys: ["mosquito", "dengue", "health"], reply: "For mosquito breeding, report the stagnant water location under Public Health. Meanwhile, empty containers around your home and use nets." },
    { keys: ["drain", "sewage"], reply: "Blocked drains go to Sewerage & Drainage. Overflowing drains are treated as high priority because of health risks." },
  ],
  te: [
    { keys: ["ఫిర్యాదు", "report", "నివేదించ"], reply: "సమస్యను నివేదించడానికి “Report an Issue” తెరిచి, వర్గం, శీర్షిక, ప్రదేశం మరియు వివరణ ఇచ్చి Submit నొక్కండి. మీకు ఫిర్యాదు ID వస్తుంది." },
    { keys: ["స్థితి", "track", "ట్రాక్"], reply: "“Track Complaint” లో మీ ఫిర్యాదు ID నమోదు చేయండి. Submitted నుండి Resolved వరకు టైమ్‌లైన్ కనిపిస్తుంది." },
    { keys: ["నీరు", "water"], reply: "నీటి కొరత ఫిర్యాదులు Water Supply Board కు వెళ్తాయి. ఎన్ని రోజులుగా నీరు రాలేదో తెలియజేయండి." },
  ],
  hi: [
    { keys: ["शिकायत", "report", "दर्ज"], reply: "समस्या दर्ज करने के लिए “Report an Issue” खोलें, श्रेणी, शीर्षक, स्थान और विवरण भरें और Submit दबाएँ। आपको एक शिकायत ID मिलेगी।" },
    { keys: ["स्थिति", "track", "ट्रैक"], reply: "“Track Complaint” में अपनी शिकायत ID डालें। Submitted से Resolved तक की टाइमलाइन दिखेगी।" },
    { keys: ["पानी", "water"], reply: "पानी की कमी की शिकायतें Water Supply Board को जाती हैं। बताइए कितने दिनों से पानी नहीं आया।" },
  ],
};
const FALLBACK: Record<Lang, string> = {
  en: "I can help with reporting issues, tracking complaints, and tips on roads, water, drainage, garbage and public health. Try asking “How do I report a pothole?”",
  te: "నేను ఫిర్యాదులు నివేదించడం, ట్రాక్ చేయడం గురించి సహాయం చేయగలను. “ఫిర్యాదు ఎలా చేయాలి?” అని అడగండి.",
  hi: "मैं शिकायत दर्ज करने और ट्रैक करने में मदद कर सकता हूँ। पूछिए “शिकायत कैसे दर्ज करें?”",
};
export const SUGGESTIONS: Record<Lang, string[]> = {
  en: ["How do I report a pothole?", "How can I track my complaint?", "Who handles water shortage?", "How to stop mosquito breeding?"],
  te: ["ఫిర్యాదు ఎలా చేయాలి?", "నా ఫిర్యాదు స్థితి ట్రాక్ ఎలా?", "నీరు రావడం లేదు"],
  hi: ["शिकायत कैसे दर्ज करें?", "शिकायत की स्थिति ट्रैक कैसे करें?", "पानी नहीं आ रहा"],
};
export function chatReply(message: string, lang: Lang): string {
  const m = message.toLowerCase();
  const hit = REPLIES[lang].find((r) => r.keys.some((k) => m.includes(k.toLowerCase())));
  return hit ? hit.reply : FALLBACK[lang];
}
