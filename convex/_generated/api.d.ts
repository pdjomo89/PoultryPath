/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as catalog from "../catalog.js";
import type * as catalogRules from "../catalogRules.js";
import type * as crons from "../crons.js";
import type * as emailFormat from "../emailFormat.js";
import type * as errors from "../errors.js";
import type * as forms from "../forms.js";
import type * as gallery from "../gallery.js";
import type * as jobs from "../jobs.js";
import type * as lib from "../lib.js";
import type * as migrations from "../migrations.js";
import type * as news from "../news.js";
import type * as notify from "../notify.js";
import type * as stats from "../stats.js";
import type * as testimonials from "../testimonials.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  catalog: typeof catalog;
  catalogRules: typeof catalogRules;
  crons: typeof crons;
  emailFormat: typeof emailFormat;
  errors: typeof errors;
  forms: typeof forms;
  gallery: typeof gallery;
  jobs: typeof jobs;
  lib: typeof lib;
  migrations: typeof migrations;
  news: typeof news;
  notify: typeof notify;
  stats: typeof stats;
  testimonials: typeof testimonials;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
