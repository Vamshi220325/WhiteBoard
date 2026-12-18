import React, { useContext, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LuPenTool,
  LuUsers,
  LuShapes,
  LuShare2,
  LuUndo2,
  LuDownload,
  LuSmartphone,
  LuArrowRight,
  LuSparkles,
  LuLayoutGrid,
} from "react-icons/lu";
import boardContext from "../../store/board-context";
import InkTrail from "./InkTrail";
import UserMenu from "../UserMenu";
import userContext from "../../store/user-context";
import { displayName } from "../UserMenu/Avatar";
import s from "./landing.module.css";

const FEATURES = [
  { Icon: LuUsers, title: "Live together", text: "Everyone on the board sees every stroke the moment it lands. No refresh, no merge." },
  { Icon: LuShapes, title: "Hand-drawn feel", text: "Sketchy rectangles, circles, arrows and freehand ink that look drawn, not generated." },
  { Icon: LuShare2, title: "Share by email", text: "Invite a teammate with their email and they can join the same board instantly." },
  { Icon: LuUndo2, title: "Fearless undo", text: "Ctrl+Z and Ctrl+Y through your whole history. Try anything, take it back." },
  { Icon: LuDownload, title: "Export in a click", text: "Download any board as a PNG to drop into docs, slides or chats." },
  { Icon: LuSmartphone, title: "Anywhere", text: "Desktop, tablet or phone. Draw with a mouse, a pen or your finger." },
];

const STEPS = [
  { title: "Create an account", text: "Sign up with an email in seconds. Your first board is waiting." },
  { title: "Sketch the idea", text: "Pick a tool, grab a colour, and get it out of your head." },
  { title: "Bring the team", text: "Share the board and build on each other's ideas live." },
];

const MARQUEE = ["Sketch", "Brainstorm", "Wireframe", "Map flows", "Teach", "Plan sprints", "Doodle", "Collaborate"];

