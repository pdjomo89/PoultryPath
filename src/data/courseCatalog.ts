import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { COURSES, type Course } from './courses';
import { useCatalog } from './catalog';

/** Courses as edited in Admin, or the built-in list from courses.ts (see catalog.ts). Kept apart so pages that don't list courses don't download them. */
export function useCourses(): Course[] {
  const rows = useQuery(api.catalog.listCourses) as Course[] | undefined;
  return useCatalog('catalog:courses', rows, COURSES);
}
