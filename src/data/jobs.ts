import type { ANIMALS } from '../../convex/catalogRules';
import type { L, Lang } from '../i18n';

/*
 * Sample job listings, in English and French side by side. Text fields are `L` values
 * ({ en, fr }); pages pick the current language with `tx()` from useI18n().
 * Enum-like fields stay in English (used for filtering and stored values) and
 * are translated for display via src/i18n/messages.ts.
 */

export type ExperienceLevel = 'No experience' | 'Entry level' | 'Experienced';
/** Livestock a job involves (same list as the training filter). */
export type JobAnimal = (typeof ANIMALS)[number];
export type JobType = 'Full-time' | 'Part-time' | 'Internship' | 'Contract';

/** A job as displayed on the board (approved employer posts arrive like this from Convex). */
export interface Job {
  id: string;
  title: string;
  farm: string;
  location: string;
  type: JobType;
  experience: ExperienceLevel;
  trainingProvided: boolean;
  animals: JobAnimal[];
  description: string;
  requirements: string[];
  postedAt: string; // ISO date
}

interface SampleJob extends Omit<Job, 'title' | 'farm' | 'location' | 'description' | 'requirements'> {
  title: L;
  farm: L;
  location: L;
  description: L;
  requirements: L<string[]>;
}

const RURAL: L = { en: 'Rural', fr: 'Zone rurale' };

/**
 * Example listings shown alongside real (admin-approved) job posts.
 * Set to false once you have real vacancies on the board.
 */
export const SHOW_SAMPLE_JOBS = false;

