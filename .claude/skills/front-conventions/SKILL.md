---
name: front-conventions
description: Conventions de composants, de style (Tailwind, tokens de couleur Pollorga) et de structure des routes pour pollorga-front (Next.js App Router, shadcn/ui, Convex). À utiliser avant de créer ou modifier un composant, une page, une route app/api ou du style.
---

# Conventions front de pollorga-front

Ces conventions sont déduites du code existant. En cas de doute, imiter le fichier voisin le plus récent (`components/layout/page-header.tsx`, `app/(dashboard)/patients/page.tsx`).

## Structure des routes et des dossiers

```
app/
  layout.tsx                  polices (Hanken Grotesk, DM Mono), providers, Toaster (sonner)
  (dashboard)/                groupe de routes protégé (layout avec OrgSidebar)
    page.tsx, agenda/, patients/, facturation/
    _components/              composants partagés entre les pages du dashboard
    <route>/components/       composants propres à une route (ex. facturation/components)
    patients/[patientId]/     segments dynamiques
  api/<action>/route.ts       routes serveur (POST, NextResponse.json)
components/
  ui/                         primitives shadcn/Radix (ne contiennent pas de logique métier)
  layout/                     structure de page (PageHeader)
  modals/                     modales (Dialog) pilotées par un store Zustand
  *.tsx                       composants métier transverses (patient-form, time-picker…)
convex/                       logique serveur et schéma
store/  hooks/  providers/  types/  lib/utils.ts
```

Règles :

- Un composant utilisé par une seule route vit à côté d'elle (`<route>/components/` ou `_components/`) ; dès qu'il sert à plusieurs routes, il monte dans `components/`.
- Un nom de fichier en `kebab-case.tsx` ; un composant exporté par fichier, nom en `PascalCase`. Les hooks de store s'appellent `use-<nom>-modal.ts` (Zustand).
- Chaque page du dashboard est un `div` `flex h-full flex-col gap-6 p-8` qui commence par `<PageHeader title description actions />` (`components/layout/page-header.tsx`). Ne pas recréer un en-tête ad hoc.
- `"use client"` uniquement quand il y a état, effet ou handler. Les pages qui utilisent Convex (`useQuery`) ou Clerk côté client sont des client components.
- Imports avec l'alias `@/` (ex. `@/components/ui/button`, `@/convex/_generated/api`), pas de chemins relatifs profonds (`../../..`).
- Nouvelles routes serveur : `app/api/<verbe-ou-ressource>/route.ts`, handler `POST` qui valide le corps (400 avec `{ error }`), réponse `NextResponse.json`, `try/catch` qui renvoie 500 sans détail sensible. Rien de secret ni de donnée de santé dans les logs. Ce qui peut vivre dans une fonction Convex y reste ; une route `app/api` n'est justifiée que pour ce que Convex ne peut pas faire (PDF, e-mail).

## Composants

