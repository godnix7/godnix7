"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { ArrowDown, ArrowUpRight, Mail } from "lucide-react";
import { profile, projects, stack } from "@/lib/data";
import type { GitHubSnapshot } from "@/lib/github";
import ContactForm from "../ContactForm";
import { SECTIONS, STOPS, byId, highlights, others, roleOf, sideOf } from "./stations";

const World = dynamic(() => import("./World"), { ssr: false });

type Mode = "pending" | "world" | "static";

function canRender3D() {
  if (window.innerWidth < 860 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

function Shot({ id }: { id: string }) {
  const c = byId(id);
  return (
    <a className="j-shot" href={c.url} target="_blank" rel="noreferrer">
      {c.shot ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.shot} alt={`${c.title} screenshot`} loading="lazy" />
      ) : (
        <pre>{(c.lines ?? [c.title, c.kicker]).join("\n")}</pre>
      )}
    </a>
  );
}

export default function Journey({ gh }: { gh: GitHubSnapshot }) {
  const [mode, setMode] = useState<Mode>("pending");
  const [active, setActive] = useState(0);
  const [only, setOnly] = useState<number | null>(null); // ?s=N shows one station (for screenshots)
  const progress = useRef(0);

  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("s");
    if (s !== null) {
      const n = Math.max(0, Math.min(SECTIONS.length - 1, Number(s) || 0));
      progress.current = n;
      setOnly(n);
      setActive(n);
    }
    const decide = () => setMode(canRender3D() ? "world" : "static");
    decide();
    window.addEventListener("resize", decide);
    return () => window.removeEventListener("resize", decide);
  }, []);

  // page scroll -> float station index
  useEffect(() => {
    if (only !== null || new URLSearchParams(window.location.search).has("s")) return;
    const read = () => {
      const y = window.scrollY;
      const tops = SECTIONS.map((s) => document.getElementById(s.id)?.offsetTop ?? 0);
      const last = Math.min(tops[tops.length - 1], document.documentElement.scrollHeight - window.innerHeight);
      tops[tops.length - 1] = last;
      let f = tops.length - 1;
      for (let i = 0; i < tops.length - 1; i++) {
        if (y < tops[i + 1]) {
          f = i + Math.max(0, (y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]));
          break;
        }
      }
      progress.current = f;
      setActive(Math.round(f));
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [only, mode]);

  useEffect(() => {
    if (mode !== "world") return;
    const lenis = new Lenis({ duration: 1.2, anchors: true });
    let raf = requestAnimationFrame(function loop(t) {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, [mode]);

  const totalStars = Object.values(gh.repos).reduce((s, r) => s + r.stars, 0);
  const hide = (i: number) => (only !== null && only !== i ? { display: "none" } : undefined);
  const moreIndex = STOPS.length + 1;

  return (
    <div className={`j ${mode === "static" ? "j-static" : "j-world"}`}>
      {mode === "world" && (
        <div className="j-canvas" aria-hidden>
          <World progress={progress} snap={only !== null} />
        </div>
      )}

      <header className="j-top">
        <a href="#top" className="j-mark">Nischay<b>.</b></a>
        <nav>
          <a href={`#${SECTIONS[1].id}`}>Work</a>
          <a href="#toolbox">Toolbox</a>
          <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
          <a href="#contact" className="j-btn">Hire me</a>
        </nav>
      </header>

      <ol className="j-rail" aria-label="Journey progress">
        {SECTIONS.map((s, i) => (
          <li key={s.id} className={active === i ? "on" : ""}>
            <a href={`#${s.id}`} aria-label={s.label} aria-current={active === i ? "step" : undefined}><span>{s.label}</span><i /></a>
          </li>
        ))}
      </ol>

      <main>
        {/* start */}
        <section id="top" className="j-stop j-intro" style={hide(0)}>
          <div className="j-copy">
            <p className="j-tag">Backend &amp; AI engineer · Bengaluru</p>
            <h1>I build things<br />you can <em>walk through</em>.</h1>
            <p className="j-lead">Hi, I&apos;m Nischay. Here&apos;s what I make:</p>
            <ul className="j-what">
              <li><strong>Secure backends</strong><span>APIs and databases that keep your data safe</span></li>
              <li><strong>Live apps</strong><span>Screens that update instantly, like hackathon scoring</span></li>
              <li><strong>AI tools</strong><span>Models that read video: exercises and deepfakes</span></li>
            </ul>
            <dl className="j-stats">
              <div><dt>{gh.publicRepos}</dt><dd>public repos</dd></div>
              <div><dt>{totalStars || "—"}</dt><dd>GitHub stars</dd></div>
              <div><dt>{gh.followers}</dt><dd>followers</dd></div>
            </dl>
            <a href={`#${SECTIONS[1].id}`} className="j-btn j-btn-lg">Start the journey <ArrowDown size={17} /></a>
          </div>
        </section>

        {/* one stop per headline project */}
        {STOPS.map((id, i) => {
          const c = byId(id);
          const p = projects.find((x) => x.repo === id)!;
          const hl = highlights(id);
          return (
            <section key={id} id={SECTIONS[i + 1].id} className={`j-stop ${sideOf(i) > 0 ? "" : "j-right"}`} style={hide(i + 1)}>
              <div className="j-copy">
                <p className="j-tag">Stop {String(i + 1).padStart(2, "0")} · {roleOf(id) ?? c.kicker}</p>
                <h2>{c.title}</h2>
                {roleOf(id) && <p className="j-sub">{c.kicker}</p>}
                <p className="j-lead">{p.blurb}</p>
                {hl && <ul className="j-list">{hl.map((h) => <li key={h}>{h}</li>)}</ul>}
                <div className="j-chips">{p.tech.map((t) => <span key={t}>{t}</span>)}</div>
                <div className="j-actions">
                  {p.live && <a className="j-btn j-btn-lg" href={p.live} target="_blank" rel="noreferrer">Live site <ArrowUpRight size={16} /></a>}
                  <a className={`j-btn j-btn-lg ${p.live ? "j-btn-line" : ""}`} href={gh.repos[id]?.url ?? `${profile.github}/${id}`} target="_blank" rel="noreferrer">Source code <ArrowUpRight size={16} /></a>
                </div>
              </div>
              <Shot id={id} />
            </section>
          );
        })}

        {/* the rest */}
        <section id="more" className="j-stop" style={hide(moreIndex)}>
          <div className="j-copy">
            <p className="j-tag">Along the way</p>
            <h2>More work</h2>
            <ul className="j-index">
              {others.map((c) => (
                <li key={c.id}>
                  <a href={c.url} target="_blank" rel="noreferrer"><strong>{c.title}</strong><span>{c.kicker}</span><ArrowUpRight size={16} /></a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="toolbox" className="j-stop" style={hide(moreIndex + 1)}>
          <div className="j-copy">
            <p className="j-tag">What I use</p>
            <h2>Toolbox</h2>
            <dl className="j-tools">
              {stack.map((s) => (
                <div key={s.label}><dt>{s.label}</dt><dd>{s.items.join(", ")}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section id="contact" className="j-stop j-contact" style={hide(moreIndex + 2)}>
          <div className="j-panel">
            <div>
              <p className="j-tag">End of the road</p>
              <h2>Let&apos;s build the next stop.</h2>
              <p className="j-lead">Open to full-time roles, internships and freelance work.</p>
              <a className="j-mail" href={`mailto:${profile.email}`}><Mail size={18} /> {profile.email}</a>
              <div className="j-social">
                <a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a>
                <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
                <a href={profile.x} target="_blank" rel="noreferrer">X ↗</a>
              </div>
              <p className="j-copyright">© 2026 {profile.name}</p>
            </div>
            <ContactForm />
          </div>
        </section>
      </main>
    </div>
  );
}
