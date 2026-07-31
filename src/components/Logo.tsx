/**
 * The discover. mark: four stadium bars suggesting a level meter.
 *
 * Geometry is transcribed exactly from Figma (`nav` → logo), which lays it out
 * on a 40.96 × 40 box with 12.8-wide bars fully rounded (radius 6.4). Rebuilt as
 * an SVG rather than four positioned divs so it scales from one `size` prop and
 * inherits the flooded page colour through `currentColor`.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40.96 40"
      fill="currentColor"
      role="img"
      aria-label="discover."
      className={className}
    >
      <rect x="0" y="18.4" width="12.8" height="21.6" rx="6.4" />
      <rect x="14.08" y="0" width="12.8" height="40" rx="6.4" />
      {/* The detached dot and the bar under it read as one broken column. */}
      <rect x="28.16" y="0" width="12.8" height="12.8" rx="6.4" />
      <rect x="28.16" y="14.1" width="12.8" height="25.9" rx="6.4" />
    </svg>
  );
}
