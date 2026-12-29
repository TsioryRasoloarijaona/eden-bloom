// Écrit openapi.json et src/schema.d.ts à partir de l'API.
// Avec --verifier : génère à part et compare, sans rien modifier.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
// openapi-typescript 7 ne marche pas avec TypeScript 7 : garder typescript ^6 dans ce paquet.
import openapiTS, { astToString } from 'openapi-typescript'

const CLIENT = import.meta.dirname
const API = join(CLIENT, '../../apps/api')
const FICHIERS = ['openapi.json', 'src/schema.d.ts']

function node(args, env = {}) {
  const { status } = spawnSync(process.execPath, args, {
    cwd: API,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  })
  if (status !== 0) throw new Error(`Échec : ${args[0]}`)
}

async function generer(sortie) {
  // Compilé par tsc : Nest a besoin des métadonnées des décorateurs.
  const compile = 'dist/contrat'
  node([
    'node_modules/typescript/bin/tsc',
    '-p', 'tsconfig.build.json',
    '--outDir', compile,
    '--incremental', 'false',
  ])
  const contrat = join(sortie, 'openapi.json')
  // Valeurs fictives : la génération n'ouvre aucune connexion.
  node([`${compile}/ecrire-contrat.js`, contrat], {
    APP_ENV: 'test',
    DATABASE_URL: 'postgresql://localhost/contrat_test',
    PORT: '3100',
    CLE_CHIFFREMENT: Buffer.alloc(32).toString('base64'),
  })
  mkdirSync(join(sortie, 'src'), { recursive: true })
  const types = astToString(await openapiTS(pathToFileURL(contrat)))
  writeFileSync(
    join(sortie, 'src/schema.d.ts'),
    `// Généré par pnpm client:generer. Ne pas modifier.\n\n${types}`,
  )
}

// Git peut rendre des fins de ligne Windows.
const lire = (chemin) =>
  existsSync(chemin) ? readFileSync(chemin, 'utf8').replaceAll('\r\n', '\n') : undefined

if (process.argv.includes('--verifier')) {
  const temporaire = mkdtempSync(join(tmpdir(), 'client-'))
  try {
    await generer(temporaire)
    const perimes = FICHIERS.filter(
      (f) => lire(join(CLIENT, f)) !== lire(join(temporaire, f)),
    )
    if (perimes.length > 0) {
      console.error(`Client périmé (${perimes.join(', ')}) : lancer pnpm client:generer`)
      process.exitCode = 1
    }
  } finally {
    rmSync(temporaire, { recursive: true, force: true })
  }
} else {
  await generer(CLIENT)
}
