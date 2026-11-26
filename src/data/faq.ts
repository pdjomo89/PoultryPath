import type { L } from '../i18n';

/**
 * Questions on the FAQ page (/faq), in English and French. Answers are plain
 * text; `link` adds a button under the answer. Add, remove or reorder freely.
 */
export interface Faq {
  q: L;
  a: L;
  link?: { to: string; label: L };
}

export const FAQS: Faq[] = [
  {
    q: { en: 'How do I get started?', fr: 'Comment commencer ?' },
    a: {
      en: 'Book a free 30-minute discovery call using the consultation form, or message us on WhatsApp. A consultant replies within one working day to arrange the call, where we look at your goals, budget and location.',
      fr: 'Réservez un appel découverte gratuit de 30 minutes via le formulaire de consultation, ou écrivez-nous sur WhatsApp. Un consultant répond sous un jour ouvré pour organiser l’appel, au cours duquel nous étudions vos objectifs, votre budget et votre site.',
    },
    link: { to: '/contact', label: { en: 'Book a consultation', fr: 'Prendre rendez-vous' } },
  },
  {
    q: { en: 'Is the first consultation free?', fr: 'La première consultation est-elle gratuite ?' },
    a: {
      en: 'Yes. The discovery call is free. Afterwards you receive a proposal tailored to your farm, with no obligation to go ahead.',
      fr: 'Oui. L’appel découverte est gratuit. Vous recevez ensuite une proposition adaptée à votre exploitation, sans aucune obligation.',
    },
  },
  {
    q: { en: 'I have no farming experience. Can you still help?', fr: 'Je n’ai aucune expérience agricole. Pouvez-vous m’aider ?' },
    a: {
      en: 'Absolutely — many of our clients are starting from zero. Our beginner courses need no experience, and the free 12-week launch roadmap takes you step by step from idea to first sale.',
      fr: 'Bien sûr — beaucoup de nos clients partent de zéro. Nos formations pour débutants ne demandent aucune expérience, et la feuille de route gratuite de 12 semaines vous guide pas à pas de l’idée à la première vente.',
    },
    link: { to: '/start-a-farm', label: { en: 'See the roadmap', fr: 'Voir la feuille de route' } },
  },
  {
    q: { en: 'Which animals do you work with?', fr: 'Avec quels animaux travaillez-vous ?' },
    a: {
      en: 'Poultry, pigs, goats, rabbits, sheep, cattle, fish and bees. We also train on other animals on request, such as snails, quail, turkeys, ducks, guinea fowl and grasscutter.',
      fr: 'Volailles, porcs, chèvres, lapins, moutons, bovins, poissons et abeilles. Nous formons aussi sur d’autres animaux à la demande : escargots, cailles, dindes, canards, pintades, aulacodes…',
    },
  },
  {
    q: { en: 'Do you also help with equipment, crops and animal feed?', fr: 'Aidez-vous aussi pour le matériel, les cultures et l’aliment ?' },
    a: {
      en: 'Yes. We help you choose, install and maintain farm equipment, grow feed and cash crops alongside your animals, and set up your own feed mill (provenderie) to make balanced feed and cut your biggest cost.',
      fr: 'Oui. Nous vous aidons à choisir, installer et entretenir votre matériel, à cultiver fourrage et cultures de rente à côté de votre élevage, et à monter votre propre provenderie pour fabriquer un aliment équilibré et réduire votre premier poste de dépense.',
    },
    link: { to: '/services', label: { en: 'All services', fr: 'Tous les services' } },
  },
  {
    q: { en: 'How do the training courses work?', fr: 'Comment se déroulent les formations ?' },
    a: {
      en: 'Courses run online, on a partner farm, or as a mix of both. Register your interest on the Training page and we contact you with the next dates. Participants receive a certificate of completion.',
      fr: 'Les formations ont lieu en ligne, dans une ferme partenaire, ou en formule mixte. Inscrivez-vous sur la page Formations et nous vous contacterons avec les prochaines dates. Les participants reçoivent un certificat de fin de formation.',
    },
    link: { to: '/training', label: { en: 'Browse courses', fr: 'Voir les formations' } },
  },
  {
    q: { en: 'I need farm staff — or I’m looking for farm work. Can you help?', fr: 'Je cherche du personnel — ou un emploi agricole. Pouvez-vous m’aider ?' },
    a: {
      en: 'Yes. Farms can post a vacancy on our jobs board for free and reach both experienced workers and trained beginners. Job seekers can apply online, with or without experience; our trainees join a placement pool.',
      fr: 'Oui. Les fermes peuvent publier gratuitement une offre sur notre site et toucher aussi bien des ouvriers expérimentés que des débutants formés. Les candidats postulent en ligne, avec ou sans expérience ; nos stagiaires rejoignent un vivier de placement.',
    },
    link: { to: '/careers', label: { en: 'Visit the jobs board', fr: 'Voir les offres' } },
  },
  {
    q: { en: 'How accurate is the profit calculator?', fr: 'Le calculateur de rentabilité est-il fiable ?' },
    a: {
      en: 'It gives an estimate. The default figures are only examples — enter prices from your own local suppliers and buyers for a realistic result. For a full business plan with cash flow and financing, ask for a profitability review.',
      fr: 'Il donne une estimation. Les valeurs par défaut ne sont que des exemples — saisissez les prix de vos propres fournisseurs et acheteurs pour un résultat réaliste. Pour un business plan complet avec trésorerie et financement, demandez une analyse de rentabilité.',
    },
    link: { to: '/calculator', label: { en: 'Open the calculator', fr: 'Ouvrir le calculateur' } },
  },
  {
    q: { en: 'Where are you based, and can we talk in French?', fr: 'Où êtes-vous basés, et peut-on échanger en anglais ?' },
    a: {
      en: 'We’re based in Douala, Cameroon. We work in English and French — write to us in whichever you prefer and we’ll reply in the same language.',
      fr: 'Nous sommes basés à Douala, au Cameroun. Nous travaillons en français et en anglais — écrivez-nous dans la langue de votre choix et nous vous répondrons dans la même langue.',
    },
  },
];
