# Prompts d'audit et d'upgrade UI (plugin ui-ux-pro-max)

Série à lancer dans l'ordre, après la phase 20 de `docs/upgrade-plan.md`. Elle vise ce que les audits précédents ont peu couvert : cohérence visuelle, marque, tokens, assets, documents envoyés aux patients. Écrite le 2026-12-15 pour la version 2.15.0 du plugin.

## Règles communes

1. `CLAUDE.md` et le skill `front-conventions` priment sur les recommandations du plugin.
2. Palette, Hanken Grotesk et DM Mono sont conservés, sauf décision prise au prompt 2. Pas de thème sombre.
3. Les tokens restent dans `app/globals.css` et `tailwind.config.ts`. Ne pas lancer `sync-brand-to-tokens.cjs`, ni `--persist` ou `--force`, ni `shadcn init` : cela créerait une seconde source ou écraserait l'existant.
4. Aucune donnée de patient dans les requêtes, captures ou exemples : comptes de test et données fictives uniquement.
5. Pas de nouvelle dépendance sans accord. Pas d'envoi réel d'email.
6. Un constat = un écran, une preuve (capture ou `fichier:ligne`), un impact, un correctif minimal. Pas de conseil générique, pas de doublon avec U1 à U59.

## Ordre conseillé

- **Audit :** 0, puis 1, 2, 3. Le 3 dépend du 2.
- **Décision :** 4. Rien n'est codé avant votre relecture.
- **Réalisation :** 6 (répété), 7 et 5. Les prompts 5 et 7 peuvent avancer en parallèle de 6 s'ils ne touchent pas les mêmes fichiers.
- **Contrôle :** 8, puis 9 et 10 si utiles.
- **Version courte :** 1, 2, 7, puis le remplacement de `note.svg`.

Lancer chaque prompt dans une session neuve : les rapports écrits servent de mémoire entre les étapes.

## Rôle des 7 skills

| Skill | Usage ici | Prompt |
|---|---|---|
| `ui-ux-pro-max` | Audit visuel et UX par écran | 1 |
| `brand` | Charte et ton, en français | 2 |
| `design-system` | Audit des tokens et états des composants | 3 |
| `design` | Logo, favicon, illustrations | 5 |
| `ui-styling` | Implémentation shadcn/Tailwind | 6, 7 |
| `banner-design` | Visuels de communication, optionnel | 9 |
| `slides` | Présentation du produit, optionnel | 10 |

`banner-design` et `slides` n'apportent rien à l'application elle-même. Ne les lancer que si vous voulez communiquer sur Pollorga.

## Constats de départ

| Constat | Où | Conséquence |
|---|---|---|
| Facture et email patient en violet `#667eea`, emojis, faux bouton « Répondre à cet email » | `app/api/generate-invoice/invoice-styles.ts`, `app/api/send/email-template.tsx` | Plus gros écart de marque, et seules surfaces vues par les patients |
| `note.svg` pèse 8 Mo pour un affichage en 96 px | `public/note.svg`, `empty-patients.tsx`, `no-patients-found.tsx` | Gain rapide |
| Le logo est un placeholder « Logoipsum » (U29, ouvert), et la palette en est tirée | `public/logo.svg`, `app/globals.css` | Décider du logo avant de figer la marque |
| Quelques couleurs en dur (`bg-white`, `text-gray-200`, `bg-black/80`) | `components/ui/*`, `components/auth/loading.tsx` | Petit nettoyage, pas une refonte |
| Essai du générateur : turquoise, Cormorant Garamond, structure de landing page | `search.py --design-system` | Hors sujet ici : utiliser ses recherches ciblées, ne pas appliquer sa palette |

## Les prompts

### 0. Base de départ (après phase 20)

```
/ux-audit Relance l'audit de main après la phase 20, même méthode que
.audit/reports/2026-12-14-phase19-ux-audit.md : même persona, build de production,
comptes Audit A et B, axe sur chaque route et chaque menu, dialogue, liste et sélecteur
ouvert, dont la liste des patients de la facturation. Vérifie U56 à U59.
Écris le rapport dans .audit/reports/. Ne modifie pas le code.
```

### 1. Audit visuel

```
/ui-ux-pro-max:ui-ux-pro-max Audite l'interface de Pollorga sans modifier le code.
Lis d'abord docs/ui-upgrade-prompts.md (règles communes) et le dernier rapport de .audit/reports/.

Écrans : accueil, agenda, liste et fiche patient, facturation (vue d'ensemble et patient),
paramètres, connexion, dialogues. Largeurs 375, 768 et 1440. Pour chacun : normal, vide,
chargement, erreur.

Suis les priorités 1 à 10 du skill. Fais des recherches ciblées (--domain ux, chart, icons ;
--stack nextjs et shadcn), 2 à 5 mots par requête, et écarte les résultats hors sujet.
N'utilise pas --design-system : la marque existe déjà.

Regarde surtout : hiérarchie et densité de l'agenda, cibles tactiles sur mobile, utilité
de l'accueil entre deux séances, lisibilité du graphique de facturation, états vides,
cohérence des badges de statut, poids des images (public/note.svg fait 8 Mo).

Écris .audit/reports/<date>-visual-audit.md : constats V1, V2... classés par impact
et effort, puis les 5 premiers à traiter.
```

### 2. Marque

