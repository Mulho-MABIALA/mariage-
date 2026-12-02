import { localApi } from "./localApi";
import { createSupabaseApi } from "./supabaseApi";
import type { Api } from "./types";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Supabase si les variables d'environnement sont renseignées, sinon mode démo. */
export const api: Api = url && key ? createSupabaseApi(url, key) : localApi;
