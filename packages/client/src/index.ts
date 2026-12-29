import createClient from 'openapi-fetch'
import type { paths } from './schema.js'

export type { paths }

// include : sans lui, le navigateur n'envoie pas le cookie de session.
export const creerClient = (baseUrl: string) =>
  createClient<paths>({ baseUrl, credentials: 'include' })
