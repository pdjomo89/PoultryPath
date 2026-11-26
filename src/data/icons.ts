import type { LucideIcon } from 'lucide-react';
import {
  Bird, BookOpen, Briefcase, ClipboardList, Coins, Droplets, Egg, Factory, Fish, GraduationCap,
  HandCoins, HeartHandshake, Hexagon, Leaf, Lightbulb, Milk, PawPrint, PiggyBank, Rabbit, ShieldCheck,
  Sprout, Store, Syringe, Tractor, TrendingUp, Truck, Users, Warehouse, Wheat, Wrench,
} from 'lucide-react';

/**
 * Icons that services and courses can use. Stored by name (e.g. 'Tractor') so
 * they can live in the database and be picked from a list in Admin. To offer
 * another icon, import it from lucide-react and add it here.
 */
export const ICONS = {
  Bird, BookOpen, Briefcase, ClipboardList, Coins, Droplets, Egg, Factory, Fish, GraduationCap,
  HandCoins, HeartHandshake, Hexagon, Leaf, Lightbulb, Milk, PawPrint, PiggyBank, Rabbit, ShieldCheck,
  Sprout, Store, Syringe, Tractor, TrendingUp, Truck, Users, Warehouse, Wheat, Wrench,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;
export const ICON_NAMES = Object.keys(ICONS).sort() as IconName[];

/** The icon for a stored name; unknown names fall back to a paw print. */
export const iconFor = (name: string | undefined): LucideIcon => ICONS[name as IconName] ?? PawPrint;