/** Example listings — replace or hide via SHOW_SAMPLE_JOBS. */
const SAMPLE_JOBS: SampleJob[] = [
  {
    id: 'sample-1',
    title: { en: 'Farm Attendant Trainee', fr: 'Ouvrier agricole stagiaire' },
    farm: { en: 'Sunrise Layers (sample)', fr: 'Sunrise Layers (exemple)' },
    location: { en: 'Peri-urban', fr: 'Périurbain' },
    type: 'Full-time',
    experience: 'No experience',
    trainingProvided: true,
    animals: ['Poultry'],
    description: {
      en: 'Join our team and learn feeding, egg collection and hygiene routines from day one.',
      fr: 'Rejoignez notre équipe et apprenez dès le premier jour l’alimentation, le ramassage des œufs et les routines d’hygiène.',
    },
    requirements: {
      en: ['Reliable and punctual', 'Willing to work early mornings', 'Completes the Attendant Certificate'],
      fr: ['Fiable et ponctuel', 'Disponible tôt le matin', 'Suivre le Certificat d’ouvrier avicole'],
    },
    postedAt: '2026-11-05',
  },
  {
    id: 'sample-2',
    title: { en: 'Broiler Farm Supervisor', fr: 'Chef d’équipe — poulets de chair' },
    farm: { en: 'GreenValley Broilers (sample)', fr: 'GreenValley Broilers (exemple)' },
    location: RURAL,
    type: 'Full-time',
    experience: 'Experienced',
    trainingProvided: false,
    animals: ['Poultry'],
    description: {
      en: 'Lead a team of 6 managing 10,000 birds per cycle with a focus on FCR and mortality.',
      fr: 'Encadrez une équipe de 6 personnes pour 10 000 oiseaux par cycle, avec un objectif d’IC et de mortalité.',
    },
    requirements: {
      en: ['3+ years broiler experience', 'Team leadership', 'Basic record keeping & reporting'],
      fr: ['3 ans ou plus en poulets de chair', 'Encadrement d’équipe', 'Tenue de registres et reporting'],
    },
    postedAt: '2026-11-02',
  },
  {
    id: 'sample-3',
    title: { en: 'Livestock Farming Intern', fr: 'Stagiaire en élevage' },
    farm: { en: 'PoultryPath Training Centre', fr: 'Centre de formation PoultryPath' },
    location: { en: 'Training centre', fr: 'Centre de formation' },
    type: 'Internship',
    experience: 'No experience',
    trainingProvided: true,
    animals: ['Poultry', 'Pigs', 'Goats'],
    description: {
      en: '3-month paid internship rotating through poultry, pigs, goats, feed and sales.',
      fr: 'Stage rémunéré de 3 mois en rotation : volailles, porcs, chèvres, aliment et vente.',
    },
    requirements: {
      en: ['Interest in agriculture', 'Age 18+', 'Eager to learn'],
      fr: ['Intérêt pour l’agriculture', '18 ans ou plus', 'Envie d’apprendre'],
    },
    postedAt: '2026-10-28',
  },
  {
    id: 'sample-7',
    title: { en: 'Piggery Attendant', fr: 'Ouvrier en porcherie' },
    farm: { en: 'Riverside Pig Farm (sample)', fr: 'Riverside Pig Farm (exemple)' },
    location: RURAL,
    type: 'Full-time',
    experience: 'No experience',
    trainingProvided: true,
    animals: ['Pigs'],
    description: {
      en: 'Feed, clean and monitor sows and growers. Full training in hygiene and farrowing care.',
      fr: 'Nourrir, nettoyer et surveiller truies et porcs en croissance. Formation complète à l’hygiène et aux mises bas.',
    },
    requirements: {
      en: ['Physically fit', 'Comfortable working with animals', 'Willing to learn'],
      fr: ['Bonne condition physique', 'À l’aise avec les animaux', 'Envie d’apprendre'],
    },
    postedAt: '2026-11-04',
  },
  {
    id: 'sample-8',
    title: { en: 'Goat & Sheep Herd Assistant', fr: 'Aide-berger — chèvres et moutons' },
    farm: { en: 'Hillside Small Ruminants (sample)', fr: 'Hillside Small Ruminants (exemple)' },
    location: RURAL,
    type: 'Full-time',
    experience: 'Entry level',
    trainingProvided: true,
    animals: ['Goats', 'Sheep'],
    description: {
      en: 'Help manage a 150-head goat and sheep herd: grazing, kidding season and health checks.',
      fr: 'Participez à la conduite d’un troupeau de 150 chèvres et moutons : pâturage, mises bas et suivi sanitaire.',
    },
    requirements: {
      en: ['Some livestock experience is a plus', 'Early starts', 'Basic record keeping'],
      fr: ['Une première expérience en élevage est un plus', 'Horaires matinaux', 'Tenue de registres simple'],
    },
    postedAt: '2026-10-30',
  },
  {
    id: 'sample-9',
    title: { en: 'Fish Farm Assistant', fr: 'Aide-pisciculteur' },
    farm: { en: 'Lakeside Aquaculture (sample)', fr: 'Lakeside Aquaculture (exemple)' },
    location: RURAL,
    type: 'Full-time',
    experience: 'No experience',
    trainingProvided: true,
    animals: ['Fish'],
    description: {
      en: 'Feed catfish and tilapia, check water quality and help at harvest. Full training provided.',
      fr: 'Nourrir silures et tilapias, contrôler la qualité de l’eau et aider aux récoltes. Formation complète assurée.',
    },
    requirements: {
      en: ['Comfortable working outdoors and near water', 'Reliable and punctual', 'Willing to learn'],
      fr: ['À l’aise en extérieur et près de l’eau', 'Fiable et ponctuel', 'Envie d’apprendre'],
    },
    postedAt: '2026-11-03',
  },
  {
    id: 'sample-10',
    title: { en: 'Dairy Herd Hand', fr: 'Agent d’élevage laitier' },
    farm: { en: 'Green Pastures Dairy (sample)', fr: 'Green Pastures Dairy (exemple)' },
    location: RURAL,
    type: 'Full-time',
    experience: 'Entry level',
    trainingProvided: true,
    animals: ['Cattle'],
    description: {
      en: 'Milk, feed and care for a 40-cow dairy herd. Early-morning milking shifts.',
      fr: 'Traire, nourrir et soigner un troupeau laitier de 40 vaches. Traite tôt le matin.',
    },
    requirements: {
      en: ['Some experience with cattle is a plus', 'Early starts', 'Good hygiene habits'],
      fr: ['Une expérience avec les bovins est un plus', 'Horaires matinaux', 'Rigueur en matière d’hygiène'],
    },
    postedAt: '2026-10-27',
  },
  {
    id: 'sample-4',
    title: { en: 'Egg Grading & Packing Assistant', fr: 'Agent de calibrage et d’emballage des œufs' },
    farm: { en: 'Golden Yolk Farms (sample)', fr: 'Golden Yolk Farms (exemple)' },
    location: { en: 'Town centre', fr: 'Centre-ville' },
    type: 'Part-time',
    experience: 'Entry level',
    trainingProvided: true,
    animals: ['Poultry'],
    description: {
      en: 'Sort, grade and pack eggs for retail customers. Afternoons, 4 days per week.',
      fr: 'Trier, calibrer et emballer les œufs pour la vente au détail. L’après-midi, 4 jours par semaine.',
    },
    requirements: {
      en: ['Careful with detail', 'Some farm or warehouse experience is a plus'],
      fr: ['Minutieux', 'Une expérience en ferme ou en entrepôt est un plus'],
    },
    postedAt: '2026-10-25',
  },
  {
    id: 'sample-5',
    title: { en: 'Farm Manager — Layers', fr: 'Chef d’exploitation — pondeuses' },
    farm: { en: 'Highland Poultry (sample)', fr: 'Highland Poultry (exemple)' },
    location: RURAL,
    type: 'Full-time',
    experience: 'Experienced',
    trainingProvided: false,
    animals: ['Poultry'],
    description: {
      en: 'Own production, staff and budget for a 20,000-hen layer operation.',
      fr: 'Pilotez la production, le personnel et le budget d’un élevage de 20 000 pondeuses.',
    },
    requirements: {
      en: ['5+ years in layer production', 'Budgeting & reporting', 'Diploma in animal science preferred'],
      fr: ['5 ans ou plus en production d’œufs', 'Budget et reporting', 'Diplôme en productions animales souhaité'],
    },
    postedAt: '2026-10-20',
  },
  {
    id: 'sample-6',
    title: { en: 'Biosecurity Officer', fr: 'Responsable biosécurité' },
    farm: { en: 'Contract — multiple farms', fr: 'Contrat — plusieurs fermes' },
    location: { en: 'Regional', fr: 'Régional' },
    type: 'Contract',
    experience: 'Entry level',
    trainingProvided: true,
    animals: ['Poultry', 'Pigs', 'Cattle'],
    description: {
      en: 'Run visitor control, disinfection and audit checklists across partner farms.',
      fr: 'Assurez le contrôle des visiteurs, la désinfection et les audits dans les fermes partenaires.',
    },
    requirements: {
      en: ['1 year in livestock or food safety', 'Own transport preferred'],
      fr: ['1 an en élevage ou en sécurité alimentaire', 'Moyen de transport personnel souhaité'],
    },
    postedAt: '2026-10-15',
  },
];

/** Sample jobs in the given language, ready to show alongside approved posts. */
export const sampleJobs = (lang: Lang): Job[] =>
  SAMPLE_JOBS.map((j) => ({
    ...j,
    title: j.title[lang],
    farm: j.farm[lang],
    location: j.location[lang],
    description: j.description[lang],
    requirements: j.requirements[lang],
  }));
