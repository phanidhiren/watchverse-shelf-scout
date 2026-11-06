/**
 * WATCHVERSE rating slider — 0.0 to 10.0 in 0.1 steps.
 * Big glowing score, a crimson→gold track that fills as you slide,
 * fine-tune buttons (±0.1) and a mood word for the score.
 */
type Props = {
  value: number | null;
  onChange: (v: number | null) => void;
  compact?: boolean;
  label?: string;
};

export function ratingWord(v: number | null) {
  if (v == null) return "Slide to rate";
  if (v < 2) return "Unwatchable";
  if (v < 4) return "Bad";
  if (v < 5.5) return "Meh";
  if (v < 7) return "Decent";
  if (v < 8) return "Good";
  if (v < 9) return "Great";
  if (v < 9.6) return "Amazing";
  return "Masterpiece";
}

const clamp = (v: number) => Math.round(Math.min(10, Math.max(0, v)) * 10) / 10;

export function RatingSlider({ value, onChange, compact = false, label = "Your rating" }: Props) {
  const v = value ?? 5;
  const pct = `${(v / 10) * 100}%`;
  const unset = value == null;
  return (
    <div className={"wv-rate" + (compact ? " wv-rate--compact" : "") + (unset ? " wv-rate--unset" : "")}>
      <div className="wv-rate-top">
        <span className="wv-rate-num" aria-hidden="true">
          {unset ? "—" : value!.toFixed(1)}
        </span>
        <span className="wv-rate-of">/10</span>
        {compact ? null : <span className="wv-rate-word">{ratingWord(value)}</span>}
        <span className="wv-rate-tools">
          <button type="button" className="wv-rate-step" aria-label="Lower by 0.1" onClick={() => onChange(clamp(v - 0.1))}>
            −
          </button>
          <button type="button" className="wv-rate-step" aria-label="Raise by 0.1" onClick={() => onChange(clamp(v + 0.1))}>
            +
          </button>
          {unset ? null : (
            <button type="button" className="wv-rate-clear" onClick={() => onChange(null)}>
              Clear
            </button>
          )}
        </span>
      </div>
      <input
        type="range"
        className="wv-rate-input"
        min={0}
        max={10}
        step={0.1}
        value={v}
        aria-label={label}
        aria-valuetext={unset ? "Not rated" : `${value!.toFixed(1)} out of 10, ${ratingWord(value)}`}
        style={{ ["--p" as string]: pct }}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        onPointerDown={() => unset && onChange(v)}
      />
      {compact ? null : (
        <div className="wv-rate-ticks" aria-hidden="true">
          {Array.from({ length: 11 }, (_, i) => (
            <span key={i}>{i}</span>
          ))}
        </div>
      )}
    </div>
  );
}
