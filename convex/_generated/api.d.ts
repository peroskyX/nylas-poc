/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as domains_integrations_nylasApi from "../domains/integrations/nylasApi.js";
import type * as domains_integrations_nylasGrants from "../domains/integrations/nylasGrants.js";
import type * as domains_integrations_nylasWebhook from "../domains/integrations/nylasWebhook.js";
import type * as domains_integrations_storeEmail from "../domains/integrations/storeEmail.js";
import type * as http from "../http.js";
import type * as myFunctions from "../myFunctions.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  "domains/integrations/nylasApi": typeof domains_integrations_nylasApi;
  "domains/integrations/nylasGrants": typeof domains_integrations_nylasGrants;
  "domains/integrations/nylasWebhook": typeof domains_integrations_nylasWebhook;
  "domains/integrations/storeEmail": typeof domains_integrations_storeEmail;
  http: typeof http;
  myFunctions: typeof myFunctions;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
