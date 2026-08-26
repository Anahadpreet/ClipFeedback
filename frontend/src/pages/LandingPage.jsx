import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function LandingPage() {
  const [pinDropped, setPinDropped] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setPinDropped(true), 700);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="landing">
      <nav className="landing-nav">
        <span className="wordmark">ClipFeedback</span>
        <div className="nav-links">
          <Link to="/login">Log in</Link>
          <Link to="/signup" className="nav-cta">Sign up</Link>
        </div>
      </nav>

      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">For editors and the people reviewing their cuts</p>
          <h1>Stop re&#8209;uploading video just to leave a note.</h1>
          <p className="hero-sub">
            Upload once. Reviewers watch it streamed and pin comments to the
            exact second. No downloads, no duplicate uploads.
          </p>
          <div className="hero-actions">
            <Link to="/signup" className="btn-primary">Start reviewing for free</Link>
            <Link to="/login" className="btn-ghost">I already have an account</Link>
          </div>
        </div>

        <div className="hero-demo" aria-hidden="true">
          <div className="demo-frame">
            <div className="demo-video" />
            <div className="demo-scrubber">
              <div className="demo-progress" />
              <div className={`demo-pin ${pinDropped ? "dropped" : ""}`} />
            </div>
            <div className={`demo-comment ${pinDropped ? "visible" : ""}`}>
              <span className="demo-timecode">00:12.4</span>
              <span>cool the color down here</span>
            </div>
          </div>
        </div>
      </header>

      <section className="how">
        <h2>How a review actually goes</h2>
        <div className="steps">
          <div className="step">
            <span className="step-num">01</span>
            <h3>Upload once</h3>
            <p>The editor uploads the cut straight to cloud storage. That's the only full upload for this version, ever.</p>
          </div>
          <div className="step">
            <span className="step-num">02</span>
            <h3>Watch and pin notes</h3>
            <p>Reviewers open a link, watch it streamed, pause wherever something needs fixing, and pin a note to that exact frame.</p>
          </div>
          <div className="step">
            <span className="step-num">03</span>
            <h3>Fix and reupload</h3>
            <p>The editor sees every note on the timeline, fixes what's needed, and uploads v2. Old notes and versions stay in history.</p>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <span>ClipFeedback</span>
        <span className="footer-sub">Built as a portfolio project. Not a real production service.</span>
      </footer>

      <style>{`
        .landing { max-width: 1080px; margin: 0 auto; padding: 0 24px; }

        .landing-nav {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 28px 0;
        }
        .wordmark { font-weight: 700; font-size: 15px; letter-spacing: -0.01em; }
        .nav-links { display: flex; align-items: center; gap: 20px; font-size: 14px; }
        .nav-links a { text-decoration: none; color: var(--text-dim); }
        .nav-cta {
          color: white !important;
          background: var(--accent);
          padding: 8px 16px;
          border-radius: 6px;
          font-weight: 600;
        }

        .hero {
          display: grid;
          grid-template-columns: 1.1fr 1fr;
          gap: 56px;
          align-items: center;
          padding: 56px 0 88px;
        }
        .eyebrow {
          font-family: var(--mono);
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--accent);
          margin: 0 0 18px;
        }
        h1 {
          font-size: 44px;
          line-height: 1.12;
          letter-spacing: -0.02em;
          margin: 0 0 20px;
          font-weight: 700;
        }
        .hero-sub {
          font-size: 16px;
          line-height: 1.6;
          color: var(--text-dim);
          max-width: 46ch;
          margin: 0 0 32px;
        }
        .hero-actions { display: flex; gap: 12px; flex-wrap: wrap; }
        .btn-primary {
          background: var(--accent);
          color: white;
          text-decoration: none;
          padding: 13px 22px;
          border-radius: 7px;
          font-weight: 600;
          font-size: 15px;
        }
        .btn-ghost {
          color: var(--text);
          text-decoration: none;
          padding: 13px 18px;
          border-radius: 7px;
          font-size: 15px;
          border: 1px solid var(--border);
        }

        .hero-demo { display: flex; justify-content: center; }
        .demo-frame {
          width: 100%;
          max-width: 380px;
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 16px;
        }
        .demo-video {
          width: 100%;
          aspect-ratio: 16 / 9;
          border-radius: 8px;
          background: linear-gradient(135deg, #23262c, #16171a);
          margin-bottom: 14px;
        }
        .demo-scrubber {
          position: relative;
          height: 6px;
          background: var(--panel-raised);
          border-radius: 3px;
          margin-bottom: 14px;
        }
        .demo-progress {
          position: absolute;
          top: 0; left: 0; bottom: 0;
          width: 38%;
          background: var(--accent);
          border-radius: 3px;
        }
        .demo-pin {
          position: absolute;
          left: 38%;
          top: -14px;
          width: 10px;
          height: 16px;
          transform: translate(-50%, -8px);
          background: var(--accent);
          border: 2px solid var(--panel);
          border-radius: 3px 3px 7px 7px;
          opacity: 0;
          transition: transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease;
        }
        .demo-pin.dropped {
          opacity: 1;
          transform: translate(-50%, 0);
        }
        .demo-comment {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--panel-raised);
          border: 1px solid var(--border);
          border-radius: 6px;
          padding: 8px 10px;
          font-size: 13px;
          opacity: 0;
          transform: translateY(4px);
          transition: opacity 0.35s ease 0.15s, transform 0.35s ease 0.15s;
        }
        .demo-comment.visible { opacity: 1; transform: translateY(0); }
        .demo-timecode {
          font-family: var(--mono);
          color: var(--accent);
          font-size: 12px;
          flex-shrink: 0;
        }

        .how { padding: 40px 0 80px; border-top: 1px solid var(--border); }
        .how h2 { font-size: 22px; margin: 0 0 36px; letter-spacing: -0.01em; }
        .steps {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 32px;
        }
        .step-num {
          font-family: var(--mono);
          font-size: 13px;
          color: var(--accent);
          display: block;
          margin-bottom: 10px;
        }
        .step h3 { font-size: 16px; margin: 0 0 8px; }
        .step p { font-size: 14px; line-height: 1.55; color: var(--text-dim); margin: 0; }

        .landing-footer {
          display: flex;
          justify-content: space-between;
          padding: 28px 0 48px;
          border-top: 1px solid var(--border);
          font-size: 13px;
          color: var(--text-dim);
        }

        @media (max-width: 760px) {
          .hero { grid-template-columns: 1fr; padding-top: 24px; }
          h1 { font-size: 32px; }
          .steps { grid-template-columns: 1fr; }
        }

        @media (prefers-reduced-motion: reduce) {
          .demo-pin, .demo-comment { transition: none; }
        }
      `}</style>
    </div>
  );
}
