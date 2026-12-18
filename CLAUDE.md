# pollorga-front

Application de gestion de cabinet (patients, séances, agenda, facturation). UI en français.


## Approach

- Read existing files before writing. Don't re-read unless changed.
- Thorough in reasoning, concise in output.
- Skip files over 100KB unless required.
- No sycophantic openers or closing fluff.
- No emojis or em-dashes.
- Do not guess APIs, versions, flags, commit SHAs, or package names. Verify by reading code or docs before asserting.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript strict
- Convex (base de données + fonctions serveur), authentification Clerk (`@clerk/nextjs`)
- Tailwind CSS 3 + composants Radix/shadcn (`components/ui/`), `recharts`, `sonner`
- Zustand pour l'état UI (`store/`)
- Factures : génération PDF via `puppeteer-core` + `@sparticuz/chromium` (sur Vercel), envoi par email via Resend (pas de stockage : le PDF est généré à la demande)
- Alias d'import : `@/*` → racine du projet

## Commandes

```bash
npm run dev     # next dev (http://localhost:3000)
npm run build   # next build
npm run start   # next start (après build)
npm run lint    # eslint .
npx convex dev  # synchronise convex/ avec le déploiement de dev (à lancer en parallèle de npm run dev)
tsc --noEmit    # vérification des erreurs de typage à chaque review
```

**Aucun test n'est configuré** (pas de runner ni de script `test`). Avant de conclure une modification, lancer `npm run lint` et `npm run build` (le build exécute aussi le typecheck). Ne pas inventer de commande de test.

## Où se trouve la logique serveur

- **`convex/`** : logique métier et accès aux données (queries/mutations). Fichiers : `patients.ts` (patients), `patientList.ts` (liste des patients), `seance.ts`, `agenda.ts`, `notes.ts`, `schema.ts`, `auth.config.js`, les migrations `migrate*.ts`, et `lib/` (helpers sans query/mutation, dont `lib/triggers.ts`, seule instance de `Triggers` : les mutations qui doivent déclencher les triggers utilisent `mutationWithTriggers`). `convex/_generated/` est généré : ne pas l'éditer à la main.
- **`app/api/`** : routes Next.js pour ce que Convex ne fait pas : `generate-pdf` (Puppeteer), `generate-invoice`, `send` (email Resend).
- **`middleware.ts`** : middleware Clerk. Toute route est protégée sauf `/sign-in` et `/sign-up`, servies par `app/sign-in/[[...sign-in]]` et `app/sign-up/[[...sign-up]]` (`<SignIn />`, `<SignUp />`). Leurs chemins sont passés en options à `clerkMiddleware` (`middleware.ts`) et à `ClerkProvider` (`providers/convex-client-provider.tsx`) : `NEXT_PUBLIC_CLERK_SIGN_IN_URL` et `NEXT_PUBLIC_CLERK_SIGN_UP_URL` ne sont pas nécessaires. Clerk n'a besoin que de `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` et `CLERK_SECRET_KEY` (serveur uniquement). Ces chemins apparaissent aussi dans les dossiers de routes et le `createRouteMatcher` du middleware : les modifier ensemble. Les composants Clerk sont en français via `localization={frFR}` (`@clerk/localizations`, version alignée sur `@clerk/types` de `@clerk/nextjs`).
- **Réglages Clerk (dashboard, instances de dev et de prod)** : à garder identiques sur les deux instances.
  - *Multi-factor* : stratégies « Authenticator application » (TOTP) et « Backup codes » activées, **Require multi-factor authentication** activé. Après connexion, un compte sans second facteur a une session `pending` (tâche `setup-mfa`) : `useAuth()`, `auth()` et le middleware la traitent comme déconnectée, et `<SignIn />` affiche l'inscription du second facteur.
  - *Sessions* : **Inactivity timeout** activé, 30 minutes.
  - *JWT templates* : le modèle `convex` (utilisé par `ConvexProviderWithClerk` et `getToken({ template: "convex" })` dans `app/api/`) contient le claim `"two_factor_enabled": "{{user.two_factor_enabled}}"`. `requireUserId` (`convex/lib/auth.ts`) refuse un jeton où ce claim n'est pas `true` : sans lui, toute fonction Convex répond « Double authentification requise ». Configurer le modèle avant de déployer `convex/` sur une instance.
- Côté client : `providers/convex-client-provider.tsx`, `hooks/use-api-mutation.ts` (wrapper de `useMutation`).

## Règles à ne pas enfreindre

1. **Ne jamais exposer un secret côté client.** Seules les variables `NEXT_PUBLIC_*` (ex. `NEXT_PUBLIC_CONVEX_URL`) sont publiques. `RESEND_API_KEY` et toute autre clé ne s'utilisent que dans `app/api/` ou `convex/`, jamais dans un composant `"use client"`. Ne jamais préfixer un secret par `NEXT_PUBLIC_`.
2. **Ne jamais committer `.env.local`** (ignoré par git) ni afficher/copier son contenu dans le code, les logs ou les messages de commit. Si une nouvelle variable est nécessaire, la documenter ici sans sa valeur.
3. **Toute fonction Convex doit vérifier l'identité** (`ctx.auth.getUserIdentity()`) et filtrer par `userId` (`identity.subject`) : un utilisateur ne doit jamais lire ou modifier les données d'un autre. Ne pas faire confiance à un `userId` fourni par le client.
4. **Les routes `app/api/` doivent vérifier l'authentification** (le middleware les protège, mais valider aussi les entrées) et ne rien logger de sensible. Données de santé : ne pas logger de contenu de patient, de notes ou de PDF (par ex. retirer le `console.log` du payload dans `app/api/send/route.ts`).
5. **Ne pas modifier `convex/_generated/`**, ni le schéma (`convex/schema.ts`) sans penser à la migration des données existantes (voir `convex/migrateUserId.ts` comme exemple).
6. **Puppeteer** : `puppeteer-core` et `@sparticuz/chromium` sont déclarés dans `serverExternalPackages` (`next.config.ts`) ; ne pas les importer côté client et conserver la branche `process.env.VERCEL`. Hors Vercel (`next dev` ou `next start`), la route importe `puppeteer` (devDependency), qui utilise le Chrome qu'il télécharge à l'installation. Ce Chrome n'est pas disponible dans une fonction Vercel : ne pas supprimer la branche `@sparticuz/chromium`. Un hébergement hors Vercel installé sans devDependencies (`npm ci --omit=dev`) casserait cette route.

## Conventions

- Composants UI réutilisables dans `components/ui/` ; composants de page dans `app/(dashboard)/**/_components/` ; modales dans `components/modals/`.
- Utiliser `cn()` de `lib/utils.ts` pour fusionner les classes Tailwind.
- Textes d'interface en français ; garder le vocabulaire existant (séance, patient, facturation, agenda).
- Les dates sont manipulées en `string` dans le schéma Convex (`date`, `time`) ; utiliser `date-fns` (déjà présent) et les helpers de `lib/time.ts` plutôt qu'une nouvelle lib. Le frontend importe ces helpers depuis `@/lib/utils` (qui les réexporte), `convex/` depuis `@/lib/time` ; `lib/time.ts` est inclus dans le bundle Convex et doit rester sans import (pas de `date-fns`).
