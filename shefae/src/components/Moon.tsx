/** Draws the lit part of the moon for a real elongation (0 new, 180 full), as seen from the northern hemisphere. */
export function moonPath(elongation: number, r: number) {
  const waning = elongation > 180
  const e = waning ? 360 - elongation : elongation
  const k = Math.cos((e * Math.PI) / 180)
  const limb = waning ? 0 : 1
  const inner = k > 0 ? 1 - limb : limb
  return `M0 ${-r}A${r} ${r} 0 0 ${limb} 0 ${r}A${Math.abs(k) * r} ${r} 0 0 ${inner} 0 ${-r}Z`
}

export const MoonIcon = ({ elongation, className = '' }: { elongation: number; className?: string }) => (
  <svg className={`moon-icon ${className}`} viewBox="-52 -52 104 104" aria-hidden="true">
    <circle r="50" className="moon-dark" />
    <path d={moonPath(elongation, 50)} className="moon-lit" />
  </svg>
)
