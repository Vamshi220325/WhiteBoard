import React from "react";
import { Link } from "react-router-dom";
import { LuPenTool, LuUsers, LuSparkles, LuDownload } from "react-icons/lu";
import styles from "./auth.module.css";

// Shared split-screen layout for the Login and Register pages.
const AuthShell = ({ title, subtitle, children, footer }) => (
  <div className={styles.page}>
    <section className={styles.hero}>
      <div className={styles.blobA} />
      <div className={styles.blobB} />
      <div className={styles.blobC} />

      <Link to="/" className={styles.heroBrand}>
        <span className={styles.heroLogo}>
          <LuPenTool />
        </span>
        Whiteboard
      </Link>

      <div className={styles.heroCopy}>
        <h1 className={styles.heroTitle}>
          Think out loud.
          <br />
          <span className={styles.scribble}>Draw it together.</span>
        </h1>
        <p className={styles.heroText}>
          A hand-drawn canvas for sketching ideas, mapping flows and brainstorming with your team in real time.
        </p>
        <ul className={styles.features}>
          <li>
            <LuUsers /> Live multiplayer boards
          </li>
          <li>
            <LuSparkles /> Sketchy shapes, arrows & text
          </li>
          <li>
            <LuDownload /> Export to PNG in one click
          </li>
        </ul>
      </div>

      {/* Decorative doodles */}
      <svg className={styles.doodles} viewBox="0 0 400 260" fill="none" aria-hidden="true">
        <path className={styles.draw} d="M30 200 C 80 120, 140 240, 200 160 S 320 80, 370 140" />
        <rect className={styles.draw2} x="250" y="20" width="110" height="70" rx="10" />
        <circle className={styles.draw3} cx="80" cy="70" r="38" />
        <path className={styles.draw2} d="M130 80 L 240 55 M 240 55 l -14 -6 M 240 55 l -10 11" />
      </svg>
    </section>

    <section className={styles.panel}>
      <div className={styles.card}>
        <Link to="/" className={styles.mobileBrand}>
          <span className={styles.heroLogo}>
            <LuPenTool />
          </span>
          Whiteboard
        </Link>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.subtitle}>{subtitle}</p>
        {children}
        <p className={styles.footer}>{footer}</p>
      </div>
    </section>
  </div>
);

export default AuthShell;
