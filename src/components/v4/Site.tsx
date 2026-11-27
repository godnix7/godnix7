"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import Lenis from "lenis";
import { ArrowRight, ArrowUpRight, Code2, Mail, Star } from "lucide-react";
import { profile, projects, stack } from "@/lib/data";
import { capabilities, featured, shots } from "@/lib/featured";
import type { GitHubSnapshot } from "@/lib/github";
import ContactForm from "../ContactForm";
import ReactiveHeadline from "./ReactiveHeadline";

const DotField = dynamic(() => import("./DotField"), { ssr: false });

const NAV = [
  ["Live", "live"],
  ["Work", "work"],
  ["Index", "index"],
  ["Stack", "stack"],
  ["Contact", "contact"],
];

const shotFor = (repo: string) => (repo.startsWith("MotionSense") ? "/shots/motionsense.png" : shots[repo]);
const host = (u?: string) => (u ? u.replace(/^https?:\/\//, "").replace(/\/$/, "") : "");

function ago(iso?: string) {
  if (!iso) return "—";
  const d = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 864e5));
  if (d < 1) return "today";
  if (d < 31) return `${d}d ago`;
  if (d < 365) return `${Math.floor(d / 30)}mo ago`;
  return `${Math.floor(d / 365)}y ago`;
}

function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Head({ n, kicker, title, aside }: { n: string; kicker: string; title: React.ReactNode; aside?: string }) {
  return (
    <Reveal className="v4-head">
      <div>
        <p className="v4-kicker"><span>{n}</span>{kicker}</p>
        <h2>{title}</h2>
      </div>
      {aside && <p className="v4-aside">{aside}</p>}
    </Reveal>
  );
}

