import { createBrowserRouter, Navigate } from 'react-router'
import { Cadre, Chargement, PageErreur } from './cadre.tsx'
import {
  chargerCode,
  chargerConnexion,
  chargerFiche,
  chargerMoi,
  chargerSociete,
  chargerUtilisateurs,
} from './chargements.ts'
import { adresse, EN_PREPARATION } from './menus.ts'
import Accueil from './pages/Accueil.tsx'
import Activation from './pages/Activation.tsx'
import Code from './pages/Code.tsx'
import Connexion from './pages/Connexion.tsx'
import EnPreparation from './pages/EnPreparation.tsx'
import Fiche from './pages/Fiche.tsx'
import Societe from './pages/Societe.tsx'
import Utilisateurs from './pages/Utilisateurs.tsx'

/** Absent de la version construite : Vite remplace DEV par false et retire la branche. */
const exemples = () =>
  import.meta.env.DEV
    ? [
        {
          path: '/modele-dossier',
          loader: chargerMoi,
          lazy: async () => ({ Component: (await import('./pages/ModeleDossier.tsx')).default }),
        },
      ]
    : []

export const creerRouteur = () =>
  createBrowserRouter([
    {
      Component: Cadre,
      HydrateFallback: Chargement,
      ErrorBoundary: PageErreur,
      children: [
        { path: '/', loader: chargerMoi, Component: Accueil },
        { path: '/connexion', loader: chargerConnexion, Component: Connexion },
        { path: '/activation', Component: Activation },
        { path: '/code', loader: chargerCode, Component: Code },
        { path: '/societe', loader: chargerSociete, Component: Societe },
        { path: '/utilisateurs', loader: chargerUtilisateurs, Component: Utilisateurs },
        { path: '/utilisateurs/:id', loader: chargerFiche, Component: Fiche },
        ...EN_PREPARATION.map((menu) => ({
          path: adresse(menu),
          loader: chargerMoi,
          element: <EnPreparation key={menu} menu={menu} />,
        })),
        ...exemples(),
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    },
  ])
