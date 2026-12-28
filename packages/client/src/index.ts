import createClient from 'openapi-fetch'
import type { paths } from './schema.js'

export const creerClient = (baseUrl: string) => createClient<paths>({ baseUrl })
