import type { LucideIcon } from 'lucide-react';

export type CardArtTone = 'forest' | 'leaf' | 'harvest' | 'cream';

/**
 * Decorative banner across the top of a card: the icon in a tile, plus a
 * large faint copy of it in the corner. Must be the card's first child (it
 * cancels the card padding to sit flush with the edges).
 */
export default function CardArt({ icon: Icon, tone = 'forest' }: { icon: LucideIcon; tone?: CardArtTone }) {
  return (
    <div className={`card-art card-art--${tone}`} aria-hidden="true">
      <Icon className="card-art__ghost" strokeWidth={1.25} />
      <span className="card-art__icon"><Icon size={30} /></span>
    </div>
  );
}
