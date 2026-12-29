import { createBrowserRouter, Navigate } from 'react-router'
import {
  chargerAccueil,
  chargerCode,
  chargerFiche,
  chargerSociete,
  chargerUtilisateurs,
} from './chargements.ts'
import { Cadre, Chargement, PageErreur } from './composants.tsx'
import Accueil from './pages/Accueil.tsx'
import Activation from './pages/Activation.tsx'
import Code from './pages/Code.tsx'
import Connexion from './pages/Connexion.tsx'
import Fiche from './pages/Fiche.tsx'
import Societe from './pages/Societe.tsx'
import Utilisateurs from './pages/Utilisateurs.tsx'

export const creerRouteur = () =>
  createBrowserRouter([
    {
      Component: Cadre,
      HydrateFallback: Chargement,
      ErrorBoundary: PageErreur,
      children: [
        { path: '/', loader: chargerAccueil, Component: Accueil },
        { path: '/connexion', Component: Connexion },
        { path: '/activation', Component: Activation },
        { path: '/code', loader: chargerCode, Component: Code },
        { path: '/societe', loader: chargerSociete, Component: Societe },
        { path: '/utilisateurs', loader: chargerUtilisateurs, Component: Utilisateurs },
        { path: '/utilisateurs/:id', loader: chargerFiche, Component: Fiche },
        { path: '*', element: <Navigate to="/" replace /> },
      ],
    },
  ])
