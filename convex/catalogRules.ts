/**
 * Fixed choices for courses, shared by the backend (validation) and the site
 * (filters, labels). Changing these lists also needs the labels in
 * src/i18n/messages.ts (training.animals / levels / formats).
 */
export const ANIMALS = ['Poultry', 'Pigs', 'Goats', 'Rabbits', 'Sheep', 'Cattle', 'Fish', 'Bees'] as const;
/** Non-animal course topics: their own filter tab, not shown under each animal. */
export const TOPICS = ['Equipment & crops'] as const;
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export const FORMATS = ['Online', 'On-farm', 'Hybrid'] as const;
/** Every value a course's `animal` (category) may take. */
export const COURSE_CATEGORIES = ['All animals', ...ANIMALS, ...TOPICS] as const;
