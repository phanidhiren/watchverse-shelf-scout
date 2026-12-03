/* Full-screen WATCHVERSE loading screen (from the "Main" loading design). Works on phone and desktop. */
const PARTICLES: [string, string, string, boolean][] = [
  ["14%", "82%", "-1s", false],
  ["32%", "92%", "-4s", true],
  ["58%", "76%", "-7s", false],
  ["76%", "88%", "-2.5s", true],
  ["88%", "64%", "-9s", false],
  ["6%", "58%", "-5.5s", true],
];

export default function LoadingSplash({ label = "Rolling the reel…" }: { label?: string }) {
  return (
    <div className="wv-splash" aria-busy="true" role="status">
      <div className="wv-sp-grain" aria-hidden="true" />
      <div className="wv-sp-sweep" aria-hidden="true" />
      {PARTICLES.map(([l, t, d, r], i) => (
        <div key={i} className={"wv-sp-pt" + (r ? " r" : "")} style={{ left: l, top: t, animationDelay: d }} aria-hidden="true" />
      ))}
      <div className="wv-sp-strip top" aria-hidden="true" />
      <div className="wv-sp-center">
        <div className="wv-sp-emb">
          <svg className="wv-sp-ring" viewBox="0 0 120 120" aria-hidden="true">
            <defs>
              <linearGradient id="wvSpG" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#E63946" />
                <stop offset=".5" stopColor="#0A0A0F" />
                <stop offset="1" stopColor="#3A86FF" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r="56" fill="none" stroke="url(#wvSpG)" strokeWidth="2" />
            <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(248,249,250,.18)" strokeWidth="1" strokeDasharray="4 8" />
          </svg>
          <svg viewBox="0 0 120 120" role="img" aria-label="Watchverse emblem">
            <path d="M48 38 L84 60 L48 82 Z" fill="none" stroke="#F8F9FA" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M48 38 L48 82" stroke="#E63946" strokeWidth="2.5" />
            <path d="M84 60 L48 82" stroke="#3A86FF" strokeWidth="2.5" />
          </svg>
        </div>
        <h1 className="wv-sp-logo">WATCHVERSE</h1>
        <div className="wv-sp-line" aria-hidden="true" />
        <p className="wv-sp-tag">LOG · RATE · RELIVE</p>
      </div>
      <div className="wv-sp-foot">
        <div className="wv-sp-track" role="progressbar" aria-label="Loading">
          <div className="wv-sp-bar" />
        </div>
        <p className="wv-sp-lbl">{label}</p>
      </div>
      <div className="wv-sp-strip bottom" aria-hidden="true" />
    </div>
  );
}
