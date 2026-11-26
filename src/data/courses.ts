import type { IconName } from './icons';
import { ANIMALS, FORMATS, LEVELS, TOPICS } from '../../convex/catalogRules';
import type { L } from '../i18n';

export { ANIMALS, FORMATS, LEVELS, TOPICS };

/*
 * Built-in training courses (shown until courses are edited in Admin), in English and French side by side. Text fields are `L` values
 * ({ en, fr }); pages pick the current language with `tx()` from useI18n().
 * Enum-like fields stay in English (used for filtering and stored values) and
 * are translated for display via src/i18n/messages.ts.
 */

/** Animals we train on. 'All animals' courses appear under every animal filter. */
export type Animal = (typeof ANIMALS)[number] | 'All animals';

/**
 * Non-animal course topics. They get their own filter tab on the Training page
 * and, unlike 'All animals' courses, don't appear under each animal's tab.
 */
export type Topic = (typeof TOPICS)[number];
export const isTopic = (value: string): value is Topic => (TOPICS as readonly string[]).includes(value);

/** Shown on the "Don't see your animal?" card — trained on request. */
export const OTHER_ANIMALS: L<string[]> = {
  en: ['snails', 'quail', 'turkeys', 'ducks', 'guinea fowl', 'grasscutter (cane rat)'],
  fr: ['d’escargots', 'de cailles', 'de dindes', 'de canards', 'de pintades', 'd’aulacodes'],
};

export type Level = (typeof LEVELS)[number];
export type Format = (typeof FORMATS)[number];

export interface Course {
  id: string;
  animal: Animal | Topic;
  level: Level;
  format: Format;
  title: L;
  duration: L;
  audience: L;
  description: L;
  modules: L<string[]>;
  /** Card illustration; defaults to the animal's icon (COURSE_ICONS). */
  icon?: IconName;
  /** Next start date, YYYY-MM-DD. Shown only while it's today or later. */
  nextIntake?: string;
  /** Price as shown to visitors, e.g. "25 000 FCFA". */
  price?: L;
}

/** Card illustration for each course category. Lucide has no pig, goat, sheep or cow icon, so these are the closest fits. */
export const COURSE_ICONS: Record<Animal | Topic, IconName> = {
  Poultry: 'Bird',
  Pigs: 'PiggyBank',
  Goats: 'PawPrint',
  Rabbits: 'Rabbit',
  Sheep: 'PawPrint',
  Cattle: 'Milk',
  Fish: 'Fish',
  Bees: 'Hexagon',
  'All animals': 'PawPrint',
  'Equipment & crops': 'Sprout',
};

const weeks = (n: number): L => ({ en: `${n} week${n > 1 ? 's' : ''}`, fr: `${n} semaine${n > 1 ? 's' : ''}` });
const days = (n: number): L => ({ en: `${n} days`, fr: `${n} jours` });

