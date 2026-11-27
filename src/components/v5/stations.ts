import { projects } from "@/lib/data";
import { featured, shots } from "@/lib/featured";

export type Card = { id: string; title: string; kicker: string; url: string; host: string; shot?: string; lines?: string[] };

const shotFor = (repo: string) => (repo.startsWith("MotionSense") ? "/shots/motionsense.png" : shots[repo]);

// Drawn onto the screen when a project has no website screenshot.
const textFor: Record<string, string[]> = {
  Unimonitor: ["$ ./main.sh --report", "SYSTEM HEALTH ANALYSIS", " CPU status     : HEALTHY", " Memory status  : HEALTHY", " Disk status    : HEALTHY", " Load status    : HEALTHY", " Overall status : HEALTHY", "$ _"],
};

export const cards: Card[] = projects.map((p) => {
  const github = `https://github.com/godnix7/${p.repo}`;
  const url = p.live ?? github;
  return {
    id: p.repo,
    title: p.title,
    kicker: p.kicker,
    url,
    host: url.replace(/^https?:\/\//, "").replace(/\/$/, ""),
    shot: shotFor(p.repo),
    lines: textFor[p.repo],
  };
});

export const byId = (id: string) => cards.find((c) => c.id === id)!;

/** Projects that get their own stop on the journey, in order. */
export const STOPS = ["MediLocker", "Lynxis", "EventByte", "MotionSense---Deep-Learning-Project", "Unimonitor"];
export const others = cards.filter((c) => !STOPS.includes(c.id));
export const highlights = (id: string) => featured[id]?.highlights;
export const roleOf = (id: string) => featured[id]?.role;

export const SECTIONS = [
  { id: "top", label: "Start" },
  ...STOPS.map((s) => ({ id: s.startsWith("MotionSense") ? "motionsense" : s.toLowerCase(), label: byId(s).title })),
  { id: "more", label: "More work" },
  { id: "toolbox", label: "Toolbox" },
  { id: "contact", label: "Contact" },
];

export const GAP = 12; // distance between stations along -z
export const sideOf = (stop: number) => (stop % 2 === 0 ? 1 : -1); // screen on the right, then left, ...
