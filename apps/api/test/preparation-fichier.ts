import { environnementDeTest } from './environnement.js';

// Avant chaque fichier, donc avant l'import d'AppModule.
Object.assign(process.env, environnementDeTest());
delete process.env.WEB_ORIGIN; // les tests vérifient la valeur par défaut