export const COURSES: Course[] = [
  {
    id: 'intro',
    animal: 'Poultry',
    level: 'Beginner',
    format: 'Hybrid',
    title: { en: 'Poultry Farming Foundations', fr: 'Les bases de l’aviculture' },
    duration: weeks(4),
    audience: { en: 'New entrepreneurs & career changers', fr: 'Nouveaux entrepreneurs et personnes en reconversion' },
    description: {
      en: 'Everything you need to understand before buying your first birds.',
      fr: 'Tout ce qu’il faut savoir avant d’acheter vos premières volailles.',
    },
    modules: {
      en: ['Broilers vs layers vs dual-purpose', 'Housing & equipment basics', 'Brooding day-old chicks', 'Costs and first budget'],
      fr: ['Chair, ponte ou mixte', 'Bases du logement et des équipements', 'Démarrage des poussins d’un jour', 'Coûts et premier budget'],
    },
  },
  {
    id: 'broiler',
    animal: 'Poultry',
    level: 'Intermediate',
    format: 'On-farm',
    title: { en: 'Broiler Production Masterclass', fr: 'Masterclass poulets de chair' },
    duration: weeks(2),
    audience: { en: 'Farm owners & supervisors', fr: 'Éleveurs et chefs d’équipe' },
    description: {
      en: 'Grow birds to target weight faster with lower feed cost and mortality.',
      fr: 'Atteignez plus vite le poids cible, avec moins d’aliment et moins de mortalité.',
    },
    modules: {
      en: ['Feed conversion ratio (FCR)', 'Lighting & ventilation', 'Disease prevention', 'Harvest & marketing'],
      fr: ['Indice de consommation (IC)', 'Éclairage et ventilation', 'Prévention des maladies', 'Enlèvement et commercialisation'],
    },
  },
  {
    id: 'layer',
    animal: 'Poultry',
    level: 'Intermediate',
    format: 'Hybrid',
    title: { en: 'Layer & Egg Production', fr: 'Poules pondeuses et production d’œufs' },
    duration: weeks(3),
    audience: { en: 'Farm owners & supervisors', fr: 'Éleveurs et chefs d’équipe' },
    description: {
      en: 'Maximise hen-day production and egg quality across the laying cycle.',
      fr: 'Optimisez le taux de ponte et la qualité des œufs tout au long du cycle.',
    },
    modules: {
      en: ['Pullet rearing', 'Lay-rate management', 'Egg handling & grading', 'Spent-hen planning'],
      fr: ['Élevage des poulettes', 'Pilotage du taux de ponte', 'Manipulation et calibrage des œufs', 'Gestion des poules de réforme'],
    },
  },
  {
    id: 'attendant',
    animal: 'Poultry',
    level: 'Beginner',
    format: 'On-farm',
    title: { en: 'Farm Attendant Certificate', fr: 'Certificat d’ouvrier avicole' },
    duration: days(10),
    audience: { en: 'Job seekers with no experience', fr: 'Chercheurs d’emploi sans expérience' },
    description: {
      en: 'Job-ready skills for daily farm work — graduates join our placement pool.',
      fr: 'Des compétences opérationnelles pour le travail quotidien — les diplômés rejoignent notre vivier de placement.',
    },
    modules: {
      en: ['Daily routines & hygiene', 'Feeding & watering', 'Spotting sick birds', 'Record keeping'],
      fr: ['Routines quotidiennes et hygiène', 'Alimentation et abreuvement', 'Repérer les oiseaux malades', 'Tenue des registres'],
    },
  },
  {
    id: 'biosecurity',
    animal: 'Poultry',
    level: 'Advanced',
    format: 'Online',
    title: { en: 'Biosecurity & Flock Health', fr: 'Biosécurité et santé du troupeau' },
    duration: weeks(2),
    audience: { en: 'Managers & veterinary assistants', fr: 'Responsables et auxiliaires vétérinaires' },
    description: {
      en: 'Protect your investment with disease control protocols that actually get followed.',
      fr: 'Protégez votre investissement avec des protocoles sanitaires réellement appliqués.',
    },
    modules: {
      en: ['Vaccination schedules', 'Outbreak response', 'Visitor & vehicle control', 'Audit checklists'],
      fr: ['Programmes de vaccination', 'Réponse aux foyers de maladie', 'Contrôle des visiteurs et véhicules', 'Listes de contrôle d’audit'],
    },
  },
  {
    id: 'business',
    animal: 'All animals',
    level: 'Intermediate',
    format: 'Online',
    title: { en: 'Livestock Business & Finance', fr: 'Gestion et finances de l’élevage' },
    duration: weeks(3),
    audience: { en: 'Owners & investors', fr: 'Exploitants et investisseurs' },
    description: {
      en: 'Build budgets, read your numbers and present your farm to lenders.',
      fr: 'Construisez vos budgets, lisez vos chiffres et présentez votre ferme aux financeurs.',
    },
    modules: {
      en: ['Cost of production', 'Pricing & break-even', 'Cash-flow planning', 'Pitching to lenders'],
      fr: ['Coût de production', 'Prix et seuil de rentabilité', 'Plan de trésorerie', 'Convaincre les financeurs'],
    },
  },
  {
    id: 'pigs',
    animal: 'Pigs',
    level: 'Beginner',
    format: 'Hybrid',
    title: { en: 'Pig Farming Essentials', fr: 'L’essentiel de l’élevage porcin' },
    duration: weeks(3),
    audience: { en: 'New and small-scale pig farmers', fr: 'Éleveurs de porcs débutants ou à petite échelle' },
    description: {
      en: 'Set up and run a profitable piggery, from sow to market weight.',
      fr: 'Créez et gérez une porcherie rentable, de la truie jusqu’au porc charcutier.',
    },
    modules: {
      en: ['Breeds, pens & farrowing housing', 'Feeding from weaning to finishing', 'Breeding & farrowing management', 'Biosecurity, African swine fever & deworming'],
      fr: ['Races, loges et maternité', 'Alimentation du sevrage à la finition', 'Reproduction et gestion des mises bas', 'Biosécurité, peste porcine africaine et déparasitage'],
    },
  },
  {
    id: 'goats',
    animal: 'Goats',
    level: 'Beginner',
    format: 'On-farm',
    title: { en: 'Goat Farming for Meat & Milk', fr: 'Élevage caprin : viande et lait' },
    duration: weeks(2),
    audience: { en: 'Beginners & smallholders', fr: 'Débutants et petits exploitants' },
    description: {
      en: 'Raise healthy meat or dairy goats on pasture, browse or in zero-grazing units.',
      fr: 'Élevez des chèvres à viande ou laitières en bonne santé, au pâturage ou en stabulation.',
    },
    modules: {
      en: ['Choosing meat vs dairy breeds', 'Housing, pasture & feeding', 'Kidding & kid care', 'Hoof care, deworming & PPR vaccination'],
      fr: ['Choisir entre races à viande et laitières', 'Logement, pâturage et alimentation', 'Mises bas et soins aux chevreaux', 'Parage, déparasitage et vaccination contre la PPR'],
    },
  },
  {
    id: 'rabbits',
    animal: 'Rabbits',
    level: 'Beginner',
    format: 'Hybrid',
    title: { en: 'Rabbit Farming', fr: 'Cuniculture (élevage de lapins)' },
    duration: days(10),
    audience: { en: 'Beginners, youth & backyard farmers', fr: 'Débutants, jeunes et petits éleveurs familiaux' },
    description: {
      en: 'A low-cost, fast-return enterprise — ideal if you have little space or capital.',
      fr: 'Une activité peu coûteuse et vite rentable — idéale avec peu d’espace ou de capital.',
    },
    modules: {
      en: ['Hutch design & hygiene', 'Breeding cycles & record keeping', 'Pellets, forage & water', 'Disease prevention & selling rabbit meat'],
      fr: ['Conception des clapiers et hygiène', 'Cycles de reproduction et registres', 'Granulés, fourrage et eau', 'Prévention des maladies et vente de la viande'],
    },
  },
  {
    id: 'sheep',
    animal: 'Sheep',
    level: 'Intermediate',
    format: 'On-farm',
    title: { en: 'Sheep Production', fr: 'Élevage ovin' },
    duration: weeks(2),
    audience: { en: 'Farm owners & herders', fr: 'Éleveurs et bergers' },
    description: {
      en: 'Grow a productive flock with better lambing rates and market-ready rams.',
      fr: 'Développez un troupeau productif, avec de meilleurs taux d’agnelage et des béliers prêts pour la vente.',
    },
    modules: {
      en: ['Flock planning & breed selection', 'Lambing & lamb survival', 'Grazing & supplementary feeding', 'Parasite control & fattening for festive markets'],
      fr: ['Planification du troupeau et choix des races', 'Agnelage et survie des agneaux', 'Pâturage et complémentation', 'Lutte antiparasitaire et embouche pour les fêtes'],
    },
  },
  {
    id: 'cattle',
    animal: 'Cattle',
    level: 'Intermediate',
    format: 'Hybrid',
    title: { en: 'Dairy & Beef Cattle Management', fr: 'Élevage bovin : lait et viande' },
    duration: weeks(4),
    audience: { en: 'Farm owners & herd managers', fr: 'Éleveurs et responsables de troupeau' },
    description: {
      en: 'Improve milk yield, weight gain and herd health on small and commercial farms.',
      fr: 'Améliorez la production laitière, le gain de poids et la santé du troupeau, en petite ou grande exploitation.',
    },
    modules: {
      en: ['Breed selection for milk or beef', 'Forage, silage & ration planning', 'Milking hygiene & milk handling', 'Breeding, AI basics & herd health'],
      fr: ['Choix des races laitières ou à viande', 'Fourrage, ensilage et rationnement', 'Hygiène de traite et manipulation du lait', 'Reproduction, bases de l’insémination et santé du troupeau'],
    },
  },
  {
    id: 'fish',
    animal: 'Fish',
    level: 'Beginner',
    format: 'Hybrid',
    title: { en: 'Fish Farming: Catfish & Tilapia', fr: 'Pisciculture : silure et tilapia' },
    duration: weeks(3),
    audience: { en: 'Beginners & landowners with water access', fr: 'Débutants et propriétaires ayant accès à l’eau' },
    description: {
      en: 'Start a pond or tank fish farm and harvest your first batch with confidence.',
      fr: 'Lancez votre élevage en étang ou en bac et réussissez votre première récolte.',
    },
    modules: {
      en: ['Pond & tank construction', 'Water quality management', 'Fingerlings, stocking & feeding', 'Harvesting, smoking & marketing'],
      fr: ['Construction d’étangs et de bacs', 'Gestion de la qualité de l’eau', 'Alevins, empoissonnement et alimentation', 'Récolte, fumage et commercialisation'],
    },
  },
  {
    id: 'bees',
    animal: 'Bees',
    level: 'Beginner',
    format: 'On-farm',
    title: { en: 'Beekeeping & Honey Production', fr: 'Apiculture et production de miel' },
    duration: weeks(1),
    audience: { en: 'Anyone — great as a side income', fr: 'Tout public — idéal comme revenu complémentaire' },
    description: {
      en: 'Keep healthy colonies and harvest, process and sell quality honey and wax.',
      fr: 'Entretenez des colonies saines et récoltez, transformez et vendez un miel et une cire de qualité.',
    },
    modules: {
      en: ['Hive types & apiary siting', 'Colony inspection & management', 'Honey harvesting & processing', 'Pests, diseases & safe handling'],
      fr: ['Types de ruches et emplacement du rucher', 'Visite et conduite des colonies', 'Récolte et transformation du miel', 'Nuisibles, maladies et manipulation en sécurité'],
    },
  },
  {
    id: 'equipment',
    animal: 'Equipment & crops',
    icon: 'Tractor',
    level: 'Beginner',
    format: 'On-farm',
    title: { en: 'Farm Equipment Operation & Maintenance', fr: 'Utilisation et entretien du matériel agricole' },
    duration: weeks(2),
    audience: { en: 'Farm owners, managers & technicians', fr: 'Exploitants, chefs d’exploitation et techniciens' },
    description: {
      en: 'Choose the right equipment, keep it running and avoid costly breakdowns.',
      fr: 'Choisissez le bon matériel, gardez-le en état de marche et évitez les pannes coûteuses.',
    },
    modules: {
      en: ['Choosing & sizing equipment', 'Feeders, drinkers, incubators & ventilation', 'Preventive maintenance & simple repairs', 'Equipment inventory & replacement planning'],
      fr: ['Choisir et dimensionner son matériel', 'Mangeoires, abreuvoirs, couveuses et ventilation', 'Entretien préventif et réparations simples', 'Inventaire et renouvellement du matériel'],
    },
  },
  {
    id: 'agriculture',
    animal: 'Equipment & crops',
    icon: 'Sprout',
    level: 'Beginner',
    format: 'Hybrid',
    title: { en: 'Crop Production for Livestock Farmers', fr: 'Production végétale pour éleveurs' },
    duration: weeks(4),
    audience: { en: 'Farmers adding crops to their farm', fr: 'Éleveurs qui souhaitent se lancer dans les cultures' },
    description: {
      en: 'Grow feed, vegetables and cash crops alongside your animals to cut costs and add income.',
      fr: 'Cultivez fourrage, légumes et cultures de rente aux côtés de vos animaux pour réduire vos coûts et diversifier vos revenus.',
    },
    modules: {
      en: ['Soil testing & land preparation', 'Feed crops: maize, soybean & forage', 'Vegetables & cash crops', 'Composting manure & integrated crop-livestock systems', 'Irrigation, pests & diseases'],
      fr: ['Analyse des sols et préparation des terres', 'Cultures fourragères : maïs, soja et fourrage', 'Maraîchage et cultures de rente', 'Compostage du fumier et systèmes agriculture-élevage intégrés', 'Irrigation, ravageurs et maladies'],
    },
  },
  {
    id: 'feedmill',
    animal: 'Equipment & crops',
    icon: 'Wheat',
    level: 'Intermediate',
    format: 'Hybrid',
    title: { en: 'Feed Milling & Ration Formulation (Provenderie)', fr: 'Provenderie et formulation des aliments' },
    duration: weeks(3),
    audience: { en: 'Farm owners & feed mill entrepreneurs', fr: 'Éleveurs et créateurs de provenderie' },
    description: {
      en: 'Make balanced, low-cost feed for your own animals — or run a feed mill business.',
      fr: 'Fabriquez un aliment équilibré et économique pour vos animaux — ou gérez votre propre provenderie.',
    },
    modules: {
      en: ['Nutrient needs of poultry, pigs, fish, rabbits & ruminants', 'Ration formulation & least-cost feeds', 'Grinders, mixers & pelletisers', 'Raw material storage & quality control', 'Bagging, branding & selling feed'],
      fr: ['Besoins nutritionnels des volailles, porcs, poissons, lapins et ruminants', 'Formulation des rations et aliments à moindre coût', 'Broyeurs, mélangeurs et granulateurs', 'Stockage des matières premières et contrôle qualité', 'Ensachage, marque et vente de l’aliment'],
    },
  },
];
