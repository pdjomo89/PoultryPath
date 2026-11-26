import type { IconName } from './icons';
import type { L } from '../i18n';

/*
 * Built-in consulting services (shown until services are edited in Admin), in English and French side by side. Text fields are `L` values
 * ({ en, fr }); pages pick the current language with `tx()` from useI18n().
 * Enum-like fields stay in English (used for filtering and stored values) and
 * are translated for display via src/i18n/messages.ts.
 */

export interface Service {
  id: string;
  icon: IconName;
  title: L;
  summary: L;
  features: L<string[]>;
  link: string;
  linkLabel: L;
}

export const SERVICES: Service[] = [
  {
    id: 'startup',
    icon: 'Lightbulb',
    title: { en: 'Business Start-Up Consulting', fr: 'Conseil à la création d’entreprise' },
    summary: {
      en: 'Turn your idea into a bankable livestock business with a clear plan, the right site and a realistic budget.',
      fr: 'Transformez votre idée en un élevage finançable, avec un plan clair, le bon site et un budget réaliste.',
    },
    features: {
      en: [
        'Feasibility study & market assessment',
        'Business plan and financial projections',
        'Site selection, housing & equipment design',
        'Licensing, permits and biosecurity setup',
      ],
      fr: [
        'Étude de faisabilité et analyse de marché',
        'Business plan et prévisions financières',
        'Choix du site, conception des bâtiments et équipements',
        'Licences, autorisations et mise en place de la biosécurité',
      ],
    },
    link: '/start-a-farm',
    linkLabel: { en: 'See the start-up roadmap', fr: 'Voir la feuille de route' },
  },
  {
    id: 'management',
    icon: 'ClipboardList',
    title: { en: 'Farm Management', fr: 'Gestion d’exploitation' },
    summary: {
      en: 'Hands-on support to run healthy, efficient flocks and herds — from young stock to market.',
      fr: 'Un accompagnement concret pour des troupeaux sains et performants — des jeunes animaux jusqu’à la vente.',
    },
    features: {
      en: [
        'Animal health, vaccination & biosecurity plans',
        'Feed formulation and feed-efficiency optimisation',
        'Record keeping and production dashboards',
        'Routine farm audits and troubleshooting',
      ],
      fr: [
        'Plans de santé animale, de vaccination et de biosécurité',
        'Formulation des rations et optimisation de l’efficacité alimentaire',
        'Tenue des registres et tableaux de bord de production',
        'Audits réguliers et résolution de problèmes',
      ],
    },
    link: '/contact?service=management',
    linkLabel: { en: 'Request a farm visit', fr: 'Demander une visite' },
  },
  {
    id: 'equipment',
    icon: 'Tractor',
    title: { en: 'Farming Equipment Management', fr: 'Gestion du matériel agricole' },
    summary: {
      en: 'Choose, maintain and get the most out of your farm equipment — from feeders and incubators to tractors.',
      fr: 'Choisissez, entretenez et rentabilisez votre matériel — des mangeoires et couveuses jusqu’aux tracteurs.',
    },
    features: {
      en: [
        'Equipment needs assessment & sourcing',
        'Installation of feeders, drinkers, incubators & cooling',
        'Preventive maintenance schedules and repairs',
        'Equipment inventory, lifespan & replacement planning',
      ],
      fr: [
        'Évaluation des besoins et approvisionnement en matériel',
        'Installation de mangeoires, abreuvoirs, couveuses et ventilation',
        'Plans d’entretien préventif et réparations',
        'Inventaire, durée de vie et renouvellement du matériel',
      ],
    },
    link: '/contact?service=equipment',
    linkLabel: { en: 'Get equipment advice', fr: 'Demander un conseil matériel' },
  },
  {
    id: 'agriculture',
    icon: 'Sprout',
    title: { en: 'Agriculture & Crop Production', fr: 'Agriculture et production végétale' },
    summary: {
      en: 'Grow crops alongside your livestock — feed crops, vegetables and cash crops that cut costs and add income.',
      fr: 'Cultivez aux côtés de votre élevage — cultures fourragères, maraîchage et cultures de rente pour réduire vos coûts et diversifier vos revenus.',
    },
    features: {
      en: [
        'Soil testing, land preparation & crop planning',
        'Feed crops (maize, soybean, forage) for your animals',
        'Vegetable and cash-crop production',
        'Manure composting & integrated crop-livestock systems',
        'Irrigation, pest and disease management',
      ],
      fr: [
        'Analyse des sols, préparation des terres et plan de culture',
        'Cultures fourragères (maïs, soja, fourrage) pour vos animaux',
        'Production maraîchère et cultures de rente',
        'Compostage du fumier et systèmes agriculture-élevage intégrés',
        'Irrigation, lutte contre les ravageurs et les maladies',
      ],
    },
    link: '/contact?service=agriculture',
    linkLabel: { en: 'Plan your crops', fr: 'Planifier vos cultures' },
  },
  {
    id: 'feedmill',
    icon: 'Wheat',
    title: { en: 'Feed Mill (Provenderie)', fr: 'Provenderie' },
    summary: {
      en: 'Make your own quality animal feed — or set up a feed mill business — and take control of your biggest cost.',
      fr: 'Fabriquez vous-même un aliment de qualité — ou lancez votre provenderie — et maîtrisez votre premier poste de dépense.',
    },
    features: {
      en: [
        'Feed mill design, sizing & equipment (grinders, mixers, pelletisers)',
        'Balanced rations for poultry, pigs, fish, rabbits & ruminants',
        'Raw material sourcing, storage & quality control',
        'Staff training on milling, hygiene & safety',
        'Bagging, branding and selling your feed',
      ],
      fr: [
        'Conception, dimensionnement et équipement de la provenderie (broyeurs, mélangeurs, granulateurs)',
        'Rations équilibrées pour volailles, porcs, poissons, lapins et ruminants',
        'Approvisionnement en matières premières, stockage et contrôle qualité',
        'Formation du personnel à la fabrication, l’hygiène et la sécurité',
        'Ensachage, marque et commercialisation de votre aliment',
      ],
    },
    link: '/contact?service=feedmill',
    linkLabel: { en: 'Plan your feed mill', fr: 'Planifier votre provenderie' },
  },
  {
    id: 'training',
    icon: 'GraduationCap',
    title: { en: 'Training & Mentorship', fr: 'Formation et accompagnement' },
    summary: {
      en: 'Practical courses in poultry, pigs, goats, rabbits and many more animals — for beginners, farm workers and managers.',
      fr: 'Des formations pratiques en volailles, porcs, chèvres, lapins et bien d’autres animaux — pour débutants, ouvriers et responsables.',
    },
    features: {
      en: [
        'Courses in poultry, pigs, goats, rabbits, sheep, cattle, fish & bees',
        'Beginner-friendly — no experience needed',
        'Hands-on farm attachments',
        'Farm manager leadership programme',
        'Certificates of completion',
      ],
      fr: [
        'Formations en volailles, porcs, chèvres, lapins, moutons, bovins, poissons et abeilles',
        'Accessibles aux débutants — aucune expérience requise',
        'Stages pratiques en ferme',
        'Programme de leadership pour chefs d’exploitation',
        'Certificats de fin de formation',
      ],
    },
    link: '/training',
    linkLabel: { en: 'Browse courses', fr: 'Voir les formations' },
  },
  {
    id: 'hiring',
    icon: 'Users',
    title: { en: 'Hiring & Workforce', fr: 'Recrutement et main-d’œuvre' },
    summary: {
      en: 'We connect farms with reliable people — experienced hands and motivated newcomers we train for you.',
      fr: 'Nous mettons les fermes en relation avec du personnel fiable — des travailleurs expérimentés et des débutants motivés que nous formons pour vous.',
    },
    features: {
      en: [
        'Recruitment of farm managers & attendants',
        'No-experience trainee placement programme',
        'Skills screening and onboarding',
        'Staff performance & retention advice',
      ],
      fr: [
        'Recrutement de chefs d’exploitation et d’ouvriers agricoles',
        'Programme de placement de stagiaires sans expérience',
        'Évaluation des compétences et intégration',
        'Conseils en performance et fidélisation du personnel',
      ],
    },
    link: '/careers',
    linkLabel: { en: 'Visit the jobs board', fr: 'Voir les offres d’emploi' },
  },
  {
    id: 'profitability',
    icon: 'TrendingUp',
    title: { en: 'Profitability Planning', fr: 'Planification de la rentabilité' },
    summary: {
      en: 'Know your numbers. We help you cut costs, price right and grow margins cycle after cycle.',
      fr: 'Maîtrisez vos chiffres. Nous vous aidons à réduire vos coûts, à bien fixer vos prix et à améliorer vos marges, cycle après cycle.',
    },
    features: {
      en: [
        'Cost-of-production analysis',
        'Break-even and pricing strategy',
        'Market linkages & off-take agreements',
        'Financing and investor readiness',
      ],
      fr: [
        'Analyse des coûts de production',
        'Seuil de rentabilité et stratégie de prix',
        'Accès aux marchés et contrats d’achat',
        'Financement et préparation aux investisseurs',
      ],
    },
    link: '/calculator',
    linkLabel: { en: 'Try the profit calculator', fr: 'Essayer le calculateur' },
  },
  {
    id: 'investors',
    icon: 'Briefcase',
    title: { en: 'Investor & Expansion Advisory', fr: 'Conseil aux investisseurs et croissance' },
    summary: {
      en: 'Scaling up or investing in livestock? Get independent due diligence and an expansion blueprint.',
      fr: 'Vous agrandissez votre élevage ou investissez dans le secteur ? Obtenez un audit indépendant et un plan de développement.',
    },
    features: {
      en: [
        'Farm valuation & due diligence',
        'Expansion and automation planning',
        'Hatchery, breeding & feed mill integration',
        'Value-addition (processing, dairy, packaging)',
      ],
      fr: [
        'Évaluation d’exploitation et audit préalable',
        'Plans d’extension et d’automatisation',
        'Intégration couvoir, reproduction et provenderie',
        'Valorisation (transformation, laiterie, conditionnement)',
      ],
    },
    link: '/contact?service=investors',
    linkLabel: { en: 'Talk to an advisor', fr: 'Parler à un conseiller' },
  },
];
