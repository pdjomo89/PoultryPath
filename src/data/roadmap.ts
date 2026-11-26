import type { L } from '../i18n';

/*
 * The 12-week Start a Farm roadmap, in English and French side by side. Text fields are `L` values
 * ({ en, fr }); pages pick the current language with `tx()` from useI18n().
 * Enum-like fields stay in English (used for filtering and stored values) and
 * are translated for display via src/i18n/messages.ts.
 */

export interface RoadmapStep {
  id: string;
  title: L;
  timeframe: L;
  description: L;
  tasks: L<string[]>;
}

export const ROADMAP: RoadmapStep[] = [
  {
    id: 'research',
    title: { en: 'Research & choose your model', fr: 'S’informer et choisir son modèle' },
    timeframe: { en: 'Weeks 1–2', fr: 'Semaines 1 à 2' },
    description: {
      en: 'Decide what you will produce and for whom before spending money.',
      fr: 'Décidez de ce que vous allez produire, et pour qui, avant de dépenser.',
    },
    tasks: {
      en: [
        'Choose your animal and model (e.g. broilers, layers, pigs, goats)',
        'Identify buyers (markets, hotels, retailers, processors)',
        'Visit at least two working farms',
        'Check local prices for young stock, feed and products',
      ],
      fr: [
        'Choisir son animal et son modèle (ex. poulets de chair, pondeuses, porcs, chèvres)',
        'Identifier les acheteurs (marchés, hôtels, commerçants, transformateurs)',
        'Visiter au moins deux fermes en activité',
        'Relever les prix locaux des jeunes animaux, de l’aliment et des produits',
      ],
    },
  },
  {
    id: 'plan',
    title: { en: 'Business plan & budget', fr: 'Business plan et budget' },
    timeframe: { en: 'Weeks 2–4', fr: 'Semaines 2 à 4' },
    description: {
      en: 'Put your numbers on paper — this is what lenders and partners will ask for.',
      fr: 'Mettez vos chiffres sur papier — c’est ce que demanderont banques et partenaires.',
    },
    tasks: {
      en: [
        'Estimate start-up costs (housing, equipment, first animals)',
        'Estimate profitability (poultry calculator, or with a consultant)',
        'Plan working capital for at least 2 cycles',
        'Identify funding: savings, loans, grants, partners',
      ],
      fr: [
        'Estimer les coûts de démarrage (bâtiments, équipements, premiers animaux)',
        'Estimer la rentabilité (calculateur avicole ou avec un consultant)',
        'Prévoir un fonds de roulement pour au moins 2 cycles',
        'Trouver le financement : épargne, prêts, subventions, partenaires',
      ],
    },
  },
  {
    id: 'site',
    title: { en: 'Site, permits & housing', fr: 'Site, autorisations et bâtiments' },
    timeframe: { en: 'Weeks 4–10', fr: 'Semaines 4 à 10' },
    description: {
      en: 'Secure a suitable location and build housing designed for your climate.',
      fr: 'Trouvez un emplacement adapté et construisez des bâtiments conçus pour votre climat.',
    },
    tasks: {
      en: [
        'Select a site with water, road access and good drainage',
        'Obtain required permits and registrations',
        'Build or adapt housing suited to your animals and climate',
        'Install feeders, drinkers and any brooding or farrowing equipment',
      ],
      fr: [
        'Choisir un site avec de l’eau, un accès routier et un bon drainage',
        'Obtenir les autorisations et enregistrements nécessaires',
        'Construire ou adapter des bâtiments adaptés à vos animaux et au climat',
        'Installer mangeoires, abreuvoirs et équipements de démarrage ou de maternité',
      ],
    },
  },
  {
    id: 'people',
    title: { en: 'Team & training', fr: 'Équipe et formation' },
    timeframe: { en: 'Weeks 8–10', fr: 'Semaines 8 à 10' },
    description: {
      en: 'Hire and train the people who will care for your animals every day.',
      fr: 'Recrutez et formez les personnes qui s’occuperont de vos animaux au quotidien.',
    },
    tasks: {
      en: [
        'Define roles: manager, attendants, security',
        'Recruit through the PoultryPath jobs board',
        'Complete a beginner course for your animal',
        'Write daily & weekly routine checklists',
      ],
      fr: [
        'Définir les rôles : responsable, ouvriers, gardiennage',
        'Recruter via le site d’emploi PoultryPath',
        'Suivre une formation pour débutants sur votre animal',
        'Rédiger les listes de tâches quotidiennes et hebdomadaires',
      ],
    },
  },
  {
    id: 'stock',
    title: { en: 'Source animals & inputs', fr: 'Acheter les animaux et les intrants' },
    timeframe: { en: 'Weeks 10–11', fr: 'Semaines 10 à 11' },
    description: {
      en: 'Buy healthy young stock and feed from trusted suppliers.',
      fr: 'Achetez des jeunes animaux sains et de l’aliment auprès de fournisseurs de confiance.',
    },
    tasks: {
      en: [
        'Book chicks, piglets, kids or fingerlings from certified breeders',
        'Arrange a reliable feed supplier',
        'Stock vaccines and a basic medicine kit',
        'Clean, disinfect and prepare housing before arrival',
      ],
      fr: [
        'Réserver poussins, porcelets, chevreaux ou alevins auprès d’éleveurs certifiés',
        'Trouver un fournisseur d’aliment fiable',
        'Constituer un stock de vaccins et une trousse de soins',
        'Nettoyer, désinfecter et préparer les bâtiments avant l’arrivée',
      ],
    },
  },
  {
    id: 'operate',
    title: { en: 'Launch, record & sell', fr: 'Lancer, enregistrer et vendre' },
    timeframe: { en: 'Week 12 onward', fr: 'À partir de la semaine 12' },
    description: {
      en: 'Raise your first batch, track everything and close your first sales.',
      fr: 'Élevez votre premier lot, suivez tout et concluez vos premières ventes.',
    },
    tasks: {
      en: [
        'Record feed, mortality and weight daily',
        'Follow the vaccination schedule',
        'Confirm buyers before your first sales',
        'Review results and improve for the next cycle',
      ],
      fr: [
        'Noter chaque jour l’aliment, la mortalité et le poids',
        'Suivre le programme de vaccination',
        'Confirmer les acheteurs avant les premières ventes',
        'Analyser les résultats et s’améliorer pour le cycle suivant',
      ],
    },
  },
];