const Landing = () => {
  const { isUserLoggedIn } = useContext(boardContext);
  const { user } = useContext(userContext);
  const navigate = useNavigate();
  const rootRef = useRef(null);

  // Reveal sections as they scroll into view.
  useEffect(() => {
    const nodes = rootRef.current.querySelectorAll("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add(s.in));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add(s.in);
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.15 }
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  const start = () => navigate(isUserLoggedIn ? "/board" : "/register");

  return (
    <div className={s.page} ref={rootRef}>
      {/* ---------- Nav ---------- */}
      <nav className={s.nav}>
        <Link to="/" className={s.brand}>
          <span className={s.logo}>
            <LuPenTool />
          </span>
          Whiteboard
        </Link>
        <div className={s.navLinks}>
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
        </div>
        <div className={s.navActions}>
          {isUserLoggedIn ? (
            <>
              <button type="button" className={s.btnPrimarySm} onClick={() => navigate("/board")}>
                <LuLayoutGrid /> <span className={s.hideSm}>My boards</span>
              </button>
              <UserMenu />
            </>
          ) : (
            <>
              <Link to="/login" className={s.navLogin}>
                Log in
              </Link>
              <Link to="/register" className={s.btnPrimarySm}>
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* ---------- Hero ---------- */}
      <header className={s.hero}>
        <InkTrail className={s.ink} />
        <span className={`${s.float} ${s.f1}`} />
        <span className={`${s.float} ${s.f2}`} />
        <span className={`${s.float} ${s.f3}`} />

        <div className={s.heroCopy}>
          <span className={s.eyebrow}>
            <LuSparkles />{" "}
            {isUserLoggedIn && user ? `Welcome back, ${displayName(user)}` : "Real-time collaborative whiteboard"}
          </span>
          <h1 className={s.title}>
            Ideas look better
            <span className={s.titleScribble}>
              when they're drawn.
              <svg viewBox="0 0 320 24" preserveAspectRatio="none" aria-hidden="true">
                <path d="M4 16 C 60 4, 120 22, 170 12 S 270 4, 316 14" pathLength="1" />
              </svg>
            </span>
          </h1>
          <p className={s.lead}>
            A hand-drawn canvas for sketching, wireframing and brainstorming with your team, live, from any device.
          </p>
          <div className={s.ctaRow}>
            <button type="button" className={s.btnPrimary} onClick={start}>
              {isUserLoggedIn ? "Open my boards" : "Start drawing free"} <LuArrowRight />
            </button>
            {!isUserLoggedIn && (
              <Link to="/login" className={s.btnGhost}>
                I have an account
              </Link>
            )}
          </div>
          <p className={s.hint}>Psst, move your cursor around. You're already drawing.</p>
        </div>

        {/* Animated mock board */}
        <div className={s.mock} aria-hidden="true">
          <div className={s.mockBar}>
            <span className={s.dots}>
              <i />
              <i />
              <i />
            </span>
            <span className={s.mockTitle}>Launch plan · Board 1</span>
            <span className={s.avatars}>
              <b style={{ background: "#6d5dfc" }}>M</b>
              <b style={{ background: "#ff5fa2" }}>L</b>
              <b style={{ background: "#12b981" }}>A</b>
            </span>
          </div>
          <div className={s.mockBody}>
            <svg viewBox="0 0 520 330" className={s.scene}>
              <g className={s.strokes} fill="none" strokeLinecap="round" strokeLinejoin="round">
                <rect className={`${s.d} ${s.d1}`} x="30" y="40" width="140" height="74" rx="14" pathLength="1" />
                <path className={`${s.d} ${s.d2}`} d="M174 78 C 205 60, 225 95, 258 78" pathLength="1" />
                <path className={`${s.d} ${s.d2}`} d="M246 68 L 259 78 L 245 88" pathLength="1" />
                <rect className={`${s.d} ${s.d3}`} x="262" y="28" width="170" height="98" rx="16" pathLength="1" />
                <path className={`${s.d} ${s.d4}`} d="M350 130 C 360 180, 400 190, 410 214" pathLength="1" />
                <path className={`${s.d} ${s.d4}`} d="M400 206 L 411 216 L 418 202" pathLength="1" />
                <ellipse className={`${s.d} ${s.d5} ${s.pink}`} cx="430" cy="262" rx="70" ry="44" pathLength="1" />
                <path
                  className={`${s.d} ${s.d6} ${s.brush}`}
                  d="M40 250 C 70 200, 100 300, 140 240 S 200 210, 230 270 S 300 290, 320 240"
                  pathLength="1"
                />
                <path className={`${s.d} ${s.d7} ${s.violet}`} d="M60 170 l 10 -18 l 10 18 l 20 2 l -15 13 l 5 20 l -20 -10 l -20 10 l 5 -20 l -15 -13 z" pathLength="1" />
              </g>
              <g className={s.labels}>
                <text className={`${s.l} ${s.l1}`} x="100" y="85">Idea</text>
                <text className={`${s.l} ${s.l3}`} x="347" y="84">Sketch it</text>
                <text className={`${s.l} ${s.l5}`} x="430" y="270">Ship it!</text>
              </g>

              {/* Collaborator cursors */}
              <g className={s.cursor}>
                <path d="M0 0 L 0 18 L 5 13 L 9 22 L 12 20 L 8 12 L 15 12 Z" fill="#6d5dfc" stroke="#fff" strokeWidth="1.5" />
                <rect x="14" y="18" width="40" height="18" rx="9" fill="#6d5dfc" />
                <text x="34" y="31" className={s.tag}>Maya</text>
                <animateMotion dur="9s" repeatCount="indefinite" rotate="0"
                  path="M30 40 L 170 40 L 170 114 L 30 114 Z M 30 40 C 200 10, 300 20, 432 28 L 432 126 L 262 126" />
              </g>
              <g className={s.cursor}>
                <path d="M0 0 L 0 18 L 5 13 L 9 22 L 12 20 L 8 12 L 15 12 Z" fill="#ff5fa2" stroke="#fff" strokeWidth="1.5" />
                <rect x="14" y="18" width="32" height="18" rx="9" fill="#ff5fa2" />
                <text x="30" y="31" className={s.tag}>Leo</text>
                <animateMotion dur="11s" repeatCount="indefinite" rotate="0"
                  path="M40 250 C 70 200, 100 300, 140 240 S 200 210, 230 270 S 300 290, 360 262 C 380 220, 480 220, 500 262 C 480 300, 380 300, 360 262" />
              </g>
            </svg>

            <div className={`${s.sticky} ${s.st1}`}>Talk to 5 users ✔</div>
            <div className={`${s.sticky} ${s.st2}`}>v2: dark mode?</div>
          </div>
        </div>
      </header>

      {/* ---------- Marquee ---------- */}
      <div className={s.marquee} aria-hidden="true">
        <div className={s.marqueeTrack}>
          {[...MARQUEE, ...MARQUEE, ...MARQUEE].map((w, i) => (
            <span key={i}>
              {w} <em>✦</em>
            </span>
          ))}
        </div>
      </div>

      {/* ---------- Features ---------- */}
      <section id="features" className={s.section}>
        <div className={s.sectionHead} data-reveal>
          <span className={s.kicker}>Features</span>
          <h2>Everything a good whiteboard needs.</h2>
          <p>Nothing it doesn't.</p>
        </div>
        <div className={s.grid}>
          {FEATURES.map(({ Icon, title, text }, i) => (
            <article key={title} className={s.card} data-reveal style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
              <span className={s.cardIcon}>
                <Icon />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how" className={`${s.section} ${s.how}`}>
        <div className={s.sectionHead} data-reveal>
          <span className={s.kicker}>How it works</span>
          <h2>From blank page to big picture.</h2>
        </div>
        <ol className={s.steps}>
          {STEPS.map((step, i) => (
            <li key={step.title} className={s.step} data-reveal style={{ transitionDelay: `${i * 120}ms` }}>
              <span className={s.stepNum}>{i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- CTA ---------- */}
      <section className={s.ctaBand} data-reveal>
        <span className={s.ctaBlobA} />
        <span className={s.ctaBlobB} />
        <h2>
          Your next big idea
          <br />
          <span>starts as a doodle.</span>
        </h2>
        <button type="button" className={s.btnLight} onClick={start}>
          {isUserLoggedIn ? "Open my boards" : "Create a free board"} <LuArrowRight />
        </button>
      </section>

      <footer className={s.footer}>
        <span>
          <LuPenTool /> Whiteboard
        </span>
        <span>Made for people who think with their hands.</span>
      </footer>
    </div>
  );
};

export default Landing;
