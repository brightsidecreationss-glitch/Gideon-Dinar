// Decorative globe-meridian motif. aria-hidden + pointer-events:none (via CSS)
// so it can never obstruct content or taps.
export default function GlobeBackdrop() {
  return (
    <svg className="globe-backdrop" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="0.8" aria-hidden="true">
      <circle cx="100" cy="100" r="90" />
      <ellipse cx="100" cy="100" rx="90" ry="35" />
      <ellipse cx="100" cy="100" rx="90" ry="65" />
      <ellipse cx="100" cy="100" rx="35" ry="90" />
      <ellipse cx="100" cy="100" rx="65" ry="90" />
      <path d="M10 100h180M100 10v180" />
    </svg>
  );
}
