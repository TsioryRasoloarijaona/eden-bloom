import {
  Building2,
  ChartColumn,
  ClipboardCheck,
  Container,
  FolderOpen,
  House,
  type LucideIcon,
  ReceiptEuro,
  Ship,
  ShoppingCart,
  Sprout,
  Truck,
  Users,
  Warehouse,
} from 'lucide-react'
import type { Moi } from './api.ts'
import type { Textes } from './textes/fr.ts'

export type Menu = Moi['menus'][number]
export type Page = keyof Textes['menus']

export const ICONES: Record<Page, LucideIcon> = {
  accueil: House,
  dossiers: FolderOpen,
  clients: Building2,
  commandes: ShoppingCart,
  achats: Sprout,
  stocks: Warehouse,
  qualite: ClipboardCheck,
  export: Ship,
  import: Container,
  transport: Truck,
  finance: ReceiptEuro,
  pilotage: ChartColumn,
  utilisateurs: Users,
}

/** Modules pas encore développés : à retirer d'ici quand leur page existe. */
export const EN_PREPARATION: Menu[] = [
  'dossiers',
  'clients',
  'commandes',
  'achats',
  'stocks',
  'qualite',
  'export',
  'import',
  'transport',
  'finance',
  'pilotage',
]

export const adresse = (page: Page) => (page === 'accueil' ? '/' : `/${page}`)

/** Le menu vient du serveur ; l'écran n'ajoute que l'accueil et la page de l'administrateur. */
export const pagesDe = (moi: Moi): Page[] => [
  'accueil',
  ...moi.menus,
  ...(moi.administrateur ? (['utilisateurs'] as const) : []),
]
