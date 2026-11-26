import { useEffect, useMemo } from 'react';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { COURSES, SERVICES, type Course, type Service } from './content';
import { load, save } from '../lib/storage';

/*
 * Services and courses as edited in Admin. Until someone starts editing (the
 * database tables are empty) the built-in lists in content.ts are used.
 *
 * The last list from the database is kept in the browser, so returning
 * visitors see the current version straight away instead of the built-in one
 * flashing up first while the database answers.
 */

function useCatalog<T>(key: string, rows: T[] | undefined, builtIn: T[]): T[] {
  const cached = useMemo(() => load<T[] | null>(key, null), [key]);
  useEffect(() => {
    if (rows) save(key, rows.length ? rows : null);
  }, [key, rows]);
  if (rows) return rows.length ? rows : builtIn;
  return cached ?? builtIn;
}

export function useServices(): Service[] {
  const rows = useQuery(api.catalog.listServices) as Service[] | undefined;
  return useCatalog('catalog:services', rows, SERVICES);
}

export function useCourses(): Course[] {
  const rows = useQuery(api.catalog.listCourses) as Course[] | undefined;
  return useCatalog('catalog:courses', rows, COURSES);
}
