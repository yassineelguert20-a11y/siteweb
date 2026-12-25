import type { PlanetId } from '../services/astrology'

const paths: Record<PlanetId | 'house', string> = {
  sun: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 11.4v1.2',
  moon: 'M16 4a8.2 8.2 0 1 0 0 16 10 10 0 0 1 0-16z',
  mercury: 'M12 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 14v7M9 18h6M8 2.5a4 4 0 0 0 8 0',
  venus: 'M12 3.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 13.5V21M8.5 17.5h7',
  mars: 'M10 8.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM14 10l6-6M15 4h5v5',
  jupiter: 'M6 6c3-4 8-1 6 4-1 3-4 5-6 6h13M16 4v17',
  saturn: 'M9 3v13M6 6h7M9 11c3-4 8-2 7 2-1 3-4 4-2 8',
  uranus: 'M12 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 16V4M6 4v9M18 4v9M6 8.5h12',
  neptune: 'M5 4v4c0 9 14 9 14 0V4M12 4v17M8.5 17.5h7',
  pluto: 'M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 6c0 9 12 9 12 0M12 13v8M8.5 17.5h7',
  house: 'M4 20V11a8 8 0 0 1 16 0v9zM12 13v7',
}

export const GlyphPath = ({ id }: { id: keyof typeof paths }) => (
  <path d={paths[id]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
)
export const Glyph = ({ id }: { id: keyof typeof paths }) => (
  <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true"><GlyphPath id={id} /></svg>
)