/* ------------------------------------------------------------ horizontal work gallery */
function WorkGallery({ gh }: { gh: GitHubSnapshot }) {
  const items = projects.filter((p) => featured[p.repo]);
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [dist, setDist] = useState(0);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -dist]);

  useLayoutEffect(() => {
    const measure = () => setDist(Math.max(0, (track.current?.scrollWidth ?? 0) - window.innerWidth));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <section ref={section} id="work" className="v4-gallery" style={{ height: `calc(100vh + ${dist}px)` }}>
      <div className="v4-gallery-sticky">
        <div className="v4-wrap v4-gallery-top">
          <p className="v4-kicker"><span>02</span>Selected work</p>
          <p className="v4-aside">Scroll to move through the case studies →</p>
        </div>
        <motion.div ref={track} className="v4-track" style={{ x }}>
          <div className="v4-slide v4-slide-intro">
            <h2>Products I designed, built and <em>shipped</em>.</h2>
            <p>Each one taken from architecture to production. Real screenshots of the live sites.</p>
          </div>
          {items.map((p, i) => {
            const f = featured[p.repo];
            const stat = gh.repos[p.repo];
            return (
              <article key={p.repo} className="v4-slide">
                <a className="v4-frame" href={p.live ?? stat?.url} target="_blank" rel="noreferrer">
                  <div className="v4-frame-bar"><i /><i /><i /><span>{host(p.live) || `github.com/godnix7/${p.repo}`}</span></div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shotFor(p.repo)} alt={`${p.title} live site`} loading="lazy" />
                </a>
                <div className="v4-slide-copy">
                  <span className="v4-num">0{i + 1}</span>
                  <div>
                    <h3>{p.title}</h3>
                    <p className="v4-role">{f.role} · {p.kicker}</p>
                    <ul>{f.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
                    <div className="v4-links">
                      {p.live && <a href={p.live} target="_blank" rel="noreferrer">Live site <ArrowUpRight size={14} /></a>}
                      <a href={stat?.url ?? `${profile.github}/${p.repo}`} target="_blank" rel="noreferrer">Source <ArrowUpRight size={14} /></a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ index with hover preview */
function ProjectIndex({ gh }: { gh: GitHubSnapshot }) {
  const rest = projects.filter((p) => !featured[p.repo] && !p.demo);
  const [hover, setHover] = useState<string | null>(null);
  const preview = useRef<HTMLDivElement>(null);
  const onMove = (e: React.MouseEvent) => {
    if (preview.current) preview.current.style.transform = `translate(${e.clientX + 24}px, ${e.clientY - 90}px)`;
  };
  const shot = hover ? shotFor(hover) : undefined;
  return (
    <section id="index" className="v4-section">
      <div className="v4-wrap">
        <Head n="03" kicker="Index" title={<>More things I&apos;ve <em>built</em>.</>} aside="Hover a row for a preview. Every repo is public on GitHub." />
        <ul className="v4-index" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
          {rest.map((p, i) => {
            const stat = gh.repos[p.repo];
            return (
              <li key={p.repo} onMouseEnter={() => setHover(p.repo)}>
                <a href={p.live ?? stat?.url ?? `${profile.github}/${p.repo}`} target="_blank" rel="noreferrer">
                  <span className="v4-index-n">{String(i + 1).padStart(2, "0")}</span>
                  <span className="v4-index-t">{p.title}</span>
                  <span className="v4-index-k">{p.kicker}</span>
                  <span className="v4-index-l">{stat?.language ?? p.tech[0]}</span>
                  <span className="v4-index-a">{p.live ? "Live" : "Code"} <ArrowUpRight size={15} /></span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
      <div ref={preview} className={`v4-preview${shot ? " on" : ""}`} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {shot && <img src={shot} alt="" />}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ page */
export default function Site({ gh }: { gh: GitHubSnapshot }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1.1 });
    let raf = requestAnimationFrame(function loop(t) {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, []);

  const repoList = Object.values(gh.repos);
  const totalStars = repoList.reduce((s, r) => s + r.stars, 0);
  const langs = Object.entries(
    repoList.reduce<Record<string, number>>((m, r) => {
      if (r.language) m[r.language] = (m[r.language] ?? 0) + 1;
      return m;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const recent = [...repoList].sort((a, b) => +new Date(b.pushedAt) - +new Date(a.pushedAt)).slice(0, 5);
  const demos = projects.filter((p) => p.demo);
  const marquee = stack.flatMap((s) => s.items);

  return (
    <div className="v4">
      <header className="v4-nav">
        <a href="#top" className="v4-logo"><b>NK</b><span>Nischay Kademane</span></a>
        <nav>
          {NAV.map(([l, id]) => <a key={id} href={`#${id}`}>{l}</a>)}
        </nav>
        <a className="v4-btn v4-btn-dark v4-btn-sm" href="https://project.nischay.tech">Project Lab <ArrowUpRight size={14} /></a>
      </header>

      {/* HERO */}
      <section id="top" className="v4-hero">
        <DotField className="v4-field" />
        <div className="v4-hero-fade" aria-hidden />
        <div className="v4-wrap v4-hero-inner">
          <motion.p className="v4-pill" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <i /> Backend &amp; AI engineer · Bengaluru · open to roles
          </motion.p>
          <ReactiveHeadline className="v4-title" lines={[{ text: "Nischay" }, { text: "Kademane", className: "v4-title-2" }]} />
          <motion.p className="v4-lead" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25 }}>
            I build reliable backend systems and AI products, then make them <em>visible</em>: secure APIs, real-time platforms,
            and deep-learning models that run live in your browser.
          </motion.p>
          <motion.div className="v4-cta" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.35 }}>
            <a href="#live" className="v4-btn v4-btn-dark">Try my live demos <ArrowRight size={16} /></a>
            <a href="#work" className="v4-btn v4-btn-light">Selected work</a>
            <a href={profile.github} target="_blank" rel="noreferrer" className="v4-btn v4-btn-ghost"><Code2 size={16} /> GitHub</a>
          </motion.div>
        </div>
        <div className="v4-wrap v4-hero-meta">
          <dl>
            <div><dt>{gh.publicRepos}</dt><dd>public repos</dd></div>
            <div><dt>{totalStars || "—"}</dt><dd>GitHub stars</dd></div>
            <div><dt>{gh.followers}</dt><dd>followers</dd></div>
            <div><dt>{gh.since}</dt><dd>shipping since</dd></div>
          </dl>
          <p className="v4-hint">Move across the field · click to send a ripple</p>
        </div>
      </section>

      {/* LIVE DEMOS */}
      <section id="live" className="v4-section">
        <div className="v4-wrap">
          <Head n="01" kicker="Live now" title={<>Don&apos;t read about it. <em>Run it.</em></>} aside="Two projects you can use right now on project.nischay.tech: a neural network in your browser and a Linux toolkit on a real server." />
          <div className="v4-live">
            {demos.map((p, i) => (
              <Reveal key={p.repo} delay={i * 0.08}>
                <a className={`v4-live-row${i % 2 ? " rev" : ""}`} href={p.demo}>
                  <div className="v4-live-media">
                    {p.title === "MotionSense" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src="/shots/motionsense.png" alt="MotionSense live recognition" loading="lazy" />
                    ) : (
                      <pre className="v4-term">
                        <b>unimonitor@demo:~$</b> health{"\n"}
                        SYSTEM HEALTH ANALYSIS{"\n"}
                        ──────────────────────────────────{"\n"}
                        {" "}CPU status     : <span>HEALTHY</span>  1.5%{"\n"}
                        {" "}Memory status  : <span>HEALTHY</span>  9.0%{"\n"}
                        {" "}Disk status    : <span>HEALTHY</span>  6%{"\n"}
                        {" "}Load status    : <span>HEALTHY</span>  0.00 0.00{"\n"}
                        {"\n"}
                        {" "}Overall status : <span>HEALTHY</span>{"\n"}
                        <b>unimonitor@demo:~$</b> uname -a▌
                      </pre>
                    )}
                    <span className="v4-live-badge"><i /> Live demo</span>
                  </div>
                  <div className="v4-live-copy">
                    <p className="v4-role">{p.kicker}</p>
                    <h3>{p.title}</h3>
                    <p>{p.blurb}</p>
                    <div className="v4-chips">{p.tech.map((t) => <span key={t}>{t}</span>)}</div>
                    <span className="v4-live-cta">{p.title === "MotionSense" ? "Open the model" : "Open the terminal"} <ArrowRight size={16} /></span>
                  </div>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <WorkGallery gh={gh} />
      <ProjectIndex gh={gh} />

      {/* CAPABILITIES */}
      <section className="v4-section">
        <div className="v4-wrap">
          <Head n="04" kicker="What I do" title={<>Engineering that <em>holds up</em>.</>} />
          <div className="v4-caps">
            {capabilities.map((c, i) => (
              <Reveal key={c.title} delay={i * 0.08} className="v4-cap">
                <span>0{i + 1}</span>
                <h3>{c.title}</h3>
                <p>{c.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* STACK MARQUEE */}
      <section id="stack" className="v4-stack" aria-label="Tech stack">
        <div className="v4-wrap"><p className="v4-kicker"><span>05</span>Toolbox</p></div>
        {[0, 1].map((row) => (
          <div key={row} className={`v4-marquee${row ? " rev" : ""}`}>
            <div>
              {[...marquee, ...marquee].map((t, i) => (
                <span key={i} className={i % 3 === row ? "hl" : ""}>{t}</span>
              ))}
            </div>
          </div>
        ))}
        <div className="v4-wrap v4-stack-grid">
          {stack.map((s) => (
            <div key={s.label}><p>{s.label}</p><span>{s.items.join(" · ")}</span></div>
          ))}
        </div>
      </section>

      {/* GITHUB */}
      <section className="v4-section">
        <div className="v4-wrap">
          <Head n="06" kicker="Open source" title={<>Live from <em>GitHub</em>.</>} aside={gh.ok ? "Synced from the GitHub API, refreshed hourly." : "Saved data; live sync is unavailable right now."} />
          <div className="v4-gh">
            <Reveal>
              <p className="v4-gh-t">Languages across {repoList.length || gh.publicRepos} repositories</p>
              <div className="v4-langbar">
                {langs.map(([l, n], i) => (
                  <i key={l} title={l} style={{ flex: n, background: i === 0 ? "var(--accent)" : `rgba(15,27,45,${0.85 - i * 0.12})` }} />
                ))}
              </div>
              <ul className="v4-langs">{langs.map(([l, n]) => <li key={l}><span>{l}</span><b>{n}</b></li>)}</ul>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="v4-gh-t">Recently active</p>
              <ul className="v4-recent">
                {recent.map((r) => (
                  <li key={r.name}>
                    <a href={r.url} target="_blank" rel="noreferrer">
                      <span>{r.name}</span>
                      <em>{r.language ?? "—"}</em>
                      <em><Star size={12} /> {r.stars}</em>
                      <em>{ago(r.pushedAt)}</em>
                    </a>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="v4-contact">
        <div className="v4-wrap v4-contact-grid">
          <Reveal>
            <p className="v4-kicker"><span>07</span>Contact</p>
            <h2>Let&apos;s build <em>something</em>.</h2>
            <p className="v4-aside">Open to full-time roles, internships and freelance work. I reply quickly.</p>
            <a className="v4-mail" href={`mailto:${profile.email}`}><Mail size={20} /> {profile.email}</a>
            <div className="v4-social">
              <a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
              <a href={profile.x} target="_blank" rel="noreferrer">X ↗</a>
              <a href="https://project.nischay.tech">Project Lab ↗</a>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="v4-form"><ContactForm /></Reveal>
        </div>
        <footer className="v4-wrap v4-foot">
          <span>© 2026 {profile.name}</span>
          <a href="#top">Back to top ↑</a>
        </footer>
      </section>
    </div>
  );
}
