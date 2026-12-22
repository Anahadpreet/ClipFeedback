import React, { useState } from "react";

const eye = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const eyeOff = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

export default function PasswordInput({ placeholder = "Password", ...rest }) {
  const [show, setShow] = useState(false);

  return (
    <div className="pw-wrap">
      <input type={show ? "text" : "password"} placeholder={placeholder} {...rest} />
      <button
        type="button"
        className="pw-toggle"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        tabIndex={-1}
      >
        {show ? eyeOff : eye}
      </button>

      <style>{`
        .pw-wrap { position: relative; width: 100%; }
        .pw-wrap input { width: 100%; box-sizing: border-box; padding-right: 44px; }
        .pw-wrap button.pw-toggle {
          position: absolute; right: 8px; top: 50%; transform: translateY(-50%);
          width: auto; margin: 0; padding: 6px;
          background: none; border: none; box-shadow: none;
          color: var(--text-dim); cursor: pointer; display: flex;
        }
        .pw-wrap button.pw-toggle:hover { color: var(--text); }
      `}</style>
    </div>
  );
}
