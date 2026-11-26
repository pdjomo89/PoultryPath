/*
 * All built-in site content. It is split into files so each page downloads
 * only what it shows:
 *   services.ts  consulting services (Home, Services, Contact)
 *   courses.ts   training courses (Training)
 *   roadmap.ts   Start a Farm roadmap
 *   jobs.ts      sample job listings (Jobs)
 * Edit those files; this one only re-exports them.
 */
export * from './services';
export * from './courses';
export * from './roadmap';
export * from './jobs';