- Partir de `components/ui/` : `Button`, `Dialog`, `Select`, `Table`, `Card`, `Input`, `Label`, etc. Ne pas importer Radix directement dans une page ; ajouter ou étendre une primitive dans `components/ui/`.
- Variantes via `class-variance-authority` (voir `button.tsx`) ; classes fusionnées avec `cn()` de `@/lib/utils`, toujours en dernier argument `className` pour permettre la surcharge.
- Mutations Convex : `useApiMutation(api.x.y)` (`hooks/use-api-mutation.ts`) qui expose `mutate` et `pending` ; l'utiliser pour désactiver le bouton d'envoi pendant l'appel. Lectures : `useQuery`.
- Retour utilisateur : toasts `sonner` (`toast.success`, `toast.warning`, `toast.error`), en français, courts. Une erreur loguée avec `console.error` doit aussi être affichée à l'utilisateur.
- Modales : `Dialog` + état d'ouverture dans un store Zustand (`store/use-*-modal.ts`), deux modes de montage coexistent : globale via `providers/modal-provider.tsx` (seulement `PatientCreateModal` aujourd'hui) ou locale, avec le déclencheur passé en `children` (c'est le cas de `SeanceModal`). Boutons : « Annuler » en `variant="link"` dans un `DialogClose`, action principale à droite.
- États vides, chargement et « aucun résultat » ont leurs composants (`empty-patients`, `no-patients-found`, `Skeleton`, `components/auth/loading.tsx`) : les réutiliser.
- Textes d'interface en **français**, apostrophes échappées dans le JSX (`&apos;`) pour satisfaire ESLint ; vocabulaire : séance, patient, facturation, agenda, bilan.
- Typage strict : pas de `any` dans le nouveau code (`useApiMutation` en contient déjà, ne pas propager). Types Convex via `Id<"...">` de `@/convex/_generated/dataModel`.

## Style

- **Tailwind uniquement**, pas de CSS en ligne ni de fichier CSS par composant. Les styles globaux ne vivent que dans `app/globals.css`.
- **Utiliser les tokens sémantiques**, jamais de couleur codée en dur (`#667eea`, `bg-blue-500`, `text-gray-600`) : `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `bg-primary`, `bg-secondary`, `bg-accent`, `border-border`, `border-input`, `ring-ring`, `text-brand`/`bg-brand-soft`, `text-gold`/`bg-gold-soft`, `text-success`/`bg-success-soft`, `text-destructive`/`bg-destructive-soft`. Les tokens sont des variables HSL dans `app/globals.css`, déclinées dans `tailwind.config.ts`.
- Palette issue du logo : marine `#1D2633` (primary, texte), crème `#EDEBDE`/`#F6F4EC` (fond), bleu `#306A9F` (brand, liens, focus, Bilan), or `#DEB038` (gold), rouge `#AC2828` (destructive). Pour le bleu/or/vert/rouge, utiliser la paire `X` + `X-soft` (texte + fond léger) pour les badges et statuts.
- Ombres : `shadow-card` (repos) et `shadow-lift` (survol) ; rayon via `rounded-md`/`rounded-lg` (variables `--radius`). Pas d'ombre ni de rayon ad hoc.
- Typographie : `font-sans` (Hanken Grotesk) par défaut, `font-mono` (DM Mono) pour les chiffres/heures si besoin ; titre de page `text-2xl font-semibold tracking-tight`, texte secondaire `text-sm text-muted-foreground`. Chiffres alignés en tableau : classe `tabular`.
- Espacement : pages en `p-8`, sections en `gap-6`, groupes serrés en `gap-3`/`gap-4`. Mêmes marges sur tous les bords d'une page.
- Interactions : transitions courtes (150 ms, `ease-out`) comme dans `button.tsx` ; focus visible fourni globalement (`:focus-visible`), ne pas le supprimer. `prefers-reduced-motion` est géré globalement.
- Barres de défilement masquées avec la classe utilitaire `no-scrollbar` seulement sur les panneaux qui défilent à l'intérieur d'une page pleine hauteur.
- Dark mode : `darkMode: ["class"]` est configuré mais aucun thème sombre n'est défini dans `globals.css` ; ne pas ajouter de classes `dark:` sans définir les variables correspondantes.
- Les e-mails et le HTML des factures (`app/api/send/email-template.tsx`, `app/api/generate-invoice/invoice-template.ts` et `invoice-styles.ts`) utilisent du style **en ligne / CSS embarqué**, car Tailwind n'y est pas disponible ; c'est la seule exception, et leurs couleurs (violet `#667eea`) ne suivent pas la palette de l'app.

## Avant de rendre une modification

1. `npm run lint` puis `npm run build` (typecheck inclus) ; il n'y a pas de tests.
2. Vérifier la page dans le navigateur (`npm run dev`) : état vide, chargement, erreur, et largeur étroite (grilles `grid-cols-1 lg:grid-cols-2`).
3. Aucune clé secrète ni variable non `NEXT_PUBLIC_` dans un composant client (voir `CLAUDE.md`).