```
/ui-ux-pro-max:brand create Rédige docs/brand-guidelines.md en français, à partir de
l'existant : app/globals.css, tailwind.config.ts, front-conventions, textes de l'interface.
Règles communes : docs/ui-upgrade-prompts.md.

Commence par me demander : 1) garde-t-on la palette actuelle, sachant qu'elle vient d'un
logo placeholder ? 2) trois adjectifs pour la marque ? 3) la facture et l'email portent-ils
la marque Pollorga ou l'identité du praticien ?

Couvre : couleurs et usages, typographie, ton (interface, erreurs, email patient),
vocabulaire (séance, patient, facturation, agenda), icônes, à faire / à ne pas faire.
Liste ensuite les écarts dans l'interface, la facture et l'email, sans les corriger.
```

### 3. Design system

```
/ui-ux-pro-max:design-system Audite les tokens et les composants, sans modifier le code.
Références : docs/brand-guidelines.md et les règles de docs/ui-upgrade-prompts.md.

1. Lance validate-tokens.cjs sur app/ et components/, et trie les faux positifs : facture
   et email ont le droit au CSS embarqué, mais doivent suivre la palette.
2. Repère les tokens inutilisés ou en double (backgroundLight, ombres inset et *-md...).
3. Calcule le contraste de chaque paire texte/fond, dont X sur X-soft.
4. Pour Button, Input, Select, NativeSelect, Checkbox, Switch, Dialog et les badges :
   tableau des états défaut, survol, focus, actif, désactivé, erreur, et incohérences.

N'ajoute une couche de tokens que si un problème constaté la justifie.
Écris docs/design-system.md, avec les écarts numérotés T1, T2...
```

### 4. Plan consolidé (point de décision)

```
/plan Fusionne les constats V* (audit visuel), les écarts de marque et les T* (design
system) dans docs/upgrade-plan.md, à partir de la phase 21, au format existant :
petites PR indépendantes, fichiers, correctif, « Check by hand ».

Supprime les doublons et ce qui ne sert pas la persona solo-practitioner. Ordre : gains
rapides, tokens et primitives, écrans, facture et email, assets. Signale les étapes qui
touchent les mêmes fichiers. Propose aussi ce qu'il vaut mieux ne pas faire.
```

### 5. Logo et illustrations (ferme U29)

```
/ui-ux-pro-max:design Remplace les assets placeholder de Pollorga. Lis
docs/brand-guidelines.md et les règles de docs/ui-upgrade-prompts.md.

1. Logo : fais le brief avec scripts/logo/search.py, puis propose 3 pistes en SVG écrites à
   la main (pas de génération par API), visibles en 16, 36 et 200 px, sur crème et sur marine.
   Attends mon choix avant de toucher à public/.
2. Une fois choisi : logo.svg et favicon.
3. Illustrations : remplace note.svg (8 Mo) et facturation.svg (capture en anglais) par des
   SVG vectoriels légers, dans un même style que agenda et patients.

Vérifie la barre latérale, l'accueil et les états vides à 375 et 1440.
```

### 6. Implémentation de l'interface (une fois par étape)

```
Implémente l'étape 21.X de docs/upgrade-plan.md avec l'agent plan-implementer.
Demande-lui de charger d'abord les skills front-conventions et ui-ux-pro-max:ui-styling,
et de suivre docs/design-system.md et docs/ui-upgrade-prompts.md. Il étend les primitives de
components/ui/ au lieu d'en créer de nouvelles, et reste en Tailwind 3.
Captures avant/après à 375 et 1440 dans la PR, avec des données fictives.
```

### 7. Facture et email patient

```
/ui-ux-pro-max:ui-styling Reprends le design de la facture et de l'email patient selon
docs/brand-guidelines.md. Lis d'abord les skills front-conventions et rdv-flow.

Fichiers : app/api/generate-invoice/invoice-styles.ts et invoice-template.ts,
app/api/send/email-template.tsx. CSS embarqué ou en ligne, pas de Tailwind.

Facture : sobre, lisible en noir et blanc, A4, total et numéro évidents, tableau qui passe
proprement sur deux pages. Email : sans emoji ni dégradé, sans faux bouton, lisible à 375 px
et dans les clients mail qui ignorent flex.

Ne change ni les montants, ni la numérotation, ni les mentions, ni l'échappement HTML.
Montre-moi une maquette avant de coder. Teste avec 1 et 30 séances fictives, un nom long et
des accents, sans envoyer d'email.
```

### 8. Contrôle final

```
/ux-audit Relance l'audit complet après la dernière étape fusionnée, même méthode qu'au
prompt 0. Vérifie en plus chaque V*, T* et U29 : corrigé, ouvert ou régressé, avec preuve.
Compare les captures avant/après et mets à jour docs/upgrade-plan.md.
```

### 9. Bannière (optionnel)

```
/ui-ux-pro-max:banner-design Bannière LinkedIn 1584 x 396 pour présenter Pollorga aux
praticiens indépendants. 3 directions en HTML/CSS selon docs/brand-guidelines.md, avec le
logo définitif. Aucune promesse ni certification non vérifiée (HDS, RGPD), aucune donnée patient.
```

### 10. Présentation (optionnel)

```
/ui-ux-pro-max:slides create Présentation HTML de 8 slides de Pollorga pour des praticiens
indépendants : problème, journée type, agenda, patients, facturation, confidentialité, suite.
Suis docs/brand-guidelines.md. Captures avec données fictives, aucun chiffre inventé.
Écris dans un dossier hors de app/ et public/, avec ses propres variables CSS.
```
