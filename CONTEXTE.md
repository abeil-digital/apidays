# Apidays — Contexte projet

## Quoi

Outil de gestion des congés/RTT pour Abeil (bureau d'aménagement foncier), premier projet client
de Citizen D.

## Stack

- Frontend : **Next.js 16 (App Router)** + TypeScript strict + Tailwind CSS v4
- Backend : **Supabase** (Postgres + Data API) — schéma appliqué (voir
  [BASE-DE-DONNEES.md](BASE-DE-DONNEES.md) et [`supabase/schema.sql`](supabase/schema.sql)) et
  branché pour l'authentification, les demandes, l'utilisateur courant et les soldes
  (`lib/data/*.repository.ts` parle à Supabase via `lib/supabase/client.ts` / `server.ts`) ;
  `soldes.repository.ts` calcule le solde CP/RTT/CPA à la volée depuis
  `regles_acquisition`/`regles_anciennete` (13/08/2026, voir "État actuel" plus bas et
  [README.md](README.md), section "Couche données")
- Déploiement : Vercel, équipe `abeil-digital` (compte `abeil-it@proton.me`), projet `apidays`
  importé depuis GitHub (`abeil-digital/apidays`), déploiement auto sur push vers `main` — URL
  `https://apidays-seven.vercel.app`. **Un second projet Vercel existe** sur le compte personnel de
  Vincent (`vincent-mayols-projects/apidays`, URL `https://apidays-iota.vercel.app`) — **abandonné,
  décision du 24/07/2026 : on n'y touche plus** (pas de push `perso`, pas d'env vars, pas de
  redéploiement). Reste sur l'ancienne version mockée, pas supprimé par précaution mais plus le
  déploiement de référence — voir projet.md.
- Repo Git : remote `origin` → `https://github.com/abeil-digital/apidays.git` (remote `perso` en
  local, conservé, pointe vers l'ancien dépôt personnel `vincent-uzi/abeil-apidays`)
- CLI local (`.vercel/project.json`) lié au projet `abeil-digital/apidays` (celui qui compte) ;
  connexion CLI possible via `vercel login abeil-it@proton.me` (device flow — bien l'ouvrir dans une
  fenêtre où aucune session Vercel perso n'est déjà active, sinon le code s'attache au mauvais
  compte) puis `--scope abeil-digital`

## État actuel

**Fait** :

- Espace Salarié (Next.js) : Dashboard, Nouvelle demande, Historique — 3 routes fonctionnelles
- Couche données isolée (demandes, soldes, utilisateur) — toutes branchées sur Supabase, soldes
  calculé en réel depuis les règles d'acquisition/ancienneté (13/08/2026)
- Authentification réelle (Supabase Auth) : page `/connexion`, `proxy.ts` protège les routes de
  l'Espace Salarié et rafraîchit la session, déconnexion depuis le header. Routes salarié
  déplacées dans `app/(app)/` (groupe de routes avec l'AppShell), `/connexion` en dehors. Comptes
  de test Phase 0 (`test-salarie@abeil.local` etc.) — plus d'utilisateur unique mocké "Camille Rio"
  pour les demandes/utilisateur
- Header général (navigation niveau 1 Poser/Suivre/Paramétrer) — "Poser" fonctionnel pour tous,
  "Paramétrer" cliquable pour manager/admin uniquement (grisé pour salarié, comme "Suivre" pour
  tous), sous-nav dépendante de la section active (`niveau1.ts`/`tabs.ts`)
- Espace Delphine (premier écran) : Paramétrer > Gestion des utilisateurs
  (`/parametrer/utilisateurs`) — tableau (recherche, filtres rôle/statut/contrat, tri Nom/Date
  d'entrée, filtre "Actif" par défaut), fiche création/édition (`UtilisateurFichePage`), archivage
  avec confirmation. Accès route protégé pour les salariés dans `proxy.ts` ; la RLS fait le reste
  (admin voit/gère tout, manager voit son équipe sans pouvoir créer/modifier — policies
  insert/update admin uniquement)
- Design system : palette de catégories CP/RTT/CPT/mint centralisée dans `app/globals.css`
  (reprise d'une maquette "design system" fournie en artifact, pas encore la charte Abeil), cartes
  de solde en grille 4 colonnes (CP/RTT/CPT + CTA "Poser un congé"), badges de type circulaires,
  modale "Règles de congés" (RTT imposés + échéances, ouverte via "découvrir")
- `Badge` (`components/ui/Badge.tsx`) généralisé — tons success/warning/danger/neutral sur les
  tokens `@theme` (`--color-status-neutral-bg/-fg` ajouté). `StatusBadge` en est une fine couche
  (statuts de demande), sans rien casser côté appelants. Page de référence vivante
  **`/design-system`** (`components/design-system/DesignSystemPage.tsx`) : importe les vrais
  composants `components/ui/*` avec des props représentatives (palette, typographie, composants,
  états) — à tenir à jour à chaque évolution de composant plutôt qu'une doc externe séparée
- Tailles de texte arbitraires (`text-[...]`) remplacées par l'échelle Tailwind standard (titre de
  page → `text-2xl font-semibold`), convention documentée en commentaire dans `app/globals.css`
- `Input`/`Select`/`Textarea` (`components/ui/`) généralisés — fond blanc, liséré gris normal/rouge
  en erreur (prop `error`), disposition (`mt-2 w-full` ou largeur spécifique) laissée à l'appelant.
  Migré partout (connexion, nouvelle demande, fiche utilisateur, filtres de la liste utilisateurs)
- `Button` (`components/ui/Button.tsx`) généralisé — variantes primary/secondary/ghost, couleur
  `primary` passée de `bg-brand` (bleu) à `bg-mint` (vert). Les 6 boutons d'action de l'app qui
  utilisaient `bg-brand` à la main sont migrés ; les sélecteurs à état (toggle CP/RTT, filtres
  Historique) restent volontairement à part (pattern différent, pas encore consolidé)
- Fiche utilisateur : le champ "Contrat" scindé en deux — **Nature du contrat**
  (CDI/CDD/Alternance/Stage) et **Durée de travail** (préréglages 100/80/50/33,33 % + "Autre" en
  saisie libre). Tableau : colonne "Contrat" combinée (`CDI · Temps plein`, `CDD · 80%`). Champs DB
  `nature_contrat`/`taux_activite`, migration additive (24/07/2026) — voir "En cours" ci-dessous
  pour l'état transitoire de la base
- Bordures décoratives retirées des cartes/boutons (ombre légère ou fond à la place) ; le logo
  Abeil n'est plus affiché dans le header pour l'instant (texte seul)
- Dépôt transféré sur l'organisation GitHub `abeil-digital` (repo officiel)
- Schéma de base de données Supabase conçu (14 tables, RLS + policies par rôle
  salarié/manager/admin) — voir [BASE-DE-DONNEES.md](BASE-DE-DONNEES.md)
- Paramétrer > Congés & RTT (`/parametrer/conges-rtt`) : moteur de calcul générique des soldes
  CP/RTT, indépendant des règles Abeil (celles-ci restent dans une sous-section "Calendrier" à
  venir). Trois blocs : Congés Payés (période de référence, acquisition/mois, report,
  anticipation), Ancienneté (rattachée aux CP, plusieurs règles non cumulables, la plus favorable
  s'applique), RTT (mêmes champs que CP, sans ancienneté). Tables `regles_acquisition` (upsert par
  type d'absence) et `regles_anciennete` — code applicatif fait et vérifié en base réelle
  (`lib/data/reglesConges.repository.ts`, `hooks/useReglesConges.ts`,
  `components/parametrer/CongesRttPage.tsx`)
- Types d'absence étendus au-delà de CP/RTT (04/08/2026) : 4 nouveaux types sans compteur de solde
  (CSS, CE, RECUP, EVT_FAM — `types_absences.necessite_solde = false`) et logique "Congés
  anticipés" (CP + `is_anticipation`, consomme `solde_theorique`, badge "CPT"). Formulaire "Nouvelle
  demande" mis à jour (sélecteur 7 options) — migration appliquée et vérifiée en base réelle
  (demande CSS et CP anticipé posées et visibles dans l'Historique avec le bon badge)
- Paramétrer > Calendrier (`/parametrer/calendrier`, 05/08/2026) : demi-journées imposées (DJ
  imposées, nomenclature provisoire) et jours fériés, indépendant du solde RTT de Congés & RTT.
  Deux vues — "Année en cours" (ajout/suppression ponctuels via un mode édition, semaine du 15 août
  calculée automatiquement — voir plus bas) et "Paramétrage année à venir" (vendredis décochés par
  défaut, compteur configurable 16→0, ajout de dates libres hors vendredi, bouton "Valider" qui
  remplace intégralement les DJ de la période). Jours fériés légaux français calculés côté app avec
  Pâques mobile (`lib/joursFeries.ts`, algorithme de Meeus/Jones/Butcher), pré-remplissage sur
  demande + ajout manuel. Nombre cible et jour de semaine par défaut configurables en base
  (`parametrage_periode.nb_demi_journees_cible`/`jour_semaine_defaut`), pas figés en dur. Table
  `demi_journees_imposees` (renommée depuis `rtt_imposes`), type technique `DJ_IMPOSEE` dans
  `types_absences`, policy `jours_feries` élargie à manager+admin (auparavant admin seul) — testé
  de bout en bout en base réelle (calcul Pâques 2026/2027, pré-remplissage, ajout/suppression jour
  férié, sélection/validation/remise à zéro des DJ, persistance après rechargement)
- Vue "Année en cours" du Calendrier restructurée en dashboard (05/08/2026), inspirée de l'Accueil
  "Poser" : layout 2/3 (DJ imposées) — 1/3 (congés imposés + jours fériés en sidebar, chaque entrée
  en carte indépendante à coins carrés avec espacement). Badges `TypeBadge` "DJI" (`--color-dji`,
  violet) et "CPI" (à l'origine même couleur que CP — voir entrée "Échange de couleurs CPI/RECUP"
  du 15/08/2026, CPI a depuis son propre token)
- DJ imposées en cartes (05/08/2026) : grille 5 cartes/ligne (`bg-surface-card rounded-xl
shadow-sm`, style `SoldeCard`) remplaçant la liste `ListCard` initiale — jour de la semaine en
  toutes lettres + date en mois complet (`text-base`), durée "0,5j" (`text-ink-500 text-sm`),
  pastille Matin/A. Midi. La correction inline d'une DJ mal saisie est retirée
  (`modifierDj`/`modifierDjImposee` supprimés du hook et du repository, plus d'usage). `TypeBadge`
  gagne une **variante `outline`** (`variant="outline"`, prop `label` pour un texte personnalisé) —
  liséré + texte de la couleur du code, fond transparent, même palette que la variante cercle par
  défaut ; documentée dans `/design-system`
- Mode édition des DJ imposées (`BlocDjImposees`) : les icônes Supprimer sont masquées par défaut,
  révélées par un lien "Modifier" aligné à droite du titre de section (bascule "Terminer"). En mode
  édition, une carte "Ajouter une demi-journée" (style `bg-mint`, identique au bouton "Poser un
  congé" de l'Accueil) s'ajoute en dernière position de la grille, même gabarit que les autres
  cartes (stretch de grille) ; cliquer dessus la remplace par un formulaire inline (date + Select
  Matin/Après-midi). Nouvelle fonction repository `ajouterDjImposee` (insertion unitaire, à la
  différence de `remplacerDjImposees` qui fige toute la liste depuis "Paramétrage année à venir") —
  testé en base réelle (ajout, persistance après rechargement, suppression)
- Congés imposés (période du Manager, ex. semaine du 15 août imposée) : section "Congés imposés"
  dans la colonne de droite de la vue "Année en cours" — badge "CPI", période "Du J mois au J mois",
  nombre de jours calendaires, ajout via lien "+ Ajouter congés imposés" (formulaire inline
  début/fin). Table `conges_imposes` (`parametrage_periode_id`, `type_absence_id`, `date_debut`,
  `date_fin`), type technique `CP_IMPOSE` dans `types_absences` (`necessite_solde = false`),
  indépendant du solde CP calculé dans Congés & RTT — mêmes policies RLS que `demi_journees_imposees`
  (lecture authentifiée, écriture manager/admin). Le `parametrage_periode` de l'année est créé à la
  volée (valeurs par défaut 16 DJ / vendredi) si l'ajout d'un congé imposé précède toute
  validation de la vue "Paramétrage année à venir" — testé en base réelle (ajout, persistance après
  rechargement, suppression)
- **Calendrier 2 (`/parametrer/calendrier2`, scénarisation, 06/08/2026)** : vue calendrier
  synthétique — 12 `MiniCalendrier` (grille fluide `[grid-template-columns:repeat(auto-fit,minmax(170px,1fr))]`,
  `max-w-[900px]` pour plafonner à 4 colonnes même sur grand écran, jamais de resize continu d'une
  carte — le nombre de colonnes s'adapte, pas leur taille) + une légende (`TypeBadge` CPI/DJI/FERIE).
  Nav de second niveau sous Paramétrer, toggle séparé de la vue "Calendrier" existante. Section
  encore en scénarisation (pas de vérification systématique passée dessus par consigne explicite),
  mais son composant central est promu design system car destiné à être réutilisé :
  - **`components/ui/MiniCalendrier.tsx`** — composant DS pur/présentationnel (aucune notion
    DJI/CPI/férié dedans, tout passe par les props `tipoDuJour`/`estEnGroupe`), documenté dans
    `/design-system` avec des données figées (pas de hook). Règles de gestion (détail complet en
    JSDoc en tête du fichier — à lire avant toute réutilisation) :
    - Grille L-V (5 colonnes), week-ends jamais affichés, y compris dans le décompte d'une période.
    - Un jour = une pastille max ; en cas de conflit de type le même jour, l'appelant tranche (dans
      Calendrier : priorité férié > congé imposé (CPI) > demi-journée imposée (DJI), voir
      `VueCalendrierGrille.tipoDuJour` dans `CalendrierPage.tsx`).
    - Jours consécutifs → barre continue ("pilule") ; l'arrondi ne marque que les extrémités RÉELLES
      de la période (dates calendaires, week-ends inclus), jamais la fin d'une ligne d'affichage —
      un vendredi qui se prolonge le lundi suivant reste écarré des deux côtés. La continuité est
      décidée par l'appelant via `estEnGroupe` (ex. un jour férié à l'intérieur d'un congé n'interrompt
      pas la période même s'il change de couleur) ; un jour sans pastille (travaillé) interrompt
      toujours le groupe.
    - **Anti-seam** : les jours consécutifs de même groupe ET même apparence exacte sont fusionnés
      en un seul élément DOM (`grid-column: span N`, sous-grille interne pour aligner les chiffres)
      plutôt que plusieurs `<span>` collés — élimine les liserés de sous-pixel entre jours de même
      couleur. Un changement de couleur (ex. férié au milieu d'un congé) reste un élément séparé
      (frontière réelle, pas un artefact) mais garde l'arrondi de groupe.
    - Survol d'un jour quelconque de la période → toute la période en `brightness-110` (état porté
      par un `groupeId` commun, pas par jour) ; pas de scale/liseré au survol, ça casse la
      continuité visuelle d'une barre groupée (essayé puis retiré).
    - Demi-journée (variante "moitié") : gauche = matin, droite = après-midi, moitié pleine = posée,
      l'autre à 45 % d'alpha (`color-mix`) — jamais fusionnée avec un voisin.
    - **Cas à la marge — variante "partage"** : un jour couvert à la fois par un congé imposé (CPI,
      jour plein) ET une DJI (demi-journée) ne doit pas faire disparaître silencieusement la DJI
      derrière le CPI. Le jour se partage alors en deux couleurs PLEINES (pas d'alpha, contrairement
      à "moitié") — chaque type sur sa vraie moitié réelle (matin/après-midi). Distinct de "moitié"
      qui n'a qu'une seule couleur avec sa version alpha en contrepoint.
  - Nouveau token couleur `--color-ferie` (or) et badge `TypeBadge code="FERIE"` (label "FE").
- **Popin "Congés imposés" (06/08/2026, layout initial — voir refonte 07/08/2026 plus bas)**,
  accessible depuis la légende de Calendrier 2 (carte CPI, icône `+`) — `ModalCongesImposes` dans
  `CalendrierPage.tsx`. `Modal` (`components/ui/Modal.tsx`) généralisé : `title` accepte un
  `ReactNode` (plus seulement `string`), header recentré (bouton fermer sorti du flux en absolu),
  `className` pour élargir le panneau (`max-w-md` par défaut ailleurs).
  - **`components/ui/DatePicker.tsx`** (nouveau composant DS) : remplace `<input type="date">` pour
    les champs Du/Au — `react-day-picker` avec un `disabled` prop qui grise/bloque directement les
    week-ends et jours fériés DANS le calendrier (le natif ne permet pas de styler des jours
    précis). Reste un vrai champ texte tapable (jj/mm/aaaa) en plus du clic calendrier — une date
    tapée n'est commise que si elle est complète, valide, et non désactivée. Locale FR, accent
    `--color-mint`.
  - **"soit N jours" = jours ouvrés, pas calendaires** : `joursOuvres()` compte L-V hors jours
    fériés, et déduit 0,5 pour chaque jour ouvré de la période qui a déjà une DJI posée (une DJI
    n'est pas disponible en entier). Même logique côté jour unique.
  - Alternative retenue pour ce besoin (weekends/fériés non sélectionnables) : `react-day-picker` +
    predicate `disabled`, plutôt qu'un calendrier maison ou juste une validation après coup — voir
    discussion dans l'historique de session si le sujet revient (bénéfices/risques de réutiliser
    cette brique pour `NouvelleDemandeForm` plus tard : logique de jour dispo oui, composants
    visuels tels quels non — DJI est une demi-journée, pas compatible avec le modèle `disabled`
    tout-ou-rien, et `NouvelleDemandeForm` a déjà sa propre UI demi-journée).
  - **Bug corrigé** : `supprimerCongeImpose`/`supprimerDjImposee`/`supprimerJourFerie`/
    `supprimerRegleAnciennete` utilisaient `.delete().select().single()`, qui exige exactement une
    ligne renvoyée et lève une erreur si la suppression ne trouve rien (double-clic, état local pas
    encore resynchronisé) — alors que la suppression a réellement eu lieu. Retiré le
    `.select().single()` dans les 4 fonctions ; un delete qui ne trouve rien n'est plus une erreur.
    Vérifié avec un double-clic volontaire en base réelle.
- Pose de congé à la demi-journée (05/08/2026) : le concept existait en base
  (`demandes_conges.demi_debut`/`demi_fin`/`nb_demi_journees`) mais n'était pas branché côté
  application. Formulaire "Nouvelle demande" : sélecteur "Durée" (Journée entière/Matin/Après-midi)
  sur un jour unique, deux sélecteurs indépendants (début/fin) sur une plage. Décompte réel calculé
  côté serveur (`calculerNbDemiJournees`), Historique affiche le vrai nombre de jours
  (`demande.nbDemiJournees`) au lieu d'une estimation calendaire. Corrigé au passage : bug de
  fuseau horaire dans `calculerNbDemiJournees` (dates locales `new Date(iso+"T00:00:00")` décalées
  d'un jour en UTC+1/+2, désormais en UTC explicite comme `lib/joursFeries.ts`) — vérifié en base
  réelle (jour unique matin/après-midi, plage multi-jours avec demi-journée de fin)
- **Popin "Demi-journées imposées" (07/08/2026)**, `ModalDjImposees` dans `CalendrierPage.tsx`,
  ouverte depuis la légende de Calendrier 2 (carte DJI, icône `+`) — devient le gabarit de
  référence repris ensuite par la popin CPI (voir plus bas). Deux colonnes de largeur fixe (comme
  DJI, popin `max-w-4xl`) : à gauche colonne "Sélection" (`bg-surface-app`) avec onglets
  Vendredis/Autre date ; à droite (`md:w-80`) le référentiel des DJI déjà posées, compteur
  `(N/16)`. Composants DS introduits à cette occasion :
  - **`SelectPille`** (local à `CalendrierPage.tsx` pour l'instant, candidat DS) : select stylé en
    pilule (fond + coins arrondis, chevron bas), remplace `SelectSouligne` partout (CPI compris,
    `SelectSouligne` supprimé). Prend `disabled` en compte pour un rendu grisé (ligne déjà posée).
  - **Hover → aperçu calendrier en contexte** : survoler une ligne déjà posée affiche un
    `MiniCalendrier` du mois concerné en `position: fixed`, ancré via `getBoundingClientRect()`
    capturé **dans le handler d'événement** (`onMouseEnter`), jamais recalculé en lisant un `ref`
    pendant le rendu — cette dernière approche donne des coordonnées incohérentes dans ce
    environnement de preview (position figée/mauvaise au premier hover). Toujours calé au même
    endroit (ancre = le conteneur de la liste, pas la ligne survolée).
  - Snippet cliqué sur le calendrier principal (`SnippetDji`) : suppression uniquement, pas
    d'édition de créneau depuis le calendrier (le créneau se change dans la popin).
- **Popin "Jours fériés" (07/08/2026)**, `ModalJoursFeries` — sur le même gabarit référentiel (liste
  seule, pas d'ajout/suppression manuels : les 11 fériés légaux sont fixes). Seule vraie décision
  annuelle : le **lundi de Pentecôte** (journée de solidarité), avec 2 boutons radio
  Travaillé/Férié. Persisté **sans nouvelle colonne** : "travaillée" = la ligne correspondante est
  simplement absente de `jours_feries` (réutilise `ajouterFerie`/`supprimerFerie`) ; la liste
  affichée s'appuie sur `joursFeriesLegaux(annee)` (référentiel fixe) et pas sur les lignes
  réellement en base, pour que la ligne Pentecôte reste visible (grisée, badge `Badge tone="warning"`
  "Travaillé") même absente de la DB. `Badge` (`components/ui/Badge.tsx`) gagne un `className`
  optionnel pour ce besoin.
- Clic sur une pastille du calendrier principal → snippet contextuel selon le type, priorité
  identique à l'affichage (férié > CPI > DJI) : `SnippetConge` (Modifier/Supprimer),
  `SnippetDji` (Supprimer), `SnippetFerie` (lecture seule, aucune action — un jour férié légal ne
  s'édite pas depuis le calendrier).
- **Popin "Congés imposés" refondue (07/08/2026)** sur le gabarit DJI ci-dessus (même tailles :
  popin `max-w-4xl`, colonne "Sélection" `md:w-64`, liste `md:w-80`) — `ModalCongesImposes`
  entièrement réécrite :
  - Colonne "Sélection" (gauche, `bg-surface-app`) : Du/Au empilés verticalement, chacun avec son
    `DatePicker` + `SelectPille` (fond `bg-mint-tint` autour du bloc, comme l'onglet "Autre date"
    de DJI) ; un seul jour (Du = Au) → un seul sélecteur (celui du bas), 3 options
    Journée/Matin/A. midi qui pilotent `demiDebut`+`demiFin` ensemble (évite la combinaison
    contradictoire d'un jour à la fois "après-midi au début" et "matin à la fin"). Bouton
    "+ Ajouter" (icône `PlusCircle`).
  - Liste (droite, "le cœur") : cliquer une ligne la charge en édition dans la colonne de gauche
    (surlignage `bg-mint-tint`, "Annuler"/"Supprimer" affichés) ; survol → aperçu calendrier en
    contexte comme DJI. Deux gabarits de ligne : un jour unique reprend exactement le gabarit DJI
    (encart jour + date + `SelectPille` actif Journée/Matin/A. midi + suppression) ; une **période**
    affiche un "gros composant" — deux mini-snippets Du/Au empilés et reliés par un connecteur
    vertical (`absolute` entre les deux encarts jour), chacun avec son propre `SelectPille`
    (Journée/A. midi au Du, Journée/Matin au Au), nombre de jours en sous-titre sous la date de fin,
    une seule corbeille pour toute la période. La modale ne se ferme plus après ajout/modification
    (seul "Fermer"/la croix le fait), comme DJI.
  - `Modal` gagne une prop **`align`** (`"center"` par défaut inchangé partout ailleurs, `"top"`
    pour DJI et CPI) — fixe le panneau à une position stable en haut de l'écran, indépendante de la
    hauteur du contenu (une liste plus ou moins longue ne doit pas déplacer visuellement la popin
    d'une ouverture à l'autre).
  - **CPI posable à la demi-journée, avec vraie persistance (07/08/2026)** : colonnes
    `demi_debut`/`demi_fin` (`demi_journee` enum, comme `demandes`/`demi_journees_imposees`)
    ajoutées à `conges_imposes` — migration lancée manuellement par Vincent dans le SQL editor
    Supabase (pas d'accès DB admin depuis cet environnement, seule la clé anon est dans
    `.env.local`), `supabase/schema.sql` mis à jour en conséquence. `CongeImpose`/`CongeImposeInput`
    (`lib/types.ts`) et `calendrier.repository.ts` étendus. Vérifié en base réelle (ajout à la
    demi-journée, persistance après rechargement complet, changement de créneau depuis la liste).
- **CPI non modifiable une fois posé (08/08/2026)** : décision produit — les DATES d'une période
  déjà créée ne sont plus éditables (plus de clic-pour-charger-en-édition, plus de bouton
  "Modifier" dans `SnippetConge`/`ModalCongesImposes` ; seule action restante sur une ligne :
  Supprimer). Le CRÉNEAU (demi-journée) reste ajustable directement via son `SelectPille` dans la
  liste (delete+recreate en interne, avec gestion d'erreur) — c'est la seule édition encore permise.
- **Promotion DS + documentation `/design-system` (09/08/2026)** : `SelectPille` et `JourBadge`
  promus de code local à `components/ui/` (import réel dans la page DS, jamais recréé
  visuellement). Nouvelles sections DS : popins référentielles DJI/CPI/Fériés, transitions, états
  hover.
- **Onglets année + compteurs de volume + publication (10/08/2026), `Calendrier2Page`/
  `VueCalendrierGrille`** :
  - Deux onglets année sur `/parametrer/calendrier2` : année en cours (icône `Eye` sur ses cartes
    légende, plus de `+` — cohérent avec "déjà live") et année N+1 "Brouillon" (icône `+`, cartes
    éditables).
  - `datesDuJourDeLaSemaine` (`lib/joursFeries.ts`) exclut désormais les jours fériés légaux — un
    1er janvier tombant un vendredi n'est plus proposé/coché par défaut comme DJI (bug trouvé en
    testant le paramétrage 2027, où le 1/01/2027 est un vendredi).
  - Cartes légende CPI/DJI/Fériés : compteur de volume posé (pas de cible/jauge, juste ce qui existe
    — `X jours`/`X demi-journées`/`X jours`, en toutes lettres, pastille `bg-surface-app` sous le
    libellé).
  - Colonne `parametrage_periode.valide_le` (timestamptz, nullable — migration manuelle en base
    réelle comme d'habitude) : `null` = brouillon, une date = publié. Bouton "Publier" (visible
    uniquement sur l'année non live, quand pas encore publié) + lien texte "Annuler la publication"
    (une fois publié) — `publierParametragePeriode`/`depublierParametragePeriode` dans
    `calendrier.repository.ts`, exposés par `useCalendrier`. **Le flag n'est pour l'instant lu par
    aucun écran salarié — voir "Zones grises" ci-dessous.**
  - Bandeau d'alerte (`bg-status-warning-bg`/`text-status-warning-fg`, pleine largeur, sous les
    onglets année) : affiché uniquement en décembre (`new Date().getMonth() === 11`), incite à
    paramétrer l'année suivante avant la fin de l'année.
  - **Pastilles de volume couleur + blocage de publication** : `classesPastilleVolume(valeur, cible)`
    — gris (0), orange (entamé, sous la cible), vert (cible atteinte pile), **rouge** (cible
    dépassée). Cible CPI fixe (`CIBLE_JOURS_CPI = 5`, constante en dur, pas de champ éditable —
    règle d'entreprise supposée stable) ; cible DJI = `parametrage.nbDemiJourneesCible` (déjà
    configurable, défaut 16). Le bouton "Publier" n'est actionnable que si CPI et DJI sont
    **exactement** à leur cible (`===`, pas `>=`) et qu'au moins un férié existe ; sinon il reste en
    variant `secondary` (gris/neutre, pas juste une opacité réduite sur le bouton vert — lecture plus
    claire de l'état "pas prêt").
  - **Mêmes pastilles reprises dans les 3 popins** (`ModalCongesImposes`/`ModalDjImposees`/
    `ModalJoursFeries`) : titre du haut de la popin CPI remplacé par la pastille `X/5 jours` ;
    en-tête de liste DJI ("Demi-journées imposées (N/16)") remplacé par la pastille `X/16
demi-journées` ; popin Fériés — pastille simple `X jours` (pas de fraction/cible, "remplis par
    défaut") posée sur la même ligne que le sélecteur Lundi de Pentecôte, poussé à droite.
  - **Onglet "Vendredis" de la popin DJI** : survoler une ligne déjà cochée (coche verte) la
    transforme en poubelle rouge (`supprimerDate` — supprime toutes les demi-journées DJI de cette
    date, donc 1 ou 2 enregistrements si "Journée" complète).
  - **Sélecteur de créneau de la liste "cœur" DJI** gagne l'option "Journée" (comme les autres
    `SelectPille` de l'app) : la choisir AJOUTE la demi-journée manquante du même jour plutôt que de
    remplacer la ligne courante (les deux demi-journées restent deux lignes distinctes dans la
    liste, `changerCreneau` mis à jour en conséquence).

**Important — à garder en tête pour plus tard** : le système de paramétrage (CPI/DJI/Fériés,
publication) est amené à avoir un **impact direct sur le dashboard collaborateur** une fois branché
(cf. le flag `valide_le` actuellement lu par aucun écran salarié, voir "Zones grises" ci-dessous) —
quelle que soit la logique retenue pour la validation/publication, elle doit rester compatible avec cet
usage futur, pas juste avec l'écran admin actuel.

**Idée non développée (10/08/2026)** : déplacer le pilotage du volume cible CPI (aujourd'hui la
constante `CIBLE_JOURS_CPI`, non éditable) et DJI (déjà éditable via `nbDemiJourneesCible`) dans
Paramétrer > Congés & RTT (`/parametrer/conges-rtt`) plutôt que (ou en plus de) Calendrier 2 — ce
serait plus cohérent avec le reste du paramétrage de règles d'acquisition/quotas qui vit déjà sur cet
écran. Pas encore développé, juste noté pour la suite.

**Zones grises à trancher — système temporel et de publication du Calendrier** (10/08/2026, notées
suite à une question de Vincent sur comment tester tout ça) :

- Le flag `valide_le` (publié/brouillon) ne change actuellement **rien** pour les salariés — aucun
  écran (Poser, Historique, Congés & RTT) ne le consulte. "Publier" est pour l'instant un état
  purement déclaratif/visuel côté admin, pas encore une vraie porte d'accès.
- Aucune règle ne détermine QUAND l'onglet "année N+1 - Brouillon" doit apparaître (aujourd'hui :
  toujours visible, à côté de l'année en cours, sans condition de date).
- Pas de mécanisme pour créer une 3e année (N+2) le moment venu — `parametrage_periode` se crée
  implicitement au premier ajout DJI/CPI/férié pour une année donnée, jamais par une action
  explicite "créer l'année suivante".
- Pas de relance/notification si le paramétrage N+1 n'est pas publié à l'approche du 01/01 (le
  bandeau de décembre est un premier pas visuel, pas une vraie relance).
- ~~Tester ces comportements conditionnés par la date est aujourd'hui bricolé~~ (→ **livré le
  10/09/2026**) : `lib/aujourdhui.ts` + `DateOverrideBanner.tsx` (bandeau au-dessus de la nav,
  visible uniquement en local — `process.env.NODE_ENV !== "production"`, s'élimine du bundle prod).
  Différent de la piste envisagée (paramètre d'URL `?date=`) : un vrai bandeau avec sélecteur de
  date, persisté en `localStorage` plutôt que dans l'URL — recharge la page au changement pour que
  tout reparte d'un état frais. Branché sur le moteur de soldes
  (`lib/data/soldes.repository.ts`, tous les `dateReference ?? new Date()`), le Calendrier (bandeau
  de décembre, bascule d'année "live") et `todayISO()` (`lib/format.ts`, utilisée par plusieurs
  repositories). **Portée volontairement limitée à ce premier passage** : les dizaines d'autres
  `new Date()` de l'app (filtres "année en cours" cosmétiques sur Suivre/Poser) ne sont pas
  branchés — à étendre au cas par cas si le besoin se confirme. Testé de bout en bout : régler
  15/12/2026 fait apparaître le bandeau d'alerte décembre sur `/parametrer/calendrier2`, "Revenir à
  aujourd'hui" le fait disparaître.

**Debug / dette technique** :

- **`SelectPille` (`components/ui/SelectPille.tsx`) — halo de focus non résolu (10/08/2026)** :
  au clic/focus clavier sur le `<select>`, un halo bleu/mauve apparaît autour de la pilule
  (visible sur les sélecteurs de créneau DJI/CPI). Tentative de fix : `outline-none` +
  `focus-visible:ring-2 focus-visible:ring-mint` posés sur le `<select>` — n'a **pas** résolu le
  problème (confirmé par Vincent après vérification visuelle réelle, malgré une classe CSS
  correcte à l'inspection). Cause probable non confirmée : le halo peut venir du navigateur/OS
  lui-même (rendu natif du `<select>`, hors contrôle CSS complet — voir aussi la remarque sur le
  style natif de la LISTE déroulante elle-même, non stylable). À reprendre avec un vrai test
  visuel humain (l'environnement d'agent automatisé ne reproduit pas de façon fiable l'état
  `:focus-visible` d'un `<select>` natif, donc la vérification IA seule ne suffit pas ici).

**Ancien écran Calendrier supprimé (10/08/2026)** : la route `/parametrer/calendrier` et tout le
code exclusif à cet écran ont été retirés (`app/(app)/parametrer/calendrier/page.tsx`,
`VueAnneeEnCours`, `VueParametrageAnneeAVenir`, `FormulaireParametrageAnneeAVenir`,
`BlocJoursFeries`, `BlocCongesImposes`, `CongeImposeRow`, `BlocDjImposees`, `DjImposeeCard`, et
l'export `CalendrierPage` dans `CalendrierPage.tsx`), ainsi que le code devenu mort qu'il était seul
à utiliser : `validerParametrage` (`hooks/useCalendrier.ts`) et `remplacerDjImposees`
(`lib/data/calendrier.repository.ts`). **Calendrier 2 est désormais LE seul écran Calendrier** —
route et nom de fichier restent `calendrier2`/`Calendrier2Page` pour l'instant (renommage pas fait,
voir Backlog.md si on veut nettoyer ça un jour), mais le libellé nav ("Calendrier 2" → "Calendrier"
dans `components/layout/tabs.ts`) et le titre de la page ("Calendrier 2 (scénarisation)" →
"Calendrier") ont été mis à jour pour ne plus laisser penser qu'il s'agit d'une scénarisation
temporaire.

**Accueil 2 (scénarisation, 11/08/2026)** — duplicata de l'accueil collaborateur
(`components/dashboard/Dashboard2Page.tsx`, route `/accueil2`) pour itérer sur l'évolution de la
page "Poser" sans toucher à l'écran en prod (même logique que Calendrier 2 en son temps) :

- Cartes solde (`SoldeCard`) réutilisent maintenant le vrai `TypeBadge` (variant cercle) au lieu
  d'un simple point coloré ; libellé texte redondant sous le badge retiré. Nouvel export
  `classeFondTypeBadge`/`classeFondAttenueTypeBadge` dans `TypeBadge.tsx` pour réutiliser la
  palette couleur hors du badge (pastilles de calendrier) — les classes d'opacité atténuée
  (`bg-cp/50`, etc.) sont écrites en toutes lettres exprès : une classe Tailwind construite par
  concaténation à l'exécution (`` `${classe}/50` ``) n'est jamais générée par le compilateur, qui ne
  scanne que les chaînes littérales du code source (bug rencontré et corrigé : pastilles
  invisibles).
- Renommage CPT → **CPA** (Congés Payés en Acquisition) sur toute l'app — plus fidèle à ce que
  représente ce solde ("En cours d'acquisition, à poser à partir de..."). Touche
  `TypeBadge.tsx`, `SoldeCard.tsx`, `app/globals.css` (`--color-cpa`), `lib/types.ts`
  (`Soldes.cpa`), le mock, `RequestRow`/`NouvelleDemandeForm`/`DesignSystemPage`.
- Bloc "Demandes en cours"/"Prochains congés" remplacé par une grille de 12 `MiniCalendrier`
  (même gabarit fluide que Paramétrer > Calendrier —
  `max-w-[900px] [grid-template-columns:repeat(auto-fit,minmax(170px,1fr))]`, 4×3 sur desktop),
  réordonnée pour commencer par le mois en cours, + colonne latérale "En attente de validation"
  (réutilise `RequestList`/`RequestRow`, juste réduite en largeur). Pas de légende pour l'instant.
- Le calendrier affiche deux sources fusionnées avec une priorité d'affichage : **demande
  personnelle du collaborateur** (couleur pleine si validée, atténuée à 50% si en attente) >
  **jours communs** (Fériés > CPI > DJI, DJI en variante `moitie` matin/après-midi comme sur
  Calendrier admin). Un chevauchement demande perso / CPI-DJI reste un cas marginal, non géré
  finement ici (voir item Backlog "scan de chevauchement CPI/DJI"). Clic sur un jour avec demande
  perso → popover détail (`SnippetDemande`, nouveau composant local, pas encore promu DS).
- Règle de visibilité des jours communs par année : **Fériés toujours visibles**, même sur une
  année pas encore publiée (fixes, connus à l'avance). **CPI/DJI de l'année EN COURS toujours
  visibles** (déjà réels/en vigueur) ; ceux de l'**année À VENIR** seulement si publiée
  (`parametrage_periode.valide_le`). Bug trouvé et corrigé en cours de route : l'année en cours n'a
  jamais de bouton "Publier" (n'apparaît que pour `!estAnneeLive`), donc son `valide_le` ne
  serait jamais renseigné — la condition de visibilité CPI/DJI doit donc explicitement
  court-circuiter la vérification de publication quand `annee === new Date().getFullYear()`.

**Fériés auto-seedés en base (11/08/2026)** — le concept "il faut cliquer Pré-remplir puis espérer
que ce soit fait pour chaque année" s'est révélé fragile : en testant Accueil 2, le 1er janvier
2027 n'apparaissait pas comme férié — la popin Fériés de Calendrier 2 affiche TOUJOURS les 11
fériés légaux de référence (`joursFeriesLegaux(annee)`) qu'ils soient réellement en base ou non
(seul le cas Pentecôte est vérifié contre la vraie donnée), ce qui masquait le fait que la ligne
"1er janvier" n'avait en réalité jamais été insérée pour 2027 (résidu des tests de publication
plus tôt dans la session). Décision : les 10 fériés à date fixe (tout sauf le lundi de Pentecôte)
sont désormais **auto-seedés à chaque chargement d'une année** dans `useCalendrier`
(`hooks/useCalendrier.ts`, fonction `feriesFixes` + `preRemplirJoursFeriesLegaux` appelé au lieu
d'un simple `fetchJoursFeries` dans l'effet de chargement) — idempotent (n'insère que ce qui
manque), plus besoin de l'action manuelle "Pré-remplir". Le lundi de Pentecôte reste volontairement
exclu de l'auto-seed : c'est la seule vraie décision annuelle (Travaillé/Férié), on ne veut jamais
écraser un choix déjà fait ni le présumer. Vérifié : 2027 passe de 10 à 11 fériés en base après le
fix, sans toucher au choix Pentecôte existant. La popin Fériés (référentiel affiché vs données
réelles) reste elle-même potentiellement trompeuse pour Delphine — voir item Backlog dédié.

**Espace Manager — `/suivre` (13/08/2026)** : première version posée. "Demandes à traiter" (liste
équipe des demandes en attente, Approuver en un clic / Refuser via popin avec commentaire
facultatif — `demandes.repository.ts` : `fetchDemandesEquipe`, `validerDemande`, `refuserDemande`)

- "Salariés" (avatar, nom, soldes CP/RTT/CPA réels par salarié — voir entrée "Soldes CP/RTT/CPA
  calculés en réel" plus bas, ajoutée après coup dans la même session). Nav "Suivre" activée dans
  `niveau1.ts`/`tabs.ts`,
  protégée dans `proxy.ts` comme `/parametrer`. Notifications email, relance J+nn, sync agenda Proton
  : hors scope, à reprendre une fois le service email choisi (voir Backlog.md).

Bug trouvé et corrigé en construisant cet écran : `fetchDemandes()` (Accueil/Historique) ne
filtrait pas explicitement par `utilisateur_id`, comptant sur la RLS seule — un manager récupérait
donc ses propres demandes ET celles de toute l'entreprise mélangées, affichées comme si elles
étaient siennes sur son propre Accueil. Fix : filtre explicite `.eq("utilisateur_id", ...)`.

**"Manager" = directeur, autorité globale (13/08/2026)** : décision produit clarifiée en
construisant `/suivre` — les comptes `manager` sont les directeurs de l'entreprise, hiérarchiquement
au-dessus de tout, sans équipe spécifique : ils ont autorité sur **tous** les salariés, pas un
sous-ensemble rattaché. Les policies RLS scopées via `manager_salaries`/`is_manager_of()` (sur
`utilisateurs`, `soldes`, `demandes_conges`) ont donc été remplacées par un accès manager = tout le
monde en lecture (+ validation des demandes), à l'instar de l'admin. `manager_salaries` et
`is_manager_of()` restent en base, inutilisées, au cas où une délégation plus fine reviendrait un
jour — voir [BASE-DE-DONNEES.md](BASE-DE-DONNEES.md). Migration SQL fournie à faire tourner par
l'utilisateur dans l'éditeur SQL Supabase (comme d'habitude, pas d'exécution automatique par
l'agent).

**Soldes CP/RTT/CPA calculés en réel (13/08/2026)** : `soldes.repository.ts` n'est plus mocké.
Calcul à la volée (pas de job planifié, pas de lecture/écriture de la table `soldes` elle-même) à
partir de `regles_acquisition`/`regles_anciennete` (déjà réels, Paramétrer > Congés & RTT) et des
demandes déjà décidées — formule et arbitrages actés en discussion avec Vincent (pas via
`documentation-conges/`, toujours non dépouillé) :

- **CP** : capital fixe pour la période en cours = accrual complet de la période **précédente**
  (12 mois × taux mensuel × prorata temps partiel) + bonus ancienneté (le plus favorable, non
  cumulable) + **report** du CP non consommé de la période précédente (**un seul niveau de
  report, pas de cascade** — le collaborateur consomme toujours son solde avant qu'un report à
  deux niveaux n'ait de sens, cas jugé inexistant en pratique) − CP déjà **validés** consommés sur
  la période en cours.
- **CPA** ("Congés Payés en Acquisition") : accrual mensuel **en cours** pour la période CP
  **suivante** (pas encore commencée, grossit chaque mois) − CP anticipés déjà validés dessus
  (`is_anticipation = true`).
- **RTT** : accrual mensuel depuis le début de sa période − RTT validés sur cette période. Pas
  d'ancienneté, pas de report (perdus en fin de période, confirmé).
- **Temps partiel** : `taux_activite` proratise le taux d'acquisition mensuel (CP et RTT).
- **Granularité mensuelle uniquement** : mois calendaires entiers écoulés, jamais de dixième de
  mois — décision explicite pour rester simple.
- Chaque catégorie expose aussi `valeurApresAttente` (solde ci-dessus moins les jours **en
  attente** de validation, retrait non définitif) — calculé mais **pas encore affiché dans l'UI**,
  à faire si besoin.

`useSoldes(utilisateurId?)` accepte désormais un id optionnel (Accueil : soi-même ; `/suivre` :
n'importe quel salarié, la RLS élargie manager/admin du 13/08/2026 le permet). Le disclaimer
"Données de démonstration" retiré de `DashboardPage.tsx`. `soldes.mock.ts` supprimé. La table
`soldes`/`historique_soldes` reste en base pour un futur usage (correction manuelle par Delphine)
mais n'est pas lue par ce moteur.

**Auto-validation manager + feed d'historique de solde CP + régulation Delphine (13/08/2026)** :

- `fetchDemandesEquipe()` inclut désormais les propres demandes du manager connecté (plus de
  filtre d'exclusion) — un manager (directeur, personne au-dessus pour valider à sa place) peut
  s'auto-valider ses congés depuis `/suivre`, testé de bout en bout (Olivier a approuvé sa propre
  demande, solde recalculé correctement).
- **Table `ajustements_solde`** (nouvelle, migration fournie et appliquée par l'utilisateur) :
  régulation manuelle du solde par Delphine — `utilisateur_id`, `type_absence_id`, `delta_jours`
  (signé), `motif`, `auteur_id`. Volontairement **indépendante** de `soldes`/`historique_soldes`
  (non exploitées, le solde est calculé à la volée) pour ne pas réintroduire de risque de
  désynchronisation. RLS : lecture manager/admin, écriture admin uniquement. Intégrée au calcul du
  solde CP de la période en cours dans `soldes.repository.ts` (`sommeAjustements`).
- **Popin "Historique CP"** (`components/suivre/HistoriqueSoldeModal.tsx`, ouverte au clic sur le
  solde CP d'un salarié dans `/suivre`) : feed groupé par mois, du 1er mois de la période jusqu'au
  mois en cours (même sans mouvement, "Pas d'événement"). Chaque mois replié par défaut ; un
  stabilo (`bg-status-warning-bg`) + chevron affiche "N événements" et déroule au clic. Congés
  validés en vert (`CP : du JJ/MM au JJ/MM`), régulations en rouge/vert selon le signe
  (`Régul (JJ/MM)`). Formulaire de régulation (delta + motif obligatoire) réservé à l'admin
  (`peutReguler`), visible sous "Solde actuel".
- `fetchHistoriqueCp(utilisateurId)` (nouveau, `soldes.repository.ts`) et
  `useHistoriqueSoldeCp(utilisateurId)` (nouveau hook) — même moteur de calcul que `fetchSoldes`
  (capital + report), mais expose le détail mois par mois plutôt qu'un seul total.
- **`SoldeMoisBloc`** (`components/ui/SoldeMoisBloc.tsx`) — le bloc "mois" (pill + stabilo
  événements + mouvements dépliables + ligne de solde de clôture) extrait en composant du design
  system, documenté sur `/design-system` aux côtés de `TypeBadgePillEnhanced`
  (`components/demandes/TypeBadge.tsx`, pill agrandie pour les soldes de premier plan). Réutilisable
  pour un futur feed RTT sans dupliquer le rendu.
- Vocabulaire : "mouvement" renommé "événement" dans l'UI (mais le type `MouvementSolde` et le
  champ `mouvements` gardent leur nom en code, changement cosmétique seulement).
- **Zone grise identifiée, pas encore tranchée** : les CP posés en anticipation
  (`is_anticipation = true`) pendant une période P-1 pour des dates tombant dans la période P
  suivante ne sont déduits nulle part une fois P devenue la période en cours (exclus du calcul CP
  car `is_anticipation = false` filtré, et sortis de la fenêtre CPA qui ne regarde plus que
  P+1). Diagnostiqué en discussion avec Vincent, correctif proposé (ne plus filtrer
  `is_anticipation` dans le calcul du capital consommé de la période en cours) mais **pas encore
  appliqué** — Vincent n'était "certain de rien" sur ce point, à retrancher avant de corriger.

**Export paie (14/08/2026)** — sous-rubrique `/suivre/paie` (`CongesPaiePage.tsx`), visible
manager + admin comme le reste de `/suivre` :

- **Encart "Congés consommés"** au-dessus de "Suivi des demandes" (`CongesConsommesCard.tsx`) —
  récap CP/RTT/CPA/CSS de la période, clique vers le détail. Période par défaut **25→24**
  (`periodePaieParDefaut`, `lib/periodePaie.ts` — cycle de transmission à la comptable), modifiable
  via deux champs date sur la page détail.
- **Table par collaborateur** (`fetchCongesConsommesPeriode`, `demandes.repository.ts`) — CP, RTT,
  Congés anticipés, Congé sans solde. Chaque cellule : total en jours (aligné sur le "j", largeur
  fixe `w-10 text-right`) + une pill par période (contour couleur du type, point de statut en tête).
- **Jours non validés comptés dans le total dès maintenant** (décision explicite, cas à la marge de
  régularisation, pas encore de logique fine de report) — distingués uniquement par la couleur du
  point : **vert** validé, **orange** en attente, **rouge** annulé (voir plus bas). Le CSV exporté
  exclut les dates annulées de la liste entre parenthèses mais garde le total cohérent.
- **Pills cliquables → panneau de détail** (card `md:sticky md:top-4`, le tableau passe en
  `md:flex-1` pour lui laisser la place plutôt que de se décaler façon overlay — testé et écarté un
  positionnement `fixed`/`absolute` qui débordait ou flottait n'importe où) :
  - Congé **en attente** : commentaire (motif/traçabilité) + deux CTA **Valider**/**Refuser**
    (réutilisent `validerDemande`/`refuserDemande` existants — même action réelle que "Demandes à
    traiter", pas un mécanisme parallèle).
  - Congé **validé ou annulé** : CTA masqués derrière un lien discret **"Régularisation"**
    (chevron, replié par défaut — la régularisation est exceptionnelle, ne doit pas être la
    première chose visible). Une fois déplié : commentaire + un seul bouton, qui dépend du statut —
    **Supprimer** (validé → annulé, nouvelle fonction `regulariserDemande`) ou **Restaurer**
    (annulé → validé, réutilise `validerDemande`).
- **Statut "annulé" exposé côté app** (`StatutDemande` gagne une 4e valeur, `STATUT_DEPUIS_DB`
  mappe `annulee`→`annulé`, `StatusBadge` gagne une entrée `Ban`/rouge) — jusqu'ici `annulee`
  n'était qu'un statut DB théorique (aucune demande n'y passait en pratique). Décision de traçabilité
  prise en cours de route (l'utilisateur a testé "Supprimer" une fois, remarqué que la demande
  disparaissait purement et simplement du tableau, puis demandé à la garder visible) : les congés
  annulés **depuis cette page** restent affichés dans le tableau (pill avec point rouge **avant** la
  date, même format que vert/orange — un essai avec barré + point en fin de pill a été fait puis
  écarté), exclus du total, cliquables pour repasser en mode Régularisation → Restaurer.
  `fetchCongesConsommesPeriode` inclut donc désormais `validee`/`en_attente`/`annulee` (pas
  `refusee`, jamais pertinent ici).
- **Case "Validés uniquement"** dans la barre de filtres — masque les collaborateurs/lignes qui
  n'ont que du non-validé ou de l'annulé sur la période, sans changer le calcul.
- **`devalidee_par`/`date_devalidation` finalement pas utilisées** pour ce flux — voir
  [BASE-DE-DONNEES.md](BASE-DE-DONNEES.md), point de modélisation dédié.
- Colonne du tableau resserrée (`px-3`, avatar `Avatar` + nom, en-têtes centrés `text-ink-500`,
  cellule vide sans "0" — juste rien) plutôt que la première version plus large ; bouton
  "Exporter (CSV)" en `variant="primary"` (pas secondary, décision finale après itération).
- **Nettoyage en route** : un panneau latéral "Relecture avant transmission" (liste de toutes les
  demandes non validées de la période avec case à cocher inclure/exclure du calcul) a été construit
  puis entièrement retiré — jugé peu utile après coup, le cas réel étant rare et déjà couvert par la
  régularisation du mois suivant. Gardé en tête si le besoin revient sous une autre forme : ne pas
  reproduire tel quel (mécanisme de coche jamais branché à une vraie action, juste un filtre
  d'affichage local).
- **Trois bugs de stabilité trouvés et corrigés en repassant sur la fonctionnalité** (14/08/2026,
  suite à une relecture demandée explicitement par Vincent — "certains composants me semblent pas
  stables") :
  - **Totaux incohérents entre l'encart et le détail** : `CongesConsommesCard.calculerTotaux`
    (encart `/suivre`) sommait toutes les demandes de la période sans exclure les annulées, alors
    que `CongesPaiePage.grouperParCollaborateur` (détail `/suivre/paie`) les exclut — les deux
    écrans affichaient des totaux différents pour la même période dès qu'une régularisation avait eu
    lieu. Même exclusion (`statut !== "annulé"`) ajoutée aux deux endroits.
  - **Course entre actions concurrentes** : rien n'empêchait de cliquer sur une autre pill (ou de
    changer Du/Au/le filtre) pendant qu'une action Valider/Refuser/Supprimer/Restaurer était encore
    en vol — la résolution tardive de la première action (`setSelectionId(null)` dans son `finally`)
    pouvait fermer le panneau d'un item différent de celui réellement concerné. Corrigé en
    verrouillant (`disabled={enCours}`) les pills, les champs Du/Au, la case "Validés uniquement" et
    le bouton fermer du panneau pendant qu'une action est en cours.
  - **Panneau qui écrase le tableau en dessous de `xl` (1280px)** : le layout côte à côte
    (`flex-row`) s'activait dès `md` (768px), mais le panneau fixe (`w-80` = 320px) et le
    `min-w-[640px]` du tableau ne tiennent pas ensemble dans l'espace disponible sur un écran de
    laptop courant (1024–1279px) — le tableau se retrouvait compressé sous son propre minimum,
    deux colonnes entières sortant du cadre visible sans indication claire de scroll horizontal.
    Le seuil du layout côte à côte (conteneur, largeur du tableau, position/largeur du panneau) est
    passé de `md:` à `xl:` — en dessous, panneau et tableau s'empilent proprement au lieu de se
    disputer la largeur.

**Accueil 2 devient l'unique écran Accueil (14/08/2026)** : direction validée après scénarisation
(voir entrée du 11/08/2026 ci-dessus) — l'ancien `DashboardPage.tsx` (calendrier/prochains congés en
listes) est supprimé, `app/(app)/page.tsx` rend désormais `Dashboard2Page` sur la route `/`. La route
`/accueil2`, devenue redondante, est supprimée (404 volontaire). Nav : l'entrée "Accueil 2" retirée
de `POSER_TABS` (`components/layout/tabs.ts`), il ne reste qu'une seule entrée "Accueil" → `/`.
Composant/fichier **pas renommés** (`Dashboard2Page`/`Dashboard2Page.tsx` gardent leur nom "2"
historique) — même situation que `Calendrier2Page` en son temps, item ajouté au Backlog pour
regrouper ce nettoyage cosmétique le jour où il sera fait.

**Historique refondu en tableau + filtre pill standardisé (14/08/2026)** :

- `/historique` passe d'une liste de cartes (`RequestList`) à un vrai tableau
  (`components/historique/HistoriqueTable.tsx` : Type/Dates/Nbre jours/Posé le/Validé le/Statut,
  colonnes "Posé le"/"Validé le" masquées sous `md`). Composant présentationnel pur (prend
  `demandes` en props), pensé dès le départ pour être réutilisé ailleurs avec un sous-ensemble de
  demandes.
- Filtres : statut (Toutes/**En validation**/Validées/Refusées) + période (Année en cours / Période
  de référence CP / plage personnalisée Du-Au), regroupés avec le tableau dans une seule card.
  `periodeReferenceCp()` (`lib/periodeReferenceCp.ts`) extrait en utilitaire partagé — même calcul
  que l'onglet "Période de référence" de `Dashboard2Page`, plus de duplication entre les deux.
- **Nouveau standard DS `FiltrePill`** (`components/ui/FiltrePill.tsx`, `SelectFiltrePill`/
  `InputFiltrePill`) — pill contour mint, `text-xs`/`px-2.5 py-1` (une première version plus
  spacieuse s'est avérée trop massive). C'est désormais LE composant à utiliser pour tout filtre de
  tableau ; distinct de `SelectPille` par l'usage (filtre de page vs créneau en popin DJI/CPI), pas
  par la taille. Documenté sur `/design-system`. Appliqué à Export paie (`CongesPaiePage.tsx`) et
  Utilisateurs (`UtilisateursListPage.tsx`) en plus d'Historique.
- `Demande.dateDecision` exposé côté app (`date_decision` n'était sélectionné nulle part côté
  repository jusqu'ici) pour la colonne "Validé le".
- Essai puis retour en arrière : intégrer `HistoriqueTable` (4 dernières entrées, sans filtres) sur
  l'Accueil à la place du bouton "En attente de validation", avec un lien "Tout voir" vers
  `/historique`. Jugé "moche" après coup — **revert complet sur `Dashboard2Page.tsx`**, le bouton
  "En attente de validation" (+ sa popin) est resté en place. Le composant `HistoriqueTable` et le
  reste d'Historique restent inchangés ; seule l'intégration sur l'Accueil a été annulée. Si l'idée
  revient, retenir que le style du bloc lui-même posait problème, pas le principe.

**Audit d'incohérences UI + harmonisation des cards de tableau (14/08/2026)** — Vincent a demandé un
état des lieux ("beaucoup d'incohérence, c'est pas très clair") après la refonte d'Historique.
Incohérences relevées, traitées dans l'ordre où elles seront reprises :

1. **Cards de tableau sans arrondi ni ombre — fait.** Historique n'avait ni l'un ni l'autre
   (demandé explicitement plus tôt), Export paie et Utilisateurs avaient les deux. Les deux
   `rounded-card` retirés des wrappers de tableau (`CongesPaiePage.tsx`, `UtilisateursListPage.tsx`)
   — l'ombre (`shadow-sm`) reste pour l'instant, pas encore retirée sur ces deux écrans. `EmptyRow`
   (`components/ui/EmptyRow.tsx`) avait lui aussi `rounded-card` — retiré également (il s'affiche à
   l'intérieur de ces mêmes tableaux, incohérence directe sinon), impact sur tous ses appelants
   (Historique, Export paie, Utilisateurs, Suivre, Calendrier — un seul composant partagé).
2. **En-têtes de colonnes — fait.** Export paie et Utilisateurs alignés sur Historique (majuscules
   espacées, `uppercase tracking-wide`) ; sur Utilisateurs, `ThTriable` (colonnes triables) avait sa
   propre classe de bouton qui ne l'héritait pas de la ligne parente, corrigé au passage. Au
   passage : le tri sur la colonne Nom retiré (jugé inutile, données déjà triées alphabétiquement
   par défaut), seule "Date d'entrée" reste triable.
3. **Position des filtres** — Historique/Export paie : filtres dans la même card que le tableau.
   Utilisateurs : filtres au-dessus, hors card. Pas encore harmonisé.
4. **Format des dates** — deux langages coexistent : texte ("12 juin au 16 juin",
   `formatPeriodeDemande`) et pill numérique ("12/08 - 14/08", Export paie/Historique). Pas de règle
   explicite sur lequel utiliser quand. Pas encore tranché.
5. **Représentation du statut** — `StatusBadge` (pill + icône) sur Historique vs point de couleur
   "fait main" dans les pills de date d'Export paie pour le même concept. Pas encore harmonisé.
6. **En-têtes de page** — certaines pages ont `BackHeader` (flèche retour : Nouvelle demande, fiche
   Utilisateur), d'autres un `<h1>` simple sans retour (Historique, Export paie, Utilisateurs). Pas
   de règle explicite sur quand utiliser lequel, pas encore tranché.

Points 1 et 2 faits ; points 3 à 6 restent à traiter — voir Backlog.md.

**"Suivre les demandes" (14/08/2026)** — nouvelle sous-rubrique `/suivre/demandes`, 3e onglet de
`/suivre` (visible admin + manager, comme le reste de la section) :

- Reprend `HistoriqueTable` telle quelle (même composant que `/historique`) sur
  `fetchDemandesEquipe()` (toute l'entreprise) au lieu de `fetchDemandes()` (soi-même) — nouvelle
  prop `avecCollaborateur` sur `HistoriqueTable` (type discriminant `Demande[]`/`DemandeEquipe[]`
  selon la prop) qui ajoute une colonne Collaborateur (avatar + nom) en tête de ligne, factorisée
  via une fonction interne `cellulesCommunes()` réutilisée dans les deux branches de rendu.
- Filtres, dans l'ordre : **Type** (Tous les types + les 7 codes de `TypeBadgeCode` posables par un
  salarié, CPA compris) → **Statut** (Tous les statuts/En validation/Validés/Refusés, libellés au
  masculin) → **Collaborateur** (liste dérivée des demandes chargées, pas figée en dur) → **Période**
  (Année en cours/Période de référence CP/plage personnalisée — même logique que `/historique`).
  Même standard `FiltrePill` que partout ailleurs.
- `SuivreDemandesPage.tsx` est volontairement très proche de `HistoriquePage.tsx` (même structure de
  filtres statut/période, dupliquée plutôt que factorisée pour l'instant — à revoir si un 3e écran du
  même genre apparaît).

**"Suivre les soldes" + détail du solde CP (14/08/2026)** — nouvelle sous-rubrique
`/suivre/soldes`, 4e onglet de `/suivre` (même protection que le reste de la section) :

- **`SuivreSoldesPage.tsx`** : tableau Collaborateur/CP/RTT/CPA de tous les salariés actifs, mêmes
  conventions de card/en-têtes que le reste de `/suivre` (pas d'arrondi ni d'ombre, en-têtes
  majuscules, filtres dans la même card que le tableau). Filtre Collaborateur en `SelectFiltrePill`
  (même construction dérivée des données chargées que sur `SuivreDemandesPage`). Une ligne =
  un `useSoldes(utilisateur.id)` séparé (composant `LigneSolde`, pas de batch) — pas de route soldes
  groupée, et les Rules of Hooks interdisent d'appeler le hook en boucle dans un seul composant.
  Table plafonnée à `md:max-w-[900px]` (colonne de droite vide) tant qu'aucun panneau n'est ouvert,
  passe à `xl:flex-1` sinon — même pattern de docking que Export paie (seuil `xl:`, pas `md:`, pour
  la même raison de layout cassé sur un écran laptop 1024–1279px, voir "Export paie" ci-dessus).
- **Pill CP cliquable → `SoldeCpDetailPanel.tsx`** (nouveau, panneau latéral droit `xl:sticky`,
  ouvert au clic sur la pill CP d'un salarié — seul CP a un historique détaillé pour l'instant,
  comme la popin `HistoriqueSoldeModal` existante ailleurs dans l'app). Header : avatar + nom du
  salarié en gras (style titre), "Détail du solde CP" en sous-titre gris juste dessous (ordre
  volontaire : le nom est l'information principale du panneau, pas le libellé de la fonctionnalité).
  Table "Événements" à 3 colonnes (Événement/Jours/Solde, ces deux dernières centrées avec leur
  contenu) — **à plat**, pas de repli par mois comme `HistoriqueSoldeModal` (ici on veut tout voir
  d'un coup, du solde N-1 jusqu'à aujourd'hui) :
  - Ligne "Solde N-1 - {date de début de la période de référence}" en pill contour bleu (couleur
    CP) — solde de départ de la période.
  - Un événement par CP validé, pill identique à la colonne Dates d'Export paie (contour couleur du
    type + point de statut, pas de mention "CP" dans le libellé puisque la colonne est déjà 100%
    CP) — point **vert**. Jours négatifs affichés en **bleu (couleur CP)**, pas en rouge (décision
    explicite : le rouge est réservé aux statuts refusé/annulé ailleurs dans l'app, un jour posé
    validé n'est pas une erreur).
  - Pied de table "Solde actuel" avec `TypeBadgePillEnhanced`.
- **État "déclenché" — lien visuel entre l'indicateur et le panneau ouvert** : tant que le panneau
  est ouvert pour un salarié, sa pill CP dans le tableau **s'inverse** (fond blanc/transparent,
  texte + contour couleur CP — `TypeBadge variant="outline"` au lieu de `variant="pill"`) au lieu du
  fond plein blanc-sur-bleu habituel. Piloté par un simple `active={u.id === selectionId}` passé à
  `LigneSolde`, pas de nouvel état — même esprit que le surlignage `ring-mint` déjà utilisé sur les
  pills sélectionnées d'Export paie, mais ici la couleur de la pill elle-même change plutôt qu'un
  anneau superposé (retenu après essai de la variante anneau, jugée moins lisible que l'inversion).
- **Solde Réel/Théorique** : à côté de "Solde actuel", le mot "Réel"/"Théorique" est un `<select>`
  minimal (pas de bordure/pill, juste souligné en pointillé pour signaler l'interaction) qui bascule
  entre les deux modes. **Réel** = solde actuel habituel (CP validés uniquement). **Théorique** =
  ajoute à la table les CP **non validés** (`statut = "en_attente"`) posés depuis le début de la
  période de référence, affichés avec un point **orange** (au lieu de vert, cohérent avec le code
  couleur statut du reste de l'app) et un solde qui continue de décroître à leur suite ; le pied de
  table affiche alors `soldeTheorique` au lieu de `soldeActuel`. Nouveaux champs `enAttente`/
  `soldeTheorique` sur `HistoriqueSolde` (`lib/types.ts`) et calculés dans
  `fetchHistoriqueCp` (`soldes.repository.ts`) — même fenêtre de période que le reste de la
  fonction, une requête `demandes_conges` de plus (`statut = "en_attente"`), pas de recalcul côté
  client.

**Détail du solde RTT + panneau généralisé CP/RTT (14/08/2026)** — la pill RTT de
"Suivre les soldes" devient cliquable sur le même modèle que CP, avec une formule adaptée à sa
propre règle de gestion (période de référence RTT = **l'année civile**, acquisition **mensuelle**,
**pas de report** d'une période à l'autre) :

- **`SoldeCpDetailPanel.tsx` généralisé en `SoldeDetailPanel.tsx`** (prop `code: "CP" | "RTT"`),
  réutilisé par les deux pills plutôt que dupliqué — seules les couleurs (`classeTexteTypeBadge`/
  `classeBordureTypeBadge`, nouveau helper texte symétrique du helper bordure existant dans
  `TypeBadge.tsx`) et le libellé de la ligne de départ (`"Solde N-1"` pour CP, `"Solde initial"` pour
  RTT — RTT n'a pas de notion de report/N-1) changent avec `code`.
- **`fetchHistoriqueRtt`** (nouveau, `soldes.repository.ts`, même gabarit que `fetchHistoriqueCp`)
  reflète la vraie mécanique RTT plutôt que de forcer le moule CP : pas de capital connu d'avance,
  le solde se construit mois après mois — chaque mois entier écoulé depuis le 1er jour de la période
  devient donc lui-même un **événement positif** dans le feed (`type: "acquisition"`, libellé
  "Acquisition {mois}"), en plus des RTT validés consommés (négatif). D'où `soldeDepart: 0` toujours
  pour RTT (jamais de report). `MouvementSolde.type` gagne cette 3e valeur (`lib/types.ts`).
- **Couleur des jours consommés = couleur du TYPE, pas un rouge générique** (règle déjà actée pour
  CP le 14/08/2026, reconduite ici à l'identique pour RTT) : `-1 j` s'affiche en `text-rtt` (vert),
  les crédits (accrual RTT ou ajustement) restent en `text-status-success-fg` (vert "succès",
  différent du vert RTT — les deux se ressemblent par coïncidence de palette, pas une confusion
  volontaire).
- **`useHistoriqueSolde(utilisateurId, code)`** (nouveau hook générique, `hooks/`) : distinct de
  `useHistoriqueSoldeCp` qui reste tel quel (expose en plus `ajouterAjustement`, utilisé par la
  popin de régulation admin `HistoriqueSoldeModal`, non touchée). Point d'attention : `loading` ne se
  réinitialise qu'au montage (pas de `setLoading(true)` synchrone dans l'effet — interdit par la
  règle de lint `set-state-in-effect`) ; `SuivreSoldesPage` force donc un remontage du panneau via
  `key={`${utilisateurId}-${code}`}` quand on clique directement CP→RTT (ou l'inverse) pour le même
  salarié sans fermer d'abord, pour éviter un flash de l'ancien solde sous le nouveau libellé.
- **État "déclenché"** étendu aux deux pills indépendamment (`Selection { utilisateurId; code }`
  plutôt qu'un simple id) : cliquer RTT après avoir ouvert CP sur le même salarié fait bien basculer
  l'inversion visuelle de la pill CP vers la pill RTT, jamais les deux en même temps.
- DS : nouvel exemple `/design-system` à ajouter si RTT devient un cas de référence récurrent — pas
  fait pour l'instant, l'exemple existant ("Pill de solde cliquable") reste illustré uniquement en
  CP, le principe (variant pill/outline piloté par `active`) étant identique pour RTT.

**Détail du solde CPA + raffinements visuels du panneau (14/08/2026)** — la pill CPA de
"Suivre les soldes" devient cliquable à son tour (3 types sur 3 désormais), et le panneau reçoit
plusieurs ajustements de lisibilité demandés après coup sur les 3 types :

- **`fetchHistoriqueCpa`** (nouveau, `soldes.repository.ts`) : même principe d'accrual mensuel que
  RTT (`type: "acquisition"`, `soldeDepart: 0`), mais sur une **fenêtre temporelle décalée** propre à
  CPA — l'acquisition se déroule sur la période CP **en cours** (même horloge que `regleCP`,
  `periodeEnCours`), alors qu'elle finance des congés anticipés dont les dates tombent dans la
  période **suivante** (`periodeSuivante`, `is_anticipation = true`, même logique que le calcul de
  `fetchSoldes`). Piège identifié en écrivant la fonction : un parcours calendaire de "mois entiers
  écoulés" borné à aujourd'hui (le pattern repris tel quel de RTT) aurait silencieusement perdu tout
  événement de consommation, puisque ces dates tombent dans une période future hors de cette
  fenêtre. Fix : les clés de mois du feed (`cles`) sont dérivées de l'union des dates réelles de
  tous les mouvements (accrual + consommation) plutôt que d'un parcours calendaire fixe — vérifié en
  base réelle (Salarie Test : 2 accruals "juin 2026"/"juillet 2026" + 1 événement "CPA : du 08/06 au
  08/06" daté 2027, correctement inclus et sommé, solde final 4 j identique entre le panneau et la
  colonne CPA du tableau — même moteur de calcul que `fetchSoldes`, pas de recalcul divergent).
- **`useHistoriqueSolde`/`SoldeDetailPanel`/`SuivreSoldesPage`** étendus de `"CP" | "RTT"` à
  `"CP" | "RTT" | "CPA"` — aucune bifurcation supplémentaire nécessaire, tout le reste (couleurs via
  `classeTexteTypeBadge`/`classeBordureTypeBadge`, libellé "Solde initial", pill CPA qui s'inverse en
  `variant="outline"` pendant que son panneau est ouvert) était déjà générique par construction.
- **Icône "+" au lieu du point vert pour les événements d'acquisition** (`Plus` de `lucide-react`,
  `size={10}`) — un point de couleur signale normalement un STATUT (validé/en attente), ce qu'une
  acquisition automatique n'est pas ; le "+" évite de laisser croire à un statut alors qu'il s'agit
  d'un mécanisme différent. Couleur du "+" et du montant "+X j" associé : **couleur du type**
  (`classeTexteTypeBadge`), pas le vert "succès" générique (qui reste réservé à un crédit ponctuel,
  ex. ajustement positif) — distinction demandée explicitement après une première passe où tout
  positif était en vert succès.
- **Préfixe `"CP : "`/`"RTT : "`/`"CPA : "` réintroduit** dans le libellé des pills d'événement
  (`libelleEvenement` simplifié, ne prend plus le paramètre `code`) — retour en arrière assumé sur le
  choix initial de le retirer (motivé à l'époque par "on est déjà 100% CP dans ce panneau", un
  raisonnement qui ne tient plus maintenant que le même panneau mélange parfois acquisition et
  consommation dans un seul feed, ex. RTT/CPA).
- **En-tête du panneau recoloré au fond du type** (`classeFondTypeBadge(code)` sur le bandeau, au
  lieu de `bg-surface-card`) — nom du salarié et sous-titre "Détail du solde {code}" passés en
  `text-white`, sous-titre renforcé en `font-semibold` (était trop fin pour rester lisible sur fond
  coloré), croix de fermeture en `text-white/70` (`hover:text-white`).
- **Pill "Solde N-1"/"Solde initial" foncée pour l'accessibilité** — sa couleur de texte n'est plus
  la classe Tailwind figée du type (`text-rtt` en particulier, trop pâle sur fond clair pour un texte
  `text-xs`) mais un `color-mix(in srgb, var(--color-{code}) 65%, black)` en style inline (même
  procédé que `MiniCalendrier.tsx` pour une variante de couleur non pré-générée par Tailwind) — la
  bordure de la pill garde la couleur pleine du type, seul le texte est foncé.

**Popins récapitulatives de l'Accueil alignées sur le style `SoldeDetailPanel` (14/08/2026)** — les
popins CPI/DJI/Fériés/PERSO (types de congé perso — CP, CPA, CSS, etc.) de `Dashboard2Page.tsx`,
jusqu'ici sur le gabarit `Modal` générique (titre centré neutre, liste de lignes texte séparées par
un filet), reprennent le système visuel construit pour `SoldeDetailPanel` (panneau de solde,
Suivre les soldes) — décision explicite de faire converger les deux familles de popins plutôt que
les laisser diverger. Fait dans l'ordre DJI → CPI → Fériés → PERSO (CPA, CSS, etc. — voir
"Généralisation PERSO" plus bas) :

- **`Modal` gagne une prop `header?: ReactNode`** (`components/ui/Modal.tsx`) — en-tête plein-cadre
  custom qui remplace entièrement la barre titre/croix par défaut (croix de fermeture à la charge de
  l'appelant). Branche strictement additive : tous les appels existants (confirmations,
  `ReglesCongesModal`, popins DJI/CPI/Fériés de `CalendrierPage.tsx`, exemples DS) qui ne passent pas
  `header` gardent EXACTEMENT le rendu/padding d'avant, aucune régression possible par construction
  (le JSX du chemin `title` n'a pas été touché, seulement encapsulé dans un `??`).
- **Coins carrés appliqués globalement** — `rounded-xl` retiré du wrapper `Modal` sans condition
  (contrairement à `header`, ce changement-ci s'applique à TOUTES les popins de l'app d'un coup,
  demandé explicitement "on applique partout" après validation sur DJI). `shadow-lg` conservé
  (seul l'arrondi était visé, pas l'ombre — distinct de la harmonisation des cards de tableau du
  14/08/2026 plus haut, qui avait retiré les deux).
- **En-tête coloré générique** (`headerLegende(code, compteur)`, fonction locale à
  `Dashboard2Page.tsx`, réutilisée par CPI/DJI/Fériés/PERSO) — même structure que `SoldeDetailPanel` :
  fond `classeFondTypeBadge(code)`, typographie blanche, croix `text-white/70`. Substitutions
  demandées explicitement par rapport au panneau de solde (qui montre un salarié) : `TypeBadge`
  cerclé de blanc (`ring-2 ring-white`) à la place de l'avatar — sans ce cerclage le badge (fond plein
  de la couleur du type) devient invisible sur un en-tête de la MÊME couleur, ex. DJI violet sur DJI
  violet ; compteur ("7 demi-journées", "1 période", "4 jours", "1 demande") à la place du nom ;
  période active affichée (`rangeActive`, l'onglet Année en cours/Période CP/Année suivante) à la
  place du sous-titre "Détail du solde".
- **Lignes en pill contour couleur du type** (`classeBordureTypeBadge(code)`), une info
  complémentaire à droite selon le type : Matin/Après-midi (DJI), nombre de jours calculé (CPI, voir
  point suivant), libellé du jour férié (Fériés), nombre de jours + point de statut (PERSO, voir plus
  bas). Remplace les anciennes lignes texte brut séparées par un filet horizontal — même principe
  déjà acté sur `HistoriqueTable` (filets retirés, jugés redondants avec la pill).
- **`joursOuvres`/`estJourOuvre`/`dureeCongeImpose` extraits de `CalendrierPage.tsx` vers
  `lib/joursFeries.ts`** (exportés, réutilisés tels quels par `CalendrierPage.tsx` — aucune
  duplication de la formule) : nécessaire pour afficher le nombre de jours de chaque période CPI dans
  la popin Accueil, avec le même calcul que le compteur de volume admin (jours ouvrés, fériés
  exclus, demi-journées de début/fin d'après `demiDebut`/`demiFin`). Le calcul utilise la liste des
  fériés des 3 années chargées (précédente/actuelle/suivante) **non filtrée** par la fenêtre active
  (contrairement à `joursFeriesTous`, lui filtré) — une période CPI affichée peut déborder de la
  fenêtre active (chevauchement partiel), il faut TOUS les fériés qui la couvrent réellement pour un
  décompte juste.
- **Généralisation PERSO (CP → tous les types)** — la popin PERSO (CP, RTT, CPA, CSS, etc.) a d'abord
  été refaite pour CP seul (`demandesCp`/`demandesCpLabel`, code en dur), puis généralisée sur demande
  ("CPA et congés sans solde", reformulé en "tous les autres" en cours de route) via
  `demandesDuType(code)`/`labelDemandes(n)` — deux fonctions locales paramétrées par `code`, plus
  aucune branche spécifique à CP. `RequestList` (l'ancien rendu de cette popin) n'est plus utilisé
  que par la popin "En attente de validation", laissée inchangée.
  - **Point vert/orange selon le statut** de la demande (validé/en attente — `annulé` en rouge par
    cohérence avec le reste de l'app, bien que non explicitement demandé, ce statut étant rare ici
    car `demandesVisibles` exclut déjà `refusé`).
  - **Nombre de jours sans signe** ("1 j", pas "-1 j" — demandé explicitement, une popin de
    consultation n'est pas un solde qui décompte, contrairement à `SoldeDetailPanel`), coloré
    `classeTexteTypeBadge(code)` si validé, **grisé `text-ink-500`** si en attente (la couleur du
    type est réservée à ce qui est acquis/certain).
- **Pills date harmonisées à `px-2.5 py-1`** (partout — Historique, Export paie, Suivre les soldes,
  ces 4 popins Accueil) : deux variantes légèrement différentes avaient dérivé (`px-2 py-0.5` sur les
  pills d'événement de `SoldeDetailPanel`, `px-2.5 py-0.5` sur les premières versions des pills
  Accueil) — remises au gabarit `HistoriqueTable`, la référence historique de ce pattern.
- **Espacement entre lignes calé sur `SoldeDetailPanel`** — les 4 listes de la popin Accueil sont
  passées d'un `flex flex-col gap-2` (8px entre lignes) à un `flex flex-col` avec `py-3` sur chaque
  ligne (comme les `<td>` de la table `SoldeDetailPanel`, soit 24px effectifs entre deux lignes) —
  demandé explicitement pour que la densité visuelle des deux familles de popins se ressemble,
  au-delà de la seule couleur/forme des pills.

**Échange de couleurs CPI/RECUP (15/08/2026)** — CPI (Congé imposé) n'avait jusqu'ici pas de token
couleur propre : il réutilisait `--color-cp` (bleu, `bg-cp`/`border-cp`/`text-cp` en dur dans
`TypeBadge.tsx`, commentaire "même couleur que CP"). Décision explicite : CPI récupère le bleu slate
foncé jusqu'ici utilisé par RECUP (`#496580`), et RECUP récupère à son tour le rose jusqu'ici utilisé
par EVT_FAM (`#d98ca6`) — **EVT_FAM garde volontairement son rose actuel pour l'instant** (RECUP et
EVT_FAM partagent donc temporairement la même couleur, tranché explicitement comme acceptable en
attendant qu'une 3e couleur soit choisie pour l'un des deux — voir Backlog.md).

- **Nouveau token `--color-cpi: #496580`** (`app/globals.css`) — CPI a désormais sa propre entrée
  `CODE_STYLES`/`CODE_STYLES_OUTLINE`/`CODE_STYLES_BORDURE`/`CODE_STYLES_TEXTE`/`CODE_STYLES_ATTENUE`
  dans `TypeBadge.tsx` (`bg-cpi`/`border-cpi`/`text-cpi`/`bg-cpi/50`), plus de dépendance à CP.
  `--color-recup` passe à `#d98ca6` (`--color-evtfam` inchangé, toujours `#d98ca6`).
- **Audit fait avant l'échange** (agent dédié, recherche sur tout le repo) : aucune autre occurrence
  en dur des hex `#496580`/`#d98ca6` en dehors de `globals.css` (le `#496580` de `--color-slate`
  mentionné dans README.md est un token différent, sans rapport), aucune classe `bg-recup`/`bg-evtfam`
  utilisée hors des helpers `classeFondTypeBadge`/`classeBordureTypeBadge`/`classeTexteTypeBadge` de
  `TypeBadge.tsx` (donc rien à modifier ailleurs, la couleur se propage automatiquement partout où
  ces helpers sont appelés — DS, popins Accueil, Calendrier, Suivre les soldes...).
- Note "CPI (même couleur que CP)" dans l'entrée du 05/08/2026 ci-dessus corrigée (devenue fausse
  après cet échange). Ligne `cpi` ajoutée à la table de swatches `PALETTE` du DS (`/design-system`),
  absente jusqu'ici alors que le token `cp`/`rtt`/etc. l'était déjà — gap indépendant de l'échange,
  corrigé au passage.

**Popins récapitulatives de l'Accueil ancrées en surimpression du calendrier (15/08/2026)** —
expérimentation ("on va tenter un truc") sur les 4 popins CPI/DJI/Fériés/PERSO de
`Dashboard2Page.tsx` : au lieu du `Modal` plein écran à fond assombri (garde ses coins carrés déjà
appliqués globalement, voir entrée précédente), elles s'ouvrent maintenant en surimpression du
calendrier, sans jamais le masquer complètement :

- **Position fixe en haut de la colonne légende** (`ouvrirLegende`, un seul point d'entrée pour les
  4 kinds) — quelle que soit la carte cliquée (même la dernière de la liste), la popin s'ouvre
  toujours à la même position, alignée sur le haut de la 1re rangée du calendrier (les deux colonnes
  sont côte à côte dans le même flex row, même départ vertical par défaut). Mesurée une fois via
  `calendrierGridRef.current.getBoundingClientRect()` au clic, pas suivie en continu.
- **`position: absolute` dans un conteneur `relative`, pas `fixed`** — premier essai en `fixed`
  (ancré au viewport, `DOMRect` de la carte cliquée) abandonné : la popin ne suivait pas le scroll de
  la page, elle restait plaquée à l'écran pendant que le calendrier défilait dessous. `absolute`
  dans la colonne légende (devenue `relative`) la fait scroller avec le contenu, comme demandé
  explicitement ("qu'elle reste fixe par rapport au calendrier").
- **Hauteur calée sur celle du calendrier affiché**, pas sur le nombre de lignes de la popin (bug
  remonté : une popin courte laissait entrevoir les cartes de légende suivantes en dessous) — hauteur
  du calendrier mesurée au clic (`calendrierHauteur`, même ref) et appliquée en `style={{ height }}`
  sur le panneau, avec `overflow-y-auto` en secours si le contenu dépasse malgré tout.
- **`MiniCalendrier` gagne une prop `estMisEnAvant?: (iso: string) => boolean`** — met un jour en
  surbrillance (`brightness-110`, même effet visuel que le survol) indépendamment de la souris.
  Nécessite un léger complément au modèle interne : le type `ItemRendu` (variante "fusion", jours
  consécutifs regroupés en un seul élément DOM) gagne un champ `isos: string[]` en plus de `jours:
number[]`, pour pouvoir tester CHAQUE jour du segment contre le prédicat (pas seulement le premier).
  Combiné en `OR` avec le survol existant (`groupeId === groupeSurvole`), jamais en remplacement.
  `Dashboard2Page.tsx` fournit `estJourDuPopinOuverte` (branché sur `legendeOuverte.kind`) à chaque
  `MiniCalendrier` — répond "oui" pour tout jour couvert par les données de la popin actuellement
  ouverte (dates DJI, période CPI, dates Fériés, ou plage de dates des demandes PERSO du type
  affiché), "non" sinon.
- **Ordre d'affichage des cartes de légende fixé** (`ORDRE_LEGENDE`, tableau de `TypeBadgeCode`,
  `Dashboard2Page.tsx`) : CP, RTT, CPA, DJI, CPI, FE, CSS — demandé explicitement, CPI oubliée dans la
  première formulation puis repositionnée juste après DJI ("les deux imposés par l'admin") sur
  clarification. `renderLegendeCard(code)` centralise le mapping code → libellé/compteur/onClick
  (avant : 3 blocs JSX dupliqués pour CPI/DJI/Fériés + un `.map` pour PERSO) ; les codes perso hors de
  cette liste (CE, RECUP, EVT_FAM...) restent affichés, ajoutés après dans leur ordre naturel
  d'apparition dans les demandes.
- **Popin PERSO généralisée à tous les types** (CP, RTT, CPA, CSS...), plus seulement CP — reprend
  le même style pill (contour couleur du type + point de statut vert/orange/rouge validé/en
  attente/annulé) que CPI/DJI/Fériés, via `demandesDuType(code)`/`labelDemandes(n)`.
- Libellé du sélecteur d'affichage renommé "Affichage : Vue complète / Mois en cours" → "Débute :
  Mois en cours / Début période" (`SelectAffichage`, texte seul, comportement inchangé).

**Bug corrigé — demande refusée disparaissait du tableau Export paie (15/08/2026)** — trouvé en
répondant à un signalement de Vincent ("j'ai refusé un CSS à Delphine, je ne le retrouve pas dans
Suivre les demandes"). Deux choses distinctes étaient en jeu, clarifiées en discussion :

- **Le cas signalé au départ n'était pas un bug** : `fetchDemandesEquipe()` (Suivre les demandes)
  exclut volontairement le statut `annulée` (`.neq("statut", "annulee")`) — une demande validée puis
  supprimée via Régularisation dans Export paie n'est traçable que dans Export paie, jamais dans
  Suivre les demandes. Comportement voulu, pas modifié.
- **Le vrai bug, trouvé en creusant plus loin** (agent dédié) : `fetchCongesConsommesPeriode`
  (`lib/data/demandes.repository.ts`, alimente `CongesPaiePage`/Export paie) filtrait sur
  `.in("statut", ["validee", "en_attente", "annulee"])` — **`"refusee"` manquait de cette liste**.
  Conséquence : refuser une demande encore en attente depuis Export paie la faisait disparaître
  intégralement du tableau au `refetch()`, alors que la pastille de statut (vert/orange/rouge) avait
  déjà un chemin de code prévu pour l'afficher — jamais atteint faute de données. `"refusee"` ajouté
  à la liste.
- **Refusé traité comme annulé pour le calcul du total et l'export CSV** — ni l'un ni l'autre n'a
  jamais été (ou n'est plus) un congé réellement accordé, aucune raison de compter différemment
  (`grouperParCollaborateur` : `d.statut !== "annulé" && d.statut !== "refusé"` avant d'ajouter aux
  jours ; même exclusion sur la liste de dates de l'export CSV).
- **Pastille refusée : point rouge** (comme annulé), plutôt que l'orange "en attente" qu'elle aurait
  hérité par défaut du `else` de la ternaire — sinon indiscernable visuellement d'une demande encore
  en attente de décision une fois le fetch corrigé.
- **Panneau de détail — bug latent découvert au passage, jamais atteignable avant** (les demandes
  refusées n'étaient jamais chargées, donc jamais cliquables) : sélectionner une demande refusée
  tombait dans la branche `else` du code (prévue pour "en attente") et affichait à tort les boutons
  Refuser/Valider sur une demande déjà décidée. Nouvelle branche dédiée, lecture seule ("Demande déjà
  refusée — non comptée, aucune action possible depuis cet écran") — pas de Régularisation non plus
  sur un refus (ce mécanisme corrige un congé qui avait été accordé, un refus ne l'a jamais été).
- **Distinction annulé/refusé rediscutée** : gardée pour l'instant (refusé = jamais accordé, annulé =
  accordé puis corrigé après coup — utile pour l'audit paie), mais les deux se comportent maintenant
  de façon quasi identique dans Export paie (visibles, non comptés, lecture seule) — voir Backlog.md,
  point ajouté pour revenir sur l'ensemble des règles de gestion Export paie/suivi des congés.

**Panneau "Détail du congé" — début de refonte en feed d'actions, non terminé (15/08/2026)** —
`DetailCongePanel.tsx` (panneau partagé Export paie / Suivre les demandes, ouvert au clic sur la
pill Dates) retravaillé par itérations successives. **Chantier explicitement laissé en pause pour
reprise ultérieure**, voir "En cours" ci-dessous pour ce qui reste.

- **Largeur réduite** `xl:w-80` → `xl:w-64` : la colonne Collaborateur du tableau Export paie était
  trop compressée (jusqu'à ~653px, tout juste au-dessus du plancher `min-w-[640px]` de la
  `<table>`) quand le panneau était ouvert — gain de ~64px rendus au tableau. Palliatif, pas une
  solution : la vraie piste pour gagner de la largeur reste le menu latéral rétractable (voir
  Backlog.md, entrée "refonte de la nav").
- **Coins carrés** : `rounded-card` retiré (harmonisation "coins carrés" du 14/08/2026 qui n'avait
  pas touché ce panneau).
- **Header repensé plusieurs fois avant de se stabiliser** sur : fond plein coloré selon le type de
  congé (`classeFondTypeBadge`, même pattern que `SoldeDetailPanel`/popins Accueil), `TypeBadge`
  cerclé de blanc (`ring-2 ring-white`) à la place de l'avatar du collaborateur — repris tel quel du
  `headerLegende` de `Dashboard2Page.tsx` (sinon invisible sur un fond de la même couleur), nom du
  collaborateur + libellé du type en dessous.
- **Corps transformé en feed chronologique** : `SuiviDemandeRow` (période + jours) suivi d'une liste
  d'événements — "Posé le", puis "Validé le"/"Refusé le" si `dateDecision` existe. Deux nouvelles
  props opt-in sur `SuiviDemandeRow` (`masquerType`, `masquerPoseLe`, défaut `false` — comportement
  de `SuivrePage` inchangé) pour ne pas dupliquer ces infos, déjà portées par le header/le feed dans
  ce panneau.
  - Puces reliées par un connecteur vertical plein (pas pointillé, testé puis rejeté) coloré selon le
    type (`classeFondTypeBadge`) — signifie la continuité entre les deux événements. Centrage
    puce/connecteur/texte volontairement vérifié en DOM (`getBoundingClientRect`) à chaque itération
    : une première version (bordure `border-dashed` sur un élément 0-width centré au flex) créait un
    décalage sub-pixel visible, remplacée par un petit bloc plein `w-px` (centrage fiable).
  - Ligne de décision : couleur du texte selon le tone du statut (`text-status-success-fg` validé,
    `-danger-fg` refusé/annulé, `-warning-fg` en attente — nouveau `Record` local `TEXTE_DECISION`,
    même mapping que `STATUT_CONFIG`), date au format court `jj/mm/aa` (`formatJjMmAa`, nouvelle
    fonction locale au fichier, même logique que celle de `SoldeDetailPanel`).
- **Auteur de la décision affiché** ("Validé/Refusé le jj/mm/aa **par** Prénom) : la donnée
  existait déjà en base (`demandes_conges.validateur_id`, jamais exploitée côté app avant). Ajouts :
  - `DemandeEquipe.validateur: { id, prenom, nom } | null` (nouveau champ, `lib/types.ts`)
  - `SELECT_DEMANDE_EQUIPE` (`demandes.repository.ts`) embarque désormais
    `validateur:utilisateurs!validateur_id(id, prenom, nom)` en plus du join `demandeur` existant —
    alias obligatoire (`validateur:`) car PostgREST refuse d'embarquer deux fois la table
    `utilisateurs` sans désambiguïser
  - couvre les deux call sites qui construisent des `DemandeEquipe` (`fetchDemandesEquipe`,
    `fetchCongesConsommesPeriode`), donc Export paie et Suivre les demandes gratuitement
  - fixtures `DesignSystemPage.tsx` mises à jour (`validateur: null` / `validateur: {...}`) pour
    rester compilables
- **Commentaire de décision affiché après l'action** (`commentaireManager`) : d'abord tenté en
  petite ligne italique dans le feed, déplacé sur demande vers un bloc dédié juste en dessous du
  feed — **reprend le style et l'emplacement exacts d'un texte statique supprimé au passage**
  ("Demande déjà refusée — non comptée, aucune action possible depuis cet écran", codé en dur dans
  la branche `refusé`, sans lien avec un vrai commentaire — supprimé car trompeur une fois le feed en
  place, remplacé par `null` dans la branche, le commentaire réel prenant sa place visuelle).

**Panneau "Détail du congé" — encart "Décision" séparé pour le statut en attente (16/08/2026)** —
reprise du chantier du 15/08/2026, toujours **non terminé**. Le bloc commentaire + Refuser/Valider
(jusqu'ici collé au reste du panneau) devient son propre encart carte, sur le même modèle que
l'idée "un événement = une carte" du reste du panneau.

- Panneau désormais composé de **deux cartes empilées** (`bg-surface-card` chacune) dans un wrapper
  commun qui porte le `xl:sticky`/`w-64` : carte 1 = header + feed + commentaire de décision déjà
  affiché ; carte 2 = "Décision", seulement quand `statut === "en attente"`, séparées par
  **3px** (`gap-[3px]` sur le wrapper) plutôt qu'un simple `border-t` interne comme avant.
- Titre de la carte 2 essayé "Action" puis renommé **"Décision"**.
- **Longue série d'essais de fond/couleur "en mode réflexion"**, plusieurs revert : `bg-mint-tint`
  (vert pâle du bloc "Soldes" Accueil, non concluant) → `bg-status-warning-bg` (orange pâle, couleur
  du tone "en attente", non concluant) → blanc uni testé deux fois entre les essais → `#F6F7FB` puis
  `#F1F5FF` (bleu-gris solides) → `#F4F6FA` (gris légèrement bleuté, solide) → **état final retenu** :
  fond dynamique `color-mix(in srgb, var(--color-{type}) 5%, white)` (même procédé que
  `SoldeDetailPanel`), teinté selon le type du congé plutôt qu'une couleur fixe — nouvelle table
  `VAR_COULEUR_TYPE` locale à `DetailCongePanel.tsx`. Titre "Décision" suit la même logique
  (`classeTexteTypeBadge(code)` plutôt qu'une couleur fixe testée un temps `#4562E1`).
- Bouton Refuser : `flex-1` retiré (largeur naturelle au contenu, Valider récupère l'espace restant
  en `flex-1`) ; fond `bg-status-danger-bg` testé sur demande explicite pour trancher visuellement,
  jugé "affreux", reverté — convention confirmée : aucun bouton de l'app n'a de fond coloré danger
  (uniquement les bandeaux de message d'erreur), `Refuser` reste texte+bordure rouge comme le reste
  de l'app (`DemandeEquipeRow.tsx` notamment). Fond final : `bg-white/50` (blanc 50% d'opacité), pour
  se fondre dans la carte 2 désormais teintée sans redevenir un rectangle blanc plein.
- Bouton Valider : l'icône `Check` à gauche du texte décentrait visuellement "Valider" (pas de
  contrepoids à droite) — corrigé avec une seconde icône `Check` identique mais `invisible` après le
  texte, pure béquille de mise en page pour rééquilibrer le centrage (vérifié par mesure DOM :
  centre du bouton = centre du texte, au pixel près).
- Libellé "Commentaire (motif, traçabilité)" → **"Commentaire"** en gras (le texte entre parenthèses
  jugé redondant dans ce contexte).
- **Textarea du commentaire recoins moins arrondis** sur retour maquette : la valeur par défaut de
  `Textarea` (`rounded-control`, 16px, tokenisée dans `globals.css`) remplacée localement par
  `rounded-md` (6px, override Tailwind classique, testé en DOM — pas besoin de `!important`, l'ordre
  de génération a suffi ici). **Nouvelle variante documentée dans `/design-system`** : deux exemples
  "FieldLabel + Textarea" ajoutés (défaut `rounded-control` vs variante compacte `rounded-md`), pour
  que ce choix de style reste visible/réutilisable plutôt qu'enterré dans un seul composant.
- Vérifié au passage (question posée par Vincent) : le texte de guidance du `placeholder` HTML natif
  ne part jamais en base si le champ n'est pas touché — `value` reste `""`, `executer()` envoie
  `commentaire.trim()`, et `deciderDemande()` fait `commentaire_decision: commentaire || null`.
  Comportement déjà correct, rien à corriger.

**Pastille jour (`JourBadge`) devant la date, `SuiviDemandeRow` (16/08/2026)** — demande initialement
mal ciblée (essayée par erreur sur le snippet CPI de `/parametrer/calendrier2`, revert immédiat) :
la bonne cible était `SuiviDemandeRow.tsx`, utilisé par `DetailCongePanel` (Suivre les demandes/Export
paie) et `SuivrePage`. `nomJourSemaine` (jusqu'ici locale à `CalendrierPage.tsx`) déplacée dans
`lib/format.ts`, exportée, pour être partagée sans dupliquer la logique.

**Piège rencontré, à retenir pour toute future variante compacte d'un composant `ui/` existant** :
`JourBadge` a des classes par défaut (`h-9 w-9 rounded-xl text-ink-900`, voir `JourBadge.tsx`) codées
en dur dans le `className` du composant, concaténées **avant** le `className` reçu en prop. Sur ce
projet (Tailwind v4), l'ordre de génération du CSS ne garantit **pas** qu'une classe passée en prop
gagne sur la classe par défaut de même propriété — constaté deux fois de façons opposées : `rounded-md`
passé à `Textarea` (`components/ui/Textarea.tsx`) a bien gagné sur `rounded-control` sans rien de
spécial, mais `rounded-none` puis `rounded-[2px]` passés à `JourBadge` n'ont **jamais** remplacé le
`rounded-xl` par défaut tant qu'ils n'étaient pas préfixés `!` (`!rounded-[2px]`) — vérifié en DOM
(`getComputedStyle(...).borderRadius`) après plusieurs allers-retours visuels trompeurs ("c'est
toujours un rond" alors que la classe _semblait_ correcte à la lecture du JSX). **Réflexe à avoir** :
dès qu'un override de classe sur un composant `ui/` ne semble pas prendre effet visuellement, vérifier
immédiatement `getComputedStyle` plutôt que de re-changer la valeur en boucle — et utiliser `!classe`
si le composant encode déjà cette propriété par défaut.

Rendu final, trois cas :

- **Jour plein** (`debut === fin`, pas de demi-journée) : `JourBadge` — `18×18px`
  (`h-[18px] w-[18px]`, plus compact que le `h-9 w-9` par défaut), coins `2px`
  (`!rounded-[2px]`, forcé), texte gris (`!text-ink-500`, forcé — le défaut du composant est
  `text-ink-900`, quasi noir) — devant la date.
- **Demi-journée** (`debut === fin`, `demiDebut === "apres_midi"` ou `demiFin === "matin"`) : même
  pastille, suffixe `" - ma"` ou `" - apm"` (minuscules, en gris `text-ink-500` via un `<span>` dédié
  — pas de majuscule contrairement à l'abréviation du jour dans la pastille) **après** la date plutôt
  qu'une deuxième pastille.
- **Période** (`debut !== fin`) : passage sur **deux lignes**, une pastille + une date par ligne
  (début puis fin), au lieu de l'unique ligne "X au Y" (`formatPeriodeDemande`) utilisée pour les
  deux autres cas. Le début et la fin d'une période peuvent chacun être une demi-journée
  indépendamment (ex. arrivée l'après-midi du premier jour, départ le matin du dernier) — suffixe
  `- apm`/`- ma` évalué séparément par extrémité (`labelDemiDebut`/`labelDemiFin`), contrairement au
  cas jour seul où `demiDebut`/`demiFin` décrivent la même unique journée.

**Colonne Type en initiales + pill Dates "déclenchée" inversée, `HistoriqueTable` (16/08/2026)** —
deux ajustements sur le tableau "Suivre les demandes" (mode `compact`), sans impact sur `/historique`
(mode par défaut, non `compact`) :

- **Type** : `libelleTypeCompact` (regex ad hoc qui abrégeait "Congés Payés" → "C. Payés") supprimée,
  remplacée par `LABEL_COURT` — le mapping d'initiales déjà utilisé par `TypeBadge` (cercle 36px) et
  la légende Accueil (CP, RTT, CPA, CSS, CE, RÉC, ÉVT...), désormais exporté de `TypeBadge.tsx` pour
  être réutilisé ici plutôt que reformulé. Un seul mapping d'initiales dans tout le repo au lieu de
  deux formulations différentes du même besoin.
- **Pill Dates, état "déclenché" (sélection ouverte)** : remplacé `ring-mint ring-2` (contour ajouté
  par-dessus le style normal) par une **inversion complète** — fond `classeFondTypeBadge(code)`
  (couleur du type), texte blanc, bordure transparente — au lieu du fond neutre + bordure/texte
  colorés de l'état normal. Reprend la convention déjà définie pour les pills de solde cliquables de
  Suivre les soldes (`/design-system`, "Pill de solde cliquable — état normal vs état déclenché") :
  état déclenché = inversion des couleurs de l'état normal, peu importe lequel des deux (fond plein
  vs contour) sert de "normal" pour la pill en question. L'état survol (`hover:opacity-70`) existait
  déjà et suit la même convention que ces pills de solde, inchangé.

**Curseur `pointer` manquant sur tous les `<button>` (16/08/2026)** — signalé par Vincent en testant
les pills et les boutons du panneau Décision ("je ne vois pas le curseur se transformer en main").
Cause : contrairement à `<a href>`, le curseur natif d'un `<button>` HTML est `default`, pas
`pointer` — vérifié en DOM (`getComputedStyle(...).cursor`) avant toute correction. Concernait tous
les boutons du repo (composant `Button` partagé **et** les ~20 fichiers avec des `<button>` custom :
pills, croix de fermeture, boutons de tableau...), pas seulement les deux exemples cités. Corrigé en
**une seule règle globale** dans `globals.css` (`button:not(:disabled) { cursor: pointer; }`) plutôt
que d'ajouter `cursor-pointer` fichier par fichier — plus robuste (couvre aussi les boutons futurs)
et évite d'en oublier un sur ~20 fichiers concernés. Un essai initial (ajouter `cursor-pointer` dans
`BASE_STYLES` de `Button.tsx`) a été reverté une fois la règle globale posée, devenu redondant.

**Encart "Régularisation" sorti du panneau congé (statut validé/annulé), `DetailCongePanel`
(16/08/2026)** — même principe que l'encart "Décision" du statut "en attente" (15-16/08/2026
ci-dessus). Plusieurs allers-retours de structure avant de se stabiliser (carte unique colorée façon
Décision → lien+carte séparés → titre coloré fusionné dans le lien → configuration finale ci-dessous)
— cette entrée documente directement l'état final, pas l'historique des essais intermédiaires.

Structure finale :

- Le lien **"Régularisation"** (repli par défaut, `regularisationOuverte`) flotte **directement sur
  le fond de page** (pas de `bg-surface-card`) — garde son style d'origine, un simple lien cliquable
  (`text-ink-500 text-xs font-semibold` + chevron `ChevronUp`/`ChevronDown`), pas un titre de carte.
- Une fois déployé, le formulaire apparaît dans sa **propre carte**, avec le même traitement visuel
  que l'encart "Décision" : fond teinté `color-mix(in srgb, var(--color-{type}) 5%, white)`, titre
  **"Régularisation de congés"** en `text-sm font-bold` coloré par le type (`classeTexteTypeBadge`),
  `Textarea` en `rounded-md`.
- **Commentaire obligatoire pour une régularisation** : label "Commentaire (obligatoire)", bouton
  d'action désactivé tant que `commentaire.trim()` est vide (`disabled={enCours || !commentaire.trim()}`).
- **Bouton d'action côté "validé"** renommé **"Signaler comme non pris"** (au lieu de "Supprimer") et
  son style suit l'état du commentaire plutôt que d'être fixe : `variant="secondary"` (idle, blanc)
  tant que vide, `variant="primary"` (mint) dès qu'un commentaire est saisi — abandon du style rouge
  danger (`text-status-danger-fg`/`bg-white/50`) qui ne correspondait plus au sens de l'action une
  fois renommée (moins "destructif", plus "signalement"). Le bouton côté "annulé" ("Restaurer",
  `onValider`) garde son style et son libellé, seule sa désactivation suit la même règle.

Panneau "en attente" : 2 cartes (congé + Décision). "validé"/"annulé" : 1 carte congé + un lien sans
carte + (si déployé) 1 carte "Régularisation de congés". "refusé" : 1 seule carte (rien en dessous).

**Espacement bas de la carte congé (feed) — 25px fixe (16/08/2026)** — motif esthétique : la carte
congé (header + `SuiviDemandeRow` + feed Posé le/Validé le + commentaire éventuel) doit toujours
laisser 25px entre la fin de son contenu et son bord bas, quel que soit le contenu affiché (feed
seul, ou feed + commentaire). Centralisé sur le conteneur de la carte (`pb-[25px]`) plutôt que sur
le dernier enfant affiché (qui varie selon le cas) — les `pb-*` locaux du bloc feed et du bloc
commentaire ont été retirés pour ne pas cumuler les espacements. Vérifié en DOM
(`getBoundingClientRect`) : exactement 25px dans les deux cas testés (avec et sans commentaire).

**Confirmations pour les actions de décision, `DetailCongePanel` (16/08/2026)** — deux patterns
distincts selon l'action, tranchés par questions posées à Vincent avant implémentation :

- **Valider** (carte Décision, statut en attente) : agit **immédiatement**, sans confirmation
  préalable, puis affiche un **bandeau "a posteriori"** — nouveau composant `components/ui/Toast.tsx`,
  ancré en haut de la page (`fixed inset-x-0 top-4`), auto-fermeture après 5s. Message : "Vous avez
  validé le congé de {Prénom} {Nom} - {Dates} - {Durée}" + lien "Annuler". Le bandeau doit survivre à
  la fermeture du panneau (qui se démonte au clic sur Valider comme les autres actions) — **porté par
  la page appelante** (`CongesPaiePage`/`SuivreDemandesPage`, chacune son propre état `toast`), pas
  par `DetailCongePanel` lui-même, via le nouveau prop `onValiderSucces?: (id, message) => void`.
  - "Annuler" appelle une **nouvelle action** `remettreEnAttenteDemande` (`demandes.repository.ts`) —
    repasse `statut = en_attente` et efface `validateur_id`/`commentaire_decision`/`date_decision`,
    un vrai "undo" plutôt qu'une régularisation (qui marque "annulé", pas "en attente"). Exposée par
    `useDemandesEquipe` (`remettreEnAttente`) et directement dans `CongesPaiePage`
    (`annulerValidation`, même pattern que `valider`/`refuser`/`regulariser` de cette page qui
    appellent le repository directement plutôt que par un hook).
- **Refuser et Régularisation** (Signaler comme non pris / Restaurer) : confirmation **a priori**, en
  **modale** (réutilise `components/ui/Modal.tsx` existant, pas de nouveau composant) — "Êtes-vous
  certain de {verbe} ce congé :" + résumé "{Prénom} {Nom} - {Dates} - {Durée}", Annuler
  (`variant="secondary"`) / Confirmer (`variant="primary"`). Un seul état `confirmation` générique
  dans `DetailCongePanel` (`{ question, action }`), le verbe et l'action réelle (`executer(onRefuser,
...)` etc.) injectés au moment du clic sur le bouton d'origine via `demanderConfirmation(verbe,
action)` — la modale ne connaît pas le détail de chaque cas, juste "afficher la question, exécuter
  l'action au clic Confirmer".
- Résumé "{Prénom} {Nom} - {Dates} - {Durée}" factorisé une fois (`resumeConge`, calculé en haut du
  composant à partir de `selection`), réutilisé tel quel par le message du toast et par la modale.

**Feed mis à jour immédiatement après confirmation, correction du bug optimiste connu (16/08/2026)**
— demandé par Vincent : voir le changement de statut dans le feed juste après avoir confirmé une
action, sans recharger la page.

- **`DetailCongePanel` ne se ferme plus après Refuser/Signaler comme non pris/Restaurer** (`executer`
  n'appelle plus `onClose()`, seulement `executerValidation` — pour Valider — le fait encore, geste
  volontaire différent de celui-ci). L'utilisateur voit directement la nouvelle ligne "Refusé le"/
  "Validé le" apparaître dans le feed du panneau resté ouvert, plutôt que devoir le rouvrir.
- Ça a exposé pour de bon le **bug déjà documenté le 16/08/2026** (mises à jour optimistes de
  `useDemandesEquipe` incomplètes, `dateDecision`/`validateur` jamais renseignés) — jusqu'ici masqué
  par la fermeture automatique du panneau. **Corrigé** : `useDemandesEquipe` re-fetch désormais la
  liste entière après chaque action (`version`/`refetch`, même pattern que `useCongesConsommes`) au
  lieu de patcher l'état localement — abandonne le commentaire "pas de re-fetch, la liste peut être
  longue" qui motivait l'ancienne approche, la donnée à jour prime sur l'économie d'un appel réseau
  ici. `CongesPaiePage` faisait déjà ainsi (`refetch()`), non concerné par ce bug.

**Commentaire du salarié à la pose affiché dans le feed (16/08/2026)** — `selection.note` (le message
optionnel saisi dans "Nouvelle demande", jusqu'ici jamais affiché nulle part dans ce panneau, à ne
pas confondre avec `commentaireManager`, le commentaire du manager à la décision, déjà affiché)
apparaît maintenant sous la ligne "Posé le", même conteneur que le reste du feed. Aligné exactement
sur le texte "Posé le" (vérifié par mesure DOM avec `Range.getBoundingClientRect`, pas la position de
la boîte du `<div>` qui aurait inclus le padding du parent) — premier essai décalé de 16px (pensé en
"padding absolu depuis le bord de la carte" comme `commentaireManager`, qui lui est un sibling direct
de la carte sans padding, alors que ce nouveau bloc est imbriqué dans le conteneur du feed qui a déjà
son propre `px-4` : correction en `pl-[0.875rem]` — le complément, pas le total). Les **deux**
commentaires du feed (`selection.note` et `selection.commentaireManager`) passés en **italique**
(`italic`) sur demande, pour les distinguer visuellement du reste des lignes du feed — et
**alignés sur la même taille** (`text-[10px]`, celle du commentaire employé) : celui du manager
traînait encore en `text-xs` (12px) d'avant l'introduction du commentaire employé, tailles
désormais iso entre les deux.

**En cours / pas encore fait** :

- **Suite du chantier "Détail du congé" ci-dessus, explicitement interrompue pour reprise plus
  tard** : le feed ne montre que Posé le/Validé le/Refusé le — pas encore de traitement pour un
  événement de Régularisation (validé→annulé ou annulé→validé, voir `onRegulariser`), qui devrait
  logiquement devenir un item de feed lui aussi plutôt que de rester la mécanique à part actuelle.
- **Bug trouvé en testant ce chantier, pas corrigé** : les mises à jour optimistes de
  `useDemandesEquipe.ts` (`valider`/`refuser`/`regulariser`) mettent à jour `statut` et
  `commentaireManager` en local mais **oublient `dateDecision` et `validateur`** — juste après avoir
  cliqué Valider/Refuser, la ligne "Validé le/Refusé le" n'apparaît pas dans le feed tant que la
  page n'est pas rechargée (les données sont bien en base, seul l'état local React est incomplet).
- Données de test polluées pendant la vérification de ce chantier : la demande RTT de Delphine
  (17 août 2026, posée le 15/08) a été refusée avec le commentaire "Test commentaire de
  vérification" pour valider l'affichage. Toutes les demandes "en attente" initiales ont fini
  validées/refusées au fil des tests des 15-16/08 (plus aucune en attente en base) — une demande CP
  de test (Olivier Test, 01/12/2026, sans commentaire) a été reposée le 16/08 pour retester l'encart
  Décision et reste actuellement "en attente" en base. À nettoyer/ignorer selon besoin.
- Intégration de la vraie charte graphique Abeil (`Charte-abeil/` reçu en local, contient PDF +
  nouveau pack de logos, **non commité** — voir Conventions)
- Espace Manager, suite de l'Espace Delphine (paramétrage RTT imposés, correction de solde), accès
  Comptable — voir "Export paie (14/08/2026)" ci-dessous pour ce qui est fait côté récapitulatif
  mensuel
- Consolidation design system identifiée par audit (24/07/2026) : `Badge`, `Button`,
  `Input`/`Select`/`Textarea` faits. Reste : mapping couleur CP/RTT/CPT dupliqué entre
  `SoldeCard.tsx` et `TypeBadge.tsx` (deux `Record` séparés pour la même correspondance) ; pas de
  composant "pill toggle" partagé (dupliqué entre `NouvelleDemandeForm` et `HistoriquePage`). La
  page `/design-system` sert d'aide visuelle pour cette consolidation au fur et à mesure.
- Nettoyage DB en attente : `type_contrat`/`taux_temps_partiel` (colonnes `utilisateurs`) sont
  dépréciées mais encore en base (migration additive volontaire du 24/07/2026, voir
  [BASE-DE-DONNEES.md](BASE-DE-DONNEES.md)) — à supprimer, et `nature_contrat` à passer en
  `not null` avec défaut, une fois tous les profils repassés en édition (les profils existants ont
  `nature_contrat = null`, affiché "Non précisé" dans le tableau)
- Écran Congés & RTT : vérifié de bout en bout en base réelle (bloc CP, ancienneté, bloc RTT,
  persistance après rechargement) — migration appliquée (tables + RLS + policies + grants).
  **Prochaine session : ajustements UI** sur cet écran

**Accueil2 — itération intensive (16-17/08/2026)**, route `/dashboard3` (nom de fichier
`Dashboard3Page.tsx` — 3e itération après `Dashboard2Page`), nav sous "Accueil2" :

- Sous-rubrique **"Mon calendrier"** (`/mon-calendrier`, `MonCalendrierPage.tsx`) créée en
  extrayant tel quel l'ancien bloc "Mes Congés" (calendrier + légende CPI/DJI/Fériés/PERSO)
  d'Accueil2, qui ne montre plus que le bandeau Soldes.
- **3 cards 1/3 largeur** en dessous du bandeau Soldes, ordre final : `ProchainsJoursOffCard` →
  `CalendrierMoisCourantCard` (1/3) → `ActiviteRecenteFeed` (1/4, seule à avoir été repassée en
  largeur réduite sur demande explicite).
  - **`CalendrierMoisCourantCard`** : mois en cours + mois suivant (gère le chevauchement d'année,
    deux `useCalendrier`), congés/CPI/DJI/FERIE réels avec la même priorité d'affichage que
    `MonCalendrierPage`. `MiniCalendrier` (`components/ui/MiniCalendrier.tsx`) gagne deux props
    opt-in **`sansCarte`** (snippet nu, sans la carte/le titre par défaut — pour un appelant qui
    fournit sa propre carte) et **`agrandi`** (case carrée au lieu de ronde/pilule, typo/hauteur de
    ligne recalées sur `PeriodeAvecPastilles` en mode `grand`, liseré `border-ink-300/40` délimitant
    chaque case, titre du mois en `text-ink-500`/`text-base` — gris et sobre plutôt que noir/gras) et
    **`estAujourdhui`** (contour rond serré autour du seul chiffre, jamais un remplissage, pour ne
    jamais laisser croire à un type de congé qui n'existe pas — y compris quand le jour tombe dans
    une barre de congé fusionnée). Aucun de ces props ne touche le rendu par défaut de
    `MonCalendrierPage`.
  - **`ProchainsJoursOffCard`** : jours non travaillés à venir, sélecteur de vue en titre (natif
    `<select>` stylé + chevron, même pattern que "Solde actuel ▾" de `SoldeDetailPanel` — pas une
    case à cocher) entre "Prochains jours off" (demandes perso validées + CPI + DJI + FERIE, badge
    Durée vert) et "En attente de validation" (uniquement les demandes perso non tranchées, badge
    Durée orange ; CPI/DJI/FERIE n'ont pas de notion d'attente, absents de cette vue). Chaque ligne :
    `TypeBadge` cerclé + `PeriodeAvecPastilles` (`grand`) + `Badge` (icône `STATUT_CONFIG` pour les
    demandes perso, vert sans icône pour CPI/DJI/FERIE — jamais un événement de décision).
    `PeriodeAvecPastilles` gagne une prop opt-in **`grand`** (`text-sm` au lieu de `text-xs`,
    `JourBadge` 17px) pour cette card, sans toucher `SuiviDemandeRow`/`ActiviteRecenteCard`.
  - **`ActiviteRecenteFeed`** : remplace `ActiviteRecenteListe` (gardé en fichier, inutilisé) —
    format phrases en langage naturel ("Vous avez posé une journée de CP - le 15/01/2027 - **en
    validation**", "Olivier a **validé** votre journée de CP du 01/12/2026") plutôt que le format
    carte. Un événement "posé" (toujours) + un événement "décision" (si tranchée) par demande, triés
    du plus récent au plus ancien. Verbe/statut surlignés en "stabilo" (fond coloré, tokens
    `status-warning/success/danger`) ; type et dates en semi-gras (essayé en couleur du type
    d'abord, jugé plus sobre en semi-gras simple) ; pastille de couleur (type de congé) devant
    chaque entrée ; chaque ligne est un lien vers `/historique?demande=<id>` (roll au survol comme
    seule affordance, pas de soulignement) qui ouvre directement le panneau détaillé sur la demande
    concernée.
  - **`validateur` remonté au niveau de `Demande`** (`lib/types.ts`) — auparavant réservé à
    `DemandeEquipe` (vue manager). `fetchDemandes()` (`lib/data/demandes.repository.ts`) embarque
    désormais `utilisateurs!validateur_id(id, prenom, nom)` dans son select de base, pour que le
    feed "Activité récente" du collaborateur puisse nommer qui a validé/refusé sa propre demande
    (pas seulement côté `/suivre`).
  - **`HistoriquePage`** (`/historique`) : pré-sélection via `?demande=<id>` (lien depuis Activité
    récente d'Accueil2) qui ouvre directement `DetailCongePanel` déployé sur cette demande — `useSearchParams`
    nécessite un `<Suspense>` autour de la page (`app/(app)/historique/page.tsx`). Fallback sur la
    liste complète non filtrée si la demande liée est exclue par les filtres actifs de la page
    (ex. lien vers une demande 2027 alors que le filtre par défaut est "Année en cours"). Nouveau
    filtre **"Tous les types"** (même liste/pattern que `SuivreDemandesPage`).
  - **`DetailCongePanel`** passe en lecture seule pour un collaborateur consultant sa propre
    demande : `selection` accepte `Demande & Partial<Pick<DemandeEquipe, "demandeur" | "validateur">>`,
    `onValider`/`onRefuser`/`onRegulariser` optionnels — `peutDecider` (dérivé) masque entièrement
    les encarts Décision/Régularisation quand absents, sans dupliquer le composant.
  - **Essais tentés puis explicitement abandonnés** (à ne pas reproduire sans revalider l'intention) :
    card "Mes soldes" (fond mint, `SoldeCard` empilées) en 3e position — annulé, retour au bandeau
    Soldes du haut ; dates de décision recolorées directement dans le corps de la phrase (sans
    stabilo) ; libellé "Voir" + soulignement sur les liens du feed ; extraction d'un composant
    `FeedDemande` partagé entre la popin et Accueil2 reprenant la timeline à points "Posé
    le/Validé le" de `DetailCongePanel` — la card garde finalement le simple trio `TypeBadge` +
    `PeriodeAvecPastilles` + `Badge`, pas la timeline complète (qui n'a de sens que dans le contexte
    d'un panneau dédié à une seule demande). Fichiers `MesSoldesCard.tsx`/`ActiviteRecenteListe.tsx`
    conservés mais inutilisés (aucun import actif) au cas où.

**Accueil / Accueil2 — itération du 18/08/2026** (session dense, beaucoup d'allers-retours ;
liste ci-dessous = ce qui est réellement resté) :

- **Deux bugs réels trouvés et corrigés en cours de route** (pas des changements demandés au
  départ, remontés par Vincent en testant) :
  - **Débordement horizontal** sur `MonCalendrierPage` (`/mon-calendrier`) et
    `CalendrierMoisCourantCard` (Accueil2) : la grille des mois (`flex-1`, CSS
    `grid-template-columns: repeat(auto-fit, minmax(170px,1fr))`) n'avait pas de `min-w-0` —
    ne pouvait jamais rétrécir sous la largeur min-content de tous ses mois, débordait hors de
    l'écran au lieu de replier en colonnes. Corrigé (`min-w-0` sur l'élément flex concerné),
    vérifié de 375px à 1280px.
  - **`fetchHistoriqueCp`/`fetchHistoriqueRtt`** (`soldes.repository.ts`) généraient leur liste de
    mois seulement du début de la période jusqu'au mois **courant** — toute demande validée par
    avance sur un mois futur de la période (ex. novembre alors qu'on est en août) tombait sur une
    clé de mois inexistante et disparaissait silencieusement du détail de solde (`SoldeDetailPanel`),
    créant un delta avec le résumé (`fetchSoldes`, lui non borné). Corrigé : borne haute = le plus
    tardif entre aujourd'hui et le dernier mouvement réel. `fetchHistoriqueCpa` n'avait pas ce bug
    (clés dérivées directement des dates de mouvements, pas d'une boucle bornée à "aujourd'hui").
  - **Tri du feed "Activité récente"** (`ActiviteRecenteFeed.tsx`) : `date` n'a qu'une granularité
    jour, donc "posé" et "décidé" le même jour étaient à égalité — le tri stable de JS gardait
    l'ordre d'insertion ("posé" avant "décidé"), alors qu'une décision arrive forcément après la
    pose. Départage explicite ajouté (`comparerEvenements`) : à date égale, "décidé" passe devant
    "posé".
  - **`useDemandes`** ne fetchait qu'une fois au montage — une décision prise ailleurs (autre
    onglet/session) pendant qu'Accueil restait ouvert n'était jamais remontée. Ajout d'un refetch
    automatique au retour sur l'onglet (`visibilitychange`), même pattern `refetch`/`version` que
    `useCongesConsommes`/`useDemandesEquipe`.
- **Accueil (`Dashboard2Page`, `/`)** :
  - `SoldeCard` gagne une pastille "i" colorée (couleur du type, pas l'icône `Info` de lucide qui a
    son propre contour — double contour sinon) à droite de la valeur, ouvre `SoldeDetailPanel` en
    overlay centré (backdrop manuel, pas `Modal` — le panneau a déjà son propre bandeau plein bord).
  - Popins légende CPI/DJI/Fériés/PERSO (clic sur une card légende) : lignes alignées sur le
    gabarit période + `Badge`, `TypeBadge` remplacé par une simple pastille de couleur (toutes les
    lignes d'une même popin partagent déjà le même type, le cercle répété faisait redite).
  - Jour courant cerclé sur le calendrier "Mes Congés" (`estAujourdhui` n'était pas câblé).
  - Sélecteur "Débute : Mois en cours" déplacé dans la même ligne que les pastilles
    année/période au lieu d'être sur sa propre ligne.
  - Bandeau "En attente de validation" retiré, remplacé par une ligne "Mes demandes" : pill
    "{n} En validation" (orange si > 0, cliquable vers `/historique?statut=en_attente` — nouveau
    filtre pré-sélectionné, lu par `HistoriquePage`), lien "Suivre mes demandes" (`/historique`),
    lien "Journal" (ouvre le tiroir `ActiviteRecenteFeed`, réutilisé tel quel depuis Accueil2).
  - **Essai abandonné en cours de session** : bandeau "Activité récente"/"Suivre mes activités"
    (surligné selon décisions non vues, tracking `localStorage`) — ajouté puis retiré une fois
    "Journal" en place (devenu redondant), tracking `localStorage` nettoyé avec.
- **Accueil2 (`Dashboard3Page`, `/dashboard3`)** : calendrier réintégré à droite de "Prochains
  jours off" (gabarit `MiniCalendrier` par défaut, pas `agrandi` — demande explicite "les templates
  de Mon calendrier"), grille `auto-fit`/`minmax(170px,1fr)` pour replier en 1 colonne si la place
  manque. **Essai tenté puis annulé** : encart "Soldes" (300px, CP/RTT/CPA empilés) à gauche de
  "Prochains jours off" — retiré à la demande de Vincent juste après l'avoir vu.
- **`compterDecisionsRecentes`** (ajouté pour le bandeau "Activité récente" ci-dessus) retiré avec
  lui, pas de trace morte.

**Popin "Nouvelle demande" refondue (18/08/2026)**, `components/nouvelle-demande/PoserDemandeModal.tsx`
— remplace l'ancien formulaire plein écran (`NouvelleDemandeForm`, code conservé mais plus utilisé) et
un premier essai de calendrier maison cliquable (abandonné le même jour). Reprend le gabarit
`DatePicker` déjà en place pour les popins CPI/DJI plutôt qu'un calendrier fait main : le `disabled`
bloque directement, dans la grille, les jours non sélectionnables (week-end, férié, jour déjà
imposé/posé) — un vrai blocage plutôt qu'un avertissement visuel après coup.

- **Structure de la popin** — bandeau plein `TypeBadge` cerclé de blanc (teinte = couleur du type
  sélectionné) + titre + croix ; corps en quatre sections titrées dans la même typo que les onglets de
  période "Mes Congés" (`text-sm font-semibold`) : **Type d'absence** (sélecteur), **Période**
  (Du/Au), **Solde**, **Message (facultatif)**. `Modal` gagne `separateur={false}` pour cet en-tête
  discret (pas de liseré entre bandeau et corps, contrairement à CPI/DJI).
- **Sélecteur de type** (`SelectPille`) coloré dans la teinte du type en cours (bordure, chevron,
  survol, texte) — CP/RTT/CPA/CSS/CE ont une variante de texte **plus foncée** que leur token de
  base (`TEXTE_TYPE_IMPORTANT`, classes littérales une par code, RTT réutilisant
  `--color-status-success-fg` déjà dans la palette, les autres en valeur arbitraire ~35% plus sombre)
  — la couleur brute de ces tokens est trop peu contrastée en typo sur fond blanc, mais reste
  inchangée partout ailleurs (badges, pastilles calendrier).
- **Un seul jour possible en ne renseignant que "Du"** : le calcul de jours/solde ne bloque plus sur
  `fin` renseigné — `finPourCalcul = fin && fin >= debut ? fin : debut`, utilisé partout (calcul,
  solde, soumission). Le sélecteur journée/demi-journée reste toujours côté "Du" tant que la période
  effective est un seul jour (`unSeulJour = Boolean(debut) && (!fin || fin === debut)`), y compris
  quand "Au" est explicitement renseigné à la même date que "Du" — il ne "saute" côté "Au" que pour
  une vraie période multi-jours.
- **`DatePicker`** (`components/ui/DatePicker.tsx`) — quatre nouvelles props opt-in (défaut =
  comportement historique pour CPI/DJI, non touché) :
  - `compact` : champ + grille légèrement réduits (texte `text-lg` au lieu de `text-xl`, cellules
    38/36px au lieu de 44/42px).
  - `dateMarquee` : matérialise une date dans la grille par un **rond plein** dans la couleur
    d'accent de CE picker (classe globale `.rdp-jour-marque`, `app/globals.css`) sans que ce soit la
    date sélectionnée de ce picker — utilisé sur "Au" pour garder un repère visuel de "Du" une fois
    qu'on choisit la fin de période.
  - `moisInitial` : mois d'ouverture de la grille (sinon mois de `value`/mois courant) — le picker
    "Au" s'ouvre directement sur le mois de "Du" plutôt que toujours le mois courant.
  - **Calendrier rendu en portail** (`createPortal` dans `document.body`, `position: fixed` calculée
    depuis `getBoundingClientRect()` du champ, recalculée au scroll/resize) — nécessaire depuis que
    `Modal` limite sa hauteur (`max-h-[90vh]`, voir plus bas) : un calendrier en `position: absolute`
    classique se retrouvait rogné par l'`overflow-y-auto` du corps de la popin dès qu'il dépassait la
    zone visible. Le clic-extérieur (fermeture) vérifie maintenant aussi le contenu du portail
    (`popoverRef`), sinon un clic dans le calendrier se serait interprété comme "extérieur".
  - **Jour "aujourd'hui" matérialisé de façon neutre** sur tous les calendriers de l'app (règle
    globale, `app/globals.css` : `.rdp-today` — anneau `--color-ink-500` + texte `--color-ink-900`),
    plutôt que dans la couleur d'accent de chaque instance (qui varie par type de congé) — cohérence
    demandée entre CPI/DJI et "Poser un jour".
- **Bug de calcul corrigé** : `joursOuvres(debut, finPourCalcul, joursFeries)` n'passait pas
  `djImposees` (4e paramètre optionnel de la fonction, `lib/joursFeries.ts`) — une ou plusieurs DJI à
  l'intérieur d'une période sélectionnée n'étaient donc jamais déduites (0,5j chacune) du nombre de
  jours ni du solde affichés. Signalé par Vincent avec un cas réel (31/08→25/09, 2 DJI dans la
  période, total affiché comme si elles n'existaient pas) ; corrigé en passant `djImposees` (déjà
  chargée pour le détail "voir", voir plus bas).
- **Détail "voir" (lien sous "Soit N jours")** — bascule un encart gris `bg-surface-app` sous le
  champ (le lien passe de "voir" à "masquer", pas de calendrier mensuel complet) : jours de la
  période mis à plat par semaine (une ligne par semaine, week-ends toujours masqués comme
  `MiniCalendrier`), en-têtes L-M-M-J-V par semaine, libellé du mois affiché seulement quand il
  change d'une semaine à l'autre. Chaque jour coloré selon sa vraie nature plutôt que toujours la
  couleur du type demandé — même priorité que `MiniCalendrier` : férié > congé imposé (CPI) > demi-
  journée imposée (DJI) > une autre demande personnelle déjà posée (`codeDuJour`) > le type en cours
  de saisie sinon. Objectif : visualiser comment la période choisie s'articule avec d'autres
  absences déjà en place, sans reproduire un calendrier mensuel complet.
- **Gestion des soldes négatifs** : `pillSolde` inverse son style quand la valeur est négative — fond
  blanc, texte rouge (`--color-status-danger-fg`), liséré dans la couleur du type (au lieu du badge
  plein couleur habituel). Le bouton "Envoyer la demande" est **désactivé** dès que "Après la
  demande" serait négatif (`soldeNegatif`), et le `Button` (`components/ui/Button.tsx`) a son état
  désactivé revu globalement — fond/texte gris (`bg-ink-300`/`text-ink-500`) au lieu d'une simple
  opacité réduite sur la couleur active, pour que "désactivé" se voie sans ambiguïté (tous les
  boutons de l'app, pas seulement celui-ci).
- **Ligne "Actuel" du bloc Solde** volontairement moins mise en avant que les deux autres lignes
  (à la date de la demande / après la demande) : fond blanc, liséré + texte dans la couleur du type
  (variante "off" de `pillSolde`, 3e paramètre `attenue`) plutôt que le badge plein couleur.
- **Compteur de caractères sur "Message"** (`NOTE_LONGUEUR_MAX = 200`, `maxLength` sur le
  `Textarea`) — compteur `x/200` sous le champ, passe en orange (`text-status-warning-fg`) à partir
  de 175 caractères, en rouge (`text-status-danger-fg`) à 200 (limite dure, blocage de la saisie au-
  delà, pas juste un avertissement).
- **`Modal` (`components/ui/Modal.tsx`)** — deux changements qui touchent TOUTES les popins de l'app,
  pas seulement celle-ci :
  - Le panneau est maintenant borné à `max-h-[90vh]` (`flex flex-col`) : l'en-tête reste fixe, le
    corps scrolle en interne (`overflow-y-auto`) — avant ce fix, une popin au contenu long (ex.
    "voir" déployé sur une longue période) pouvait dépasser la hauteur de l'écran sans aucun scroll
    possible.
  - `align="top"` remonté (`pt-12` au lieu de `pt-24`) — popin plus proche du haut de l'écran.
  - **Essai fait puis annulé dans la même session** : verrouillage du scroll de la page derrière une
    popin ouverte (`document.body.style.overflow = "hidden"` en effet de montage/démontage) — retiré
    à la demande de Vincent juste après implémentation, la page derrière doit rester scrollable.
- **Bug de comptage des jours corrigé (18/08/2026)** — "Soit N jours" dans la popin "Nouvelle
  demande" ne déduisait que week-ends/fériés/DJI (via `joursOuvres`), pas les congés imposés (CPI)
  ni une demande personnelle déjà posée sur la période choisie : ces jours étaient comptés en trop
  dans le nombre de jours ET dans l'impact sur le solde (signalé par Vincent avec un cas réel : CP
  10/07→31/08 avec un CPI 17→21 août, système affichait 35,5j au lieu de 30,5j). Premier correctif
  (comparer `typeSurDemiJour(...)` à `option.code`) incomplet : confondait "demi-journée libre et
  demandée" avec "déjà occupée par une AUTRE demande du même type" dès que le chevauchement était,
  par exemple, un CP sur un CP déjà posé (aucune confusion possible avec RTT, couleur différente —
  c'est ce qui a permis de déceler le vrai problème). Fix définitif : séparation de
  `typeOccupantDemiJour` (ce qui occupe déjà une demi-journée, indépendamment de la nouvelle
  demande) et `typeSurDemiJour` (ce qui s'affiche dans le détail "voir") — le comptage n'utilise
  QUE le premier. Vérifié sur les deux cas réels signalés (30,5j ; et une demande CP 18/09→28/09
  chevauchant une demande CP déjà posée 21→25/09 → 2j, pas 12).
  - **Trou de règle de gestion identifié en creusant ce bug** (ajouté au Backlog, priorité Haute) :
    le contrôle anti-chevauchement CPI/DJI/demande existante n'existe QUE côté client, dans le
    filet de sécurité de `handleSubmit` (`PoserDemandeModal.tsx`) — et il ne couvre même pas les
    DJI. Rien côté serveur : `creerDemande` (`demandes.repository.ts`) insère sans vérifier
    `conges_imposes`/`demi_journees_imposees`, et `validerDemande` ne revérifie rien au moment de
    la validation manager (un CPI ajouté après coup sur une demande déjà en attente ne redéclenche
    aucune alerte). Explique une partie des données de test incohérentes trouvées en base (demandes
    validées chevauchant un CPI).
  - **Nettoyage associé** : `NouvelleDemandeForm.tsx` (ancien formulaire plein écran, remplacé par
    la popin le 18/08/2026 mais laissé en place "au cas où") supprimé — plus référencé par aucune
    route depuis que `/nouvelle-demande` pointe sur `PoserDemandeModal`, c'était un second chemin
    de création qui contournait le filet de sécurité anti-chevauchement.
- **Décision produit sur le chevauchement CPI, puis étendue à tout chevauchement (18/08/2026)** —
  signalé par Vincent avec un cas réel : demande CP 14→24 août avec 5 jours de CPI au milieu, comptage
  correct (2 jours affichés) mais soumission bloquée par le filet de sécurité avec un message
  générique. Première décision : un CPI au milieu d'une période plus large ne doit PLUS bloquer la
  soumission — il est déjà exclu du décompte (`typeOccupantDemiJour`), donc une période avec un CPI
  dedans est un cas légitime, pas une erreur à corriger. Étendue le même jour à TOUT chevauchement, y
  compris avec une AUTRE demande personnelle (cas réel : une journée déjà posée le 11/08, pas encore
  validée ; poser ensuite 10/08→13/08 compte bien 3 jours, ce qui est correct — il ne doit pas non plus
  y avoir de blocage) : **la transparence prime sur le blocage**, principe produit explicite ("les
  calendriers sur la page soldes sont là pour ça"). `handleSubmit` (`PoserDemandeModal.tsx`) n'a plus
  aucun filet de sécurité anti-chevauchement — le calcul exclut déjà ce qui est occupé, il suffit de
  l'afficher correctement. Le détail "voir" matérialise maintenant une légère transparence
  (`opacity-45`) sur toute demi-journée déjà occupée (férié, CPI, DJI, ou une autre demande), même
  quand elle partage la couleur du type affiché (avant, un jour "CP sur CP" se fondait visuellement en
  un bloc plein sans distinction — corrigé en rendant systématiquement deux demi-blocs plutôt qu'un
  bloc unique quand les couleurs coïncident). Vérifié en soumettant deux vraies demandes (14/08→24/08,
  2j ; 10/08→13/08, 3j avec le 11 en transparence). **Erratum (07/12/2026)** : ces valeurs étaient celles de l'écran ; une autre demande au milieu d'une période n'était pas déduite à l'enregistrement — voir « Poser autour de demandes existantes ». `jourDejaOccupe` (CPI + demande) reste inchangée
  par ailleurs, toujours utilisée pour désactiver les BORNES du `DatePicker` (on ne peut pas démarrer/
  finir littéralement sur un jour déjà occupé, seul le milieu d'une période n'est plus bloquant).
  - **Verrouillage du sélecteur de demi-journée sur une DJI** — cas à la marge signalé par Vincent :
    une période qui démarre ou se termine sur une DJI doit verrouiller le sélecteur Du/Au (ou le
    sélecteur "Journée/Matin/A. midi" en mode un seul jour) sur l'unique créneau cohérent (celui que la
    DJI n'occupe pas) plutôt que de laisser un choix qui n'a pas de sens. Implémenté via
    `djiSurDate`/`demiParDefautDebut`/`demiParDefautFin` et des listes d'options filtrées
    (`dureeUnJourOptions`/`demiDebutOptions`/`demiFinOptions`), `SelectPille` passé en `disabled` quand
    une seule option reste. Vérifié : demande d'un seul jour sur une date avec DJI l'après-midi →
    sélecteur verrouillé sur "Matin", 0,5 jour.
  - **Extraction en composant partagé** — le détail "voir" (grille par semaine, transparence) et le
    résolveur d'occupant (`typeOccupantDemiJour`) étaient dupliqués nulle part ailleurs jusqu'ici, mais
    la nouvelle fonctionnalité "Voir" côté validation manager (ci-dessous) en avait besoin à
    l'identique : extraits dans `components/demandes/DetailPeriodeConges.tsx`
    (`DetailPeriodeConges` + `creerResolveurOccupant` + `demiCouvertePeriode`), `PoserDemandeModal.tsx`
    refactorisé pour consommer ce module plutôt que sa propre copie.
- **Lien "Informations complémentaires" sur la validation manager (18/08/2026)** — demande de Vincent :
  sur "Suivre les demandes" (`/suivre/demandes`, `SuivreDemandesPage.tsx`), dans le panneau de détail
  d'une demande "en attente" (`DetailCongePanel.tsx`), APRÈS l'encart Décision (Commentaire +
  Refuser/Valider), un lien "Informations complémentaires" (même gabarit que le lien "Régularisation"
  déjà existant pour validé/annulé — texte + chevron) déploie la même représentation par semaine que la
  popin de dépôt (`DetailPeriodeConges`), pour que le manager voie concrètement ce qui compte avant de
  valider. Essai intermédiaire abandonné le même jour : d'abord posé sur `/suivre` ("Demandes à
  traiter", `DemandeEquipeRow.tsx`) et libellé "voir"/"masquer" entre le récap et les boutons — mauvais
  écran (Vincent visait "Suivre les demandes") et mauvais libellé/emplacement, entièrement revu.
  L'occupant (transparence) se base sur les AUTRES demandes du même employé (filtrées depuis
  `useDemandesEquipe`, qui charge déjà toute l'équipe) plutôt que sur celles du manager — calendrier
  (fériés/CPI/DJI) chargé une fois dans `SuivreDemandesPage` via `useCalendrier` (année courante +
  suivante, données globales valables pour n'importe quel employé) et passé en props (optionnelles :
  absentes, le lien ne s'affiche pas — `CongesPaiePage.tsx`, qui réutilise aussi `DetailCongePanel`
  mais ne traite pas de demandes "en attente" par ce panneau, n'a rien à changer).
- **Comptage serveur corrigé — DJI et CPI (18/08/2026)** — `calculerNbDemiJournees`
  (`demandes.repository.ts`, calcul exécuté à l'enregistrement réel dans `creerDemande`) ne déduisait
  ni les DJI ni les CPI de la période, contrairement à l'aperçu client (`typeOccupantDemiJour`),
  causant un décompte PERSISTÉ différent de celui affiché avant l'envoi (signalé par Vincent : demande
  3→7 août comptée 5j en base au lieu de 4,5j, la DJI du 7/08 non déduite). Fix : ajout d'un fetch de
  `demi_journees_imposees` et `conges_imposes` sur la période (en plus de `jours_feries` déjà
  interrogé), et d'un helper `demiCouvertePeriode` dupliqué côté serveur (pas de module partagé entre
  code serveur et composant, même limitation que côté client). Vérifié en soumettant une vraie demande
  31/08→11/09/2026 couvrant la DJI du 11/09 après-midi : affichée 9,5j avant envoi, persistée 9,5j en
  base après envoi (`/historique`). **Les demandes de test déjà en base avant ce fix ne sont PAS
  corrigées rétroactivement** — "3 août-7 août 2026" reste à 5j (devrait être 4,5j) et "14 août-24 août
  2026" reste à 7j (devrait être 2j), ce sont des données de test à corriger manuellement ou à ignorer.
  Toujours aucune vérification anti-chevauchement CPI/DJI côté serveur ni à la validation manager (voir
  Backlog, priorité Haute, point non traité par ce fix).
- **Deux entrées retirées de la nav "Poser" (18/08/2026)**, `components/layout/tabs.ts` :
  - **"Calendrier2"** (`/calendrier2`, `components/dashboard/Calendrier2Page.tsx`) — route et
    composant supprimés, plus référencés nulle part ailleurs. Distinct de `/parametrer/calendrier2`
    (`Calendrier2Page` dans `components/parametrer/CalendrierPage.tsx`, libellé nav "Calendrier"),
    conservé — deux composants différents qui partageaient juste le même nom.
  - **"Nouvelle demande"** (`/nouvelle-demande`) — seule l'entrée de nav est retirée, la route et
    `PoserDemandeModal` restent en place (deep-link toujours fonctionnel) : le parcours réel passe
    par la tuile "Poser un congé" d'Accueil, qui ouvre déjà la popin en state local sans navigation
    (`Dashboard2Page.tsx`), rendant l'entrée de nav redondante.
- **Tiroir "Mes demandes" ("Listing") sur Accueil (18/08/2026)**, `components/dashboard/ListingTiroir.tsx`
  — nouveau tiroir déclenché par une pill grise après "Journal" : liste les demandes triées par date de
  dernière action (Validé/Refusé si décidée, sinon Posé) décroissante, gabarit complet
  `DetailCongePanel` empilé tel quel (pas de liste intermédiaire cliquable, essayé puis abandonné).
  Trois nouvelles props opt-in sur `DetailCongePanel` (`components/suivre/DetailCongePanel.tsx`),
  toutes scopées à cet usage (aucun autre appelant — `SuivreDemandesPage`/`CongesPaiePage` gardent le
  gabarit d'origine) :
  - `masquerFermer` — cache la croix de fermeture individuelle (le tiroir n'en a pas besoin, chaque
    carte n'a pas sa propre fermeture).
  - `masquerTypeBadgeBandeau` — cache le cercle `TypeBadge` du bandeau, remplacé par une pastille de
    couleur directement sur la ligne dates (comme `SuiviDemandeRow`) ; le bandeau lui-même perd son
    fond coloré plein cadre (devient transparent, juste le texte teinté via `classeTexteTypeBadge` +
    la pastille), le séparateur entre le titre et les dates est retiré, celui entre les dates et le
    feed (Posé/Validé/Refusé) passe dans la couleur du type (`classeBordureTypeBadge`) plutôt que gris,
    l'espace en bas de carte est réduit de moitié, et les classes `xl:sticky xl:top-4 xl:w-64
xl:shrink-0` (pensées pour l'usage sidebar de page) sont retirées pour ce contexte de tiroir étroit
    — **sans ce dernier point, plusieurs cartes `position: sticky` empilées cassaient complètement le
    scroll du tiroir sur grand écran (≥1280px), bug découvert et corrigé le 18/08/2026**.
  - `masquerBandeau` (préexistant, ajouté plus tôt le même jour pour un tiroir "En validation" — voir
    ci-dessous, depuis supprimé) : reste disponible dans l'API du composant, plus aucun appelant actuel.
    Largeur du tiroir : `294px` (colonne droite normale de `DetailCongePanel`, `w-64`/256px, élargie de
    15% à la demande explicite de Vincent). En-tête ("Mes demandes" + croix) repris tel quel du tiroir
    "Journal" (`ActiviteRecenteFeed`).
- **Tiroir "En validation" ajouté puis entièrement supprimé (18/08/2026)** — `DemandesEnAttenteTiroir`
  (composant + pill orange sur Accueil, ouvrait la liste des demandes en attente du collaborateur) créé
  en premier essai de ce type de tiroir, puis retiré à la demande de Vincent une fois "Mes demandes"
  en place (redondant). Fichier `components/dashboard/DemandesEnAttenteTiroir.tsx` supprimé, plus
  aucune référence dans le code (seul un commentaire dans `DetailCongePanel.tsx` documente encore
  pourquoi `masquerBandeau` existe).
- **Lien "Suivre mes demandes" retiré puis réintroduit en grande phrase cliquable (18/08/2026)** — le
  lien texte souligné vers `/historique` (non filtré) a été supprimé une première fois (redondant avec
  "Mes demandes"), puis Vincent a demandé 3 "grandes phrases" cliquables sous Soldes (même taille que
  "Bonjour, {prénom}", `text-2xl`, puis passées à `text-[30px]`, fond `hover:bg-mint`/texte blanc au
  survol) : "Poser un congé" (ouvre la popin), "Suivre mes demandes" (ouvre le tiroir "Mes demandes"),
  "Quelles semaines poser en 2027 ?" (ouvre `ReglesCongesModal`, le même "découvrir"). **Ces 3 phrases
  ont ensuite été retirées d'Accueil (`Dashboard2Page.tsx`) le même soir** — gardées uniquement sur
  Accueil2 (`Dashboard3Page.tsx`, voir ci-dessous), le "premier Accueil" reste avec "découvrir" +
  gros bouton "Poser un congé" dans la grille Soldes + "Journal"/"Mes demandes".
- **Accueil2 redevenu un vrai duplicata de travail (18/08/2026)** — supprimé une première fois dans la
  soirée (route `/dashboard3`, composant `Dashboard3Page.tsx`, entrée nav "Accueil2" dans
  `components/layout/tabs.ts`, `CalendrierMoisCourantCard.tsx` orphelin supprimé avec), puis recréé à
  la demande de Vincent ("tu me dupliques le dashboard d'accueil") — copie fraîche de `Dashboard2Page`
  à ce moment-là (avec les 3 grandes phrases), pour itérer sans toucher à `/`. Diverge ensuite
  rapidement de `Dashboard2Page` : "découvrir", gros bouton "Poser un congé", "Journal" et "Mes
  demandes" retirés, titres "Soldes"/"Mes Congés" renommés "Mes Soldes"/"Mes Congés" en `text-sm
font-semibold` (taille des onglets de période plutôt que `text-lg font-bold`), puis **toute la
  section "Mes Congés" (calendrier + colonne légende CPI/DJI/Fériés/PERSO + popins CPI/DJI/FERIE/PERSO
  - snippet demande au clic jour) supprimée entièrement** — Accueil2 ne montre plus que Soldes + les 3
    phrases. Gros nettoyage de code mort qui en découle (tous les états/fonctions/imports liés au
    calendrier — `onglet`, `legendeOuverte`, `tipoDuJour`, `estEnGroupe`, `SnippetDemande`,
    `LegendeCard`, etc. — retirés du fichier, plus que ~180 lignes contre ~780 avant).
- **Alignement grille Soldes/calendrier — essai imparfait, à reprendre (18/08/2026)**, `Dashboard2Page.tsx`
  — demande de Vincent : élargir les cards CP/RTT/CPA (pas le bouton "Poser un congé") pour que son
  bord droit s'aligne avec le bord droit du 4ème mois du calendrier "Mes Congés" en dessous. Essayé via
  une grille `md:grid-cols-[1fr_1fr_1fr_160px]` dans un conteneur `flex-1` accompagné d'une colonne
  fantôme invisible `md:w-72 md:shrink-0` (même largeur que la colonne légende du calendrier, pour que
  le calcul `flex-1` soit identique des deux côtés) — résultat approximatif (~40px d'écart mesuré à
  1280px de large), pas un alignement pixel-parfait : la largeur du calendrier est **pilotée par son
  contenu** (`grid-template-columns: repeat(auto-fit, minmax(170px, 1fr))`, s'arrête dès qu'un Nème mois
  ne rentre plus) et non par l'espace flex disponible, alors que la grille Soldes (colonnes `1fr`) elle
  grandit toujours pour remplir tout l'espace qu'on lui donne — les deux logiques de largeur sont
  fondamentalement différentes, un alignement exact demanderait une mesure en JS plutôt qu'une règle
  CSS déclarative. **Vincent : "il va falloir qu'on se pose sur les grilles à un moment, c'est
  n'importe quoi"** — voir Backlog, à reprendre en session dédiée plutôt qu'en itérations rapides.
- **"Mes demandes" (Accueil, `Dashboard2Page.tsx`) — chantier "vu" + refonte en phrase, en cours
  d'itération (18/08/2026)** — **documentation précise et à jour dans
  [SUIVI-DECISIONS.md](SUIVI-DECISIONS.md)** (règles de gestion, principes d'affichage, composants
  concernés) ; le résumé chronologique ci-dessous reste comme trace de la genèse/des essais
  abandonnés, mais SUIVI-DECISIONS.md fait référence en cas de divergence. Déclenché par un constat
  de Vincent : "Validées"/"Refusées" ne sont pas
  des notions valables dans la durée (ce sont des événements passés, pas un état), contrairement à "en
  attente" (état réel, toujours vrai tant que non traité) — le journal (`ActiviteRecenteFeed`) est le
  bon endroit pour représenter les décisions, pas des compteurs permanents.
  - **Notion de "vu" — migration Supabase durable** (pas un flag client/localStorage, choix explicite
    de Vincent : "je préfère que l'on code un truc pour durer") : colonne `demandes_conges.vu boolean
not null default false` + fonction `marquer_demande_vue(p_demande_id)` en `security definer` (la
    policy RLS salarié n'autorise l'update que sur une demande `en_attente` ; passer par une fonction
    dédiée évite d'élargir cette policy aux demandes déjà décidées, ce qui aurait aussi exposé les
    autres colonnes — dates, statut... — à une modification côté client). Générique à tout statut
    décidé (pas seulement "validée"), donc déjà prêt pour "refusée" sans nouvelle migration. `vu`
    repasse à `false` à chaque nouveau changement de statut (`deciderDemande`/
    `remettreEnAttenteDemande` dans `demandes.repository.ts`) — une décision (ou un changement de
    décision) est une nouvelle information à consulter. Migration appliquée manuellement par Vincent
    dans le SQL editor Supabase (voir `supabase/schema.sql`, section demandes_conges + fonctions
    utilitaires). Exposé côté app via `Demande.vu` (`lib/types.ts`), `marquerDemandeVue()`
    (repository), `marquerVue()` (`useDemandes`).
  - **3 pills "En attente"/"Validées"/"Refusées"** (compteur + lien vers `/historique` filtré,
    `?statut=en_attente` / `valide_non_vu` / `refuse_non_vu`, sort par `datePose` desc côté
    `HistoriquePage`) créées puis **la carte entière masquée (`hidden`, contenu conservé)** une fois
    remplacée par la phrase ci-dessous — à supprimer pour de bon ou réutiliser plus tard, pas encore
    tranché ("il y a un bloc qui est masqué que l'on effacera peut-être plus tard à voir").
  - **État actuel retenu : une phrase unique** au-dessus de "Mes Congés" — "Mes demandes" (texte,
    `text-sm`) + `{n} demande(s) en attente` (stabilo orange si `n > 0`, sinon texte gris neutre) +
    séparateur `|` + soit "aucune décision récente" (gris) soit `{n} nouvelle(s) décision(s)` (stabilo
    **vert** uniquement quand il n'y a **aucune** demande en attente — sinon reste en gris neutre, l'
    attente prime toujours sur les décisions) + lien "afficher le journal" (gris, ou **vert gras**
    dans le même cas de priorité "décisions"). Essais intermédiaires tous annulés à la demande de
    Vincent : tiroir "Mon journal" calé/redimensionné sur le bord droit de la carte (290px) avec
    `DetailCongePanel` affiché en ligne au clic sur une entrée ("ça devient compliqué, je suis pas
    convaincu") ; 4ème bloc façon `SoldeCard` (fond `status-warning`, sablier à la place du
    `TypeBadge`, "3 Demandes"/"en attente de validation") sous Soldes ; carte "Mes demandes"
    dupliquée + renommée "Suivre les validations" à droite.
  - **Journal (`ActiviteRecenteFeed.tsx`)** : titre "Activité récente" → "Mon journal". Une ligne
    "décision" (validée/refusée) non vue (`!demande.vu`) s'affiche en emphase (fond `status-success`
    à 40%, texte en gras) — le "vu" se marque à la **fermeture** du volet (`fermerJournal()` dans
    `Dashboard2Page.tsx`, passé comme `onFermerTiroir`), pas à l'ouverture, sinon l'emphase
    disparaîtrait avant que l'utilisateur n'ait eu le temps de la voir. **Bug corrigé le même jour** :
    le journal est plafonné à 6 lignes (`NB_LIGNES`) et triait par date avec un départage "décidé
    avant posé" à date égale — plusieurs décisions tombées le même jour pouvaient repousser une
    demande encore "en attente" hors des 6 lignes visibles (constaté par Vincent : "je n'en vois que
    2 dans son journal" alors que le compteur affichait 3). Les événements "posé" d'une demande encore
    en attente (`EvenementFeed.enAttente`) sont désormais réservés en priorité, le reste des lignes
    comblé par les événements les plus récents, l'ensemble retrié chronologiquement pour l'affichage.
- **Accueil2 (`/dashboard3`) supprimé pour de bon (18/08/2026)** — ancienne version de travail
  utilisée pour itérer sans toucher à `/`, devenue inutile une fois "Mes demandes"/le suivi des
  décisions stabilisés sur l'Accueil réel. Supprimés : la route `app/(app)/dashboard3/page.tsx`, le
  composant `components/dashboard/Dashboard3Page.tsx`, l'entrée de nav "Accueil2" dans
  `components/layout/tabs.ts`. Aucun composant partagé n'est devenu orphelin (`SoldeCard`,
  `ActiviteRecenteFeed`, `ListingTiroir`, `ReglesCongesModal`, `PoserDemandeModal`,
  `SoldeDetailPanel` restent tous utilisés par `Dashboard2Page`/ailleurs).
  - À cette occasion, 5 composants déjà orphelins repérés dans `components/dashboard/` (restes
    d'essais Accueil2 du 16/08/2026, jamais importés nulle part) : `MesSoldesCard.tsx` (supprimé le
    18/08/2026), `ProchainsJoursOffCard.tsx`, `ActiviteRecenteTable.tsx`, `ActiviteRecenteListe.tsx`,
    `ActiviteRecenteCard.tsx` (ces 3 derniers restent en place pour l'instant). Page de test
    temporaire créée pour les visualiser avant décision : `app/(app)/preview-orphelins/page.tsx`
    (route `/preview-orphelins`) — **à supprimer une fois Vincent statué**, voir Backlog.
- **Page "Demandes à traiter" (`/suivre`) supprimée (18/08/2026)** — Vincent : plus utilisée,
  redondante avec "Suivre les demandes" (`/suivre/demandes`). Supprimés : la route
  `app/(app)/suivre/page.tsx`, le composant `components/suivre/SuivrePage.tsx`, et les composants
  devenus orphelins `SalarieRow.tsx`, `CongesConsommesCard.tsx`, `DemandeEquipeRow.tsx`,
  `HistoriqueSoldeModal.tsx`. **Point d'attention traité** : le lien niveau 1 "Suivre" du header
  (`components/layout/niveau1.ts`, `getNiveau1Items`) pointait vers `/suivre` — redirigé vers
  `/suivre/demandes` pour ne pas laisser un 404 au clic sur "Suivre" dans le header. Entrée
  "Demandes à traiter" retirée de `SUIVRE_TABS` (`components/layout/tabs.ts`), import `ClipboardCheck`
  (lucide-react) retiré avec. `SuiviDemandeRow.tsx` avait été identifié à tort comme orphelin par une
  première recherche automatisée — restauré : toujours utilisé par `DetailCongePanel.tsx` et
  `/design-system`.
- **Audit de grille Accueil/Poser + largeur unifiée à 1180px (18-20/08/2026)** — audit demandé par
  Vincent avant un refacto des soldes : la grille Soldes (colonnes `1fr`, grandit pour remplir
  l'espace) et la grille calendrier "Mes Congés" (`auto-fit minmax(170px,1fr)`, pilotée par son
  contenu) suivent deux logiques différentes qui ne peuvent pas être alignées pixel-perfect sans
  abandonner l'une des deux philosophies. Décision de Vincent : **1) objectif d'alignement
  abandonné**, **2) nettoyage** — le hack de "colonne fantôme" (`div` invisible `aria-hidden` servant
  à caler un `flex-1`) retiré, ainsi qu'un bloc de 3 pills mortes (En attente/Validées/Refusées,
  jamais affiché, resté `hidden` depuis le 18/08/2026). À la suite de l'audit, largeur de travail du
  projet unifiée : un seul `max-w-[1180px]` centré porté par `AppShell.tsx`/`HeaderBar.tsx`
  (remplace l'ancien `1440px` du header + les `md:max-w-6xl`/`max-w-[1152px]` dupliqués
  individuellement dans 8 pages, retirés — `md:max-w-none` ajouté à la place pour neutraliser le
  `max-w-md` mobile au-delà du breakpoint `md`). Gouttière rail↔contenu réglée à 16px total
  (`px-3` sur `AppShell` + `px-1` déjà présent sur chaque page, les deux s'additionnent). Fond de
  page blanc au-delà de 1180px (`body` dans `globals.css`), le bandeau de travail (1180px) garde
  `bg-surface-app` porté par `AppShell` (pas par `body`). L'incohérence overlay (Accueil) vs reflow
  (Historique/Suivre, `DetailCongePanel`) pour afficher un détail complémentaire reste non tranchée
  — loggée dans Backlog plutôt que corrigée dans la foulée (accord de Vincent : "oui").
- **Micro-interactions Accueil (20/08/2026)** — suite de l'audit ci-dessus, itéré par petites
  touches successives sur la carte Soldes :
  - `SoldeCard` (`components/ui/SoldeCard.tsx`) : cards CP/RTT/CPA plafonnées à 200px de large
    (grille `minmax(0,200px)` au lieu de `1fr`). Ancienne pastille "i" (ouvrait `SoldeDetailPanel`)
    remplacée par un lien texte "Suivre" ferré contre le chiffre de solde, puis **la carte entière
    est devenue cliquable** (`onClick`/`role="button"`/clavier) et le lien "Suivre" a été retiré —
    `avecInfo`/`onInfoClick` supprimés du composant, remplacés par un simple `onClick`. Chiffre de
    solde agrandi de 15% au repos (`text-2xl` → `text-[1.725rem]`). Survol : fond teinté qui se fonce
    de 12% à 30% via une variable CSS `--tone-darken` imbriquée dans deux `color-mix()` (le
    `background-color` reste une seule propriété transitionnable en CSS malgré l'indirection par
    variable), ombre `shadow-sm` → `shadow-md`, card entière `scale-105`, chiffre de solde
    `scale-[1.2]` avec `transform-origin: left` (`origin-left`) pour grossir vers la droite en
    restant ferré à gauche — le tout `transition-[...] duration-200` pour un rendu fluide.
  - Bouton "Poser un congé" (dans la même grille que les `SoldeCard`, toujours dans
    `Dashboard2Page.tsx`) : refondu en picto seul (`PlusCircle` 56px) + libellé en dessous, couleur
    `text-mint`/`hover:text-mint-hover` (nouveau token `--color-mint-hover`, mint éclairci de 15%
    vers le blanc), fond blanc à 30% d'opacité (`bg-surface-card/30`), ombre légère
    `shadow-sm`/`hover:shadow-md`, grossit de 10% au survol (`hover:scale-110`, bouton entier —
    picto et libellé scalent ensemble, pas de `group-hover` séparé).
  - Titre de section "Soldes" → "Suivre mes soldes", réduit et grisé (`text-lg text-ink-900` →
    `text-sm text-ink-500`), interlignage resserré des deux côtés (valeurs arbitraires ad hoc, voir
    commentaire inline dans `Dashboard2Page.tsx`).
  - Les deux composants (`SoldeCard`, bouton "Poser un congé") documentés dans `/design-system`
    (`DesignSystemPage.tsx`) avec le détail du comportement au survol.
  - Récurrence notable pendant cette session : le bundle dev Turbopack reste régulièrement en
    retard sur les nouvelles classes Tailwind arbitraires (`hover:[--var:x%]`, `scale-[1.2]`,
    `bg-x/40`...) — `--tone-darken`/`--color-mint-hover` etc. n'apparaissaient pas dans le CSS
    généré tant que `.next` n'était pas vidé. Fix systématique : `preview_stop` → `rm -rf .next` →
    `preview_start`.
- **Refonte "Suivi de solde" (`SoldeDetailPanel`, 18-20/08/2026)** — documentation complète dans
  [SUIVI-SOLDE.md](SUIVI-SOLDE.md) : dissociation visuelle pill congé vs badge d'info (Solde
  N-1/Acquisition), popin Accueil unifiée avec `DetailCongePanel` au clic sur une pill (transition
  de largeur, empilement mobile sous la ligne concernée, animation `detail-fade-in` au changement
  de ligne), hauteur/largeur proportionnelles à l'écran. **Bug significatif rencontré et corrigé** :
  une classe Tailwind arbitraire construite avec une interpolation JS à l'intérieur du crochet
  (`hover:bg-[...${variable}...]`) ne génère jamais de règle CSS — Tailwind scanne le code source
  littéralement, pas une valeur résolue à l'exécution. La classe s'affichait dans le DOM sans le
  moindre effet, symptôme identique à un bundle Turbopack en retard mais **aucun rapport avec le
  cache** — piège à yeux ouverts pour la suite, détail complet et pattern de correction (lookup
  object figé par valeur) dans SUIVI-SOLDE.md. Le même bug de transition `scale`/`transform` que
  celui découvert ici existe aussi dans `SoldeCard.tsx`, pas encore corrigé (tâche en arrière-plan
  proposée).
- **Refonte "Mon Calendrier"/"Prochains jours off" (20/08/2026)** — suite du même chantier Accueil,
  gros volume d'itérations dans la même session :
  - **Colonne légende CPI/DJI/Fériés/PERSO retirée** (popins, cards, tout le code associé dans
    `Dashboard2Page.tsx`, ~350 lignes) sans modifier la largeur du calendrier. `ProchainsJoursOffCard`
    (jusque-là orphelin, voir Backlog) intégrée à la place — sœur de "Mon Calendrier" dans le même
    `flex md:flex-row`, largeur 288px (`md:w-72`), liste dans une zone scrollable interne
    (`overflow-y-auto`) plafonnée à 604px de haut (= 2 lignes de cards mois) plutôt que de suivre la
    hauteur réelle du calendrier.
  - **Notion "CI" (Congés Imposés)** introduite côté collaborateur uniquement (Accueil) : CPI et DJI
    fusionnés visuellement (même couleur, celle de CPI ; même libellé "CI") sur le calendrier et dans
    la liste — la distinction CPI/DJI reste pertinente côté paramétrage Delphine, jugée pas utile pour
    le collaborateur. Bug découvert au passage : le variant "circle" (par défaut) de `TypeBadge`
    ignore sa prop `label` (seuls "outline"/"pill" la respectent) — contourné par un badge local
    dédié (`BadgeTypeLeger` dans `ProchainsJoursOffCard.tsx`) plutôt que de corriger le composant
    partagé, la fusion CPI/DJI ne devant s'appliquer qu'ici.
  - Chaque jour off listé est devenu sa **propre card** (fond blanc, coins légèrement arrondis,
    ombre, fond teinté à 3% de la couleur du type — même procédé `color-mix` que les compteurs de
    solde `SoldeCard`, mais atténué) plutôt qu'une ligne dans une liste à séparateurs `border-b`.
    Séparateurs de mois (`AOÛT 2026`, etc., `text-[11px] font-semibold text-ink-500 uppercase`,
    interlignage asymétrique 24px au-dessus/4px en dessous) insérés à chaque changement de mois. Plus
    de plafond de lignes (`NB_LIGNES` retiré) : liste intégrale, désormais bornée par le filtre
    d'onglet actif plutôt que par un nombre fixe (voir plus bas). Les demandes "en attente" de
    validation sont réintégrées dans la liste (exclues à l'origine) avec le badge sablier/orange de
    `STATUT_CONFIG`.
  - **Grille calendrier responsive** : `grid-cols-3` remplacé par `flex flex-wrap` (1 carte/ligne sous
    `sm`, 2 entre `sm`/`lg`, 3 à partir de `lg`) — avec un `grid`, une dernière ligne incomplète (ex.
    5 mois → 3+2) réservait quand même la 3ᵉ colonne vide, laissant une gouttière béante à droite du
    dernier mois ; en `flex-wrap` la dernière ligne s'aligne simplement à gauche. Cards mois passées à
    250×290px avec padding 24px (`p-6`) et gap 24px (`gap-6`) entre elles pour plus d'aération.
    Chiffres des jours à 16px (`text-base`, nouvelle prop `texteJour` sur `MiniCalendrier`,
    indépendante de la prop `agrandi` existante), en-têtes L/M/M/J/V à 14px. Les lignes de semaines se
    répartissent désormais l'espace vertical disponible de la card (`flex-1 content-between` plutôt
    qu'un `gap-y` fixe) pour mieux remplir la hauteur de 290px quel que soit le nombre de semaines du
    mois (5 ou 6).
  - **Nouvelle card FAQ** (`components/dashboard/FaqCard.tsx`) sous l'ensemble calendrier/liste —
    bord à bord, liste de questions à gauche, réponse de la sélection à droite (empilé sur mobile),
    contenu provisoire ("on affinera").
  - **Clic sur un jour du calendrier avec pastille** : fait défiler "Prochains jours off" jusqu'à la
    card correspondante (recherche par plage de dates, pas par id — les deux composants ne partagent
    pas le même id) et la surligne brièvement (`ring-2` dans la couleur du type, effacé après 1,5s
    côté état parent). **Clic sur un jour SANS pastille** : au survol, le chiffre du jour est remplacé
    par un petit "+" vert (`text-mint`, nouvelle prop `onJourVideClick` sur `MiniCalendrier`) ; au
    clic, ouvre "Poser un congé" (`PoserDemandeModal`) avec ce jour pré-rempli comme date de début
    (nouvelle prop `dateInitiale`), date de fin laissée vide.
  - **Le filtre d'onglet ("Mon Calendrier" — Année en cours / Période de référence CP / Année
    suivante) chapote désormais aussi "Prochains jours off"**, pas seulement la grille calendrier :
    nouvelles props `debutPeriode`/`finPeriode` sur `ProchainsJoursOffCard`, alimentées par le même
    `rangeActive` que la grille. Les deux bornes sont nécessaires (pas seulement la borne haute) : pour
    l'onglet "Année suivante", le début de la période active est dans le FUTUR (1er janvier de l'année
    suivante), donc sans borne basse les jours de l'année en cours restaient visibles (ils passaient
    déjà le filtre générique "à venir"). Titre "Mon Calendrier" + bandeau d'onglets déplacés
    au-dessus des DEUX colonnes (calé à gauche) plutôt que dans la seule colonne calendrier, pour
    refléter visuellement que le filtre s'applique aux deux ; le titre propre de
    "Prochains jours off" a été retiré (le titre commun suffit).
  - **Bug corrigé** : les congés imposés (CPI/DJI) de l'année suivante apparaissaient dans
    "Prochains jours off" même quand le calendrier de cette année n'était pas encore publié
    (`parametrage.valideLe` null) — `useCalendrier` charge ces données dès qu'un paramétrage existe,
    même en brouillon. La grille calendrier avait déjà cette garde (`anneeVisiblePourCommuns`,
    `Dashboard2Page.tsx`) mais pas la liste. Corrigé en appliquant la même règle (année en cours
    toujours visible, année suivante seulement si publiée) — vaut pour tout rôle, y compris
    Admin/Manager : ce n'est pas un filtre de permission par rôle, juste "ce qui a été formellement
    publié". Les jours fériés restent affichés dans tous les cas (faits légaux fixes).
- **Card FAQ (`components/dashboard/FaqCard.tsx`, 20-21/08/2026)** — sous "Prochains jours
  off"/"Mon Calendrier" sur Accueil. Contenu en dur (4 questions provisoires, "on affinera" —
  réponses pas encore validées côté métier), voir Backlog pour l'administration à construire et la
  rédaction définitive.
  - **Structure** : titre "Questions fréquentes" (même typo que le `<h1>` "Bonjour, {prénom}" —
    `text-2xl font-semibold`, pas de soulignement) + sous-texte ("Comprendre les quelques principes
    qui encadrent les congés chez Abeil") dans une colonne fixe `md:w-72` à gauche ; accordéon de
    questions dans une colonne `md:w-[400px]` à droite (une seule dépliée à la fois, réponse affichée
    juste sous la question, chevron haut/bas selon l'état — pas de panneau séparé). Empilé en une
    seule colonne sous `md:`.
  - **Carte "à plat"** : coins carrés, pas de bordure ni d'ombre, fond blanc (`bg-surface-card`).
    Padding horizontal propre conservé (`px-8`/`md:px-12`) — un essai "sans gouttière gauche/droite"
    a été annulé le jour même.
  - **Débordement horizontal bord à bord** (cassant pour la première fois la largeur de travail
    unique `max-w-[1180px]` décidée le 18/08/2026, voir plus haut) : bord droit jusqu'au bord réel du
    viewport, bord gauche collé au rail `SideNav` replié (aucune gouttière `px-3`) — mesuré au
    runtime (pas de solution CSS pure fiable, le cadre 1180px étant centré par `mx-auto` dans un
    `flex` contenant aussi `SideNav`). Repère stable ajouté pour ça : attribut
    `data-sidenav-spacer` sur l'espaceur invisible du rail (`SideNav.tsx`) — son bord droit donne la
    position exacte à coller, indépendante de l'expansion de la nav elle-même au survol (qui reste en
    `position: absolute`, ne bouge pas cet espaceur). Calcul basé sur le PARENT de la card (jamais
    modifié) plutôt que sur elle-même, pour éviter une boucle de rétroaction : mesurer l'élément
    après lui avoir déjà appliqué un `marginLeft` mesure une position faussée, un piège rencontré en
    cours de route (aggravé par le Strict Mode de React qui invoque l'effet deux fois au montage en
    dev, doublant l'erreur si on ne s'en protège pas). Un essai intermédiaire d'étendre aussi le bord
    gauche jusqu'à 0 (sous le rail, recouvert par son `z-40`) a été tenté puis annulé — le padding
    interne de la card ne suffisait pas à dégager le texte du titre, resté partiellement masqué.
- **Historisation "Durée de travail"/"Nature du contrat" (21/08/2026)** — jusqu'ici,
  `utilisateurs.taux_activite` était une colonne scalaire relue "fraîche" par les 5 fonctions de
  calcul de solde (`soldes.repository.ts`), appliquée en multiplicateur plat (`prorata`) à toute la
  période de référence : un changement de taux en cours de période (ex. 100% → 80% à mi-parcours)
  recalculait rétroactivement TOUTE la période comme si le nouveau taux avait toujours été en
  vigueur, faussant le solde CP/RTT affiché. Décision (Vincent) : proratiser le changement **mois
  par mois**, sans recalcul rétroactif, et empêcher la modification libre par menu déroulant sur
  une fiche déjà créée.
  - **Schéma** : nouvelle table `historique_utilisateur` (`utilisateur_id`, `champ` ∈
    `{taux_activite, nature_contrat}`, `ancienne_valeur`/`nouvelle_valeur` en `text`, `date_effet`,
    `auteur_id`, `created_at`) — même esprit que `ajustements_solde` (une ligne par changement,
    RLS lecture manager/admin **+ le salarié concerné** (`utilisateur_id = my_utilisateur_id()`,
    ajouté après coup, voir plus bas), écriture admin uniquement). Colonne `utilisateurs.cree_par_id`
    (uuid, nullable, auto-référence sur `utilisateurs`) ajoutée en parallèle — `null` sur tous les
    profils existants (pas de backfill rétroactif), renseignée à la création pour les nouveaux
    profils.
  - **Règle de granularité** : un changement s'applique au **mois entier** — si `date_effet` n'est
    pas le 1er du mois, le nouveau taux s'applique à partir du 1er du mois **suivant** (le mois de
    la date d'effet finit sur l'ancien taux). Fonction pure `moisEffet()` (`lib/format.ts`,
    partagée moteur de calcul + affichage) et `resolverTauxActiviteEffectif(historique, tauxActuel,
anneeMoisIso)` (`soldes.repository.ts`) : résout le taux en vigueur pour un mois cible ; sans
    historique (ou mois antérieur à la 1ère entrée), retombe sur `tauxActuel`/`ancienneValeur` — un
    profil sans changement calcule un solde identique à avant cette fonctionnalité (non-régression
    vérifiée). Les 5 fonctions de calcul (`fetchSoldes`, `fetchSoldeAnticipe`, `fetchHistoriqueCp`,
    `fetchHistoriqueRtt`, `fetchHistoriqueCpa`) appellent ce résolveur mois par mois plutôt qu'un
    `prorata` unique. `nature_contrat` n'entre dans aucun calcul (purement informatif/RH), même
    historisation mais aucune modification du moteur.
  - **UI (`UtilisateurFichePage.tsx`)** : sur une fiche **existante**, "Durée de travail"/"Nature du
    contrat" passent en lecture seule + bouton "Modifier" ouvrant une popin (sélecteur de valeur +
    "Date d'effet" + Valider) — en **création**, ces deux champs restent des `Select` simples (pas
    encore d'historique possible). Deux tableaux récap sous le formulaire ("Période du mm/aa au
    mm/aa : valeur"), et une colonne latérale "Suivi des modifications" (dot + date + phrase,
    convention `ActiviteRecenteFeed`) : "Fiche créée par {créateur}" en 1ère entrée synthétique,
    puis chaque changement, les deux champs mélangés, du plus récent au plus ancien.
  - **Bug découvert et corrigé le jour même — RLS bloquait la propre lecture du salarié** :
    `historique_utilisateur` avait, comme `ajustements_solde`, une policy `select` restreinte à
    `manager`/`admin`. Un salarié consultant SON PROPRE solde sur Accueil (`fetchSoldes()` sans
    `utilisateurId`) ne pouvait donc pas lire son propre historique de taux — RLS filtre
    silencieusement à 0 ligne (pas d'erreur), le calcul retombait sur `tauxActuel` (flat), donnant
    un solde **différent de celui vu par un manager/admin pour la même personne** sur "Suivre les
    soldes" : exactement le bug qu'on voulait corriger, côté collaborateur cette fois. Policy
    élargie à `my_role() in ('manager','admin') or utilisateur_id = my_utilisateur_id()` — même
    correctif appliqué à `soldes_initiaux` (voir entrée suivante) et à `ajustements_solde`
    (préexistante, même trou, corrigée par cohérence).
  - **Second bug découvert et corrigé — `cree_par_id` affichait le mauvais nom** : la requête de
    lecture embarquait `cree_par:utilisateurs!cree_par_id(prenom, nom)` (jointure sur
    l'auto-référence `utilisateurs → utilisateurs`). PostgREST a résolu cette jointure dans le
    **mauvais sens** en pratique (la ligne qui RÉFÉRENCE celle-ci via `cree_par_id`, plutôt que
    celle qu'elle référence) : la fiche de Delphine (compte admin de 2020, `cree_par_id` réellement
    `null` en base, vérifié par requête directe) affichait "Fiche créée par Test SoldeInit" (un
    compte de test créé ce jour-là PAR Delphine). Nommer explicitement la contrainte FK
    (`utilisateurs!utilisateurs_cree_par_id_fkey`) n'a pas résolu le problème (PostgREST renvoyait
    "relationship not found", `NOTIFY pgrst, 'reload schema'` sans effet non plus). **Solution
    retenue** : abandon de l'embed PostgREST pour ce cas d'auto-référence, `creeParNom` résolu par
    une requête séparée (`fetchNomUtilisateur`, `utilisateurs.repository.ts`) uniquement là où
    affiché (fiche détail) — plus robuste, vérifié correct dans les deux sens après correctif.
- **Solde initial à la création d'un salarié — report fiche de paie (21/08/2026)** — pour le
  lancement en production, les salariés déjà en poste ont un capital CP et des soldes RTT/CPA
  antérieurs à l'app (suivi papier/fiche de paie), qu'aucune donnée `demandes_conges` ne permet de
  reconstituer. Le moteur de calcul supposait jusqu'ici que l'app avait toute la donnée depuis le
  début de la période en cours — faux pour un profil fraîchement créé avec de l'ancienneté réelle.
  - **Schéma** : nouvelle table `soldes_initiaux` — **une ligne par utilisateur** (`utilisateur_id
unique`), `date_reference`, `cp`/`rtt`/`cpa` (numeric), `auteur_id`, `created_at`. RLS identique
    à `historique_utilisateur` (lecture manager/admin + soi-même, écriture admin). Saisie possible à
    la création du profil, et **corrigeable ensuite** (upsert `on conflict (utilisateur_id)`,
    décision de Vincent après la 1ère version du plan qui la voulait création-only) — pas de
    notion de date d'effet ni d'historique pour cette table : une correction écrase simplement la
    valeur précédente (pas de ligne dans "Suivi des modifications").
  - **Mécanique CP** (décidée avec Vincent après un premier essai incorrect, voir plus bas) : la
    valeur CP saisie **remplace entièrement** `capitalBase + report` (pas seulement le report) —
    le CP est un capital figé, acquis en une fois pour toute la période en cours (1er juin → 31 mai
    par ex., pas recalculé mois par mois), donc "15 jours au 01/06/26" représente le capital total
    restant pour l'année en cours jusqu'à la fin de période, pas un simple reliquat auquel il
    faudrait encore ajouter un nouveau capital calculé par l'app. Condition d'activation :
    `periodePrecedente.fin <= soldeInitial.dateReference` (la période précédente s'est terminée
    avant/à la référence → pas de donnée fiable pour un calcul automatique). Une fois cette
    condition fausse (période suivante entamée), le calcul automatique reprend seul.
  - **Mécanique RTT/CPA** : pas de notion de report (accrual mensuel pur) — quand la date de
    référence tombe dans la période en cours, le point de départ de l'accrual devient le 1er du
    mois **suivant** la référence (`premierJourMoisSuivant`, toujours le mois d'après même si la
    référence est déjà un 1er — le solde saisi est supposé inclure l'acquisition du mois en cours),
    avec le solde saisi comme base au lieu de 0.
  - **Bug découvert et corrigé en cours de route — double comptage de la consommation** : les
    requêtes de consommation (`demandes_conges` validées/en attente, `ajustements_solde`) restaient
    bornées à la période ENTIÈRE (`periodeEnCours`/`periodeRtt`), pas à la fenêtre "depuis la
    référence" — un salarié ayant déjà de la vraie consommation enregistrée dans l'app AVANT la
    date de référence (ex. Olivier Test, compte de test ancien avec historique réel) voyait cette
    consommation déduite une seconde fois (une fois implicitement via le solde déclaré, qui est
    déjà net de cette consommation ; une fois explicitement via la requête), donnant un solde
    faussement négatif (-16j observé). Corrigé en bornant la fenêtre de consommation à
    `max(periode.debut, dateReference)` quand le solde initial s'applique
    (`periodeConsommationCp`/`periodeConsommationAccrual`).
  - **UI** : section "Soldes actuels (report de la dernière fiche de paie, facultatif)" sur le
    formulaire de création (Date de référence + CP/RTT/CPA, rien créé si la date est laissée
    vide) ; sur une fiche existante, affichage lecture seule + bouton "Modifier" ouvrant une popin
    minimale (Date + CP/RTT/CPA + Valider, pas de tableau récap ni de date d'effet — juste une
    correction directe).
  - **Nettoyage** : les 3 lignes de test posées pendant la mise au point (Delphine, Olivier Test,
    Test SoldeInit) ont été supprimées (`delete from soldes_initiaux;`) une fois les deux bugs
    ci-dessus corrigés et vérifiés — base repartie propre, à retester profil par profil.
  - **Questions encore ouvertes / non tranchées formellement** :
    - La sémantique "remplace tout" n'a été validée par Vincent QUE pour le CP. Pour RTT/CPA,
      le modèle "point de départ décalé + base additive" n'a pas fait l'objet de la même
      discussion explicite (par analogie avec la décision CP, mais pas reconfirmé mot pour mot).
    - Le correctif de fenêtre de consommation (double comptage) est une déduction du principe
      "pas de double comptage" posé pour le CP, étendue par cohérence à RTT/CPA — pas non plus
      explicitement revalidé avec Vincent au moment de l'écrire.
    - **Cas Olivier Test à -16j (avant nettoyage) — expliqué, pas un bug** : Vincent lui avait saisi
      un solde initial CP volontairement bas (20j) sur un profil ayant déjà, dans l'app, un vrai
      volume de congés posés — le solde saisi (censé représenter le total restant à cette date)
      était donc inférieur à la consommation réellement enregistrée après la date de référence,
      d'où le négatif : un résultat mathématiquement cohérent, pas un défaut du correctif de
      fenêtre de consommation. Cas jugé "à la marge, assez peu réaliste" par Vincent — une vraie
      saisie de report suit en pratique un volume de conso réel après la référence, pas l'inverse.
      Pas d'action de code prévue pour ce cas ; à garder en tête si un admin saisit un solde
      initial visiblement trop bas par rapport à la conso déjà connue de l'app.
    - Pas de reflet du solde initial (création ou correction) dans un quelconque flux d'audit
      global — seul `auteur_id` sur la ligne elle-même trace qui a écrit la dernière valeur, sans
      historique des valeurs précédentes.
    - Self-service salarié : la policy élargie (`or utilisateur_id = my_utilisateur_id()`) n'a été
      revérifiée en conditions réelles (connexion effective en tant que salarié) que sur
      `historique_utilisateur`/`ajustements_solde` via le compte "Salarie Test" — pas
      spécifiquement re-testée pour `soldes_initiaux` après le nettoyage des données de test.

**Refonte Paramétrer > Calendrier (`/parametrer/calendrier2`, 22/08/2026)** — répond à l'item
Backlog "Refonte du système de définition des CPI/DJI/Fériés côté admin" (18/08/2026, voir
Backlog.md) : les trois anciennes modales référentielles (`ModalCongesImposes`/`ModalDjImposees`/
`ModalJoursFeries`, `CalendrierPage.tsx`) et leurs points d'entrée sur les cartes légende sont
**retirés** (code mort supprimé, pas juste débranché) ; les cartes légende CPI/DJI/Fériés gardent
leur pastille de volume mais ne sont plus elles-mêmes un bouton :

- **Chaque carte légende porte deux zones cliquables indépendantes** (`stopPropagation`, plus de
  clic "carte entière") :
  - La **pill** (nombre de jours/demi-journées) ouvre un **tiroir** calé sous la carte (même
    gabarit que celui décrit ci-dessous pour "Conflit d'agenda") : liste des entrées via
    `ProchainsJoursOffCard` (déjà existant, Accueil), avec un nouveau prop **`toutAfficher`**
    (retire le filtre "à venir"/`fin >= aujourd'hui` et le masquage année-non-publiée — pertinent
    ici puisque Delphine doit voir TOUT ce qu'elle a paramétré, passé ou futur, publié ou non) et
    un nouveau prop **`donneesInjectees`** (bypass complet des deux `useCalendrier` internes
    `calActuel`/`calSuivant` par les données/callbacks déjà chargés par l'appelant) — **corrige un
    bug réel** : `ProchainsJoursOffCard` et `VueCalendrierGrille` tenaient chacun leur propre
    instance `useCalendrier`, non synchronisées ; supprimer un CPI/DJI depuis le tiroir laissait la
    grille et les pastilles de légende périmées jusqu'au rechargement. Le tiroir Fériés n'a pas de
    suppression (fériés légaux non supprimables) mais gagne en intro le **toggle Lundi de
    Pentecôte** (repris de l'ancienne `ModalJoursFeries`, même logique "travaillée = pas de ligne
    en base").
  - Le **"+"** (DJI/CPI uniquement, retiré de la carte Fériés) ouvre `ModalPoserJourImpose`
    (nouveau composant, `components/parametrer/ModalPoserJourImpose.tsx`) — popin unifiée reprenant
    le gabarit de `PoserDemandeModal.tsx` (verrouillage du sélecteur de demi-journée sur une DJI
    déjà posée, `DatePicker` bloqué sur jours non ouvrés/fériés, lien "voir" + aperçu
    `DetailPeriodeConges`) plutôt que les deux anciennes modales divergentes. Un clic sur un jour
    vide du calendrier ouvre la même popin (mode DJI par défaut — un clic sur un seul jour est
    statistiquement plus souvent une demi-journée qu'une période). Simplifiée ensuite en mode
    DJI : Date + créneau (défaut Après-midi, verrouillé si l'autre créneau est déjà pris) + "Soit
    N jours" + bouton Ajouter, sans bloc "Objectif annuel" (retiré des deux modes CPI/DJI) ni
    "voir"/aperçu détaillé (retiré du mode DJI seulement, gardé en CPI).
  - Suppression d'un jour depuis un tiroir : **toast de confirmation** (`components/ui/Toast.tsx`
    gagne une prop `tone` "success"/"error", inchangée par défaut pour les appelants existants)
    avec bouton **"Annuler"** (undo — recrée l'entrée via `ajouterConge`/`ajouterDj`, nouvel id,
    pas une vraie restauration mais fonctionnellement équivalent).
- **"Conflit d'agenda"** (nouveau, remplace l'ancienne notion "Scan de chevauchement CPI/DJI" du
  Backlog) — implémente la règle actée le 18/08/2026 : transparence plutôt que blocage. Calcule
  (`useDemandesEquipe()`, toute l'entreprise) les CPI/DJI paramétrés qui recouvrent une demande
  personnelle active (validée/en attente, tous collaborateurs) d'au moins une demi-journée — une
  ligne par couple (entrée CPI/DJI, demande), dédupliquée par id (une demande qui chevauche
  plusieurs jours d'un même CPI ne compte qu'une fois pour ce CPI). Affiché en texte stabiloté
  orange (`text-[11px] font-semibold text-status-warning-fg`, fond `bg-status-warning-bg`) entre
  les cartes légende et le message Publié/Brouillon ; ouvre un tiroir (même gabarit que les
  tiroirs légende, pas de popup centrée) listant pour chaque conflit : `CODE - date` (discret) +
  **nom du collaborateur** (mis en avant, `text-xs font-semibold text-ink-900`) + la demande
  personnelle elle-même en pièce jointe, dans son gabarit habituel
  (`TypeBadge`/`PeriodeAvecPastilles`/`Badge`, comme `ActiviteRecenteCard`/`SuiviDemandeRow`) —
  purement informatif, aucune action de résolution (arbitrage manuel par Delphine). Piège
  rencontré : la clé de ligne doit inclure l'id réel de l'entrée CPI/DJI (`c.id`/`dj.id`), pas
  seulement `debut`/`fin` — deux DJI du même jour (matin ET après-midi) partagent la même date et
  produisaient une clé React dupliquée.
- **Message "Publié"** : l'année en cours (`estAnneeLive`, jamais de bouton Publier/Dépublier) et
  l'année à venir une fois publiée affichent désormais le même message —
  `<span className="bg-status-success-bg text-status-success-fg px-1">Publié</span> ce calendrier
est visible par les collaborateurs` — au lieu de l'ancien texte `Publié le JJ/MM/AAAA` réservé à
  l'année à venir (la date de publication n'est plus affichée).
- **`/parametrer/calendrier3` abandonné (22/08/2026)** : prototype créé le 21/08/2026 pour
  scénariser la refonte ci-dessus sans toucher à `calendrier2` — décision tranchée le jour même une
  fois `calendrier2` refondu en pratique : route (`app/(app)/parametrer/calendrier3/`),
  `Calendrier3Page.tsx` et le lien nav temporaire "Calendrier (v2)" (`components/layout/tabs.ts`)
  supprimés. `/parametrer/calendrier2` reste le seul écran Calendrier.

**Encart "Demandes à étudier" (Accueil, 22/08/2026)** — à destination du profil manager, signale
les demandes de congés de l'équipe en attente de décision :

- **`DemandesAEtudierCard`** (nouveau, `components/dashboard/DemandesAEtudierCard.tsx`) — fond
  `bg-status-warning-bg`, gros chiffre à gauche (même taille que la valeur d'une `SoldeCard`,
  `text-[1.725rem] font-bold`) + libellé "Demande(s) à étudier" sur deux lignes (`text-xs
font-bold`, taille alignée sur le sous-texte "à poser avant" de `SoldeCard`) + `ChevronRight` à
  droite. Largeur `md:max-w-[160px]` (proche d'une `SoldeCard`, après plusieurs itérations à
  600px/450px/200px/180px). Hover `hover:scale-[1.02] hover:shadow` avec `origin-left` — ancrer le
  point de transformation à gauche (au lieu du centre par défaut) empêche la carte de déborder à
  gauche de l'écran au survol, l'ancien `hover:scale-105` faisait déborder visiblement. Compte les
  demandes `en attente` via `useDemandesEquipe()` (toute l'entreprise, pas `useDemandes()` qui ne
  donne que les demandes du profil connecté) ; masqué si 0. Rendu conditionnel dans
  `Dashboard2Page.tsx` (`utilisateur.role === "manager"`).
- **Lien vers `/suivre/demandes`** avec `?statut=en_attente&periode=toutes_dates` — même
  principe que `?statut=`/`?demande=` déjà utilisé par `HistoriquePage` (`FILTRE_PAR_PARAM_STATUT`,
  lu via `useSearchParams` dans un `useState` initializer). **Piège rencontré** : `useSearchParams`
  exige un `<Suspense>` autour de la page en prod (`next build` échouait avec "should be wrapped in
  a suspense boundary") — `app/(app)/suivre/demandes/page.tsx` ne l'avait pas (contrairement à
  `app/(app)/historique/page.tsx`, qui l'a déjà pour son propre usage de `useSearchParams`).
- **`SuivreDemandesPage`** gagne une option de filtre Période **"Toutes les dates"**
  (`toutes_dates`, `debut`/`fin` vides = pas de restriction) — le tri par défaut restait par date de
  congé (`debut`) ; reste inchangé ici (pas de demande de le changer), seul le tri de la colonne
  "Posé le" (voir plus bas) trie explicitement par date de dépôt.
- **`HistoriqueTable`** (partagé avec `/historique`) : l'en-tête de la colonne **"Posé le" devient
  cliquable** — bascule plus récent → moins récent → (retour à l'ordre transmis par l'appelant),
  icône `ArrowUpDown`/`ArrowUp`/`ArrowDown` selon l'état. Tri interne au composant
  (`trierParPoseLe`, générique sur `T extends Demande`), n'affecte pas l'ordre par défaut tant que
  l'utilisateur n'a pas cliqué.

**Refacto tableaux — Suivre les demandes (24/08/2026)** : premier écran du chantier "refacto
tableaux", `SuivreDemandesPage`/`DetailCongePanel`/`HistoriqueTable`/`DetailPeriodeConges` :

- **Largeur du tableau verrouillée** (`SuivreDemandesPage.tsx`) : la ligne tableau + panneau de
  détail passe de `flex` (`xl:flex-row`, largeur du tableau conditionnelle à la présence du
  panneau) à **CSS Grid** (`grid-cols-1` en dessous de `xl:`, `xl:grid-cols-[minmax(0,900px)_16rem]`
  au-delà) — la colonne du panneau (16rem, largeur fixe de `DetailCongePanel`) est réservée dans le
  gabarit **qu'elle soit occupée ou non**, contrairement à `flex-1`/`shrink` qui recalcule selon la
  présence réelle du panneau. Le tableau ne bouge donc plus quand on ouvre/ferme le détail d'une
  demande. Trois tentatives intermédiaires en largeur fixe px (`xl:w-[900px]`, puis `780px`, puis
  `858px` pour caler une gouttière à 20px pile à 1280px) ont toutes échoué d'une manière ou d'une
  autre (débordement horizontal à l'ouverture du panneau, ou fragile à toute largeur de fenêtre
  différente de celle testée) avant ce passage à Grid — **leçon retenue : verrouiller une largeur
  de ligne responsive nécessite de réserver l'espace dans le gabarit, pas de calculer une valeur en
  pixels pour un viewport précis**. Vérifié sans débordement à 1024/1280/1920px. Écart entre les
  deux colonnes : `gap-5` (20px) par défaut (row-gap en pile mobile), réduit à `xl:gap-x-2.5`
  (10px) pour le column-gap desktop.
- **États hover généralisés au composant `Button`** (`components/ui/Button.tsx`) — aucune variante
  (primary/secondary/ghost) n'avait d'état `:hover`, nulle part dans l'app (pas propre à un bouton
  en particulier). Ajout `enabled:hover:bg-mint-hover`/`enabled:hover:bg-surface-app`/
  `enabled:hover:opacity-70` + `transition-colors duration-150` dans `BASE_STYLES` — token
  `--color-mint-hover` déjà défini dans `app/globals.css` mais jamais branché jusqu'ici. Bouton
  Refuser (`DetailCongePanel.tsx`) : fond passé de `bg-white/50` à `bg-white` opaque, et hover
  propre en `enabled:hover:bg-status-danger-bg!` (modificateur `!important` Tailwind v4) — la
  variante `secondary` du Button écrase sinon ce hover local, la règle `enabled:hover:bg-surface-app`
  du variant arrivant après dans la feuille de style compilée peu importe l'ordre des classes dans
  le JSX (confirmé en inspectant le CSS Tailwind compilé, `document.styleSheets` s'étant révélé peu
  fiable dans cet environnement — préférer un `curl` sur le chunk `.css` compilé + `grep` du
  sélecteur attendu).
- **Solde avant/après dans "Informations complémentaires"** (`DetailCongePanel.tsx`) — pour une
  demande "en attente" de type CP/RTT/CPA (les 3 seuls types suivis par `useSoldes`), affiche le
  solde actuel (`soldes.<type>.valeur`) et le solde après décision (`soldes.<type>.valeurApresAttente`,
  déjà calculé par `fetchSoldes` mais jamais affiché jusqu'ici) sous forme de deux pills `TypeBadge
variant="pill"` reliées par une flèche, centrées, libellées "Actuel"/"Après" — même brique que la
  colonne CP/RTT/CPA du tableau "Suivre les soldes" (`SuivreSoldesPage`/`LigneSolde`), placé juste
  au-dessus du mini-calendrier de la période. `valeurApresAttente` tient compte de TOUTES les
  demandes en attente de ce type pour ce salarié, pas uniquement celle affichée — approximation
  acceptée (cohérente avec son seul autre usage, `Dashboard2Page`).
- **Semaine de contexte avant/après dans le mini-calendrier de période** (`DetailPeriodeConges.tsx`,
  composant partagé avec le lien "Voir" de `PoserDemandeModal`) — la grille n'affichait que les
  semaines couvertes par `[debut, fin]` ; elle inclut désormais systématiquement une semaine
  complète avant et après (`lundiDeLaSemaine`/`vendrediDeLaSemaine`, nouveaux helpers locaux), pour
  voir d'un coup d'œil ce qui entoure la demande (fériés, autres demandes déjà posées...). Les
  jours de contexte restent non colorés par le type demandé (`demiCouvertePeriode` renvoie déjà
  `false` hors période), seul un éventuel occupant s'affiche dessus.
- **États hover/actif des lignes de `HistoriqueTable`** — remplace le `hover:bg-surface-app`
  générique initial (jugé quasi invisible, `--color-surface-app` étant à `#fafbfc`, presque blanc)
  par une teinte de la couleur du **type de la ligne**, même mécanique que le pill Dates
  (`classeFondTypeBadge`) : deux nouveaux exports dans `TypeBadge.tsx`,
  `classeFondSurvolTypeBadge` (`hover:bg-<type>/15`, passager) et `classeFondActifTypeBadge`
  (`bg-<type>/30`, permanent). La ligne dont le détail est ouvert (`demande.id === selectedId`,
  déjà utilisé pour l'état du pill Dates) reçoit la variante "actif" (30%, plus marquée) ; les
  autres lignes gardent le survol passager (15%). Classes Tailwind écrites en toutes lettres dans
  des `Record<TypeBadgeCode, string>` (même contrainte que `classeFondAttenueTypeBadge` — une
  classe construite par concaténation à l'exécution n'est jamais scannée par le compilateur).

**Refacto tableaux — Suivre les soldes (24/08/2026)** : même chantier, deuxième écran
(`SuivreSoldesPage.tsx`) :

- **Largeur du tableau verrouillée**, même solution CSS Grid que "Suivre les demandes" —
  `xl:grid-cols-[minmax(0,900px)_24rem]` (24rem = largeur fixe de `SoldeDetailPanel`, `xl:w-96`)
  remplace `flex` + largeur conditionnelle (`xl:flex-1` si un solde est ouvert). Vérifié sans
  débordement à 1024/1280px, largeur du tableau identique avant/après ouverture du panneau
  (mesuré 688px à 1280px dans les deux cas).
- **Chargement des soldes remonté au parent** (rupture avec le commentaire d'origine du fichier,
  qui assumait explicitement "chaque ligne fait son propre appel") — nécessaire pour trier par
  CP/RTT/CPA : l'ordre d'affichage doit connaître les 3 valeurs de **toutes** les lignes à la
  fois, ce qu'un `useSoldes` local à chaque `LigneSolde` ne permet pas. `SuivreSoldesPage` fait
  désormais un seul `Promise.all` sur `fetchSoldes(id)` (repository, pas le hook) pour tous les
  collaborateurs actifs filtrés, stocké dans `soldesParId: Record<string, Soldes>`, transmis en
  prop à `LigneSolde`.
- **En-têtes Collaborateur/CP/RTT/CPA cliquables** — même cycle desc → asc → aucun tri que "Posé
  le" dans `HistoriqueTable` (`ArrowUpDown`/`ArrowDown`/`ArrowUp`), un seul `ColonneTri` actif à la
  fois. Tri Collaborateur = alphabétique sur `prénom nom` ; tri CP/RTT/CPA = numérique sur
  `soldes.<type>.valeur`, valeur manquante traitée comme `0` (collaborateur dont le fetch n'est
  pas encore résolu).
- **Colonnes CP/RTT/CPA centrées** (`text-center` sur les `<th>`/`<td>`, `mx-auto` sur le bouton
  d'en-tête pour centrer le texte + l'icône de tri ensemble) — la colonne Collaborateur reste
  alignée à gauche (avatar + nom).
- **Export CSV** (bouton "Exporter (CSV)", coin supérieur droit du filtre, même gabarit que
  `CongesPaiePage` — `Blob` + lien de téléchargement côté client, BOM UTF-8, séparateur `;`) :
  exporte les lignes **actuellement affichées**, dans l'ordre affiché (filtre collaborateur + tri
  actif compris), pas un export brut de toute la base.
- **Popin de détail démarre sur "Théorique"** (`modeParDefaut="theorique"` passé à
  `SoldeDetailPanel`) — remplace l'ancien défaut "Réel" documenté comme décision explicite le
  20/08/2026 ; l'écran collaborateur (Accueil, "mon solde") restait déjà sur "Théorique".
- **Pill "on" (`variant="outline"` de `TypeBadge`) passe de fond transparent à fond blanc** — les
  lignes du tableau ayant désormais une teinte permanente à l'ouverture du panneau
  (`classeFondActifTypeBadge`, même mécanique que `HistoriqueTable` ci-dessus, mais ici calée sur
  le type effectivement consulté puisqu'une ligne "Suivre les soldes" porte 3 pills CP/RTT/CPA et
  non un type unique), la pill outline (contour coloré, fond transparent) perdait tout contraste
  sur ce fond teinté. Fond blanc appliqué globalement dans `TypeBadge.tsx` (seul autre usage :
  `/design-system`, sur fond blanc — aucun changement visuel là-bas).

**`DemandesAEtudierCard` — état "0" affiché plutôt que masqué (24/08/2026)** : l'encart Accueil
manager ne disparaît plus quand aucune demande n'est en attente (comportement d'origine du
22/08/2026) — reste visible avec les teintes `status-success` (vert, `bg-status-success-bg`/
`text-status-success-fg`) au lieu de `status-warning` (orange), pour signaler explicitement un
état "à jour" plutôt que de laisser un vide dans la grille Accueil.

**Calendrier admin — `/suivre/calendrier` (24/08/2026)** : nouvel écran manager/admin, permet de
consulter le calendrier d'un collaborateur. Chantier mené en plusieurs passes le même jour, toutes
détaillées ci-dessous.

- **Route + sélection du collaborateur** : `app/(app)/suivre/calendrier/page.tsx` →
  `SuivreCalendrierPage.tsx` (nouveau, `components/suivre/`) — un `SelectFiltrePill` (même
  convention que `SuivreDemandesPage`/`SuivreSoldesPage`, liste dérivée des utilisateurs actifs
  chargés via `useUtilisateursAdmin`, triée alphabétiquement), aucune présélection par défaut (état
  vide explicite tant qu'aucun collaborateur n'est choisi — contrairement à Suivre les
  demandes/soldes qui affichent d'emblée toute l'équipe, un calendrier individuel n'a pas de choix
  "évident"). Protégée comme le reste de `/suivre/*` par le préfixe déjà géré dans `proxy.ts`, rien
  à ajouter côté middleware. Onglet "Calendrier" ajouté dans `components/layout/tabs.ts`
  (`SUIVRE_TABS`, entre "Suivre les soldes" et "Export paie").
- **Mauvais gabarit repris puis corrigé en cours de route** : la première version réutilisait
  `MonCalendrierPage.tsx` (l'écran `/mon-calendrier` existant — onglets `bg-brand`, colonne légende
  CPI/DJI/Fériés cliquable). Vincent a explicitement écarté ce choix : c'est le calendrier "nouvelle
  version" d'Accueil (`Dashboard2Page`, section "Mon Calendrier" — onglets `bg-mint/90`, colonne
  "Prochains jours off", grille `MiniCalendrier` 3 mois/ligne) qui devait servir de gabarit. Les
  props ajoutées à `MonCalendrierPage.tsx` pour la première tentative ont été intégralement
  annulées (`git checkout`) plutôt que laissées en code mort.
- **`CalendrierCollaborateur.tsx`** (nouveau, `components/suivre/`) — réplique le bloc "Mon
  Calendrier" de `Dashboard2Page` (onglets Année en cours/Période de référence CP/Année suivante,
  colonne "Prochains jours off" + grille `MiniCalendrier`), adapté : pas de bouton "+"/clic sur jour
  vide pour poser un congé (un manager ne pose pas à la place d'un collaborateur depuis cet écran,
  hors scope), pas de cartes Soldes/FAQ/activité récente — uniquement le bloc calendrier, piloté par
  un `utilisateurId` obligatoire. Duplication de code assumée avec `Dashboard2Page` (mêmes
  `isoDate`/`moisEntre`/`tipoDuJour`/etc. qu'à l'accoutumée dans ce projet entre les variantes de
  calendrier — voir le hook partagé encore non fait, `hooks/usePeriodesCalendrier.ts`, noté dans le
  plan de refonte Calendrier gardé de côté) plutôt qu'une abstraction prématurée pour un 3ᵉ écran.
- **`useDemandes`/`fetchDemandes` gagnent un `utilisateurId` optionnel** (même principe que
  `useSoldes`) — sans argument, l'utilisateur connecté ; avec, les demandes d'un autre collaborateur.
  **Piège évité** : le mécanisme "vu"/journal de `useDemandes` (clés `sessionStorage`/`localStorage`
  globales au navigateur, pas scopées par utilisateur consulté) est **désactivé** dès qu'un
  `utilisateurId` est passé — sinon la simple consultation du calendrier d'un collaborateur par le
  manager aurait marqué les demandes de CE collaborateur comme "vues" en se basant sur l'état de
  session du manager, corrompant son propre journal. Vérifié : aucun appel RPC
  `marquer_demande_vue` déclenché en consultant le calendrier d'un collaborateur.
- **`ProchainsJoursOffCard` gagne le même `utilisateurId` optionnel** — passé à son propre
  `useDemandes` interne ; masque aussi le lien "Gérer mes demandes" (mène à `/historique`, propre à
  l'utilisateur connecté, non pertinent en consultant quelqu'un d'autre) indépendamment de
  `masquerDemandesPerso` (qui masque les demandes elles-mêmes, usage différent côté paramétrage
  Calendrier).
- **Overlay "typologie de congé" unifié au clic sur un jour** (`SnippetJourCalendrier.tsx`, nouveau,
  `components/demandes/`) — remplace le `SnippetDemande` dupliqué dans `Dashboard2Page`/
  `CalendrierCollaborateur` (qui ne réagissait qu'aux demandes personnelles). Un seul composant,
  réutilisé par les deux écrans, gère 4 cas (`JourCalendrierClique`, union discriminée) :
  - `demande` : badge coloré par type + période + "X jour(s)" + `StatusBadge` (seul cas avec un
    statut de décision à afficher).
  - `cpi` : badge CPI + période + durée (`dureeCongeImpose`, jours ouvrés moins fériés).
  - `dji` : badge + date + "Matin"/"Après-midi" — **badge affiché "CI" (pas "DJI"), couleur CPI**
    (24/08/2026, demande explicite) : même fusion visuelle CPI/DJI sous "Congés imposés" que
    `ProchainsJoursOffCard`/le compteur par typologie (voir plus bas), pour ne pas afficher "DJI"
    isolément dans cet overlay alors que le reste de l'écran parle de "CI". Nécessite que la
    variante `circle` (par défaut) de `TypeBadge` respecte enfin la prop `label` — jusque-là
    seules les variantes `outline`/`pill` le faisaient, `circle` ignorait silencieusement tout
    `label` passé et retombait toujours sur `LABEL_COURT[code]` ; corrigé dans `TypeBadge.tsx`,
    sans impact sur les appelants existants (aucun ne passait `label` avec la variante par défaut).
  - `ferie` (24/08/2026, ajouté après coup — absent de la version initiale de l'overlay) : badge FE
    - date + **nom du jour férié** (`JourFerie.libelle`, ex. "Armistice").
  - Priorité au clic = même ordre que la couleur des pastilles (`tipoDuJour`/`communDuJour`) :
    demande perso > férié > CPI > DJI. Un jour sans occupant ne déclenche rien (comportement
    d'origine, inchangé).
- **Interaction retirée : clic sur le calendrier → surlignage/scroll de "Prochains jours off"**
  (`jourSurligne`, initialement introduit le 20/08/2026) — décision explicite de la supprimer
  maintenant que l'overlay ci-dessus est le seul mécanisme de rappel au clic. Code entièrement
  retiré de `Dashboard2Page`/`CalendrierCollaborateur` (état, prop) et de `ProchainsJoursOffCard`
  lui-même (prop, `useRef`/`useEffect` de scroll, classe `ring-2` + variable CSS `--tw-ring-color`
  associée) plutôt que laissé en dead code — plus aucun appelant ne le consommait.
- **Compteur par typologie** (`compterTypologies.ts` + `CompteurTypologies.tsx`, nouveaux,
  `components/demandes/`) — sur la même ligne que les onglets de période, poussé à droite
  (`justify-between`), aligné sur le bas des onglets (`items-end`, pas `items-center` — demande
  explicite, les pilules d'onglet étant plus hautes que le texte du compteur). Une puce de couleur
  - libellé + total entre parenthèses par typologie réellement présente sur la période active
    (`text-[11px] font-semibold text-ink-500`) : Congés payés, RTT, Congés en acquisition, Congés
    imposés (CPI+DJI fusionnés sous le code "CPI", même convention que l'overlay et
    `ProchainsJoursOffCard"), Jours fériés, puis CSS/CE/Récupération/Événement familial si présents.
    **Libellés abrégés** (24/08/2026, demande explicite) : "Congé(s)" → "C.", "Jours" → "J." — "C.
    payés", "C. en acquisition", "C. sans solde", "C. exceptionnel", "C. imposés", "J. fériés" (RTT/
    Récupération/Événement familial inchangés, aucun des deux mots à abréger). Rien affiché si aucune
    typologie sur la période (pas de rangée vide).
  * Fichier nommé `compterTypologies.ts` (verbe, minuscule) et non `compteurTypologies.ts` —
    **piège de casse rencontré** : ce nom entrait en collision avec `CompteurTypologies.tsx` (le
    composant) sur un système de fichiers insensible à la casse, cassant la résolution de module
    TypeScript ("File name differs... only in casing"). Renommé côté logique de calcul, le
    composant garde son nom PascalCase standard.
- **États hover sur les 3 onglets de période** (24/08/2026, demande explicite) — absents jusque-là
  sur `Dashboard2Page`/`CalendrierCollaborateur` (contrairement au reste de l'app, cf. la
  généralisation des hover de `Button.tsx` le même jour sur un autre écran). Onglet actif
  (`bg-mint/90`) : `hover:bg-mint-hover` (token déjà existant, réutilisé). Onglet inactif
  (`border-mint text-mint bg-transparent`) : `hover:bg-mint-tint` (token déjà existant, utilisé
  jusque-là pour le fond du bloc "Soldes"). `transition-colors duration-150` ajouté aux deux.

**"Mon calendrier" supprimé (24/08/2026)** : retiré de la sous-navigation "Poser"
(`components/layout/tabs.ts`, `POSER_TABS`), puis la route et la page elle-même supprimées une fois
confirmé qu'elle n'était plus reliée à rien — `app/(app)/mon-calendrier/page.tsx` et
`components/dashboard/MonCalendrierPage.tsx` (gabarit onglets + colonne légende CPI/DJI/Fériés,
distinct du calendrier "nouvelle version" d'Accueil/`Suivre > Calendrier`, voir ci-dessus).
Vérifié avant suppression : composant self-contained (aucun helper extrait dans un fichier à part),
tous ses imports (`useCalendrier`/`useDemandes`/`useReglesConges`/`MiniCalendrier`/`TypeBadge`/...)
restent utilisés ailleurs — rien d'autre à nettoyer. `/mon-calendrier` renvoie désormais un 404
(vérifié). Les mentions de `MonCalendrierPage`/`/mon-calendrier` restant en commentaire dans
`CalendrierCollaborateur.tsx`/`SuivreCalendrierPage.tsx` (comme précédent de gabarit écarté) et dans
ce fichier sont volontairement conservées, à titre de contexte historique — même convention que les
écrans Calendrier/`calendrier3` déjà retirés plus haut.

**Transmissions paie — construction de l'écran (24/08/2026)** : nouvel item de nav séparé sous Suivre
(`components/layout/tabs.ts`, `SUIVRE_TABS`, icône `ClipboardCheck`, après "Export paie" — coexiste
avec `/suivre/paie`, qui n'est pas retiré). Chantier mené en plusieurs passes le même jour :

- **Page liste `/suivre/transmissions-paie`** (`ListeTransmissionsPaiePage.tsx`, nouveau,
  `components/suivre/`) : une carte "Mois en cours" (`periodePaieParDefaut()`) + une section
  Archives listant les 12 périodes précédentes (`periodesPrecedentes`, nouvelle fonction dans
  `lib/periodePaie.ts`, avec `finDePeriode`/`libellePeriode`), chaque carte menant à
  `/suivre/transmissions-paie/[debut]` (`debut` = 25 du mois, clé de période dans l'URL).
- **Page par période `/suivre/transmissions-paie/[debut]`** (`app/(app)/suivre/transmissions-paie/[debut]/page.tsx`,
  `params: Promise<{ debut: string }>` — convention Next.js 16 déjà en place ailleurs, ex.
  `/parametrer/utilisateurs/[id]`) → `TransmissionsPaiePage.tsx`, 3 onglets :
  - **"Quels congés transmettre"** — branché sur `fetchCongesATransmettre` (nouveau repository
    `lib/data/exportsPaie.repository.ts`, hook `hooks/useCongesATransmettre.ts`), tableau
    `HistoriqueTable` (largeur verrouillée via CSS Grid, même pattern que "Suivre les demandes"),
    colonne Durée personnalisée via la nouvelle prop `renderDuree` de `HistoriqueTable` (affiche
    "X/Y j" sur un congé partiellement transmis). Les lignes ouvrent le `DetailCongePanel` complet
    (actions Valider/Refuser/Régulariser), même composant que "Suivre les demandes"/l'ancien "Export
    paie". Bouton "Poser pour un collaborateur" en tête de tableau.
  - **"Générer l'export"** — reprend `CongesPaiePage` telle quelle (`masquerTitre`,
    `periodeInitiale`, props ajoutées à ce composant existant) pour l'export CSV, complété d'un
    bandeau avec le bouton "Transmettre" (`genererExportPaie`) au-dessus — affiche "Période transmise
    le …" et désactive le bouton une fois l'export généré (`fetchExportPaie`, contrainte unique SQL
    `exports_paie_periode_unique` en filet de sécurité côté base).
  - **"Vérifier les fiches de paie"** — nouveau composant `VerifierFichesPaiePage.tsx`
    (`components/suivre/`), alimenté par `fetchCheckFichesPaie(exportId)` : une carte par
    collaborateur (total de jours transmis + action "Ça matche" en bloc), dépliable vers le détail
    par congé (action "OK"/"Écart" par ligne, `validerCheckPaie`/`signalerEcart`). Désactivé
    (message "Aucun export généré...") tant qu'aucun export n'existe pour la période.
- **`PoserCongePourCollaborateurModal.tsx`** (nouveau, `components/suivre/`) — dérivé de
  `PoserDemandeModal.tsx` (mêmes mécaniques `DatePicker`/demi-journées/DJI), avec un sélecteur de
  collaborateur en tête (`SelectFiltrePill`, même liste que `SuivreCalendrierPage`) ; `useDemandes`/
  `useSoldes` pointés sur ce collaborateur plutôt que l'utilisateur connecté ; pas de projection
  "solde à la date de la demande" (RTT/CPA anticipé, simplifié en Actuel/Après) ; appelle
  `poserCongePourCollaborateur` (statut `validee` direct) plutôt que `useDemandes().ajouterDemande`.
- **`DetailCongePanel.tsx` — feed étendu** : nouvelle prop optionnelle `lignesTransmission`, ajoute
  une entrée "Transmis le … : X j" par ligne `export_paie_lignes` de la demande (copie du pattern
  dot+connecteur existant du feed "Posé le"/"Validé le", pas de refactor en boucle générique — le
  fichier n'utilise pas ce pattern ailleurs), puis "En paye le …"/"Écart signalé le … " + motif selon
  le statut de chaque ligne.
- **"Suivre les demandes" — colonne "Paie"** (`HistoriqueTable.tsx`, nouvelle prop
  `lignesTransmissionParDemande`) : badge Transmis/En paye/Écart (agrégé — un écart sur une seule
  tranche prime sur les autres, tout en_paye seulement si TOUTES les tranches le sont) ou "—" si
  jamais transmis. `fetchLignesTransmissionParDemande(demandeIds)` (nouveau, fetch groupé en un
  aller-retour) alimente à la fois cette colonne et `DetailCongePanel.lignesTransmission` du panneau
  ouvert.
- **Schéma** : enum `statut_transmission` (`transmis`/`en_paye`/`ecart`), tables `exports_paie`
  (`genere_par`, unique sur `periode_debut`/`periode_fin`) et `export_paie_lignes` (`jours_inclus`
  signé, `statut`, `motif_ecart`, `verifie_le`/`verifie_par`) — RLS manager+admin lecture/écriture,
  admin `for all`, même pattern que `demandes_conges`. Détail complet et rationale dans
  [BASE-DE-DONNEES.md](BASE-DE-DONNEES.md#points-de-modélisation-notables).

**Transmissions paie — règles métier de la transmission (24/08/2026)** : refonte du parcours "export
paie" en un vrai suivi de transmission, nouvel écran `/suivre/transmissions-paie` (coexiste avec
l'ancien `/suivre/paie`, qui n'est pas retiré). Détail technique (schéma, calcul, code) dans
[BASE-DE-DONNEES.md](BASE-DE-DONNEES.md#points-de-modélisation-notables) — ici, les règles métier
actées avec Vincent qui ont guidé cette conception :

- **Le statut "transmis" est distinct du statut "validé"**. Un congé validé n'est plus un état
  terminal côté paie : il traverse ensuite Transmis → En paye (ou Écart). Décidé après plusieurs
  itérations sur le bug "congés de période précédente non pris en compte"/"congés à cheval sur deux
  mois" — la vraie cause n'était pas un problème de bornes de dates, mais l'absence de ce statut.
- **"Quels congés transmettre" n'est jamais borné par une date de début de période** — seule règle :
  le congé est validé (ou annulé-après-transmission) et pas encore intégralement transmis, et sa
  date de début n'est pas dans le futur par rapport à la fin de la période. Ainsi un congé posé et
  validé en juin mais jamais transmis remonte automatiquement en août sans action manuelle — c'est
  le mécanisme de rattrapage voulu, plutôt qu'un filtre de date que Delphine devrait penser à
  élargir elle-même chaque mois.
- **Un congé à cheval sur deux périodes de paie se transmet en plusieurs fois** (notation actée avec
  Vincent : "2/6" = 2 jours transmis sur ce mois, 4 restent pour le suivant). Génération d'un
  export : le reliquat d'un congé qui se termine avant ou pendant la période part intégralement
  (rattrapage complet, pas de fragmentation inutile) ; un congé qui déborde sur le mois suivant ne
  transmet que sa portion jusqu'à la fin de la période en cours.
- **Une correction après transmission ne réécrit jamais l'historique** — choisi explicitement face à
  l'alternative "modifier la ligne déjà transmise" : régulariser un congé déjà transmis crée une
  **ligne de correction négative** au prochain export généré, jamais une modification des lignes
  d'origine. Un export généré reste la trace exacte, immuable, de ce qui a réellement été envoyé au
  comptable à l'époque.
- **La transmission n'a aucun effet sur le solde CP/RTT/CPA du salarié** — le solde est décompté dès
  la validation de la demande (comme avant cette refonte), pas à sa transmission. "Transmis"/"En
  paye"/"Écart" documentent uniquement le dialogue avec le comptable, ce n'est pas un second
  décompte.
- **Vérification des fiches de paie en mode détail** : décidé après discussion ("il faut passer en
  mode détail") — un résumé par collaborateur (solde + total transmis, ce qui est littéralement
  imprimé sur la fiche de paie) avec un drill-down par congé individuel pour isoler un écart précis,
  plutôt qu'une validation en bloc sans détail.
- **"Poser pour un collaborateur"** couvre l'oubli de saisie du salarié et la correction ponctuelle
  repérée par Delphine — **la maladie est explicitement hors scope** pour l'instant (confirmé par
  Vincent). Le congé ajouté doit être visible dans l'historique du salarié concerné (transparence
  totale actée — pas de ligne cachée, même si c'est Delphine qui l'a créée à sa place).
- **Période de transmission passée en mois calendaire (01→dernier jour), 25/08/2026** — remplace le
  cycle 25→24 initial (Delphine transmettait vers le 20, la comptable émettait les fiches jusqu'au
  24). Décidé après un aller-retour : un premier essai a gardé le cycle 25→24 en arrière-plan tout
  en changeant seulement l'affichage des filtres Du/Au sur le mois calendaire (moins perturbant pour
  Delphine) — mais Vincent a demandé un alignement complet plutôt que deux notions de "période"
  différentes coexistant silencieusement. `periodePaieParDefaut`/`finDePeriode`/`periodesPrecedentes`
  (`lib/periodePaie.ts`) calculent désormais directement le mois calendaire ; `libellePeriode` était
  déjà indifférent au changement (nommée d'après le mois de `fin`, qui tombe dans le même mois
  calendaire que `debut` de toute façon). Pas de migration de schéma nécessaire : `exports_paie`
  stocke des dates arbitraires, seule la logique applicative qui les calcule a changé.

**Transmissions paie — refactos post-construction (25/08/2026)** : plusieurs ajustements
demandés une fois l'écran en main, avant de reprendre la partie "Vérifier les fiches de paie".

- **Onglet "Quels congés transmettre" éclaté en 3 tableaux distincts** (`TransmissionsPaiePage.tsx`,
  `QuelsCongesTransmettre`), plutôt qu'un seul mélangeant tout — un seul état `demandes` (toujours
  issu de `fetchCongesATransmettre`) reste la source, seulement reparti côté client en 3 groupes
  affichés séparément :
  - **"Congés consommés sur la période"** — `d.fin >= debut` (le congé touche l'intervalle Du/Au
    affiché).
  - **"Congés consommés non passés sur des périodes précédentes"** — `d.fin < debut` (le backlog :
    validés/en attente jamais tranchés d'un mois antérieur).
  - **"Congés passés en paye mais annulés"** — `d.statut === "annulé"`, à part des deux tableaux
    ci-dessus plutôt que mélangés dedans (avant : une correction en attente de régularisation
    pouvait se retrouver listée dans "sur la période" ou "repêchage" selon sa date, peu lisible).
    Chaque tableau a son propre `<HistoriqueTable>`, `selectionId`/`DetailCongePanel` restent
    partagés entre les 3 (un seul panneau ouvert à la fois, quel que soit le tableau cliqué).
- **`HistoriqueTable.tsx` — colonnes "Statut" et "Collaborateur" rendues triables**, en plus des
  colonnes déjà triables "Dates"/"Posé le" (mécanisme `ColonneTriable` étendu). "Statut" trie sur un
  ordre métier (`STATUT_ORDRE`, pas alphabétique) : en attente → validé → refusé → annulé, l'idée
  étant de faire remonter en premier ce qui demande une action. "Collaborateur" trie par nom complet
  (`localeCompare`).
- **Fusion visuelle des lignes consécutives d'un même collaborateur** quand le tri actif est
  "Collaborateur" (`trierEtGrouperParCollaborateur`, nouveau) — la cellule Collaborateur (avatar +
  nom) n'apparaît qu'une fois par groupe, étirée sur toutes ses lignes via l'attribut HTML natif
  `rowSpan` (pas de librairie). Piège rencontré et corrigé deux fois :
  - Un `tr:hover` CSS ne peut pas atteindre une cellule `rowSpan`-ée qui n'est l'enfant que de la
    PREMIÈRE `<tr>` du groupe — survoler une ligne du milieu du groupe ne teintait donc pas le nom.
    Fix : état `hoveredId` suivi en JS (`onMouseEnter`/`onMouseLeave` sur chaque `<tr>`), la cellule
    fusionnée recalcule sa propre classe de fond à partir de cet état plutôt que de compter sur le
    survol CSS natif de sa ligne.
  - Une fois ce fix posé, la PREMIÈRE ligne du groupe se retrouvait deux fois plus foncée que les
    autres au survol/à la sélection : elle recevait à la fois la classe hover/active native de son
    propre `<tr>` ET la classe JS ajoutée par-dessus, les deux (semi-transparentes, même teinte) se
    superposaient. Fix : la classe JS ne s'applique que si c'est une AUTRE ligne du groupe qui est
    survolée/sélectionnée (`hoveredId !== demande.id` / `selectedId !== demande.id`) — la ligne qui
    porte nativement la cellule n'a jamais besoin du double calque, sa propre classe suffit déjà.
    Nouvelle classe utilitaire ajoutée pour ce besoin :
    `classeFondSurvolTypeBadgeActif` (`TypeBadge.tsx`) — même teinte que `classeFondSurvolTypeBadge`
    (15%) mais sans le préfixe `hover:`, pour un survol piloté en JS plutôt qu'en CSS pur.
- **Tri par défaut sur "Collaborateur"** pour les 2 premiers tableaux de "Quels congés transmettre"
  (nouvelle prop `triParDefaut` de `HistoriqueTable`) — direct à l'ouverture, sans clic requis.
- **Onglet "Générer l'export" aligné sur "Quels congés transmettre"** — jusque-là, cet onglet
  (qui réutilise `CongesPaiePage`) passait par `fetchCongesConsommesPeriode` (filtre strict
  `date_debut` dans la période), pas `fetchCongesATransmettre` : un congé du backlog (démarré avant
  la période, jamais transmis) était donc bien transmis au clic sur "Transmettre" mais invisible
  dans cet aperçu/le CSV — décalage trompeur repéré par Vincent ("Pourquoi Olivier Test n'apparaît
  pas sur Générer l'export ?"). Fix : nouveau paramètre `sourceTransmission` sur `useCongesConsommes`
  et `CongesPaiePage`, qui bascule sur `fetchCongesATransmettre` quand activé — seul l'onglet
  "Générer l'export" de `TransmissionsPaiePage` l'active, `/suivre/paie` autonome garde son
  comportement d'origine.
  - **Effet de bord découvert dans la foulée** : `grouperParCollaborateur` (`CongesPaiePage.tsx`)
    sommait `nbDemiJournees` (la durée TOTALE de la demande), pas le reliquat — un congé à cheval
    déjà partiellement transmis lors d'un export précédent se retrouvait donc recompté en entier
    dans l'aperçu du mois suivant, en double des jours déjà partis. Fix : nouveau paramètre
    `joursPour` sur `grouperParCollaborateur`, utilisé avec `joursRestants` (pas `nbDemiJournees`)
    quand `sourceTransmission` est actif. Vérifié en conditions réelles : un congé 21/09→25/09
    transmis à 4/5 sur un export ne réapparaît plus qu'à 1 j (le reliquat) sur l'export suivant, pas
    5 j.
- **Case "Validés uniquement" masquée sur cet onglet** (nouveau paramètre `validesUniquement` de
  `CongesPaiePage`, forcé sur "Générer l'export" uniquement) — sur cette vue, seuls les congés
  validés ont vocation à être transmis, pas de choix à faire à cet endroit (demande explicite).
  `/suivre/paie` autonome garde la case à cocher.

**Transmissions paie — aperçu du découpage sur un congé à cheval (25/08/2026)** : discussion partie
d'un cas concret (Delphine, CP du 31/08 au 11/09) — le découpage réel entre deux périodes était déjà
correct au moment de cliquer "Transmettre" (`joursDansPeriode` dans `genererExportPaie`), mais rien
ne le montrait AVANT ce clic : la colonne Durée et le total de "Générer l'export" affichaient le
solde restant complet, comme si tout partait ce mois-ci. Vincent : "bricoler un truc" plutôt que de
resigner sur la question — la logique de découpage existant déjà, il s'agissait de la réutiliser
pour l'affichage, pas d'en inventer une nouvelle.

- **`calculerJoursATransmettreMaintenant(conge, periode)`** (nouveau, exporté depuis
  `lib/data/exportsPaie.repository.ts`) — extrait la même logique que la boucle de
  `genererExportPaie` (rattrapage complet si `conge.fin <= periode.fin`, sinon intersection plafonnée
  au reliquat via `joursDansPeriode`, désormais partagée) dans une fonction autonome, appelable pour
  un aperçu sans créer de ligne `export_paie_lignes`. Une demande annulée (correction) renvoie
  directement son reliquat négatif, pas de découpage par date pour ce cas.
- **Colonne Durée de "Quels congés transmettre" — toujours au format "X/Y j"** (`TransmissionsPaiePage.tsx`,
  `renderDureeATransmettre`) : X = jours qui partiraient réellement maintenant
  (`calculerJoursATransmettreMaintenant`, calculé en async via un `useEffect` sur `demandes` une fois
  chargées — `Promise.all`, stocké dans un state `joursATransmettreParId` indexé par id de demande),
  Y = durée totale de la demande. Avant : affichait "Y j" tout court tant que rien n'avait encore été
  transmis, masquant le fait qu'un congé à cheval ne partirait que partiellement.
- **Nouvelle carte "Jours transmis par type" dans la colonne droite** (`RecapParType`, nouveau) —
  occupe l'espace jusque-là vide de la grille (`xl:grid-cols-[minmax(0,900px)_16rem]`) tant qu'aucune
  ligne n'est sélectionnée (le `DetailCongePanel` prend sa place au clic sur une ligne, exclusif l'un
  de l'autre). Somme, par type (CP/RTT/CPA/CSS/CE/RECUP/EVT_FAM), les mêmes valeurs que la colonne
  Durée — inclut les corrections négatives des congés annulés, pour un total net qui correspond
  exactement à ce que contiendrait l'export généré maintenant. Première vérification (38 j) trompeuse
  — voir le bug ci-dessous, découvert par Vincent juste après.

**Transmissions paie — bug "en attente" compté dans le récap (25/08/2026)** : `calculerJoursATransmettreMaintenant`
ne traitait explicitement que le cas `annulé` (correction) avant de tomber dans le calcul général
(rattrapage/intersection) — un congé **en attente** de décision (jamais validé) s'y engouffrait donc
comme n'importe quel congé validé, alors que `genererExportPaie` ne le transmettra jamais tant qu'il
n'est pas décidé (`fetchDemandesAvecSoldeTransmission` ne fetch que `validee`/`annulee`). Signalé par
Vincent avec un exemple concret : total affiché 38 j, mais la somme des lignes réellement **validées**
de la période ne faisait pas ce compte — l'écart (3 j) correspondait exactement aux deux demandes
encore en attente (1 j + 2 j).

- **Fix** : `calculerJoursATransmettreMaintenant` renvoie `0` pour un congé `en attente`, avant tout
  autre calcul.
- **Aller-retour sur l'affichage "0/Y j"** : premier réflexe, masquer le format X/Y pour `en attente`
  (juste "Y j", pour éviter un "0/Y" jugé trompeur). Vincent est revenu dessus : "0/NN" explicite est
  finalement ce qu'il veut — montre sans ambiguïté que rien ne partira tant que ce n'est pas décidé.
  `renderDureeATransmettre` garde donc le format X/Y uniforme pour tous les statuts.
- Revérifié : total du récap passé de 38 j à 35 j, correspondant exactement à la somme des lignes
  `Validé` affichées (les deux `En attente` valent maintenant 0/Y j, conforme à ce que
  `genererExportPaie` ferait réellement).
- **Colonne Durée renommée "Transmis"** (nouvelle prop `libelleColonneDuree` de `HistoriqueTable`,
  utilisée seulement par les 3 tableaux de "Quels congés transmettre") — plus parlant que "Durée"
  une fois au format X/Y. Les autres usages de `HistoriqueTable` ("Suivre les demandes"...) gardent
  "Durée"/"Nbre jours".
- **Même bug retrouvé côté "Générer l'export"** : `grouperParCollaborateur` (`CongesPaiePage.tsx`)
  utilisait encore `joursRestants` (le solde total restant) comme valeur du paramètre `joursPour` en
  mode `sourceTransmission`, pas `calculerJoursATransmettreMaintenant` — un congé à cheval y
  réapparaissait donc avec son reliquat complet plutôt que la portion réellement transmissible ce
  mois-ci (ex. Delphine 31/08→11/09 : 9,5 j affichés au lieu de 1 j). Fix : même calcul async que
  "Quels congés transmettre", precalculé dans un state `joursATransmettreParId` (`useEffect` sur
  `demandes`/`sourceTransmission`/`debut`/`fin`), consommé par `joursPour` avec repli sur
  `joursRestants` tant que le calcul n'est pas résolu. Revérifié : total Delphine passé de 10,5 j à
  2 j (1 + 1, cohérent avec les 35 j du récap "Quels congés transmettre").

**Transmissions paie — feed "prévision" dans `DetailCongePanel` (25/08/2026)** : nouvelle prop
`previsionTransmission?: { jours: number; total: number }` sur `DetailCongePanel.tsx` — ajoute une
entrée "Transmis paie le {aujourd'hui} : X j / Y j" en fin de feed (pastille en pointillés + texte
italique, distincte des lignes réelles `lignesTransmission`/`export_paie_lignes` déjà transmises,
pour ne pas laisser croire que c'est déjà fait). Branchée à la fois depuis "Quels congés
transmettre" (`TransmissionsPaiePage.tsx`) et "Générer l'export" (`CongesPaiePage.tsx`, uniquement
si `sourceTransmission`), toutes deux réutilisant le même state `joursATransmettreParId` déjà
calculé pour la colonne "Transmis"/le total par collaborateur — répond à la confusion notée par
Vincent sur l'aperçu global de "Générer l'export" (qui n'affichait pas ce détail congé par congé) :
cliquer sur une date pill ouvre maintenant ce détail directement.

**Régularisation invisible pour le salarié concerné (25/08/2026)** : signalé par Vincent avec un cas
réel (Delphine régularise — annule — un congé déjà validé d'Olivier, 03/08→28/08) — Olivier n'était
notifié nulle part et ne voyait jamais cette décision dans son propre historique.

- **Cause** : `fetchDemandes` (`demandes.repository.ts`, "Mon historique"/Accueil du salarié
  connecté) excluait purement et simplement toute demande `statut = 'annulee'` via `.neq(...)` —
  une régularisation devenait donc invisible pour l'intéressé, alors qu'elle reste déjà visible côté
  Delphine (section "Congés passés en paye mais annulés" de Transmissions paie).
- **Fix (3 endroits)** :
  - `fetchDemandes` — filtre `.neq("statut", "annulee")` retiré, la demande annulée remonte
    désormais dans l'historique du salarié comme n'importe quelle autre décision. Sans risque pour
    `annulerDemande` (retrait par le salarié lui-même d'une demande en attente) : cette fonction n'a
    aucun appelant dans l'UI actuellement, donc toute demande `annulee` remontée aujourd'hui est une
    régularisation Delphine, traçable via `dateDecision`/`validateur`.
  - `useDemandes.ts` — le mécanisme "vu depuis votre dernière connexion" (mise en avant jaune du
    journal) filtrait uniquement `validé`/`refusé` pour la liste "non vues" persistée ; étendu à
    `annulé`.
  - `ActiviteRecenteFeed.tsx` ("Mon journal", tiroir Accueil) — `evenementsDeDemande` ne générait un
    événement "décision" que pour `validé`/`refusé` ; étendu à `annulé` avec son propre verbe
    ("a retiré vos X jours de CP du…au…", tone rouge comme un refus — nouveau mapping
    `STABILO_PAR_STATUT`).
- **Non vérifié en conditions réelles** faute d'identifiants pour le compte de test d'Olivier dans
  cette session — logique cohérente avec le traitement déjà existant de `validé`/`refusé` partout
  ailleurs (`StatusBadge`/`HistoriqueTable` gèrent déjà le tone "annulé"), à confirmer par Vincent.

**Journal complet des décisions — `decisions_demande` (25/08/2026)** : suite directe du point
précédent — capture d'écran à l'appui, Vincent a montré le feed d'un congé régularisé qui saute
directement de "Posé le" à "Annulé le", sans jamais montrer "Validé le" : `demandes_conges.
date_decision`/`validateur_id`/`commentaire_decision` ne gardent que la décision COURANTE, une
régularisation écrase silencieusement la trace de la validation d'origine. Question posée à Vincent
(table d'historique complète vs colonnes séparées pour la régularisation, un seul niveau) — a choisi
la table d'historique, cohérent avec le principe déjà appliqué à `export_paie_lignes` (ne jamais
réécrire l'historique).

- **Nouvelle table `decisions_demande`** (`demande_id`, `statut`, `commentaire`, `decide_par`,
  `decide_le`) — une ligne par décision réelle, jamais écrasée. RLS : salarié lit celles de ses
  propres demandes (`exists` sur `demandes_conges.utilisateur_id`), manager/admin lisent tout,
  manager/admin créent, admin `for all`. `demandes_conges` elle-même n'est pas modifiée — reste la
  décision courante pour toute lecture rapide qui n'a pas besoin de l'historique complet.
- **Écriture** : `deciderDemande` (`demandes.repository.ts`, partagée par valider/refuser/
  régulariser) insère une ligne après chaque mise à jour de `demandes_conges` — best-effort (une
  erreur d'écriture du journal ne fait pas échouer la décision elle-même, déjà actée). Même
  insertion dans `poserCongePourCollaborateur` (validation directe à la création).
  `remettreEnAttenteDemande` ("Annuler" du bandeau de confirmation post-validation) n'écrit
  volontairement rien dans le journal — c'est un "annuler mon propre clic", pas une vraie décision à
  historiser.
- **Lecture** : nouvelle fonction `fetchHistoriqueDecisions(demandeId)` (`demandes.repository.ts`).
- **`DetailCongePanel.tsx`** — le feed affiche désormais une entrée par ligne d'historique
  (`Validé le… par…` puis `Annulé le… par…`, etc.) au lieu d'une seule décision. **Repli explicite**
  pour la compatibilité arrière : la table démarre vide, une demande déjà décidée avant cette
  migration n'a aucune ligne tant qu'elle ne subit pas une NOUVELLE décision — si
  `historiqueDecisions` est vide, le composant retombe sur l'ancien affichage à partir de
  `selection.dateDecision`/`selection.validateur` (comportement inchangé pour ces demandes-là).
- **Migration + backfill exécutés par Vincent** (`insert into decisions_demande select … from
demandes_conges where date_decision is not null and not exists (…)`, idempotent) — préserve la
  décision courante de chaque demande déjà décidée comme première ligne de son journal, avant
  qu'une future régularisation ne l'écrase. Ne peut PAS recréer un historique déjà perdu : une
  demande déjà régularisée avant ce jour (ex. l'ancien test Olivier 03/08→28/08) n'a que sa dernière
  décision connue (`annulee`), l'étape "Validé le" d'origine, jamais stockée deux fois nulle part,
  reste irrécupérable pour ce cas précis.
- **Vérifié en conditions réelles** (test + restauration propre après coup, aucune donnée de test
  laissée) : régularisé un congé d'Olivier fraîchement validé (01/12/26) — feed affiché
  "Validé le 16/08/26 par Olivier" puis "Annulé le 25/08/26 par Delphine" avec le commentaire, dans
  le bon ordre. Confirme que le backfill + le journal fonctionnent ensemble pour toute demande
  actuellement dans un état connu au moment du backfill.
- **`fetchDemandesEquipe` ("Suivre les demandes") — même correction que `fetchDemandes`** : excluait
  aussi totalement les demandes `annulee`, laissant Delphine sans AUCUN moyen de retrouver une
  régularisation qui n'a jamais été transmise (donc absente aussi de "Transmissions paie > Congés
  passés en paye mais annulés", qui ne liste que les corrections à faire). Filtre `.neq` retiré ;
  nouveau filtre "Annulés" ajouté à `SuivreDemandesPage.tsx` (`Filtre`/`FILTRES`/
  `STATUT_PAR_FILTRE`) pour les isoler facilement plutôt que les laisser noyées dans "Tous les
  statuts".

**Effet de bord sur les calendriers — congés annulés qui continuaient d'occuper des jours
(25/08/2026)** : conséquence directe du retrait du filtre `.neq("statut", "annulee")` sur
`fetchDemandes` (voir plus haut) — plusieurs fonctions `demandeDuJour`/équivalentes, qui résolvent
"qu'est-ce qui occupe ce jour du calendrier", n'excluaient que `refusé` et pas `annulé` (l'exclusion
d'`annulé` était jusque-là inutile, aucune demande annulée ne remontait jamais dans `demandes`).
Signalé par Vincent : une régularisation devait aussi "libérer" le jour sur le calendrier du
collaborateur, pas seulement rester tracée dans son historique/journal.

- **`Dashboard2Page.tsx`** (Accueil, "Mon calendrier") — `demandeDuJour`.
- **`CalendrierCollaborateur.tsx`** (Suivre > Calendrier, vue manager) — `demandeDuJour`, même
  correction.
- **`compterTypologies.ts`** — les compteurs "C. payés (X j)"/etc. affichés au-dessus du calendrier
  sommaient aussi les jours des demandes annulées dans leurs totaux.
- **Déjà corrects, non touchés** : `creerResolveurOccupant` (`DetailPeriodeConges.tsx`),
  `PoserDemandeModal.tsx`/`PoserCongePourCollaborateurModal.tsx` (jours déjà occupés bloquant la
  sélection d'une nouvelle demande), `CalendrierPage.tsx` (Paramétrer) — excluaient déjà `annulé`
  en plus de `refusé`, écrits après la première apparition de ce bug ailleurs dans le code.
- Vérifié en conditions réelles : le calendrier d'Olivier (`/suivre/calendrier`) ne montre plus le
  congé annulé 03/08→28/08 (20 j) — seule sa demande "en attente" distincte sur les mêmes dates
  (14,5 j, résidu de test d'une session précédente) reste visible.

**Calendrier — demi-journées affichées comme des journées pleines (25/08/2026)** : signalé par
Vincent (Delphine, 16/09, un demi-CP affiché comme un jour entier). `tipoDuJour`
(`Dashboard2Page.tsx`/`CalendrierCollaborateur.tsx`) rendait TOUJOURS un fond plein
(`classeFondTypeBadge`) pour un jour occupé par une demande, quelle que soit sa vraie couverture —
seule la pastille DJI utilisait déjà la variante `moitie` de `MiniCalendrier` (couleur pleine +
côté gauche/droite posé, déjà utilisée aussi pour les jours fériés/CPI communs). Fix : `tipoDuJour`
calcule maintenant `matinCouvert`/`apresMidiCouvert` à partir de `demiDebut`/`demiFin` sur les bornes
de la demande (`iso === demande.debut`/`demande.fin` uniquement — un jour au milieu d'une période
multi-jours reste toujours plein), et bascule sur `moitie` dès qu'un seul des deux est couvert.
Nouvelle constante `VAR_COULEUR_TYPE` (dupliquée dans les deux fichiers, même convention que
`DetailCongePanel.tsx`/`PoserDemandeModal.tsx`) — `moitie` prend une couleur CSS brute, pas une
classe Tailwind. Teinte atténuée pour "en attente" reproduite via `color-mix` (équivalent de
`classeFondAttenueTypeBadge` mais applicable à une couleur brute). Vérifié via le style calculé du
DOM (`background: linear-gradient(...)`, plus fiable qu'une capture d'écran à cette échelle) : le 16
septembre affiche bien une pastille moitié pleine/moitié claire, pas un fond plein.

**Légende du calendrier — plage "mois en cours" démarrant littéralement aujourd'hui, pas le 1er du
mois (25/08/2026)** : suite du point précédent — Vincent a signalé un total "C. payés" incohérent
(5,5 j affichés, 6,5 j attendus : 0,5 + 5 + 1 j pour un congé en attente du 11/08, avant la date du
jour). Cause : `ranges.en_cours.debut`/`ranges.periode_cp.debut`
(`Dashboard2Page.tsx`/`CalendrierCollaborateur.tsx`) valaient `todayIso` (aujourd'hui, 25/08) plutôt
que le 1er du mois, alors que le sélecteur "Débute :" affiche le libellé **"Août 26"** — laissant
croire que tout le mois est couvert, alors que les 24 premiers jours étaient silencieusement exclus.
Fix : nouvelle constante `debutMoisActuel` (1er jour du mois en cours), substituée à `todayIso`
comme valeur par défaut (non "vue complète") des deux plages — le libellé et la donnée réelle
correspondent maintenant. `todayIso` reste utilisé tel quel pour `estAujourdhui` (marqueur "jour
présent" sur la grille, sans rapport avec la plage de calcul). Vérifié : "C. payés" passe de 5,5 j à
6,5 j, le 11/08 réapparaît bien dans la liste/le calendrier d'août.

**Régularisation — pas de notification "décision" sur la home + mot "retiré" au lieu d'"annulé"
(25/08/2026)** : deux derniers trous signalés par Vincent sur ce chantier.

- **`nbDecisionsNonVues`** (`Dashboard2Page.tsx`, stabilo "X nouvelle(s) décision(s)" en haut de
  l'Accueil) ne comptait que `validé`/`refusé`, pas `annulé` — une régularisation ne déclenchait
  donc aucune notification alors que `vu` repasse bien à `false` dessus (`deciderDemande`, déjà
  générique à tout changement de statut). Fix : `annulé` ajouté au filtre.
- **`ActiviteRecenteFeed.tsx`** — le verbe utilisé dans la phrase du journal ("Delphine a **retiré**
  vos X jours...") remplacé par "**annulé**", cohérent avec le libellé utilisé partout ailleurs dans
  l'app pour ce statut (`StatusBadge`, filtre "Annulés" de `SuivreDemandesPage`, etc.).
- Vérifié en conditions réelles (test + restauration propre) : régularisé le CP du 16/09 de Delphine
  → stabilo Accueil passé à "1 nouvelle décision", journal affichant "Delphine a annulé votre
  demi-journée de CP du 16/09/2026 ma". Restauré ensuite à l'identique.
- **Effet de bord découvert en testant, non lié à ce fix** : le journal a aussi fait remonter deux
  autres régularisations de Delphine (21/09→25/09, 31/08→11/09) déjà présentes en base depuis un
  test antérieur de cette session, jamais restaurées — invisibles jusqu'ici faute du fix du journal
  ci-dessus. Vincent a confirmé vouloir les restaurer ; fait dans la foulée (repassées "validée" via
  le bouton "Restaurer" de la régularisation).

**"Export paie" (`/suivre/paie`) supprimé (25/08/2026)** — coexistait avec "Transmissions paie"
depuis sa construction (24/08/2026), gardé volontairement en parallèle le temps de valider le
nouveau parcours. Une fois "Transmissions paie" jugé complet, Vincent a demandé la suppression de
l'ancien écran plutôt que de continuer à maintenir les deux.

- `app/(app)/suivre/paie/page.tsx` (route) supprimé.
- Entrée de nav "Export paie" retirée de `SUIVRE_TABS` (`components/layout/tabs.ts`), import
  `Receipt` (lucide-react) devenu inutile, retiré aussi.
- **`CongesPaiePage.tsx` conservé** — pas mort : c'est le composant réutilisé tel quel par l'onglet
  "Générer l'export" de `TransmissionsPaiePage` (`masquerTitre`/`periodeInitiale`/
  `validesUniquement`/`sourceTransmission` toujours renseignés par ce seul appelant restant).
  Commentaires mentionnant l'ancien écran `/suivre/paie` autonome mis à jour dans ce fichier,
  `useCongesConsommes.ts` et `TransmissionsPaiePage.tsx` — sans toucher au comportement.
- Vérifié : `/suivre/paie` renvoie un 404, "Transmissions paie" reste la seule entrée de nav pour ce
  périmètre, build/typecheck/lint clean.

**"Quels congés transmettre" — bandeau sticky de validation (25/08/2026)** : Vincent — "la séquence
quels congés transmettre à mon sens doit être validée par l'utilisateur pour générer l'export" —
bandeau sticky en bas de l'onglet, portant le bouton de validation ET le récap par type (déplacé
depuis la carte de la colonne droite, qui n'apparaissait que quand rien n'était sélectionné — le
bandeau, lui, reste visible en permanence). Question posée à Vincent : le bouton doit-il transmettre
directement, ou juste amener à l'onglet "Générer l'export" ? Réponse : bascule d'onglet seulement —
l'action réelle "Transmettre" reste un geste séparé, sur "Générer l'export" comme avant.

- **`QuelsCongesTransmettre`** gagne une prop `onValiderEtGenererExport`, câblée par
  `TransmissionsPaiePage` sur `() => setOnglet("export")`.
- **`totauxParType`** (renommée depuis le composant `RecapParType`, devenu une simple fonction pure)
  — même calcul qu'avant, réutilisé pour le rendu horizontal en pills du bandeau plutôt que la
  liste verticale de card. La colonne droite de la grille (`xl:grid-cols-[minmax(0,900px)_16rem]`)
  ne montre donc plus le récap quand rien n'est sélectionné — seulement `DetailCongePanel` quand une
  ligne l'est, sinon vide (comportement d'avant l'introduction du récap, 25/08/2026 plus tôt).
- Bandeau en `sticky bottom-0`, en dehors de la grille 2 colonnes (sibling après, pas à l'intérieur)
  pour occuper toute la largeur plutôt que seulement la colonne de gauche.
- Vérifié en navigateur : le bandeau reste visible en bas au scroll, le récap se met à jour en
  fonction des filtres Du/Au, le bouton bascule effectivement vers l'onglet "Générer l'export".

**"Générer l'export" — même continuité (bandeau sticky + modale de confirmation, 25/08/2026)** :
Vincent — "Même sticky même position du bouton transmettre qui ouvre une modale de confirmation de
validation + lien du téléchargement du CSV". Le bouton "Transmettre" (auparavant en haut de
l'onglet, effet immédiat) a été déplacé dans un bandeau sticky en bas, au même style que celui de
"Quels congés transmettre", et n'agit plus directement : il ouvre une `Modal` de confirmation
contenant un lien "Télécharger le CSV" et Annuler/Confirmer — Confirmer déclenche l'action réelle
`genererExportPaie` (inchangée).

- **`CongesPaiePage`** converti en `forwardRef` (`useImperativeHandle`) pour exposer sa fonction
  `exporter()` — nouvelle interface exportée `CongesPaiePageHandle`. Nécessaire car la génération du
  CSV (`genererCsv`/`lignes`) vit dans la closure de ce composant, rendu comme enfant de
  `GenererExport` ; plutôt que dupliquer cette logique dans la modale, celle-ci appelle
  `congesPaieRef.current?.exporter()` via un `useRef<CongesPaiePageHandle>` posé sur
  `<CongesPaiePage ref={congesPaieRef} .../>`.
- **`GenererExport`** : l'ancienne barre du haut (`bg-surface-card ... shadow-sm` avec statut +
  bouton) devient le bandeau sticky du bas (`sticky bottom-0`, même classes que celui de
  `QuelsCongesTransmettre`) ; le statut ("Pas encore transmise."/"Période transmise le…") reste à
  gauche, le bouton "Transmettre" à droite. Le bouton reste désactivé une fois la période transmise
  (`Boolean(exportPaie)`).
- La modale (`components/ui/Modal.tsx`, `title="Transmettre la période"`) affiche un message de
  confirmation, le lien CSV, l'erreur éventuelle (`erreur`, remontée de `genererExportPaie`), puis
  Annuler (ferme la modale)/Confirmer (appelle `transmettre()`, qui ferme la modale et rafraîchit
  le statut via `onTransmis` en cas de succès).
- Vérifié en navigateur (après un restart `.next` pour purger un faux électrique HMR habituel de ce
  projet, voir plus haut) : bandeau identique visuellement à celui de "Quels congés transmettre",
  clic sur "Transmettre" ouvre la modale, "Télécharger le CSV" déclenche `exporter()` sans erreur
  console, "Annuler" ferme la modale sans effet de bord (statut resté "Pas encore transmise.").
  Confirmer non testé en conditions réelles pour ne pas polluer les données de Vincent (l'action
  `genererExportPaie` elle-même est inchangée et déjà vérifiée par ailleurs) ; `tsc`/`eslint`/
  `npm run build` clean.

**Bandeau sticky — récap CP/RTT/CPA en pastilles colorées (25/08/2026)** : Vincent a fourni une
capture (3 pastilles rondes bleu/vert/gris, juste un chiffre dedans, ex. "62 j"/"1,75 j"/"5 j") avec
la consigne "dans le sticky de la première étape tu m'intègre les soldes dans ce format". Question
posée pour clarifier de quel solde il s'agissait (celui du collaborateur sélectionné, ou un par
collaborateur listé) — réponse : ni l'un ni l'autre, c'est le total CP/RTT/CPA de la période
concernée (même donnée que le récap déjà présent), affiché dans le style pastille plutôt qu'en
texte — "pour le moment on a juste congés payés : Note : le 0 est une donnée importante" (donc les
3 pastilles CP/RTT/CPA restent visibles même à 0, contrairement au reste du récap).

- Le style exact réutilise `TypeBadge` (`components/demandes/TypeBadge.tsx`) `variant="pill"` avec
  `label` réglé sur `${jours} j` — le même rendu que la colonne solde de `SuivreSoldesPage.tsx`
  (`LigneSolde`), pas de nouveau composant.
- **`totauxParType`** change de signature : retourne désormais le `Record<TypeBadgeCode, number>`
  complet (non filtré) plutôt qu'un tableau déjà filtré sur les valeurs non nulles — le filtrage
  devient la responsabilité de l'appelant, puisqu'il diffère maintenant selon le type.
- Nouvelle constante `TYPES_PRINCIPAUX = ["CP", "RTT", "CPA"]` — ces 3 types sont toujours rendus en
  pastille colorée, y compris à 0. Les autres types de `TYPES_RECAP` (CSS/CE/RECUP/EVT_FAM, plus
  rares) gardent l'ancien rendu texte (`{LABEL_LONG[code]} : {jours} j`) et restent masqués quand
  nuls — pas de raison de leur appliquer la même règle de visibilité, Vincent n'a parlé que des 3
  types officiels transmis à la paie.
- Vérifié en navigateur : bandeau affiche "14 j" (pastille bleue CP), "0 j" (verte RTT), "0 j"
  (grise CPA) sur la période de test (seuls des CP existent) ; `tsc`/`eslint` clean.

**Feed du `DetailCongePanel` — lignes de transmission réelles + tri chronologique unifié
(25/08/2026)** : suite directe du point précédent. `fetchLignesTransmissionParDemande`
(`exportsPaie.repository.ts`) existait déjà mais n'était câblée nulle part — branchée sur
`QuelsCongesTransmettre` et `CongesPaiePage` (prop `lignesTransmission`, déjà prévue dans
`DetailCongePanel` depuis le 24/08), pour matérialiser dans le feed le vrai passage en paie
("Transmis le"/"En paye le"/"Écart signalé le"), pas seulement la prévision.

- Test réalisé sur le congé Salarie Test 16/07-17/07 (rétro-daté par SQL à la demande de
  Vincent : posé 07/07, validé 13/07, export juillet transmis+vérifié "en paye" le 30/07, puis
  régularisé/annulé ce jour via l'UI) — a révélé un bug d'ordre : le feed rendait le bloc
  "décisions" (`historiqueDecisions`) puis le bloc "transmissions" (`lignesTransmission`) l'un
  après l'autre, sans les mélanger par date — "Annulé le 25/08" apparaissait donc avant "En paye
  le 30/07", pourtant antérieur ("c'est pas dans l'ordre" — Vincent).
- Corrigé en fusionnant les deux sources dans un seul tableau `entreesFeed` (décisions +
  lignes de transmission + prévision), trié par date effective avant rendu (`decideLe`/
  `genereLe`/`verifieLe`, tous des timestamptz ISO directement comparables) plutôt que deux
  blocs figés — un seul passage de map sur le tableau trié, connecteur entre chaque entrée.
- **Convention "(retro)"** (demande explicite) : une ligne de correction (`joursInclus < 0` —
  congé déjà transmis puis annulé) porte désormais le suffixe "(retro)" à la fois sur "Transmis"
  et sur "En paye"/"Écart", pour la distinguer de l'envoi d'origine — même mécanique de
  transmission, appliquée à un ajustement plutôt qu'au premier envoi. Le point encore ouvert
  ("Restitué solde Fdp {mois}") reste à préciser avec Vincent : dépend de quel export futur
  transmettra effectivement cette correction négative (celui d'août si transmis avant la
  clôture, sinon celui de septembre) — pas encore un cas testable tant que cette correction n'a
  pas été elle-même transmise.
- Vérifié en navigateur, ordre du feed sur le cas test : "Posé le 07/07/2026" → "Validé le
  13/07/26 par Delphine" → "Transmis le 30/07/26 : 2 j" → "En paye le 30/07/26" → "Annulé le
  25/08/26 par Delphine" → "Transmis en paie (retro) le 25/08/26 : -2 j / 2 j" (prévision,
  pointillés) — conforme à l'ordre demandé. `tsc`/`eslint`/`npm run build` clean.

**Feed — commentaire dupliqué + retouches sticky/tableau (25/08/2026)** : suite immédiate des deux
points précédents, plusieurs retouches réclamées en observant le cas de test en direct.

- **Commentaire de régularisation mal placé** : affiché comme un bloc générique
  (`selection.commentaireManager`, la colonne `commentaire_decision` de `demandes_conges`, réécrite
  à chaque décision) tout en bas du feed, donnant l'impression d'être associé au DERNIER événement
  affiché plutôt qu'à "Annulé" ("le commentaire est associé à annulé" — Vincent). Corrigé en portant
  ce commentaire par décision : chaque entrée de `entreesFeed` issue de `historiqueDecisions` prend
  désormais `decision.commentaire` (déjà journalisé par `decisions_demande`, un par décision) comme
  `note` — rendu juste sous cette entrée précise, plus comme bloc générique en fin de panneau (bloc
  `selection.commentaireManager` supprimé, devenu redondant/trompeur).
- **Doublon transitoire** : lors du premier passage, le commentaire apparaissait deux fois (une fois
  correctement sous "Annulé", une fois encore via l'ancien bloc générique, positionné après "Transmis
  (retro)" à cause du tri chronologique) — résolu par la suppression de ce bloc ci-dessus, plus de
  doublon.
- **Libellé "(retro)" simplifié** : "Transmis en paie (retro)" → "Transmis (retro)" (répété deux fois,
  Vincent a coupé court : "Transmis (retro) : -2j") — dans le feed (ligne réelle ET prévision) ET dans
  la colonne "Transmis" du tableau "Quels congés transmettre"/le détail de "Vérifier les fiches de
  paie" (`(correction)` → `(retro)` partout, wording unifié).
- **Sticky bar** : pastilles CP/RTT/CPA maintenant surmontées de leur code (`LABEL_COURT`, "CP"/
  "RTT"/"CPA" — "attribuer les soldes à leur nom") ; interligne ajouté entre la ligne de pastilles et
  la phrase "à régulariser" (`gap-1.5` → `gap-2.5`) ; le montant ("2 j") de cette phrase passe en gras,
  seul le reste ("de Congés Payés à régulariser") reste en texte normal.
- Vérifié en navigateur (screenshot) : "CP 14,5 j" / "RTT 0 j" / "CPA 0 j" avec libellés, "**2 j**
  de Congés Payés à régulariser" en dessous avec un espacement net, tableau affichant "-2 j (retro)".
  `tsc`/`eslint`/`npm run build` clean.

**"Générer l'export" — parité avec "Quels congés transmettre" (25/08/2026)** : Vincent — "On fige
les dates de sélection / On integre les tableau équivalent [repêchage + corrections] / L'export csv
devient un lien texte associé avant transmettre / Pas encore transmise : Brouillon - non transmis".
Question posée (recommandation suivie) : le récap collaborateur × type existant doit-il continuer à
sommer TOUS les jours (période + repêchage + corrections), ou exclure repêchage/corrections
maintenant qu'ils ont leurs propres tableaux ? Réponse : exclure, pour ne pas compter les mêmes
jours deux fois à l'écran.

- **Période figée** : `CongesPaiePage` (props `sourceTransmission`) n'affiche plus les champs Du/Au
  éditables mais un texte fixe (`formatPeriodePillNumerique`) — cet onglet transmet exactement la
  période choisie sur la liste `/suivre/transmissions-paie`, plus de risque de la changer par erreur.
- **2 tableaux ajoutés** sous le récap collaborateur × type : "Congés consommés non passés sur des
  périodes précédentes" (repêchage) et "Congés passés en paye mais annulés" (corrections) — mêmes
  `HistoriqueTable`/mêmes rendus (`renderDureeATransmettre`, "Transmis") que sur "Quels congés
  transmettre". Le récap collaborateur × type est désormais filtré sur `fin >= debut` pour exclure ce
  repêchage (les corrections en étaient déjà exclues, `validés uniquement` étant forcé sur cet onglet).
- **`renderDureeATransmettre`** déplacée de `TransmissionsPaiePage.tsx` vers `lib/format.ts` (fonction
  pure partagée) — évite un import circulaire (`CongesPaiePage` est rendu PAR `TransmissionsPaiePage`,
  qui aurait dû importer depuis lui pour le réutiliser).
- **Export CSV** : bouton retiré du bandeau du haut de `CongesPaiePage` (masqué quand
  `sourceTransmission`) — devient un simple lien texte souligné "Exporter (CSV)" dans le bandeau
  sticky de `GenererExport`, juste avant le bouton "Transmettre" (toujours `congesPaieRef.current
?.exporter()` via `ref`). Le lien "Télécharger le CSV" à l'intérieur de la modale de confirmation
  est retiré (redondant, déjà accessible avant l'ouverture de la modale).
- **Wording statut** : "Pas encore transmise." → "Brouillon - non transmis".
- Vérifié en navigateur : période figée en pill texte, 3 tableaux affichés (récap + repêchage +
  corrections, mêmes lignes qu'observées sur "Quels congés transmettre"), lien "Exporter (CSV)" sans
  erreur console, modale de confirmation inchangée (Annuler testé, aucun effet de bord). `tsc`/
  `eslint`/`npm run build` clean.

**"Générer l'export" — les 3 tableaux au même format (25/08/2026)** : Vincent — "Les tableau 2 et 3
doivent prendre le même format que le tableau 1 [répartition par employés et colonne typologie de
congés] / pour les congés à cheval, on affiche dans le tableau export que les jours pris en comptes
en revanche le détail solde lui affiche toute la période". Les 2 tableaux ajoutés juste avant
(repêchage/corrections) utilisaient `HistoriqueTable` (ligne par ligne) — remplacés par le même rendu
grille collaborateur × type que le récap principal.

- Nouveau composant local `TableauCollaborateurType` (`CongesPaiePage.tsx`) — extrait du rendu
  jusque-là dupliqué du tableau 1, réutilisé pour les 3 tableaux (`lignes`/`lignesRepechage`/
  `lignesCorrections`, tous produits par `grouperParCollaborateur`).
- **`grouperParCollaborateur`** gagne un 3ᵉ paramètre `inclureAnnuleDansTotal` (défaut `false`,
  comportement inchangé) : une demande "annulée" ne comptait jamais dans le total par type, ce qui
  aurait affiché "0 j" pour le tableau corrections (100% composé de demandes annulées) au lieu de la
  correction négative à transmettre — passé à `true` uniquement pour ce 3ᵉ tableau.
- **Jours "pris en compte" vs "détail solde"** — déjà correct côté cellule (`joursPourTransmission`,
  = `joursATransmettreParId`/`joursRestants`, jamais la durée totale d'un congé à cheval) mais pas
  encore formalisé en commentaire ; le clic sur une pastille de date ouvre toujours `DetailCongePanel`
  avec la période ENTIÈRE de la demande (`selection.debut`/`fin`, inchangé) — la distinction demandée
  ("tableau = jours comptés, détail solde = période complète") était donc déjà en place, seulement
  documentée plus explicitement dans les commentaires du fichier.
- Vérifié en navigateur : "Congés consommés non passés sur des périodes précédentes" et "Congés
  passés en paye mais annulés" utilisent désormais la même grille (Avatar + nom + colonnes CP/RTT/
  CPA/CSS + pastilles de dates) — la correction Salarie Test affiche "-2 j" avec pastille rouge
  (statut annulé), comme sur le tableau 1. `tsc`/`eslint`/`npm run build` clean.

**Icône "congé à cheval" sur les pastilles de date (25/08/2026)** : Vincent — "j'insiste sur le
cheval :) On affiche dans le tableau export que les jours concernés par l'export. quitte à mettre
une icone 15*15 fond orange pour le signifier : table-columns-split. En revanche le détail affiche
bien le congé dans son ensemble" — le chiffre en tête de colonne montrait déjà seulement les jours
comptés (`joursPourTransmission`), mais rien ne signalait visuellement, sur la pastille elle-même,
qu'un congé était fractionné entre deux périodes.

- `DatePeriode` (`CongesPaiePage.tsx`) gagne un champ `aCheval: boolean`. `grouperParCollaborateur`
  prend un 4ᵉ paramètre `estACheval: (d) => boolean` (défaut `() => false`) — calculé par l'appelant
  comme `d.fin > fin` (la fin de la demande dépasse la borne haute de la période affichée), passé aux
  3 tableaux (récap période/repêchage/corrections).
- Pastille concernée : une icône `TableColumnsSplit` (lucide-react, confirmé disponible) dans un
  carré 15×15 `bg-status-warning-fg` (orange, même token que le point "en attente"), glyphe blanc,
  juste après la pastille de date — `title` explicite au survol.
- `DetailCongePanel` (ouvert au clic sur une pastille) reste inchangé : affiche toujours
  `selection.debut`/`selection.fin`, la période ENTIÈRE de la demande, jamais tronquée — déjà le cas,
  confirmé par Vincent ("le détail affiche bien le congé dans son ensemble").
- Vérifié en navigateur : icône orange visible sur "31/08 au 11/09/26" (Delphine) et "26/08 au
  03/09/26" (Salarie Test), toutes deux dépassant le 31/08 — absente sur les congés entièrement
  dans le mois. `tsc`/`eslint`/`npm run build` clean.

**Correction — libellé de date borné + icône ronde (25/08/2026)** : Vincent, suite immédiate du
point précédent — deux retouches. D'abord signalé un vrai bug : "tu m'affiches pour les à cheval
les dates prises en compte 31/08 au 31/08 au lieu de 31/08 au 11/09/26 dans le tableau" — la pastille
de date des congés à cheval devait afficher la portion comptée pour CETTE période (ex. "31/08" pour
un congé du 31/08 au 11/09, vu depuis août), pas la période complète de la demande.

- Nouvelle fonction `libellePeriodeAffichee(d, finPeriode)` — borne `d.fin` à `finPeriode` quand elle
  la dépasse (même condition que `estACheval`), laisse `d.debut` inchangé. Threadée dans
  `grouperParCollaborateur` via un nouveau paramètre `libelle` (défaut `libellePeriodeDemande`,
  inchangé pour les appels hors transmission).
- **Premier essai buté** : bornage symétrique (début ET fin) — cassait le repêchage/les corrections,
  dont les dates démarrent par construction avant la période (`d.fin < debutPeriode`) ; les borner
  produisait un intervalle inversé ("01/08 au 30/07/26"). Corrigé en ne bornant QUE la fin.
- **Icône** : passée d'un carré `TableColumnsSplit` à une pastille RONDE `SquareSplitHorizontal`
  ("icone ronde mode alerte" — Vincent), toujours 15×15, fond `bg-status-warning-fg` (orange),
  glyphe blanc.
- Vérifié en navigateur : "31/08/26" (Delphine, était "31/08 au 11/09/26") et "26/08 au 31/08/26"
  (Salarie Test, était "26/08 au 03/09/26") avec la pastille orange ronde ; repêchage ("30/07/26")
  et corrections ("16/07 au 17/07/26") inchangés, sans intervalle inversé. `tsc`/`eslint`/
  `npm run build` clean.

**Suivi du congé — prévision en orange + tooltip "Transmission partielle" (25/08/2026)** :
Vincent — "Dans le suivi du congé : tu me mets Transmis paie le jj/mm/AA - 1J/NNj en orange avec une
emphase sur le nombre de jours transmis / Un over sur les jours cheval et leur icone qui disent
Transmission partielle".

- **`DetailCongePanel`** : la ligne de prévision (`previsionTransmission`, italique, non encore
  réellement transmise) passe de gris (`text-ink-500`) à orange (`text-status-warning-fg`, même
  token que le point "en attente"/l'icône à cheval) ; séparateur `:` remplacé par `-` ; le nombre de
  jours transmis (avant le `/`) passe en gras (`font-bold not-italic`), le total après `/` reste en
  poids normal. Vérifié programmatiquement (`getComputedStyle`) : couleur `rgb(199, 119, 0)`
  (`#c77700`), `font-weight: 700` sur "4 j" — rendu "Transmis paie le 25/08/26 - **4 j**/7 j".
- **`CongesPaiePage`** (tableaux "Générer l'export") : le `title` (tooltip au survol) sur l'icône
  ronde orange ET sur la pastille de date elle-même passe de la longue description initiale à
  "Transmission partielle" (court, cohérent entre les deux éléments) — vérifié en DOM, les deux
  `[title="Transmission partielle"]` présents sur les congés à cheval (bouton de date + pastille
  icône).
- `tsc`/`eslint`/`npm run build` clean.

**Repasse technique Transmissions paie (25/08/2026)** : Vincent a demandé une "grosse repasse
technique" sur Accueil/Quels congés transmettre/Générer l'export après la série de retouches UI —
relecture + correction au fil de l'eau (mode choisi explicitement).

**Bug trouvé en premier, signalé par Vincent avant même la fin de la relecture** : "l'export CSV de
générer l'export il est incomplet on doit retrouver les 3 tableaux" — conséquence directe de
l'exclusion du repêchage/des corrections hors du récap collaborateur × type (25/08/2026, plus tôt,
pour ne pas les compter deux fois à l'écran) : `exporter()` ne générait le CSV qu'à partir de ce
récap (`lignes`), perdant le repêchage et les corrections au passage.

- Nouvelle fonction `fusionnerLignes(...groupes: LigneCollab[][])` (`CongesPaiePage.tsx`) — combine
  plusieurs `LigneCollab[]` par collaborateur × type (somme des jours, concaténation des dates).
  `exporter()` appelle désormais `genererCsv(fusionnerLignes(lignes, lignesRepechage,
lignesCorrections))` — le CSV redevient le reflet complet des 3 tableaux, cohérent avec ce que
  `Transmettre` envoie réellement.
- `genererCsv` : `c.jours > 0` → `c.jours !== 0` (une correction pure, cellule 100% "annulé", a un
  total négatif — l'ancien seuil `> 0` l'aurait affichée à "0") ; le filtre des dates listées entre
  parenthèses passe de `statut !== "annulé" && statut !== "refusé"` à `statut !== "refusé"` seul (les
  demandes "annulé" n'apparaissent QUE dans les cellules de corrections, où leur date doit rester
  visible — l'ancien filtre les aurait toutes masquées).
- Vérifié en interceptant `URL.createObjectURL` en navigateur (JS) : Salarie Test → "11 j (...,
  16/07 au 17/07/26)" = 13 j (période) − 2 j (correction), toutes les dates des 3 tableaux listées ;
  Olivier Test → "0,5 j (30/07/26)" (repêchage, absent du récap période) ; Delphine → "1 j
  (31/08/26)" (date déjà bornée à la période, cohérent avec l'affichage écran). `tsc`/`eslint`/
  `npm run build` clean.

**Suite de la repasse technique — refetch après transmission + statut sur la liste (25/08/2026)** :
au-delà du bug CSV (ci-dessus), la relecture systématique d'Accueil/Quels congés transmettre/Générer
l'export a fait remonter deux autres points, corrigés dans la foulée.

- **Bug réel — pas de refetch après "Transmettre"** : une fois une période transmise avec succès
  (`GenererExport.transmettre()`), `onTransmis` (= `rafraichirExport`, côté `TransmissionsPaiePage`)
  ne rafraîchissait QUE l'état `exportPaie` du parent (pour le bandeau sticky) — rien ne redéclenchait
  le fetch interne de `CongesPaiePage` (`useCongesConsommes`), qui ne dépend que de
  `[debut, fin, sourceTransmission, version]`, tous invariants ici. Résultat : les 3 tableaux et le
  feed du panneau de détail restaient figés sur l'état "avant transmission" tant que la page n'était
  pas rechargée. Corrigé en donnant à `<CongesPaiePage>` une `key={exportPaie ? exportPaie.id :
"brouillon"}` — le composant remonte (donc refetch tout) dès que `exportPaie` passe de `null` à un
  id réel. Vérifié par lecture du flux de données (`tsc`/`eslint`/`npm run build` clean) — non testé
  en cliquant réellement sur "Confirmer" pour ne pas créer un export réel sur la période d'août en
  cours de test.
- **Accueil sans statut de transmission** : `ListeTransmissionsPaiePage.tsx` (liste
  `/suivre/transmissions-paie`) affichait toutes les périodes de la même façon, sans distinguer
  celles déjà transmises — son propre commentaire admettait "pas encore de statut transmis/vérifié
  affiché" alors que `exports_paie` porte cette info depuis le 24/08/2026. Ajout d'un badge vert
  "Transmis le JJ/MM/AAAA" par ligne (mois en cours + les 12 archives), alimenté par une nouvelle
  fonction groupée `fetchExportsPaie(periodes)` (`exportsPaie.repository.ts`, un seul aller-retour
  `.in("periode_debut", ...)` plutôt que 13 requêtes individuelles). Vérifié en navigateur : "Juillet
  2026" (transmis via SQL plus tôt dans la session) affiche "Transmis le 30/07/2026" avec l'icône
  `Send`, les autres mois n'affichent rien.
- **Nettoyage de commentaires périmés** : sous-titre "Récap congé + génération de l'export" → "Quels
  congés transmettre + génération de l'export" (nom d'onglet à jour) ; doc de `CongesPaiePage`
  (référençait encore l'ancien écran autonome "Export paie") ; doc de `previsionTransmission`
  (`DetailCongePanel`, gardait l'ancien format ":" au lieu du "-"/gras actuel).

**Refonte du modèle solde théorique/réel — décision actée, implémentation pas commencée (27/08/2026)** :
discussion déclenchée par un chiffre jugé "pas logique" par Vincent sur "Vérifier les fiches de paie"
(Delphine : mois précédent 62, mois en cours 47, mouvement -1 — l'écart ne collait pas). Investigation :
des congés de septembre, validés courant août, avaient fait bouger le solde théorique/réel calculé en
direct par `soldes.repository.ts`, alors qu'ils n'avaient encore rien à voir avec ce qui avait été
transmis en paie sur la période. Le modèle actuel confond deux besoins différents avec un seul niveau
de distinction (validé vs en attente), sans jamais prendre en compte la transmission paie elle-même.

**Nouveau modèle à 2 niveaux, acté avec Vincent** :

- **Solde théorique** = dernier solde réel vérifié − tous les congés à venir, **validés ou en
  attente confondus** (même traitement pour les deux, plus de distinction entre les deux). Répond à
  la question du collaborateur : "combien il me reste à poser ?". C'est le solde affiché aujourd'hui
  sur les cards Soldes d'Accueil et par défaut sur "Suivre mon solde".
- **Solde réel** = solde ancré sur ce qui a été **effectivement transmis en paie**
  (`export_paie_lignes`), pas sur le statut `validee` d'une demande ni sur une date calendaire de
  congé. Répond à la question de Delphine : "est-ce que ce qui est sur la fiche de paie du comptable
  est juste ?". **C'est ce solde réel qui sert de référentiel à toute la gestion de la transmission
  paie** (Quels congés transmettre / Générer l'export / Vérifier les fiches de paie) — Vincent l'a
  confirmé explicitement.

**Implémenté et vérifié (27/08/2026)** : nouvelle fonction `sommeTransmis` (`lib/data/
soldes.repository.ts`) qui somme les `export_paie_lignes.jours_inclus` déjà transmis (au lieu de
rejouer le statut `validee`) ; `fetchSoldes`/`fetchHistoriqueCp`/`fetchHistoriqueRtt` restructurées
pour dériver `valeur` (réel) du transmis et `valeurApresAttente` (théorique) — formule inchangée —
d'un calcul local dédié (ne dépend plus de `valeur`). Plafond de pose (`PoserDemandeModal.tsx`,
`PoserCongePourCollaborateurModal.tsx`) basculé de `.valeur` à `.valeurApresAttente` (le réel, désormais
en retard sur la transmission, aurait laissé poser trop de jours). Copie FAQ (`FaqCard.tsx`) et
commentaires (`lib/types.ts`, doc de `fetchComparaisonSoldes`) mis à jour. `tsc`/`eslint`/`npm run
build` clean.

**Vérifié en navigateur, le cas Delphine (62→47, mouvement -1) est résolu** : sur "Vérifier les fiches
de paie" (Août 2026), Delphine affiche désormais mois précédent 62j → mois en cours 61j, mouvement -1j
— les 3 valeurs reconcilient enfin (62 + (-1) = 61), au lieu de l'incohérence 62→47/-1 d'avant. Confirmé
aussi que le solde théorique (Dashboard Accueil, 45j pour Delphine) diverge maintenant correctement du
réel (62j sur Suivre les soldes) : ses congés de septembre déjà validés mais pas encore transmis
réduisent le théorique sans toucher le réel — exactement le comportement voulu.

**Bug trouvé et corrigé dans la foulée (27/08/2026)** : Vincent a signalé que la popin "Suivre mon
solde" (`fetchHistoriqueCp`/`fetchHistoriqueRtt`) affichait un théorique incohérent avec la card
Accueil — 60j dans la popin contre 45j sur la card, pour Delphine. Cause : ces deux fonctions
re-dérivent indépendamment `soldeActuel`/`soldeTheorique` (pas de réutilisation de `fetchSoldes`), et
mon premier passage avait fait démarrer `cumulTheorique` depuis `cumul` (= le nouveau "réel", basé sur
les lignes transmises) au lieu de repartir d'une base validée indépendante — le théorique ne retirait
donc plus les jours validés-mais-pas-encore-transmis, seulement les jours transmis + en attente.
Corrigé en calculant `cumulTheorique` depuis une base dédiée (`soldeDepart/baseRtt − consommation
validée totale (`sommeJours`) + ajustements`), indépendante de `cumul`. Revérifié en navigateur : la
popin de Delphine affiche maintenant Théorique 45j (identique à la card) et Réel 62j (identique à
"Suivre les soldes"/"Vérifier les fiches de paie"). `tsc`/`eslint`/`npm run build` clean.

**Deux bugs supplémentaires trouvés et corrigés (27/08/2026)**, remontés par Vincent qui a pointé que
l'addition ne tombait pas juste dans la popin ("Solde N-1 62j, -1j, -1j" mais "Solde actuel 45j") :

1. **Mauvaise colonne de gating côté transmission** — `sommeTransmis`/`fetchLignesTransmises`
   filtraient sur `exports_paie.periode_fin <= dateReference` : un export généré EN COURS de période
   (ex. le 26/08 pour la période du 01/08 au 31/08) n'était compté qu'à partir du 31/08, jamais avant —
   donc "aujourd'hui" (27/08), le réel de Delphine ignorait encore la transmission du 26/08. Corrigé en
   filtrant sur `exports_paie.genere_le` (le moment réel de la transmission) plutôt que la fin de la
   période couverte, avec borne de fin de journée (`T23:59:59.999Z`, même motif que le filtre
   `ajustements_solde.created_at` existant) pour ne pas exclure un export généré plus tôt le jour même.
2. **Popin "Suivre mon solde" incohérente en mode Théorique** — `fetchHistoriqueCp`/`fetchHistoriqueRtt`
   n'affichaient, en mode théorique, que les demandes EN ATTENTE (`historique.enAttente`) en plus des
   mouvements réels (transmis) — mais `soldeTheorique` retire aussi les demandes déjà VALIDÉES mais pas
   encore transmises, jamais montrées comme ligne. Résultat : la liste affichée (-1j, -1j) ne
   totalisait pas le solde affiché en bas (45j), écart de 15j invisible. Corrigé en ajoutant un nouveau
   champ `HistoriqueSolde.mouvementsTheorique` (toutes les demandes validées, transmises ou non) que la
   popin utilise à la place de `mois` quand le mode "Théorique" est sélectionné — les lignes
   reconcilient maintenant exactement avec le total affiché. CPA (hors scope) n'a pas ce champ, la popin
   retombe sur `mois` dans ce cas (comportement inchangé pour CPA).

Revérifié en navigateur : popin de Delphine en Théorique liste 62→52,5→52→47→46→45 (reconcilie avec
"45j" affiché) ; en Réel, 62→61j (reflète la transmission du 26/08, avant même la fin de période).
"Vérifier les fiches de paie" (Août) toujours cohérent après ce correctif (Delphine 62→61/-1j, Olivier
62→61,5/-0,5j, Salarie Test 47→36/-11j). `tsc`/`eslint`/`npm run build` clean.

**Confirmation de règle — acquisitions RTT/CPA créditées au 1er du mois suivant (27/08/2026)** :
Vincent a confirmé la règle métier ("0,25j de RTT de juin sont crédités le 1er juillet") en observant
qu'un solde initial daté du 01/06/26 (Delphine) ne fait apparaître aucune "Acquisition juin" — comportement
déjà correct, pas un bug : `resolverPointDepartAccrual` (`soldes.repository.ts:224`) fixe le point de
départ de l'accrual à `premierJourMoisSuivant(dateReference)`, donc la première acquisition affichée
("Acquisition juillet") EST le crédit de juin — un seul mouvement, pas un décalage en deux temps.
Confirmé aussi que le CP du 15/01/27 d'Olivier (signalé comme "manquant" sur sa page d'accueil) existe
et s'affiche bien — seulement sur l'onglet "Juin 26 → Mai 27" du calendrier, pas sur l'onglet "2026" par
défaut (qui ne couvre que l'année calendaire en cours) — comportement des onglets existant, pas un bug,
laissé tel quel (Vincent n'a pas demandé de changement).

**"Soldes actuels" (solde initial) — sélecteur de mois au lieu d'une date (27/08/2026)** : le formulaire
laissait saisir n'importe quel jour du mois, alors que le moteur de solde ne raisonne qu'en mois entiers
(report CP, accrual RTT/CPA au 1er du mois suivant) — un jour précis n'avait aucun sens et pouvait laisser
croire à une granularité que rien ne respecte. Remplacé par `<input type="month">` (stocké au 1er du mois
choisi) aux deux endroits où le champ existe (`ModalModifierSoldeInitial` et la section "Soldes actuels"
du formulaire de création, `components/parametrer/UtilisateurFichePage.tsx`), avec un texte de guidage
explicite sous le champ : "Le solde saisi correspond au solde constaté à la fin du mois précédent (ex.
juillet 2026 = solde au 30 juin 2026)". Vérifié en navigateur sur la fiche d'Olivier Test : le sélecteur
de mois s'affiche et se remplit correctement. `tsc`/`eslint` clean.

**"Suivre les soldes" — popin par défaut remise en cohérence avec le tableau (27/08/2026)** : Vincent a
signalé que "dans le tableau on affiche les soldes théoriques" — en fait le tableau affiche bien `.valeur`
(réel, ex. Delphine CP 29j), mais la popin `SoldeDetailPanel` ouverte au clic sur une pill démarrait sur
"Théorique" (`modeParDefaut="theorique"`, décision du 24/08/2026, antérieure à la refonte du modèle) —
un chiffre différent (19,5j pour Delphine) s'affichait donc silencieusement à l'ouverture, sans lien
visible avec la valeur du tableau. Remis sur `modeParDefaut="reel"` dans `SuivreSoldesPage.tsx` (seul
l'usage manager change ; Accueil/`Dashboard2Page`, vue salarié, reste sur "théorique", toujours pertinent
pour "combien il me reste à poser"). Vérifié en navigateur : popin de Delphine ouvre maintenant sur
Réel 29j, identique au tableau. `tsc`/`eslint` clean.

**Correction du correctif précédent — sélecteur réel/théorique ajouté au tableau (27/08/2026)** :
Vincent a précisé juste après que c'est l'inverse qu'il voulait — "dans le tableau par défaut on
affiche les soldes théoriques" : pas juste rebasculer la popin sur réel pour matcher un tableau figé
sur réel, mais ajouter un vrai sélecteur réel/théorique **au tableau lui-même** (par défaut théorique).
Fait : nouveau `SelectFiltrePill` "Solde théorique"/"Solde réel" à côté du filtre collaborateur
(`SuivreSoldesPage.tsx`), un seul état `mode` partagé qui pilote l'affichage des 3 colonnes CP/RTT/CPA,
le tri, l'export CSV, et le `modeParDefaut` de la popin `SoldeDetailPanel` ouverte au clic — plus de
risque d'incohérence entre le tableau et la popin, quel que soit le mode choisi. `ModeSolde` exporté
depuis `SoldeDetailPanel.tsx` pour être réutilisé. Vérifié en navigateur : bascule théorique ↔ réel
change bien les 3 colonnes (ex. Delphine CP 13j théorique / 29j réel), et la popin ouverte dans chaque
mode affiche le même chiffre que le tableau. `tsc`/`eslint`/`npm run build` clean.

**Itération sur la forme du contrôle (27/08/2026)** : deux ajustements de style demandés juste après —
(1) "tu me le sors du tableau et tu le passe en toggle" : `SelectFiltrePill` retiré de la ligne de
filtres du tableau, remplacé par un vrai switch binaire (piste + poignée, pas un `<select>`) placé au
niveau du titre de page ; (2) "sous le titre et en un peu plus petit" : repositionné sur sa propre
ligne sous le H1 (au lieu d'aligné à droite dessus) et réduit (piste `h-5 w-9`/poignée `h-4 w-4` au lieu
de `h-6 w-11`/`h-5 w-5`, texte `text-xs` au lieu de `text-sm`). Pas de primitive `Toggle`/`Switch`
partagée dans `components/ui/` pour l'instant — construit directement dans `SuivreSoldesPage.tsx` ; à
extraire si un futur écran a besoin du même composant. Revérifié en navigateur : bascule fonctionne,
`tsc`/`eslint`/`npm run build` clean.

**"Vérifier les fiches de paie" — libellé "Soldes réels" (27/08/2026)** : titre de la section
renommé de "Soldes" à "Soldes réels" (`VerifierFichesPaiePage.tsx`) pour lever toute ambiguïté — ce
tableau montre bien le réel (ancré transmission), pas le théorique, ce que le nom générique
"Soldes" ne précisait pas. Changement de libellé seul, vérifié en navigateur (Delphine 30→29/-1j,
Olivier 62→61,5/-0,5j, Salarie Test 47→36/-11j, cohérent). `tsc`/`eslint` clean.

**"Vérifier les fiches de paie" — colonnes nommées par le mois réel (27/08/2026)** : "Mois précédent"/
"Mois en cours" remplacés par "Solde juillet"/"Solde août" (noms dérivés dynamiquement de
`periode.debut`, `nomMois`/`moisPrecedentIso` ajoutés à `VerifierFichesPaiePage.tsx`). Vérifié en
navigateur : colonnes "SOLDE JUILLET"/"SOLDE AOÛT" pour la période Août 2026, valeurs inchangées et
toujours cohérentes. `tsc`/`eslint` clean.

**"Vérifier les fiches de paie" — panneau latéral "jours du mouvement" (27/08/2026, demande explicite,
"on va tenter un truc")** : le tableau "Soldes réels" est resserré (`min-w-[480px]`, était `640px`) et
passe en grille 2 colonnes (`xl:grid-cols-[minmax(0,560px)_24rem]`, uniquement quand un mouvement est
sélectionné) dès qu'on clique sur une valeur "Mouvement" (devenue un bouton soulignée cliquable, avant
texte brut). Le panneau latéral (`PanelJoursMouvement`) liste les jours `export_paie_lignes` de cet
export pour ce collaborateur/type précis — **aucune nouvelle donnée chargée** : simple filtre sur
`collaborateurs` (déjà fetché par `fetchCheckFichesPaie` pour le contrôle ligne par ligne existant plus
bas). Cliquer un jour dans cette liste ouvre `DetailCongePanel` ("suivi de congé") en ligne, juste en
dessous — la `demande` du filtre est déjà un `DemandeEquipe` complet, pas de fetch supplémentaire
nécessaire pour ça non plus. Vérifié en navigateur (via clic direct sur le bouton, l'inspection DOM a
montré un délai de montage du bouton après le changement d'onglet — pas un bug, juste un besoin
d'attendre le fetch de `comparaisons`) : clic sur "-1 j" (Delphine, CP) ouvre le panneau avec la ligne
"31 août → 11 sept. 2026, -1j", clic sur cette ligne ouvre bien `DetailCongePanel`. `tsc`/`eslint`/
`npm run build` clean.

**Duplication en onglet séparé pour itérer (27/08/2026)** : Vincent veut retravailler l'UI et la
logique globale de "Vérifier les fiches de paie" sans risquer de casser la version utilisée pour la
vraie vérification de paie — `VerifierFichesPaiePage.tsx` dupliqué à l'identique dans
`VerifierFichesPaiePage2.tsx` (export renommé `VerifierFichesPaiePage2`), câblé sur un **4e onglet**
"Vérifier les fiches de paie 2" ajouté dans `TransmissionsPaiePage.tsx` (`Onglet` type +
`onglets`/rendu), à côté de l'original — pas un remplacement silencieux (Vincent l'a explicitement
demandé après un premier essai de bascule directe). L'original reste inchangé et branché sur son
propre onglet. Vérifié en navigateur : les deux onglets coexistent, "Vérifier les fiches de paie 2"
affiche le même contenu (Soldes réels + panneau latéral) que l'original. `tsc`/`eslint`/`npm run build`
clean. Toute itération à venir se fait sur `VerifierFichesPaiePage2.tsx` uniquement — voir ce fichier
pour le détail au fur et à mesure des changements.

**Itérations UI supplémentaires sur `VerifierFichesPaiePage2.tsx` (27/08/2026, "on va bosser sur l'UI
du truc et la logique globale")** — chaîne de petits ajustements demandés au fil de l'eau, tous vérifiés
en navigateur :

- Colonnes "Solde N-1"/"Solde N"/"Mouvement" plafonnées à `150px` chacune (`minmax(0,150px)`), colonne
  "Type" resserrée à `4.5rem` (fixe, pas `auto` — chaque ligne est sa propre grille CSS, `auto` aurait
  donné une largeur différente par ligne selon CP/RTT/CPA).
- Card et en-tête de colonnes (sorti des cards, affiché une fois sur le fond de page) calés sur la
  largeur du contenu (`w-fit`), plus d'étirement à 900px.
- Typo "Solde N-1" alignée sur celle de la pill "Solde N" (`text-xs font-bold` de `TypeBadge`), puis
  agrandie (`text-sm`) sur demande.
- **Correction de fond** (pas juste du style) : "Mouvement" recalculé en delta (`moisEnCours −
moisPrecedent`) plutôt que via `fetchMouvementsExport` — ce dernier ne somme que les
  `export_paie_lignes` transmises, sans les acquisitions RTT/CPA du mois ("les mouvements totalisent
  les acquisitions et les consommés", Vincent). Résultat concret : RTT de Delphine passe de "0 j" à
  "+0,25 j".
- Nom/prénom du collaborateur passés en `text-xs` (calé sur la typo des cards "Congés consommés" plus
  bas), puis en `text-base` (16px) sur demande explicite suivante.
- **Nouvelle prop `pleineLargeur` sur `DetailCongePanel`** (`DetailCongePanel.tsx`, changement partagé
  — pas cantonné à la V2) : sans elle, le composant s'impose `xl:sticky xl:w-64 xl:shrink-0`, pensé
  pour un docking pleine page (`SoldeDetailPanel`) — incohérent une fois affiché en ligne dans le
  panneau "jours du mouvement" déjà étroit (`PanelJoursMouvement`). `pleineLargeur` neutralise juste
  ça, sans toucher le bandeau coloré (contrairement à `masquerBandeau`/`masquerTypeBadgeBandeau`, qui
  changent aussi son style) — changement additif, aucun appelant existant impacté.

**"Jours du mouvement" — refonte reprenant "Suivre mon solde" (27/08/2026, demande explicite)** :
`PanelJoursMouvement` passe d'une liste plate à un tableau ÉVÉNEMENT/JOURS repris de
`SoldeDetailPanel.tsx`, adapté à un seul mois — **pas de colonne SOLDE** (demande explicite, pas de
sens ici où on ne montre qu'un mois isolé). Ligne "Solde {mois précédent}" en tête (pill pleine couleur,
valeur = `categorie.moisPrecedent`). Jours transmis en pill contour + point vert (style repris de
`SoldeDetailPanel`), cliquables → `DetailCongePanel` en ligne (`pleineLargeur`). **Acquisition RTT/CPA
du mois** ajoutée comme "événement" à part (pill pleine + icône `Plus`, même style que
`SoldeDetailPanel`) — pas de ligne dédiée dans `export_paie_lignes` pour ça, déduite par résidu
(`mouvementTotal − somme des jours de ligne affichés`, `mouvementTotal = moisEnCours − moisPrecedent`,
déjà calculé pour l'affichage de "Mouvement"). Libellé date des pills via `formatPeriodePillNumerique`
(convention existante, pas de date ISO brute) ; pas de rappel du type dans le libellé (le panneau est
déjà scopé à un seul type via son bandeau). Vérifié en navigateur : Delphine RTT (+0,25j, aucun jour
transmis) affiche "Acquisition août 2026 +0,25j" seule ; Delphine CP (-1j) affiche la ligne "31/08 au
11/09/26 -9,5j" (jour réel transmis, aucune acquisition CP — cohérent, le CP n'a pas d'accrual mensuel).
`tsc`/`eslint`/`npm run build` clean.

**Ce qui disparaît** : l'actuel "solde réel" de `soldes.repository.ts` (capital − tout ce qui est
`validee`, peu importe la date du congé ou si c'est transmis) n'est **plus une valeur utile en soi** —
ni le collaborateur (qui a besoin du théorique) ni Delphine (qui a besoin du réel ancré paie) ne s'en
servent. Décision : le supprimer plutôt que le garder comme 3e valeur cachée, pas de rétro-compatibilité
à préserver dessus.

**Impact code attendu (pas encore implémenté)** : c'est un vrai changement de calcul, pas un
renommage — le "réel" doit désormais se dériver de `export_paie_lignes` (cumul de ce qui a été
transmis) au lieu du statut `validee` des `demandes_conges`. Touche `soldes.repository.ts` (moteur de
calcul), et potentiellement `exportsPaie.repository.ts`/`VerifierFichesPaiePage.tsx` (le
`fetchComparaisonSoldes`/`fetchMouvementsExport` construits le 25/08 reposaient sur l'hypothèse — dont
on sait maintenant qu'elle était fausse — que le "mouvement" de l'export doit _reconcilier_ un solde
théorique recalculé en direct ; avec le nouveau modèle, le réel EST directement le cumul transmis, plus
besoin de reconcilier deux calculs indépendants). Périmètre exact et plan de bascule à définir en
implémentation — voir `questions.md` pour le point resté ouvert et `Backlog.md` pour le chantier en
pause qui doit reprendre là-dessus.

**Statut/commentaire des demandes — deux règles resserrées (28/08/2026)** : (1) plus de régularisation
possible une fois un congé refusé ou annulé, pour tous les profils — le bloc "Régularisation" de
`DetailCongePanel.tsx` (qui permettait "Restaurer" un congé annulé, réutilisant `onValider`) ne
s'affiche désormais que pour `statut === "validé"` (ancienne condition : `"validé" || "annulé"`) ;
l'état `annulé` devient un vrai statut terminal, sans action. (2) le commentaire devient obligatoire
pour "Annuler cette demande" quand la demande est `validée` (comportement déjà en place pour la
régularisation "Signaler comme non pris", désormais harmonisé) — reste facultatif pour une demande
"en attente". `tsc`/`eslint`/`prettier` clean.

**Suppression de la granularité transmis/en_paye/écart sur `export_paie_lignes` (28/08/2026,
"je me demande si on a besoin d'avoir deux statuts transmis et pris en compte")** : en creusant,
confirmé que cette distinction n'a jamais été fonctionnelle — `validerCheckPaie` (la fonction censée
faire passer une ligne de `transmis` à `en_paye`) n'avait aucun appelant, le bouton "Valider" de
"Vérifier les fiches de paie" étant câblé à vide depuis sa conception (discussion restée en pause).
Décision : tout retirer plutôt que garder un statut mort. Colonnes `statut`/`motif_ecart`/
`verifie_le`/`verifie_par` supprimées d'`export_paie_lignes` (migration fournie à Vincent, exécutée),
type `statut_transmission` supprimé, policy RLS `"export_paie_lignes: manager et admin mettent à
jour le statut"` (devenue sans objet) supprimée. Côté code : `StatutTransmission` retiré de
`lib/types.ts` (`LigneExportPaie` perd `statut`/`motifEcart`/`verifieLe`), `validerCheckPaie` supprimé
de `exportsPaie.repository.ts`, le feed de `DetailCongePanel.tsx` n'affiche plus qu'une entrée
"Transmis"/"Transmis (retro)" (fini la distinction "En paye"/"Écart signalé" en 2e ligne), et le badge
"Paie" de `HistoriqueTable.tsx` simplifié à Transmis (✓)/— (icône `Check` ajoutée, `TriangleAlert`
retiré). Une ligne dans `export_paie_lignes` = congé transmis, point — plus de sous-état. Avant cette
suppression, Vincent a fait vider `exports_paie`/`export_paie_lignes` (`delete from exports_paie`,
cascade) pour repartir d'un jeu de données propre et refaire l'exercice de transmission lui-même.
`tsc`/`eslint`/`prettier`/`npm run build` clean à chaque étape.

**Annulation par l'admin d'un congé déjà transmis en paie (28/08/2026, "on va s'intéresser à la
gestion des annulations des congés déjà passés en paye")** : cas resté bloqué jusqu'ici — même
l'admin ne pouvait pas annuler un congé validé une fois `export_paie_lignes` non vide (mention "Passé
en paie : contactez l'administrateur..." affichée à tout le monde, y compris l'admin). En creusant,
découverte que le mécanisme de correction existe déjà et est branché : `genererExportPaie`
(`exportsPaie.repository.ts`) détecte automatiquement, au prochain "Transmettre", toute demande
`annulée` dont le solde de transmission est positif, et génère une ligne négative de correction — ce
mécanisme a été construit pour la régularisation manager ("Signaler comme non pris" après
transmission), mais ne dépend que du statut `annulé`, peu importe qui l'a mis. Donc : juste débloquer
l'UI pour l'admin, sans rien construire de neuf côté génération. Nouveau prop
`peutAnnulerDejaTransmis` (opt-in, admin uniquement) sur `DetailCongePanel.tsx` — étend
`onRetirer`/le commentaire obligatoire au cas `dejaTransmis`, ajoute une note "Déjà transmis en
paie : une correction sera envoyée automatiquement au prochain export." dans le bloc ouvert. Câblé à
`estAdmin` dans `SuivreDemandesPage.tsx`, `SoldeDetailPanel.tsx`/`SuivreSoldesPage2.tsx` (via une
nouvelle prop traversante) et `TransmissionsPaiePage.tsx`. RLS inchangée (la policy large
`"demandes: admin gère tout"` couvrait déjà ce cas). `tsc`/`eslint`/`prettier`/`npm run build` clean.

**Suppression de la ligne "prévisionnelle" du feed (28/08/2026)** : en testant le rattrapage de
juillet, Vincent relève que la ligne "Transmis paie le {jj/mm/AA} - Xj/Yj" du feed de
`DetailCongePanel` (ajoutée le 25/08, uniquement sur "Quels congés transmettre"/"Générer l'export")
affiche la date du jour réel (28/08) plutôt que la période traitée (juillet) — comportement voulu à
l'origine (`genererExportPaie` horodate bien l'export avec `now()`, pas avec la période), mais jugé
trompeur à l'usage pour un rattrapage de backlog. Décision : la retirer entièrement plutôt que
l'ajuster. Prop `previsionTransmission` retirée de `DetailCongePanel.tsx` (interface, destructure,
bloc de rendu, champ `previsionnel` du feed et son style pointillé), et son câblage retiré de
`TransmissionsPaiePage.tsx`/`CongesPaiePage.tsx`. Le calcul sous-jacent
(`calculerJoursATransmettreMaintenant`/`joursATransmettreParId`) reste en place, toujours utilisé
pour la colonne Durée "X/Y j". `tsc`/`eslint`/`prettier`/`npm run build` clean.

**Refonte de "Quels congés transmettre" (28/08/2026)** — plusieurs chantiers enchaînés dans la même
session :

- **Décision/Régularisation retirées de cet écran** ("on va supprimer les blocs régulation de cette
  vue et décision pour le remplacer par le bloc qui permet de supprimer un congé") : composant
  `CarteDecisionRapide` (Valider/Refuser/Pending, construit le 25/08) supprimé, ainsi que le bloc
  Régularisation intégré (`onRegulariser` retiré du câblage) — remplacés par `onRetirer` ("Annuler
  cette demande"/"Annuler ce congé" ici, voir wording plus bas) avec `peutAnnulerDejaTransmis={estAdmin}`
  systématique. Fonctions `valider`/`refuser`/`regulariser`/`annulerValidation` (+ le toast d'annulation
  de validation associé) devenues mortes, supprimées. Cohérent avec la règle actée le 28/08 pour
  "Suivre les demandes"/"Suivre les soldes 2" : admin ne décide plus jamais, seulement annuler.
- **Tri par collaborateur puis type** ("Pour chaque section... organiser : Collaborateur / CP / RTT /
  CSS / CPA / puis les autres") : nouvelle fonction `trierParCollaborateurPuisType` (tri stable,
  s'appuie sur le regroupement par collaborateur déjà fait par `HistoriqueTable` via
  `triParDefaut="collaborateur"`) appliquée aux 3 tableaux ("Congés consommés sur la période",
  "...des périodes précédentes", "...passés en paye mais annulés").
- **Refonte du format CSV** ("Export congés {Mois}" + période, puis un bloc par collaborateur —
  liste des CP, liste des RTT, etc. — par section, "Régularisations" gardant des colonnes dédiées) :
  nouveau format en sections + blocs par collaborateur (une ligne "Nom", puis une ligne par type
  effectivement consommé — plus de ligne "0"), remplace l'ancienne grille fusionnée
  collaborateur × type. Décisions actées via questions posées : titre sur 2 lignes ("Export congés
  {mois année}" / "Période de prise en compte : jj/mm/aaaa - jj/mm/aaaa"), Régularisations en
  colonnes dédiées (Collaborateur/Type/Date/Jours/Motif) plutôt qu'en blocs.
- **Wording** : lien/titre "Annuler cette demande" → "Annuler ce congé" sur cet écran uniquement
  (nouveau prop `libelleRetirer` sur `DetailCongePanel`, défaut inchangé partout ailleurs) ; texte
  "Ce congé n'a pas été pris par le collaborateur" ajouté entre le titre et le commentaire (nouveau
  prop `texteRetirer`, opt-in) ; modale de confirmation de transmission reformulée en "Transmettre ces
  données" / "Confirmez-vous que vous allez envoyer ces données à la paie ? L'historique sera
  consultable dans Apidays."
- `tsc`/`eslint`/`prettier`/`npm run build` clean à chaque étape.

**Transmission directe + suppression de l'onglet "Générer l'export" (28/08/2026)** : Vincent doutait
depuis un moment de l'utilité de cet onglet ("juste une mise en page différente de ce qui se passe
ici") — décision actée en 2 temps. D'abord, le bouton "Valider et générer l'export" de "Quels congés
transmettre" transmet désormais directement (au lieu de juste changer d'onglet) : modale de
confirmation forte (reprise de l'ancien "Générer l'export"), `genererExportPaie(periode)`, gel de
l'écran une fois transmis — sélecteurs Du/Au désactivés, cards congé en lecture seule (`onRetirer`
non câblé), bandeau "Transmis le {date} à {heure}" sous les onglets (`formatDateHeureAction`,
finalement scopé à cet onglet seulement, pas "Vérifier les fiches de paie"), colonne "Paie" avec coche
ajoutée aux 3 tableaux (`lignesTransmissionParDemande`), feed de `DetailCongePanel` enrichi d'un "par
{prénom}" sur l'entrée "Transmis le" (nouveau champ `genereParNom` sur `LigneExportPaie`, alimenté par
un join `export_paie_lignes → exports_paie → utilisateurs(prenom)` dans `fetchCheckFichesPaie`/
`fetchLignesTransmissionParDemande`). Ensuite, l'onglet "Générer l'export" (`GenererExport`) est
supprimé entièrement, ainsi que `components/suivre/CongesPaiePage.tsx` (devenu orphelin, plus aucun
appelant) — la génération CSV qu'il portait via `ref`/`useImperativeHandle` est portée directement
dans `TransmissionsPaiePage.tsx` (types/fonctions `LigneCollab`/`grouperParCollaborateur`/
`genererCsv`/... copiés depuis `CongesPaiePage.tsx`, `codeRecap`/`ordreType`/
`trierParCollaborateurPuisType` généralisés de `CongeATransmettre` à `DemandeEquipe` pour rester
utilisables sur les deux sources de données), le lien "Exporter (CSV)" rejoint le bouton "Valider et
générer l'export" dans le même bandeau sticky. `TransmissionsPaiePage` ne garde plus que 2 onglets
("Quels congés transmettre", "Vérifier les fiches de paie 2").

**Bug "plus aucune donnée dans le tableau après la validation" (28/08/2026, signalé en testant)** :
`useCongesATransmettre` liste ce qui RESTE à transmettre — une fois tout envoyé, forcément vide. Le
gel de l'écran (sélecteurs/lecture seule) masquait ce problème sans le résoudre : les 3 tableaux et le
CSV se retrouvaient vides après un "Transmettre" réussi. Correctif : port du mécanisme
`figeParExport` de l'ancien `CongesPaiePage.tsx` — une fois `exportPaie` connu, un nouvel effet
appelle `fetchCheckFichesPaie(exportPaie.id)` et bascule `demandesPourAffichage`
(`demandesFigees`/`joursParDemandeFigee`, signé) à la place du backlog live pour tout le calcul en
aval (bucketing des 3 tableaux par signe plutôt que par statut, `totaux`, colonne Durée via un nouveau
`renderDureeFigee`, CSV via `joursPourCsv`). **Exigence explicite de Vincent en cours de route** ("les
données qu'un export contient doivent être historisées" — exemple : un CP transmis en juillet puis
annulé en août doit rester visible dans les 2 transmissions, juillet ET août) : confirmé que ce
mécanisme la satisfait nativement, `fetchCheckFichesPaie` étant scopé par `export_paie_id`, jamais par
le statut live de la demande — un export figé est immuable. Un bug annexe corrigé dans la foulée :
`grouperParCollaborateur` (utilisé pour le total du CSV) excluait à tort une demande dont le statut
LIVE était passé à "annulé" depuis, même dans une section qui la comptait historiquement comme
positive — nouveau paramètre `ignorerStatutLive` (activé quand `estTransmis`) pour ne plus dépendre du
statut courant une fois l'export figé. `tsc`/`eslint`/`prettier`/`npm run build` clean.

**"Vérifier les fiches de paie 2" — vérification du calcul de solde (28/08/2026)** : Vincent demande
confirmation que les jours transmis via "Quels congés transmettre" sont bien pris en compte dans le
calcul des soldes affichés ici. Confirmé après lecture du code : `fetchSoldes`/`sommeTransmis`
(`soldes.repository.ts`) sont bien ancrés sur `export_paie_lignes`, filtrés par
`exports_paie.genere_le <= dateReference` (date de génération réelle de l'export, pas la période
qu'il couvre) — mécanisme déjà en place depuis le 27/08, `fetchComparaisonSoldes` refetch déjà
automatiquement au changement d'`exportId`. **Effet de bord découvert en testant** : un rattrapage
tardif (congé de juillet transmis le 28/08 en régularisant le backlog) ne compte donc ni dans le solde
de juillet ni avant le 28/08 dans celui d'août — seulement à partir de sa date de génération réelle.
Question posée à Vincent (ancrer sur la période de l'export plutôt que sur `genere_le` ?) — **décision :
garder `genere_le`, ne rien changer** ; cohérent avec le reste de l'app (repêchage/à cheval atterrissent
toujours dans la période où ils sont réellement transmis, jamais réinjectés rétroactivement dans le
passé). Reste un vrai bug d'affichage identifié mais pas corrigé : dans ce cas de figure, le panneau
"jours du mouvement" de `VerifierFichesPaiePage2.tsx` invente une "Acquisition" fantôme
(`acquisition = mouvement − somme des lignes`, résidu de calcul) pour un type qui n'en a pas (CP) —
Vincent a proposé de la corriger plus tard, pas encore fait. Pour tester ce scénario, Vincent a
antidaté manuellement (SQL fourni par l'agent, exécuté par Vincent) le `genere_le` d'un export de test
au 29/07/2026 (dans juillet lui-même, volontairement, pour vérifier l'effet inverse). Item ajouté au
Backlog : "Gestion des jours à cheval : à revoir" (Moyenne, priorité).

**Tiroir "Mon journal" — tentative de bascule vers une entrée par le bas, abandonnée (28/08/2026)** :
sur demande explicite ("on va remplacer la transition droite gauche pour une basse ahaute"),
`ActiviteRecenteFeed.tsx` a été modifié pour ancrer le tiroir en bas de l'écran (`items-end
justify-center`, `max-h-[85vh]`, coins arrondis en haut) avec une nouvelle animation dédiée
`--animate-drawer-in-bottom`/`@keyframes drawer-in-bottom` (`translateY`) ajoutée dans
`globals.css`, en gardant `max-w-sm` (pas plein écran) — confirmé par Vincent après une question de
cadrage. Revenu en arrière presque aussitôt ("on garde comme avant") : wrapper et panneau repassés à
leur état d'origine (`justify-end`, `animate-drawer-in-right`, hauteur pleine), le token et les
keyframes `drawer-in-bottom` supprimés de `globals.css` (n'existent donc plus dans le code).

**"Acquisition" fantôme — diagnostic technique complet (28/08/2026)** : approfondissement de l'item
Backlog identifié le 28/08 plus haut (voir juste au-dessus). Racine confirmée avec précision : dans
`VerifierFichesPaiePage2.tsx:265-266`, `sommeJoursLignes` vient de `fetchCheckFichesPaie(exportId)`
(`exportsPaie.repository.ts:374-377`) — TOUTES les lignes rattachées à cet export précis, y compris
un repêchage d'un mois antérieur transmis tardivement dans cet export — alors que `mouvementTotal`
vient de `fetchSoldes(u.id, finMoisEnCours)`, qui filtre `exports_paie.genere_le <= periode.fin`
(`soldes.repository.ts:472`) : si l'export a été généré après la fin de la période affichée (cas
courant), ses propres lignes tombent hors de ce filtre. Le résidu (`mouvementTotal −
sommeJoursLignes`) invente alors une "Acquisition" pour un type qui n'en a pas (CP). Piste de
correctif documentée dans Backlog.md (filtrer `lignes` sur la période affichée avant de calculer le
résidu) — **pas implémenté, Vincent doit vérifier la logique avant tout correctif** (touche du
calcul de solde).

**Apparition échelonnée des blocs d'écran (28/08/2026, item Backlog "Affichage progressif des
composants")** : nouvelle convention d'entrée de page — classe utilitaire `animate-stagger-in`
(`--animate-stagger-in`/`@keyframes stagger-in` dans `globals.css`, fondu + `translateY` de 14px,
durée 450ms) appliquée aux blocs de premier niveau de chaque page, avec un `animationDelay` inline
croissant par bloc (généralement 0/90/180/270ms) pour créer un effet de cascade au montage plutôt
qu'un rendu en bloc. Réglage de l'intensité en plusieurs passes : 400ms/8px jugé imperceptible par
Vincent, vérifié techniquement correct malgré tout (`getAnimations()` en JS confirme l'animation
appliquée) — la limite venant du round-trip de l'outil de capture d'écran (screenshot toujours pris
après la fin de l'animation, jamais pendant) plutôt qu'un vrai bug ; passage temporaire à 2500ms pour
confirmation visuelle par Vincent en conditions réelles, puis réglage final à 450ms/14px avec délais
resserrés (70-90ms par palier). Déployé sur toutes les pages principales : Accueil (`DashboardPage`,
6 blocs), Historique, Suivre les demandes, Suivre les soldes 2, Suivre le calendrier, Transmissions
paie (shell + les 4 cards de "Quels congés transmettre"), Vérifier les fiches de paie 2, Paramétrer >
Utilisateurs/Congés & RTT/Calendrier. Les panneaux de détail ouverts par clic (`DetailCongePanel`,
`SoldeDetailPanel`...) et les bandeaux sticky de bas de page ne sont volontairement pas animés (pas
de remontage au clic, l'effet de cascade ne concerne que le chargement initial de la page). Vérifié
`tsc`/`eslint`/`prettier`/`npm run build` clean sur l'ensemble des fichiers touchés, testé en
navigateur sur chaque page sans régression visuelle.

**Poursuite de la revue du Backlog (28/08/2026)** : passage complet ligne par ligne sur les items
restants après la session précédente (repris à la ligne "Affichage progressif"). Tranchés/traités :
apparition échelonnée (fait, voir ci-dessus), item "Uniformisation UI des icônes 'à cheval'" renommé
et réécrit en "Gestion des demandes à cheval : clarté de la transmission (UI) et suivi de ces jours"
(priorité relevée à Haute, absorbe l'ancien item séparé "Gestion des jours à cheval" du 28/08, jugé
doublon), "Finir le chantier Vérifier les fiches de paie" marqué traité, "Suite de l'Espace Delphine"
supprimé (obsolète), "Unifier les boutons Exporter" fusionné dans "Uniformisation des éléments UI".
Item "Dépouiller documentation-conges/" jugé caduc et remplacé par un nouveau point priorité Haute :
"Paramétrage des congés" (définition de la semaine de CP, intégration des zones de congés scolaires,
modification de l'intitulé des compteurs RTT) — le cadrage CPI/DJI/RTT imposées détaillé dans
`questions.md` reste comme référence historique mais n'est plus la base de travail directe.

**Revue complète du Backlog + nettoyage technique (28/08/2026)** : après la documentation ci-dessus,
passage exhaustif ligne par ligne sur `Backlog.md` avec Vincent, générant plusieurs correctifs et
suppressions concrets, en plus des mises à jour de statut :

- **`HistoriqueTable.tsx`** : la ligne entière (`<tr>`) devient cliquable dans les deux variantes de
  rendu (groupée par collaborateur avec `rowSpan`, et plate), pas seulement la pastille de dates —
  celle-ci perd son wrapper `<button>` dédié. Audit fait sur toute l'app pour repérer un éventuel
  conflit (deux actions distinctes dans une même ligne) : seuls `SuivreSoldesPage2.tsx`
  (boutons Théorique/Réel) et `CongesRttPage.tsx` (icônes Modifier/Supprimer) laissés inchangés.
- **`HistoriquePage.tsx`** : filtres "Validés non vus"/"Refusés non vus" retirés du menu `Filtre`
  (aucun lien nulle part ne pointait vers ces valeurs — le compteur Accueil censé les déclencher
  n'existe pas) ; le mécanisme `vu`/`marquerVue` sous-jacent reste utilisé par le Journal (Accueil).
- **Composants dashboard orphelins supprimés** : `ActiviteRecenteTable.tsx`, `ActiviteRecenteListe.tsx`,
  `ActiviteRecenteCard.tsx` et la route `app/(app)/preview-orphelins/` (aucun vrai import ailleurs,
  juste des mentions en commentaires) — `ProchainsJoursOffCard.tsx` explicitement conservé (utilisé
  sur Accueil).
- **`SuivreSoldesPage.tsx` (V1) supprimé**, avec sa route `app/(app)/suivre/soldes/` — Vincent a
  tranché de ne garder que `SuivreSoldesPage2.tsx` (`/suivre/soldes2`), qui reste sur son URL/libellé
  "2" pour l'instant (même logique que l'ancien `Dashboard2Page`, voir point suivant) ;
  `components/layout/tabs.ts` mis à jour pour ne plus lister l'onglet "Suivre les soldes" (V1).
- **`Dashboard2Page.tsx` → `DashboardPage.tsx`** : fichier renommé (`git mv`), export renommé
  `Dashboard2Page` → `DashboardPage`, seul vrai import mis à jour (`app/(app)/page.tsx`) ; les
  mentions en commentaire JSDoc dans 12 autres fichiers (`tabs.ts`, `SoldeDetailPanel.tsx`,
  `SuivreCalendrierPage.tsx`, `DemandesAEtudierCard.tsx`, `DetailCongePanel.tsx`,
  `compterTypologies.ts`, `CalendrierCollaborateur.tsx`, `SnippetJourCalendrier.tsx`,
  `ProchainsJoursOffCard.tsx`, `periodeReferenceCp.ts`, `PoserDemandeModal.tsx`,
  `DesignSystemPage.tsx`) mises à jour en masse puis vérifiées une à une.
- **`SideNav.tsx` — passage en `fixed`, sur plusieurs itérations** : bug signalé, "sticky au scroll"
  ne fonctionnait pas — en cause, un `absolute top-0 bottom-0` qui défilait avec la page faute de
  conteneur de scroll interne dans `AppShell`. Remplacé par `fixed inset-0` avec une enveloppe
  `mx-auto max-w-[1180px]` (deux calques `pointer-events-none`, seule la nav elle-même
  `pointer-events-auto`) pour rejouer le centrage perdu par le passage en `fixed`, plus un espaceur
  `w-16 shrink-0` dans le flux flex de `AppShell` pour réserver la largeur du rail replié. Rail
  d'abord ancré sous `HeaderBar` (`top-14`), puis remonté jusqu'à `top: 0` sur demande explicite
  ("faudrait qu'il reste sticky en haut... pour compenser la disparition du header général" —
  Vincent a explicitement refusé de fixer le header lui-même, tentative revertée immédiatement :
  "non pas le header sticky, non !"). `HeaderBar.tsx` reçoit `relative z-50` (pas sticky) pour
  rester visuellement au-dessus du rail (`z-40`) tant que les deux sont à l'écran ensemble ; une fois
  le header défilé hors du viewport, plus rien ne recouvre le haut du rail. Bug de suivi signalé par
  Vincent ("sans scroll, les premiers items de la nav latérale sont masqués par le header") : le
  premier item de nav démarrait dans la zone des 56px recouverte par le header au repos — corrigé en
  passant le padding interne de la nav de `py-6` à `pt-20 pb-6` (80px = 56px header + 24px marge
  d'origine), qui pousse tout le contenu sous le header quelle que soit la position de scroll.
- **Tiroir "Mon journal" (`ActiviteRecenteFeed.tsx`) — recentrage** : le panneau était bien
  positionné dans l'absolu mais aligné sur le bord droit du vrai viewport plutôt que sur le
  conteneur centré `max-w-[1180px]` de l'app (grand vide gris visible entre le contenu et le tiroir
  à 1920px) — corrigé avec le même principe d'enveloppe `mx-auto max-w-[1180px]` que `SideNav`,
  backdrop `fixed inset-0` conservé pour fermer au clic n'importe où hors du panneau.
- Vérifié à chaque étape `tsc`/`eslint`/`prettier`/`npm run build` clean, testé en navigateur
  (multiples redémarrages du serveur dev nécessaires : `rm -rf .next` pendant que le serveur tourne
  corrompt son cache de build — symptôme récurrent cette session, `Module not found`/`ReferenceError`
  sur du code pourtant correct en disque, résolu à chaque fois par `preview_stop` → `rm -rf .next` →
  `preview_start`).

Backlog lui-même mis à jour en continu pendant la revue (dizaines d'items tranchés/fusionnés/
supprimés/renommés — voir `Backlog.md` directement pour l'état détaillé), notamment : "Uniformisation
UI des icônes 'à cheval'" renommé "Gestion des demandes à cheval : clarté de la transmission (UI) et
suivi de ces jours" (priorité relevée à Haute), "Dépouiller documentation-conges/" remplacé par
"Paramétrage des congés" (semaine de CP, zones scolaires, intitulé RTT — Haute), "Suite de l'Espace
Delphine" supprimé (obsolète), "Unifier les boutons Exporter" fusionné dans "Uniformisation des
éléments UI".

**Fond de la card FAQ — test de couleur conservé (28/08/2026)** : sur demande de test rapide,
plusieurs couleurs essayées en navigateur (header `--color-slate` → teal `#245554`, fond de page
`--color-surface-app` → vert clair `#F3FCF1`, fond de `FaqCard.tsx` → jaune sable `#FCEFB3`) — seul
le fond de la FAQ conservé, en couleur arbitraire ponctuelle (`bg-[#FCEFB3]`) plutôt qu'en modifiant
le token partagé (`--color-surface-card`, utilisé par toutes les cards blanches de l'app). Le header
teal et le fond de page vert restent aussi actifs (non explicitement annulés par Vincent) — seul le
fond de page général a été remis au gris d'origine sur demande explicite ("le gris en fond steup").

**"Calendrier des employés" — heatmap consolidée sur `/suivre/calendrier` (28/08/2026, item Backlog
priorité Urgente)** : nouveau composant `components/suivre/CalendrierGlobal.tsx`, vue par défaut de
l'écran (le sélecteur de collaborateur existant bascule toujours vers `CalendrierCollaborateur` en
cas de sélection explicite — rien retiré, uniquement ajouté). Reprend le même système d'onglets de
période (Année en cours / Période de référence CP / Année suivante) que les autres calendriers.

_Modèle d'intensité_ : ratio = MAX de deux sources (jamais la somme, pour ne pas dépasser 100% ni
compter deux fois une même fermeture) — (1) congés personnels validés/en attente, pondérés en
demi-journées (0,5/1 par collaborateur selon `demiDebut`/`demiFin`, même granularité que
`DashboardPage`/`CalendrierCollaborateur`) divisé par l'effectif actif ; (2) fériés/CPI/DJI, communs
à TOUS les actifs (même liste pour tout le monde, pas une notion par personne) — un férié ou un CPI
vaut 100% (entreprise fermée), une DJI vaut 50%. Plancher à 15% dès qu'au moins une personne est
concernée, pour rester visible sur un gros effectif.

_Rendu de la heatmap_ : extension du DS partagé `MiniCalendrier.tsx` avec une nouvelle variante
`PastilleJour.plein` (couleur CSS calculée dynamiquement — `color-mix`/interpolation par jour,
qu'aucune classe Tailwind littérale ne peut représenter à l'avance) plutôt qu'un composant dédié
bypassant `MiniCalendrier` (premier essai, revenu en arrière sur demande explicite : "on doit avoir
une identité graphique entre la vue consolidée et la vue individuelle, ça passe aussi par la même
grille" — la heatmap utilise donc la même card `h-[290px]`, mêmes breakpoints, même typo que
`CalendrierCollaborateur`). `plein` remplit toute la largeur de sa case (`w-full`, comme une barre
groupée) plutôt qu'une pastille centrée, pour que les jours consécutifs se touchent horizontalement
(jamais fusionné avec un voisin pour autant — chaque jour garde sa propre intensité). Dégradé orange
clair → rouge foncé (échelle "OrRd" de ColorBrewer, 5 paliers interpolés manuellement — un simple
`color-mix` à 2 couleurs glisse vers le rose, jamais l'orange intermédiaire voulu). Les fériés
restent en couleur dédiée `--color-ferie` plutôt que fondus dans le dégradé (identifiables au premier
coup d'œil, même sur un jour qui coïncide avec des congés personnels).

_États d'interaction, plusieurs itérations_ : survol → chiffre en gras + léger grossissement (pas
d'éclaircissement `brightness-110`, jugé "jaunâtre" sur un fond orange/rouge saturé) + bulle
"n Collab. off · n demi-jour."/"Jour férié" en fond `--color-slate` ; sélection (clic) → état
"déclenché" séparé et stable (fond blanc, bordure + texte dans la couleur du jour), corrige un bug
réel où la bulle de survol disparaissait juste après le clic (l'ouverture du panneau provoque un
reflow qui déclenche un `mouseleave` involontaire sur la case). Jours vides totalement
non-interactifs (`PastilleJour.plein.interactif`, défaut `true`) — ni clic, ni curseur, ni survol.

_Panneau de détail (clic sur une date)_ : redessiné en s'inspirant explicitement de
`DetailCongePanel` (même largeur `xl:w-64`) — bandeau coloré (couleur heatmap du jour, pas une
couleur de type fixe) avec `JourBadge` (abréviation 2 lettres, ex. "Ma") devant 2 lignes empilées
(date sans le nom du jour, déjà porté par le badge + stats "n Collab. off · n demi-jour."), corps à
coins carrés groupé par section Journée entière/Matin/Après-midi, une ligne par collaborateur avec sa
pill de congé au format `SoldeDetailPanel` (point de statut validé/en attente + "CODE : dates", ex.
"CP : 21/09 au 25/09/26" — période COMPLÈTE de la demande, pas juste le jour cliqué). DJI intégrée
comme ligne "fluo" (`bg-dji/15 text-dji`) dans la section Matin/Après-midi correspondante plutôt
qu'un bandeau séparé (bandeau restant réservé au CPI) ; jour férié → message dédié centré "Personne
ne travaille aujourd'hui !".

_Mise en page, plusieurs itérations de resserrement_ : grille des mois recentrée dans le corps de
page puis repassée en colonnes calées à gauche (le centrage par ligne recentrait à tort la dernière
ligne incomplète, ex. 5 mois affichés → 2 sur la 2e ligne visuellement décalés) ; espacement resserré
à 10px entre cards et entre la grille et le panneau ; largeur des cards plafonnée à 256-259px (valeur
du palier 3 colonnes, "la plus haute résolution", pour éviter l'étirement à ~391px au palier 2
colonnes). Bug de mise en page non trivial rencontré en resserrant le gap grille/panneau à 10px : la
colonne de grille `xl:grid-cols-[minmax(0,900px)_16rem]` (motif partagé avec les autres écrans
Suivre) réserve jusqu'à 900px de large INDÉPENDAMMENT du contenu réel (`minmax(0,900px)` participe à
la distribution de l'espace libre du grid comme une piste flexible) — un vide invisible restait donc
avant le panneau malgré le `gap` réduit. Corrigé en passant la colonne de CalendrierGlobal (elle
seule, pas le motif partagé ailleurs) en `max-content`, qui épouse la largeur réelle du contenu
(797px, la grille des mois plafonnée) sans stretch.

Titre de page renommé "Calendrier consolidé" (sous-titre "Calendrier des employés" retiré). Chantier
mené par petites itérations verbales successives (~25 échanges), vérifié à chaque étape
`tsc`/`eslint`/`prettier`/`npm run build` clean + test navigateur (mesures DOM précises via JS pour
les questions de spacing, `computer`/hover peu fiable pour ce genre de vérif — voir gotchas plus
haut).

**"Congé à cheval" — bandeau de suivi dans `DetailCongePanel` + teinte header étendue au calendrier
et à l'Accueil collaborateur (29/08/2026)**

Reprise du backlog "Gestion des demandes à cheval" (priorité Haute) : constat de départ, une demande
qui chevauche deux mois calendaires (= deux périodes de paie, voir `lib/periodePaie.ts`) n'avait
aucune indication visuelle dans `DetailCongePanel` — ni depuis "Suivre les demandes", ni "Suivre les
soldes 2", ni même "Quels congés transmettre" (qui affiche pourtant déjà la fraction "X/Y j" dans son
tableau). Seule "Vérifier les fiches de paie 2" avait un badge dédié (`SquareSplitHorizontal`,
"Transmission partielle").

Ajout d'un bandeau "Congé sur N mois" (fond `bg-status-warning-bg`, sans icône — un essai avec
`ChessKnight` en pictogramme a été retiré à la demande de Vincent) dans `DetailCongePanel`,
affiché dès que `selection.debut`/`selection.fin` ne tombent pas dans le même mois calendaire. Le
détail par mois ("4 j en paie août / 3 j en septembre") vient d'une nouvelle fonction
`repartitionParMoisCalendaire` (`lib/data/exportsPaie.repository.ts`) qui découpe la demande en
segments par mois calendaire et recalcule chaque segment via `calculerNbDemiJournees` (même moteur
que le reste de l'app — fériés/CPI/DJI déduits). Le mois correspondant au mois calendaire RÉEL
(`todayISO()`) est mis en avant en vert (`text-status-success-fg`, "en paie {mois}"), les autres
restent en `text-ink-500` ("en {mois}"). Fonctionne automatiquement partout où `DetailCongePanel`
s'ouvre — aucun câblage supplémentaire côté appelants (`SuivreDemandesPage`, `SoldeDetailPanel`,
`TransmissionsPaiePage`).

Bug connexe corrigé au passage : le feed de `DetailCongePanel` (entrées "Transmis le [date] : X j")
ne s'affichait JAMAIS depuis "Vérifier les fiches de paie 2" (`VerifierFichesPaiePage2.tsx`,
`PanelJoursMouvement`) — son appel à `DetailCongePanel` ne passait pas `lignesTransmission`, alors
que les données existaient déjà localement (`lignes: {ligne, demande}[]`, prop du composant). Corrigé
en filtrant `lignes` sur `demande.id === demandeOuverte.id`. Le libellé de ces entrées est passé de
"Transmis le" à "**Transmis en paie le**" (demande explicite, plus clair sur ce qui s'est
effectivement passé), partout où `DetailCongePanel` affiche ce feed.

Discussion annexe (documentée mais pas implémentée, mise en pause) : le bouton "Valider" de
"Vérifier les fiches de paie 2" reste câblé à vide (voir commentaire existant dans
`VerifierFichesPaiePage2.tsx` — décision de comportement pas encore tranchée avec Vincent). Le vrai
transfert de jours vers la paie continue de se faire uniquement via "Valider et générer l'export"
dans "Quels congés transmettre". Autre point clarifié : un mois futur (ex. septembre alors qu'on est
en août) n'apparaît nulle part dans "Transmissions paie" avant que la date réelle n'y arrive —
`periodePaieParDefaut()` se cale sur `new Date()`, pas de navigation manuelle vers un mois à venir.

En parallèle, plusieurs petits ajustements demandés sur "Calendrier consolidé"
(`CalendrierGlobal`/`SuivreCalendrierPage`) et repris à l'identique sur l'Accueil collaborateur
(`DashboardPage`) :

- Le panneau de détail du jour s'ouvre désormais par défaut sur AUJOURD'HUI au chargement de la page
  (`dateSelectionnee` initialisé à `todayISO()` plutôt qu'à `null`).
- Le titre de page, les sous-titres de section, les montants de solde (`SoldeCard`, nouveau prop
  opt-in `classeValeur`) et les noms de mois des mini-calendriers (`MiniCalendrier`, nouveau prop
  opt-in `classeTitreMois`) passent de `text-ink-900`/`text-ink-500` à `text-slate` (le vert foncé du
  bandeau `HeaderBar`, `#245554`) — un essai volontairement scopé à ces deux écrans pour l'instant,
  pas une refonte globale de la charte.
- Les pills de sélection de période (année en cours / période de référence CP / année suivante),
  jusque-là en `mint`, repassent en `slate` sur ces mêmes écrans ET sur `CalendrierCollaborateur`
  (calendrier détaillé d'un collaborateur depuis "Suivre") — mêmes classes partout
  (`bg-slate/90 hover:bg-slate text-white` actif, `border-slate text-slate hover:bg-slate/10` inactif),
  pas de nouveau token CSS créé (`slate-hover`/`slate-tint` n'existent pas, remplacés par des
  variantes d'opacité `/90`/`/10` sur le token `slate` existant).

Refonte du sélecteur de collaborateur sur "Calendrier" (`SuivreCalendrierPage`) : l'ancienne pill
`SelectFiltrePill` "Sélectionner un collaborateur" sous le titre est retirée, remplacée par un simple
chevron à côté du `h1` (même principe que `SelectFiltrePill` : un `<select>` natif rendu invisible et
superposé au chevron, pour garder l'accessibilité du `<select>` sans popover custom). Le titre reflète
la sélection : "Calendrier consolidé" par défaut, "Calendrier de {Prénom} {Initiale du Nom}." une fois
un collaborateur choisi (ex. "Calendrier de Delphine A."). Le sous-titre "Calendrier de {nom complet}"
qu'affichait `CalendrierCollaborateur` en interne a été supprimé (devenu redondant avec le nouveau
titre de page) — son prop `nomComplet`, plus utilisé nulle part dans le composant, a été retiré de son
interface et de l'appelant.

**"Révision des tableaux de l'app" — pattern établi sur Historique (`/historique`), à répliquer
ailleurs (29/08/2026, item Backlog priorité Haute)**

Première passe de la révision des tableaux, entièrement sur `HistoriquePage.tsx`/`HistoriqueTable.tsx`
(partagé avec "Suivre les demandes" via `avecCollaborateur`) — ~25 échanges verbaux successifs.
Objectif de cette note : que la prochaine table révisée (Suivre les demandes/soldes 2, Transmissions
paie, Utilisateurs...) reprenne les mêmes décisions plutôt que de repartir de zéro.

_Teinte "vert header" (`text-slate`/`border-slate`, `--color-slate: #245554`, même vert que
`HeaderBar`)_ — appliquée systématiquement à : titre de page (`h1`), bordure/texte/chevron des
`SelectFiltrePill`/`InputFiltrePill` (nouveaux props opt-in `classeBordure`/`classeChevron`/
`classeIcone` sur `FiltrePill.tsx`, décrits plus bas), bouton d'action principal ("Exporter" —
fond plein `bg-slate`, texte/icône blancs), texte des titres de colonnes du tableau, et les 2
séparateurs horizontaux de la section filtres (bordure au-dessus du tableau + bordure sous la ligne
d'en-tête, tous deux en `border-slate/30`). Fond de la barre de filtres ET de la ligne d'en-tête de
colonnes : `bg-mint-tint/50` (mint existant, testé à 100% puis redescendu à 50% — trop appuyé sinon).

_`FiltrePill.tsx` (composant partagé, extension opt-in, pas de breaking change)_ — `CLASSE_FILTRE_PILL_BASE`
ne porte plus la couleur (bordure/texte/anneau focus) ni le poids de police : ces deux aspects vivent
désormais dans `CLASSE_ACCENT_MINT` (défaut mint inchangé pour tous les appelants existants) et sont
overridables via de nouveaux props optionnels — `classeBordure`/`classeChevron` sur `SelectFiltrePill`,
`classeBordure`/`classeIcone` sur `InputFiltrePill`. Extraire la couleur de la constante de base était
nécessaire : deux classes Tailwind de même groupe (ex. `border-mint` dans la base + `border-slate`
apposée après via `className`) ont une spécificité CSS identique, le résultat final dépend alors de
l'ordre d'apparition dans la feuille de style générée (pas de l'ordre dans la chaîne `className`) — un
comportement non fiable, déjà rencontré et documenté ailleurs dans ce projet.

_Structure/largeur du tableau, alignée sur "Suivre les demandes"_ — `HistoriquePage.tsx` reprend
maintenant EXACTEMENT le même conteneur que `SuivreDemandesPage.tsx` : `grid grid-cols-1 items-start
gap-5 xl:grid-cols-[minmax(0,900px)_16rem] xl:gap-x-2.5`, tableau en 1ère colonne
(`bg-surface-card w-full min-w-0`), `DetailCongePanel` en 2ᵉ colonne (`xl:w-64`, sticky). Un premier
essai avait donné au conteneur du tableau une largeur figée en dur (`xl:w-[900px] xl:shrink-0`) pour
éviter le "saut" de largeur entre l'état sans sélection (alors `max-w-[900px]`) et avec sélection
(alors `xl:flex-1`, qui remplit l'espace libre à côté du panneau) — fonctionnel, mais Vincent a
préféré réutiliser telle quelle la grille déjà partagée par les autres écrans "Suivre" plutôt qu'un
correctif ad hoc propre à cette page. Cette même grille (`minmax(0,900px)_16rem`) est le motif
partagé documenté ailleurs dans ce fichier (voir l'entrée "Calendrier des employés" du 28/08 pour le
bug de stretch qu'il peut provoquer dans un AUTRE contexte, une grille de mini-calendriers — sans
rapport ici, un tableau `w-full` remplit de toute façon sa colonne).

_En-têtes de colonnes_ — police normale (majuscule uniquement en première lettre, la transformation
CSS `uppercase` d'origine a été retirée), fond `bg-mint-tint/50`, texte `text-slate`. Alignement
: plusieurs allers-retours (centré text+titre, puis centré titre seul, puis tout repassé à gauche) —
**décision finale : tout aligné à gauche**, y compris les colonnes resserrées (Durée/Statut/Paie).

_Colonnes resserrées "à leur contenu" (`w-px` + `whitespace-nowrap`, sur le `th` ET le `td`)_ — Durée,
Dates, Statut, Paie. Astuce déjà utilisée ailleurs dans le projet : dans un tableau `table-auto`
(layout par défaut), une colonne `w-px` associée à du contenu `whitespace-nowrap` se réduit à la
largeur minimale de son contenu le plus large, sans jamais laisser la colonne s'étirer pour combler
l'espace libre (contrairement à une colonne sans largeur explicite, qui absorbe l'espace restant).
Combiné à `inline-flex` (au lieu de `flex`, qui crée une boîte bloc pleine largeur) sur les petits
conteneurs internes (pastille Type, pill Dates) — un point technique à connaître : un `<span
className="flex ...">` à l'intérieur d'une cellule de tableau devient une boîte de type bloc qui
s'étire pour remplir toute la largeur de la cellule une fois que le tableau a fixé la largeur finale
des colonnes (même si elle est `w-fit`) ; `inline-flex` reste, lui, dimensionné à son contenu et
respecte `text-align`/`justify-content` du parent.

_Détails colonne par colonne_ :

- **Type** : libellé court (CP/RTT/CPA...) via nouveau prop `typeCourt` sur `HistoriqueTable`
  — délibérément DÉCOUPLÉ du prop `compact` existant (qui change aussi le format des dates et masque
  "Validé le", non voulu ici pour Historique).
- **Dates** : pill jamais coupée sur deux lignes (`whitespace-nowrap`), colonne resserrée à la pill
  la plus large réellement affichée.
- **Durée** : renommée simplement "Durée" partout (l'ancien "Nbre jours" en mode non-`compact` est
  retiré, un seul libellé par défaut désormais) ; valeur en semi-gras, couleur reprise du statut de
  la ligne (nouvelle map locale `TEXTE_STATUT`, même mapping tone que `StatusBadge`/`STATUT_CONFIG`
  mais exprimé en classe de texte).
- **Posé le / Validé le** : date compacte jj/mm/aa (année sur 2 chiffres, nouvelle fonction locale
  `formatDateActionCourte` — `formatDateAction` partagée, année 4 chiffres, reste inchangée partout
  ailleurs) ; espacement horizontal resserré entre les deux colonnes adjacentes (`pr-2 pl-4` puis
  `pr-4 pl-2`, au lieu de `px-4` symétrique des deux côtés).
- **Paie** : colonne resserrée ; `BadgeTransmission` retourne `null` (plus de tiret "—") quand la
  demande n'a aucune ligne de transmission, au lieu d'un texte de repli.

_Effets over/déclenché des lignes, alpha propres à ce tableau_ — après plusieurs itérations (50% →
70% → 80/60% → 20/40% → **10%/20% final**, la dernière étant explicitement en "% de transparence",
donc 90%/80% de transparence = 10%/20% d'opacité), les teintes standard `classeFondSurvolTypeBadge`/
`classeFondActifTypeBadge` de `TypeBadge.tsx` (15%/30%, utilisées partout ailleurs dans l'app) ont
été jugées insuffisamment visibles ici et remplacées par deux maps locales à `HistoriqueTable.tsx`
(`CODE_HOVER_10`/`CODE_ACTIF_20`, un jeu de classes Tailwind littérales par `TypeBadgeCode`, même
principe que les maps existantes de `TypeBadge.tsx` mais à une opacité différente) — **décision
consciente de ne pas modifier le design system partagé** pour ce réglage, propre à cet écran.

**Reste à faire pour appliquer ce pattern ailleurs** (voir Backlog "Révision des tableaux de l'app") :
Suivre les demandes/soldes 2 (déjà share `HistoriqueTable`, bénéficie donc déjà du gros des
changements — vérifier notamment couleur d'en-tête/filtres et alpha over/déclenché, pas automatiques
puisque portés par la page appelante, pas le composant table lui-même), Transmissions paie, et la
liste Utilisateurs (`UtilisateursListPage.tsx`).

**CPI (congés imposés) — mêmes règles de gestion que des CP normaux (29/08/2026, migration SQL
appliquée)**

Revirement complet sur le traitement des CPI, en deux temps. D'abord un audit d'impact ("les CPI ne
sont plus paramétrés dans le calendrier, on va les supprimer" — Vincent) a établi que CPI n'était en
réalité PAS chargé de calcul de solde comme initialement rapporté : `calculerNbDemiJournees`
(`demandes.repository.ts`) exclut bien les demi-journées couvertes par un CPI du décompte d'une
demande personnelle qui chevauche, mais c'est un filet anti-double-comptage (le jour est déjà "pris"
par l'imposition), pas une déduction propre au CPI — `soldes.repository.ts` ne référence d'ailleurs
jamais `conges_imposes`. Correction actée avec Vincent en cours d'échange.

Puis décision finale, plus ambitieuse : garder le réglage "nombre de CP imposés" dans Congés & RTT
(masquer seulement la section de configuration sur Calendrier quand il vaut 0), et surtout faire en
sorte que les CPI suivent **exactement les mêmes règles de gestion qu'un CP normal** — déduction du
solde Théorique dès la création, déduction du solde Réel une fois transmis en paie. Tous les CPI
existants en base (2026 + 2027) ont d'abord été supprimés via l'écran d'admin (pas de données
historiques à faire migrer).

Architecture retenue (détaillée dans BASE-DE-DONNEES.md, section "Points de modélisation notables") :
plutôt que de dupliquer le calcul de solde/export paie pour un second type d'enregistrement, la
création d'un CPI génère une vraie ligne `demandes_conges` (type CP, statut `validee`) **par
collaborateur actif**, liée à sa période d'origine via la nouvelle colonne
`demandes_conges.conge_impose_id`. Ces lignes traversent alors tout le pipeline solde/export paie
déjà existant sans aucun changement de code — confirmé par exploration que `fetchSoldes`,
`fetchDemandesAvecSoldeTransmission`/`genererExportPaie` ne filtrent ni sur l'origine ni sur
l'utilisateur. `conges_imposes` reste la source de vérité pour la PÉRIODE (ce que Delphine crée/
consulte/supprime sur Paramétrer > Calendrier) ; les demandes générées sont l'effet de bord qui
alimente les soldes. `calculerNbDemiJournees` est appelée AVANT l'insertion de la période elle-même
(sinon elle se déduirait de son propre chevauchement et renverrait 0).

Décision produit actée (AskUserQuestion) : un collaborateur ne peut pas annuler lui-même une demande
générée par un CPI — seul l'admin peut la retirer en supprimant la période sur Paramétrer >
Calendrier. Implémenté à deux niveaux : policy RLS ("demandes: salarié annule un congé validé non
transmis" exclut désormais `conge_impose_id is not null`) et un seul point d'application côté UI
(`DetailCongePanel.peutAnnulerCetteDemande`), qui couvre automatiquement tous les appelants
(Historique, Suivre les demandes, Suivre les soldes 2, Transmissions paie) sans les toucher un par
un — même principe que la simplification du rôle admin faite plus tôt dans cette session (portée
limitée à l'UI pour l'admin, RLS admin inchangée `for all`). `supprimerCongeImpose` annule
(`retirerDemande`, jamais un hard delete) chaque demande liée encore validée avant de supprimer la
période — la correction paie se génère automatiquement au prochain export si l'une était déjà
transmise, même mécanisme que l'annulation d'un CP normal déjà transmis.

Vérifié end-to-end en navigateur après migration : création d'un CPI de 5j (21→25 sept. 2026) →
4 lignes CP "validée" générées (une par collaborateur actif, 4,5j chacune après déduction des jours
déjà occupés), commentaire "Congé imposé du...", aucun bouton "Annuler cette demande" côté
collaborateur, message "Congé imposé : à retirer depuis Paramétrer > Calendrier" affiché ;
suppression de la période → les 4 lignes générées passent en `annulé`, la demande personnelle
préexistante de Delphine sur les mêmes dates reste intacte (aucune interférence).

Migration SQL appliquée manuellement par Vincent dans le SQL editor Supabase (colonne
`conge_impose_id` + policy RLS mise à jour) — voir `supabase/schema.sql`.

**Vert header (`slate`) généralisé à toute l'app + suite sur les tableaux (29/08/2026)**

Après le pattern établi sur Historique (voir l'entrée du même jour plus haut) puis étendu à
Transmissions paie, Vincent a demandé le même traitement partout ("tous les titres et tous les
boutons du dispositif" → confirmé "toute l'app" via question de clarification). Plutôt que de
patcher chaque écran, la teinte a été poussée à la source dans les deux composants partagés :
`components/ui/Button.tsx` (`variant="primary"`, mint → slate) et `components/ui/FiltrePill.tsx`
(`SelectFiltrePill`/`InputFiltrePill`, accent par défaut `CLASSE_ACCENT_DEFAUT` mint → slate) — ça
propage automatiquement le changement à tous les CTA/filtres qui utilisent ces briques (Suivre les
demandes/soldes, Utilisateurs, Congés & RTT, Transmissions paie...) sans toucher chaque fichier.
Restaient les titres de page (`h1`) et quelques liens/boutons mint ponctuels non couverts par ces
deux composants — traités un par un : `SuivreDemandesPage`, `SuivreSoldesPage2`, `UtilisateursListPage`,
`CongesRttPage`, `TransmissionsPaiePage` (titre dynamique + lien "Exporter (CSV)"),
`ListeTransmissionsPaiePage`, `BackHeader` (fiche utilisateur), `FaqCard` (Accueil, "même typo que
le h1" par design), "Poser un congé"/"voir le journal"/"Gérer mes demandes" sur Accueil, titre +
sélecteurs d'année sur Paramétrer > Calendrier.

`FiltrePill.tsx` a aussi gagné un prop `classeFond` (opt-in, défaut `bg-surface-card` inchangé) —
même raison que `classeBordure`/`classeChevron` déjà extraits le 29/08 (deux classes Tailwind du
même groupe CSS, `bg-*`, ont une spécificité identique : le résultat dépend de l'ordre dans la
feuille de style générée, pas de l'ordre dans `className`, un comportement déjà rencontré et
documenté — extraire en prop plutôt que concaténer est la façon fiable de l'overrider).

Suite sur "Suivre les demandes"/"Suivre les soldes" (ex-"Suivre les soldes 2", renommé — le "2"
n'avait plus de sens depuis la suppression de la V1 le 28/08, seul le libellé de nav change,
l'URL `/suivre/soldes2` reste inchangée) :

- Barre de filtres de "Suivre les demandes" passée en fond `bg-mint-tint/50` (même traitement que
  Historique), fond des sélecteurs eux-mêmes laissé par défaut (`bg-surface-card`) — la première
  tentative appliquait le mint-tint aux pills individuelles, corrigée sur retour explicite de
  Vincent ("la ligne derrière en mint-tint/50, pas les sélecteurs").
- Bouton "Exporter (CSV)" de "Suivre les soldes" recalé sur la taille du bouton "Exporter" de
  "Suivre les demandes" (`text-xs`/`px-3 py-1.5`/icône 13px, remplace le `<Button>` partagé —
  trop imposant ici, `text-sm`/icône 16px — par un `<button>` custom aux mêmes classes).
- Filtre "Tous les collaborateurs" + bouton Exporter de "Suivre les soldes" regroupés dans une
  card `bg-mint-tint/50 rounded-xl`, à la largeur exacte des cards de solde juste en dessous —
  obtenu en plaçant filtre+cards dans un même conteneur `w-fit` (les cards, elles-mêmes `w-fit`,
  fixent la largeur du conteneur ; la barre de filtre en `w-full` s'y cale) plutôt qu'une largeur
  figée en dur, qui se serait désynchronisée si le contenu des cards changeait.

**Suivre les soldes : états déclenchés, restructuration du panneau détail, "Ajuster le solde"
alignée sur "Annuler cette demande" (29/08/2026 → 02/09/2026)**

État "déclenché" par pill (`SuivreSoldesPage2.tsx`, `CardSoldeCollaborateur`) : chaque pill
Théorique/Réel a désormais son propre état actif plutôt qu'un état partagé par ligne — première
tentative en anneau (`ring-2`) rejetée ("pas le bon effet déclenché"), corrigée en inversion de
`TypeBadge` (`variant="outline"`, fond blanc + contour/texte couleur du type, au lieu du `"pill"`
plein habituel) sur la pill réellement ouverte ; survol des deux pills passé de `hover:opacity-70`
à `hover:scale-105`.

Panneau détail (`SoldeDetailPanel.tsx`, branche `avecAjustement`) restructuré sur demande explicite :
le rappel "Solde actuel" (déjà affiché en bas de la liste d'événements dans les autres contextes)
l'est désormais aussi ici, sans sélecteur Théorique/Réel (label statique — l'utilisateur ne doit pas
pouvoir changer de solde depuis cette vue) et avec la pill à la taille du tableau (`TypeBadge
variant="pill"`, pas `TypeBadgePillEnhanced`). "Ajuster le solde" sort de la card tableau pour
devenir sa propre card en dessous, avec le même principe d'affichage que "Annuler cette demande"
(`DetailCongePanel`) : lien + chevron replié par défaut (pas de fond tant que fermé), panneau
déplié teinté à 5% de la couleur du type (`color-mix(in srgb, var(--color-X) 5%, white)`), styles de
champs/sous-titres/bouton repris à l'identique (labels `text-ink-500 text-[11px] font-bold`,
`gap-4` entre les blocs — plus d'interlignage avant un sous-titre qu'après, demande explicite de
design d'information). Champ "Nombre de jours" étroit (`w-20`, contraint par regex à 2 chiffres
avant la virgule + 2 après, plus de flèches de spin natives), unité "jours" en noir à côté plutôt
qu'en placeholder dans le champ (le placeholder `000,00` n'était qu'un repère de taille, pas censé
s'afficher — retiré sur clarification).

Validation forte ajoutée sur "Ajuster le solde" ("il faut une confirmation forte : popin de
confirmation", après une première proposition de bandeau annulable refusée) : même pattern
`Modal`/question + résumé + Annuler/Confirmer que `DetailCongePanel.demanderConfirmation`, la
mutation réelle (`ajouterAjustementSolde`) ne partant qu'au clic sur le "Confirmer" de la popin.

Cards événements : libellé des acquisitions mensuelles ("Acquisition septembre 2026") passé à
l'année sur 2 chiffres ("Acquisition septembre 26") pour éviter le retour à la ligne dans la
colonne Événement — traité localement dans `libelleEvenement` (SoldeDetailPanel), pas dans le
formateur partagé `formatMoisAnnee` de `soldes.repository.ts` (utilisé ailleurs avec l'année
complète).

Nav "Suivre" (`components/layout/tabs.ts`) : "Calendrier" repassé en premier onglet de la
sous-navigation (avant "Suivre les demandes").

**Vraie charte Abeil : logo + couleurs, premier déploiement sur le menu général (02/09/2026)**

Premier pas concret vers la vraie charte graphique Abeil (`Charte-abeil/`, non commitée — voir
Conventions), jusqu'ici jamais déployée dans le code (logo placeholder, palette de travail
provisoire, voir `projet.md`). Le dossier local contenait en fait DEUX choses distinctes,
découvertes en cours de session : `public/abeil-logo.jpeg` (l'ancien logo, jamais utilisé nulle
part dans le code, un fichier orphelin resté en place) et le vrai pack `Charte-abeil/2026_New_Logo/`
(avril 2026, "Version 1" — logos SVG en plusieurs déclinaisons + `ABEIL - Charte graphique_V2.pdf`
avec les vraies teintes) — Vincent a confirmé sur capture que c'est bien ce second pack qui fait foi.

Couleurs officielles ajoutées comme nouveaux tokens `@theme` dans `app/globals.css` —
`--color-abeil-navy: #001e32` (Bleu nuit) et `--color-abeil-yellow: #ebc850` (Jaune abeille),
valeurs exactes de la table "Couleurs et correspondances" du PDF — **sans toucher `--color-slate`**
(décision explicite via question de clarification : déploiement scopé au menu général pour
l'instant, pas un remplacement app-wide du slate provisoire).

`public/logo-abeil.svg` : wordmark dérivé du pack officiel (`ABEIL_LOGO_blanc_fond_bleu.svg`,
lettres blanches + point jaune, prévu pour un fond navy), avec deux corrections apportées au
fichier source du pack :

- le `<rect>` de fond navy plein intégré au fichier source retiré (le pack fournit chaque variante
  avec son propre fond en dur, pas transparent — inutilisable tel quel sur un header qui n'est pas
  exactement cette même teinte) ;
- `viewBox` recadré sur la vraie boîte englobante des lettres (calculée via `getBBox()` en
  navigateur, `x=130.97 y=121.98 588.45×266.29` + petite marge) au lieu du viewBox d'origine
  (0 0 850.39 510.24) qui incluait une zone de protection très large — sans ce recadrage le logo
  paraissait "aplati/étiré" à l'affichage (l'essentiel de sa boîte était de la marge invisible) ;
  `width`/`height` explicites ajoutés en plus du `viewBox` (absents du fichier source), sans quoi
  le navigateur ne calcule qu'une taille intrinsèque par défaut (250×150) au lieu de la vraie
  résolution vectorielle.

`components/layout/HeaderBar.tsx` — fond passé de `bg-slate` à `bg-abeil-navy` (le seul endroit de
l'app sur ce nouveau token pour l'instant), logo à la place du texte "Apidays" (`ml-[10px]`
`h-[25.6px]`, ajusté à la baisse après un premier essai jugé trop gros), nav de niveau 1
(Poser/Suivre/Paramétrer) : état actif en jaune (texte + soulignement `border-b-2`), état inactif
repassé en blanc plein (`text-white`, au lieu du `text-white/60` d'origine — demande explicite "état
off en blanc"), nav étirée en pleine hauteur du header (`h-full`/`items-stretch` sur le conteneur,
`flex items-center` par lien) pour que le soulignement actif touche exactement le bas du bandeau,
label recalé avec `pt-[10px]` (ajusté par itérations successives), hover `bg-white/10`
(inactif)/`bg-abeil-yellow/10` (actif) ajouté sur les 3 items.

`components/layout/SideNav.tsx`/`BottomNav.tsx` (nav secondaire) : par défaut, intitulé ET icône en
bleu nuit (`text-abeil-navy`, remplace `text-ink-900/60`/`text-ink-500`/l'ancien `text-brand` bleu
de `BottomNav`) ; état actif en jaune plein (texte + icône) sur fond jaune à 8% d'alpha
(`bg-abeil-yellow/8`), hover `bg-abeil-navy/5` (inactif)/`bg-abeil-yellow/15` (actif). Un essai de
fond plein bleu nuit pour l'état actif (repris du même principe que les sélecteurs d'onglet de
l'Accueil, voir plus bas) a été testé puis explicitement annulé par Vincent ("non, on revient en
arrière") — l'état actif de la nav secondaire reste donc sur fond alpha jaune, pas fond navy plein.

Tests de couleur sur écrans (comparaison avant validation, pas encore de décision finale sur la
généralisation) :

- **Accueil** (`DashboardPage.tsx`, `FaqCard.tsx`, `ProchainsJoursOffCard.tsx`) et **Historique**
  (`HistoriquePage.tsx`) : tous les usages de `slate` remplacés par `abeil-navy` (titres, sous-titres,
  indicateurs de solde, filtres, bouton Exporter, séparateurs) — test scopé à ces fichiers précis,
  **pas** au composant partagé `HistoriqueTable.tsx` (dont l'en-tête de colonnes reste en slate,
  ce composant étant aussi utilisé par Suivre les demandes et Transmissions paie — le changer aurait
  dépassé le scope du test demandé).
- **Suivre les demandes** (`SuivreDemandesPage.tsx`) : titre en bleu nuit conservé ; un essai
  "bouton Exporter en jaune avec texte navy" a été testé puis explicitement annulé ("reviens en
  arrière pour le bouton") — le bouton reste `bg-slate`.
- Sélecteurs d'onglet "Mon Calendrier" de l'Accueil (année en cours/période CP/année suivante) et
  CTA "Poser un congé" : plusieurs allers-retours de test — bleu nuit avec texte jaune d'abord, puis
  **repassés au mint d'origine** ("call to action verts... pour voir"), puis **repassés au slate**
  ("vert foncé comme calendrier de suivre", pour matcher `CalendrierCollaborateur.tsx`/
  `CalendrierGlobal.tsx` sur `/suivre/calendrier`, qui utilisent ce même pattern
  `bg-slate/90 hover:bg-slate text-white` / `border-slate text-slate hover:bg-slate/10`) — état final
  de cette session : **slate**, pas encore de décision définitive.

Reste ouvert (pas tranché cette session) : sort de `public/abeil-logo.jpeg` (ancien logo, toujours
présent mais inutilisé — signalé à Vincent, pas supprimé), et généralisation ou non de
`--color-abeil-navy`/`--color-abeil-yellow` au-delà du menu général et des écrans testés.

**Suite (même session) : tous les H1 en bleu nuit, Historique repassé cohérent, lien "Suivre" corrigé**

Historique (`HistoriquePage.tsx`) réaligné sur le même principe que Suivre les demandes/Accueil :
titre `<h1>` seul en bleu nuit, tout le reste (filtres, bouton Exporter, séparateur) repassé en
slate — le test "tout en navy" du tour précédent n'a donc été conservé nulle part pour les éléments
cliquables, uniquement pour les titres.

**Tous les `<h1>` de l'app passés en `text-abeil-navy`** (décision cette fois généralisée, pas un
test scopé) : `BackHeader.tsx` (fiche utilisateur), `ListeTransmissionsPaiePage.tsx`,
`SuivreSoldesPage2.tsx`, `TransmissionsPaiePage.tsx`, `SuivreCalendrierPage.tsx`,
`DesignSystemPage.tsx`, `UtilisateursListPage.tsx`, `CongesRttPage.tsx`, `CalendrierPage.tsx` — en
plus des 4 déjà faits au tour précédent (Accueil, Historique, Suivre les demandes, header général).
Seule exception assumée : les `<h1>` `print:block`/`hidden` (variantes dédiées à l'impression sur
Historique et Suivre les demandes) restent en `text-ink-900`, hors du champ de cette décision — ce
sont des styles d'impression, pas d'affichage écran.

Bug corrigé au passage : `niveau1.ts`, le lien "Suivre" du header pointait encore en dur sur
`/suivre/demandes`, jamais mis à jour après le changement d'ordre de `tabs.ts` (Calendrier repassé
premier onglet, même session) — un clic sur "Suivre" n'atterrissait donc pas sur le premier
sous-onglet réel. Corrigé vers `/suivre/calendrier`.

**Fiche utilisateur : coins carrés + style de champs sur l'écran réel, refonte plus large sur un
brouillon dédié (02/09/2026)**

Deux volets bien distincts, suite au backlog "Checker l'UI de la fiche utilisateur".

Sur `UtilisateurFichePage.tsx` (écran réel, inchangé au-delà de ça) : coins carrés sur les cards
(`rounded-card` retiré des `<div className="bg-surface-card ...">`, gardé sur les `<Button>` —
distinction volontaire card/bouton) et style de champs repris de "Annuler cette demande"/"Ajuster
le solde" (`DetailCongePanel`/`SoldeDetailPanel`, plus tôt dans la session) — `FieldLabel` gagne un
prop `variant` (`"champ"` par défaut inchangé, `"carte"` = `text-ink-500 mb-1.5 block text-[11px]
font-bold`, additif donc sans risque pour les autres appelants du composant partagé), inputs/select
resserrés (`rounded-md text-xs`, className passé aux composants partagés `Input`/`Select` — override
confirmé fiable dans ce projet, déjà vu sur "Ajuster le solde").

Pour la suite, plus profonde ("à revoir à froid... pas juste le champ de saisie mais l'écran dans
son ensemble"), duplication en brouillon plutôt qu'itération en direct — même pattern que
`calendrier2` en son temps : `components/parametrer/UtilisateurFichePage2.tsx` + routes
`/parametrer/utilisateurs2/[id]` et `/nouveau` (pas de liste dédiée, `BackHeader` renvoie vers la
vraie liste `/parametrer/utilisateurs`). Partage la couche données (`useUtilisateurAdmin`), seule
l'UI diverge. Sur ce brouillon, mode édition uniquement (le mode création n'a volontairement pas
encore reçu le même traitement — voir Backlog) :

- **Card "Identité"** (Nom/Prénom/email fusionnés) : lecture seule + un seul stylo "Modifier" (popin
  unique `ModalModifierIdentite`, sans date d'effet ni historisation — contrairement à
  `ModalModifierChamp`, une correction remplace juste la valeur précédente). Nom en 24px, Prénom en
  20px sur sa propre ligne (`<br/>` dans le même `<span>`, ordre Nom puis Prénom partout sur cette
  card — demande explicite), email en 16px semi-bold gris. Encart "Entrée" (fond mint, 14px label +
  16px date) en haut-droite de la card ; lien "Modifier" (intitulé avant le picto, gris `ink-500`)
  déplacé au-dessus de la card avec un espacement de 1px, dans son propre conteneur `gap-[1px]`
  distinct du `gap-5` global du formulaire. Date d'entrée intégrée à cette même popin (retirée de la
  card contrat en édition) — cohérent avec le principe déjà appliqué ailleurs.
- **Nature du contrat / Durée de travail** : deux cards à 50% chacune (`grid grid-cols-2 gap-5`),
  remplacent l'ancien duo "lecture seule + tableau récap séparé plus bas dans la page" — valeur
  actuelle ET historique complet fusionnés dans la MÊME card
  (`construireLignesHistorique`, remplace `construirePeriodes`/`TableauPeriodes` supprimés),
  formatés "{valeur} depuis le {date}" (période en cours) / "{valeur} entre le {début} et le {fin}"
  (précédentes), la plus récente en tête. "+ Ajouter un événement" (icône `Plus`) ouvre la même
  popin qu'avant (`ModalModifierChamp`, inchangée). Titres de card repris du style "Annuler cette
  demande" (`text-sm font-bold`, mais en bleu nuit plutôt que la couleur du type). C'est le cœur du
  sujet d'origine du backlog : le caractère historique de ces deux champs est maintenant visible
  d'emblée, sans avoir à scroller jusqu'au tableau récap qui n'existe plus séparément.
- **Card "Rôle"** : déplacée en colonne de droite, au-dessus de "Suivi des modifications" — pour
  cela, `Formulaire` gère désormais lui-même la mise en page deux-colonnes (auparavant portée par le
  composant parent `UtilisateurFichePage2`), avec un nouveau prop `suiviEntrees` (calculé par le
  parent, transmis pour que `Formulaire` puisse rendre `SuiviModifications` dans SA colonne de
  droite aux côtés de la card Rôle). En création (pas de colonne de droite, pas de suivi), Rôle
  reste dans le flux principal — seul cas encore géré en `<Select>` de saisie libre à cet endroit.
- **Bandeau de statut** ("Salarié·e de l'effectif", mint/vert foncé slate, ou "Salarié·e archivée",
  tokens `status-warning` orange) — remplace l'ancien bandeau qui ne couvrait que le cas archivé
  (rien en actif). Positionné entre la card identité et les deux cards Nature/Durée, largeur de la
  colonne principale (après un premier essai en pleine largeur du corps de page, ajusté sur retour
  explicite).
- **"Soldes actuels" sorti du flux principal en édition** (demande explicite : "élément éphémère...
  n'a pas grand-chose à faire ici", confirmé — "une fois que tu as créé la fiche, tu gères les
  soldes ailleurs : suivre les soldes, suivre les demandes, export paie") — plus de "Modifier" ici,
  les corrections de solde vivent désormais uniquement sur Suivre les soldes ("Ajuster le solde",
  avec sa propre popin de confirmation forte, travaillée plus tôt dans la session). Affiché à la
  place en lecture seule dans "Suivi des modifications", associé à l'entrée de création, avec les
  pastilles `TypeBadge` (mêmes codes couleur CP/RTT/CPA que partout ailleurs) plutôt qu'une ligne de
  texte. `ModalModifierSoldeInitial` et tout son code mort (state, handler, prop non utilisée sur
  toute la chaîne `Formulaire`/`UtilisateurFichePage2`/hook) supprimés — reste utilisé tel quel en
  création (saisie initiale, hors de ce mécanisme de modale).
- **"Date de référence ancienneté" retirée de l'UI pour l'instant** ("pas un besoin Abeil
  actuellement... je ne me vois pas m'encombrer avec cela") — le champ reste fonctionnel côté
  données (`ancienneteDateReference`, calcul du bonus d'ancienneté dans `soldes.repository.ts`,
  retombe sur la date d'entrée par défaut si non renseigné), seule la saisie UI a disparu.

Reste ouvert (voir Backlog, priorité baissée de Haute à Moyenne — chantier bien avancé) : le
formulaire de création n'a pas reçu le même traitement (toujours l'ancien enchaînement de champs
libres), et la bascule finale de `/parametrer/utilisateurs` vers ce brouillon (ou abandon) n'est pas
tranchée.

**Retouche logo du header (02/09/2026)** : `HeaderBar.tsx` — logo étiré horizontalement de +21%
(`scale-x-[1.21]`, deux `+10%` successifs composés, `origin-left` pour que l'étirement pousse vers
la droite plutôt que de recentrer) et son décalage au bord gauche du header passé de 10px à 25px
(`ml-[25px]`).

## Décisions prises

- Un seul compte de travail utilisé côté Abeil : `abeil-it@proton.me` (GitHub : `Abeil35`)
- Repo hébergé sous l'organisation GitHub `abeil-digital` ; Vincent (`vincent-uzi`) collaborateur
  avec accès _Write_
- Projet Supabase créé : organisation `abeil-digital`, projet `Apidays`, région West EU (Ireland),
  URL `https://eaizbjovkrdjmujxovvs.supabase.co` — clé publishable utilisée côté client
- Variables d'environnement `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` :
  présentes dans `.env.local` (non commité) et poussées sur le projet Vercel `abeil-digital/apidays`
  (Production/Preview/Development) — les anciennes `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` qui
  traînaient dessus ont été supprimées
- Aucune couleur en dur dans les composants : tout passe par les tokens Tailwind v4 dans
  `app/globals.css` (voir README.md, section "Thème & design tokens")

## Conventions

- **Couche données** : un repository dans `lib/data/`, un hook dans `hooks/`, jamais d'accès
  direct aux données mockées depuis un composant. Détail complet dans
  [README.md](README.md#couche-données--convention-à-respecter-sur-les-prochaines-fonctionnalités).
- **Composants** : `components/<écran>/` pour les composants spécifiques à un écran,
  `components/ui/` pour les primitives réutilisables, `components/layout/` pour la coquille
  applicative (header, nav).
- **Documents de référence hors code** (`Charte-abeil/`, `documentation-conges/`) : toujours
  `.gitignore`, jamais commités — le second peut contenir des données de paie réelles.
- **TypeScript strict**, ESLint + Prettier (`prettier-plugin-tailwindcss`) — `npm run lint`,
  `npm run typecheck`, `npm run format` avant tout commit.

**"Vérifier les fiches de paie" — comparaison de soldes CP/RTT par employé (25/08/2026)** :
Vincent, à partir d'une capture de fiche de paie réelle (colonnes Droit/Pris/Solde par catégorie) —
"L'objectif est de pouvoir vérifier que les données sur les fiches de paie du mois sont iso. Je
pense qu'il faut reprendre tous les soldes par employé : Soldes mois précédent / Soldes du mois en
cours / mouvement du mois / le 0 mouvement est important". Passé par un plan validé avant
implémentation (voir échange complet) — décision actée : un seul CP combiné (pas de split "CP n /
CP n-1+n-2" comme sur la fiche de paie, cf. `questions.md`), calcul rétrospectif exact plutôt qu'une
approximation limitée à la période en cours.

- **Moteur de solde généralisé** (`lib/data/soldes.repository.ts`) — `fetchSoldes`,
  `fetchHistoriqueCp`, `fetchHistoriqueRtt` gagnent un paramètre optionnel `dateReference?: Date`
  (défaut `new Date()`, comportement inchangé pour tous les appelants existants). Le moteur ancrait
  déjà tout son calcul interne (accrual, ancienneté, report) sur une `reference` threadée en
  paramètre — seul le point d'entrée figeait `aujourdhui = new Date()` en dur ; remplacé par
  `aujourdhui = dateReference ?? new Date()`, un changement additif et à faible risque.
- **`fetchComparaisonSoldes(periode)`** (`lib/data/exportsPaie.repository.ts`) — pour chaque
  utilisateur **actif** (pas seulement ceux avec des lignes transmises sur l'export — "le 0
  mouvement est important", donc tous les actifs apparaissent, y compris à 0), calcule le solde
  CP/RTT "tel qu'il était" fin du mois précédent et fin du mois en cours (`dateReference` = veille
  du `periode.debut` / `periode.fin`), et le mouvement (différence). CPA exclu (absent de la fiche
  de paie).
- **`VerifierFichesPaiePage.tsx`** — nouvelle section "Soldes" (tableau collaborateur × CP/RTT ×
  Mois précédent/Mois en cours/Mouvement, `formatMouvement` avec signe explicite "+"/"-"/"0"),
  affichée **indépendamment de l'existence d'un export** (contrairement au détail ligne par ligne
  existant, qui reste scopé à l'export généré) — le solde calculé par l'app existe et vaut la peine
  d'être vérifié même avant transmission. Les deux contrôles coexistent : macro (solde global) au-
  dessus, micro (congé par congé, "Ça matche"/"Écart") en dessous, inchangé.
- Vérifié en navigateur : juillet 2026 (période transmise) affiche les deux sections ensemble ; août
  2026 (pas encore transmis) affiche "Soldes" quand même, avec le message "Aucun export généré"
  seulement sous la partie détail. Mouvements à 0 explicitement affichés ("0 j", jamais masqués/vides).
  `tsc`/`eslint`/`npm run build` clean.

**Correction — "Vérifier les fiches de paie" ne comptait aucun mouvement (25/08/2026)** :
Vincent — "on ne prend pas en compte les congés exportés ? Olivier devrait avoir -0,5j dans ses CP
et salarié test 2 jours en plus suite a la régul / il faut aussi afficher les CPA". Bug réel, pas un
malentendu : tous les mouvements CP/RTT affichaient "0 j" quelle que soit la période.

- **Cause racine** : `sommeJours` (`soldes.repository.ts`, cœur du calcul de consommation, appelé
  partout dans le fichier) filtrait sur le statut **actuel** de la demande en base
  (`.eq("statut", statuts)`), pas sur son statut **tel qu'il était à la date demandée**. Résultat :
  interroger "solde au 31/07" et "solde au 31/08" utilisait le MÊME statut courant dans les deux cas
  — une demande régularisée (annulée) aujourd'hui disparaissait du calcul même pour une date
  antérieure à cette régularisation, faisant mécaniquement ressortir un mouvement à 0 partout.
- **Correctif** : `sommeJours` récupère désormais toutes les demandes de la période (sans filtrer
  par statut), puis détermine pour chacune son statut "à la date de référence" via le journal
  `decisions_demande` (la dernière décision avec `decide_le <= dateReference`), avec repli sur le
  statut actuel + `date_decision` pour les demandes décidées avant l'introduction du journal (même
  convention que le feed de `DetailCongePanel`). Les 11 appels de `sommeJours` dans le fichier
  (`fetchSoldes`, `fetchSoldeAnticipe`, `fetchHistoriqueCp`) mis à jour pour lui passer la date de
  référence déjà en contexte (`aujourdhui`/`reference`) — aucun changement de comportement pour un
  appel "maintenant" (aucune décision ne peut avoir eu lieu dans le futur).
- **CPA ajouté** au comparatif "Vérifier les fiches de paie" (`fetchComparaisonSoldes`,
  `VerifierFichesPaiePage.tsx`) — initialement exclu (absent de la fiche de paie photographiée),
  Vincent le veut quand même affiché à côté de CP/RTT.
- Vérifié en navigateur : les mouvements ne sont plus figés à 0 (ex. Salarie Test CP -18 j en août,
  Olivier Test -16,5 j) — les gros chiffres du jour reflètent l'activité de test intense de cette
  session (beaucoup de décisions prises aujourd'hui même, 25/08, donc "hors" du solde au 31/07 mais
  "dans" celui au 31/08/≈maintenant), pas une anomalie. `tsc`/`eslint`/`npm run build` clean.

**Correction — "mouvement" ancré sur l'export réel, pas un diff de solde global (25/08/2026)** :
Vincent a repris l'objectif en détail — "Delphine envoie les mouvements de congés qui ont eu lieu
pendant le mois au comptable (export CSV) ; le comptable crée les fiches de paie en conséquence, qui
contiennent les soldes ; Delphine doit vérifier que les soldes sont ok, que les jours consommés sont
bien implémentés et que les jours acquis sont bien pris en compte [...] chaque mois contrôler qu'il
n'y a pas un écart qui se crée entre le solde de l'outil et les soldes comptable." Signalé avec un
exemple concret (0,5j CP d'Olivier transmis en juillet, absent de la vérif) — après clarification
(question posée), le "mouvement" ne doit plus être un différentiel générique de solde (qui peut
capter des mouvements sans rapport, ex. une demande d'un autre mois validée le même jour), mais
**exactement ce qui a été transmis dans CET export**.

- **`fetchMouvementsExport(exportId)`** (`exportsPaie.repository.ts`) — somme signée des
  `export_paie_lignes` de l'export, par collaborateur et par type (CP/RTT/CPA) — `jours_inclus`
  positif (transmission normale) réduit le solde donc `-jours_inclus` ; négatif (correction/retro)
  le restitue.
- **`fetchComparaisonSoldes(periode, exportId)`** — `mouvement` vient désormais de
  `fetchMouvementsExport` (0 si `exportId` est `null`, aucune période sans export généré n'a de
  mouvement à vérifier) ; `moisPrecedent`/`moisEnCours` restent calculés indépendamment via le
  moteur de solde général (`fetchSoldes`, capture bien l'acquisition du mois). Les 3 valeurs restent
  volontairement indépendantes plutôt que l'une dérivée des autres : **la cohérence entre elles EST
  le contrôle** — `solde précédent − mouvement ≈ solde en cours` doit se vérifier à l'œil, un écart
  est justement ce qu'il faut détecter.
- Vérifié en navigateur (juillet 2026, export réel généré via SQL) : Salarie Test — solde précédent
  49 j, mouvement -2 j (exactement les "2 j transmis" du contrôle ligne par ligne juste en dessous),
  solde en cours 47 j → 49 − 2 = 47, cohérent. Olivier Test affiche 0 mouvement en juillet, à raison :
  son congé du 30/07 n'a été validé que le 25/08, donc absent de l'export de juillet — pas un bug,
  confirme que le mouvement colle bien au contenu réel de l'export. `tsc`/`eslint`/`npm run build`
  clean.

**Correction — "Générer l'export" figé une fois transmis, plus jamais le backlog live (25/08/2026)** :
Vincent — "la demi journée d'Olivier est quand même affichée dans l'export de juillet... ya un
soucis" (repris ensuite : "donc la 0,5j d'Olivier devrait même pas apparaître dans l'export de
juillet" — confirmé). Root cause : `CongesPaiePage` (source de "Générer l'export") interrogeait
toujours le backlog LIVE (`fetchCongesATransmettre`, "ce qui reste à transmettre maintenant"), même
pour une période DÉJÀ transmise — le congé d'Olivier (30/07, validé seulement le 25/08, donc après
la génération réelle de l'export de juillet) y réapparaissait comme repêchage alors qu'il n'a jamais
fait partie de cet export.

- **`figeParExport`** (`sourceTransmission && Boolean(exportId)`) — nouveau mode dans
  `CongesPaiePage.tsx` : une fois l'export généré, les 3 tableaux + le CSV se sourcent sur
  `fetchCheckFichesPaie(exportId)` (le contenu réel et immuable d'`export_paie_lignes`), plus sur le
  live. Catégorisation période courante/repêchage/corrections refaite sur le signe de
  `jours_inclus` (négatif = correction) plutôt que sur le statut ACTUEL de la demande (qui peut
  changer après coup sans toucher l'export d'origine).
- **Bug corrélé trouvé pendant la vérif** : même une fois la bonne demande placée dans le bon
  tableau, `grouperParCollaborateur` remettait son total à 0 — le garde interne excluait toujours les
  demandes au statut LIVE "annulé", y compris en mode figé (Salarie Test, transmis "en positif" en
  juillet puis régularisé depuis : son "2 j" retombait à 0 dans le tableau alors que l'export réel
  les contenait bien). `inclureAnnuleDansTotal` forcé à `true` en mode figé (les 3 tableaux) pour ne
  plus laisser le statut courant invalider un montant déjà réellement transmis.
- `previsionTransmission` (DetailCongePanel) masquée en mode figé — plus de "si on transmettait
  maintenant" à prévisualiser, c'est déjà transmis. `lignesTransmissionParId`/`selection` re-sourcés
  sur les demandes réellement affichées (figées ou live selon le mode) plutôt que sur le backlog live
  inconditionnellement.
- Vérifié en navigateur : juillet (déjà transmis) — Olivier absent partout, Salarie Test affiche
  "2 j" (plus 0), CSV export contient exactement une ligne "Salarie Test → 2 j (16/07 au 17/07/26)".
  Août (pas encore transmis, "Brouillon - non transmis") — comportement live inchangé, Olivier
  toujours visible en repêchage (correct, il sera capté au prochain "Transmettre"). `tsc`/`eslint`/
  `npm run build` clean.

**Chantier "Vérifier les fiches de paie" — mis en pause le 25/08/2026, reprise à prévoir** :
synthèse de toute la session du jour sur ce sujet, avant pause explicitement demandée par Vincent
("on a pas fini cette section on affinera plus tard"). Regroupe plusieurs entrées éclatées
ci-dessus en un seul point de repère.

**Objectif métier** (formulé par Vincent en cours de route, à retenir pour la suite) : chaque mois,
Delphine transmet au comptable les mouvements de congés du mois (CSV, "Générer l'export") ; le
comptable établit les fiches de paie en conséquence, qui affichent des soldes (Droit/Pris/Solde par
catégorie — CP n / CP n-1+n-2 / RTT, format observé sur une vraie fiche de paie). Delphine doit
pouvoir, chaque mois, vérifier en un coup d'œil que le solde de l'outil colle à celui du comptable —
et détecter tôt un écart qui se serait créé entre les deux.

**Ce qui a été construit aujourd'hui** :

1. Section "Soldes" dans `VerifierFichesPaiePage.tsx` — par collaborateur actif, CP/RTT/CPA : solde
   fin de mois précédent, solde fin de mois en cours, mouvement du mois (jamais masqué à 0).
2. Moteur de solde généralisé pour accepter une date de référence passée (`fetchSoldes`,
   `fetchHistoriqueCp`, `fetchHistoriqueRtt` — paramètre `dateReference` optionnel, défaut inchangé).
3. `fetchComparaisonSoldes(periode, exportId)` — solde précédent/en cours calculés indépendamment via
   le moteur général ; mouvement ancré sur le contenu réel de l'export (`fetchMouvementsExport`,
   `export_paie_lignes`), pas un différentiel générique — décision actée après clarification, pour
   que le mouvement affiché soit strictement ce que le comptable a reçu ce mois-ci.
4. `CongesPaiePage` (source de "Générer l'export") gagne un mode figé (`figeParExport`) : une fois
   l'export généré, les 3 tableaux + le CSV reflètent exactement `export_paie_lignes`, plus jamais le
   backlog live (`fetchCongesATransmettre`), qui peut diverger après coup.

**2 bugs réels trouvés et corrigés en cours de route** (pas des malentendus — vérifiés par Vincent
sur des cas concrets) :

- `sommeJours` (cœur du calcul de consommation CP/RTT, `soldes.repository.ts`) filtrait sur le
  statut ACTUEL de la demande plutôt que sur son statut à la date demandée — tout mouvement
  ressortait à 0 quelle que soit la période. Corrigé via replay du journal `decisions_demande`.
- `grouperParCollaborateur` (`CongesPaiePage.tsx`) — même famille de bug, sur le nombre de jours
  cette fois : son garde interne excluait les demandes au statut LIVE "annulé" même en mode figé, ce
  qui remettait à 0 le total d'une demande pourtant réellement transmise (positive) puis régularisée
  depuis. `inclureAnnuleDansTotal` forcé à `true` en mode figé.

**Ce qui N'A PAS été fait/vérifié — à reprendre** :

- **CP n / CP n-1+n-2** : toujours un seul total CP combiné, pas de split par ancienneté du solde
  comme sur la vraie fiche de paie (décision actée de ne pas s'y attaquer maintenant, voir
  `questions.md` — le report CP est à un seul niveau dans le moteur actuel, un vrai split demanderait
  de revoir ce moteur).
- **`fetchHistoriqueCp`/`fetchHistoriqueRtt`** ont bien le paramètre `dateReference`, mais leurs
  propres requêtes internes de construction du ledger mensuel (les lignes `.eq("statut", ...)` autour
  de 867/1059/1243 dans `soldes.repository.ts`) n'ont PAS reçu le même correctif que `sommeJours` —
  latent, sans impact aujourd'hui puisque `fetchComparaisonSoldes` passe par `fetchSoldes` et non ces
  deux fonctions, mais à corriger si un futur usage leur passe une `dateReference` passée.
- **"Quels congés transmettre" n'a pas de mode figé** — contrairement à "Générer l'export", cet
  onglet continue d'afficher le backlog live même pour une période déjà transmise. Comportement
  peut-être voulu (l'onglet sert justement à repérer ce qui reste à transmettre, période close ou
  pas), mais pas explicitement tranché avec Vincent — à confirmer.
- **Correction jamais vue en conditions réelles dans le tableau figé** : la régularisation de
  Salarie Test (16/07-17/07) n'a jamais été elle-même transmise dans un export réel (août n'a pas
  encore été transmis au moment de la pause) — la logique de catégorisation "corrections" en mode
  figé (`jours_inclus < 0`) est vérifiée par lecture de code, pas par un cas réel observé à l'écran.
- **Aucun audit de bout en bout** des soldes pour tous les collaborateurs/tous les mois — seuls
  juillet et août ont été spot-vérifiés sur les points signalés par Vincent, pas une passe
  exhaustive.
- Format Droit/Pris/Solde de la vraie fiche de paie simplifié à Solde précédent/Mouvement/Solde en
  cours (3 valeurs, pas de Droit/Pris détaillés séparément) — à revalider une fois Vincent en usage
  réel, si le niveau de détail s'avère insuffisant pour vraiment "checker que les jours sont bien
  pris en compte dans la FDP".

Voir aussi `Backlog.md` (item ajouté) et `questions.md` (les points ci-dessus qui nécessitent une
décision de Vincent avant de reprendre).

**Mise en cohérence design system — "Vérifier les fiches de paie" (25/08/2026)** : demande explicite
de reprendre le tableau et la représentation des types de congé selon les conventions déjà établies
ailleurs dans l'app (`components/demandes/TypeBadge.tsx`), avant de continuer sur le fond.

- **Section Soldes** : la colonne "Type" affichait "CP"/"RTT"/"CPA" en texte brut — remplacée par une
  pastille `TypeBadge` (`variant="pill"`, même code couleur que "Suivre les soldes"). Les valeurs
  "Mois en cours"/"Mouvement" reprennent la couleur du type (`classeTexteTypeBadge`) plutôt qu'un gris
  générique, et chaque ligne se teinte légèrement au survol (`classeFondSurvolTypeBadge`, même
  mécanique que `HistoriqueTable`). Rendu refactoré en boucle sur `TYPES_SOLDE` (`["CP","RTT","CPA"]`)
  plutôt que 3 blocs JSX dupliqués.
- **Détail par congé** (liste dépliable sous chaque collaborateur) : le type de congé était en texte
  brut ("CP" en gras) — remplacé par la même pastille `TypeBadge`, avec dérivation CPA
  (`type === "CP" && isAnticipation`) comme partout ailleurs dans l'app.
- Vérifié en navigateur : pastilles colorées (CP bleu, RTT vert, CPA gris) visibles dans les deux
  sections, valeurs "Mois en cours"/"Mouvement" teintées par type. `tsc`/`eslint`/`npm run build`
  clean.

**Incohérence de fond trouvée et documentée (25/08/2026, chantier resté en pause — pas corrigée)** :
Vincent, une fois août réellement transmis — "Delphine : mois précédent 62, mois en cours 47,
mouvement -1. C'est pas logique." Investigation (`Suivre les demandes`, pas un bug de calcul) : les
15 j d'écart (62 − 47) se retrouvent exactement dans 3 CP validés de Delphine entre les deux
instantanés — 21/09→25/09 (5 j), 16/09 (0,5 j), 31/08→11/09 (9,5 j, celle avec 1 j transmis en août)
= 15 j pile. Le "mouvement" (1 j) ne recolle pas avec le delta de solde (15 j) parce que ce sont deux
notions différentes de "solde" mélangées dans le même tableau :

- **Solde interne à l'outil** (`fetchSoldes`, moteur déjà utilisé partout ailleurs — Accueil, Suivre
  les soldes) : décompte le CP dès la validation, y compris des congés dont la date est dans le
  futur et jamais encore transmis au comptable (ici, les 2 congés de septembre).
- **Ce que le comptable connaît réellement** : uniquement la somme des `export_paie_lignes`
  effectivement envoyées jusqu'ici.

Pour que "Solde précédent"/"Solde en cours" soient vraiment comparables à une fiche de paie, il
faudraient les baser sur le cumul des exports réellement transmis (comme le "mouvement" l'est déjà
depuis la clarification précédente), pas sur l'engagement live du moteur de solde général — sinon
un écart comme celui-ci est structurellement garanti dès qu'un congé futur est validé avant d'être
transmis. Corrélé à la question déjà ouverte dans `questions.md` ("Format Droit/Pris/Solde... à
revalider") — non corrigé, chantier resté en pause à la demande de Vincent.

## Accueil — solde théorique confirmé pour la popin "Suivre mon solde" (05/09/2026)

Question ouverte depuis le 20/08/2026 (voir ancien `questions.md`) : fallait-il proposer au
collaborateur un switch Réel/Théorique sur la popin "Suivre mon solde" de l'Accueil, comme c'est
déjà le cas côté "Suivre les soldes" (vue manager) ? **Tranché par Vincent : le solde théorique
suffit**, pas de switch à ajouter sur cette popin — aucun changement de code, comportement actuel
conservé tel quel.

## Calendrier — clarification du modèle CPI/DJI, il n'y a plus de CPI (05/09/2026)

Question ouverte depuis le 25/08/2026 sur le modèle des jours imposés (voir ancien
`questions.md`) : **tranchée par Vincent**, avec un recadrage plus simple que tout ce qui avait été
esquissé jusqu'ici.

- **DJI (demi-journées imposées) ne déduisent aucun solde CP/RTT** — c'est le comportement voulu,
  pas un bug (contrairement à ce que notait la précédente analyse, qui supposait que 3 des 10
  demi-journées imposées devaient être décomptées comme du RTT).
- **Il n'y a plus de CPI (congés payés imposés) au sens strict du terme.** La semaine de congé
  obligatoire n'est plus un mécanisme imposé par l'admin (table `conges_imposes`, calendrier) :
  chaque collaborateur la pose lui-même comme un CP normal, information communiquée hors de l'app —
  le moteur de solde existant la déduit donc déjà correctement, sans rien à coder.
- **Conséquence déjà appliquée** : la cible "nombre de CP imposés" a été mise à 0 dans Paramétrer >
  Congés & RTT. `CalendrierPage.tsx` masque déjà la section de configuration CPI quand cette cible
  est à 0 (`cibleJoursCpi ?? 0` + `{cibleJoursCpi > 0 && (...)}`, ligne ~417/726) — vérifié en
  navigateur le 05/09/2026 : la légende du calendrier admin n'affiche plus que DJI et Jours fériés,
  plus de carte "Congés imposés". Rien à corriger sur ce point.
- **Le code CPI est conservé en dormance** (table `conges_imposes`, repository, UI masquée mais pas
  supprimée) — décision explicite de Vincent : "on garde le concept de CPI même si il ne sert plus
  à rien, mais cela peut revenir". Pas de nettoyage de code mort à faire pour l'instant.
- **L'ancien plan de correctif imaginé pour ce sujet est caduc** (CPI recompté comme du CP, "RTT
  imposées" séparées des DJI, flag `deduit_du_solde`) — reposait sur une lecture erronée du besoin,
  à ne pas reprendre.

## Fiche utilisateur — refonte + conventions de formulaire "popin" (05/09/2026)

Refonte complète de la fiche utilisateur (`UtilisateurFichePage.tsx`, devenue la seule version —
l'ancienne implémentation et la route brouillon `/utilisateurs2` ont été supprimées), plus la
création d'un utilisateur passée en popin (`NouveauUtilisateurModal`, exportée par le même fichier,
utilisée sur la page Utilisateurs). La route `/parametrer/utilisateurs/nouveau` a été supprimée : la
création ne se fait plus que par la popin (testé de bout en bout — champs obligatoires, format
email, CDD + date de sortie, solde initial avec mois/année + CP/RTT/CPA, vérifié en base).

Au passage, un **vocabulaire de style de formulaire** s'est stabilisé, désormais considéré comme la
référence à reprendre pour tout formulaire de l'app (déjà réappliqué à `CongesRttPage.tsx` le même
jour — voir plus bas) :

- **Cards "coins carrés"** : `bg-surface-card border-ink-300/60 flex flex-col gap-{3|5} border p-5`
  — pas de `rounded-card`/`shadow-sm` (ancien style, encore présent ailleurs dans l'app à l'heure où
  ceci est écrit).
- **Titre de card** : `text-abeil-navy text-sm font-bold` (pas de `text-lg font-semibold text-ink-900`).
- **Label de champ** : `text-abeil-navy text-sm font-bold` (un `<label>` direct, plus le composant
  `FieldLabel` — celui-ci reste utilisé ailleurs dans l'app pour l'instant, mais n'est plus le
  standard des nouveaux formulaires).
- **Sélecteurs** : `SelectPille` (`components/ui/SelectPille.tsx`) partout, plus `Select` — pilule,
  largeur au contenu (`className="w-fit !py-2.5 !pr-8 !pl-3 !text-sm"` pour caler la hauteur sur
  celle d'un `Input`), `borderClassName="border-slate"` (vert bouton, pas de couleur par valeur :
  ce codage couleur est réservé aux types de congés via `TypeBadge`, sans équivalent pour
  rôle/nature de contrat/période de référence), `chevronClassName="text-abeil-navy"`,
  `hoverClassName="enabled:hover:bg-surface-app"`.
  - **Bug trouvé sur `SelectPille`** : son wrapper `<div className="relative inline-block">`
    n'imposait pas sa propre largeur — dans un parent CSS Grid (`justify-items: stretch` par
    défaut), il s'étirait à la largeur de la colonne, décalant le chevron loin du bord du `<select>`
    réel (resté à sa largeur de contenu). Corrigé en ajoutant `w-fit` au wrapper.
  - **Bug trouvé sur `Select`** (`components/ui/Select.tsx`) : son `className` s'applique au `<div>`
    conteneur, pas au `<select>` lui-même — impossible d'y personnaliser la bordure/le fond via ce
    prop (seule la taille du conteneur passe). C'est ce qui a motivé la bascule complète vers
    `SelectPille` plutôt que de patcher `Select` au cas par cas.
- **Champs texte/nombre/date** : contour vert bouton via `!border-slate` (important nécessaire —
  sinon `border-ink-300` du composant `Input` gagne selon l'ordre de génération Tailwind, pas
  l'ordre d'apparition dans la chaîne de classes). Largeur réduite au type (`w-16`/`w-20`/`w-40`/
  `max-w-72`), jamais `w-full` par défaut. Flèches de spinner natives retirées sur les champs
  numériques courts via `[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none
[&::-webkit-outer-spin-button]:appearance-none`.
- **En-tête de popin bleu marine** : nouveau composant partagé `EnTeteModalNavy` (local à
  `UtilisateurFichePage.tsx`) — `bg-abeil-navy`, titre blanc gras, croix `text-white/70`. Remplace
  le `title` par défaut de `Modal` (barre blanche, texte noir, croix grise) via son prop `header`.
  Utilisé par les 5 popins de la fiche (création + Modifier nature/durée + Modifier l'identité +
  Modifier le rôle + Fin de contrat) — appliqué après un audit explicite de cohérence demandé par
  Vincent ("checke que toutes popin de modifications sont iso... avec la popin création").
- **Fond gris derrière les cards, dans une popin** : `bg-surface-app` en négatif de marge pour
  reprendre tout le corps scrollable de `Modal` malgré son padding — **attention à l'asymétrie** :
  le corps de `Modal` avec `header` fait `px-6 py-4` (24px horizontal, **16px** vertical, pas 24) ;
  un `-m-6` uniforme (24px partout) déborde de 8px en haut/bas et peut être rogné par le
  `overflow-y-auto` du parent. Utiliser `-mx-6 -my-4` (asymétrique, aligné sur le vrai padding).
- **Bouton de validation sticky : essayé, abandonné** (même session) — `position: sticky` s'ancre
  au bord de PADDING du plus proche ancêtre scrollable, pas à son bord réel ; une marge négative sur
  l'élément sticky lui-même ne change rien à ce repère (seul un `bottom` négatif le ferait), ce qui
  rendait le calage pénible pour un gain visuel marginal. Revenu à un bouton simple en fin de
  formulaire, identique en popin et en page.

**Autres décisions notables de cette refonte** (`UtilisateurFichePage.tsx`) :

- Rôle rebaptisé "Collaborateur·rice" partout où il désigne le rôle applicatif (pas "Espace
  Salarié", conservé comme nom de section/produit, ni le libellé de connexion).
- "Fin de contrat" : nouvelle colonne `date_fin_contrat`, gèle l'acquisition de solde au-delà du
  mois choisi (`moisLimite` dans `soldes.repository.ts`), bloque l'accès (`proxy.ts`), archive si la
  date est passée/aujourd'hui. Remplace l'ancien bouton "Archiver" (supprimé, y compris
  `archiverUtilisateurAdmin` côté repository).
- Historique Nature du contrat/Durée de travail : sélecteurs mois + année (`MOIS_LABELS`/
  `anneesSelectionnables`) plutôt qu'un `<input type="date">` — une date d'effet est de toute façon
  arrondie au 1er du mois (`moisEffet`), un jour précis n'a pas de sens ici.
- Garde-fou "toujours un administrateur actif" étendu à la définition d'une fin de contrat (en plus
  de la rétrogradation de rôle) — **client-only** (calculé dans `Formulaire` via
  `useUtilisateursAdmin()`), pas encore renforcé côté base/RLS.

**Réappliqué le même jour à `CongesRttPage.tsx`** (demande explicite : "on applique les styles de
la popin dans le contexte d'une page") — cards `BlocAcquisition`/`BlocObjectifsCalendrier` passées
en coins carrés, titres en navy gras, `FieldLabel`/`Select` remplacés par des labels navy gras et
des `SelectPille`, contour vert bouton sur tous les `Input` (y compris les petits champs inline de
`LigneFormulaireAnciennete`). Import `FieldLabel` retiré (devenu inutile dans ce fichier).

## Navigation niveau 1 — masquée (pas grisée) pour un rôle sans droit (07/09/2026)

`HeaderBar.tsx` affichait "Suivre"/"Paramétrer" en grisé (`<span>` désactivé, tooltip "Bientôt
disponible") pour un collaborateur sans droit sur ces sections, plutôt que de ne pas les afficher
du tout. Changé sur demande explicite ("on n'affiche pas les éléments de navigation principale
auxquels [le collaborateur] n'a pas de droit") : `niveau1Items` est maintenant filtré sur `href !==
null` avant le rendu — un collaborateur ne voit plus que "Poser" dans le header, les deux autres
liens n'existent plus dans le DOM (pas juste désactivés visuellement). `getNiveau1Items`
(`niveau1.ts`) inchangé, seule la consommation dans `HeaderBar.tsx` a changé.

## Calendrier — DJI reprend la couleur de CPI (07/09/2026)

Demande explicite, dans la continuité de la clarification CPI/DJI du 05/09/2026 (plus de CPI actif,
DJI reste le seul mécanisme d'imposition visible sur le calendrier) : `--color-dji` passé de violet
(`#9b8bc4`) au bleu slate de `--color-cpi` (`#496580`), en valeur littérale dupliquée plutôt qu'une
référence `var()` — même principe déjà en place pour RECUP/EVT_FAM (`app/globals.css`). `--color-cpi`
lui-même n'est pas retiré (le concept CPI reste en dormance dans le code, voir décision du
05/09/2026) — seule la teinte utilisée à l'écran pour DJI change. Vérifié en navigateur sur
`/parametrer/calendrier2` : pastilles DJI en bleu slate.

## Bug RLS : un collaborateur ne voyait jamais ses propres transmissions paie (07/09/2026)

Signalé par Vincent : "dans l'historique utilisateur des demandes, aucun congé n'est signifié
comme passé en paie". Root cause identifiée par comparaison — "Suivre les demandes" (vue
admin/manager) affichait bien le badge "Transmis", mais le même collaborateur consultant son
propre `/historique` n'en voyait jamais aucun.

**Cause** : aucune policy RLS n'autorisait un rôle `salarie` à lire `export_paie_lignes` ni
`exports_paie`, même pour ses propres lignes — seules 3 policies "manager et admin lisent
tout"/"admin gère tout" existaient sur chacune des deux tables. `fetchLignesTransmissionParDemande`
(utilisée par `HistoriquePage.tsx`), appelée par un salarié pour lui-même, recevait donc
silencieusement 0 ligne (pas d'erreur — RLS filtre, ne bloque pas la requête).

**Plus grave que le badge manquant** : `sommeTransmis`/`fetchLignesTransmises`
(`soldes.repository.ts`) — qui calculent le **solde réel** (`.valeur`) affiché à un collaborateur
sur son propre Accueil — lisent les deux mêmes tables avec le même filtre RLS. Un collaborateur
consultant son propre solde réel ne pouvait donc jamais voir ses propres transmissions comptées
dedans, potentiellement faussant ce solde (pas juste un défaut d'affichage dans l'historique).

**Correctif** (`supabase/schema.sql`) : deux nouvelles policies SELECT, scopées à "ses propres
lignes" via `demandes_conges.utilisateur_id = my_utilisateur_id()` :

- `export_paie_lignes: salarié lit ses propres lignes`
- `exports_paie: salarié lit les exports où il apparaît` (nécessaire séparément — la requête
  embarque `exports_paie` en jointure imbriquée ; sans cette policy, la jointure remonte vide et la
  ligne est ignorée côté client même une fois la première policy en place)

Migration appliquée par Vincent en direct dans Supabase (pas de fichier de migration séparé dans le
repo, `schema.sql` mis à jour en conséquence comme à chaque changement de schéma). **Vérification
visuelle en attente** — nécessite une reconnexion avec `test-salarie@abeil.local` pour confirmer le
badge "Transmis" sur l'historique personnel et la valeur du solde réel.

## Congés & RTT — enregistrement global sur bandeau sticky (07/09/2026)

Demande explicite : "remplacer tous les enregistrer associé à chaque pavé par un enregistrer
global sur un bandeau sticky en bas". Les 3 blocs de réglage (`BlocAcquisition` ×2 pour CP/RTT,
`BlocObjectifsCalendrier` pour CPI/DJI) avaient chacun leur propre `<form>`, bouton "Enregistrer"
et état "modifié"/erreur/succès indépendants.

**Approche retenue** : garder l'état local et la validation de chaque bloc (rien à dupliquer côté
parent), mais remplacer leur `<form onSubmit>` par un `<div>` et exposer une méthode `enregistrer()`
via `forwardRef`/`useImperativeHandle` (type partagé `BlocReglageHandle`) — le bloc reste seul
responsable de valider ses propres champs et d'afficher son erreur locale le cas échéant, il
retourne juste `true`/`false` à l'appelant. Chaque bloc reçoit aussi un prop `onModifieChange`
(branché directement sur un `setState` du parent, pas besoin de `useCallback`) pour remonter son
état "modifié" — `CongesRttPage` agrège les 3 flags en un seul `modifieGlobal` (OU logique) qui
pilote le bouton du bandeau global.

Le bandeau lui-même : `sticky bottom-0`, bleed en marge négative (`-mx-3 px-3`) pour reprendre la
largeur malgré le `px-3` d'`AppShell` — contexte page pleine, pas de padding de `Modal` à
compenser (contrairement au bandeau abandonné sur la popin fiche utilisateur le 05/09/2026, où le
problème venait justement de cette compensation). Au clic, `Promise.all` sur les 3 `ref.current
.enregistrer()`, un message de succès/erreur global agrégé, bouton redésactivé après un
enregistrement réussi. Testé en direct (navigateur) : activation/désactivation du bouton au
changement, sauvegarde effective des 3 blocs, message de succès.

Au passage : la phrase "Les règles ne se cumulent pas entre elles : seule la plus favorable au
collaborateur s'applique" retirée du texte d'aide du bloc Ancienneté (demande explicite).

## Administration des FAQ (07/09/2026)

Nouvelle page Paramétrer > FAQ (`FaqAdminPage.tsx`, route `/parametrer/faq`), reprend l'item
Backlog "Administration des FAQ" (21/08/2026) — `FaqCard.tsx` (Accueil) affichait jusqu'ici un
contenu 100% en dur, non gérable.

- **Table `faqs`** (question, réponse, `publie` défaut `false`, `ordre`) — RLS : lecture des FAQ
  publiées pour tout authentifié, lecture/écriture totale pour manager/admin (même policy shape que
  `regles_anciennete`/`objectifs_calendrier`). Une seule fonction de lecture (`fetchFaqs`) sert les
  deux usages (Accueil collaborateur vs Paramétrer admin) — le filtre "publiées seulement" se fait
  entièrement côté RLS (deux policies SELECT combinées en OR), pas de branche applicative séparée.
- **Drag and drop natif** (07/09/2026, première fois dans ce codebase — aucune librairie DnD
  n'était installée, aucun prior art) : HTML5 `draggable`/`onDragStart`/`onDragOver`/`onDrop`, pas
  de nouvelle dépendance. L'aperçu pendant le glisser est un état dérivé (`dragOrder`), pas
  synchronisé via un `useEffect` — le lint `react-hooks/set-state-in-effect` (nouveau sur ce
  projet, rencontré deux fois pendant ce chantier) interdit d'appeler `setState` de façon
  synchrone dans un effect ; corrigé soit en dérivant l'état directement au rendu (`items =
dragOrder ?? faqs`), soit via le pattern React documenté "ajuster l'état pendant le rendu" (guard
  à usage unique, `FaqCard.tsx` pour la sélection par défaut de la 1ère question).
- **Formulaire d'ajout/édition** : même gabarit que `LigneFormulaireAnciennete`
  (`CongesRttPage.tsx`) — ligne dépliée dans une `ListCard`, "Valider"/"Annuler", pas de popin.
  Publication gérée séparément, par un clic direct sur la pastille `Badge` de la ligne (pas dans le
  formulaire) — cohérent avec la demande explicite "en création une FAQ est non publiée" : aucun
  contrôle de publication n'existe à la création, seulement une fois la ligne créée.
- Onglet "FAQ" ajouté à `PARAMETRER_TABS` (`components/layout/tabs.ts`), protection de route déjà
  couverte par le préfixe `/parametrer` dans `proxy.ts` (aucun changement nécessaire là).
- `FaqCard.tsx` reconnectée à `useFaqs()` — ne rend rien tant que le chargement est en cours ou si
  aucune FAQ n'est publiée (plutôt qu'une card vide affichée aux collaborateurs).

Testé en direct (navigateur, compte admin) : création (brouillon par défaut), bascule
publier/dépublier, modification, glisser-déposer avec persistance vérifiée après rechargement,
suppression, disparition de la card Accueil quand aucune FAQ n'est publiée. `tsc`/`eslint`/
`npm run build` clean.

## FaqCard — fond atténué à 50% (07/09/2026)

Demande explicite : fond `bg-[#FCEFB3]` (jaune plein) passé à `bg-[#FCEFB3]/50` sur Accueil — même
principe d'opacité Tailwind qu'ailleurs dans l'app (ex. `bg-cp/15` sur `HistoriqueTable`), rien
d'autre changé sur la card.

## FaqCard/ProchainsJoursOffCard — retouches diverses (07/09/2026)

- **FaqCard** : typo des questions passée à `text-base` (16px, était `text-sm`), texte des
  réponses passé à `text-ink-900` (était `text-ink-500`), séparateurs `divide-y` entre questions
  retirés. Fond débordant revu deux fois : passe désormais SOUS le rail `SideNav` (`z-40`) jusqu'à
  son bord gauche (`data-app-content`/`data-sidenav-spacer` comme repères, padding gauche
  recalculé en JS pour garder le texte à sa place), et s'arrête au bord droit du conteneur
  applicatif (`[data-app-content]`, plafonné à 1180px) plutôt qu'à l'écran physique — un premier
  essai allait jusqu'à `window.innerWidth`, débordant trop loin sur grand écran, corrigé le même
  jour. Au passage, un bug introduit par la connexion à `useFaqs()` a été trouvé et corrigé : le
  recalcul de position ne se redéclenchait jamais une fois les FAQ chargées de façon asynchrone
  (`useEffect` à dépendances `[]`, DOM absent tant que `loading` — corrigé en dépendant de `faqs`).
- **ProchainsJoursOffCard** ("Mon Calendrier", Accueil) : bordure `border-ink-300/60` ajoutée sur
  chaque ligne (reprise d'un essai abandonné en 2024/08 pour une autre raison — non concluant sur
  le sujet d'alors, "juste une bordure voulue" cette fois). Lien "Gérer mes demandes" retiré
  (imports `Link`/`Sheet` nettoyés). **Essai d'adaptation de la hauteur à la zone calendrier,
  explicitement abandonné le même jour** : d'abord un simple étirement flex (`align-items:
stretch`, plus de `h-[604px]` fixe), puis une mesure JS pour n'afficher que le nombre d'items
  tenant sans scroll (`useLayoutEffect`, comptage cumulatif des hauteurs de ligne) — les deux
  annulés sur demande explicite, retour à la hauteur plafonnée à 604px d'origine (20/08/2026).

## Suivre les soldes — croix de fermeture manquante (07/09/2026)

Bug réel trouvé (pas juste cosmétique) : sur "Suivre les soldes", le panneau de détail (branche
`avecAjustement` de `SoldeDetailPanel.tsx`) n'affichait aucun moyen de le refermer. Le bouton croix
existait bel et bien dans le fichier (`headerJsx`, `onClick={onClose}`, `onClose` déjà câblé par
l'appelant) mais cette branche de rendu ne l'incluait jamais — contrairement à une autre branche du
même fichier. Ajout d'un bouton croix dédié (pas le `headerJsx` complet avec avatar/nom, volontai-
rement absent ici par décision antérieure — "pas de bandeau, le nom est déjà visible sur la card
cliquée juste à côté"). Piège rencontré en le plaçant : le `<th>` sticky de la colonne "Jours" du
tableau partageait le même `z-10` et le peignait par-dessus (invisible + non cliquable bien que
présent dans le DOM) — corrigé en passant le bouton à `z-20` avec un fond propre. Au passage,
l'intitulé de colonne "Jours" retiré (redondant avec "Événement"/le montant déjà visible).

Au cours de cette investigation, un état corrompu du serveur de dev (cache Fast Refresh, erreurs de
parsing sur des fichiers pourtant sains sur disque) a été identifié et nettoyé (`rm -rf .next` +
redémarrage) — sans lien avec le code applicatif, juste l'accumulation d'une très longue session.

## Transmissions paie — tableau "Régularisations" aligné sur les autres tableaux (07/09/2026)

`TableauAjustements.tsx` (table dédiée aux régularisations manuelles) était en retard sur les
conventions déjà en place ailleurs sur "Quels congés transmettre" :
- En-tête de colonnes passé au motif "vert header" partagé (`border-slate/30 text-slate
  bg-mint-tint/50`, repris de `HistoriqueTable.tsx`) au lieu du gris neutre d'origine.
- Colonne **Type** ajoutée (point de couleur + code, ex. "● CP" — même pattern que la colonne Type
  de `HistoriqueTable.tsx`, factorisable si un 3e appelant apparaît un jour).
- Colonne durée renommée **"À transmettre"** (ainsi que le même intitulé sur les 3 tableaux
  `HistoriqueTable` de la page, `libelleColonneDuree`) — "Durée"/"Transmis" prêtaient à confusion
  avant transmission effective. Valeur colorée selon le type (`classeTexteTypeBadge`), comme un
  solde.
- Colonne **Date** au format court jj/mm/aa (`formatDateActionCourte`, jusque-là une fonction
  locale à `HistoriqueTable.tsx` — extraite vers `lib/format.ts` pour être réutilisable), style
  aligné sur la colonne "Posé le" (`text-ink-500`, pas de gras). Colonnes À transmettre/Date
  interverties sur demande explicite (À transmettre avant Date).
- Colonne **Paie** ajoutée en dernière position, à `—` comme Statut : les régularisations
  (`ajustements_solde`) sont appliquées immédiatement au solde Réel, jamais via un export paie —
  pas de statut de transmission réel à afficher, mais colonne conservée pour l'alignement visuel
  avec les 3 autres tableaux de la page (Collaborateur/Type/À transmettre/Date/Statut/Paie).

**Pistes de conception notées sans être implémentées** (voir Backlog.md/questions.md) : un statut de
badge "à régulariser" pour une demande déjà transmise puis annulée (`BadgeTransmission`, aujourd'hui
tout-ou-rien, ne regarde pas `statut`), et un statut "partiellement transmis" pour une demande à
cheval sur deux mois dont un seul a été transmis — les deux pistes touchent le même badge et
pourraient se recouper.

## Transmissions paie — renommage "Congés non passés en paie - mois précédents" (07/09/2026)

Titre "Congés consommés non passés sur des périodes précédentes" jugé confus par Vincent (mélangeait
"consommés" et "non passés", pas clair sur ce que la section couvre). Renommé en "Congés non passés
en paie - mois précédents" — reste le nom de section, le nom interne côté code (`repêchage`,
`emptyText="Aucun congé en repêchage."`) est inchangé.

## Authentification — infra SMTP mise en place (07/09/2026)

Chantier Backlog "Authentification : définition de mot de passe / mot de passe oublié" débloqué,
côté infra (le parcours applicatif — email d'invitation, écran de définition de mot de passe, lien
"mot de passe oublié" — reste à développer, non commencé).

**Domaine changé par rapport à la décision du 02/09/2026** : `abeil-bretagne.fr` écarté (impliquait
de coordonner avec Rémy — création de boîte mail + fusion prudente de l'enregistrement SPF avec la
messagerie Abeil existante sans le dupliquer, un domaine ne pouvant avoir qu'un seul enregistrement
TXT SPF) au profit de `citizen-d.fr`, un domaine déjà possédé par Vincent et inutilisé — zéro coût,
zéro risque pour la messagerie d'Abeil, zéro dépendance à Rémy. Sous-domaine dédié
`abeil-conges.citizen-d.fr` plutôt que le domaine racine — isole la réputation d'envoi, et prépare le
passage en multi-tenant évoqué plus tôt dans la session (un sous-domaine par client à terme, ex.
`clientb-conges.citizen-d.fr`).

**Réalisé** : compte Resend créé, domaine `abeil-conges.citizen-d.fr` ajouté et vérifié (DKIM/SPF en
CNAME/TXT, DMARC optionnel posé aussi) — enregistrements DNS ajoutés côté Gandi (zone de
`citizen-d.fr`), piège rencontré et corrigé sur une ligne CNAME : le nom d'hôte cible
(`send.forge.rmta.net`, serveur externe Resend) doit se terminer par un point pour être traité comme
une valeur absolue par Gandi — sans le point, Gandi le traite comme relatif et lui accole
`.citizen-d.fr`, ce qui aurait cassé l'enregistrement. Custom SMTP activé dans Supabase
(Authentication > Emails > SMTP Settings — pas un menu séparé du menu latéral, une sous-section de
la page Emails ; host `smtp.resend.com`, port 465, username `resend`, password = clé API Resend).
Testé de bout en bout : email reçu.

## Authentification — parcours création de compte + mot de passe (07/09/2026)

Suite de la section précédente (infra SMTP) : le parcours applicatif est maintenant construit et
son plomberie (dashboard Supabase + code) fonctionne de bout en bout jusqu'à l'écran de définition
de mot de passe. **Reste à faire à la prochaine session** : test complet (définir le mot de passe →
se reconnecter avec) et passe UI/finitions sur les nouveaux écrans (actuellement au même gabarit
minimal que `/connexion`, jamais retravaillés visuellement).

### Ce qui a été construit

Demande initiale de Vincent : admin crée un compte depuis Paramétrer → email envoyé au
collaborateur avec un lien vers une page de définition de mot de passe (double saisie) ; côté
collaborateur, "mot de passe oublié" avec le même principe (email → lien → double saisie + check).
Passé en mode plan avant implémentation (exploration du code existant via agents, `auth_id` jamais
posé par `creerUtilisateurAdmin`, aucune clé service_role dans le projet jusque-là).

**Architecture retenue** : `supabase.auth.admin.inviteUserByEmail` (API Admin) pour la création par
l'admin — le seul mécanisme qui correspond exactement au besoin (admin déclenche, collaborateur
définit lui-même son mot de passe). Nouveau client Supabase dédié au service_role
(`lib/supabase/admin.ts`, `import "server-only"`, jamais importé côté client, usage cantonné au
seul appel `inviteUserByEmail` — tout le reste, y compris l'écriture de `auth_id`, passe par le
client de session normal de l'admin, RLS déjà en place).

**Nouveaux fichiers** :
- `lib/supabase/admin.ts` — client service_role.
- `app/(app)/parametrer/utilisateurs/actions.ts` — `inviterUtilisateur` (invite + liaison
  `auth_id`) et `envoyerLienReinitialisation` (bouton admin "Envoyer un lien de réinitialisation",
  ajouté en cours de session — cf. ci-dessous).
- `app/auth/confirm/route.ts` — Route Handler partagé qui appelle `verifyOtp` et redirige.
- `app/connexion/confirmer/[type]/page.tsx` — page intermédiaire "Cliquez pour continuer" (voir
  bug ci-dessous pour le pourquoi du segment `[type]`).
- `app/connexion/definir-mot-de-passe/page.tsx` + `actions.ts` — écran partagé invitation/reset,
  double saisie avec validation de correspondance côté client avant tout aller-retour serveur.
- `app/connexion/mot-de-passe-oublie/page.tsx` + `actions.ts` — self-service, anti-énumération
  stricte (retourne toujours `{ envoye: true }`, même message affiché que l'email existe ou non).
- Lien "Mot de passe oublié ?" ajouté sur `app/connexion/page.tsx`.

**Modifiés** :
- `proxy.ts` — nouveau `estRoutePublique()` (préfixe `/connexion/*` + `/auth/confirm`) remplace
  l'ancien exact-match sur `/connexion` ; le "bounce" d'un utilisateur déjà connecté reste restreint
  à `/connexion` exactement (pas toute la famille), sinon une session temporaire posée par
  `/auth/confirm` serait rejetée avant d'atteindre `/connexion/definir-mot-de-passe`.
- `lib/data/utilisateurs.repository.ts` / `lib/types.ts` — `auth_id` exposé (`authId`) pour
  permettre l'affichage conditionnel des boutons d'invitation/réinitialisation sur la fiche.
- `components/parametrer/UtilisateurFichePage.tsx` — invite déclenchée juste après `creer(...)` en
  création ; bandeau "Invitation non envoyée" + bouton "Renvoyer l'invitation" quand `authId` est
  vide (gap comblé dans la même passe : sans ça, un échec d'invite après création réussie laissait
  le collaborateur bloqué sans recours) ; bandeau "Envoyer un lien de réinitialisation" une fois le
  compte activé (`authId` renseigné) — ajouté en cours de session suite à une demande explicite.

### Bug Supabase découvert en testant — troncature des paramètres de requête email

En testant le vrai parcours (premier lien reçu par email), la page de confirmation affichait
systématiquement "Ce lien est invalide" malgré un template email vérifié correct dans l'éditeur du
dashboard. Diagnostic par la source brute de l'email reçu (Gmail → "Afficher l'original") plutôt
que par l'aperçu du dashboard : **tout paramètre de requête au-delà du premier
(`token_hash={{ .TokenHash }}`) dans le `href` du template email est corrompu par le rendu
Supabase** — `&type=...` systématiquement vidé, `&next=...` tronqué avec des points de suspension
insérés en plein milieu du texte (`/connexion/...definir-mot-de-passe`) — reproduit à l'identique
que `type` soit une variable de template (`{{ .Type }}`) ou du texte 100% statique (`type=invite`
écrit en dur), et confirmé sur le HTML brut transmis (donc pas un artefact de l'éditeur du
dashboard ni du rendu de la boîte mail).

**Contournement** : ne plus transmettre `type`/`next` comme paramètres de requête additionnels par
email du tout. `type` est passé en **segment de route** (`/connexion/confirmer/invite` vs
`/connexion/confirmer/recovery`, d'où le dossier `[type]`) plutôt qu'en query string, et `next` est
codé en dur côté serveur (`NEXT_PAR_DEFAUT` dans `app/connexion/confirmer/[type]/page.tsx`) plutôt
que transmis — un seul paramètre de requête reste dans le lien email (`token_hash`), ce qui suffit
à contourner le problème. Les deux templates email et la liste "Redirect URLs" du dashboard ont dû
être repris en conséquence (par Vincent, aucun accès dashboard direct côté Claude) :

```
Invite user  : {{ .SiteURL }}/connexion/confirmer/invite?token_hash={{ .TokenHash }}
Reset Password : {{ .SiteURL }}/connexion/confirmer/recovery?token_hash={{ .TokenHash }}
```
Redirect URLs : `http://localhost:3000/connexion/confirmer/invite` et
`http://localhost:3000/connexion/confirmer/recovery` ajoutées (les entrées précédentes
`/auth/confirm` et `/connexion/confirmer` restent, sans usage direct mais sans gêner).

Après ce correctif : lien cliqué avec succès, page "Cliquez pour continuer" → `/auth/confirm` →
atterrissage confirmé sur l'écran de définition de mot de passe. **Non encore vérifié à ce
stade** : la soumission du nouveau mot de passe elle-même et la reconnexion avec — prévu en tout
début de la prochaine session, avant la passe UI.

### Autres points rencontrés en cours de route

- **Confusion initiale sur la cause du premier échec** : le tout premier test avait aussi échoué,
  mais pour une raison différente et sans lien avec le bug ci-dessus — une session `Olivier Test`
  restée ouverte dans le même navigateur + un double-clic involontaire sur le lien (à usage unique
  par design) ont fait croire un temps à un souci de scanner anti-phishing consommant le lien tout
  seul (hypothèse initialement avancée, cf. page `/connexion/confirmer`, toujours utile en
  soi comme protection standard, mais pas la cause réelle observée ici).
- **Cache Turbopack corrompu** (deux fois cette session) : lancer un `npm run build` (prod) pendant
  qu'un serveur de dev tournait déjà a corrompu le cache partagé sous `.next/` (fichiers `.sst`
  introuvables, erreurs "Persisting failed") — résolu par `rm -rf .next` + redémarrage du serveur de
  dev. Éviter de lancer `npm run build` en parallèle d'un serveur de dev déjà actif sur ce projet.
- **Suppression du compte de test `vincent.mayol@gmail.com`** (avant de commencer les tests) : SQL
  fourni à Vincent (transaction complète) réattribuant d'abord les colonnes `auteur_id`/`decide_par`/
  `genere_par` (NOT NULL, sans cascade) à un autre admin de test avant de supprimer la ligne
  `utilisateurs` — la suppression cascade automatiquement sur les données propres de ce compte
  (demandes, soldes, historique...). Aucun compte `auth.users` associé n'existait (profil créé avant
  ce chantier), donc rien à nettoyer côté Authentication.

## Authentification — passe UI sur les 3 écrans publics (08/09/2026)

Uniformisation visuelle de `/connexion`, `/connexion/mot-de-passe-oublie` et
`/connexion/definir-mot-de-passe` (jusque-là au gabarit minimal type "Apidays" en texte + sous-titre
gris) :

- **Bug corrigé en même temps** : la carte n'était pas centrée verticalement. `min-h-full` sur le
  conteneur ne fonctionnait pas — `body` (`app/layout.tsx`) n'a que `min-height: 100%`, pas
  `height: 100%`, donc la chaîne de pourcentages ne se résout pas et le conteneur se réduisait à la
  hauteur de son contenu. Remplacé par `min-h-screen` (`100vh`, indépendant des ancêtres) sur les
  trois pages.
- **Logo** : `logo-abeil.svg` (utilisé sur `HeaderBar`) est blanc, pensé pour un fond navy — invisible
  sur les cards blanches de ces écrans. Nouvelle version utilisée à la place :
  `Charte-abeil/2026_New_Logo/.../PNG transparents/ABEIL_LOGO_couleur_fond_clair_RVB.png`, recadrée
  (`PIL.Image.getbbox()` pour retirer la marge transparente autour du glyphe, `2552x1532` →
  `1676x710`) et copiée dans `public/logo-abeil-fond-clair.png` — sans ce recadrage, le "A" du logo
  ne s'alignait pas avec le texte en dessous (marge transparente asymétrique dans le fichier source).
  `width`/`height` HTML explicites sur la balise `img` (pas seulement `w-auto` en CSS) pour éviter un
  étirement le temps que le navigateur récupère les dimensions réelles.
- **Titre** : "Bienvenue sur Apidays" / "Mot de passe oublié" / "Définir un mot de passe" en
  `text-abeil-navy text-xl font-semibold` (était `text-ink-500 text-sm`), juste sous le logo,
  calé à gauche (`items-start`, pas centré).
- **Champs** : repris du style déjà en place sur les popins Paramétrer (`UtilisateurFichePage.tsx`)
  — labels `text-abeil-navy text-sm font-bold` (au lieu du `FieldLabel` gris par défaut), `Input`
  avec `!border-slate` (contour vert). Le champ email a perdu son `type="email"` (validation de
  format du navigateur retirée, demande explicite) et gagné un placeholder "votre email".
- **Piège rencontré** : sur `definir-mot-de-passe`, le champ "Confirmer le mot de passe" combine
  `!border-slate` (style de base) ET `error={mismatch}` (bordure rouge `border-status-danger-fg` si
  les deux mots de passe diffèrent) — `!border-slate` avec `!important` écraserait la bordure rouge
  quoi qu'il arrive. Corrigé en rendant `!border-slate` conditionnel (`mismatch ? "" :
  "!border-slate"`), l'indicateur d'erreur reste donc fonctionnel.

**Bug latent découvert et corrigé au passage (`proxy.ts`)** : le logo ne s'affichait pas du tout au
premier essai (icône d'image cassée) — `fetch('/logo-abeil.svg')` renvoyait le HTML de la page de
connexion elle-même plutôt que le SVG. Cause : le matcher du middleware n'excluait que
`favicon.ico`/`icon.svg` par leur nom exact, pas les fichiers statiques de `public/` en général —
une requête d'image sur une page non authentifiée tombait donc dans la même redirection que
n'importe quelle route protégée. Corrigé en excluant par extension
(`.*\.(?:svg|png|jpe?g|gif|webp|ico)$`) plutôt que de lister chaque fichier, pour ne pas retomber
dans le même piège au prochain asset ajouté.

## Authentification — toaster de création, contenu email FR, règle de mot de passe (08/09/2026)

Suite de la passe UI de ce jour, trois ajouts sur le parcours de création de compte :

- **Toaster de confirmation** (`UtilisateursListPage.tsx`) : à la création réussie (`onCreated`),
  affiche "Compte de {Nom} {Prénom} créé. {Prénom} a reçu un e-mail pour initialiser son compte."
  via le composant `Toast` déjà existant (`tone="success"` par défaut), plutôt qu'une simple
  fermeture silencieuse de la popin.
- **Contenu de l'email d'invitation en français** : template Supabase "Invite user" réécrit
  (objet "Créer votre compte sur Apidays-Abeil", corps personnalisé). Personnalisation par
  `{{ .Data.prenom }}` (le nouveau collaborateur) et `{{ .Data.adminPrenom }}` (l'admin à l'origine
  de l'invitation) — ces deux valeurs sont désormais transmises par `inviterUtilisateur`
  (`app/(app)/parametrer/utilisateurs/actions.ts`) via l'option `data` de `inviteUserByEmail`. Le
  prénom de l'admin est résolu côté serveur (session en cours), pas passé par l'appelant. Le lien
  reste à un seul paramètre de requête (`token_hash`) — `{{ .Data.* }}` est du texte de corps, pas
  concerné par le bug de troncature des query params découvert hier, seul le `href` l'était.
  Template "Reset Password" laissé inchangé pour l'instant (hors demande explicite de cette passe).
- **Règle de mot de passe renforcée** : 8 caractères + une majuscule + un caractère spécial (au lieu
  de la seule longueur). Factorisée dans un nouveau fichier partagé `lib/passwordPolicy.ts`
  (`criteresMotDePasse`/`respectePolitiqueMotDePasse`/`MESSAGE_POLITIQUE_MOT_DE_PASSE`) — un seul
  endroit à faire évoluer, importé à la fois par la Server Action (vérité qui fait foi) et par la
  page (retour visuel en direct). Checklist à 3 lignes sous le champ "Nouveau mot de passe", chaque
  critère passant au vert/coché dès qu'il est satisfait. Bouton "Définir le mot de passe" désactivé
  tant que la politique n'est pas respectée ET que les deux champs ne correspondent pas (pas
  seulement la correspondance comme avant). Icônes œil/œil barré ajoutées sur les deux champs mot
  de passe (`lucide-react` `Eye`/`EyeOff`, état d'affichage indépendant par champ).

**Contexte du test qui a motivé ces ajouts** : Vincent a signalé n'avoir reçu aucun email
d'invitation après avoir recréé un utilisateur test — diagnostic non conclu à ce stade (deux pistes
évoquées : compte `auth.users` déjà existant pour cet email empêchant un nouvel envoi, ou popin
ayant affiché une erreur d'invitation passée inaperçue). Les comptes de test
`vincent.mayol@gmail.com` et `abeil-it@proton.me` ont été supprimés une seconde fois (même script
SQL que la première fois, voir plus haut) avant de reprendre les tests avec ces nouveaux ajouts
(toaster, email FR) qui devraient aider à mieux diagnostiquer un éventuel prochain échec silencieux.
**Toujours pas testé à ce stade** : la réception réelle de l'email personnalisé, ni la soumission
du mot de passe avec la nouvelle politique, ni la reconnexion.

## Authentification — parcours validé de bout en bout en local (08/09/2026)

**Jalon atteint** : création d'un utilisateur → email d'invitation reçu → clic sur le lien →
définition du mot de passe → connexion réussie, testé en local avec `vincent.mayol@gmail.com`.
C'est le premier test concluant depuis le début de ce chantier (les tentatives précédentes
échouaient soit sur le bug de troncature des liens Supabase — résolu le 07/09 —, soit sur un compte
`auth.users` déjà existant pour l'email de test empêchant un nouvel envoi). Cause probable des
échecs silencieux précédents ("pas d'email reçu") : un compte Auth déjà présent sur cet email suite
à un essai antérieur, non supprimé du dashboard (la suppression SQL ne touche que
`public.utilisateurs`, jamais `auth.users`) — confirmé indirectement par le fait que ça a fonctionné
juste après un nettoyage complet (SQL + suppression manuelle du compte Auth). **Pas un bug
applicatif**, mais un point de vigilance à garder en tête pour les prochains tests avec un compte
réutilisé. **Encore à faire** : reproduire le test en prod (`https://apidays-seven.vercel.app`).

Deux ajouts complémentaires dans la foulée :
- **`lib/siteUrl.ts`** (nouveau) : l'origine du site (`https://.../http://localhost:...`) utilisée
  pour construire les liens email est désormais déduite des en-têtes de la requête
  (`x-forwarded-host`/`x-forwarded-proto`, posés par la plupart des plateformes dont Vercel) plutôt
  que lue depuis `NEXT_PUBLIC_SITE_URL` — plus besoin de changer cette variable entre localhost et
  la prod. Les 3 Server Actions qui construisaient un `redirectTo` (`inviterUtilisateur`,
  `envoyerLienReinitialisation`, `demanderReinitialisation`) utilisent maintenant `getSiteUrl()`.
  Reste néanmoins une étape manuelle **ponctuelle** par nouveau domaine (pas récurrente) : ajouter
  ses URLs à la liste "Redirect URLs" du dashboard Supabase (sécurité, pas de wildcard cross-domaine
  possible) — fait le 08/09/2026 pour `https://apidays-seven.vercel.app`, à refaire une fois par
  domaine client le jour du multi-tenant.
- **`components/ui/Toast.tsx`** (refonte demande explicite) : passe d'une pastille flottante centrée
  en haut à un bandeau pleine largeur positionné sous `HeaderBar` (`top-14`, sa hauteur exacte),
  fond `bg-mint-tint`/texte `text-mint` pour le ton "success" (le ton "error" garde les couleurs
  danger existantes). Durée d'affichage par défaut passée de 5 à 8 secondes. Composant partagé —
  répercuté automatiquement sur tous ses appelants existants (`SuivreDemandesPage`,
  `ProchainsJoursOffCard`, et le nouveau toaster de création d'utilisateur).

**Point annexe rencontré, sans lien avec l'app** : au moment de définir le mot de passe, Chrome a
proposé de "mettre à jour" un identifiant enregistré sous un mauvais libellé
(`test-manager@abeil.local`) — artefact du gestionnaire de mots de passe du navigateur (pas de champ
email visible sur cette page pour bien identifier le compte), sans impact sur le compte Supabase
réel.

## Authentification — bug "lien email toujours en localhost" en prod, résolu (08/09/2026)

Suite du jalon précédent : le premier test en prod échouait sur la création elle-même
("Impossible de créer ce profil.") — cause confirmée : `SUPABASE_SERVICE_ROLE_KEY` n'était pas
définie dans les variables d'environnement Vercel (seulement en local), donc `createAdminClient()`
levait une exception. Corrigé côté code en même temps (`inviterUtilisateur`/
`envoyerLienReinitialisation` ne laissent plus jamais remonter d'exception — retournent toujours
`{ ok: false }`, pour que l'appelant affiche "profil créé, invitation à renvoyer" plutôt que le
message générique qui masquait qu'un profil avait déjà été inséré). Clé ajoutée par Vincent sur
Vercel (Project Settings > Environments > Production > Environment Variables), redéploiement fait.

Une fois la création débloquée, **second bug** : le lien reçu par email pointait toujours vers
`localhost:3000`, même en déclenchant l'invite depuis la prod. Cause réelle, confirmée via la
source brute de l'email (Gmail > "Afficher l'original", pas l'aperçu du dashboard) : les templates
utilisaient `{{ .SiteURL }}`, un réglage **global** du dashboard Supabase (Authentication > URL
Configuration > "Site URL") resté sur `http://localhost:3000` depuis la configuration initiale — le
correctif `lib/siteUrl.ts` de la veille ne changeait que la valeur `redirectTo` passée par le code,
que les templates n'utilisaient pas encore. **Corrigé en remplaçant `{{ .SiteURL }}` par
`{{ .RedirectTo }}`** dans les deux templates ("Invite user" et "Reset Password", ce dernier traduit
en français au passage) — cette variable reflète bien la valeur dynamique envoyée par le code
(`getSiteUrl()`), donc localhost en local et le bon domaine en prod, sans readapter le dashboard à
chaque changement d'environnement. Un log de diagnostic temporaire posé dans `getSiteUrl()` pour
confirmer la cause a été retiré une fois le comportement vérifié correct sur un email réel
(`https://apidays-seven.vercel.app/connexion/confirmer/invite?token_hash=...`).

**Leçon pour la suite** : toujours vérifier le HTML brut réellement transmis (source de l'email,
pas l'aperçu du dashboard Supabase ni le rendu de la boîte mail) en cas de comportement inattendu
sur ces liens — l'éditeur de template et l'email réellement envoyé peuvent diverger silencieusement
selon quelle variable Supabase (`{{ .SiteURL }}` vs `{{ .RedirectTo }}` vs texte statique) est
utilisée.

## Authentification — parcours création de compte ET mot de passe oublié validés en prod (08/09/2026)

**Jalon final** : les deux parcours (invitation à la création d'un compte, et "mot de passe oublié"
en self-service) fonctionnent désormais de bout en bout en prod
(`https://apidays-seven.vercel.app`) — création/demande → email reçu avec le bon lien → définition
du mot de passe → connexion. Trois bugs supplémentaires trouvés et corrigés au fil des tests avant
d'y arriver :

- **Préchargement `<Link>` grillant le token à usage unique** : le bouton "Continuer" de la page
  intermédiaire `/connexion/confirmer/[type]` (celle ajoutée le 07/09 pour contrer les scanners
  anti-phishing) utilisait le composant `Link` de Next.js, qui précharge automatiquement sa cible
  dès qu'il entre dans le viewport **en production** (comportement absent en dev, donc invisible en
  local) — `/auth/confirm` consommait ainsi le `token_hash` une première fois via le préchargement,
  avant même le vrai clic de l'utilisateur, provoquant "lien invalide" juste après un aperçu correct
  de la page suivante. Corrigé en remplaçant ce lien précis par une balise `<a>` classique (jamais
  préchargée) — leçon à retenir pour tout futur lien à effet de bord/usage unique dans l'app.
- **`proxy.ts`, redirection avec paramètres de requête qui traînent** : la redirection d'un
  utilisateur déjà connecté depuis `/connexion` vers `/` ne réinitialisait pas `redirectUrl.search`
  (`.clone()` copie aussi les query params) — un `?erreur=lien_invalide` pouvait donc atterrir sur
  la page d'accueil sans rapport. Corrigé (`redirectUrl.search = ""` avant les deux redirections
  vers `/`).
- **Message d'erreur trompeur "lien invalide" pour un mot de passe identique à l'ancien** : Supabase
  renvoie un code d'erreur dédié (`same_password`) quand on tente de redéfinir le même mot de passe
  via `updateUser` — jusque-là regroupé sous le message générique "lien expiré", trompeur (cas réel
  rencontré en testant "mot de passe oublié" avec l'ancien mot de passe par réflexe). Un message
  dédié distingue maintenant ce cas.

Ajout mineur au passage : icône œil/œil-barré ajoutée au champ mot de passe de `/connexion`
(déjà présente sur l'écran de définition de mot de passe depuis le 08/09).

**Ce chantier peut être considéré fonctionnellement complet** pour la première itération — reste au
Backlog uniquement : évaluer une version HTML/stylée des emails (actuellement texte brut).

## Notifications email des demandes de congés — volet réglages/immédiat/digest livré (08/09/2026)

**Nouvelle page `Paramétrer > Notifications`** : les managers sont notifiés par email à chaque
nouvelle demande de congé (mode par défaut), avec une bascule vers un récap hebdomadaire groupé
(jour + heure de bureau, converti Paris → UTC à l'enregistrement) et une copie carbone
administrateur optionnelle. Spec initiale de Vincent couvrait aussi une "délégation des droits de
validation" — **explicitement mise de côté pour un chantier séparé** (touche la RLS de
`demandes_conges`/`decisions_demande`, aujourd'hui purement basée sur le rôle global, sans notion
de délégation par utilisateur).

Architecture : table singleton `parametrage_notifications` (même idiome qu'`objectifs_calendrier`,
une seule ligne à id fixe) ; envoi via l'API HTTP Resend en `fetch` direct
(`lib/resend/notifications.ts`), pas de nouvelle dépendance npm, réutilise le domaine déjà vérifié
`abeil-conges.citizen-d.fr` ; déclenchement immédiat en fire-and-forget depuis
`useDemandes.ts` (`notifierNouvelleDemande`, n'échoue jamais visiblement, cohérent avec le principe
"une notification ratée ne doit jamais bloquer la création d'une demande") ; digest hebdomadaire
via un cron Vercel horaire (`vercel.json`, `0 * * * *`) qui compare le jour/heure choisis à l'heure
UTC courante et garde un watermark (`dernier_envoi_digest`) anti-doublon tolérant un cron raté
jusqu'à 6 jours.

**Deux bugs trouvés et corrigés pendant la vérification locale**, tous deux plus larges que cette
seule fonctionnalité :

- **`proxy.ts` redirigeait `/api/cron/*` vers `/connexion`** : le cron Vercel n'a pas de cookie de
  session, or le middleware exigeait une session pour toute route non listée en public. Corrigé en
  ajoutant `/api/cron/` aux routes publiques d'`estRoutePublique` — l'authentification de cette
  route se fait via `CRON_SECRET` (en-tête `Authorization: Bearer`), pas via Supabase.
- **`service_role` n'a en réalité jamais eu les GRANTs Postgres pour lire une table** dans ce
  projet — masqué jusqu'ici car `createAdminClient()` (le client admin serveur) n'était utilisé que
  pour l'API Auth (invitations), jamais pour une requête `.from()`. Cette fonctionnalité est la
  première à lire des tables (`utilisateurs`, `demandes_conges`, `parametrage_notifications`) via ce
  rôle, ce qui a rendu le problème visible : `resolverDestinataires()`/`notifierNouvelleDemande`
  échouaient silencieusement (permission denied avalée par le `try/catch` fire-and-forget), aucun
  email n'aurait jamais pu partir. Corrigé par un `grant` large sur `service_role` (toutes les
  tables actuelles + `alter default privileges` pour les futures), passé par Vincent en SQL editor
  et reporté dans `supabase/schema.sql`.

**Vérifié en local** (RLS + service_role + cron testés directement, `RESEND_API_KEY` non configurée
en local donc envoi Resend en échec silencieux volontaire, à confirmer en prod) : sauvegarde et
persistance des réglages, conversion Paris/UTC de l'heure de récap, création de demande en mode
immédiat sans blocage, digest hebdomadaire déclenché au bon créneau avec le bon nombre de demandes,
garde anti-doublon confirmée par un second appel sans nouvel envoi.

**Reste à faire avant mise en prod** : ajouter `RESEND_API_KEY` et `CRON_SECRET` dans les variables
d'environnement Vercel (Production), déployer avec `vercel.json` pour activer le cron, puis
vérifier le support des cron jobs horaires sur le plan Vercel actuel (Hobby) — Project Settings >
Cron Jobs après le premier déploiement.

## Notifications email — déploiement en prod, validé (08/09/2026)

**Le déploiement automatique Vercel était cassé** : les push sur `origin/main` n'avaient plus
déclenché de nouveau build depuis un moment (la liste "Deployments" ne montrait que des redeploys
manuels d'anciens builds). Cause non identifiée avec certitude (webhook interne Vercel resté
bloqué, rien d'anormal trouvé côté GitHub App ni côté réglages projet) — résolu en déconnectant puis
reconnectant le repo Git dans Settings > Git du projet Vercel. Les push suivants se sont bien
redéclenchés automatiquement.

**Cron horaire refusé par le plan Hobby** : `vercel.json` avec `"0 * * * *"` bloquait le déploiement
("Hobby accounts are limited to daily cron jobs"). Dégradé en cron **quotidien à 18h UTC**
plutôt que de bloquer sur un upgrade payant (comportement anticipé et acté dans le plan initial) —
`heure_recap` choisie par l'admin devient une heure "au plus tôt" (`heure < heure_recap` plutôt que
`heure !== heure_recap` dans `app/api/cron/notifications-digest/route.ts`) : le digest part au
premier passage quotidien du cron qui tombe après cette heure, plutôt qu'à l'heure exacte. Note
ajoutée sur la page de réglages pour clarifier ce comportement.

**Validé de bout en bout en prod** (`https://apidays-seven.vercel.app`) : `CRON_SECRET` testé
(401 sans le bon secret, 200 avec), demande de test posée → email de notification immédiate bien
reçu par le manager (`RESEND_API_KEY` confirmée fonctionnelle). Lien de l'email pointant vers
`/suivre/demandes` complété avec `?statut=en_attente` (mécanisme de filtre déjà existant sur cette
page) pour arriver directement sur les demandes à valider, plutôt que sur la liste complète —
appliqué aux deux emails (immédiat et digest, qui n'avait pas de lien du tout jusque-là).

**Bug annexe découvert pendant ce test, corrigé le 08/09/2026** (sans lien avec les notifications) :
changer l'email d'un utilisateur depuis sa fiche (Paramétrer > Utilisateurs) ne mettait à jour que
la table applicative `utilisateurs`, jamais `auth.users` côté Supabase Auth — la connexion
continuait d'exiger l'ancien email. A bloqué un manager en prod, débloqué manuellement via le
dashboard Supabase (Authentication > Users) en attendant. Corrigé par une nouvelle Server Action
`synchroniserEmailAuth` (`app/(app)/parametrer/utilisateurs/actions.ts`, service_role,
`updateUserById` + `email_confirm: true` pour un changement immédiat — l'admin sait déjà que le
compte est légitime), appelée depuis `handleModifierIdentite`
(`components/parametrer/UtilisateurFichePage.tsx`) avant l'enregistrement de la fiche : si la
synchronisation échoue, la fiche n'est pas enregistrée plutôt que de laisser les deux diverger de
nouveau. Testé en local (aller-retour d'email sur un compte de test, email Auth et table confirmés
synchronisés).

**Fiche utilisateur — "Envoyer un lien de réinitialisation" déplacé (08/09/2026)** : ce bloc vivait
sous la card identité, dans la colonne principale ; déplacé dans la colonne de droite, entre le rôle
et "Suivi des modifications" (demande explicite de Vincent) — reprend le style neutre
`bg-surface-app` d'origine plutôt que le style "card" du rôle/de l'historique, en `flex-col` plutôt
qu'en ligne pour s'accommoder de la largeur plus étroite de cette colonne (`xl:w-72`).

**Notifications — commentaire du collaborateur inclus dans l'email (08/09/2026)** : `commentaire_salarie`
ajouté à la sélection (email immédiat et digest), échappé via un nouveau `lib/html.ts`
(`echapperHtml`) avant insertion dans le HTML composé par simple concaténation — testé en local avec
des caractères spéciaux HTML dans le commentaire.

**Connexion — destination d'origine perdue après connexion, corrigé (08/09/2026)** : cliquer sur le
lien d'un email de notification en étant déconnecté renvoyait vers l'Accueil après connexion, pas
vers la page visée (bug remonté par Vincent en testant la copie carbone). `proxy.ts` pose désormais
`?next=<destination>` en redirigeant vers `/connexion`, honoré à la fois si un utilisateur déjà
connecté visite `/connexion` avec ce paramètre, et par `login()` (`app/connexion/actions.ts`) après
connexion réussie — `next` toujours revalidé côté serveur (chemin relatif uniquement) avant d'y
rediriger, jamais fait confiance tel quel puisque c'est un champ de formulaire modifiable côté
client. `useSearchParams()` (pour lire `next` sur la page) a nécessité une frontière `Suspense`
(page découpée en wrapper + `FormulaireConnexion`) — sans ça, `next build` échouait
("should be wrapped in a suspense boundary"), leçon à retenir pour toute future page utilisant ce
hook. Testé en local bout en bout (déconnecté → lien direct → connexion → atterrissage confirmé sur
la page visée) et build complet vérifié.

**Repéré en testant ce correctif, clarifié par Vincent** : le compte admin de test avait
volontairement un email Auth différent de la fiche (`michelle.mayol1944@gmail.com`, une vraie
adresse pour recevoir des emails de test) — pas un cas du bug. Vincent l'a ensuite aligné lui-même
depuis la fiche (Paramétrer > Utilisateurs), qui a bien déclenché `synchroniserEmailAuth` : fiche et
Auth confirmés identiques (`michelle.mayol1944@gmail.com`) des deux côtés — validation en conditions
réelles du correctif ci-dessus, au-delà du test avec un compte dédié.

## Notifications — décisions de demandes envoyées au collaborateur (08/09/2026)

**Deuxième volet de Paramétrer > Notifications**, à la demande de Vincent après le premier chantier
(notifications manager/admin) : le collaborateur peut désormais être notifié par email quand sa
demande est validée/refusée. Avant de construire, vérifié que le volume Resend n'était pas un frein
(dashboard : 21/3 000 emails utilisés ce mois sur le plan gratuit, 13/100 aujourd'hui — très large
marge pour une appli à usage interne).

Réglage à trois niveaux (`notif_decision_collaborateur`, nouvelle colonne sur
`parametrage_notifications`) : **Tous**, **Refus uniquement** (jugé plus utile à notifier qu'une
validation déjà attendue par le collaborateur), **Aucune** (défaut). `notifierDecisionDemande`
(`lib/data/notificationsDemandes.actions.ts`) déclenchée en fire-and-forget depuis
`useDemandesEquipe.ts` (`valider`/`refuser`) — même principe que `notifierNouvelleDemande` : n'échoue
jamais visiblement pour le manager qui vient de décider. Inclut le commentaire de décision du
manager (échappé via `lib/html.ts`, comme le commentaire du collaborateur dans l'email de demande).

**Testé en conditions quasi réelles** : connexion successive en local comme admin (`Delphine
Admin-test`) puis manager (seuls les managers valident/refusent, pas l'admin — rappel du principe
déjà acté au chantier précédent), demandes de test créées directement en base puis décidées via
l'interface réelle (clic sur la ligne → panneau détail → Valider/Refuser) : les deux chemins
exécutés sans erreur, confirmé par les logs serveur.

**Point technique rencontré en testant** : le clic simulé (`computer` du navigateur automatisé) ne
déclenchait pas les gestionnaires `onClick` React sur cette page (ligne de tableau, boutons
Valider/Refuser/Confirmer) — cause non identifiée avec certitude, contournée en déclenchant les clics
via `element.click()` en JavaScript direct depuis la console, qui fonctionne correctement. Sans
rapport avec un bug de l'application (le clic humain normal fonctionne).

## Bug corrigé — solde CPA jamais décompté pour une demande datée dans la période en cours (08/09/2026)

**Signalé par Vincent** : le solde CPA affiché sur l'Accueil ne bougeait pas après avoir posé une
demande "Congés anticipés" datée du 18/24 septembre 2026. Cause identifiée dans
`lib/data/soldes.repository.ts` : la consommation CPA (`consommeCpa`/`enAttenteCpa`/`transmisCpa`/
`ajustementsCpa` dans `fetchSoldes`, la même logique dans `fetchSoldeAnticipe` et
`fetchHistoriqueCpa`) était bornée à la **période suivante** (`periodeSuivante`), alors que
l'acquisition (`accrualCpa`) se calcule, elle, sur la période **en cours**. Toute demande CPA datée
dans la période en cours — le cas normal, "Congés anticipés" servant justement à anticiper une
utilisation avant que le CP ne soit formellement consolidé à la période suivante — était donc
invisible pour le calcul, quel que soit son statut.

**Règle confirmée avec Vincent** : un CPA s'utilise dès maintenant (période en cours), plafonné par
ce qui est déjà acquis (ou sera acquis à la date de la demande) — pas seulement à partir de la
période suivante. Corrigé en alignant les trois fonctions sur `periodeEnCours` plutôt que
`periodeSuivante` pour la fenêtre de consommation ; `conditionPrefixe`/`conditionAccent` du solde
CPA passés de "À poser à partir de [période suivante]" à "À poser avant le [fin période en cours]"
(même formulation que CP, qui partage maintenant la même fenêtre). Vérifié sur un cas réel (Vincent
Mayol, 2 demandes CPA validées 1j chacune sur le 18 et 24/09/2026) : solde CPA théorique passé de
7,5 j à 5,5 j après le correctif, réel inchangé à 7,5 j (rien transmis en paie) — comportement
attendu.

**Reste à trancher** (Backlog) : les cas limites plus fins (refus/annulation après acquisition
partielle, bascule de période, articulation avec le report) — la logique de base fonctionne, mais le
sujet n'a pas été creusé au-delà du cas nominal.

## Multi-tenant — fondations schéma + RLS livrées (09/09/2026)

**Première étape du chantier multi-tenant** (voir Backlog item 41 pour le chiffrage complet du
08/09/2026) : plan validé en mode Plan avec Vincent, scope volontairement réduit à
"schéma + RLS" pour cette session — pas encore le branding, le routing par sous-domaine, ni la
sécurisation des points qui contournent la RLS via `service_role` (ces volets restent au Backlog,
chantiers séparés).

**Décisions prises avec Vincent avant de coder** : `types_absences` et `jours_feries` restent des
tables de référence **globales**, partagées par toutes les entreprises — pas de `entreprise_id`
dessus, plus simple pour démarrer.

**Approche retenue** : une colonne `entreprise_id` directe sur chaque table concernée (19 tables),
plutôt qu'un scoping par jointure via `utilisateurs` — chaque policy RLS devient un simple
`and entreprise_id = my_entreprise_id()`, mécanique et facile à auditer une par une (le risque
identifié la veille : "63 policies = 63 occasions de se tromper" se réduit à vérifier que chacune
contient bien cette clause). Chaque colonne porte un `default` vers l'unique entreprise réelle
aujourd'hui (Abeil, uuid `c52b18b8-73b0-403c-990c-b2b4894acb92`) — migration non-cassante : aucune
requête existante n'a eu besoin de changer, la RLS filtre déjà automatiquement sur l'entreprise
déduite de la session (comme elle filtre déjà par rôle). Ce `default` est un pont temporaire, à
retirer une fois la résolution du tenant courant câblée dans l'app (chantier séparé).

Nouveau helper `my_entreprise_id()` (même forme que `my_role()`/`my_utilisateur_id()`). Les 2 tables
singleton (`objectifs_calendrier`, `parametrage_notifications`, id fixe global) transformées en une
ligne par entreprise (`entreprise_id` devenu clé primaire) — `lib/data/objectifsCalendrier.repository.ts`
et `lib/data/parametrageNotifications.repository.ts` simplifiés en conséquence (RLS filtre déjà à la
bonne ligne, plus besoin de `.eq("id", ...)` côté client). Le cron de digest
(`app/api/cron/notifications-digest/route.ts`) référençait encore l'ancien id fixe pour la mise à
jour du watermark — corrigé avec l'uuid Abeil en dur (ce fichier tourne en `service_role`, hors RLS ;
le filtrer proprement par tenant résolu fait partie du chantier séparé "sécuriser les points
RLS-bypass").

**SQL généré directement depuis le nouveau `supabase/schema.sql`** (script Python, pas tapé à la
main) pour éviter toute divergence entre le fichier de référence et la migration réellement exécutée
par Vincent sur la base existante — table `entreprises`, 19 `alter table ... add column
entreprise_id ... default ...`, contraintes uniques reperimétrées (`regles_acquisition`,
`parametrage_periode`, `exports_paie_periode_unique`), bascule des 2 tables singleton, le helper, et
59 `drop policy` + `create policy` (63 policies existantes moins les 4 des 2 tables restées
globales) plus la nouvelle policy `entreprises`.

**Vérifié avant de committer** : `tsc`/`eslint`/`npm run build` propres ; non-régression confirmée en
se reconnectant avec les comptes de test existants (Accueil, Suivre les demandes, Paramétrer >
Congés & RTT et Notifications tous identiques à avant la migration) ; **test d'étanchéité réel** —
une deuxième entreprise de test + un compte admin qui lui est rattaché créés via `service_role`,
connexion avec ce compte : soldes à 0, calendrier vide (aucune donnée Abeil visible), seuls les
jours fériés (table globale, volontairement partagée) restaient affichés — page Notifications
correctement vide plutôt que de montrer les réglages d'Abeil (cette nouvelle entreprise n'a pas
encore de ligne dans la table singleton, la création automatique à l'onboarding d'un tenant est un
chantier futur, pas un bug). Tenant et compte de test supprimés une fois le test concluant.

## Multi-tenant — points RLS-bypass sécurisés (09/09/2026)

**Deuxième étape**, juste après les fondations schéma + RLS ci-dessus : les 5 fichiers qui tournent
en `service_role` (contourne totalement la RLS, donc aussi le filtre `entreprise_id` que les
policies portent désormais) ont été audités un par un.

**3 sur 5 n'avaient en fait besoin d'aucun changement** : `inviterUtilisateur`/
`envoyerLienReinitialisation`/`synchroniserEmailAuth`
(`app/(app)/parametrer/utilisateurs/actions.ts`) — leur usage de `service_role` se limite à l'API
Auth Admin (`inviteUserByEmail`/`updateUserById`/`resetPasswordForEmail`), jamais à une requête sur
une table applicative ; toute lecture/écriture `public.utilisateurs` dans ce fichier passe déjà par
le client de session normal, RLS active. Confirmé en relisant le fichier ligne par ligne avant de
toucher à quoi que ce soit — pas de risque de fuite cross-tenant là, contrairement à ce que
l'inventaire du 08/09/2026 laissait supposer en listant les 5 fichiers ensemble.

**Les 2 vrais points corrigés** :
- `lib/resend/destinataires.ts` — `resolverDestinataires()` prend désormais un `entrepriseId`
  obligatoire et filtre `utilisateurs` dessus (avant : remontait les managers/admins de TOUTES les
  entreprises).
- `lib/data/notificationsDemandes.actions.ts` — `notifierNouvelleDemande`/`notifierDecisionDemande`
  récupèrent la demande EN PREMIER (son `entreprise_id` déjà posé dessus détermine ensuite quel
  réglage `parametrage_notifications` consulter et quels destinataires résoudre), plutôt que de lire
  un réglage sans savoir de quelle entreprise il s'agissait.
- `app/api/cron/notifications-digest/route.ts` — un job planifié n'a pas de "tenant courant" comme
  une requête authentifiée : boucle désormais sur toutes les entreprises en mode hebdomadaire
  (`parametrage_notifications.frequence = 'hebdomadaire'`), chacune traitée et filtrée
  indépendamment (logique extraite dans `traiterDigestEntreprise`), watermark anti-doublon propre à
  chaque entreprise.

**Vérifié** : `tsc`/`eslint`/`npm run build` propres. `resolverDestinataires` testé avec une 2e
entreprise de test (managers correctement isolés — 2 managers Abeil, 1 manager entreprise 2, aucun
mélange). Cron testé en direct (`curl` + `CRON_SECRET`) avec 2 entreprises simultanément en mode
hebdomadaire : chacune traitée indépendamment dans la réponse (`resultats: [...]`), watermark et
demandes non mélangés. Tenants de test supprimés une fois les tests concluants.

## Multi-tenant — branding par entreprise (couleurs) livré (09/09/2026)

**Troisième étape** du chantier multi-tenant, juste après les fondations schéma + RLS et la
sécurisation des points RLS-bypass ci-dessus. Objectif : rendre les couleurs de la charte Abeil
configurables par entreprise.

**Décisions prises avec Vincent avant de coder** : périmètre resserré à l'app **connectée**
uniquement (la page de connexion reste en branding Abeil par défaut — aucun moyen de savoir quelle
entreprise avant que l'utilisateur ne se connecte, ça dépend du chantier séparé "routing par
sous-domaine", pas encore fait) ; et resserré à `--color-abeil-navy`/`--color-abeil-yellow`
uniquement, pas `--color-slate` (découverte en creusant `app/globals.css` : `--color-slate` est la
couleur "de travail" provisoire encore utilisée pour la plupart des boutons/liens dans le reste de
l'app — jamais généralisée à la vraie charte Abeil, ça reste le chantier séparé "Refacto & récap
Design System" déjà au Backlog). Conséquence assumée : pour l'instant, seuls le bandeau de nav et
les icônes de la nav secondaire varient par entreprise, pas encore les boutons.

**Mécanique** : tokens renommés en noms de rôle plutôt que d'apparence —
`--color-abeil-navy` → `--color-brand-primary`, `--color-abeil-yellow` → `--color-brand-accent`
(`app/globals.css`) — remplacement mécanique de la sous-chaîne dans les 24 fichiers consommateurs
(~93 occurrences confirmées par grep exhaustif, y compris les variantes `hover:`/opacité comme
`bg-abeil-yellow/8` — un simple remplacement de sous-chaîne couvre toutes les formes). Nouvelles
colonnes `couleur_navy`/`couleur_yellow` sur `entreprises` (défaut = charte Abeil actuelle,
migration non-cassante). Nouveau `lib/data/branding.repository.ts` (`fetchBrandingCourant`,
server-only via `lib/supabase/server.ts`) — même principe singleton que
`objectifs_calendrier`/`parametrage_notifications` : pas de `.eq()` nécessaire, la policy RLS sur
`entreprises` (`using (id = my_entreprise_id())`, posée en Phase 1) restreint déjà `.single()` à la
ligne de l'entreprise de l'utilisateur connecté. `app/(app)/layout.tsx` devient un Server Component
asynchrone, passe les couleurs à `AppShell` qui les applique en variables CSS inline sur son
conteneur racine (`style={{ "--color-brand-primary": ..., "--color-brand-accent": ... } as CSSProperties}`,
même convention déjà utilisée dans `SoldeCard.tsx`/`DatePicker.tsx`) — la cascade CSS fait le reste,
tous les descendants héritent sans changement de leur côté.

**Conséquence de build à noter** : toutes les pages de l'app connectée sont passées de statiques
(`○`) à dynamiques (`ƒ`) — attendu et correct, ces pages dépendent désormais de la session pour
savoir quelle couleur afficher, impossible de les pré-générer au build.

**Vérifié** : `tsc`/`eslint`/`npm run build` propres. Non-régression visuelle confirmée pour Abeil
(capture d'écran identique à avant). **Test réel du branding** : entreprise de test créée via
`service_role` avec des couleurs distinctes (rouge foncé `#7a1f2b`/vert `#3fae4a`), utilisateur de
test rattaché, connexion avec ce compte → capture d'écran confirmant que le bandeau et les accents
changent bien de couleur. Tenant de test supprimé une fois le test concluant.

## Multi-tenant — résolution du tenant par sous-domaine, branding pré-connexion (09/09/2026)

**Quatrième étape** du chantier multi-tenant, juste après le branding par entreprise ci-dessus. La
page de connexion restait toujours en branding Abeil, faute de savoir quelle entreprise avant que
l'utilisateur ne s'authentifie.

**Reformulation importante par rapport à l'inventaire du 08/09/2026** ("propager l'identité du
tenant au-delà du middleware jusqu'aux Server Actions/repositories") : en creusant, ce n'est **pas
nécessaire**. Une fois connecté, la RLS (`entreprise_id = my_entreprise_id()`, posée en Phase 1)
scope déjà tout correctement à partir du profil `utilisateurs` de la personne connectée —
indépendamment du sous-domaine par lequel elle est arrivée. Le sous-domaine ne sert donc qu'à une
seule chose concrète aujourd'hui : savoir quoi afficher (logo/couleurs) sur la page de connexion
avant que quiconque ne soit authentifié. Portée du chantier bien plus resserrée que redouté, pas de
propagation de tenant dans les Server Actions à construire.

**Décisions prises avec Vincent avant de coder** : aucun domaine/sous-domaine réel n'existe encore
(Phase 0, DNS/Vercel à configurer plus tard par Vincent quand un vrai 2ᵉ client existera) — codé et
testé avec un hostname simulé en local. La résolution "quelle entreprise pour ce sous-domaine" avant
connexion passe par une **route dédiée en `service_role`**, jamais par une policy RLS ouverte à tous
sur `entreprises` (qui exposerait nom/couleurs de tous les clients à n'importe quel visiteur non
connecté) — la route ne répond que pour LE sous-domaine demandé, jamais une liste.

**Mécanique** : nouvelle colonne `entreprises.slug` (unique, défaut `'abeil'`). Nouvelle route
`app/api/branding-public/route.ts` (`GET`, `service_role` via `createAdminClient()`) : lit le
sous-domaine depuis l'en-tête `Host` (premier label du hostname, ex. `abeil` dans
`abeil.mondomaine.fr` — retombe sur `abeil` pour `localhost`/le domaine Vercel nu, qui n'ont pas de
sous-domaine réel), interroge `entreprises` par `slug`, renvoie uniquement `{ nom, couleurNavy,
couleurJaune }` pour cette seule ligne. Accepte aussi un `?slug=` explicite — uniquement pour les
tests manuels en local, pas un mécanisme de prod. Défaut Abeil si le sous-domaine ne correspond à
rien. `proxy.ts` : `/api/branding-public` ajoutée aux routes publiques (appelée depuis la page de
connexion elle-même, avant toute session). `app/connexion/page.tsx` (`FormulaireConnexion`) : fetch
la route au montage (`useEffect`), applique `couleurNavy`/`couleurJaune` en variable CSS inline sur
son conteneur racine — même convention `as CSSProperties` que `AppShell.tsx`. Bref flash de la
couleur Abeil par défaut le temps du fetch, assumé (page très simple).

**Hors scope, explicitement, repoussé au Backlog** : logo par tenant (reste
`logo-abeil-fond-clair.png` en dur) ; vérification post-connexion que l'entreprise de l'utilisateur
correspond au sous-domaine visité (pas une question de sécurité, la RLS suffit — juste du confort,
pas testable sans un vrai 2ᵉ sous-domaine) ; configuration DNS/Vercel réelle (à faire par Vincent
quand un vrai client existera).

**Vérifié** : `tsc`/`eslint`/`npm run build` propres. `/api/branding-public` sans override → défaut
Abeil confirmé (pas de sous-domaine en local). Sous-domaine inconnu (`Host:
unslug-inconnu.exemple.fr`) → retombe proprement sur Abeil, pas d'erreur. Entreprise de test créée
via `service_role` (slug `testsub`, couleurs vert foncé `#1a4d2e`/orange `#f4a261`) : résolution par
`?slug=testsub` et par en-tête `Host: testsub.exemple.fr` confirmées identiques (le parsing du vrai
`Host` fonctionne, pas seulement le paramètre de test). Test visuel réel sur `/connexion` (fetch
temporairement forcé vers `?slug=testsub`) : capture d'écran confirmant le titre "Bienvenue sur
Apidays" rendu en vert au lieu de navy. Fetch revenu à la normale, capture de confirmation : retour
au branding Abeil par défaut. Tenant de test supprimé après vérification.

## Multi-tenant — logo par entreprise (09/09/2026)

**Dernier volet resté "à faire"** du chantier multi-tenant après la résolution par sous-domaine
ci-dessus : le logo restait en dur (`/logo-abeil.svg`, `/logo-abeil-fond-clair.png`,
`/abeil-signe.png`) alors que les couleurs sont déjà configurables par entreprise depuis les
Phases 3-4. Complète le même principe pour le logo, sur exactement le même périmètre déjà établi
pour les couleurs — pas plus.

**Décisions prises avec Vincent avant de coder** : 3 variantes couvertes, symétriques aux 3 usages
réels du logo dans l'app (logo header fond navy post-connexion, logo des pages `/connexion` fond
clair pré-connexion, signe abeille du rail `SideNav` post-connexion). URL texte saisie à la main
(colonnes `text` nullable sur `entreprises`, même principe que `couleur_navy`/`couleur_yellow`) —
pas de Supabase Storage (première utilisation potentielle dans ce projet, chantier bien plus lourd,
non justifié pour un seul tenant réel aujourd'hui et sans écran d'onboarding pour le déclencher) :
Vincent colle une URL d'image hébergée ailleurs, **ou un chemin vers un fichier posé dans `public/`**
(servi automatiquement par Vercel comme les logos Abeil actuels, pas besoin d'hébergement externe).
Périmètre pré-connexion limité à `app/connexion/page.tsx` (le formulaire de login lui-même), même
limite déjà actée en Phase 4 pour les couleurs — les 3 autres pages `/connexion/*` restent en
branding Abeil fixe. Nullable, pas de `default` (contrairement aux couleurs) : `null` → fallback sur
le fichier Abeil en dur côté composant, pas de valeur par défaut en base qui dupliquerait un chemin
de fichier.

**Mécanique** : `entreprises.logo_url`/`logo_url_fond_clair`/`logo_url_signe` (text, nullable).
`lib/data/branding.repository.ts` (`Branding`, `fetchBrandingCourant()`) sélectionne les 3 colonnes
en plus des couleurs. `AppShell.tsx` passe désormais `branding.logoUrl`/`branding.logoUrlSigne` à
`HeaderBar`/`SideNav` (nouvelles props optionnelles `logoUrl`/`logoUrlSigne`, fallback sur les
fichiers Abeil actuels si `null`/absent). `app/api/branding-public/route.ts` ajoute
`logo_url_fond_clair` à la résolution par sous-domaine ; `app/connexion/page.tsx` applique
`branding.logoUrlFondClair` avec le même fallback.

**Vérifié** : `tsc`/`eslint`/`npm run build` propres, mêmes routes dynamiques/statiques qu'avant
(pas de changement de forme). Non-régression visuelle Abeil confirmée (toutes les colonnes `null`
aujourd'hui, capture d'écran header + SideNav + page de connexion identiques à avant). **Test réel** :
entreprise de test créée via `service_role` (slug `testlogo`, les 3 colonnes logo pointant vers un
fichier `public/` existant déjà non utilisé) + utilisateur de test rattaché, connexion → capture
d'écran confirmant que header et signe SideNav affichent bien l'image de test au lieu des logos
Abeil ; `/api/branding-public?slug=testlogo` confirmé renvoyant `logoUrlFondClair` ; vérification
visuelle sur `/connexion` (fetch temporairement forcé vers `?slug=testlogo`, capture confirmant le
logo de test) puis retour à la normale confirmé (capture identique au défaut Abeil). Tenant de test,
utilisateur et profil supprimés après vérification.

## Multi-tenant — flux d'onboarding d'un tenant, rôle super-admin (09/09/2026)

**Dernier item du chantier multi-tenant.** Créer un tenant se faisait à la main via des scripts
`service_role` jetables (exactement ceux utilisés pour les tenants de test de ce chantier).
Objectif : un vrai écran dans l'app.

**Problème de fond identifié en explorant avant de coder** : aucun rôle existant n'a d'autorité
au-dessus d'une seule entreprise — `salarie`/`manager`/`admin` sont tous scopés à leur propre
`entreprise_id` par la RLS, même le rôle `admin` ne peut ni lire ni écrire sur `entreprises` (aucune
policy INSERT/UPDATE dessus, seul `service_role` le peut). Créer un tenant est un acte
**platform-level**, pas un acte d'un admin d'entreprise.

**Décisions prises avec Vincent avant de coder** : introduction d'un vrai statut **super-admin**,
mais en **identité séparée** de `utilisateurs`/`entreprise_id`/`role` plutôt qu'une 4ᵉ valeur ajoutée
à l'enum `role` — vérifié en base avant de choisir : `vincent.mayol@gmail.com` a déjà un compte Auth
ET un profil `utilisateurs` (rôle `salarie`, rattaché à Abeil, pour poser ses propres congés) ; le
statut super-admin se superpose à ce compte sans toucher à ce profil ni à son rôle métier — une
personne peut être à la fois salariée d'une entreprise et super-admin de la plateforme, ce qui est
exactement le cas de Vincent. Premier (et seul) super-admin : `vincent.mayol@gmail.com`. Portée
resserrée au strict nécessaire : créer un tenant + inviter son premier admin — pas
d'édition/désactivation d'un tenant existant (repoussé au Backlog si le besoin apparaît), liste des
tenants existants en lecture seule.

**Mécanique** : table `super_admins` (`auth_id` → `auth.users`, PRIMARY KEY) + helper
`est_super_admin()` (même convention que `my_role()`/`my_entreprise_id()`) — aucune policy
INSERT/UPDATE/DELETE dessus, accorder/retirer ce statut reste un acte manuel via SQL, même niveau de
confiance que la création de tenant elle-même. `lib/supabase/superAdmin.ts` (`assertSuperAdmin()`) :
revérifié à chaque point d'entrée qui va utiliser `service_role` (page `/admin` ET Server Action
`creerTenant`) — ne jamais faire confiance uniquement à `proxy.ts`, même rigueur que la sécurisation
des points RLS-bypass (Phase 2 du chantier). `proxy.ts` redirige vers `/` tout compte authentifié non
super-admin visitant `/admin/*`. Nouveau groupe `app/admin/` avec son propre layout minimal (pas
d'`AppShell` — écran platform-level, pas de branding tenant) : `page.tsx` liste les entreprises
existantes (nom, slug, date de création, nombre d'utilisateurs, via `service_role`) ;
`nouveau/page.tsx` le formulaire de création (nom, slug, couleurs optionnelles, prénom/nom/email du
premier admin — pas de champ logo, reste réglable par SQL ; `date_entree` posée automatiquement à
aujourd'hui côté action, `nature_contrat` laissé `null`, `taux_activite` garde son défaut DB) ;
`actions.ts` (`creerTenant`) crée `entreprises`, puis `utilisateurs` (`role: admin`), puis invite via
`admin.auth.admin.inviteUserByEmail` (même route de confirmation que l'invitation existante) et lie
`auth_id`. **Rollback best-effort** si une étape échoue après la création de l'entreprise : supprime
les lignes créées (dans le bon ordre, `utilisateurs` avant `entreprises` — contrainte FK) pour éviter
un tenant orphelin ; pas une vraie transaction (le reste de l'app n'en utilise pas non plus).

**Vérifié** : `tsc`/`eslint`/`npm run build` propres, mêmes routes qu'avant plus `/admin` (dynamique)
et `/admin/nouveau` (statique). **Test réel de bout en bout avec le compte réel de Vincent**
(mot de passe temporaire posé via `service_role` avec son accord explicite, à changer par lui-même
ensuite via "mot de passe oublié") : `/admin` accessible et affichant Abeil ; un compte admin Abeil
existant (non super-admin) visitant `/admin` redirigé vers `/` — gate confirmée ; création d'un
tenant de test (couleurs distinctes, premier admin) confirmée en base (`entreprises` avec les bonnes
couleurs, `utilisateurs` en `role: admin`, `auth_id` lié) et à l'écran (toast, tenant listé). Rollback
vérifié séparément (email de test invalide provoquant un échec d'invitation) : entreprise et
utilisateurs supprimés proprement, aucune ligne orpheline. Tenant de test, profil et compte auth
supprimés après vérification.

## Admin — page de connexion dédiée, neutre (09/09/2026)

Retour de Vincent en testant le flux d'onboarding ci-dessus : se connecter à l'espace super-admin
via `/connexion`, estampillé du logo/couleurs du tenant résolu par sous-domaine (Abeil aujourd'hui),
n'a pas de sens logiquement. Correctif : `app/admin/connexion/page.tsx` (nouvelle page, habillage
neutre hérité du layout `app/admin/layout.tsx` — bandeau "Administration — Apidays", pas de logo ni
de couleurs de tenant), réutilise le même Server Action `login()` que `/connexion` (l'authentification
reste unique dans l'app, seul l'habillage change). `proxy.ts` redirige désormais tout visiteur non
connecté sur `/admin/*` vers cette page plutôt que vers `/connexion` (ancien `isRouteConnexion`
généralisé en `isPageDeConnexion` pour honorer `next` sur les deux pages de login). `/connexion`
(tenant) inchangée. Vérifié en réel : `tsc`/`eslint`/`npm run build` propres, visite non connectée de
`/admin` atterrit bien sur `/admin/connexion`, connexion avec le compte super-admin redirige vers
`/admin`, `/connexion` reste inchangée (branding Abeil normal).

## Multi-tenant — e-mails d'invitation brandés par tenant + logo à la création (09/09/2026)

Retour de Vincent en testant l'onboarding : l'e-mail d'initialisation du compte du premier admin
d'un tenant était estampillé Apidays de bout en bout — adresse, contenu, ET logo des pages
`/connexion/confirmer/*`/`/connexion/definir-mot-de-passe` (non branded en Phase 4, seule
`/connexion` l'était). Détail complet dans [MULTI-TENANT.md](MULTI-TENANT.md), section "E-mails
d'invitation brandés par tenant".

En bref : `admin.auth.admin.generateLink` remplace `inviteUserByEmail` aux deux points d'appel
(`creerTenant`, `inviterUtilisateur`) — crée le compte sans envoyer d'e-mail, l'app construit et
envoie le sien via `lib/resend/invitation.ts` (nouveau), sur un domaine dédié à la plateforme
(`notifications@apidays.citizen-d.fr`, distinct de `abeil-conges.citizen-d.fr` — "abeil" n'a pas sa
place dans l'invitation d'un autre tenant) à vérifier dans Resend par Vincent avant de fonctionner
en prod. `slug` propagé jusqu'aux pages intermédiaires (`lib/data/brandingPublic.ts`, extrait de
`app/api/branding-public/route.ts`) sans risque de corruption (le lien n'est plus généré par le
template Supabase). `/admin/nouveau` gagne aussi 3 champs logo optionnels (mêmes colonnes que le
chantier logo précédent).

Vérifié : `tsc`/`eslint`/`npm run build` propres. `RESEND_API_KEY` absente en local (Vercel
seulement) — testé le reste du parcours en générant manuellement un lien via `generateLink` :
`confirmer/invite` et `définir-mot-de-passe` affichent bien le branding du tenant de test (logo +
couleurs distinctes), mot de passe défini, atterrissage isolé confirmé. `creerTenant` confirmé
tolérant à l'échec d'envoi (tenant/compte créés quand même, avertissement affiché, pas de
rollback pour ce cas précis). Tenant de test supprimé après vérification. Envoi Resend réel à
confirmer par Vincent une fois le domaine vérifié.

## Multi-tenant — vérification d'isolation + connexion rejetée depuis l'espace d'un autre tenant (09/09/2026)

À la demande de Vincent, audit complet de l'isolation des données entre tenants : entreprise de test
créée avec des données réelles (demande de congé, ajustement de solde, FAQ, un admin et un salarié)
via `service_role`. Deux angles de vérification :

**RLS directe** (le test le plus rigoureux — pas juste "l'app ne demande pas cette donnée", mais "la
base de données refuse de la donner") : connexion authentifiée (client anon, vraie session) en tant
que salarié du tenant de test, tentative de lecture directe d'une demande et d'une FAQ Abeil par
leur id connu → bloqué (`null`), lecture non filtrée de `demandes_conges`/`entreprises` → ne renvoie
que les lignes du tenant de test. Testé aussi dans l'autre sens (compte Abeil tentant de lire les
données du tenant de test par id) → bloqué, `utilisateurs` non filtré ne renvoie que les 6 profils
Abeil, aucune fuite du profil de test. Isolation confirmée dans les deux sens, au niveau base de
données.

**Parcours applicatif** : connexion avec le compte admin du tenant de test, vérifié que Suivre les
demandes/Paramétrer > FAQ/Paramétrer > Utilisateurs n'affichent que les données du tenant de test
(1 demande, 1 FAQ, 2 utilisateurs) — aucun mélange avec Abeil.

**Bug trouvé en cours de route et corrigé** : Vincent a soulevé qu'un compte Abeil connecté depuis
l'espace de connexion d'un AUTRE tenant (résolu par `slug`) réussissait quand même à se connecter —
sans fuite de données (la RLS aurait de toute façon empêché de voir les données de cet autre tenant,
l'utilisateur atterrissait sur son propre tenant Abeil), mais logiquement incohérent : rien
n'empêchait d'utiliser la page de connexion d'un tenant avec les identifiants d'un autre. Corrigé
dans `app/connexion/actions.ts` (`login()`) — après authentification réussie, si un `slug` était
affiché, vérifie qu'il correspond à l'entreprise du compte, sinon déconnexion immédiate + message
dédié. Détail dans [MULTI-TENANT.md](MULTI-TENANT.md), section "Vérification à la connexion".

Tenant de test entièrement supprimé (données + comptes auth) après vérification. Repéré au passage
un tenant orphelin (`test3`, slug `test`) visiblement créé par Vincent lui-même en testant — laissé
en place, à supprimer par lui via `/admin` s'il confirme que c'est un reste de test.

## Multi-tenant — bug critique corrigé : `entreprise_id` par défaut cassait l'écriture pour tout
tenant non-Abeil (09/09/2026)

Vincent a créé un vrai second tenant ("test3") et l'a exercé via la vraie UI (pas juste des scripts
`service_role`) — ce qui a immédiatement révélé un bug systémique resté invisible jusque-là :
impossible d'enregistrer une FAQ, un objectif CPI/DJI, ou tout autre écran d'écriture. Cause : les
colonnes `entreprise_id` de 18 des 19 tables du schéma avaient un `default` codé en dur pointant sur
l'UUID d'Abeil (reste du "pont temporaire" mono-tenant) — tout `INSERT` ne posant pas explicitement
`entreprise_id` (la quasi-totalité du code repository) tentait donc silencieusement d'écrire l'UUID
d'Abeil, rejeté par la RLS pour n'importe quel autre tenant. Corrigé en basculant tous les defaults
vers la fonction `my_entreprise_id()` (`security definer`, déjà utilisée pour la RLS) — chaque tenant
écrit désormais automatiquement dans ses propres lignes sans changement de code applicatif. Détail
complet (mécanisme, script SQL exécuté, réorganisation de `supabase/schema.sql`) dans
[MULTI-TENANT.md](MULTI-TENANT.md).

Corrigé dans la foulée : les 2 tables "singleton par tenant" (`objectifs_calendrier`,
`parametrage_notifications`, PK = `entreprise_id`) n'étaient jamais seedées à la création d'un
tenant — `creerTenant()` (`app/admin/actions.ts`) les initialise désormais, avec rollback sur échec.

## Multi-tenant — bug corrigé : hang "Chargement…" sur "Suivre mon solde" si aucune règle
d'acquisition (09/09/2026)

En testant "test3" sans `regles_acquisition` configurées (règles d'acquisition CP/RTT), la popin
"Suivre mon solde" restait bloquée indéfiniment sur "Chargement…" au lieu d'afficher une erreur —
alors que le calcul lève bien une erreur explicite dans ce cas. Bug React latent, jamais manifesté
sur Abeil (toujours des règles valides) : `SoldeDetailPanel.tsx` avait un ordre de condition de rendu
qui masquait la branche erreur (`loading || !historique` restait vrai indéfiniment sur un fetch en
échec, empêchant d'atteindre `error ? ...`). Corrigé en réordonnant les conditions.

## Multi-tenant — bug corrigé : sauvegarde des réglages Notifications/Congés & RTT cassée pour tous
les tenants (09/09/2026)

Repéré par Vincent en testant "test3" : impossible d'enregistrer un changement dans Paramétrer >
Notifications (`parametrage_notifications`) — message "Impossible d'enregistrer les réglages."
Régression du même jour : en passant `objectifs_calendrier`/`parametrage_notifications` en tables
singleton PAR TENANT (voir ci-dessus), les `UPDATE` de leurs repositories avaient perdu tout filtre
`.eq(...)` (jugé inutile puisque la RLS scope déjà la ligne) — mais PostgREST refuse tout
`UPDATE`/`DELETE` sans clause `WHERE` explicite dans la requête, indépendamment de la RLS (garde
syntaxique, pas une règle de sécurité contournable). Le bug touchait donc TOUS les tenants, y compris
Abeil, pas seulement test3. Corrigé dans `lib/data/parametrageNotifications.repository.ts` et
`lib/data/objectifsCalendrier.repository.ts` : ajout de `.not("entreprise_id", "is", null)` sur les
deux `UPDATE` (toujours vrai — PK `NOT NULL` — sert uniquement à satisfaire PostgREST, la RLS reste
le vrai scoping).

## Multi-tenant — recentrage du branding couleur sur le header + la nav secondaire (09/09/2026)

En testant "test3" (couleur du header passée en orange pour observer l'effet), Vincent a constaté que
la couleur de tenant se propageait bien au-delà du header : titres H1, montants de solde, labels,
chevrons de menus — décision explicite : *"le multi-tenant ne concerne que la gestion des couleurs du
header et de la nav secondaire, les couleurs des H1 et compagnie sont génériques pour tous les
tenants"*. Refactor : 80 usages de `text-brand-primary` (22 fichiers de contenu de page) remplacés
par `text-ink-900` (couleur générique déjà utilisée partout ailleurs) ; seuls `HeaderBar.tsx` (fond)
et `SideNav.tsx`/`BottomNav.tsx` (icônes/état actif) restent branchés sur la couleur du tenant. Les 3
pages `/connexion/*` perdent leur surcharge CSS de couleur (devenue inutile, seul le logo y reste
spécifique au tenant). Cas particulier : bandeau de modale `EnTeteModalNavy`
(`UtilisateurFichePage.tsx`) utilisait `bg-brand-primary` pour son fond — remplacé par `bg-slate`
(couleur générique déjà utilisée pour les boutons primaires). Détail complet dans
[MULTI-TENANT.md](MULTI-TENANT.md), section "Branding par tenant".

## Multi-tenant — fuite de données cross-tenant trouvée et corrigée (09/09/2026)

Vincent a constaté sur test3 que la table `demi_journees_imposees` renvoyait les données d'Abeil au
lieu des siennes. Cause : cette table a été renommée depuis `rtt_imposes` avant le chantier
multi-tenant — Postgres ne supprime ni ne renomme les policies RLS lors d'un renommage de table, 2
policies fantômes de l'ancien nom (`rtt_imposes: ...`, sans filtre tenant) sont restées actives à
côté des 2 bonnes policies (nommées `demi_journees_imposees: ...`) écrites lors de la passe de
réécriture RLS multi-tenant — laquelle n'avait touché que les policies portant le nom actuel de la
table, donc ratée pour ces 2-là. Diagnostiqué via `pg_policies`, corrigé par Vincent (`drop policy`
des 2 fantômes en SQL Editor), revérifié : test3 ne voit plus les 32 lignes d'Abeil, accès légitime
d'Abeil intact. Détail dans [MULTI-TENANT.md](MULTI-TENANT.md).

Audit étendu à toutes les tables (comparaison du nombre de policies par table entre `schema.sql` et
`pg_policies` réel) : une seconde table trouvée en écart, `export_paie_lignes` (5 policies au lieu de
4) — un doublon d'`INSERT` créé avec un nom tronqué à 63 caractères (limite Postgres), sans filtre
`entreprise_id` dans son `with check` : faille d'écriture (un manager/admin pouvait forcer
l'`entreprise_id` d'un autre tenant sur une ligne insérée), pas une fuite en lecture. Corrigé par
Vincent (`drop policy`), reproduction re-testée après coup : rejetée par la RLS. Les 23 autres tables
correspondent exactement — pas d'autre écart trouvé.

Corrigé dans la foulée un second bug signalé au même moment : `enregistrerParametragePeriode()`
(`lib/data/calendrier.repository.ts`) upsertait avec `onConflict: "annee"`, obsolète depuis que
`parametrage_periode` porte une contrainte unique `(entreprise_id, annee)` — PostgREST rejetait tout
paramétrage d'une année encore vierge (`42P10`), bloquant en cascade la création du premier DJI/congé
imposé de l'année. Corrigé en alignant `onConflict` sur `"entreprise_id,annee"`.

**Même pattern retrouvé une 3ᵉ fois** (09/09/2026) sur Paramétrer > Congés & RTT :
`enregistrerRegleAcquisition()` (`lib/data/reglesConges.repository.ts`) upsertait avec `onConflict:
"type_absence_id"`, alors que `regles_acquisition` porte désormais `unique (entreprise_id,
type_absence_id)` — cassait 100% des sauvegardes CP **et** RTT (chacune passe par cette même
fonction), remontant le message générique "Certains réglages n'ont pas pu être enregistrés" sur
l'écran (le bloc "Objectifs", table différente, sauvegardait correctement à côté). Corrigé en
alignant `onConflict` sur `"entreprise_id,type_absence_id"`, vérifié en base. **Audit fait dans la
foulée** : un seul autre `onConflict` dans tout le code (`soldes_initiaux.utilisateur_id`,
`lib/data/utilisateurs.repository.ts`) — contrainte simple non re-périmétrée à raison
(`utilisateur_id` seul est déjà unique tous tenants confondus), pas de bug là.

## Multi-tenant — e-mails d'invitation testés de bout en bout en prod, clé Resend dédiée (09/09/2026)

Après vérification du domaine `apidays.citizen-d.fr` dans Resend, premier test réel d'envoi via
`/admin/nouveau` en prod : le tenant se créait mais l'e-mail échouait sans aucune trace exploitable
(`envoyerEmail()` avalait l'erreur Resend silencieusement — corrigé en ajoutant un `console.error`).
Cause trouvée en comparant le dashboard Resend (chaque clé API Resend est restreinte à un seul
domaine d'expédition) à la variable posée sur Vercel : `RESEND_API_KEY` est restreinte à
`abeil-conges.citizen-d.fr`, incompatible avec `apidays.citizen-d.fr` utilisé pour les invitations —
Resend authentifiait la requête mais rejetait l'envoi, sans même l'entrée habituelle dans le log
"Sending" du dashboard. Corrigé par une clé dédiée (`RESEND_API_KEY_INVITATIONS`, restreinte au bon
domaine, posée dans Vercel), `envoyerEmail()` acceptant désormais un nom de variable d'env
alternatif. Redéployé et retesté : "Invitation envoyée au premier admin.", confirmé reçu côté Resend.
Détail dans [MULTI-TENANT.md](MULTI-TENANT.md), section "E-mails d'invitation brandés par tenant".

## Pied de page ajouté (10/09/2026)

`components/layout/Footer.tsx`, monté dans `AppShell.tsx` juste avant `BottomNav`. Brandé comme le
header (`bg-brand-primary`) plutôt que générique (`text-ink-900`) comme le reste du contenu depuis
le recentrage du branding du 09/09/2026 — un pied de page est un élément de structure, pas du
contenu de page. Contenu : copyright `© <année> Citizen D` + lien vers `/mentions-legales` (nouvelle
route, contenu placeholder — le vrai contenu juridique n'est pas encore fourni, voir Backlog.md).

**2 itérations sur la mise en page** (retours de Vincent après un premier essai bord-à-bord) :
- Même largeur/centrage que le header (`mx-auto md:max-w-[1180px]`), pas pleine largeur d'écran —
  premier essai bord-à-bord corrigé.
- `relative z-50` — `SideNav` est un rail `fixed` couvrant toute la hauteur de l'écran (`z-40`,
  nécessaire pour rester visible au scroll, voir `SideNav.tsx`) ; sans ce `z-50`, ce rail recouvrait
  visuellement la portion gauche du footer (élément de flux normal, sans contexte d'empilement
  propre) au lieu de le laisser passer par-dessus.

`mb-24 md:mb-0` sur le footer pour ne pas être recouvert par `BottomNav` (`fixed`) sur mobile.

## Journal : principe de "vu" simplifié (10/09/2026)

L'ancien principe "vu depuis votre dernière connexion" (`useDemandes.ts`, persistance
`sessionStorage`/`localStorage`, 18/08/2026) avait 2 limites connues (voir Backlog.md,
[SUIVI-DECISIONS.md](SUIVI-DECISIONS.md)) : pas une vraie session d'authentification (un onglet
resté ouvert plusieurs jours ne "change" jamais de session) et pas scopé par utilisateur (poste
partagé = journal contaminé entre comptes). Remplacé sur demande de Vincent par un principe plus
simple : une décision (validée/refusée/annulée) est marquée vue à la **fermeture** du tiroir "Mon
journal", pas à la session suivante.

**Itéré une fois** : premier essai en marquant "vu" à l'OUVERTURE du tiroir plutôt qu'à sa fermeture
(avec un fade de 500ms puis 1s sur le surlignage pour rendre le changement perceptible) — retour de
Vincent : les nouveautés s'effaçaient avant d'avoir pu être vues, pas assez de temps pour les lire.
Version retenue : les décisions restent surlignées tout le temps où le tiroir reste ouvert, et ne
sont marquées vues qu'à sa fermeture (croix, clic hors panneau, Échap) — le fade n'a plus lieu d'être
puisque le tiroir entier disparaît avec elles, `duration-150` d'origine restaurée.

**Fondu ajouté sur le pill "n nouvelles décisions" d'Accueil à la fermeture** (10/09/2026, même jour,
2e retour de Vincent) : ce pill (surlignage jaune de la phrase "Depuis ma dernière visite") disparaissait
lui aussi instantanément à la fermeture — `fermerTiroirActivite()` et `marquerVue()` mettaient à jour
l'état React dans le même tick, aucune transition CSS n'avait le temps de jouer. Corrigé en retardant
l'appel à `marquerVue()` de 500ms (`journalFermetureEnCours`, déclaré avec les autres `useState` —
attention aux règles des hooks, ne pas le déclarer après le `if (loading...) return` du haut du
composant) : le tiroir se ferme immédiatement, mais le pill reste affiché (les décisions restent
comptées "non vues" côté état local) le temps qu'un `transition-opacity duration-500` joue
`opacity-100 → opacity-0`.

`hooks/useDemandes.ts` : retire les deux `useEffect` de persistance (recopie continue dans
`localStorage`, lecture au montage d'une nouvelle `sessionStorage`) — `marquerVue(id)` reste
exposée mais n'est plus appelée automatiquement en interne, à l'appelant de décider quand une
décision devient vue. `components/dashboard/DashboardPage.tsx` : `fermerTiroirActivite()` (passée en
`onFermerTiroir` à `ActiviteRecenteFeed`, déclenchée par sa croix/le clic sur le fond assombri/Échap)
ferme le tiroir ET marque vues toutes les décisions qui étaient non vues à ce moment — les 2 boutons
"voir le journal" se contentent d'ouvrir (`setTiroirActiviteOuvert(true)`), sans marquage.

## Fix : solde "Actuel" trop élevé dans "Informations complémentaires" (10/09/2026)

Signalé par Vincent : l'encart "Actuel → Après" du panneau détail d'une demande côté manager
(`DetailCongePanel.tsx`, "Informations complémentaires", visible sur une demande "en attente")
affichait un écart disproportionné pour une seule demande (ex. 31,75 j → 4,75 j). Cause : "Actuel"
utilisait le solde **réel** (`valeur`, réglé en paie — ignore toute demande en attente/validée non
transmise, pas seulement celle affichée) tandis que "Après" utilisait le solde **théorique**
(`valeurApresAttente`, qui inclut déjà cette demande déduite puisqu'elle est comptée "en attente")
— deux bases de calcul différentes dans le même encart. Corrigé en alignant les deux sur la base
théorique : "Après" reste `valeurApresAttente`, "Actuel" devient `valeurApresAttente + jours` (jours
de la demande affichée) pour reconstituer le solde juste avant cette décision précise — cohérent
avec `soldes.repository.ts` (`valeurApresAttente = soldeValidée - enAttente`, `enAttente` incluant
déjà la demande). Vérifié par lecture du code de calcul (pas de test UI bout-en-bout : la page
"Suivre les demandes" ne montre Valider/Refuser qu'au rôle exactement `manager`, pas `admin` — sur
test3, seul Hector a ce rôle, or c'est justement sa demande qui aurait servi de cas de test).

## Fix critique : validation d'une demande RTT/CPA masquait un solde négatif (10/09/2026)

Signalé par Vincent sur les **données réelles d'Abeil** (Delphine, pas un tenant de test) : le solde
théorique RTT affichait -0,25 j tant que sa dernière demande RTT restait "en attente", puis passait
à 0 j une fois cette même demande validée — alors que valider une demande déjà comptée "en attente"
ne doit JAMAIS faire varier le solde théorique (voir principe déjà établi dans ce fichier plus haut,
section fuites RLS : le passage pending → validé ne change rien au solde tant que rien n'a encore été
transmis en paie).

**Cause** (`lib/data/soldes.repository.ts`) : `soldeValidee`/`soldeCpaValidee` (RTT/CPA) étaient
plafonnés à 0 via `Math.max(0, ...)` **avant** de soustraire le solde en attente
(`valeurApresAttente = soldeValidee - enAttente`). Tant que la demande restait en attente, elle
était soustraite APRÈS ce plafond — le déficit s'affichait correctement (`soldeValidee` positif
`0,25` − `enAttente` `0,5` = `-0,25`, visible). Une fois validée, elle rejoignait `soldeValidee`
lui-même, AVANT le plafond (`accrual 1,75` − `consomme 2,0` = `-0,25`, plafonné à `0`) — la
validation "réparait" artificiellement un solde qui aurait dû rester identique. **CP n'a jamais eu ce
plafond** (`soldeCpValidee`/`soldeCpTransmis` sans `Math.max`) — cohérent avec le fait que ce bug ne
touchait que RTT/CPA.

**Vérifié par calcul manuel** à partir des vraies données de Delphine (regle RTT : 0,25 j/mois depuis
le 01/01, solde initial 1 j au 01/06/2026 ; 3 demandes RTT validées + celle en question) : accrual à
date = 1,75 j, consommé validé total = 2,0 j → solde théorique réel = **-0,25 j**, identique avant et
après validation une fois le plafond retiré — confirme le diagnostic. Pas de reproduction en direct
sur les données réelles d'Abeil (pas de manipulation de données de production) : validé par lecture
du code + recalcul manuel contre les vraies valeurs de la base.

**Fix** : retrait du `Math.max(0, ...)` sur `soldeValidee`/`soldeTransmis` (RTT) et
`soldeCpaValidee`/`soldeCpaTransmis` (CPA) dans `fetchSoldes`, et sur `soldeActuel`/`soldeTheorique`
dans `fetchHistoriqueRtt`/`fetchHistoriqueCpa` (popin détail du solde côté Suivre — même bug, trouvé
en auditant tous les `Math.max(0,` du fichier pour ne rien laisser d'incohérent avec la carte
Accueil). **Laissé inchangé** : `fetchSoldeAnticipe` (vérifie ce qui sera disponible à une date
future avant de poser un CPA/RTT — valeur finale autonome, pas une étape intermédiaire avant une
autre soustraction, le plafond y est légitime) et le plafond du report CP (`reportAutomatique =
Math.max(0, capitalBase - consommePeriodePrecedente)` — règle métier différente, un report ne peut
pas être négatif par définition).

**Conséquence attendue** : un solde RTT/CPA théorique peut désormais s'afficher négatif quand il l'est
réellement (comme CP le fait déjà) — `formatJours` (Intl.NumberFormat) gère nativement les nombres
négatifs, aucun changement d'affichage nécessaire.

## Fix : popover de détail jour mal positionné sur le Calendrier (10/09/2026)

Signalé par Vincent : cliquer sur une DJI (ou un CPI/férié) dans Paramétrer > Calendrier affichait
son détail dans un coin de l'écran au lieu de juste sous le jour cliqué. Cause : la grille des mois
est enveloppée dans un conteneur `animate-stagger-in` — animation CSS `transform` en
`fill-mode: both`, dont l'état final (`transform: translateY(0)`) reste appliqué indéfiniment après
coup. Un ancêtre avec `transform` devient le référentiel de positionnement pour tout descendant
`position: fixed` (piège CSS classique) au lieu du viewport — le popover se positionnait n'importe
où plutôt que sous son ancre. Corrigé en rendant `SnippetConge`/`SnippetDji`/`SnippetFerie`
(`CalendrierPage.tsx`) dans un portail React (`createPortal` vers `document.body`) — même pattern
déjà utilisé par `DatePicker.tsx` pour exactement ce problème. Même bug trouvé et corrigé sur
`SnippetJourCalendrier.tsx` (Accueil/`/suivre/calendrier`, même genre de conteneur animé parent).

## Calendrier — liste d'années dynamique, archivage, fix conflit CPI (10/09/2026)

Suite discussion avec Vincent sur le flux de publication du Calendrier (item Backlog "Préciser les
règles de paramétrage d'un nouveau calendrier") : `Calendrier2Page` (`/parametrer/calendrier2`)
passe des 2 onglets fixes ("année en cours"/"année à venir", calqués sur `new Date()`) à une liste
dynamique construite depuis `fetchAnneesParametrage()` (nouvelle fonction, `calendrier.repository.ts`
— `année`/`valide_le` de toutes les lignes `parametrage_periode` de l'entreprise) :

- **Archivées** : les 4 dernières années passées ayant réellement une ligne en base (pas d'onglet
  vide pour une année d'avant l'arrivée du tenant sur l'outil) — **lecture seule**
  (`VueCalendrierGrille`, prop `lectureSeule`) : plus de "+" DJI/CPI, plus de suppression (légende ET
  popovers `SnippetConge`/`SnippetDji` cliqués sur le calendrier), toggle Pentecôte désactivé, plus de
  Publier/Dépublier — juste un badge "Archivé". Décision explicite de Vincent : ne pas modifier
  rétroactivement des jours déjà consommés dans les calculs de solde.
- **Année en cours** : toujours l'année civile réelle (`getAujourdhui()`), **affichée par défaut au
  chargement de la page** quel que soit son statut de publication — décision explicite de Vincent
  (pas l'année "live"/publiée, qui pourrait différer si Delphine est en avance ou en retard).
- **Brouillon(s)** : de l'année civile+1 jusqu'à `dernière année publiée + 1` — publier une année
  révèle donc automatiquement le brouillon de l'année suivante (avant, seule civile+1 était jamais
  proposée), comme demandé par Vincent ("côté administrateur : il passe en statut publié et le
  brouillon 2028 apparaît").

**Limite connue, hors scope de ce passage** : les écrans collaborateur (`DashboardPage.tsx`,
`CalendrierGlobal.tsx`, `CalendrierCollaborateur.tsx`) gardent leur fenêtre fixe de 3 années
(précédente/actuelle/suivante, déjà filtrée par `anneeVisiblePourCommuns` — un CPI/DJI d'une année pas
encore publiée y est déjà invisible, ce mécanisme existait avant ce passage). Si Delphine publie 2 ans
ou plus en avance sur l'année civile, ces écrans ne révéleront pas les CPI/DJI au-delà de civile+1 —
pas rencontré en pratique, à étendre si le besoin se confirme (nécessiterait de généraliser leur
fenêtre fixe en une liste dynamique, comme fait ici côté admin).

**Fix associé, trouvé en testant** : créer un CPI faisait apparaître un faux "Conflit d'agenda" avec
lui-même. `ajouterCongeImpose()` matérialise automatiquement une demande "CP"
(`demandes_conges.conge_impose_id` pointant vers le CPI) par collaborateur actif pour chaque CPI créé
— pour qu'il compte dans le solde/l'export paie comme un vrai CP, mécanisme volontaire et déjà en
place. Le calcul de `conflitsAgenda` (recherche des demandes personnelles chevauchant un CPI/DJI)
comptait à tort ces demandes auto-générées comme des demandes personnelles en conflit avec le CPI qui
vient de les créer. Corrigé en filtrant `!d.congeImposeId` (déjà exposé sur `DemandeEquipe`, juste pas
utilisé ici) — remarque de Vincent : "les congés imposés ne doivent pas être considérés comme des CP
pour les collaborateurs" [dans ce calcul précis].

**Confirmé avec Vincent après coup** : un CPI DOIT continuer à décompter le solde CP des
collaborateurs (et remonter dans l'export paie comme un CP normal) — comportement volontaire de
`ajouterCongeImpose()`, pas remis en cause. Sa remarque ne portait QUE sur le calcul de
`conflitsAgenda` ci-dessus, pas sur le moteur de solde (`soldes.repository.ts`, qui ne fait — et ne
doit pas faire — de distinction entre un CP personnel et un CP généré par un CPI).

## Calendrier : plus d'exception "année en cours toujours visible" (10/09/2026)

Suite à la discussion sur le flux de publication (voir section juste au-dessus) : demande explicite
de Vincent — les CPI/DJI d'un calendrier ne doivent être visibles aux collaborateurs qu'une fois
explicitement publiés par l'admin, **y compris pour l'année civile en cours**. Avant ce fix,
`anneeVisiblePourCommuns()` (`DashboardPage.tsx`/`CalendrierGlobal.tsx`/`CalendrierCollaborateur.tsx`)
traitait l'année en cours comme toujours visible indépendamment de `valide_le` — seules les années
futures étaient réellement gatées ; même défaut dans `ProchainsJoursOffCard.tsx`
(`anneeSuivanteVisible` existait déjà, pas d'équivalent pour l'année en cours) et côté admin
`CalendrierPage.tsx` (`VueCalendrierGrille` affichait "Publié" sans condition pour l'année en cours).
Les fériés restent affichés dans tous les cas (faits légaux fixes, connus à l'avance) — seuls
CPI/DJI sont concernés.

**Vérifié en base avant de déployer** : le calendrier 2026 d'**Abeil** (le vrai client, pas un
tenant de test) n'a jamais été publié (`valide_le: null`) — comme test3. Risque de régression
visible confirmé et assumé avec Vincent : il doit cliquer "Publier" sur `/parametrer/calendrier2`
en prod juste après ce déploiement, sans quoi les fériés/CPI/DJI 2026 déjà visibles aux
collaborateurs d'Abeil disparaîtraient jusqu'à ce qu'il le fasse.

## CPI : génération des demandes différée à la publication du calendrier (10/09/2026)

Question de Vincent sur l'enchaînement CPI/publication ("on considère bien que sa date de
validation comme la date de publication du calendrier, ou cela crée des situations étranges ?") a
révélé un vrai trou d'architecture : `ajouterCongeImpose()` générait immédiatement, à la CRÉATION
d'un congé imposé, une demande `CP` `statut: "validee"` par collaborateur actif — **avant même que
le calendrier de son année ne soit publié**. Un CPI en brouillon décomptait donc déjà le solde des
collaborateurs en coulisses, sans qu'aucune UI ne le laisse deviner (confirmé avec Vincent : les
CPI n'ont jamais de flow de validation manager, `statut` passe directement à `"validee"`,
éliminant l'option d'un flux "en_attente" à faire suivre).

**Option retenue ("Option 1")** : différer entièrement la génération des demandes de la création du
CPI à la publication du calendrier.

- `genererDemandesCongeImpose(supabase, congeImpose)` (nouvelle fonction privée,
  `calendrier.repository.ts`) — extrait la logique de génération (une demande `CP`/`statut:
  "validee"` par collaborateur actif, `conge_impose_id` en FK) de l'ancien `ajouterCongeImpose()`.
  **Idempotente** : vérifie les paires `conge_impose_id`+`utilisateur_id` déjà en base avant
  d'insérer — sans risque à rappeler plusieurs fois (ex. `ajouterCongeImpose` sur un calendrier déjà
  publié, PUIS `publierParametragePeriode` qui la rejoue pour tous les CPI de l'année au moment de
  la publication).
- `ajouterCongeImpose()` — ne génère les demandes IMMÉDIATEMENT que si le calendrier de l'année est
  déjà publié (`parametrage_periode.valide_le` vérifié avant insert) ; sinon, ne fait plus rien de
  plus que créer la ligne `conges_imposes` — `publierParametragePeriode` s'en chargera au bon
  moment.
- `publierParametragePeriode()`/`depublierParametragePeriode()` réécrites : publier rejoue
  `genererDemandesCongeImpose` pour TOUS les CPI de l'année (rattrapage, idempotent) ; dépublier
  annule (pas supprime) les demandes générées via `retirerDemande()` déjà existante (gère aussi bien
  une demande jamais transmise en paie qu'une déjà transmise, avec régularisation) — réutilisée
  plutôt que réinventée.
- `calculerNbDemiJournees()` (`demandes.repository.ts`) gagne un 6ᵉ paramètre optionnel
  `excludeCongeImposeId` — nécessaire car `genererDemandesCongeImpose` calcule la durée d'un CPI
  déjà persisté en base : sans exclusion, la fonction (qui retire tout CPI chevauchant la période
  demandée) se serait soustrait à elle-même, retournant systématiquement 0.

**Testé de bout en bout sur test3** : CPI créé en brouillon → 0 ligne `demandes_conges` générée
(vérifié en base) ; publication du calendrier → génération catch-up correcte pour ce CPI, ET
absence de doublon sur un CPI plus ancien déjà généré sous l'ancien comportement (idempotence
confirmée) ; dépublication → toutes les demandes liées passent en `statut: "annulee"` (pas de
suppression physique). Nettoyage de test3 après coup (CPI/demandes de test supprimés, `valide_le`
et `objectifs_calendrier.cible_jours_cpi` restaurés à leur état d'origine).

**Bug non lié trouvé en testant** : un CPI configuré sous l'onglet 2027 s'est retrouvé enregistré
avec des dates de 2026 (dates tapées/sélectionnées à la main dans la modale, pas un bug de code
identifié avec certitude — le `DatePicker` s'ouvre sur le mois courant sans sélecteur d'année,
terrain propice à une erreur de navigation). Conséquence concrète : la card "Congés imposés"
additionnait ce CPI dans son total (non filtré par date), mais le tiroir "Prochains jours off" (qui
filtre par plage `debutPeriode`/`finPeriode` de l'année de l'onglet) l'excluait — écart visible entre
les deux ("5 jours" affichés vs "Aucun jour off à venir"). Rien ne valide aujourd'hui qu'un CPI
créé sous un onglet année tombe bien dans l'année civile de ce même onglet — piste de validation à
ajouter si le cas se reproduit, pas fait pour l'instant (CPI mal daté simplement supprimé).

## CPI : reconnaissance visuelle et dans les exports paie (10/09/2026)

Suite de demandes explicites de Vincent pour que les CPI restent identifiables partout où ils sont
comptés comme des CP normaux (accounting inchangé — voir CONTEXTE.md plus haut, "un CPI DOIT
continuer à décompter le solde CP") :

- **Couleur bleu foncé CPI, pas bleu CP** — `tipoDuJour()` dans `CalendrierPage.tsx` utilisait à
  tort `bg-cp`/`var(--color-cp)` pour le cas "journée partagée CPI+DJI" ; corrigé en `bg-cpi`/
  `var(--color-cpi)`. Même bug trouvé et corrigé sur la page de démo `DesignSystemPage.tsx`
  (`demoTipoDuJour`).
- **Doublon CP/CPI sur les calendriers collaborateur** — un CPI apparaissait deux fois pour le
  collaborateur concerné : une fois via `congesImposes` (la période CPI elle-même), une fois via la
  demande `CP` auto-générée pour lui (même dates, juste un libellé différent). Décision explicite de
  Vincent : "Supprime la ligne CP en double" — filtre `!d.congeImposeId` ajouté partout où une liste
  de demandes personnelles est construite à côté d'une liste de CPI : `DashboardPage.tsx`
  (`demandeDuJour`, priorité d'affichage sur la case du jour), `ProchainsJoursOffCard.tsx`
  (`demandesPerso`), `compterTypologies.ts` (comptage par typologie), `CalendrierCollaborateur.tsx`/
  `CalendrierGlobal.tsx` (mêmes fixes que DashboardPage).
- **Badge CPI dans les écrans paie, écrans in-app uniquement** — décision affinée en 2 temps :
  d'abord "les CPI doivent être considérés comme des CP normaux dans les exports paie et les suivis
  de solde, différenciés par le TypeBadge et l'intitulé", puis précisée ("non, en export paie je
  dois voir les CPI avec badge CPI, les reconnaître" → clarifié : écrans in-app uniquement, **pas**
  le fichier CSV exporté, qui reste un CP standard pour la comptable). Ajouté : `codeRecap()`
  (`TransmissionsPaiePage.tsx`), `typeBadgeDeDemande()` (`VerifierFichesPaiePage2.tsx`),
  `codeDemande()` (`HistoriqueTable.tsx`, extension proactive signalée à Vincent) — branche
  `demande.type === "CP" && demande.congeImposeId → "CPI"` dans les trois.

## CPI daté au-delà de la période de référence en cours → décompté en CPA (10/09/2026)

Demande explicite de Vincent, dans la continuité du refactor "génération différée" ci-dessus : un
CPI dont la date dépasse la fin de la période de référence CP en cours doit être décompté en CPA
(congé anticipé), pas en CP — même principe qu'une demande personnelle "Congés anticipés"
(`is_anticipation: true`), mais choisi automatiquement (pas de collaborateur pour le sélectionner
sur un CPI).

- `genererDemandesCongeImpose()` calcule désormais `is_anticipation` : `congeImpose.debut >
  periodeReferenceCp(regleCp, getAujourdhui()).fin` (comparaison sur la date de début du CPI
  uniquement — un CPI à cheval sur la frontière reste un cas limite non géré, comme pour une
  demande personnelle). Testé sur test3 : CPI du 09 au 13/08/2027 (période en cours 01/06/2026 →
  31/05/2027 au moment du test) correctement enregistré avec `is_anticipation: true`.
- **Bug annexe découvert en vérifiant l'affichage** : une fois `is_anticipation: true` posé, le CPI
  n'apparaissait **nulle part** dans le suivi de solde (ni CP, exclu par `is_anticipation`, ni CPA).
  Cause : `fetchSoldes`/`fetchHistoriqueCpa` (`soldes.repository.ts`) plafonnaient la fenêtre de
  consommation CPA à la période de référence **en cours** (`periodeEnCours`, fix du 08/09/2026,
  documenté plus haut dans ce fichier) — un CPA daté dans la période SUIVANTE (le cas normal d'un
  congé anticipé, ou ici un CPI très en avance) tombait hors fenêtre et restait invisible tant que
  cette période ne devenait pas elle-même "en cours". Corrigé en retirant le plafond haut : borne
  basse inchangée (`periodeEnCours.debut`), borne haute déplafonnée via `decalerPeriode(...,
  50)` (50 ans — en pratique aucun plafond) sur les 3 requêtes CPA de `fetchSoldes`
  (`consommeCpa`/`enAttenteCpa`/`transmisCpa`) et la requête `demandes_conges` de
  `fetchHistoriqueCpa`. Conséquence assumée : un CPA très en avance peut désormais faire passer le
  solde théorique CPA en négatif, sans garde-fou dédié — item ajouté au Backlog ("Analyser le
  fonctionnement des soldes RTT et CPA").
- **Même distinction CPI/CPA que côté CP** appliquée au panneau CPA : `libelleMouvementCpa()`
  (nouvelle fonction, même principe que `libelleMouvementCp` côté CP) préfixe "CPI :" au lieu de
  "CPA :" quand `conge_impose_id` est renseigné ; `congeImposeId` propagé sur `MouvementSolde`
  jusqu'à `SoldeDetailPanel.tsx` (`codeAffichageMouvement()`, étendu de "CP uniquement" à "CP OU
  CPA") — la pill prend le code couleur CPI (bordure/texte bleu foncé, même famille que DJI) au
  lieu de la couleur générique du panneau, vérifié en direct sur "Suivre mon solde"/"Suivre les
  soldes" (côté CP ET côté CPA).

## Calendrier collaborateur : rotation des 3 onglets Année/Période CP (10/09/2026)

Proposition de Vincent pour remplacer la fenêtre fixe "Année en cours / Période de référence CP /
Année suivante" (`DashboardPage.tsx`, `CalendrierCollaborateur.tsx`, `CalendrierGlobal.tsx`) :
avant le 1er juin (le 3ᵉ onglet, jusque-là toujours "année civile+1", ne montrait rien de la
prochaine période de référence CP tant qu'elle n'était pas devenue "en cours") le 3ᵉ onglet devient
la **prochaine période de référence** (ex. "Juin 27 → Mai 28" dès janvier 2027) plutôt que l'année
civile suivante ; à partir du 1er juin, il reprend son comportement d'origine (année civile+1,
toujours pleine). L'ordre des 2 premiers onglets s'inverse en miroir (période CP en cours devant
l'année civile avant le 1er juin, l'inverse après) :

- avant le 1er juin de l'année N : `Juin N-1 → Mai N` | `N` | `Juin N → Mai N+1`
- à partir du 1er juin de l'année N : `N` | `Juin N → Mai N+1` | `N+1`

Implémenté à l'identique dans les 3 écrans (code dupliqué existant, pas mutualisé — pattern déjà en
place avant ce fix) : `etatAvantBascule` (`debutPeriodeCp` antérieur à `anneeActuelle`) pilote à la
fois le contenu du 3ᵉ onglet (`rangeTroisiemeOnglet`) et l'ordre de rendu des 2 premiers (boutons
extraits en constantes JSX — `boutonEnCours`/`boutonPeriodeCp`/`boutonTroisieme` — pour réordonner
sans dupliquer le markup). Mêmes attributs qu'avant pour chaque onglet individuellement (gating
publication `anneeVisiblePourCommuns`, bascule "mois en cours"/"vue complète" via `SelectAffichage`,
3 années de données déjà chargées suffisantes dans tous les cas de rotation).

**`getAujourdhui()` étendu à ces 3 écrans** (demande explicite de Vincent, "on doit pouvoir tester
avec le bandeau") : `anneeActuelle`/`debutMoisActuel` utilisaient `new Date()` en dur, désynchronisés
de `todayIso`/`debutPeriodeCp` (déjà branchés sur `todayISO()`, qui respecte la date simulée) —
sans ce fix la rotation ne pouvait être vérifiée qu'en attendant la vraie date. Vérifié en direct
avec le bandeau de date simulée sur les 3 écrans, aux deux bascules (15/01/2027 et 01/06/2027) —
ordre et libellés conformes à la règle ci-dessus.

**Contexte business** : Abeil n'utilise pas le système de CPI pour l'instant — les 3 sections CPI
ci-dessus ne sont donc pas visibles en usage réel côté client, mais restent nécessaires pour de
futurs tenants. 2 items ajoutés au Backlog en conséquence : "Check des règles de gestion des CPI"
(à revalider avec un vrai usage) et "Analyser le fonctionnement des soldes RTT et CPA" (indicateurs,
soldes négatifs, remise en question du modèle théorique).

## CPA → CP à la bascule : la transition doit être immédiate, pas différée d'une période (10/09/2026)

Suite de la section "CPI daté au-delà de la période de référence en cours → décompté en CPA"
ci-dessus — le premier fix (soustraire `consommeCpaPeriodePrecedente` du capital de la période en
cours) s'est révélé **structurellement en retard d'une période complète**. Trouvé en revérifiant
avec Vincent sur le vrai CPI de test (09-13/08/2027, période juin27-mai28) : avec ce premier fix, il
n'aurait basculé en CP qu'au 1er juin **2028**, un an après que sa propre période (juin27-mai28) ait
réellement commencé.

**Règle confirmée par Vincent** (reprise de l'histoire "Pierre" utilisée pour cadrer le sujet) : au
moment précis où une période démarre (1er juin), tous les CPA dont la date tombe **dans cette
période qui vient de démarrer** doivent immédiatement compter comme CP, déduits du capital
nouvellement calculé — pas seulement une fois cette période elle-même terminée.

**Tension avec un fix antérieur** : le 08/09/2026, un fix avait sciemment décidé qu'un CPA daté
**dans la période en cours** devait continuer à compter comme CPA (pas CP), pour qu'une demande
"Congés anticipés" postée sur une date proche reste visible quelque part. Confirmé avec Vincent que
ce cas était un raccourci de test, pas une vraie règle métier — un CPA "réaliste" anticipe toujours
une période qui n'a pas encore commencé, jamais la période en cours.

**Fix retenu** (`lib/data/soldes.repository.ts`) : `is_anticipation` n'est plus un compartiment
étanche, juste un indicateur de "pas encore dans sa période" —

- `consommeEnCours`/`consommePeriodePrecedente` (bloc CP, `fetchSoldes` et `fetchHistoriqueCp`) ne
  filtrent plus sur `is_anticipation` : une demande CPA dont la date tombe dans la période
  considérée (en cours ou précédente) compte comme une consommation CP normale de cette période,
  immédiatement.
- Le bloc CPA (`periodeConsoCpaSansPlafond`, `fetchSoldes` et `fetchHistoriqueCpa`) est borné
  **strictement après** la fin de la période en cours (`periodeEnCours.fin + 1 jour`, au lieu de
  `periodeEnCours.debut`) — dès qu'une demande anticipée "entre" dans sa propre période, elle
  disparaît du suivi CPA (elle vient de "graduer" en CP, comptée côté CP à la place). Toujours sans
  plafond haut (déplafonnement du 10/09/2026, inchangé) pour une demande très en avance.
- `resolverCapitalCpTotal` revient à sa signature d'origine (4 paramètres) — le mécanisme
  intermédiaire `consommeCpaPeriodePrecedente` devient inutile, absorbé naturellement par
  `consommePeriodePrecedente` désormais agnostique à `is_anticipation`.
- Libellé/couleur CPI conservés sans changement : `libelleMouvementCp`/`codeAffichageMouvement`
  s'appuient sur `conge_impose_id`, pas sur `is_anticipation` — une fois "graduée", une demande CPI
  continue de s'afficher "CPI : ..." (bleu foncé) dans le feed CP, pas "CP" générique.

**Vérifié en direct** (bandeau de date simulée, CPI réel de test) : à aujourd'hui (sept. 2026,
période juin26-mai27 encore en cours), le CPI d'août 2027 reste en CPA (7,24j) — sa période n'a pas
commencé. Simulé au 15/07/2027 (dans sa propre période) : il bascule immédiatement dans le feed CP
("Solde N-1 - 01/06/27 : 42,42j" puis "CPI : 09/08 au 13/08/27 : -5j" → "37,42j"), et disparaît du
CPA (7,24j → 2,08j, l'accrual du seul mois de juillet écoulé).

## Bonus d'ancienneté : fausse alerte sur le double comptage, fix du report gardé (10/09/2026)

En vérifiant le fix CPA→CP ci-dessus avec des données de test pour Vincent (date d'entrée
recalée au 02/01/2020 pour le rendre éligible à une règle d'ancienneté "5 ans → +1 jour", ajoutée
pour l'occasion), un bonus de **+2 jours** est apparu au lieu de +1 attendu — pris pour un bug de
double comptage (le bonus, inclus dans `capitalBase` de la période en cours, se retrouvait aussi
dans le report puisque ce même `capitalBase` servait de proxy au capital de la période précédente).
Un premier fix a été livré : `capitalBasePeriodePrecedente`, recalculé indépendamment avec le bonus
d'ancienneté évalué à SA propre date de début plutôt qu'"aujourd'hui".

**Revérification a montré que ce n'était pas un bug pour ce cas précis** : avec une date d'entrée en
2020, Vincent était déjà éligible au bonus un an avant la période en cours aussi (5,4 ans
d'ancienneté au 01/06/2025) — le "+2" était donc mathématiquement correct (bonus appliqué
légitimement sur les deux périodes, capital de cette année + report de l'an dernier qui l'inclut
aussi puisqu'aucun CP n'avait été consommé). Recalcul exact confirmé : capital période en cours
25,96j (12×2,08 + bonus 1) + report 25,96j (idem, capital de l'an dernier non consommé) = solde N-1
51,92j, moins 8j déjà consommés cette période = 43,92j — cohérent avec l'écran.

**Le fix `capitalBasePeriodePrecedente` est gardé** malgré tout : il corrige un vrai cas limite
(quelqu'un qui franchit son seuil d'ancienneté PENDANT la période en cours, pas avant) même s'il
n'était pas la cause du "+2" observé sur ce test précis. Pas de régression, coûte rien à garder.

**Pistes ouvertes ajoutées au Backlog** (mode de calcul paramétrable date anniversaire/période de
référence, affichage en régul visible façon "Ajuster le solde" pour rendre le bonus tangible) — voir
Backlog.md, rien d'implémenté sur ces points.

## "Poser un congé" : bloquer les dates de CP au-delà de la période de référence (10/09/2026)

Demande explicite de Vincent, dans la continuité du sujet CPA→CP : un CP "normal" (pas anticipé) ne
doit pas pouvoir être posé sur une date après la fin de la période de référence CP en cours — au-delà,
ce n'est plus le même capital, donc structurellement un CPA, pas un CP (le formulaire ne forçait pas
cette distinction, `optionKey` de type "CP" acceptait n'importe quelle date sans contrôle).

- `PoserDemandeModal.tsx` — `jourIndisponible()` bloque désormais tout jour après `finPeriodeCp`
  (calculée via `periodeReferenceCp()`, `lib/periodeReferenceCp.ts`, déjà utilisée ailleurs) quand
  `optionKey === "CP"` ; `jourIndisponiblePourFin` en hérite automatiquement (appelle déjà
  `jourIndisponible`). "Congés anticipés" (`CP_ANTICIPE`) n'est pas concerné, aucune restriction.
- **Flèche "mois suivant" bloquée en plus des jours grisés** (demande de suivi immédiate de
  Vincent — sans ça, la grille restait navigable au-delà même si chaque jour y était déjà grisé,
  seul un utilisateur qui avance dans le calendrier s'en rendait compte) : nouveau prop `moisMax` sur
  `DatePicker.tsx` (générique, réutilisable), branché sur `endMonth` de `react-day-picker` (v10) —
  désactive nativement la flèche de navigation dès qu'elle atteint ce mois. Passé aux deux champs
  Du/Au de `PoserDemandeModal.tsx` avec la même condition `optionKey === "CP"`.
- Vérifié en direct : calendrier "Congés Payés" navigué jusqu'à mai 2027 → flèche "mois suivant"
  grisée, impossible d'aller plus loin. Même test avec "Congés anticipés" → navigation libre jusqu'à
  juin 2027 et au-delà.

## Données de test Vincent Mayol (test3) — ancienneté et solde initial (10/09/2026)

Pour les besoins des vérifications ci-dessus, plusieurs changements appliqués en base sur le compte
de test `vincentmayol@gmail.com` (tenant test3, `utilisateurs.id = 9335ff34-...`) — **aucun rapport
avec un vrai salarié Abeil**, pur outillage de test :

- `date_entree` recalée au **06/06/2020**, `nature_contrat: "cdi"`, `type_contrat: "temps_plein"`,
  `taux_activite: 100` — pour rendre le compte éligible à une ancienneté significative.
- Règle d'ancienneté ajoutée par Vincent lui-même via l'UI (`regles_anciennete`) : seuil 5 ans → +1
  jour de CP.
- Solde initial posé (`soldes_initiaux`) : référence **01/06/2026**, CP=25j, RTT=3j, CPA=6j — pour
  plafonner le calcul plutôt que de laisser le moteur recalculer depuis la date d'entrée (voir point
  Backlog "date de début d'utilisation de l'outil", ci-dessous, sur le manque d'un mécanisme
  équivalent au niveau du tenant).

**3 items ajoutés au Backlog** en cours de route sur ce sujet : une date de "début d'utilisation de
l'outil" paramétrable (pour éviter au moteur de recalculer un historique jamais réellement suivi
quand une date d'entrée ancienne est saisie sans solde initial associé) ; le mode de calcul du bonus
d'ancienneté (date anniversaire vs période de référence, avec piste de régul visible) ; remplacer les
3 onglets "Mon Calendrier" par un vrai sélecteur de date de fin.

## Solde initial CPA : la base s'évaporait à la bascule, report de la période précédente idem (10/09/2026)

Signalé par Vincent en comparant le suivi des soldes de test3 juste avant/après la bascule 31/05 →
01/06 ("j'ai l'impression que rien ne correspond") — vérifié précisément (recalcul manuel de chaque
formule contre les vraies données) : chaque chiffre affiché était individuellement exact, mais
**1,96j disparaissaient silencieusement** entre le total CP+CPA du 31 mai et celui du 1er juin, sans
qu'aucune demande ne l'explique.

Décomposition trouvée :

- **~2,08j** : non-bug, un simple effet d'affichage — l'accrual CPA au 31 mai ne compte que 11 mois
  pleins (le 12ᵉ, celui en cours, ne se crédite qu'au 1er juin), alors que le nouveau capital CP
  compte directement 12 mois pleins dès la bascule.
- **~1j** : l'asymétrie déjà connue du bonus d'ancienneté (compté dans le capital CP, absent de
  l'accrual CPA) — reste au Backlog, pas retouché ici.
- **6j : le vrai trou.** La base `soldes_initiaux.cpa` (saisie à la main, ex. "6j déjà acquis en CPA
  à la date de référence") finance bien l'accrual CPA affiché pendant toute sa période — mais
  n'avait **aucun chemin vers le capital CP de la période suivante**, qui se recalculait à neuf sans
  en tenir compte. Une base CPA saisie en démarrant un tenant s'évaporait donc silencieusement à la
  première bascule.

**Deuxième trou trouvé en creusant le même sujet** : `capitalBasePeriodePrecedente` (utilisé pour
plafonner le report, introduit plus tôt le 10/09/2026 pour corriger le double comptage du bonus
d'ancienneté) recalculait le capital de la période précédente **par la formule générique**, même
quand cette période précédente était elle-même gouvernée par un solde initial (`resolverCapitalCpTotal`
remplace alors tout calcul par `soldeInitial.cp` — un nombre réel, différent de la formule). Le
report s'appuyait donc sur un capital fictif plutôt que sur celui réellement en vigueur.

**Fix** (`lib/data/soldes.repository.ts`, `fetchSoldes` et `fetchHistoriqueCp`) :

- `cpaBasePeriodePrecedente` : si `soldeInitial.dateReference` tombe dans la période PRÉCÉDENTE,
  sa base `cpa` s'ajoute au `capitalBase` de la période qui commence — même principe déjà établi que
  "le CPA accumulé sur 12 mois pleins = le nouveau capital CP" (confirmé par Vincent), appliqué à la
  base initiale comme au reste de l'accrual.
- `capitalBasePeriodePrecedente` reprend `soldeInitial.cp` tel quel (au lieu de le recalculer) quand
  la période précédente était elle-même gouvernée par le solde initial — même logique récursive que
  `resolverCapitalCpTotal`, un niveau plus loin.
- N'affecte que la toute première bascule suivant un solde initial (la condition ne matche plus
  ensuite) — pas d'effet sur un salarié sans solde initial renseigné.

**Vérifié en direct** (bandeau de date simulée, Vincent — solde initial 01/06/2026 : CP 25j, RTT 3j,
CPA 6j) : 31/05/2027 inchangé (15,5j CP / 23,88j CPA, la bascule n'a pas encore eu lieu) ; 01/06/2027
passé de 37,42j à **42,46j** de CP (+5,04j, cohérent avec la base CPA de 6j moins l'écart résiduel de
timing/bonus déjà identifié) — recalcul manuel confirmé formule par formule pour les deux dates.

## Égalité CP(bascule) = CP(veille) + CPA(veille), rendue exacte (10/09/2026)

Suite directe de la section précédente — Vincent a posé la question de contrôle naturelle : le
capital CP du 1er juin devrait-il correspondre exactement à la somme CP+CPA de la veille (31 mai) ?
Vérifié après le fix du solde initial CPA : **non**, un écart résiduel de ~3j subsistait, décomposé
en deux causes déjà repérées mais jamais corrigées :

- **~2j** : l'accrual CPA au 31 mai ne comptait que 11 mois pleins (le 12ᵉ, celui en cours, ne se
  crédite qu'au 1er juin) — pur effet de timing, pas une vraie perte, mais qui empêchait l'égalité
  de tenir exactement au moment précis de la comparaison.
- **~1j** : le bonus d'ancienneté, déjà présent dans le capital CP, était absent de l'accrual CPA
  (asymétrie identifiée plus tôt dans la session, jamais corrigée jusqu'ici).

**Fix** (`fetchSoldes` et `fetchHistoriqueCpa`, `lib/data/soldes.repository.ts`) :

- Sur le tout dernier jour de la période en cours (`aujourdhui === periodeEnCours.fin`), le mois en
  cours est traité comme complet dans l'accrual CPA (+1 mois, plafonné à 12) — l'accrual du 31 mai
  reflète alors déjà ce qu'il vaudra le lendemain matin, à l'instant près.
- Le bonus d'ancienneté (même valeur que celle déjà utilisée pour le capital CP, évaluée à
  "aujourd'hui") s'ajoute désormais à l'accrual CPA, plié dans le point de départ (`baseCpa + bonus`)
  plutôt qu'un événement séparé dans le feed — pas de nouvelle ligne visible dans le suivi de solde,
  juste le total qui devient juste.
- `fetchHistoriqueCpa` ne chargeait jusqu'ici ni les règles d'ancienneté ni la date d'entrée du
  salarié (aucun bonus calculé du tout dans cette fonction) — ajouté pour s'aligner sur
  `fetchSoldes`/`fetchHistoriqueCp`.

**Vérifié en direct** (bandeau de date simulée, les deux collaborateurs de test3) : au 31/05/2027,
Vincent CP 15,5j + CPA 26,96j = 42,46j ; au 01/06/2027, CP = **42,46j** exactement. Hector (sans
solde initial ni bonus) : 20j + 25,96j = 45,96j au 31/05, CP = **45,96j** au 01/06. L'égalité tient
au centime près pour les deux profils. Le CPA affiché au 01/06 (0j pour Hector, 1j pour Vincent —
son propre bonus, appliqué dès le 1er jour de SA nouvelle période) n'a pas de rapport avec cette
vérification, c'est le tout début d'un nouveau cycle d'accrual, indépendant.

## Bonus d'ancienneté dans l'accrual CPA : limité au dernier jour, pas tous les jours (10/09/2026)

Correction du fix précédent (section ci-dessus) — Vincent a remarqué, en revérifiant le 01/06/2027,
que le CPA de Vincent affichait 1j dès le premier jour de sa nouvelle période ("pourquoi on rajoute
un jour à Vincent, ce n'est pas logique ?"). À raison : le bonus d'ancienneté avait été ajouté à
`accrualCpa` **sans condition**, alors que le comptage du mois en cours (+1, plafonné à 12) était
lui bien limité au dernier jour de la période. Résultat : le bonus apparaissait artificiellement dès
le jour 1 d'un cycle CPA qui vient de démarrer (0 mois écoulés, rien de réellement accumulé) —
un jour fantôme visible toute l'année, pas seulement au moment de la bascule où il sert à la
vérification.

**Fix** (`fetchSoldes` et `fetchHistoriqueCpa`) : le bonus ne s'ajoute plus à `accrualCpa`
(`baseCpa + bonus + accrual...`) que lorsque `dernierJourPeriode` est vrai — exactement la même
condition que le comptage du mois en cours. Le reste de l'année, l'accrual CPA reste honnête
(progressif, sans bonus), et ne "préfigure" ce qu'il vaudra à la bascule que le tout dernier jour.

**Revérifié en direct** (test3, après nettoyage des CPI de test — voir section suivante, qui a aussi
changé les montants bruts) : au 31/05/2027, Vincent CP 20,5j + CPA 31,96j = 52,46j ; au 01/06/2027,
CP = 52,46j et **CPA = 0j** (plus de jour fantôme). Hector : 25j + 30,96j = 55,96j au 31/05, CP =
55,96j au 01/06. L'égalité de contrôle continue de tenir exactement, sans plus créer d'artefact
visible en dehors du jour de bascule.

## Nettoyage des CPI de test sur test3 (10/09/2026)

Abeil n'utilisant pas le système de CPI (voir Backlog), demande de Vincent de nettoyer les congés
imposés de test accumulés sur test3 au fil de la session ("on peut désactiver les CPI ?" — clarifié :
suppression des données de test, pas une nouvelle fonctionnalité de désactivation). Un seul CPI
restait en base (17-21 août 2026, avec ses 2 demandes générées pour Hector et Vincent) — supprimé
avec ses demandes et son journal de décisions. `test3` a désormais 0 CPI. Conséquence attendue sur
les montants CP/CPA de test (visible dans la section ci-dessus) : +5j de CP pour les deux
collaborateurs (le CPI consommait 5j chacun), pas un effet du fix du jour.

## Fiche admin étendue et "date de début d'utilisation de l'outil" (11/09/2026)

Formulaire `/admin/nouveau` (`app/admin/nouveau/page.tsx`/`app/admin/actions.ts`) étendu à la
demande de Vincent, pour éviter de devoir ressaisir des informations après coup à chaque nouveau
tenant de test :

- **Fiche complète du premier admin** (optionnelle) : date d'entrée, nature de contrat, taux
  d'activité, solde initial (CP/RTT/CPA, `soldes_initiaux`) — mêmes défauts qu'avant si vides
  (aujourd'hui/CDI/100 %/aucun solde initial). Pas de date de référence ancienneté : retirée de la
  fiche "Nouvel utilisateur" classique depuis le 02/09/2026, même principe repris ici. Le champ
  "Solde initial" est normalisé au 1er du mois (`type="month"` → `-01`), comme la fiche classique —
  `date_reference` fait toujours référence à un début de mois dans le moteur de soldes, jamais un
  jour arbitraire.
- **"Date de début d'utilisation de l'outil"**, nouveau champ obligatoire au niveau du tenant
  (`entreprises.date_debut_utilisation`, colonne nullable — `null` pour les tenants existants).
  Répond au point resté ouvert du Backlog #73 ("test3" créé sans rien signaler à l'admin). Objectif
  de Vincent : "éviter que Apidays calcule depuis Mathusalem des trucs" — empêcher qu'une période
  CP/CPA/RTT entièrement antérieure au vrai démarrage chez ce client soit reconstituée à partir des
  règles actuelles quand aucun solde initial n'a été saisi. **Explicitement découplé de
  l'ancienneté** : `bonusAnciennete`/`ansAnciennete` continuent de se baser uniquement sur
  `date_entree`/`anciennete_date_reference` du collaborateur, jamais sur cette date de tenant.
  Décision prise sur le comportement voulu (avertir/bloquer plutôt que fabriquer un chiffre, y
  compris un 0 par défaut) mais **pas encore implémentée dans le moteur** — toucherait aux 4
  formules dupliquées (`fetchSoldes`/`fetchHistoriqueCp`/`fetchHistoriqueCpa`/`fetchSoldeAnticipe`),
  volontairement différée à la refonte "capital de période" déjà actée (voir Backlog, priorité
  Haute). Détail complet dans le Backlog, item "Définir le parcours de création/configuration d'un
  nouveau tenant".

**SQL à exécuter par Vincent** (pas de migration automatisée, pattern habituel — voir la section
multi-tenant plus haut) :

```sql
alter table entreprises add column date_debut_utilisation date;
```

## "Date de début d'utilisation de l'outil" — portée élargie et Phase 1 (11/09/2026)

Vincent a reformulé la portée du champ ajouté ci-dessus : ce n'est pas qu'une histoire de calcul de
solde, c'est **l'epoch du tenant** — le point zéro à partir duquel Apidays fait foi pour ce client.
Trois surfaces concernées : le calcul des soldes (déjà identifié), **Transmissions paie**
(l'historique des exports ne devrait pas remonter avant cette date) et **Calendrier** (la
navigation ne devrait pas non plus). Impact évalué en plan (`EnterPlanMode`, validé par Vincent) et
scindé en deux phases, comme "capital de période".

**Phase 1 implémentée aujourd'hui** (mécanique, aucun calcul de solde touché) :

- `lib/data/entreprise.repository.ts` (nouveau) + `hooks/useEntreprise.ts` (nouveau) : premier
  point d'accès **client** aux données `entreprises` (jusqu'ici, seul `fetchBrandingCourant`
  existait, server-only, et son résultat n'atteint que `AppShell`/`HeaderBar`/`SideNav` — pas les
  pages clientes profondes). Même pattern que `reglesConges.repository.ts`/`useReglesConges.ts`.
- `components/ui/DatePicker.tsx` : nouvelle prop `moisMin` → `startMonth`, miroir exact de `moisMax`/
  `endMonth` (ajoutée le 10/09 pour "Poser un congé").
- `lib/periodePaie.ts` : `periodesPrecedentes` accepte une borne basse optionnelle, tronque la liste
  d'archives générée plutôt que de continuer au-delà.
- `components/suivre/ListeTransmissionsPaiePage.tsx`/`TransmissionsPaiePage.tsx` : archives et
  champs Du/Au de "Quels congés transmettre" plafonnés à `date_debut_utilisation`.
- `lib/data/exportsPaie.repository.ts` (`genererExportPaie`) : garde-fou **serveur** en plus de la
  borne UI — rejette une transmission dont la période commence avant.
- `components/parametrer/CalendrierPage.tsx` (`Calendrier2Page`) : le floor "années archivées",
  jusqu'ici codé en dur à `anneeEnCours - 4`, est désormais borné aussi par
  `date_debut_utilisation` si elle est plus récente.

Partout, `date_debut_utilisation === null` (Abeil, tenants créés avant ce champ) ⇒ aucune borne
appliquée, comportement strictement inchangé. Vérifié : `tsc`/`eslint`/`npm run build` propres.

**Phase 2 (moteur de soldes) reste différée** — inchangé, voir section précédente et Backlog.

## Test réel de création de tenant — "Acme" (11/09/2026)

Premier vrai test du formulaire `/admin/nouveau` étendu aujourd'hui, en local. Un premier essai a
échoué (`creation_entreprise_echouee`) : le `alter table` ci-dessus n'avait pas encore été exécuté
par Vincent en base — l'insert sur `entreprises` échouait sur la colonne inconnue, sans rien créer
(pas de résidu à nettoyer). Une fois la colonne ajoutée, la création a réussi, mais l'e-mail
d'invitation a échoué — **attendu en local** : `.env.local` ne contient aucune clé Resend
(`RESEND_API_KEY_INVITATIONS` absente), `envoyerEmail` (`lib/resend/notifications.ts`) retourne donc
`{ ok: false }` dès le départ, sans lever d'exception (comportement documenté de ce module). Le
tenant est malgré tout bien créé (`ok: true` + `avertissement`, pas un échec de création). Décision
de Vincent : tester le vrai envoi d'invitation sur le déploiement Vercel plutôt qu'en local, et
supprimer ce tenant de test créé en local.

## Test réel du tenant "acme" — corrections trouvées en testant (11/09/2026)

Suite du test de bout en bout sur "acme" (dépôt de congés, transmission paie, annulation) : plusieurs
correctifs réels trouvés en cours de route.

- **"Annuler cette demande" disponible aussi depuis "Suivre mon solde"** (`DashboardPage.tsx`) —
  manquait dans ce popin, décision d'origine du 28/08 étant de ne pas dupliquer avec `/historique` ;
  revue à la demande explicite de Vincent (vue collaborateur, accepte la duplication).
- **Bug RLS réel : un salarié annulant sa propre demande ne pouvait pas écrire dans
  `decisions_demande`** — seuls manager/admin avaient une policy INSERT. Le retrait lui-même
  fonctionnait (`demandes_conges.statut` mis à jour, policy existante), mais le journal détaillé
  (`DetailCongePanel`) n'affichait jamais "Vous avez annulé"/"Retirée" pour ce cas, faute de ligne
  journal — échec silencieux (best-effort, voir `deciderDemande`). Nouvelle policy, restreinte au
  strict nécessaire (`statut = 'annulee'`, sur sa propre demande, décidée par soi-même) :
  ```sql
  create policy "decisions_demande: salarié retire sa propre demande"
    on decisions_demande for insert
    with check (
      entreprise_id = my_entreprise_id()
      and statut = 'annulee'
      and decide_par = my_utilisateur_id()
      and exists (
        select 1 from demandes_conges d
        where d.id = decisions_demande.demande_id
        and d.utilisateur_id = my_utilisateur_id()
      )
    );
  ```
  Cas resté non exercé jusqu'ici : le commentaire d'origine de `ActiviteRecenteFeed.tsx` affirmait
  encore "le retrait par le salarié lui-même n'a aucun appelant dans l'UI, ce cas ne se produit pas
  en pratique" — plus vrai depuis le 28/08 (`DetailCongePanel.onRetirer`), corrigé.
- **"Vous avez X" plutôt que "X par Nom"** quand l'auteur d'une action (décision, transmission, pris
  en compte) est l'utilisateur qui regarde — `DetailCongePanel.tsx` (feed d'un congé) et
  `ActiviteRecenteFeed.tsx` ("Activité récente" d'Accueil, cas signalé : "lambda a annulé votre
  journée de RTT" alors que c'était lambda lui-même qui venait d'annuler).
- **`SoldeDetailPanel.tsx` ne se rafraîchissait pas après une annulation** — `onRetirer` appelait
  bien le retrait, mais rien ne redéclenchait `useHistoriqueSolde`'s `refetch()` ensuite (contrairement
  à `soumettreAjustement`, juste au-dessus, qui le fait déjà) : la ligne annulée restait affichée,
  "Solde actuel" ne se mettait pas à jour tant que le popin n'était pas rouvert.
- **Précision de tri du journal** — `Demande` porte maintenant `datePoseTri`/`dateDecisionTri`
  (timestamptz complet) en plus de `datePose`/`dateDecision` (toujours tronqués au jour, inchangés
  partout ailleurs) : `ActiviteRecenteFeed.tsx` trie dessus pour départager plusieurs événements du
  même jour, et affiche désormais l'heure/minute ("Le 11/09/2026 à 14:32", `formatDateHeureAction`)
  plutôt que la date seule.
- **Calendrier consolidé compressé avec seulement 3 mois affichés** (`CalendrierGlobal.tsx`) — la
  grille parente utilisait `xl:grid-cols-[max-content_16rem]`, alors que les mini-calendriers ont des
  largeurs en pourcentage (`lg:w-[calc((100%-20px)/3)]`) : un pourcentage n'a pas de référence stable
  à l'intérieur d'une colonne `max-content`. Corrigé en `minmax(0,797px)_16rem`, même gabarit que
  `TransmissionsPaiePage.tsx`/`VerifierFichesPaiePage2.tsx` ailleurs dans l'app.

## Cadre de la refonte du moteur de soldes — audit + architecture cible (11/09/2026)

Suite du fil ouvert le 10/09 ("on n'a pas la bonne méthode, on bricole") : Vincent a demandé de poser
le cadre de la refonte plutôt que de continuer à patcher `soldes.repository.ts` au coup par coup.
Déclencheur du jour : un CPA posé à cheval sur deux mois (30/10 → 02/11) sur "acme" apparaissait
compté en CP au lieu de CPA, à cause du correctif du 10/09 ("CPA → CP dès que sa date tombe dans la
période en cours") — qui n'a de sens que si une vraie bascule a lieu, pas dans une période longue
(année civile) où rien ne bascule entre octobre et novembre.

**Document complet** : plan Claude Code (audit détaillé des 4 formules divergentes — `fetchSoldes`,
`fetchHistoriqueCp`, `fetchHistoriqueCpa`, `fetchSoldeAnticipe` — et de leur historique de correctifs
qui se marchent dessus). Pas encore commité dans le repo (fichier de plan local) — à reprendre en
session d'implémentation.

**Décisions actées** :
- Un CPA reste décompté du solde CPA jusqu'à la vraie bascule, jamais reclassé en CP avant — annule
  le comportement du 10/09/2026.
- Le bonus d'ancienneté est un jour de CP comme un autre (donné à la date anniversaire) : calculé et
  ajouté **une seule fois**, au moment où le capital CP d'une période est déterminé — plus jamais
  dans la formule d'accrual CPA (le hack "dernier jour de la période", ajouté le 10/09 pour faire
  coïncider deux calculs séparés, disparaît). Reportable par nature, pas d'expiration à la bascule.
- Architecture retenue : geler un résultat dès qu'un événement admin le confirme, ne plus jamais le
  recalculer. Deux granularités : bascule de période (CP/CPA, ~1x/an, capital d'ouverture calculé une
  fois et persisté) et validation mensuelle du réel (déjà le rôle de `exports_paie.pris_en_compte`,
  livré aujourd'hui — rien de nouveau à construire côté mensuel, juste s'assurer que le calcul du
  réel lit bien ce gel). Seule la période/le mois **en cours** reste calculé en direct.

**Pas d'implémentation aujourd'hui** — décidé explicitement pour ne pas recoder sous pression. Voir
Backlog, item "Refonte du moteur de calcul CP/CPA à la bascule de période".

## Refonte du moteur de calcul CP/CPA — implémentation, vérification, "rendre tangible" (11-14/09/2026)

Suite du cadre posé le 11/09/2026 ci-dessus — implémenté le jour même, puis vérifié et complété les
jours suivants.

**Implémentation (11/09/2026)** : `resolverCapitalOuvertureCp` (`soldes.repository.ts`) devient la
source unique du capital d'ouverture CP — remplace les calculs dupliqués de `fetchSoldes`/
`fetchHistoriqueCp`. Deux tables de gel : `soldes_periode` (capital d'ouverture figé dès qu'une
période CP est close, écriture paresseuse au premier calcul rencontré) et `acquisitions_gelees`
(acquisition RTT/CPA figée mois par mois, à la validation de l'export paie qui couvre ce mois —
protège un mois déjà confirmé en paie d'un changement ultérieur du taux d'acquisition, bug réel
trouvé en testant : un changement de taux réécrivait rétroactivement le transfert CPA d'une période
déjà close). Au passage : le CPA à cheval sur deux mois sans bascule (30/10→02/11) et la demande CP
annulée après avoir compté dans le solde théorique (affichée barrée plutôt que disparue) sont
également corrigés.

**Vérification (11 et 14/09/2026)** : invariant `CP(bascule) = CP(veille) + CPA(veille) + bonus`
vérifié en simulant la bascule sur **acme** (période civile, 11/09) ET **test3** (période juin-mai,
14/09, avec un vrai bonus d'ancienneté à 5 ans en jeu : 50,38 = 22 + 27,38 + 1). `fetchHistoriqueCpa`
n'avait par ailleurs jamais eu de vraie séparation réel/théorique dans son détail événement par
événement (un CPA validé mais jamais transmis apparaissait à tort comme "passé en paie") — corrigé le
même principe que `fetchHistoriqueCp` (réel = `lignesTransmises`/`pris_en_compte`).

**"Rendre tangible" la bascule (14/09/2026, demande de Vincent — reprend l'item Backlog du
29/08/2026)** : "Solde N-1" reste une seule ligne agrégée dans le feed de suivi de solde (`SoldeDetailPanel.tsx`),
mais devient cliquable dès qu'un détail existe (capital calculé, pas un solde initial saisi à la
main) — ouvre un panneau latéral (`DetailSoldeDepartPanel.tsx`, même gabarit que
`DetailAjustementPanel`) qui décompose le chiffre en 3 lignes, dans cet ordre précis : **Congés
acquis N-1** (transfert CPA), **Jour(s) ancienneté**, **Report CP N-1**. Premier essai (éclater la
ligne du tableau elle-même en 3 lignes) écarté par Vincent ("je ne voyais pas ça comme ça") au profit
de ce panneau au clic, qui reprend la charte déjà posée pour les régularisations.

**Cas limite volontairement laissé de côté** : un CPA posé à cheval sur une bascule de période
(ex. 31/12→08/01) donne un solde "à la date de la demande" incohérent (le CPA repart virtuellement à
0 à la bascule). Un premier réflexe (plafonner le picker au même titre que le CP) a été codé puis
retiré sur demande de Vincent ("pas logique, revient en arrière") — reste en Backlog comme sujet à
étudier plutôt que patché.

## SoldeCard CPA — libellé "À poser à partir du" (14/09/2026)

Signalé par Vincent sur "Suivre les soldes" : la card CPA affichait "À poser avant le
{fin de période}", copié tel quel du libellé CP/RTT — trompeur pour le CPA, qui n'a pas de date
limite (reste décompté du solde CPA jusqu'à la vraie bascule, quelle que soit sa date, voir la
refonte du moteur ci-dessus). Le design system (`DesignSystemPage.tsx`) documentait déjà le bon
libellé ("À poser à partir de") sans jamais l'avoir branché sur le vrai composant.

Corrigé en 3 passes successives (Vincent a précisé la date exacte au fur et à mesure) :
"À poser à partir du" + **1er jour de la PROCHAINE période de référence** (même jour/mois que le
début de la période en cours, un an plus tard — ex. 01/06/2026 → 01/06/2027 sur une période
juin-mai) : la date où ce CPA deviendra du CP, pas une date à partir de laquelle il serait possible
de le poser (déjà possible immédiatement). `fetchSoldes`, bloc CPA de `soldes.repository.ts`.

## Création d'utilisateur : case à cocher pour sauter l'envoi de l'invitation (14/09/2026)

Signalé par Vincent en préparant la tournée de démo sur acme : créer un compte pour Delphine sans
déclencher immédiatement un vrai e-mail d'invitation ("je ne suis pas certain que cela soit pertinent
si on créé des accès, pour tester"). Nouvelle checkbox "Envoyer l'invitation par email" sur
`UtilisateurFichePage.tsx` (mode création uniquement), cochée par défaut (comportement inchangé si on
ne touche à rien) — `envoyerInvitationEmail` (état local), `handleSubmit` n'appelle `inviterUtilisateur`
que si elle est cochée.

Bug trouvé en vérifiant en prod (création/suppression de plusieurs comptes de test réels) : le toast
de succès disait systématiquement "... a reçu un e-mail" même quand la case était décochée —
`onCreated` ne savait pas si l'invitation était partie. Corrigé en threadant
`invitationEnvoyee: boolean` à travers le callback jusqu'à `UtilisateursListPage.tsx`, qui choisit le
bon texte de toast en fonction ("Aucun e-mail envoyé — invitation à déclencher depuis sa fiche quand
nécessaire." sinon).

## Calendrier : CPI bloqué quand l'objectif de congés imposés est à 0 (14/09/2026)

Bug réel trouvé par Vincent sur acme : Delphine avait réussi à paramétrer un congé payé imposé (CPI)
alors que l'objectif de jours CPI était à 0 dans Paramétrer > Congés & RTT — le sélecteur de mode de
`ModalPoserJourImpose` restait ouvert sur "CPI" même quand ce mode n'a plus de sens pour l'entreprise.
Règle posée : si l'objectif CPI est à 0, impossible de paramétrer un congé imposé.

`ModalPoserJourImpose.tsx` reçoit une nouvelle prop requise `cpiActif: boolean`
(`CalendrierPage.tsx` la calcule via `cibleJoursCpi > 0`) — `modesDisponibles` filtre "CPI" hors de la
liste si `!cpiActif`, le `<SelectPille>` se désactive automatiquement s'il ne reste qu'un seul mode
(DJI), et le mode initial est reclampé sur "DJI" si "CPI" était sélectionné par défaut mais indisponible.

## Accueil — refonte du calendrier "Mon Calendrier" (14-15/09/2026)

Longue itération sur le calendrier de la home (`DashboardPage.tsx`), en plusieurs vagues successives
le même jour, suite à une remarque de Vincent sur la complexité de l'écran ("je me demande si la vue
calendrier du collaborateur est pas trop compliquée... la vue liste je me demande si elle est utile...
le sélecteur de calendrier est aussi compliqué en définitive").

**Vue liste et sélecteur d'onglets masqués** : `ProchainsJoursOffCard` (liste "Prochains jours off")
et les 3 pills onglets (Année en cours/Période CP/année suivante, ajoutés le 10/09) retirés de
l'affichage — code conservé, pas supprimé (`AFFICHER_PROCHAINS_JOURS_OFF = false`), pour ne rien
reconstruire si besoin de revenir en arrière. Le calendrier prend toute la largeur, grille passée à
4 mois par ligne.

**Panneau détail congé au clic (`DetailCongePanel`), 3 itérations pour caler sa position** :
1er essai — clic sur un congé personnel (CP/RTT/CPA) ouvre le panneau à droite, qui pousse le
calendrier à recomposer 4→3 colonnes. 2e essai (Vincent : "il faudrait que le détail congé s'affiche
toujours à la même place") — vraie grille CSS 4 colonnes fixes (3 pour les mois, 1 réservée en dur au
panneau, vide sinon) plutôt qu'un `flex-wrap` recomposé au clic. La légende (`CompteurTypologies`,
nouvelle prop `vertical`) suit le même sort : déplacée dans cette 4ᵉ colonne, empilée verticalement,
puis réordonnée pour passer AU-DESSUS du panneau détail plutôt qu'en dessous (Vincent : "le composant
congé détail doit se positionner au-dessus de la légende").

**Fenêtre glissante réduite de 12 à 9 mois** (Vincent : "c'est suffisant") — `finFenetre9Mois` remplace
`finFenetre12Mois`, du mois en cours inclus aux 8 suivants (3 lignes de 3 mois pile).

**Panneau détail sticky — 2 bugs CSS réels trouvés en vérifiant par mesure DOM précise
(`getBoundingClientRect()`/`getComputedStyle()`, pas au screenshot — jugé peu fiable à résolution
réduite pour un positionnement au pixel près)** : un premier essai `scrollIntoView` au clic (pour
ramener le panneau à l'écran sur un jour cliqué bas dans le calendrier) a été rejeté par Vincent ("non...
en desktop tu affiches le détail en le calant en haut du calendrier que tu consultes") au profit d'un
comportement passivement sticky, déjà prévu dans `DetailCongePanel` (`xl:sticky xl:top-4`) mais qui ne
fonctionnait pas :
1. La grille était calée sur le seuil `lg:` alors que le `sticky` de `DetailCongePanel` n'active qu'à
   `xl:` (≥1280px) — zone morte entre 1024 et 1279px où le panneau restait un bloc plein largeur sans
   style sticky. Seuil de la grille remonté à `xl:`, aligné.
2. `animate-stagger-in` sur le conteneur ancêtre laissait un `transform: translateY(0)` posé après
   l'animation (`animation-fill-mode: both`), ce qui crée un référentiel de positionnement CSS cassant
   `sticky`/`fixed` pour tout descendant (même piège déjà rencontré et documenté pour
   `SnippetJourCalendrier`, côté `position: fixed`) — retiré de ce conteneur précis.
3. `items-start` sur la grille 4 colonnes gardait la 4ᵉ colonne aussi haute que son seul contenu
   (~300px) au lieu de la hauteur complète de la grille (~1200px, 3 lignes de mois) — un élément
   `sticky` ne peut coller que dans les limites de son propre parent, donc le `sticky` s'arrêtait de
   fonctionner dès qu'on scrollait au-delà de ces ~300px. Retiré (défaut `stretch`), vérifié par mesure
   DOM : le panneau reste bien collé à `top: 16px` même scrollé loin dans la page.

**Distinction validé/en attente par la couleur du chiffre, essayée puis en partie annulée** : Vincent a
d'abord demandé de remplacer l'ancien fond atténué ("on joue sur la transparence, ce n'est pas efficace
visuellement") par un fond toujours plein + chiffre orange (`text-status-warning-fg`, en attente) ou
vert (`text-status-success-fg`, validé) — nouvelle prop `classeTexteChiffre` sur `PastilleJour`
(`MiniCalendrier.tsx`), appliquée aux demandes personnelles (`tipoDuJour`) ET, dans un premier temps,
aux jours communs CPI/DJI (`communDuJour`). **Annulé le lendemain pour les CPI/DJI uniquement**
("annule ça") — un CI n'a pas de vraie notion de validation, retour au chiffre blanc par défaut pour
eux ; le mécanisme (`classeTexteChiffre`) reste en place et actif pour les demandes personnelles.

**Card détail CI/FE (`DetailJourCommunPanel.tsx`, nouveau composant), en complément — pas en
remplacement — du popover existant** : Vincent a demandé de traiter les CPI/DJI ("CI") et les Fériés
("FE") avec une card détail dans la 4ᵉ colonne, comme les demandes personnelles, mais explicitement
"pour le moment tu ne remplaces pas les over" — le popover `SnippetJourCalendrier` devait continuer à
fonctionner en parallèle. Nouveau composant lecture seule (pas de section Décision/Annulation, mention
"Non modifiable — paramétré par l'administrateur"), même gabarit bandeau+`TypeBadge` que
`DetailSoldeDepartPanel`. Nouvel état `jourCommunSelectionne` dans `DashboardPage.tsx`,
`handleJourClick` déclenche désormais les deux (card + popover) sur un CPI. **Affiné dans la foulée** :
Vincent a constaté que la card rendait le popover redondant pour DJI et Férié (pas pour CPI) — le
popover `SnippetJourCalendrier` ne se déclenche donc plus que pour un CPI
(`setSnippet(jour.kind === "cpi" ? { jour, ancre } : null)`), retiré pour DJI/Férié qui n'affichent plus
que la card.

## Calendrier simplifié — finitions et propagation à `/suivre/calendrier` (15/09/2026)

Suite de la refonte du calendrier de la veille (section précédente), tous les points restants du
Backlog "Calendrier simplifié" traités le même jour.

**Jours passés atténués** (`estPasse` sur `MiniCalendrier.tsx`) : chiffre à opacité 50% pour tout jour
passé vide, SAUF un jour déjà posé (congé personnel) qui reste à pleine opacité — exception demandée
par Vincent pour ne pas perdre en lisibilité l'historique récent d'un collaborateur.

**Icône "+" au survol d'un jour vide — pop plus visible** : Vincent l'a trouvée peu visible ("je
voudrais qu'il pope plus"), plusieurs tailles testées en direct (14 → 18 → 22 → 26 → 28px) avant la
demande finale — une vraie transition d'échelle façon "grossit au survol" plutôt qu'un changement de
taille brut : icône rendue à taille fixe (28px, 32px sur `MiniCalendrier` agrandi) et animée via
`scale-50 opacity-0` → `group-hover:scale-100 group-hover:opacity-100` (`transition-[transform,opacity]`).

**Navigation "Commence : Aujourd'hui / Il y a 3 mois"** (remplace les 3 anciens onglets Année en
cours/Période CP/année suivante, jugés trop compliqués) — décale le début de la fenêtre glissante de 9
mois de 3 mois en arrière sans changer sa largeur, `<select>` natif stylé en texte souligné vert
(`text-mint`) + `ChevronDown`, dupliqué à l'identique entre `DashboardPage.tsx`
(`SelectCommence`) et `CalendrierCollaborateur.tsx` (duplication assumée, même convention que le reste
de ces deux écrans).

**Bug couleur du chiffre sur une barre fusionnée multi-jours** (`MiniCalendrier.tsx`) — `apparenceKey`
ne tenait pas compte de `classeTexteChiffre`, ce qui pouvait fusionner visuellement deux segments de
couleurs de texte différentes (ex. jour validé vert collé à un jour en attente orange) en une seule
barre sans rupture. `PeriodeSegment` prend désormais `classeTexteChiffre` en prop et l'`apparenceKey`
en tient compte pour ne fusionner que des segments réellement identiques.

**Légende `CompteurTypologies`** : le nombre de jours entre parenthèses (ex. "C. payés (6,5 j)")
retiré (demande explicite de Vincent) — `jours` reste calculé dans `TypologieCompteur` mais n'est plus
affiché, seuls la puce de couleur et le libellé restent.

**Propagation vers `/suivre/calendrier`** (`CalendrierCollaborateur.tsx`, utilisé par managers/admins
pour consulter — pas modifier — le calendrier d'un collaborateur) : entièrement refondu sur le même
gabarit que `DashboardPage.tsx` (fenêtre 9 mois, 4ᵉ colonne `DetailCongePanel`/`DetailJourCommunPanel`,
couleur du chiffre, chevauchement demande/férié/DJI, `moitieCliquee`, `estPasse`, `SelectCommence`),
avec une différence volontaire : pas de bouton "+"/clic sur un jour vide, un manager/admin ne pose
jamais de congé à la place d'un collaborateur depuis cet écran (hors scope, cf. clarification de
Vincent ci-dessous). Nuance "déjà transmis en paie" (`lignesTransmissionParDemande`, même mécanisme que
`SuivreDemandesPage.tsx`) branchée dans la foulée après l'avoir d'abord omise.

**Droits manager/admin sur `DetailCongePanel` — modèle simplifié, tranché par Vincent** : "je pense
qu'il faut partir du principe que aujourd'hui les droits des managers sont les mêmes que ceux des
administrateurs avec juste un droit supplémentaire : la validation des congés". Remplace un modèle
intermédiaire testé plus tôt le même jour (bouton "Régulariser" pour un manager sur une demande validée
déjà transmise, façon `managerPeutAnnuler`) que Vincent a rejeté en le revoyant en vrai sur acme ("j'ai
encore des regularisations... je pensais que ca n'existait plus"). Modèle final, appliqué à la fois
sur `CalendrierCollaborateur.tsx` et `SuivreDemandesPage.tsx` (qui avait le même
"reliquat") : manager ET admin peuvent tous les deux "Annuler cette demande" à tout moment, y compris
déjà transmise en paie (`peutAnnulerDejaTransmis` toujours vrai pour les deux rôles) ; le manager garde
en plus Valider/Refuser comme seul droit distinctif. `onRegulariser`/`managerPeutAnnuler` retirés des
deux écrans.

**"Annuler cette demande" — transition de fermeture du panneau** (`DetailCongePanel.tsx`), demandée par
Vincent ("il faudrait une transition") : contrairement aux autres actions (Refuser/Signaler comme non
pris/Restaurer) qui laissent le panneau ouvert, un retrait réussi le referme en 3 temps pour que le
résultat reste lisible avant de disparaître — le panneau reste affiché ~1,5s (`DUREE_MAINTIEN_RETRAIT_MS`),
la section "Annuler cette demande" se replie, puis tout le panneau s'estompe (`fermetureEnCours`,
`transition-opacity duration-300`) avant l'appel à `onClose`.

**Clarification du rôle de `/suivre/calendrier`, actée par Vincent pour cadrer ces changements** : "les
administrateurs et les managers ont la possibilité de consulter les calendriers des collaborateurs, ils
ne peuvent y ajouter des jours de congés pour un tiers. En revanche ils ont les droits d'annulation /
validation d'un jour de congé en fonction de leur profil via le template détail jour congé, comme dans
toute la partie suivre."

## Régression droits manager (15/09/2026) — 3 correctifs après la refonte ci-dessus

Trois bugs trouvés par Vincent en vérifiant en direct sur acme, tous causés par le retrait de
`onRegulariser`/`managerPeutAnnuler` (section précédente) — documentés séparément du chantier
d'origine car découverts et corrigés après coup, dans une deuxième passe.

**1. Manager ne pouvait plus du tout valider/refuser une demande** (`DetailCongePanel.tsx`) — "putain
ya une regression sur les droits.... le manager ne peut plus valider les congés". Cause : `peutDecider`
valait `Boolean(onValider && onRefuser && onRegulariser)` — aucun appelant ne passant plus
`onRegulariser` depuis son retrait, `peutDecider` restait désormais TOUJOURS `false`, masquant tout
l'encart Décision (Valider/Refuser) pour le manager, sur tous les écrans. Corrigé en retirant
`onRegulariser` entièrement de `DetailCongePanel.tsx` (prop, état `regularisationOuverte`, bouton
"Signaler comme non pris") — devenu mort partout — et en ramenant `peutDecider` à
`Boolean(onValider && onRefuser)`.

**2. "Annuler cette demande" redondant avec Décision sur une demande "en attente"** : une fois (1)
corrigé, le manager voyait à la fois l'encart Décision ET le lien "Annuler cette demande" sur une même
demande en attente — capture d'écran à l'appui, Vincent : "Ce n'est pas ce qui est prévu". Cause :
`onRetirer` est désormais accordé au manager sans condition de statut (modèle "manager = admin + droit
de validation"), alors qu'avant cette refonte le manager n'avait `onRetirer` que sur une demande déjà
validée (`managerPeutAnnuler` exigeait `statut === "validé"`) — la branche "en attente" de
`peutAnnulerCetteDemande` était donc auparavant seulement empruntée par l'admin (qui n'a pas de
Décision). Corrigé en conditionnant cette branche à `!peutDecider` :
`(selection.statut === "en attente" && !peutDecider) || peutAnnulerValide || (dejaTransmis &&
peutAnnulerDejaTransmis)` — un viewer qui a Décision (manager) n'a plus besoin d'un "Annuler" séparé
sur du "en attente" (Refuser joue ce rôle), un viewer qui n'en a pas (admin) le garde.

**3. "Suivre les soldes" n'avait jamais eu de bloc Décision** — Vincent, capture d'écran à l'appui (une
demande CP d'Olivier lui-même, 9→19 nov., en attente, ouverte depuis "Suivre les soldes") : "olivier ne
peut pas valider un congé non validé". Cause différente des deux précédentes : `SoldeDetailPanel.tsx`/
`SuivreSoldesPage2.tsx` n'avaient jamais câblé `onValider`/`onRefuser` sur `DetailCongePanel` — seul
`onRetirer` existait sur cet écran depuis toujours (choix d'origine documenté dans le code : "popin en
lecture + Annuler cette demande uniquement"), un vrai troisième "reliquat" du même genre que
`onRegulariser` dans `SuivreDemandesPage.tsx`, découvert seulement maintenant parce que Vincent a
testé ce chemin précis. Corrigé en ajoutant `onValider`/`onRefuser` à `SoldeDetailPanel.tsx` (même
signature `(demandeId, commentaire) => Promise<void>` que `onRetirer`, wrappés en interne avec
`refetch()` après succès) et en les câblant manager-only dans `SuivreSoldesPage2.tsx`
(`validerDemande`/`refuserDemande` du repository) ; `peutAnnulerDejaTransmis` aligné au passage sur
`estAdmin || estManager` (il était encore admin-only, même incohérence que les deux autres écrans avant
leur correctif).

**Leçon retenue** : retirer une prop (`onRegulariser`) sans auditer tous les booléens dérivés qui la
référencent (`peutDecider`) a cassé une fonctionnalité sans rapport visible avec le changement voulu —
et le même modèle de droits ("manager = admin + validation") vivait dupliqué dans 3 écrans distincts
(`SuivreDemandesPage.tsx`, `CalendrierCollaborateur.tsx`, `SuivreSoldesPage2.tsx`/`SoldeDetailPanel.tsx`),
chacun avec sa propre variante figée d'un modèle de droits plus ancien — un point qui aurait mérité un
audit global (`grep onRegulariser`/`peutAnnulerDejaTransmis` sur tout `components/suivre/`) avant de
considérer le chantier terminé plutôt qu'une correction écran par écran au fil des retours de Vincent.

## Bug : CE/RECUP/EVT_FAM jamais transmis en paie (15/09/2026)

Signalé par Vincent : "j'ai posé un congé exceptionnel, il n'apparait pas dans les export paie (le
Congé sans solde oui), c'est normal ?" — non, confirmé comme un vrai bug après investigation.

**Cause** : `lib/data/exportsPaie.repository.ts` (`fetchDemandesAvecSoldeTransmission`,
`fetchDemandesEnAttenteAvant`) et `lib/data/demandes.repository.ts` (`fetchCongesConsommesPeriode`)
filtraient les demandes transmissibles en paie sur `type === "CP" || type === "RTT" || type ===
"CSS"` — trois endroits, même filtre dupliqué, aucun des trois n'incluait CE (Congé exceptionnel),
RECUP (Récupération) ni EVT_FAM (Événement familial). Vérifié par l'historique git avant de corriger
(Vincent avait demandé d'investiguer plutôt que de corriger à l'aveugle) : les 4 types "sans solde"
(CSS/CE/RECUP/EVT_FAM) ont été introduits ENSEMBLE le 04/08/2026 (`0e71ca1`, "types d'absence sans
compteur de solde"), et `exportsPaie.repository.ts` n'a été créé que 20 jours plus tard (24/08/2026,
`8e1c459`) — CE existait donc déjà au moment où ce filtre a été écrit. Aucun commit ni ligne de
CONTEXTE.md n'explique pourquoi CSS a été retenu et pas les 3 autres, qui sont pourtant à égalité des
types "sans solde associé" — tout indique un oubli plutôt qu'un choix métier assumé.

**Correctif** : nouvelle constante partagée `TYPES_TRANSMISSIBLES_PAIE` (les 6 types transmissibles :
CP/RTT/CSS/CE/RECUP/EVT_FAM), définie dans `demandes.repository.ts` (import par
`exportsPaie.repository.ts`, pas l'inverse, pour éviter un cycle) et réutilisée aux 3 endroits qui
dupliquaient jusque-là le même filtre à la main.

**Effet de bord signalé par Vincent en vérifiant le fix** : une fois CE remonté dans "Quels congés
transmettre", il tranchait dans le bandeau sticky récapitulatif avec un rendu visuel différent des
types "officiels" — CP/RTT/CPA en pastille colorée (`TypeBadge` variant "pill", décision du
25/08/2026), CSS/CE/RECUP/EVT_FAM en simple texte gris à côté. Vincent : "intégrer les CSS CE comme
les CP / RTT /CPA/EVT" — les 4 types "autres" (`pillsAutres`) passent désormais au même rendu
`TypeBadge` pill que les 3 "principaux" (`pillsPrincipales`), seule différence conservée : masqués
quand nuls (pas de "0 j" permanent pour un CE/RECUP qui n'arrive jamais, contrairement à CP/RTT/CPA
qui restent visibles même à 0 — "le 0 est une donnée importante").

**Régression suite au fix — l'export CSV plantait dès qu'un CE/RECUP/EVT_FAM était présent** :
"le lien exporter le CSV ne semble plus fonctionner". Cause : `TransmissionsPaiePage.tsx` avait son
propre type local `TypeConsomme = "CP" | "RTT" | "CPA" | "CSS"` (4 valeurs, pas les 7), utilisé par
`ligneVide()`/`grouperParCollaborateur()`/`genererCsv()` pour le CSV — avant le fix ci-dessus, CE
n'atteignait jamais cette fonction (filtré en amont), donc l'écart entre `TypeConsomme` et les 7
types réels restait invisible. Une fois CE remonté, `grouperParCollaborateur` faisait
`ligne.parType["CE"].jours += ...` sur une clé que `ligneVide()` n'initialise pas → `TypeError`
silencieuse côté client, le bouton "Exporter (CSV)" ne produisait plus rien. Corrigé en étendant
`TypeConsomme`/`LABEL_TYPE`/`ligneVide()`/`ORDRE_TYPE_CSV` aux 4 types "sans solde" — vérifié en
interceptant `URL.createObjectURL` pour lire le contenu du CSV généré plutôt que de compter sur le
téléchargement (inerte dans le panneau de test) : le CE apparaît bien comme ligne du CSV.

**Nuance sur l'audit "autres oublis similaires" lancé juste avant** (voir Backlog/point 75) : cet
endroit précis (`TypeConsomme`/`ORDRE_TYPE_CSV`) avait été repéré par l'audit, qui l'a écarté comme
"légitime" à cause d'un commentaire daté du 28/08/2026 expliquant explicitement l'exclusion de
CE/RECUP/EVT_FAM ("hors périmètre du CSV"). Ce commentaire documentait une exclusion réellement
délibérée à l'époque — mais elle a cessé d'être cohérente dès que le fix `TYPES_TRANSMISSIBLES_PAIE`
a changé ce qui alimente cette fonction en amont, sans que le commentaire (ni le code) ne soit
repassé en revue. Leçon : un commentaire qui justifie une exclusion de type reste correct pour l'état
du code au moment où il a été écrit, pas nécessairement après qu'un filtre en amont change — à
revérifier explicitement quand on élargit un périmètre de types quelque part dans le pipeline.

## Demi-journée DJI matin en fin de période — confirmé résolu (15/09/2026)

Item Backlog ouvert depuis le 20/08/2026 ("probablement déjà traité, à confirmer par Vincent plus
tard") : le verrouillage du sélecteur de demi-journée sur une DJI (18/08/2026, `djiSurDate`/
`demiParDefautDebut`/`demiParDefautFin` dans `PoserDemandeModal.tsx`) couvrait-il bien le cas où la
période d'une demande se termine sur une DJI matin ? Vincent confirme aujourd'hui que c'est le cas —
aucun changement de code, juste la levée du doute qui restait en suspens depuis un mois.

## Palette de couleurs des congés — longue session de tests, rien retenu (15/09/2026)

Backlog "Tester et modifier la couleur des congés CP" — Vincent voulait "trouver une combinaison à
la fois élégante et lisible". Session d'essais en direct sur `app/globals.css` (`--color-cp`/`-rtt`/
`-cpa`/`-css`/`-ce`/`-cpi`/`-recup`/`-evtfam`/`-dji`/`-ferie`), chaque changement commité puis
souvent reverté au tour suivant. **Aucune teinte n'a été retenue** — la palette a fini la session
identique à son état de départ.

**Constat objectif posé au calcul (contraste WCAG)** : avec le modèle actuel du calendrier (chiffre
toujours blanc + contour orange `ring-status-warning-fg` pour "en attente", voir plus haut "Calendrier
simplifié" et `MiniCalendrier.tsx`/`ombreContour`), **aucune teinte de la palette d'origine** ne
passe le seuil de contraste texte (4.5:1) ni le seuil contour non-textuel (3:1) — pas même les
couleurs déjà en prod avant cette session. Le meilleur cas (CPI/DJI `#496580`) plafonne à 6.1:1 en
texte mais seulement 1.8:1 en contour. Le problème est structurel, pas un mauvais choix de teinte
individuelle : un fond doit être À LA FOIS assez sombre pour porter du blanc ET assez éloigné en
luminance de l'orange (`#c77700`, luminance ~0.25) pour qu'un contour de 2px s'y voie — les teintes
pastel/moyennes utilisées dans l'app ne peuvent satisfaire aucune des deux contraintes.

**Pistes essayées, toutes rejetées par Vincent** :
- Turquoise CP (`#3ebcb3`) puis vert profond (`#315e59`) isolément — rejetés un par un.
- Palette complète "jewel tones" sombre (calculée pour franchir les deux seuils WCAG, ex. CP
  `#0b4f49`, CPI/DJI `#162a44`, RTT `#0a481f`...) — rejetée deux fois de suite ("moche et illisible",
  "on différencie rien" : les teintes très sombres nécessaires pour le contraste finissent par se
  ressembler entre elles, perdant la distinction de typologie qui est la seule fonction de cette
  palette).
- Interversion CP ↔ CPI/DJI — rejetée ("non même pas").
- Alignement de plusieurs types sur une même teinte (CSS/CE/RECUP/EVT_FAM en rose `#d98ca6`, CPA en
  bleu puis bleu nuit, DJI détaché de CPI en vert) — tenté puis abandonné en fin de session, retour à
  la palette d'origine.

**Non résolu** : reste à trouver une combinaison qui soit à la fois lisible, élégante et
différenciable — la contrainte "chiffre blanc partout" (posée le 15/09/2026, voir "Calendrier
simplifié" plus haut) rend l'exercice nettement plus dur qu'avec l'ancien modèle (chiffre coloré par
statut), où le fond pouvait rester clair. Piste à explorer une prochaine fois : soit accepter des
fonds plus sombres qu'aujourd'hui mais en travaillant la SATURATION plutôt que la LUMINOSITÉ pour
garder les teintes distinctes entre elles (le piège de cette session), soit remettre en cause la
contrainte elle-même (chiffre pas nécessairement blanc partout).

## CP/CPA — Parcours B : poser un CP directement sur la période suivante (16/09/2026)

Répond à l'item Backlog "Dépôt d'un CPA à cheval sur deux périodes CP" (11/09/2026, voir
Backlog.md) : poser un CPA "31/12/2026 → 08/01/2027" donnait un solde à la date de la demande de 0j
puis -6j après, parce qu'un CPA est virtuellement remis à 0 à chaque bascule — un dépôt à cheval sur
deux périodes n'a pas de sens dans ce mécanisme. Plafonner le picker "Au" (premier réflexe) a été
rejeté par Vincent ("pas logique, revient en arrière") — la vraie solution est celle documentée ici.

**Fausses pistes explorées et écartées avant d'arriver au cadrage final** (plusieurs allers-retours,
voir aussi le plan de session s'il est encore accessible) :
- Reclassement dynamique d'un CPA en CP dès que sa date de bascule est passée, même hors du parcours
  "Congés anticipés" — écarté, ce n'est pas ce qui a été demandé.
- "Option B" au sens large façon V2 ("poser directement en CP N+1, check solvabilité CP+CPA combiné,
  le type ne bouge jamais") — confondu un temps avec la V2 "formulaire unique CP/CPA à répartition
  automatique" (voir Backlog, écartée explicitement par Vincent le 16/09/2026 : "on va mettre ça dans
  une V2, on s'embarque pas dans un tunnel d'usine à gaz"). Ce n'est PAS ce qui a été implémenté.
- Suppression de la notion de CPA — jamais envisagée par Vincent, corrigé plusieurs fois en cours de
  cadrage ("on ne supprime pas les CPA putain").

### Le modèle retenu — deux parcours qui coexistent

**Parcours A — "Congés anticipés" (bouton existant, comportement INCHANGÉ)** :
- Cas 1, CPA posé pour une date dans la période en cours (faute de CP disponible) : reste décompté
  du solde CPA jusqu'à la vraie bascule, devient CP automatiquement ensuite. Déjà correct dans le
  code existant (`resolverCapitalOuvertureCp`, refonte du 11/09/2026) — rien à changer.
- Cas 2, CPA posé explicitement pour une date dans la période suivante : reste CPA indéfiniment, pas
  de reclassement automatique. Le "bug" perçu un temps (CPA jamais requalifié après sa propre
  bascule) n'en est plus un dès lors que le Parcours B existe — ce chemin devient secondaire, cas
  volontairement laissé tel quel.

**Parcours B — nouveau, sous le bouton "Congés Payés" existant (pas de nouveau bouton)** :
- Le garde-fou qui bloquait toute date au-delà de la période de référence en cours
  (`PoserDemandeModal.tsx`/`PoserCongePourCollaborateurModal.tsx`) est retiré, uniquement pour
  l'option "CP" — "Congés anticipés" garde son fonctionnement propre.
- **Contrôle de solvabilité à la pose** : vérifié contre le capital de la PÉRIODE CIBLE elle-même
  (projeté puisqu'elle n'a pas commencé), jamais contre le CP de la période en cours, jamais un
  bucket CPA générique.
- **Demande à cheval sur deux périodes** : scindée en DEUX demandes distinctes dès la soumission
  (une par période), chacune un CP simple entièrement contenu dans sa période — pas de répartition
  au prorata dans le moteur de consommation (`sommeJours` inchangé). Sur le calendrier, les deux
  pastilles adjacentes de même couleur se fondent déjà visuellement (mécanisme de fusion existant de
  `MiniCalendrier`).
- Le CP créé pour la portion "période suivante" est un CP normal (`is_anticipation: false`) dès le
  départ — jamais reclassé, puisque jamais mal typé.

**Ce qui ne bouge pas** : le moteur de calcul existant pour tout ce qui touche le Parcours A
(`resolverCapitalOuvertureCp`, `fetchHistoriqueCpa` pour la partie CPA "classique"), les ~17 endroits
qui affichent/colorent une demande CP vs CPA, le schéma de base de données (aucune migration).

### UI de la fenêtre de demande (`PoserDemandeModal.tsx`)

Au-dessus des tableaux de solde, quand l'option "CP" et une date au-delà de la période en cours sont
sélectionnées :
- Label "stabilo" fond jaune "CP en période de référence +1", sur la même ligne que le titre
  "Solde(s)".
- Cas à cheval : deux tableaux distincts, chacun avec son propre sous-titre — "Période en cours
  (**-Nj**)" (Solde / Après la demande) et "Période +1 (**-Nj**)" (Solde estimatif / Après la
  demande) — le nombre de jours en gras dans le sous-titre.
- Cas entièrement futur (pas de chevauchement) : un seul tableau, "Période +1 (-Nj)".
- `joursAvantBascule`/`joursApresBascule` répartissent les jours demandés de part et d'autre de la
  bascule pour alimenter ces deux totaux.

### `fetchCapitalPeriodeFuture` — capital projeté de la période cible

Nouvelle fonction (`lib/data/soldes.repository.ts`), alimentée par un nouveau hook
`useCapitalPeriodeFuture.ts`. **Corrigée une première fois le 16/09/2026 en cours de session** —
première version fausse : elle bornait l'accrual progressif sur la date de la demande elle-même
(`dateReference`), donnant un "Solde estimatif" de 0j dès que la date posée tombait tôt dans la
période cible (moins d'un mois entier écoulé depuis SON propre début). Vincent a corrigé : "on
évalue ici les jours de CP qui seront disponibles à cette date : c'est à dire les CPA transférés au
moment de la bascule + le reliquat de CP non consommés de la période précédente".

Formule retenue — reprend EXACTEMENT celle de `resolverCapitalOuvertureCp` (report + transfert CPA +
bonus d'ancienneté), mais évaluée à AUJOURD'HUI plutôt qu'à la fin de la période en cours (celle-ci
n'est pas terminée, contrairement à l'invariant que `resolverCapitalOuvertureCp` suppose pour toute
période qu'elle résout — impossible de l'appeler directement sur une période future) :
- **Report** = `max(0, capital de la période en cours − consommé validé de la période en cours)`,
  capital de la période en cours obtenu via `resolverCapitalOuvertureCp` (même fonction que pour
  l'Accueil, pas de logique dupliquée pour cette partie).
- **Transfert CPA** = même mécanique que le CPA affiché en direct (`fetchSoldeAnticipe("CPA",
  aujourd'hui)`) — accrual progressif de la période en cours, ancré sur aujourd'hui, PAS l'accrual
  complet de la période puisqu'elle n'est pas terminée.
- **Bonus d'ancienneté** évalué au début de la période cible.
- Le tout moins TOUS les CP déjà posés sur la période cible (`is_anticipation` true OU false — les
  deux parcours puisent dans le même capital).

### Affichage dans "Suivre mon solde" — réutilisation du feed CPA

Décision de Vincent (après une proposition de panneau "Solde N+1" navigable, rejetée — "je pense que
le trick ici est de passer le CP prévisionnel dans le compteur CPA. En gros on met la pill CP
exceptionnellement dans CPA avec un picto attention à coté") : pas de nouvel écran, le CP "Parcours
B" est injecté dans le feed CPA existant (`fetchHistoriqueCpa`) plutôt que d'exposer un solde par
période navigable.

- `fetchHistoriqueCpa` fusionne désormais deux requêtes — les vrais CPA (`is_anticipation=true`) et
  les CP directs datés après la fin de la période en cours (`is_anticipation=false`) — marqués
  `__cpDirect`/`estCpDirect` pour l'affichage.
- Label affiché : **"CPN+1"** (pas "CP" ni "CPA", pour ne pas les confondre avec un vrai CP de la
  période en cours ni un vrai CPA) — `libelleMouvementCpa`.
- `SoldeDetailPanel.tsx` : icône `TriangleAlert` (convention warning déjà utilisée ailleurs dans
  l'app) affichée à côté de la pill pour ces lignes, dans le tableau des mouvements validés ET dans
  "en attente".
- **Cohérence Accueil ↔ feed** (bug trouvé et corrigé le 16/09/2026, signalé par Vincent : "j'ai
  l'impression que le solde CPA de la home n'a pas été mis à jour... décalage entre 20j et 19j") :
  `fetchSoldes` (solde CPA affiché sur l'Accueil) ne décomptait que les vrais CPA, jamais les CP
  "Parcours B" — désormais aligné, la même fenêtre de CP direct (`is_anticipation=false`, daté après
  la fin de la période en cours) est soustraite du solde CPA de l'Accueil.
- **Mention dans le feed CP normal** (`fetchHistoriqueCp`, champ `cpSurPeriodeSuivante`, booléen
  calculé côté serveur) : bandeau `TriangleAlert` affiché en haut du feed CP quand un CP a été posé
  sur la période suivante — texte final (après un premier essai plus long, raccourci par Vincent) :
  **"Un congé CP sur la période suivante — comptabilisé dans le solde CPA."**

### Fichiers modifiés

`components/nouvelle-demande/PoserDemandeModal.tsx`,
`components/suivre/PoserCongePourCollaborateurModal.tsx` (scission à cheval, sans le détail de
prévisualisation), `lib/data/soldes.repository.ts` (`fetchCapitalPeriodeFuture`, extension de
`fetchHistoriqueCpa`/`fetchHistoriqueCp`/`fetchSoldes`), `hooks/useCapitalPeriodeFuture.ts`
(nouveau), `lib/types.ts` (`estCpDirect`, `cpSurPeriodeSuivante`), `components/suivre/
SoldeDetailPanel.tsx` (label CPN+1, icône warning, mention dans le feed CP). **Commité le
16/09/2026** (`192b0bb`, poussé sur `origin`).

## Vérification de la bascule de période + audit de fond (17/09/2026)

Suite du chantier Parcours B ci-dessus : Vincent a rejoué en conditions réelles le passage paie de
septembre à décembre 2026 puis la vraie bascule de la période de référence (acme, année civile), sur
son propre profil (Vincent Mayol/acme).

### Nettoyage préalable des données de test

Avant de rejouer le test, la base acme portait des résidus d'essais précédents (exports déjà
transmis, accruals mensuels gelés) qui auraient faussé un nouveau passage propre. Nettoyage effectué
en base (accès `service_role`, scope strictement filtré `entreprise_id = acme`, confirmé avant
exécution) : 24 lignes `export_paie_lignes`, 4 `exports_paie`, 18 `acquisitions_gelees` supprimées.
`soldes_periode` était déjà vide pour acme (aucune période encore réellement figée). Aucune
`demande_conges` touchée — seul l'historique "transmis en paie"/"accrual gelé" repart à zéro. Aucun
impact sur Abeil ni un autre tenant (filtre `entreprise_id` systématique, vérifié avant chaque
requête).

### Bug trouvé et corrigé en testant : historique de transmission incomplet selon l'écran d'ouverture

Sur un CPA à cheval sur deux mois (30/10 → 02/11), la popin de détail d'un congé
(`DetailCongePanel`) affichait un historique différent selon l'écran d'où elle s'ouvre : depuis
"Quels congés transmettre" (`TransmissionsPaiePage.tsx`), le feed montrait bien les 2 transmissions
(octobre + novembre) et le "pris en compte" d'octobre ; depuis "Vérifier les fiches de paie 2" et
"3", seule la transmission d'octobre apparaissait — ni son "pris en compte", ni la transmission de
novembre.

**Cause** : `VerifierFichesPaiePage2.tsx`/`VerifierFichesPaiePage3.tsx` construisaient les
`lignesTransmission` passées à `DetailCongePanel` à partir de `fetchCheckFichesPaie(exportId)`, qui
ne renvoie QUE les lignes de l'export en cours de vérification (`.eq("export_paie_id", exportId)`)
— exactement la même limitation que documentée dans l'item Backlog "Gestion des demandes à cheval"
(29/08/2026), qui n'avait été corrigée qu'à moitié à l'époque ("lignesTransmission jamais passé" →
corrigé en le passant, mais scopé au mauvais périmètre). `TransmissionsPaiePage.tsx`, lui, utilisait
déjà la bonne fonction (`fetchLignesTransmissionParDemande`, toutes périodes confondues) — pas
touché.

**Correctif** : dans les deux fichiers, ajout d'un fetch dédié de l'historique complet
(`fetchLignesTransmissionParDemande([demandeId])`) déclenché à l'ouverture de la popin de détail,
passé à `DetailCongePanel` à la place des lignes scopées à l'export — la liste "Jours"/événements du
mois affichée dans la card elle-même (hors popin) reste, elle, intentionnellement scopée à l'export
courant (contexte de vérification de CE mois précis).

### Audit de fond du moteur de calcul et du parcours transmission paie

Passe de relecture ciblée sur `soldes.repository.ts`/`exportsPaie.repository.ts`, en particulier
tout ce qui touche au Parcours B (code le plus récent) :
- **CP/CPA reste une distinction purement d'affichage** partout dans l'app (13 fichiers audités) :
  `demande.type` est toujours "CP" en base, jamais littéralement "CPA" — le badge est dérivé
  (`type==="CP" && isAnticipation`), appliqué de façon strictement identique partout. Aucun risque
  qu'un CP "Parcours B" (toujours `is_anticipation:false`) soit mal classé quelque part.
- `genererExportPaie` transmet un CPA en paie exactement comme un CP normal — **comportement voulu**
  (`TYPES_TRANSMISSIBLES_PAIE` filtre sur le type d'absence réel, pas sur `is_anticipation`) : la
  transmission paie porte sur une vraie absence physique, pas sur la source de financement interne.
- Pas de double-comptage possible à la bascule entre `fetchHistoriqueCp`/`fetchHistoriqueCpa` pour
  une demande Parcours B à cheval : une fois la période "+1" devenue la période en cours, elle sort
  automatiquement de la fenêtre "CP direct future" de `fetchHistoriqueCpa` (bornée à `>
  periodeEnCours.fin`) et rentre dans le feed CP normal — passage de relais propre.
- `geleAcquisitionsPourExport` (gel mensuel CP/RTT à la validation d'un export) n'a aucun point de
  contact avec le Parcours B, logique indépendante.

Aucun autre bug trouvé au-delà de celui ci-dessus.

### Résultat du test réel (acme, profil Vincent Mayol)

Export rejoué de septembre à décembre 2026, puis bascule de la période de référence (année civile,
01/01/2027) : **reliquat de 3,5j de CP** reporté, **solde CPA de 21j** transféré, et le CP "Parcours
B" posé à cheval sur 2026/2027 **bien pris en compte en deux temps**, sans doublon ni oubli sur
aucune des deux périodes. Chantier "Parcours B" considéré solide côté moteur de calcul.

### Fichiers modifiés (17/09/2026)

`components/suivre/VerifierFichesPaiePage2.tsx`, `components/suivre/VerifierFichesPaiePage3.tsx`
(fix historique de transmission incomplet, voir ci-dessus). `Backlog.md` (item "Vérification de la
bascule de période" passé en résolu ; nouvel item "Parcours transmission paie — points
d'optimisation", alimenté au fil de l'eau par Vincent pendant ce test, 12 points à date — voir
Backlog.md pour le détail, hors scope de cette session).

## Parcours transmission paie — 2 points traités tout de suite (17/09/2026)

Deux des points remontés pendant la session ci-dessus, traités dans la foulée plutôt que laissés en
Backlog :

**(1) Congés exceptionnels (CE/RECUP/EVT_FAM/CSS) intégrés au récap "Vérifier les fiches de
paie".** Ces types "sans solde" (pas de card CP/RTT/CPA dédiée, aucune notion de capital) étaient
déjà visibles sur "Quels congés transmettre" (bandeau sticky, pastilles `TypeBadge`, masquées quand
nulles — voir "couleurs des congés CP" du 15/09/2026) mais totalement absents de "Vérifier les
fiches de paie 2" : les lignes existaient bien dans `collaborateurs[i].lignes`
(`fetchCheckFichesPaie`), simplement jamais itérées hors des 3 types de `TYPES_SOLDE`. Premier essai
en pastilles `TypeBadge` sous la card, écarté dans la foulée par Vincent — "on va les traiter comme
des lignes de tableau identique à CP/RTT/CPA". Version retenue : `lignesTableau` dans
`CardSoldeCollaborateur` fusionne `TYPES_SOLDE` et les types "autres" présents (`autresParUtilisateur`,
calculé une fois pour toute la page) dans une seule liste rendue par le même gabarit de ligne —
`moisPrecedent` toujours à 0 pour un type "autre" (pas de capital reporté d'un mois sur l'autre),
`moisEnCours` = jours transmis, cliquable comme les autres pour ouvrir `PanelJoursMouvement`.
Masquées quand absentes (pas de ligne "0j" permanente, contrairement à CP/RTT/CPA). Deux garde-fous
ajoutés dans `PanelJoursMouvement` pour ces types (`estTypeSolde`) : pas de ligne "Acquisition"
résiduelle (le calcul par résidu suppose un accrual qui n'existe pas pour ces types — l'appliquer
tel quel aurait affiché une acquisition fantôme du double de la valeur réelle) et pas de bouton
"Ajuster le solde" (aucune notion de capital à ajuster). `categorieSelection`/`comparaisonSelection`
du composant parent étendus en conséquence (un code hors `TYPES_SOLDE` n'a pas d'entrée dans
`comparaisons`, reconstruit depuis `autresParUtilisateur`).

**(2) Suppression de "Vérifier les fiches de paie 3"** (`VerifierFichesPaiePage3.tsx`) — le proto
d'itération du 11/09/2026 (voir Backlog "Validation des fiches de paie — chantier consolidé"),
jamais finalisé, redondant avec la 2 une fois celle-ci complétée du point (1) ci-dessus. Onglet et
import retirés de `TransmissionsPaiePage.tsx` (`Onglet` n'a plus que `"transmettre"`/`"verifier2"`),
libellé de l'onglet restant simplifié en "Vérifier les fiches de paie" (le "2" n'avait plus lieu
d'être une fois seul survivant) — `id` interne `"verifier2"` laissé tel quel pour limiter le diff.
Fichier supprimé.

**Investigation en passant — DJI + RECUP le 17/09 comptée en jour entier chez "lambda Collaborateur"
(pas un bug).** Vincent a remarqué une RECUP du 17/09 (`nb_demi_journees: 2`, jour entier) alors
qu'une DJI matin existe ce jour-là sur acme — elle aurait dû ne compter que 0,5j (après-midi).
Vérifié : `calculerNbDemiJournees` (serveur, `demandes.repository.ts:163`) exclut bien
correctement une demi-journée DJI du décompte pour toute NOUVELLE demande — mais ce calcul n'est
fait qu'à la création, jamais recalculé après coup si la config calendrier change ensuite (la RECUP
a été créée le 15/09, la DJI probablement configurée/reconfigurée après, pendant les tests). Le
mécanisme "Conflit d'agenda" (`CalendrierPage.tsx:389`, croise chaque CPI/DJI paramétré avec les
demandes personnelles actives qui chevauchent la même demi-journée) aurait dû faire remonter ce
chevauchement précis pour arbitrage — volontairement **transparence, pas blocage** ("Delphine
arbitre manuellement", décision du 22/08/2026) : rien n'ajuste automatiquement le `nb_demi_journees`
d'une demande déjà existante. Conclusion : cas de test resté sans arbitrage manuel, pas un bug de
calcul ni un trou de validation à corriger.

### Fichiers modifiés

`components/suivre/VerifierFichesPaiePage2.tsx` (pastilles congés exceptionnels),
`components/suivre/TransmissionsPaiePage.tsx` (retrait de l'onglet "verifier3"),
`components/suivre/VerifierFichesPaiePage3.tsx` (supprimé). `Backlog.md` mis à jour (point (1) de
"Parcours transmission paie" passé en résolu, référence à `VerifierFichesPaiePage3.tsx` dans
l'item "Validation des fiches de paie" corrigée).

### (2) Espace entre les collaborateurs sur "Quels congés transmettre"

`HistoriqueTable.tsx` (partagé par "Quels congés transmettre", "Suivre les demandes", "Historique"
et la liste Utilisateurs, mode `avecCollaborateur`) n'avait AUCUNE bordure entre ses lignes — les
groupes par collaborateur (fusionnés via `rowSpan` quand triés par "collaborateur") n'étaient donc
distinguables qu'au survol, difficile à lire une fois plusieurs collaborateurs enchaînés. Ajouté :
bordure haute sur la première ligne de chaque groupe (`rowSpan > 0`), sauf le tout premier groupe
(pas de bordure orpheline juste sous l'en-tête) — **affinée dans la foulée sur demande de Vincent**
("plus visible : vert épaisseur 2" puis `border-mint-tint`) : `border-mint-tint border-t-2`
(`--color-mint-tint`, la teinte pâle plutôt que `--color-mint` plein).

### (4) Solde du mois FDP en bas de la popin-récap ("Vérifier les fiches de paie")

`PanelJoursMouvement` (popin ouverte au clic sur une ligne CP/RTT/CPA/CE/RECUP/EVT_FAM/CSS)
s'arrêtait sur la dernière ligne de mouvement (acquisition ou régul), sans jamais afficher le
résultat final. Ajouté en pied de tableau (`<tfoot>`) : une ligne "Solde {mois en cours}", même
gabarit que la ligne "Solde {mois précédent}" en tête — valeur = `soldeDepart + mouvementTotal`,
qui EST par construction `categorieSelection.moisEnCours` (même pill que celle affichée sur la card
collaborateur), peu importe ce qui compose le mouvement entre les deux (lignes de transmission,
acquisition résiduelle, ajustements manuels) — pas de recalcul séparé à maintenir.

### (5) "Du"/"Au" scindés sur 2 lignes + repositionnement d'"Exporter" — "Suivre les demandes"

Sur le sélecteur de période "Sélectionner une période" (`SuivreDemandesPage.tsx`), les deux champs
date "Du"/"Au" (seulement un `aria-label`, jamais de libellé visible) pouvaient se retrouver chacun
sur sa propre ligne dans le `flex flex-wrap` de la barre de filtres — l'un restant sur la ligne du
sélecteur, l'autre isolé sur la ligne suivante, tous deux affichés en simple `jj/mm/aaaa` sans
libellé pour les distinguer.

**Itéré en plusieurs passes avec Vincent** :
1. "Du"/"Au" regroupés dans leur propre colonne (`flex flex-col`) sous "Sélectionner une période"
   (jamais scindés par un retour à la ligne intempestif), avec un libellé "Du"/"Au" visible devant
   chacun — barre de filtres passée en `items-start` (au lieu de `items-end`) pour que la hauteur
   variable de cette colonne n'affecte plus l'alignement du reste.
2. "Le bouton Exporter doit rester à sa place initiale" : sorti de la barre de filtres et placé sur
   sa propre ligne — d'abord au-dessus du tableau (entre filtres et tableau), puis **au-dessus de la
   barre de filtres elle-même** (position finale demandée).
3. "Sur un fond transparent" : sorti du conteneur `bg-surface-card` (la carte blanche) — la ligne du
   bouton n'a plus de fond propre, elle est désormais un sibling de la carte plutôt qu'un enfant.

**Même principe appliqué à "Historique" collaborateur** (`HistoriquePage.tsx`, même code dupliqué,
même sélecteur de période) — demande explicite de Vincent ("tu appliques ce principe à l'historique
collaborateur").

### (6) Navigation du "Calendrier consolidé" alignée sur les calendriers collaborateurs

Demande de Vincent, en passant : "il faudrait y appliquer le même système d'affichage que les
calendriers collaborateurs plutôt que les anciens filtres". `CalendrierGlobal.tsx` (heatmap "Vue
consolidée", `/suivre/calendrier`) utilisait encore les **3 onglets** "En cours/Période de
référence CP/Année suivante" (+ leurs bascules "Débute : Aujourd'hui/complet") — exactement le
système que Vincent avait déjà abandonné sur `DashboardPage.tsx` le 14/09/2026 ("le sélecteur de
calendrier est aussi compliqué en définitive"), remplacé là-bas par une **fenêtre glissante de 9
mois** + sélecteur "Commence : Aujourd'hui / Il y a 3 mois" (`SelectCommence`).

Remplacé à l'identique dans `CalendrierGlobal.tsx` : même formule de fenêtre glissante (portée
telle quelle depuis `DashboardPage.tsx`, `commenceIlYA3Mois`/`moisIndexDebutBrut`/modulo reconstruit
à la main pour un décalage négatif), même composant `SelectCommence` (dupliqué une 3ᵉ fois, même
convention assumée que pour `CalendrierCollaborateur.tsx`). Seule la NAVIGATION change — le rendu
en grille de mini-calendriers (heatmap, `MiniCalendrier`/`tipoDuJour`/dégradé OrRd) reste identique,
aucune de ces fonctions n'a été touchée. Code mort retiré avec les 3 onglets : `Onglet`,
`vueCompleteEnCours`/`vueCompletePeriodeCp`, `regleCp`/`debutPeriodeCp`/`finPeriodeCp`/
`etatAvantBascule`/`rangeTroisiemeOnglet`, `formatMoisAnneeCourt`, et `useReglesConges` (plus utilisé
du tout dans ce fichier). Vérifié en live (acme, connecté par Vincent) : fenêtre septembre→mai par
défaut, bascule "Il y a 3 mois" décale bien vers juin→février sans erreur console.

## Parcours transmission paie — points (7) et (8) traités (18/09/2026)

Suite du chantier "Parcours transmission paie" (17/09/2026 ci-dessus) : deux points du Backlog
traités dans cette session.

**(8) Badge "Régul transmise"/"Régul prise en compte"** (`BadgeTransmission`,
`components/historique/HistoriqueTable.tsx`, partagé par "Suivre les demandes"/"Historique"/"Quels
congés transmettre") — cas signalé par Vincent : un CP déjà "pris en compte en paie" peut être
annulé après coup (ex. Vincent Mayol, CP 01/01/27→04/01/27, annulé le 17/09/26 par Olivier). Le badge
passait alors par "À régulariser" (`statut === "annulé" && soldeNet > 0`) puis, une fois la ligne de
correction "(retro)" effectivement transmise (`soldeNet` revenu à 0), retombait silencieusement sur
le badge générique "Transmis"/"Pris en compte" — trompeur pour une demande dont le statut reste
"Annulé". Ajout d'un état dédié pour ce cas : la ligne de correction (`joursInclus < 0`) détermine
si elle est déjà "prise en compte" (`prisEnCompteLe`) → badge **"Régul transmise"** (orange) ou
**"Régul prise en compte"** (vert), plutôt que de retomber sur le badge générique.

**(7) Aide contextuelle "CPN+1" — en deux temps.** Premier temps exploré (déplacer l'encart "Un
congé CP sur la période suivante — comptabilisé dans le solde CPA." du haut du feed CP vers un
bandeau sticky fluo au-dessus de "Solde actuel") **annulé par Vincent en cours de session** — au
final l'encart est purement et simplement retiré de `SoldeDetailPanel.tsx`. Deuxième temps, retenu :
la pill "CPN+1" du feed CPA (`SoldeDetailPanel.tsx`, lignes validées ET en attente) gagne une icône
`CircleHelp` cliquable à côté d'elle (remplace l'ancien `title` au survol — pas d'équivalent tactile,
et Vincent voulait un clic plutôt qu'un survol) : un clic ouvre un encart contextuel sous l'icône
avec le texte **"CP période N+1 : sera pris en compte dans votre solde CP à partir du JJ/MM/AAAA"**
— la date est calculée dynamiquement (`periodeReferenceCp(regleCp, new Date(m.date))`, `regleCp` via
`useReglesConges`, nouveau dans ce fichier) comme le début de la période de référence CIBLE contenant
la date du congé, pas la période en cours. Un seul id ouvert à la fois (`aideCpDirectId`), même
composant réutilisé pour les deux listes.

**Bug corrigé en passant, découvert en testant (7) avec le simulateur de date** : `finPeriodeCp`
dans `PoserDemandeModal.tsx` (label "CP en période de référence +1") appelait `periodeReferenceCp(regleCp)`
sans référence — retombant sur `new Date()` (la vraie horloge serveur) au lieu de `todayISO()` (qui
respecte la date simulée). Résultat : sous simulation, le label "+1" pouvait apparaître à tort,
comparé à la période RÉELLE plutôt qu'à la période simulée — aucun impact en prod, où `todayISO()`
retombe de toute façon sur `new Date()` en l'absence de date simulée (mécanisme "local uniquement").
Corrigé en passant explicitement `new Date(\`${todayISO()}T00:00:00Z\`)` en référence.
`PoserCongePourCollaborateurModal.tsx` (même parcours, vue manager) n'a pas cette variable par
défaut, pas concerné.

### Fichiers modifiés

`components/historique/HistoriqueTable.tsx` (badge Régul), `components/suivre/SoldeDetailPanel.tsx`
(retrait de l'encart, icône + popover CPN+1, imports `useReglesConges`/`periodeReferenceCp`/
`formatDateAction`/`CircleHelp`), `components/nouvelle-demande/PoserDemandeModal.tsx` (fix
`finPeriodeCp` sur la date simulée). `Backlog.md` mis à jour (points (7) et (8) passés en résolus).

## Parcours transmission paie — points (9) et (10) traités (18/09/2026)

Suite directe de la session ci-dessus.

**(9) Statut "Régularisé" (vert)** — jusqu'ici, un congé annulé après avoir été pris en compte en
paie restait affiché "Annulé" (rouge, `StatusBadge`) indéfiniment, même une fois sa régularisation
(ligne de correction "retro") effectivement prise en compte à son tour — trompeur, à distinguer du
badge "Paie"/`BadgeTransmission` (colonne différente, déjà traité au point (8)). `StatusBadge`
(`components/ui/StatusBadge.tsx`) accepte désormais un prop optionnel `lignes` : quand
`statut === "annulé"` et que la ligne de correction (`joursInclus < 0`) est `prisEnCompteLe`, le
badge passe en **"Régularisé"** (vert, `CheckCircle2`) au lieu de "Annulé". Câblé dans
`HistoriqueTable.tsx` (même lignes que celles déjà passées à `BadgeTransmission`) — absent partout
ailleurs (`RequestRow`, `SnippetJourCalendrier`...), comportement inchangé.

**(10) Badge "Paie" avec fraction sur transmission partielle.** Cas signalé par Vincent : un congé à
cheval sur deux mois, transmis pour la 1ʳᵉ période mais pas encore pour la 2ᵉ (export du mois suivant
jamais généré, la ligne `export_paie_lignes` correspondante n'existe pas encore), s'affichait à tort
"Pris en compte" en totalité sur "Quels congés transmettre" — `BadgeTransmission` testait seulement
`lignes.every(l => l.prisEnCompteLe)`, vacuously vrai sur la seule ligne existante. Corrigé en deux
temps : d'abord bloqué sur "Transmis" tant que le total transmis n'atteint pas le total de la
demande (`totalJours`) ; **affiné ensuite sur demande de Vincent** ("il faut Transmis/Pris en compte
1/2 en transmission partielle") — le libellé porte désormais la fraction `N/M` (nombre de lignes déjà
générées / nombre de mois calendaires couverts par la demande, `nbMoisCalendaires`, nouvel utilitaire
local) plutôt que de masquer que la partie déjà transmise est, elle, bien confirmée : **"Pris en
compte 1/2"** (vert) si la ligne existante est confirmée, **"Transmis 1/2"** (orange) sinon. Une fois
toutes les périodes couvertes, le badge redevient le libellé simple sans fraction.

### Fichiers modifiés

`components/ui/StatusBadge.tsx` (prop `lignes`, badge "Régularisé"),
`components/historique/HistoriqueTable.tsx` (`BadgeTransmission` avec fraction, `nbMoisCalendaires`,
câblage du prop `lignes` sur `StatusBadge`). `Backlog.md` mis à jour (points (9) et (10) passés en
résolus).

## Bonus d'ancienneté : mode d'attribution paramétrable (18/09/2026)

Réponse au point Backlog "Bonus d'ancienneté : rendre le mode de calcul paramétrable" — nouveau
réglage sur Paramétrer > Congés & RTT (CP uniquement, sans effet sur RTT) : **"Jour(s) d'ancienneté
attribués"**, 3 options.

**(1) "à la période de référence suivante"** (défaut, comportement historique inchangé) : le bonus
est injecté dans le capital d'ouverture dès la bascule de période, évalué sur l'ancienneté au 1er
jour de la période (`resolverCapitalOuvertureCp`).

**(2) "le mois suivant la date d'anniversaire"** et **(3) "au début du mois de la date
d'anniversaire"** (nouveaux) : le bonus devient un événement à part — pill **"Jour supp.
anniversaire {mois}"** dans le feed CP (`fetchHistoriqueCp`, même gabarit que "+ Acquisition {mois}"
RTT/CPA), daté au 1er jour du mois suivant (2) ou du même mois (3) que l'anniversaire du
collaborateur — compté dans le capital seulement une fois cette date atteinte. Si l'anniversaire
tombe dans le dernier mois de la période, la date d'effet (mode 2) bascule naturellement sur la
période suivante — décision explicite de Vincent : "le collaborateur débute le mois suivant avec un
jour de plus", pas de traitement spécial. Un seul mécanisme partagé (`dateEffetBonusAncienneteDans
Periode`, `decalageMoisAttribution` : 0 ou 1 mois) pour les modes (2) et (3).

**Bugs trouvés et corrigés en auditant AVANT de tester en navigateur** (demande explicite de
Vincent : "vérifier qu'il n'existe pas de cas à la marge") :
- **Événement fantôme "+0j"** — un collaborateur n'ayant atteint aucun seuil d'ancienneté aurait vu
  la pill "Jour supp. anniversaire" apparaître quand même chaque année avec un montant nul.
  `bonusDateEffet` n'est désormais fixé que si le montant réel est `> 0`.
- **Incohérence avec le Parcours B** (`fetchCapitalPeriodeFuture`, projection de solvabilité pour un
  CP posé sur la période suivante) : évaluait toujours le bonus à la date de début de la période
  cible, jamais selon le nouveau mode. Corrigé pour utiliser la date DE LA DEMANDE (pas "aujourd'hui")
  comme pivot — cohérent avec la question posée ("quels jours seront disponibles à cette date").
- **Double comptage** : le capital d'ouverture (`capitalOuverture.total`) inclut déjà le bonus une
  fois sa date d'effet passée — il fallait donc l'exclure de "Solde N-1" (`soldeDepart`) et le
  réintégrer via l'événement, sinon compté deux fois. Variable partagée `bonusExclu`, appliquée à la
  fois au réel (`mouvementsBruts`) et au théorique (`mouvementsBrutsTheorique`/`cumulTheorique`).

**Tests numériques** (script isolé, 20 cas — voir méthode dans le scratchpad de session, non
conservé) : chevauchement d'années civiles, anniversaire en décembre/janvier, anniversaire pile au
premier/dernier jour de période, année bissextile (29 février dans une année non bissextile — bascule
proprement au 1er mars via le comportement natif de `Date.UTC`), pas de double-comptage entre deux
périodes consécutives, seuils multiples non cumulables — tous ✅, pour le mode (2).

**Test en conditions réelles (acme, navigateur, date simulée)** pour le mode (2) : migration SQL
appliquée par Vincent (nouvelle colonne `bonus_anciennete_attribution` sur `regles_acquisition`,
défaut `'periode_suivante'`, donc aucun impact sur les tenants existants tant que le réglage n'est
pas changé). Bascule du mode confirmée persistante après rechargement. Vincent Mayol (5 ans+
d'ancienneté) : pill "Jour supp. anniversaire mai 27 : +1 j" affichée correctement en Réel ET
Théorique, arithmétique cohérente (pas de double comptage). Vincent DUPONT (aucune ancienneté) :
aucun événement fantôme, confirme le correctif. Réglage acme remis à "periode_suivante" (défaut)
après test, pour ne rien laisser d'altéré sur le tenant réel.

**Bug préexistant relevé en passant, sans lien avec ce chantier, pas corrigé** : erreur d'hydratation
React sur le bouton "Appliquer" du bandeau de date simulée (mismatch `disabled` serveur/client).

**Risque identifié à la question de Vincent ("que se passe-t-il si on change ce paramètre alors qu'il
y a déjà des données ?")** : les lignes de transmission déjà envoyées (`export_paie_lignes`) sont
toujours figées, MAIS le capital d'ouverture de la période de référence EN COURS ne l'est jamais tant
que cette période n'est pas terminée (`soldes_periode` ne gèle qu'à la clôture de la période entière,
pas à chaque export mensuel validé) — changer ce réglage en cours d'année peut donc faire
sauter/baisser le solde CP affiché pour la période en cours, sans transmission ni action du
collaborateur, même si plusieurs mois de cette période sont déjà "passés en paie". Pas de correctif
demandé pour l'instant (juste un avertissement UI éventuellement à ajouter plus tard, pas tranché).

**3ᵉ puis 4ᵉ mode ajoutés dans la foulée** : "au début du mois de la date d'anniversaire" (1er jour du
même mois que l'anniversaire), puis "le jour de la date d'anniversaire" (attribution exacte, ni
décalée au 1er du mois ni au mois suivant — repéré par Vincent après coup : "j'ai zappé que le jour
pouvait aussi être attribué le jour de la date d'anniversaire"). `dateEffetBonusAncienneteDansPeriode`
généralisé pour prendre le mode directement (plus de paramètre `decalageMois` intermédiaire) — un seul
mécanisme partagé pour les 3 modes "événement à part". 2 migrations de la contrainte `check`
appliquées par Vincent au fil de l'eau (une par mode ajouté).

**Les 2 modes restants testés le même jour** : 21 cas limites en isolation (chevauchement d'années,
bornes de période, 29 février non bissextile, pas de double-comptage, cohérence croisée entre les 4
modes sur un même cas — `debut_mois ≤ jour_anniversaire ≤ mois_suivant`) — tous ✅. Test navigateur
réel sur acme : Delphine Dubosclard écartée (période 2026 gouvernée par un solde initial de test, pas
de calcul possible) ; Vincent Mayol (anniversaire 01/04, jour=1) confirme les deux modes — pill "Jour
supp. anniversaire avril 27 : +1 j" correcte, arithmétique cohérente (résultat identique entre les
deux modes pour lui, attendu puisque son anniversaire tombe déjà le 1er du mois). Garde-fou anti-
événement fantôme reconfirmé sur Vincent DUPONT (aucune ancienneté) pour les deux modes. Réglage acme
remis à "periode_suivante" après coup. **Les 4 modes sont désormais testés et validés.**

### Reste à faire

Risque non traité, mentionné plus haut : faut-il un avertissement/confirmation explicite au
changement de ce réglage, pour prévenir le saut de solde en cours de période ? Pas tranché.

### Fichiers modifiés

`lib/types.ts` (`AttributionBonusAnciennete`, 4 valeurs), `lib/data/reglesConges.repository.ts`
(select/map/upsert), `lib/data/soldes.repository.ts` (`dateEffetBonusAncienneteDansPeriode`,
`resolverCapitalOuvertureCp`, `fetchCapitalPeriodeFuture`, `fetchHistoriqueCp`),
`components/parametrer/CongesRttPage.tsx` (select "Jour(s) d'ancienneté attribués"),
`supabase/schema.sql` (colonne `bonus_anciennete_attribution` sur `regles_acquisition`, 3 migrations
SQL appliquées manuellement par Vincent — une par mode ajouté).

## Paramétrer > Congés & RTT — restructuration en cards (18/09/2026)

Demande explicite de Vincent, cosmétique : la card "Congés Payés" (titre + tous les champs dans un
seul bloc) scindée en 3 cards distinctes, titre sorti au-dessus plutôt que dans la première card —
**(1)** Période de référence + Acquisition, **(2)** Congés reportés + Congés anticipés, **(3)**
"Bonus ancienneté" (nouveau titre de card), avec 2 sous-sections : **Règles** (la liste des seuils,
ex-titre "Ancienneté" de `BlocAnciennete` renommé pour ne pas faire doublon avec le titre de la card)
et **Jours attribués** (le select "à la période de référence suivante"/etc.). RTT inchangé (une seule
card, pas de bonus d'ancienneté). `BlocAcquisition` (`CongesRttPage.tsx`) branche désormais son rendu
sur `type === "CP"` — mêmes champs, mêmes state/logique de sauvegarde, JSX extrait en variables
réutilisées entre les deux gabarits plutôt que dupliqué. Vérification allégée (changement de mise en
page pur, pas de nouvelle donnée) : `tsc`/`eslint`/`prettier` clean, pas de vérification navigateur
cette fois (session déconnectée entre-temps, jugé non nécessaire pour un remaniement de layout aussi
direct).

## Bonus d'ancienneté — changement de réglage non rétroactif, historisé (18/09/2026)

Suite directe du chantier du même jour ci-dessus. Question de Vincent : "que se passe-t-il si on
change ce paramètre alors qu'il y a déjà des données ?" — a révélé que le réglage n'était protégé par
rien : le capital de la période EN COURS n'est jamais figé avant sa clôture (contrairement aux lignes
de transmission paie, elles bien figées), donc changer le mode en cours d'année pouvait faire
sauter/baisser le solde CP affiché sans transmission ni action du collaborateur.

**Design retenu, après plusieurs itérations avec Vincent** (une simple colonne "valeur courante" sur
`regles_acquisition` ne suffit pas — il faut un historique, pour la raison de pérennité déjà éprouvée
sur ce projet : deux sources de la même donnée finissent toujours par diverger) :

- Nouvelle table `historique_bonus_anciennete_attribution` (`entreprise_id`, `valeur`,
  `effective_depuis` date, unique par `(entreprise_id, effective_depuis)`) — remplace la colonne
  `bonus_anciennete_attribution` de `regles_acquisition`, supprimée. Une seule source de vérité : le
  select de l'UI se préremplit avec la ligne la plus récente, le moteur résout la valeur effective
  d'une date donnée en cherchant la ligne applicable — jamais deux endroits à synchroniser.
- **Date d'effet d'un changement, différente selon le mode** (dernière itération, "individuellement",
  proposition de Vincent) :
  - **"Période de référence suivante"** — pas d'événement précis (bonus injecté en continu dès le 1er
    jour de la période) → un changement vers/depuis ce mode ne peut s'appliquer qu'à la **prochaine
    bascule de période**.
  - **Les 3 modes "événement"** (début de mois / jour anniversaire / mois suivant) — "ce sont des
    régularisations sur le mois en vrai" — un changement s'applique au **1er jour du mois calendaire
    suivant**, jamais avant : le mois en cours, déjà transmis ou en passe de l'être, n'est jamais
    retouché. "Aucun risque de se tromper" (Vincent) — pas besoin de vérifier le statut réel de la
    transmission, le simple découpage mensuel suffit.
  - **Première configuration d'un tenant** (aucun historique) : s'applique immédiatement — rien à
    protéger, aucun calcul n'a jamais utilisé un autre mode avant elle.
- **Résolution individuelle par collaborateur** (`resoudreAttributionBonus`,
  `lib/data/soldes.repository.ts`) — ce qu'un collaborateur a déjà acquis sous un mode antérieur
  n'est jamais annulé par un changement de réglage ultérieur : on parcourt l'historique du plus
  récent au plus ancien, on retient le PREMIER mode dont la date d'effet théorique (calculée avec SA
  propre formule) tombe dans la fenêtre où IL était réellement actif (après son `effectiveDepuis`,
  avant que le mode suivant ne prenne le relais). "Période de référence suivante" est traité comme un
  pseudo-événement daté du 1er jour de la période elle-même dans ce mécanisme, pour la même raison.
- **UI** (`BlocAttributionBonus`, nouveau composant, sous-section "Jours attribués") : sauvegarde
  immédiate au changement (comme `BlocAnciennete`), pas via le bandeau "Enregistrer" global — cette
  table a sa propre sémantique de mise en attente, sans rapport avec le flux "modifier plusieurs
  champs puis valider en bloc" du reste de la page. Message affiché quand un changement est en
  attente : "Actuellement : {mode en vigueur}. Ce changement s'appliquera à partir du {date}."

**Pas encore testé** (session arrêtée avant, budget de tokens — voir Backlog) : ni cas limites en
isolation, ni vérification en conditions réelles sur acme pour ce nouveau mécanisme de non-
rétroactivité/résolution individuelle. Seule la migration a été appliquée et l'erreur de chargement
associée vérifiée résolue.

### Fichiers modifiés

`supabase/schema.sql` (table `historique_bonus_anciennete_attribution`, RLS, suppression de la
colonne sur `regles_acquisition` — 3 migrations SQL appliquées manuellement par Vincent au fil de
cette session), `lib/types.ts` (`HistoriqueAttributionBonus`), `lib/data/reglesConges.repository.ts`
(`fetchHistoriqueAttributionBonus`/`enregistrerAttributionBonus`, CRUD pur),
`lib/data/soldes.repository.ts` (`resoudreAttributionBonus` remplace `modeEffectifPourPeriode`,
`enregistrerAttributionBonusAnciennete` orchestre le calcul d'`effectiveDepuis`),
`hooks/useReglesConges.ts` (expose `historiqueAttributionBonus`/`enregistrerAttributionBonus`),
`components/parametrer/CongesRttPage.tsx` (`BlocAttributionBonus`, nouveau composant à sauvegarde
immédiate).

## Incident prod — GRANT manquant sur la nouvelle table (18/09/2026)

Suite immédiate du chantier ci-dessus : une fois la migration (suppression de colonne + nouvelle
table) appliquée, Vincent a signalé une casse en prod ET en local — Accueil et "Vérifier les fiches
de paie" bloqués en chargement infini, "Suivre les soldes" n'affichait plus les soldes, "Paramétrer >
Congés & RTT" affichait "Impossible de charger les règles de congés/RTT.".

**Fausses pistes écartées rapidement** (vérifiées avant de conclure) : le déploiement Vercel
correspondait bien au dernier commit (créé 9 secondes après) ; un rechargement complet de la page
côté navigateur n'a rien changé — pas un souci de cache. Interrogée directement en base
(`service_role`, lecture seule) : la table `historique_bonus_anciennete_attribution` existait bien,
peuplée pour chaque tenant (dont Abeil), et `regles_acquisition` n'avait plus l'ancienne colonne — la
migration s'était bien déroulée.

**Cause réelle, trouvée en reproduisant en local** (connecté dans le navigateur, `read_console_messages`
→ 2 erreurs 403 ; requête reconstruite manuellement avec le token de session + la clé anon pour lire
le corps de la réponse) : `permission denied for table historique_bonus_anciennete_attribution`
(Postgres 42501). Les policies RLS existaient, mais le **GRANT de base Postgres** pour le rôle
`authenticated` n'avait jamais été posé sur cette nouvelle table — oubli lors de l'écriture de la
migration. Ce projet n'a pas de `alter default privileges ... to authenticated` (seulement pour
`service_role`, voir schema.sql) : chaque nouvelle table doit être ajoutée EXPLICITEMENT à la liste
fixe du bloc `grant select, insert, update, delete on (...) to authenticated;` — étape connue et déjà
documentée dans schema.sql, simplement oubliée pour cette table précise.

**Corrigé** : `grant select, insert, update, delete on public.historique_bonus_anciennete_attribution
to authenticated;` appliqué par Vincent, `historique_bonus_anciennete_attribution` ajoutée à la liste
dans `supabase/schema.sql`. Revérifié en local : "Paramétrer > Congés & RTT" charge normalement.

**Leçon retenue** : pour toute nouvelle table créée dans ce projet, ne pas oublier le GRANT explicite
en plus des policies RLS — les deux sont nécessaires, RLS seule ne suffit pas (le bloc GRANT de
schema.sql le documentait déjà, mais ça n'a pas empêché l'oubli sur le coup).

## "Validation des fiches de paie" — volet 3 clos sans nouveau correctif (18/09/2026)

Vincent considère traité le volet **(3) Impact des actions de validation sur les soldes** du chantier
consolidé "Validation des fiches de paie" (Backlog). Récapitulatif des points qui le composaient :

1. **Bug `sommeTransmis`/`genere_le`** (le solde réel se laissait contaminer par un export généré en
   avance sur des congés futurs) — déjà corrigé le 14/09/2026, commit "Vérifier les fiches de paie :
   corrige le solde réel post-export et son affichage" (ajout du filtre `exports_paie.periode_debut
   <= dateReference`, factorisé une seule fois pour les 4 écrans concernés).
2. **Rattrapage tardif hors période** (congé transmis en retard qui ne compte qu'à partir de sa date de
   transmission réelle, jamais réinjecté rétroactivement) — comportement confirmé comme voulu avec
   Vincent le 28/08/2026, pas un bug.
3. **RLS salarié sur `export_paie_lignes`/`exports_paie`** (un collaborateur ne voyait pas ses propres
   transmissions dans son solde réel) — policies SELECT ajoutées le 07/09/2026, considéré résolu.
4. **"Acquisition" fantôme sur CP** dans `VerifierFichesPaiePage2.tsx` (résidu de calcul qui invente une
   acquisition pour un type qui n'en a pas) — reste un cas identifié mais non corrigé dans le code ;
   Vincent ferme quand même ce volet sans y revenir pour l'instant.

Pas de changement de code associé à cette clôture — décision de Vincent, sans nouvelle vérification en
navigateur demandée.

## Accueil manager/admin — première card "what's up" (18/09/2026)

Première brique du Backlog "Section what's up pour le dashboard manager et administrateur" (item
(27), passé en priorité Haute le 15/09/2026) : demande explicite de Vincent — un encart similaire à
"Demandes à étudier" reprenant le code couleur du jour du heatmap de "Calendrier consolidé", affichant
le nombre de collaborateurs en congé aujourd'hui.

**Implémenté** : nouveau composant `CollaborateursEnCongeCard.tsx` (même gabarit que
`DemandesAEtudierCard.tsx` — chiffre + libellé + chevron, lien vers `/suivre/calendrier`), coloré via
`couleurHeatmap`, extraite de `CalendrierGlobal.tsx` vers `lib/heatmap.ts` (source unique du dégradé
5 paliers "OrRd", pour ne pas dupliquer l'échelle de couleurs entre les deux écrans). Ratio calculé en
version volontairement simplifiée pour une première itération : jours-personnes occupés aujourd'hui
(pondérés par demi-journée) / effectif actif, **sans** les fériés/CPI/DJI communs pris en compte par
le vrai heatmap (`CalendrierGlobal.tsx` — un jour férié afficherait donc "0 collaborateur" en blanc au
lieu de la couleur dédiée fériés). À affiner ensemble si besoin.

**Itérations de style faites en direct avec Vincent** : largeur max des 2 cards passée de 160px à
180px ; bug corrigé où le mot "Collaborateurs" (plus long que "Demande(s)") débordait de la card et
poussait le chevron hors du cadre arrondi (`min-w-0 break-words` ajouté sur le libellé, absent
jusqu'ici sur `DemandesAEtudierCard` où aucun mot n'était assez long pour révéler le bug) ; libellé
simplifié en "Employé(s) en congé(s)" (au lieu de "Collaborateur(s) en congé aujourd'hui") ; taille de
police des libellés des 2 cards passée de `text-xs` à `text-[11px]`, poids `font-bold` → `font-semibold` ;
coins carrés (`rounded-xl` → `rounded-none`) sur les 2 cards.

**"Demandes à étudier" ouverte à l'admin (18/09/2026)** : jusqu'ici visible manager uniquement
(rendu conditionnel dans `DashboardPage.tsx`), demande explicite de Vincent de la rendre aussi
disponible pour l'admin — condition simplifiée, les deux cards s'affichent désormais ensemble pour
`role === "manager" || role === "admin"`.

**Reste à faire pour ce chantier "what's up"** (voir Backlog) : les 3 autres volets identifiés le
15/09/2026 ("congés récemment validés (admin)", "qui est in/qui est out" — en partie couvert par
cette première card — et "tâches à venir pour Delphine") n'ont pas de fonction repository dédiée
aujourd'hui, à construire au fil des prochaines itérations.

**Deuxième passe de style, même session (18/09/2026)** : après le premier commit (`ce079fa`),
nouvelle série d'itérations sur les 2 cards, toujours en direct avec Vincent :
- Taille des libellés remontée à `text-[12px]` (le `text-[11px]` du 1er commit était finalement trop
  petit).
- Tentative "cadre de couleur autour du chiffre + fond de card blanc" (au lieu du fond plein coloré)
  — **essayée puis explicitement annulée** ("non on revient en arrière") : revenue au fond plein
  coloré d'origine. Pas de code cadre-couleur dans le repo, juste testée en local puis `git checkout
  --` pour revenir à l'état commité.
- Hauteur réduite d'environ 30% (`py-4` → `py-[5px]`).
- Ombres retirées (`shadow-sm`/`hover:shadow` supprimés).
- Largeur réduite de 15% (180px → 153px), puis élargie de 15% (153px → 176px) — largeur finale
  **176px**, légèrement inférieure au 180px du premier commit.
- Tentative d'élargir la zone de texte en réduisant le padding horizontal du container (`px-5` →
  `px-[5px]`) — **rejetée** ("seulement la partie texte, pas les chiffres") : revenue à `px-5`, essai
  d'une marge négative uniquement sur le span de texte (`-mx-[15px]`) — **rejetée aussi** ("non"),
  retirée. Solution finalement retenue : décaler seulement le chevron vers la droite (`-mr-2` sur
  `ChevronRight`), qui grappille un peu de place pour le texte sans toucher au chiffre.
- **Test de robustesse "3 chiffres"** : question de Vincent sur le rendu avec un nombre à 3 chiffres
  (ex. 100+ collaborateurs) — analysé (le span du chiffre n'a pas de `min-w-0`, donc ne rétrécit
  jamais sous sa largeur de contenu ; c'est le libellé, lui `min-w-0`/`break-words`, qui absorbe toute
  la perte de place en wrappant davantage) puis testé en direct en forçant temporairement l'affichage
  en `padStart(2, "0")` (ex. "01"), retiré avant ce commit — **pas de bug bloquant constaté, juste un
  risque de libellé sur beaucoup de lignes avec un effectif à 3 chiffres**, non traité pour l'instant.
- Les 2 cards remontées **au-dessus** du bloc "Depuis ma dernière visite" dans `DashboardPage.tsx`
  (ordre d'apparition inversé, délais d'animation `animate-stagger-in` échangés en conséquence).

## Bonus d'ancienneté non rétroactif — test en conditions réelles (21/09/2026)

Vérification demandée par Vincent du mécanisme non rétroactif livré le 18/09/2026 (historique
`historique_bonus_anciennete_attribution`, résolution par `resoudreAttributionBonus`) — resté non
testé faute de budget à l'époque. Testé sur **acme**, connecté en manager (Olivier), date réelle
(21/09/2026, pas de simulation) :

1. **Changement de réglage** (Paramétrer > Congés & RTT, `periode_suivante` → `jour_anniversaire`) :
   message affiché "Actuellement : à la période de référence suivante. Ce changement s'appliquera à
   partir du 01/10/2026." — correct, mode "événement" ⇒ effectif au 1er du mois calendaire suivant.
2. **Vérifié en base** (requête directe, `service_role`) : nouvelle ligne insérée avec
   `effective_depuis = 2026-10-01`, ligne d'origine (`periode_suivante` depuis 2020-01-01)
   inchangée — historisation additive, pas de remplacement destructif.
3. **Lecture** : le réglage "en vigueur" affiché reste l'ancien tant que la date d'effet n'est pas
   atteinte (pas de bascule anticipée côté UI).
4. **"Suivre les soldes"** : chargé sans erreur pour les 5 collaborateurs d'acme avec le changement
   en attente — pas de régression/crash.

**Non testé** (limite du jeu de données) : le cas central "un collaborateur a déjà reçu son bonus
sous l'ancien mode avant la bascule, le changement ne doit pas y toucher" — aucun collaborateur
d'acme n'a un anniversaire d'ancienneté tombant sur un multiple de 5 ans dans une fenêtre testable
sans avancer la date de plusieurs mois (lambda Collaborateur est à 14 ans d'ancienneté, pas un
multiple de 5 ; les autres ont déjà passé leur dernier palier il y a plusieurs mois/années). Ce
scénario reste couvert uniquement par les 41 tests unitaires en isolation du 18/09/2026, pas par un
test en conditions réelles.

Nettoyage effectué après le test : ligne de test supprimée en base (`DELETE` ciblé par id), acme
revenu à son état d'origine (une seule ligne `periode_suivante` depuis 2020-01-01).

## Pré-check avant onboarding du vrai tenant Abeil (21/09/2026)

Vincent devait paramétrer l'après-midi même le vrai tenant Abeil avec Delphine (le tenant existant
`Abeil (sandbox)`, `entreprise_id c52b18b8-...`, créé le 09/09/2026, ne contient que des comptes de
test — `test-playwright@abeil.local`, `test-salarie@abeil.local`, une "Delphine Admin-test" avec un
email factice — pas de donnée réelle, pas de doublon avec le nouveau tenant à créer).

**Conflit trouvé et corrigé avant l'onboarding** : Delphine a un compte admin de test sur **acme**
avec sa **vraie adresse** email (`delphine.dubosclard@abeil-bretagne.fr`, entreprise_id acme). Deux
contraintes du schéma en auraient fait un blocage pur et simple si Vincent avait invité Delphine avec
cette même adresse comme premier admin du vrai tenant Abeil :
- `utilisateurs.email` est **`unique` globalement** (pas scopé par `entreprise_id`,
  `supabase/schema.sql:98`) — une deuxième ligne avec le même email, même sur un autre tenant, est
  rejetée par Postgres.
- L'adresse existe déjà dans `auth.users` (un seul compte Auth par email sur tout le projet Supabase,
  pas par tenant) — confirmé par requête directe à l'admin API Auth. `utilisateurs.auth_id` est aussi
  `unique`, donc pas de risque de mélange silencieux entre tenants, juste un blocage net à la création.

**Corrigé** : email du compte de test de Delphine sur acme changé vers `vincentmayol+acme-admin@gmail.com`
(même convention que les autres comptes de test acme — `+acme-manager`, `+acme-collab`), synchronisé
sur les deux tables comme le fait `synchroniserEmailAuth` en production (`auth.users.email` via
l'admin API + `utilisateurs.email`). Vérifié après coup : `delphine.dubosclard@abeil-bretagne.fr` ne
matche plus aucune ligne dans `auth.users` ni `utilisateurs` — libre pour le vrai onboarding.

## Bug trouvé en testant la case "Envoyer l'invitation par email" (21/09/2026)

Vincent a demandé de vérifier que la case à cocher "Envoyer l'invitation par email" (Créer un profil,
livrée le 14/09/2026) fonctionne bien dans les deux sens, avant de créer les vrais profils Abeil
l'après-midi même.

**Checkbox elle-même : fonctionne parfaitement**, testée en conditions réelles sur acme avec un compte
admin (Vincent) : décochée → `utilisateurs` créé, `auth_id` reste `null`, aucun compte Auth, aucun
email possible ; cochée → `utilisateurs` créé, compte Auth créé, `auth_id` lié, lien d'invitation
généré (seul l'envoi Resend échoue en local, `RESEND_API_KEY`/`RESEND_API_KEY_INVITATIONS` absentes de
`.env.local` — normal en dev, ces clés sont configurées côté Vercel en prod).

**Bug trouvé en marge, sans rapport avec la checkbox** : testé une première fois connecté en
**manager** (Olivier) — "Impossible de créer ce profil.", peu importe l'état de la case. Diagnostiqué
en reconstruisant l'appel `insert` directement (fetch authentifié depuis la page, même méthode que
l'incident prod du 18/09/2026) : `403, code 42501, "new row violates row-level security policy for
table utilisateurs"`. Cause : `utilisateurs: admin crée les profils`/`admin modifie les profils`
(`supabase/schema.sql`) sont restées strictement admin-only, alors que le bouton "+ Créer un profil"
et le formulaire s'affichent normalement à un manager (aucun gate par rôle dans
`UtilisateursListPage.tsx`/`UtilisateurFichePage.tsx`) — échec silencieux en base, jamais en façade.

**Audit d'impact demandé par Vincent avant d'appliquer un correctif** : comparaison avec le reste du
schéma — **toutes** les autres tables de config (`regles_acquisition`, `regles_anciennete`,
`parametrage_periode`, `jours_feries`, `conges_imposes`, `objectifs_calendrier`,
`parametrage_notifications`, `faqs`, `exports_paie`, `export_paie_lignes`...) ont déjà une policy
`"X: manager et admin modifient"` en plus d'un `"admin gère tout"` — `utilisateurs` est la seule
exception pour INSERT/UPDATE (seule la lecture a sa variante manager). Anomalie probable, pas une
exclusion volontaire documentée.

**Risque identifié avant de corriger** : le garde-fou "toujours un admin actif" (`dernierAdmin`,
`UtilisateurFichePage.tsx:1117`) n'existe **qu'en React** (désactive des options dans l'UI) — aucune
contrainte/trigger en base. Copier tel quel le pattern standard "manager et admin modifient" aurait
donné à un manager, via un appel API direct contournant l'UI, la possibilité de se promouvoir admin ou
de démettre/archiver le dernier admin, sans aucun frein côté base.

**Corrigé (schema.sql, migration à appliquer par Vincent en Supabase)** : les 2 policies réécrites avec
un `role <> 'admin'` des deux côtés (`using`/`with check`) pour la branche manager — un manager peut
créer/modifier un profil collaborateur ou manager, mais jamais un profil admin (ni en créer un, ni
toucher un profil déjà admin, ni s'auto-promouvoir). L'admin garde un accès total sans restriction.
Items Backlog ouverts pour la suite : cadrage plus large des droits manager sur les profils admin
(suppression, délégation...), et un nouveau type de profil "Admin visiteur" sans solde de congés,
demandé par Vincent dans la foulée.

## "Suivre les demandes" : test d'affichage Kanban, scope réduit après réflexion (21/09/2026)

Vincent avait un point avec Delphine décalé côté onboarding réel d'Abeil — session basculée sur le
cadrage/test de la vue Kanban discutée le matin même (voir plus haut, item Backlog "Section what's up").

**Test d'affichage construit et vérifié en direct** : nouveau composant `KanbanDemandes.tsx`, toggle
Liste/Kanban sur `SuivreDemandesPage.tsx` (`vueKanban`, défaut Kanban pour la vérif). Réutilise le
style existant (pill dates `formatPeriodePillNumerique`, dot+libellé `TypeBadge`, durée en vert —
mêmes classes que `HistoriqueTable.tsx`) et `DetailCongePanel` tel quel au clic sur une card (pas
encore l'interaction "le panneau pousse les colonnes" des mockups Vincent, hors scope de ce test).

**Itération 1 — 5 colonnes** : En attente / Validées / **Transmise** (nouvelle, pas dans le cadrage du
matin) / En paie / Refusée. "Transmise" vs "En paie" reprend la distinction déjà faite par
`BadgeTransmission` (`lignes.every(l => l.prisEnCompteLe)`). Bug corrigé en testant :
`formatDateActionCourte` plantait sur `genereLe`/`prisEnCompteLe` (`timestamptz`, avec l'heure) —
`.slice(0, 10)` avant formatage, contrairement à `datePose`/`dateDecision` qui sont déjà des dates
pures.

**Discussion sur le filtrage** : le filtre période de la page (défaut "Année en cours") videait la
colonne "Validées" et perdait tout son sens pour un Kanban — **décision de Vincent** : les colonnes
actionnables (En attente/Validées/Transmise) ne doivent **jamais** être bornées par une date (une
demande non transmise depuis 3 mois est justement ce que le Kanban doit faire remonter), seules les
colonnes terminales (En paie/Refusée) le sont, sur le **mois en cours**. Implémenté (`filteredSansPeriode`
dans `SuivreDemandesPage.tsx`, sans le filtre `debut`/`fin` ; bornage mois-en-cours dans
`KanbanDemandes.tsx` via `todayISO().slice(0,7)`) ; le sélecteur de période de la page masqué en vue
Kanban (n'aurait plus aucun effet, trompeur de le laisser affiché).

**Remise en question, en testant** : Vincent a remarqué que les cards "En paie" affichaient des congés
de décembre alors qu'on était censé être bornés au mois en cours — **pas un bug** (vérifié : toutes les
cards affichaient bien "Passé en paie le 17/09/26", le mois en cours ; la confusion venait de la pill
de dates du CONGÉ lui-même, restée visuellement dominante sur la card, alors qu'elle n'a plus de lien
avec le mois du filtre une fois qu'on borne sur la date de TRANSMISSION plutôt que sur la date du
congé). Ça a déclenché une réflexion plus large : "cet écran devient-il vraiment utile au-delà de la
visualisation ?" — constat que la colonne "En paie" est structurellement **fugace** : contrairement aux
autres colonnes alimentées en continu (une action individuelle à la fois), elle se remplit d'un coup
par l'action groupée "Générer l'export", une fois par mois — le reste du temps soit vide, soit figée
sur le mois précédent. Piste explorée (non retenue, voir plus bas) : transformer "Validées, dues ce
mois" en aperçu live de ce que "Générer l'export" produirait, avec le bouton d'action directement dans
le Kanban.

**Conclusion finale de Vincent, après réflexion** : le Kanban à 5 colonnes se mettait en fait à vouloir
remplacer "Quels congés transmettre"/"Vérifier les fiches de paie" — or ces deux écrans existants
remplissent déjà bien leur rôle (vue tableau globale des congés transmis, vérification des soldes vs
fiche de paie réelle) : "la vue tableau est plus simple en vrai pour voir de façon globale les congés
qui sont envoyés en paie" / "la vue Vérifier les fiches de paie permet de vérifier les soldes, je pense
que ça marche en l'état". **Scope du Kanban réduit à 3 colonnes**, qui ne font doublon avec rien
d'existant : **(1) En attente de validation** ; **(2) Validées — incluses dans le prochain export**
(dues maintenant) ; **(3) Validées — pas encore dues** (période future, exclues du prochain export par
le moteur, `demande.debut > periode.fin`). Transmise/En paie/Refusée abandonnées pour ce chantier.

**`KanbanDemandes.tsx` réécrit en 3 colonnes le même jour** (toujours en test, pas encore un chantier
"fini" — reste l'interaction "le panneau pousse les colonnes" à designer, et la question de
pagination au-delà de 15 cards) : bucketing sur `demande.debut` vs fin du mois en cours
(`finMoisEnCours()`, même cadence que `genererExportPaie`), aucune colonne bornée par une date. Vérifié
en navigateur sur acme : 1 en attente, 15 "prochain export" (toutes datées ≤ 30/09), 16 "pas encore
dues" (toutes ≥ octobre) — répartition cohérente.

**4ᵉ colonne "Régul — prochain export" ajoutée dans la foulée** (demande de Vincent — "les congés qui
ont été posés, passés en paie et annulés depuis") : `lignesTransmissionParDemande` rebranché (retiré
puis réintroduit). Une demande `statut === "annulé"` y apparaît si son solde déjà transmis
(`somme(jours_inclus)`) est encore positif — même calcul que `BadgeTransmission` (`À régulariser`),
disparaît une fois la ligne de correction négative envoyée. Vérifié directement en base sur acme (22
demandes annulées) : 2 avaient des lignes transmises, toutes les deux déjà soldées à 0 (+1/-1) — donc
"0" dans la colonne est le résultat correct, pas un trou dans la logique, juste aucun cas réel à
régulariser actuellement sur ce tenant.

**Cas "backlog" vérifié par le raisonnement, pas testé en direct** (pas de donnée disponible sur acme) :
une demande validée ce mois-ci mais dont la période de congé est antérieure (jamais transmise) tombe
déjà correctement dans "Validées — prochain export" — la règle `demande.debut > borneExport` n'exclut
que les dates futures, aucune borne basse, même principe que le "rattrapage du reliquat" déjà géré par
`genererExportPaie`. Rien à changer.

## Kanban — itération finale de la session (21/09/2026)

Après le constat que 5 colonnes séparées (Transmise/En paie/Refusée en plus) faisaient doublon avec
"Quels congés transmettre"/"Vérifier les fiches de paie", plusieurs allers-retours ont affiné la
structure jusqu'à un état stable. **4 zones dans `KanbanDemandes.tsx`** :

1. **"En attente de validation"** — inchangée.
2. **"Prochain export"** — une seule colonne avec **3 sous-groupes optionnels**, chacun avec son
   propre sous-titre qui ne s'affiche que s'il contient au moins une card :
   - **"Congés annulés"** — congé annulé après avoir déjà été transmis, correction (ligne négative)
     pas encore envoyée (`soldeNetTransmis(lignes) > 0`, même calcul que `BadgeTransmission`).
   - **"Périodes précédentes"** — backlog validé ce mois-ci mais dont la période de congé est
     antérieure au mois en cours, jamais transmis ("rattrapage").
   - **"Congés du mois"** — cas normal. Règle explicite de Vincent : **ce sous-titre ne s'affiche que
     si un des deux autres sous-groupes est aussi présent** — si la colonne est homogène (que des
     congés du mois), pas besoin de la nommer, les cards s'affichent nues.
3. **"Exports futurs"** — congés validés dont la date est postérieure au mois en cours
   (`demande.debut > borneExport`). Le titre de la colonne **est** le sélecteur — pas de select
   séparé en dessous : texte souligné + chevron (même convention que `SelectCommence`,
   `CalendrierGlobal.tsx`), qui déclenche directement le menu déroulant des mois disponibles
   (uniquement ceux réellement présents dans les données, ex. "octobre 2026"… "mai 2027"). Affiche
   "Exports futurs" par défaut, le nom du mois choisi une fois sélectionné.
4. **"Refusées et annulées"** — nouvelle colonne archive (congés `refusé`, et `annulé` déjà soldés à
   0 — auparavant simplement exclus du Kanban). **Repliée par défaut** : simple bande verticale de
   40px (texte en écriture verticale, compteur), cliquable pour se déplier en colonne pleine largeur
   avec les cards (libellé de date adapté : "Refusée le"/"Annulée le" selon le statut). Fond rouge
   (`bg-status-danger-bg`), cohérent avec le badge "Refusé" existant ailleurs.

**Couleurs finales** : En attente = orange (`status-warning`) ; Prochain export = vert plein
(`status-success`) ; Exports futurs = **vert plus pâle** (`bg-status-success-bg/50`, même famille mais
atténuée — pour rester visuellement distinct de "Prochain export" sans sortir de la palette
sémantique) ; Refusées et annulées = rouge (`status-danger`).

**Filtres de la page** : "Statut" et "Période" masqués en vue Kanban (`!vueKanban`) — le statut EST
déjà la classification en colonnes (les masquer viderait des colonnes entières, ex. "Congés annulés"
a besoin des demandes `annulé`), et aucune colonne n'est plus bornée par une date de la page. Seuls
Type et Collaborateur restent pertinents et actifs. `filteredSansPeriode` (nom conservé malgré
l'évolution) ignore désormais aussi le filtre statut, pas seulement période.

**Hauteur du panneau de détail alignée sur les colonnes** (demande de Vincent) : `DetailCongePanel`
utilise `pleineLargeur` (prop déjà existante, neutralise son `xl:sticky xl:w-64 xl:shrink-0` interne
— convention déjà utilisée par `SoldeDetailPanel`/`DetailSoldeDepartPanel`/`DetailAjustementPanel`)
en vue Kanban, ré-enveloppé dans un `div` avec `xl:w-64 xl:shrink-0 self-stretch` côté
`SuivreDemandesPage.tsx`, et la grille racine passe de `items-start` à `xl:items-stretch` en Kanban
uniquement (la vue Liste garde `items-start`, comportement sticky inchangé). Le panneau s'étire donc
sur la hauteur de la ligne kanban au lieu de rester collé en haut avec du vide en dessous.

**Toujours un test** (pas de pagination au-delà de 15 cards/sous-groupe, pas d'interaction "le panneau
pousse les colonnes" des mockups d'origine — le panneau s'ouvre simplement à droite, dans la 4ᵉ colonne
de la grille).

## Kanban — session du 22/09/2026 : bug critique, refonte des cards, bandeau export paie

Vincent a testé le Kanban en conditions réelles sur **Abeil (sandbox)** (pas acme cette fois) et a
tout de suite trouvé un vrai bug.

**Bug critique trouvé et corrigé** : "j'ai fait un export paie le 31/08, sur le Kanban je retrouve
(en septembre) des congés qui sont passés en paie fin août". Cause : `classer()` ne vérifiait la
colonne "Prochain export" que sur la DATE de la demande, jamais sur ce qui avait déjà été transmis —
un congé d'août entièrement payé restait affiché indéfiniment. **Corrigé** : calcul du reliquat
(`joursRestants = durée totale − solde déjà transmis`, même formule que `genererExportPaie`) ; une
demande dont le reliquat est ≤ 0 disparaît. Vérifié en base sur Abeil sandbox (8 demandes de l'export
du 31/08 recoupées avec `nb_demi_journees`/`jours_inclus`) : 4 entièrement soldées (disparaissent
correctement), 1 partiellement transmise (7j au total, 4j envoyés → reliquat 3j, reste affiché) — ce
cas a révélé un second bug annexe : la card affichait encore la durée totale (7j) au lieu du reliquat
(3j), corrigé en passant `joursRestants` jusqu'à la card, affiché en **fraction "3/7 j"** (pas "3 j
restant", changé sur demande de Vincent — cohérent avec le format `X/Y j` déjà utilisé ailleurs dans
l'app pour un congé à cheval).

**Highlight d'arrivée** ("il faudrait une transition qui montre le transfert" — la vraie translation
physique entre colonnes jugée trop complexe pour ce test, remplacée par un fondu, confirmé par
Vincent) : `positionPrecedente` (`useRef<Map>`) mémorise la position de chaque demande entre deux
rendus ; un changement de position déclenche `justArrivees`, qui colore brièvement la card
(`bg-status-success-bg`, `transition-colors duration-700`) avant de s'effacer après 1,2s. Testé en
validant réellement un congé d'Olivier Test dans le Kanban (déplacement confirmé vers "Congés du
mois"), **puis remis en attente après coup** (`remettreEnAttenteDemande` répliqué à la main en base
pour ne pas laisser de donnée de test — l'app n'a pas de bouton "annuler une validation" en dehors du
toast transitoire).

**"Prochain export" repensé en profondeur**, suite à une question de Vincent sur le comportement
attendu ("ça pose un problème logique") :
- Renommé en **"Export de {mois}"**, dynamique (`nomMoisAnnee(bornes.debut)`).
- **Un congé du mois en cours reste affiché tout le mois**, même une fois transmis/pris en compte
  (contrairement au comportement précédent qui l'excluait dès que `joursRestants ≤ 0`) — seul le
  sous-groupe "Périodes précédentes" (mois antérieurs) continue de disparaître une fois soldé, c'est
  précisément le bug du 31/08 ci-dessus. Nouvelle fonction `statutPill()` calcule un badge combinant
  la logique déjà établie de `StatusBadge`/`BadgeTransmission` (`HistoriqueTable.tsx`) — En attente /
  Validé / Transmis / Pris en compte / À régulariser / Régularisé / Refusé / Annulé — réutilise le
  composant `Badge` du design system tel quel (pas de nouvelle pastille réinventée).
- Colonne "Refusées et annulées" (archive) **bornée au mois en cours**, mais sur 2 dates différentes
  selon le cas : date de DÉCISION pour un refus (reste pertinent tant qu'il est récent), date du
  CONGÉ lui-même pour une annulation déjà soldée (pertinent tant que le congé concerné est dans le
  mois). Passé de 38 à 8 items sur Abeil sandbox après ce filtre, vérifié un par un.

**Card entièrement réorganisée**, 2 itérations sur mockups fournis par Vincent :
1. 1ère passe : pill statut + jours en haut, date seule, nom, puis dot+type+dates pill en bas.
2. **2ᵁᵉ passe (retenue)** : la date ("Validée le"/"Posé le"/"Annulée le") sort de la card, affichée
   au-dessus en petit gris directement sur le fond coloré de la colonne. Dans la card : ligne
   dot+type (gauche) / pill statut (droite) ; ligne nom (gauche) / jours en gros et gras (droite,
   `text-lg`) ; pill de dates seule en bas. `CardKanban` passe d'un seul `<button>` à un `<div>`
   englobant (date + `<button>` pour la card elle-même, seule la card reste cliquable).

**Nouveau : bandeau "rappel export paie"** (`BandeauExportPaie.tsx`, au-dessus du Kanban, visible
uniquement en vue Kanban) — 3 états, actif seulement à partir du **21 de chaque mois** (rien avant,
"on repart à zéro à partir du 01") :
1. Aucun export généré pour le mois en cours → "Tic Tac Tic Tac — il est temps de préparer les
   exports paie {mois}" + bouton "Let's go" → `/suivre/transmissions-paie/{mois}-01`.
2. Export généré mais pas `pris_en_compte` → "Export paie passé — vérifier les soldes fiche de paie
   {mois}" + même bouton.
3. Export généré ET pris en compte → "Fiches de paie {mois} vérifiées." (pas de bouton).
Couleurs ajustées en direct avec Vincent : essayé vert plein, puis **jaune stabilo** (`bg-yellow-200`,
même convention que le "stabilo" déjà utilisé ailleurs dans l'app) avec le **bouton "Let's go" resté
vert** (`bg-status-success-fg`). Testé en conditions réelles sur Abeil sandbox (22/09/2026, jour 22
≥ 21) : état 1 confirmé correct (aucun export de septembre encore généré), lien vérifié menant à
"Transmissions paie — Septembre 2026".

**Reste pour une prochaine session** ("on va gérer les statuts après", Vincent) : `statutPill()` a
été posée rapidement pour la refonte de la card, pas encore repassée en revue en détail — c'est le
prochain sujet à traiter.

## Statuts de congé — renommage, différenciation graphique, revue de code Kanban (22/09/2026)

Suite du chantier laissé en attente ci-dessus. Session en plusieurs étapes, toutes confirmées par
Vincent en direct.

**Renommage "Pris en compte" → "En paie"** (et "Régul prise en compte" → "Régul en paie") dans les 4
endroits qui l'affichaient littéralement : `StatusBadge` (avant sa refonte, voir plus bas),
`BadgeTransmission`/`HistoriqueTable.tsx`, `statutPill`/`KanbanDemandes.tsx`,
`VerifierFichesPaiePage2.tsx`, `DetailCongePanel.tsx` (reformulé "Pris en compte en paie le..." →
"En paie le..." pour éviter la redite). Uniquement le libellé affiché — `prisEnCompte`/
`prisEnCompteLe` (colonne DB `pris_en_compte`) inchangés.

**Bug "congé à cheval" dans `statutPill`** (Kanban) : même bug déjà corrigé le 18/09 dans
`BadgeTransmission` (`HistoriqueTable.tsx`, voir plus haut) mais jamais reporté sur le Kanban —
`lignes.every()` ne regarde que les lignes d'export DÉJÀ générées, donc un congé à cheval sur deux
mois avec une seule ligne (confirmée) affichait "En paie" tout court au lieu de "1/2". Corrigé en
reprenant `nbMoisCalendaires`/`totalPeriodes` de `HistoriqueTable.tsx` (réécrit localement, comme
partout ailleurs dans le projet) pour afficher la fraction.

**"Régularisé" vs "Régul en paie" — doublon identifié puis supprimé** : les deux pastilles disaient
la même chose (`statut === "annulé"` + correction confirmée en paie) avec un texte différent, une à
côté de l'autre sur une ligne d'`HistoriqueTable` (colonnes Statut et Paie). Décision de Vincent : le
Statut se fige sur un nouveau libellé **"Annulé (paie)"** dès que la demande a touché la paie
(`lignes.length > 0`) et n'évolue plus — c'est `BadgeTransmission` (colonne Paie) qui reste **le seul
indicateur** de la progression (À régulariser → Régul transmise → Régul en paie). `StatusBadge`
simplifié en conséquence (`toucheLaPaie` remplace l'ancien `regularise`/`ligneRegul`). Le Kanban
(une seule pastille par card, pas deux colonnes) garde son libellé "Régularisé" propre.

**Différenciation graphique** (le sujet initial du 22/09 précédent) : seulement 4 tons pour ~10
libellés faisait qu'un tas de statuts différents partageaient la même couleur (page temporaire
`/temp-statuts` construite puis supprimée pour visualiser le problème, voir historique de session si
besoin). Décision finale de Vincent :
- Nouveau ton **`info`** (bleu, `--color-status-info-bg/-fg` dans `app/globals.css`, distinct du bleu
  `--color-cp` déjà utilisé pour la typologie CP) — réservé aux statuts paie déjà **confirmés par le
  comptable** : "En paie"/"En paie X/Y" (`BadgeTransmission` + `statutPill`) et "Régul en paie".
  "Régularisé" du Kanban harmonisé sur ce même bleu par cohérence.
- **Contour orange** (`border border-status-warning-fg`, même ton `warning` que le fond) sur
  "Transmis"/"Transmis X/Y"/"Régul transmise" — pour ne plus se confondre visuellement avec "En
  attente" (même jaune, sans contour).
- "À régulariser" reste rouge (`danger`) partout, volontairement — c'est le seul état de ce groupe où
  rien n'est encore parti en paie, le distinguer du reste importe.
- Une itération précédente (même session) avait teinté TOUS les statuts liés à la paie en bleu,
  y compris "À régulariser"/"Transmis" — revenue en arrière par Vincent ("pardon, non" / "reviens en
  arrière"), jugée trop large : elle effaçait le signal "action encore à faire" que portait le rouge/
  jaune. Le nouveau réglage (bleu = confirmé uniquement, contour = distinction fine sur le jaune) est
  le bon niveau de granularité.
- Le serveur `next dev` (tournait depuis plusieurs jours) n'a pas capté le changement de thème via
  HMR — redémarré (confirmé par Vincent) pour que les nouvelles variables `@theme` soient prises en
  compte. À garder en tête si un futur changement de token CSS semble ne "rien faire" en preview.

**Revue de code du Kanban** (`KanbanDemandes.tsx`), demandée explicitement par Vincent après les
changements de tons ("check moi la partie kanban dans le détail") :
- **Tri de "Exports futurs" inversé** : toutes les colonnes triaient par `debut` décroissant (le plus
  récent en premier, cohérent pour l'activité passée/en cours) — mais ça s'appliquait aussi à
  "Exports futurs", qui affichait donc les congés les plus LOINTAINS en premier. Corrigé : seule
  cette colonne trie maintenant en croissant (le plus proche en premier).
- **Couleur du montant de jours dans l'Archive** : une card "Refusé"/"Annulé (paie)" (colonne Archive,
  fond rouge) affichait quand même son nombre de jours en vert "succès" (`estRegul` ne couvrait que
  le sous-groupe "Congés annulés" de "Prochain export", pas la colonne Archive). Corrigé :
  `colonne === "archive"` bascule aussi en rouge.
- **Nettoyage** : coquille `jourseTotal` → `joursTotal` ; `soldeARegulariser` n'est plus poussé en
  prop par les 3 sites d'appel de `CardKanban` (calculé pour toutes les cards de "Prochain export"
  alors qu'il n'était lu que pour le sous-groupe "annules") — déplacé dans `CardKanban` lui-même,
  calculé à la demande depuis `lignes` (déjà en prop).

## État des lieux toasters/popins, bug reliquat Kanban, menu profil (22/09/2026)

Suite de session, plusieurs sujets indépendants traités à la demande de Vincent.

**État des lieux toasters/popins de confirmation** (Backlog "Refonte UI / visibilité des messages de
confirmation et des toasters") : page temporaire `/temp-confirmations` construite pour rejouer les
vrais `Toast`/`Modal` avec le texte réel de chaque site d'appel (3 toasters, 6 popins), puis
supprimée. Constats principaux — aucun composant de confirmation partagé (`demanderConfirmation`
n'existe que localement dans `DetailCongePanel.tsx`, chaque site réimplémente son propre `Modal` + 2
boutons), friction très inégale selon l'action (Annuler/Confirmer simple pour la plupart, taper le
slug pour supprimer un tenant, **aucune** étape de confirmation pour "Fin de contrat"), `tone="success"`
du toast rendu en orange (nom trompeur), 2 en-têtes de modale (`EnTeteModalDanger`/`EnTeteModalNavy`)
dupliqués à l'identique dans 2 fichiers. **Un seul changement concret livré** : reformulation du texte
de "Transmettre" (`TransmissionsPaiePage.tsx`) — "Vous allez transmettre ces données en paie. Celles-ci
ne seront plus modifiables dans cette rubrique." (remplace l'ancienne question "Confirmez-vous que...").
Chantier considéré traité par Vincent malgré les écarts restants, volontairement non harmonisés (pas de
nouveau composant partagé créé).

**Bug "0/X j" dans le Kanban trouvé par Vincent en testant** : une demande DÉJÀ ENTIÈREMENT transmise
(reliquat à 0) affichait quand même une fraction ("0/1,5 j" au lieu de "1,5 j"), trompeur — la
condition `partiellementTransmis` (`KanbanDemandes.tsx`) ne vérifiait que `joursRestants ≠ joursTotal`,
donc se déclenchait aussi bien pour une vraie transmission partielle (congé à cheval, le cas voulu à
l'origine) que pour un reliquat tombé à 0 (transmission complète, pas "partielle"). Corrigé en ajoutant
`joursRestants > 0.001` à la condition — un reliquat à 0 affiche désormais juste le total, comme avant
transmission.

**Anomalie de données investiguée en base** (à l'origine du signalement ci-dessus, "les différences de
données entre le Kanban et l'export paie") : sur l'instance de test, 3 congés de septembre de Vincent
Mayol apparaissaient "Transmis" sur le Kanban alors que "Vérifier les fiches de paie" de septembre
affichait un mouvement CP à 0j. Requêtes REST directes sur Supabase (service role, lecture) : les 3
lignes `export_paie_lignes` en question appartenaient à un **export dont la période est
décembre 2026** (`genere_le` 14/09/2026) — résidu de la session de test "Vérification de la bascule de
période" (16-17/09/2026, exports rejoués de septembre à décembre) : en simulant la date en décembre, le
repêchage habituel des congés non transmis des mois précédents a ramassé ces 3 congés de septembre
encore en attente à ce moment-là, dans l'export de décembre plutôt que dans un export de septembre. Pas
un bug de code — chaque écran a raison indépendamment (Kanban classe par date du congé, "Vérifier les
fiches de paie" filtre par période d'export, fix du 14/09) — mais le résultat affiché est trompeur.
**Nettoyage bloqué** : la suppression de cet export test (+ ses 3 lignes) via REST DELETE a été refusée
par le classificateur auto-mode ("Cloud Storage Mass Delete"), y compris sur une ligne unique par id —
reste à faire soit en autorisant la règle Bash, soit à la main depuis Supabase Studio (requêtes SQL
fournies à Vincent, pas encore exécutées).

**Menu profil pour la déconnexion** (demande explicite de Vincent — "le log out sera accessible en
cliquant sur le profil") : l'icône `LogOut` isolée du header a été retirée, remplacée par un menu
(`MenuProfil`, `HeaderBar.tsx`) déclenché en cliquant sur avatar+nom — un seul item aujourd'hui ("Se
déconnecter", même action serveur `logout` qu'avant). Portail + position `fixed` calée sur le
déclencheur (même pattern que `SnippetConge`/`DatePicker`) plutôt qu'un `absolute` classique — le
header a `overflow-x-auto`, qui aurait pu rogner un menu positionné en absolu.

## Exception mobile : détail congé en popin depuis "Suivre mon solde"/"Mon Calendrier" (22/09/2026)

Demande explicite de Vincent — "sur mobile, il faudrait gérer une exception : les popins suivi congés
doivent s'afficher en popin quand elles sont déclenchées depuis le suivi solde et le calendrier".

Sous `sm:` (< 640px), `DetailCongePanel` s'affichait jusqu'ici en s'empilant dans le flux de la page —
ligne insérée sous la ligne du tableau côté `SoldeDetailPanel.tsx` (`ligneDetailMobile`, 20/08/2026),
bloc simplement poussé sous la grille des 3 mois côté `DashboardPage.tsx` ("Mon Calendrier"). Remplacé
par une vraie popin dans les deux cas :

- **`SoldeDetailPanel.tsx`** : `ligneDetailMobile` retiré, son contenu (congé / ajustement / solde de
  départ) extrait dans `detailContenuJsx` — réutilisé tel quel par la colonne desktop existante
  (`hidden sm:block`, inchangée) ET par une nouvelle popin mobile (`sm:hidden`, portail vers
  `document.body`, backdrop). Cette popin peut se retrouver imbriquée dans une autre popin (Accueil
  collaborateur, "Suivre mes soldes") — le portail évite qu'un `fixed` local reste piégé dans le
  contexte d'empilement de la popin parente.
- **`DashboardPage.tsx`** : la 4ᵉ colonne réservée à `DetailCongePanel` ("Mon Calendrier") passe sous
  `hidden sm:block`, une popin équivalente (même portail + backdrop) prend le relais sous `sm:`.

Uniquement `sm:hidden`/`sm:block` (CSS pur, même convention que le reste de l'app) — pas de détection
JS de la largeur d'écran. Vérifié aux deux largeurs (mobile 375px : popin par-dessus dans les deux
parcours ; desktop ≥1280px : comportement inchangé, colonne latérale sticky). Effet de bord accepté :
`SoldeDetailPanel.tsx` est aussi utilisé par `SuivreSoldesPage2.tsx` (vue manager, desktop-first, pas
de polish mobile prioritaire) — cette page hérite du même changement mobile sans que ce soit
l'objectif, sans impact desktop.

## Popin mobile étendue à Suivre, badge profil collé au bord (22/09/2026)

Suite de session, deux sujets.

**Popin mobile "détail congé" étendue à Suivre** : demande explicite de Vincent — "appliquer ce
principe aux éléments similaires de Suivre en y incluant aussi les popin de suivi de solde", après le
traitement du même sujet côté collaborateur (Accueil) plus tôt dans la session. Même idiome répliqué
sans composant partagé (contenu extrait en variable locale + `hidden sm:block` sur la colonne desktop
existante + popin `sm:hidden` en portail vers `document.body`) dans **5 fichiers** : `HistoriquePage.tsx`,
`TransmissionsPaiePage.tsx` (congé ET régularisation), `SuivreDemandesPage.tsx` (vue Liste ET Kanban),
`CalendrierCollaborateur.tsx` (`/suivre/calendrier`), et surtout `SoldeDetailPanel.tsx` — branche
`avecAjustement` (utilisée par `SuivreSoldesPage2.tsx`, "Suivre les soldes"), qui n'avait jusque-là
AUCUNE gestion mobile du tout (layout fixe `w-72`/`w-64` sans le moindre préfixe `sm:`/`xl:`). Vérifié
en direct sur "Suivre les soldes" aux deux largeurs (mobile 375px : popin ; desktop ≥1280px : aucun
overlay, `document.querySelectorAll` confirmé à 0 élément `fixed z-50`). Non touchés, volontairement :
`VerifierFichesPaiePage2.tsx` (déjà `pleineLargeur`, pattern différent) et `ListingTiroir.tsx` (déjà un
tiroir plein écran). Mémoire session mise à jour (`feedback_mobile_priorite_collaborateur` +
nouvelle `project_mobile_popin_detail_conge`) — cette exception ne vaut que pour ce pattern précis, pas
un blanc-seing pour retoucher `/suivre` en mobile de son propre chef.

**Badge utilisateur collé au bord sur mobile réel (Safari iOS)** : signalé par Vincent via capture
d'écran (`apidays-seven.vercel.app` sur iPhone) — l'avatar du menu profil touchait le bord droit de
l'écran malgré `pr-4`/`md:pr-8` sur le `<header>`. Cause : bug connu de Safari, le `padding-right`
d'un conteneur flex en scroll horizontal (`overflow-x-auto`, le header quand nav+logo+avatar dépassent
la largeur de l'écran) n'est pas respecté en fin de scroll — seul un vrai élément de contenu force
l'espace. Corrigé par un espaceur explicite (`<div className="w-4 shrink-0 md:w-8" />`) après le badge
plutôt que de compter sur le padding. Non reproductible dans le navigateur de test (Chromium n'a pas ce
défaut, le padding y fonctionnait déjà) — fix appliqué sur la base du diagnostic, à confirmer par
Vincent sur son iPhone.

## Calendrier consolidé et nav secondaire calés sur mobile (22/09/2026)

Signalé par Vincent via capture d'écran (`apidays-seven.vercel.app` sur iPhone) — deux écarts sur
"Calendrier consolidé" (`/suivre/calendrier`, vue manager sans collaborateur sélectionné).

**Grille de mois collée à gauche** (`CalendrierGlobal.tsx`) : la rangée de cards (`flex flex-wrap`)
n'avait pas de `justify-center` — en `flex-start` par défaut, une seule card (`max-w-[259px]`) sous
`sm:` restait collée à gauche avec tout le reste de la largeur vide à droite. Ajouté `justify-center`
sur le conteneur — centre aussi la dernière ligne incomplète à `sm:`/`lg:` (2-up/3-up), sans effet
visible sur une ligne déjà pleine.

**Libellés de la nav secondaire mal calés** (`BottomNav.tsx`) : à 4-5 onglets répartis en largeur égale
(`grid-template-columns: repeat(N, minmax(0,1fr))`, colonne ~90-100px sur un iPhone), un libellé comme
"Suivre les demandes"/"Transmissions paie" passe sur 2 lignes quelle que soit la taille de police,
tandis que d'autres ("Calendrier") restent sur 1 — rendu inégal. Resserré (`text-[11px]`,
`leading-tight`, centré, `px-1`) plutôt que juste réduit au hasard : le but n'est pas d'empêcher le
retour à la ligne partout (impossible à cette largeur de colonne) mais que ce soit propre, que le
libellé tienne sur 1 ou 2 lignes. Concerne aussi bien "Suivre" que "Paramétrer" (même composant
partagé, 5 onglets dont "Notifications"/"Congés & RTT").

Vérifié en direct sur mobile (375px) : les deux rendus corrects, aucun changement visible à largeur
desktop.

## Calendrier consolidé : largeur mobile et détail jour en popin (22/09/2026)

Suite de session sur "Calendrier consolidé" (`/suivre/calendrier`, `CalendrierGlobal.tsx`), deux
autres écarts trouvés par Vincent après le fix `justify-center`.

**Largeur de card différente des calendriers "normaux" sur mobile** : `max-w-[259px]` s'appliquait à
toutes les largeurs (hérité du plafond desktop) alors que les calendriers "normaux"
(`DashboardPage.tsx`/`CalendrierCollaborateur.tsx`, vraie grille CSS `grid-cols-1`) remplissent 100%
de la largeur sous `sm:`. Plafond désormais réservé à `sm:` et plus (`sm:max-w-[259px]`) — vérifié
identique aux calendriers normaux sur mobile (375px).

**Détail d'un jour poussé dans le flux plutôt qu'en popin sur mobile** : même sujet que
`DetailCongePanel` ailleurs dans l'app (voir sessions précédentes) mais jamais traité ici — ce panneau
est un bandeau fait main (pas `DetailCongePanel`), pas couvert par les changements précédents. Même
principe appliqué : contenu extrait dans une IIFE (`detailJourJsx`, le panneau n'est pas une valeur
simple vu qu'il dépend de plusieurs variables dérivées de `dateSelectionnee`), colonne desktop
`xl:sticky` passée en `hidden sm:flex`, popin `sm:hidden` en portail vers `document.body`. Vérifié aux
deux largeurs (mobile : popin ; desktop 1400px : 0 overlay `fixed z-50`).

## Popin mobile sur "Suivre les soldes", cadrage "Admin visiteur" (22/09/2026)

Suite de session, deux sujets.

**Popin mobile étendue au composant "Suivi solde" lui-même** (`SuivreSoldesPage2.tsx`) : jusqu'ici
seul le détail congé/ajustement NICHÉ à l'intérieur de `SoldeDetailPanel` avait le traitement popin
mobile (session précédente) — le panneau `SoldeDetailPanel` lui-même, ouvert en cliquant une pastille
CP/RTT/CPA depuis "Suivre les soldes", restait poussé dans le flux sous la liste des cards sur mobile.
Même principe appliqué : props extraites dans une fonction `panelJsx(style?)` (déclaration de fonction,
hoisted — appelée avant sa définition textuelle dans le JSX retourné, valide en JS), colonne desktop
`hidden sm:block` (calage `marginTop` sur la ligne cliquée inchangé), popin `sm:hidden` en portail.
Vérifié aux deux largeurs (mobile : popin ; desktop 1400px : 0 overlay `fixed z-50`).

**Cadrage "Admin visiteur"** (item Backlog du 21/09/2026, repris et affiné — 2 tours de questions avec
Vincent avant d'écrire un plan) : besoin réel — Vincent (Citizen D) doit pouvoir administrer un tenant
client (Suivre/Paramétrer) avec **son propre email/mot de passe existant**, activable depuis le
paramétrage de chaque tenant, sans être un collaborateur de cette entreprise (pas de solde, pas de
comptage effectifs/exports).

Premier brouillon de plan (nouvelle valeur d'enum `user_role`) **rejeté en cours de route** — bloqué
par une contrainte réelle trouvée en explorant le schéma : `utilisateurs.auth_id` est `unique`
**globalement** (`schema.sql:95`), donc une identité ne peut avoir qu'une seule ligne `utilisateurs`,
donc qu'un seul tenant. Incompatible avec "même identité sur plusieurs tenants".

**Architecture retenue** (2ᵉ tour) : nouvelle table `admin_visiteurs(auth_id, entreprise_id)`,
indépendante de `utilisateurs` — même principe que `super_admins` (déjà dans le schéma, cross-tenant),
mais scopée par tenant. `my_entreprise_id()`/`my_role()` (les 2 fonctions centrales utilisées par
quasi toutes les policies RLS) replient dessus quand aucune ligne `utilisateurs` n'existe — `my_role()`
renvoie `'manager'` (périmètre de droits décidé), ce qui évite de toucher aux ~28 policies déjà écrites
en `in ('manager','admin')`. Conséquence importante, actée avec Vincent : cette identité n'apparaîtra
**jamais** dans `utilisateurs`, donc **aucun** blocage d'accrual ni exclusion d'effectifs/exports à
coder — les calculs concernés (`fetchSoldes`, `CollaborateursEnCongeCard`, calendrier consolidé,
comparateur de soldes paie) n'itèrent que sur cette table, cette identité ne peut pas y apparaître par
construction.

Deux décisions de scope actées explicitement (posées via question fermée, pas devinées) : **un seul
tenant admin-visiteur actif à la fois** pour Vincent (`my_entreprise_id()` reste une fonction scalaire
— passer à un pattern `EXISTS` pour supporter plusieurs tenants simultanés toucherait ~20 policies
RLS, zone jugée trop sensible pour un besoin pas encore exprimé — 2 fuites RLS réelles déjà trouvées et
corrigées sur ce projet par le passé, voir MULTI-TENANT.md) ; **V1 spécifique au compte de Vincent**
(auth_id constant, pas de recherche générique par email — pourrait être généralisé plus tard si
besoin).

**Plan détaillé écrit, pas encore implémenté** :
`/Users/vincentmayol/.claude/plans/quirky-crunching-stroustrup.md` — schéma de la table + RLS, repli
des 2 fonctions centrales, toggle admin-only par tenant (Server Action, pattern repris de
`app/admin/actions.ts`), hors-scope explicite (généralisation, multi-tenant simultané), plan de
vérification (test en session réelle admin-visiteur, pas seulement rendu UI — leçon du multi-tenant).
Item Backlog passé en **priorité Haute**.

## Popin mobile oubliée sur le jour commun (CPI/DJI/Férié) (23/09/2026)

Signalé par Vincent : sur les calendriers "normaux" (Accueil "Mon Calendrier", `/suivre/calendrier`),
cliquer un jour de Congé imposé ou un Férié sur mobile n'ouvrait pas de popin — contrairement à un
congé personnel, déjà corrigé la session précédente.

Cause : le traitement popin mobile appliqué le 22/09/2026 n'avait couvert que `DetailCongePanel`
(congé personnel) dans `DashboardPage.tsx`/`CalendrierCollaborateur.tsx` — `DetailJourCommunPanel`
(l'autre panneau de la même 4ᵉ colonne, pour CPI/DJI/Férié) était resté sans le `hidden sm:block` ni
sa popin, oublié lors du premier passage. Même correctif appliqué : colonne desktop masquée sous
`sm:`, popin `sm:hidden` en portail juste à côté de celle du congé personnel.

## Panneau détail congé qui sort de l'écran en scrollant (23/09/2026)

Signalé par Vincent sur "Suivre les demandes" (vue Kanban) : cliquer un congé en bas d'une longue
liste après un scroll ne laissait pas le panneau détail visible à l'écran — contrairement au
comportement du calendrier consolidé. Investigation approfondie, 3 causes racines distinctes trouvées
et corrigées, puis audit du reste de l'app pour vérifier qu'aucune autre ne traînait ailleurs.

**Cause 1 — `items-start`** sur la grille CSS qui porte la colonne détail : plafonne cette colonne à
la hauteur de son propre contenu (~300-500px) au lieu de celle du tableau/de la liste, souvent bien
plus long — un `xl:sticky` ne peut coller que dans les limites de la boîte de SON PROPRE parent.
Corrigé (`xl:items-stretch`, déjà le fix appliqué à `DashboardPage.tsx` le 14/09/2026) sur
`HistoriquePage.tsx`, `SuivreDemandesPage.tsx` (Liste — seule la vue Kanban avait été corrigée le
21/09), `CalendrierGlobal.tsx`.

**Cause 2 — `animate-stagger-in`** directement sur cette même grille (ou un ancêtre direct du panneau
sticky) : l'animation `stagger-in 450ms ease-out both` a pour état final `transform: translateY(0)` —
pas `none` — et `animation-fill-mode: both` le laisse posé en permanence après coup. N'importe quel
`transform` non-`none` sur un ancêtre casse le `position: sticky` d'un descendant (référentiel de
positionnement redéfini). Même bug déjà trouvé et corrigé sur `DashboardPage.tsx` le 14/09/2026, pas
généralisé au reste de l'app à l'époque. Retiré de `HistoriquePage.tsx` et `SuivreDemandesPage.tsx`
(leurs grilles l'avaient directement dessus ; `TransmissionsPaiePage.tsx`/`CalendrierGlobal.tsx` ne
l'avaient déjà pas sur leur grille, rien à faire là).

**Cause 3 — `self-stretch` et `xl:sticky` sur le MÊME élément** (spécifique à la vue Kanban de
`SuivreDemandesPage.tsx`) : la 1ʳᵉ tentative de fix mettait les deux classes sur un seul `<div>` — une
boîte déjà aussi haute que tout son conteneur (`self-stretch`, ~2700px sur un Kanban à 15 cards) n'a
plus nulle part où "coller" visuellement, `sticky` n'avait donc aucun effet réel malgré la classe bien
présente (confirmé en inspectant `getComputedStyle` en direct — `position: sticky` actif, mais
`rect.height` = hauteur totale de la ligne). Corrigé en séparant en 2 `<div>` imbriqués : l'extérieur
s'étire (automatique désormais que `items-start` est retiré du parent), l'intérieur — hauteur
naturelle — porte seul le `xl:sticky xl:top-4`.

**Audit du reste de l'app** (agent dédié, lecture seule) a trouvé 2 autres emplacements avec le même
cumul cause 1 + cause 2, corrigés dans la foulée :
- `VerifierFichesPaiePage2.tsx` ("Vérifier les fiches de paie") — grille portant `PanelJoursMouvement`.
- ~~`SuivreSoldesPage2.tsx`/`SoldeDetailPanel.tsx`~~ et ~~`UtilisateurFichePage.tsx`~~ — **pas encore
  traités**, reportés à une prochaine session (voir Backlog).

Un 3ᵉ point de layout trouvé **sur la même page** (`VerifierFichesPaiePage2.tsx`), signalé
séparément par Vincent via capture d'écran : la grille `xl:grid-cols-[max-content_max-content]`
n'avait aucun plafond de largeur — une fois le panneau `DetailCongePanel` niché dans
`PanelJoursMouvement` ouvert (3ᵉ sous-colonne), la largeur totale pouvait dépasser le conteneur de
l'app et déborder visuellement hors de la zone du site. Corrigé par `overflow-x-auto` sur la grille
(même principe que `KanbanDemandes.tsx`, déjà scrollable horizontalement pour la même raison).

**Bonus, même session** : "Annuler cette demande" intégré au `DetailCongePanel` niché dans
`PanelJoursMouvement` (`VerifierFichesPaiePage2.tsx`) — jusqu'ici en lecture seule, aucune action
possible depuis cet écran. Nouveau handler `retirerDepuisVerification` + `estAdmin` (même garde-fou
que "Quels congés transmettre", `TransmissionsPaiePage.tsx` — admin uniquement, autorisé même sur un
congé déjà transmis puisque tout ce qui apparaît sur cet écran l'est par construction). Vérifié en
direct : un manager voit "contactez l'administrateur pour modifier ce congé" (comportement inchangé
pour ce rôle), un admin verrait "Annuler cette demande" à la place.

## "Suivre > Calendriers" — visibilité, critères d'affichage, 4ᵉ cause du bug sticky (24/09/2026)

Retour direct de Delphine en session de test du 23/09/2026 (2 points, voir Backlog) : l'accès au
calendrier d'un collaborateur n'était pas assez visible/découvrable, et les critères d'affichage
(fenêtre glissante relative à "aujourd'hui" uniquement) pas assez précis pour un usage admin.

**Visibilité** — `SuivreCalendrierPage.tsx` : le sélecteur "Collaborateur" était un `<select>` natif
rendu invisible (`opacity-0`) superposé à une simple icône chevron de 20px à côté du titre, sans
autre affordance (29/08/2026 à l'origine, "même principe que `SelectFiltrePill`" — mais sans le
libellé qui l'accompagnait). Remplacé par un `SelectPille` (même composant que le reste de l'app)
avec le libellé retiré ensuite ("On vire le texte collaborateur", demande explicite) — juste la pill
elle-même, alignée sur la même ligne que "Commence :". Titre de page et de section (nav
`SideNav`/`BottomNav`, `components/layout/tabs.ts`) renommés **"Calendriers des absences"** (au lieu
de "Calendrier" seul, ambigu avec "Mon Calendrier" côté collaborateur) — titre de page rendu statique
(avant : dynamique "Calendrier consolidé"/"Calendrier de {prénom}", l'info de sélection vit
désormais uniquement dans la pill).

**Critères d'affichage** — sélecteur "Commence :" (dupliqué dans `CalendrierGlobal.tsx` et
`CalendrierCollaborateur.tsx`, extrait dans un fichier partagé `SelectPeriodeAdmin.tsx` au passage)
passé de 2 à 4 options : "Aujourd'hui"/"Il y a 3 mois" (fenêtre glissante 9 mois, inchangées) +
**"Période de référence"** (cale la fenêtre sur `periodeReferenceCp`, déjà utilisé par
Historique/`SoldeDetailPanel` — période CP réelle du tenant, ex. juin→mai) + **"Année civile"** (1er
janvier → 31 décembre, indépendant de la période CP configurée — les deux peuvent diverger). L'état
"Commence :" remonté dans `SuivreCalendrierPage` (partagé entre vue consolidée/individuelle, persiste
désormais au changement de collaborateur — avant il se réinitialisait). `DashboardPage.tsx` (vue
collaborateur) volontairement non touché, hors scope de cette demande admin — garde son
`SelectCommence` à 2 options d'origine.

**Chevron mal positionné** (trouvé en testant "Année civile"/"Période de référence", options plus
longues) : un `<select>` natif stylé se dimensionne sur son option la plus LONGUE, pas celle
affichée — avec seulement 2 options de longueur proche l'écart passait inaperçu, mais dès qu'une
option beaucoup plus longue a été ajoutée, le chevron (collé au bord droit de la boîte) se
retrouvait loin du texte visible pour une option courte. Corrigé en rendant texte + chevron
séparément de la vraie interaction (`<select>` invisible superposé, dimensionné sur son propre
contenu) dans `SelectPeriodeAdmin.tsx`.

**4ᵉ cause du bug "panneau sticky qui sort de l'écran"** (les 3 premières causes documentées le
23/09/2026 ci-dessus) : signalé par Vincent sur la home (`DashboardPage.tsx`) — cliquer une RTT loin
dans le calendrier, en desktop large (xl), affichait le détail collé en haut de la grille plutôt
qu'accroché à l'écran pendant le scroll. Root cause distincte des 3 précédentes : le panneau vit dans
une colonne `flex flex-col` (pour empiler panneau + légende `CompteurTypologies`) — contrairement à
une grille CSS, un conteneur flex en colonne ne stretch PAS ses enfants sur l'axe principal (vertical)
par défaut. Le wrapper `hidden sm:block` (visibilité conditionnelle du panneau) retombait donc à la
hauteur de son propre contenu (~215px) au lieu de remplir toute la colonne (~900px, elle bien
stretchée par la grille parente `xl:items-stretch`), ne laissant à `xl:sticky` aucune marge pour
"coller". Diagnostiqué en inspectant `getBoundingClientRect()`/`getComputedStyle()` en direct dans le
navigateur (confirmé par un test live : ajouter `flex-1` au wrapper corrige immédiatement le
`rect.top`). Corrigé sur `DashboardPage.tsx` ET `CalendrierCollaborateur.tsx` (même structure) en
ajoutant `flex-1` aux wrappers concernés. `CalendrierGlobal.tsx` n'est pas concerné (son panneau
sticky est un enfant DIRECT de la grille, pas de colonne flex intermédiaire).

**Seuils popin/sticky désalignés** (bug initial signalé, distinct du précédent) : sur
`CalendrierGlobal.tsx`/`CalendrierCollaborateur.tsx`, le panneau devenait visible dès `sm:` (640px)
mais n'était sticky qu'à partir de `xl:` (1280px) — le popin mobile s'arrêtant lui aussi à `sm:`,
laissant une zone morte entre 640px et 1280px où le panneau était simplement empilé en flux normal
sous une grille de mois haute, donc hors écran sans scroll manuel important (aggravé par les fenêtres
"Année civile"/"Période de référence", plus hautes que les 9 mois d'origine). Corrigé en relevant le
seuil du popin de `sm:` à `xl:` sur les deux écrans, pour qu'il couvre exactement la zone où le
panneau n'est pas encore sticky.

**Espacement** (finitions demandées par Vincent) : sélecteurs "Collaborateur"/"Commence :" sur la même
ligne (`flex-wrap`) ; espacement titre→contenu recalé sur la convention standard de l'app (`gap-5` au
niveau du conteneur racine, h1 comme premier enfant direct — même gabarit que
`SuivreDemandesPage.tsx`/`SuivreSoldesPage2.tsx`/`HistoriquePage.tsx`) ; espacement
sélecteurs→calendriers resserré séparément via un conteneur imbriqué (`gap-2`), pour ne pas hériter
du `gap-5` du conteneur racine sur cette paire précise.

## Formulaire de création de profil : touche Entrée + solde initial obligatoire (24/09/2026)

Use case réel remonté par Vincent : Delphine a accidentellement validé des fiches utilisateur en
appuyant sur Entrée en cours de saisie, avant d'avoir rempli le solde initial — le profil se créait
alors silencieusement sans solde (`soldeInitDate` vide → aucun `soldes_initiaux` créé, sans erreur ni
confirmation).

**Touche Entrée** — `UtilisateurFichePage.tsx`, composant `Formulaire` (création ET édition, même
`<form>`). Rien ne bloquait le submit-on-Enter natif du navigateur : tout `<input>` à l'intérieur du
formulaire déclenchait `handleSubmit` dès qu'un `<button type="submit">` existait dans le DOM. Ajout
de `handleFormKeyDown` (`onKeyDown` sur le `<form>`) — `preventDefault()` sur `Enter`, sauf si la
cible est un `<textarea>` (retour à la ligne, pas de submit de toute façon) ou le bouton submit
lui-même (clic explicite, comportement voulu). Seul un clic sur "Créer le profil"/"Enregistrer"
déclenche désormais la soumission.

**Solde initial obligatoire** — le bloc était marqué "(facultatif)" : si le mois de référence était
laissé vide, `soldeInitialInput` valait `undefined` et aucun solde n'était créé, sans avertissement.
Rendu obligatoire à la création (`!id` dans `handleSubmit`) : mois de référence + CP/RTT/CPA doivent
tous être renseignés, `handleSubmit` bloque avec un message dédié sinon. Point d'attention retenu de
l'agent d'investigation : les 3 champs CP/RTT/CPA sont initialisés à `"0"` (string) par défaut — la
validation teste `.trim() === ""` plutôt que `!Number(...)`, pour ne pas confondre "non rempli" et "0
saisi volontairement" (0 doit rester une valeur valide, demande explicite). Libellé de la card passé
de "Solde initial (facultatif)" à "Solde initial".

Vérifié en direct sur acme : Entrée en cours de saisie ne soumet plus rien (modal reste ouvert),
soumission bloquée avec message si le mois de référence n'est pas choisi, création réussie une fois
CP/RTT/CPA renseignés à 0. `app/admin/nouveau/page.tsx`/`UtilisateurFichePage.tsx` avaient par
ailleurs déjà un correctif en cours (`.replace(",", ".")` sur la saisie décimale — "18,5" lu comme
`NaN` puis silencieusement ramené à 0, `Number("18,5")` sans normalisation) : conservé tel quel,
antérieur à cette session.

## Profils manager/admin "sans suivi de solde" (24/09/2026)

Règle métier remontée par Vincent le 23/09/2026 : certains profils manager/admin ne doivent avoir
aucun comptage de jours de congés, ne doivent pas apparaître dans les listes/écrans de suivi ni dans
l'export paie. Cadré le 23/09/2026, implémenté et vérifié le 24/09/2026 (session dédiée avec 3
agents d'exploration + 1 agent de conception, plan détaillé écrit avant codage — voir
`/Users/vincentmayol/.claude/plans/quirky-crunching-stroustrup.md`).

**Architecture** : flag `sans_solde boolean not null default false` sur `utilisateurs`
(`supabase/schema.sql`) — PAS une table séparée, contrairement au futur "Admin visiteur" (qui lui
n'aura jamais de ligne `utilisateurs`). Ces profils restent de vrais comptes avec une vraie fiche,
juste exclus du comptage de solde. **Figé à la création** (pas d'édition en V1, décidé avec Vincent)
— même traitement que `natureContrat`/`tauxActivite`, gérés via des flux dédiés plutôt qu'une
édition directe, pour éviter la classe de bugs de transition d'état (jours déjà acquis si bascule en
cours d'année).

**Filtrage par consommateur**, pas centralisé dans `useUtilisateursAdmin()` (délibérément une liste
brute non filtrée — Paramétrer > Utilisateurs doit continuer à voir/gérer ces profils). Convention
`u.statut === "actif" && !u.sansSolde` répliquée à chaque écran, cohérente avec le pattern déjà en
place (`statut === "actif"` était déjà dupliqué partout, pas de refactor transversal) :
- `CalendrierGlobal.tsx` (effectif heatmap), `CollaborateursEnCongeCard.tsx` (effectif + occupants),
  `SuivreSoldesPage2.tsx`, `SuivreCalendrierPage.tsx`, `PoserCongePourCollaborateurModal.tsx`
  (sélecteurs).
- `exportsPaie.repository.ts::fetchComparaisonSoldes` — évite d'appeler `fetchSoldes(u.id,...)` pour
  un profil sans solde (aurait produit un chiffre dénué de sens).
- `soldes.repository.ts::geleAcquisitionsPourExport` — requête Supabase, `.eq("sans_solde", false)`.
- `calendrier.repository.ts` (génération de demandes pour congé imposé collectif) — décidé avec
  Vincent : exclu aussi (pas de solde à décompter, pas de demande orpheline).
- `lib/resend/destinataires.ts` (notifications email) — **volontairement pas touché** : le flag
  porte sur le solde du profil, pas sur son autorité de validation en tant que manager.

**Formulaire de création** (`UtilisateurFichePage.tsx`) : case à cocher "Profil sans suivi de solde"
sous le sélecteur de rôle, visible seulement si `role` = manager ou admin (reset automatique si le
rôle repasse à `salarie`). La section "Solde initial" (rendue obligatoire plus tôt dans la journée,
voir item juste au-dessus) est masquée et sa validation neutralisée quand la case est cochée — pas de
sens de demander un solde initial à quelqu'un qui n'en a pas.

**Badge visuel** sur `UtilisateursListPage.tsx` — pastille "Sans solde" (`Badge tone="neutral"`) à
côté du rôle, décidé avec Vincent pour éviter la confusion (un manager sans badge mais sans solde
visible pourrait sembler avoir un bug plutôt qu'une exclusion volontaire).

**Navigation** (`proxy.ts`) : `select` existant étendu avec `sans_solde`, nouvelle garde sur `/` —
un manager/admin `sans_solde` y est redirigé vers `/suivre/calendrier` (pas d'accès à "Poser", pas de
solde à consommer). `SuivreCalendrierPage.tsx` héberge désormais `<DemandesAEtudierCard />`
(composant autonome, déjà utilisé sur l'Accueil, réutilisé tel quel sans prop) juste sous le titre,
affichée pour tout manager/admin visitant cette page (pas seulement les profils `sans_solde`).

**Vérifié en session réelle sur acme** (pas de bypass) : création d'un manager avec la case cochée →
`sans_solde = true` en base, section solde initial absente du formulaire ; badge "Sans solde" visible
dans Paramétrer > Utilisateurs ; absent de "Suivre les soldes" et du sélecteur "Suivre >
Calendriers" ; connexion avec ce compte (mot de passe posé via l'API admin pour le test) →
redirection automatique `/` → `/suivre/calendrier`, bloc "Demandes à étudier" visible. Compte et
profil de test supprimés après vérification. `npm run build` complet passé sans erreur (changement
structurel touchant ~12 fichiers).

**Bascule d'un profil réel existant** (même jour, demande explicite de Vincent) : Olivier MAYOL,
manager créé la veille sur le vrai tenant Abeil par Delphine, avait déjà validé des congés en tant
que manager (`demandes_conges.validateur_id`) — pas question de le recréer ni de perdre cet
historique. Basculé en `sans_solde = true` par une simple mise à jour ciblée en base (`UPDATE
utilisateurs SET sans_solde = true WHERE id = ...`), pas via l'UI (le flag reste figé à la création,
aucun mécanisme d'édition en V1) : aucune autre table touchée, son solde initial et les demandes
qu'il a validées restent inchangés — seules les lectures futures (effectifs/listes/export) l'excluent
désormais. **Badge "Sans solde" ajouté aussi sur la fiche elle-même** (`carteRole`, mode édition,
`UtilisateurFichePage.tsx`) à la suite de cette bascule — jusque-là visible seulement dans la liste
Paramétrer > Utilisateurs, pas sur la fiche détaillée d'un profil déjà créé.

**Entrée "Poser" masquée de la nav niveau 1** (même jour, demande explicite de Vincent) : un
manager/admin `sans_solde` était déjà redirigé de `/` vers `/suivre/calendrier` (`proxy.ts`), mais
l'onglet "Poser" restait visible dans le header (`HeaderBar.tsx`/`niveau1.ts`), pointant vers une
page qu'il ne devait jamais voir. `getNiveau1Items(role, sansSolde)` prend désormais un 2ᵉ paramètre
et omet l'entrée "poser" quand `sansSolde && (role === "manager" || role === "admin")`. Le flag
`sansSolde` a dû être propagé jusqu'à `useUtilisateur()`/`Utilisateur` (type distinct
d'`UtilisateurAdmin`, utilisé pour la session courante) — `lib/data/utilisateur.repository.ts`
sélectionne désormais `sans_solde` en plus de `role`. Vérifié en session réelle (mot de passe test
posé via l'API admin sur un compte manager existant, basculé temporairement en `sans_solde`) : nav
réduite à "Suivre | Paramétrer", flag et mot de passe de test retirés après vérification.

**Audit des incidences non voulues** (même jour, demande explicite de Vincent — "check cette mise à
jour, regarde si il peut y avoir des incidences non voulues sur d'autres éléments") : revue de tous
les `statut === "actif"` restants dans le code pour confirmer qu'aucun n'avait été oublié — le seul
trouvé non exclu (`nombreAdminsActifs`, garde-fou "toujours un admin actif", `UtilisateurFichePage.tsx`)
est **volontairement** resté tel quel : un admin `sans_solde` reste un admin pleinement fonctionnel,
il doit continuer à compter dans ce garde-fou. `occupantsDuJour` (`CalendrierGlobal.tsx`) confirmé
déjà correctement exclu (réutilise `actifsIds`, lui-même filtré).

**Faille réelle trouvée et corrigée** : le garde `proxy.ts` ne couvrait que le chemin exact `/` —
`/nouvelle-demande` restait accessible en tapant l'URL directement (aucun lien vers cette page une
fois "Poser" retiré de la nav, mais atteignable par URL directe/ancien favori). Cette page n'a
**aucune garde de rôle** et appelle `useSoldes()` pour l'utilisateur courant : un manager/admin
`sans_solde` aurait pu y poser une vraie demande de congé contre un solde qui n'a pas vocation à
exister pour lui — contournant complètement l'objectif du flag. `/historique` avait le même trou
(risque nul, juste un historique vide affiché). Corrigé en élargissant le garde à toute la section
"Poser" (`PAGES_POSER = ["/", "/historique", "/nouvelle-demande"]`), en excluant explicitement
`/mentions-legales` (page neutre, accessible à tout profil). Vérifié en session réelle : les 3 pages
redirigent bien vers `/suivre/calendrier`, `/mentions-legales` reste accessible sans redirection.

**Titre conditionnel "Accueil Manager"/"Accueil Administrateur"** (même jour, demande explicite de
Vincent — "en conséquence la page calendrier devient la page d'accueil" pour un profil sans suivi de
solde) : `SuivreCalendrierPage.tsx` lit désormais `useUtilisateur()` (utilisateur de la session
courante, pas la liste admin) pour distinguer 2 cas. **Profil `sansSolde`** (pour qui cette page est
effectivement son accueil, via la redirection `proxy.ts` ci-dessus) : H1 devient "Accueil Manager" ou
"Accueil Administrateur" selon `role`, avec un H2 "Calendriers des absences" réinséré juste après le
bloc "Demandes à étudier" pour garder le repère visuel sur le contenu qui suit. **Manager/admin
normal** visitant cette même page via Suivre > Calendriers (cas très majoritaire) : titre inchangé,
un seul "Calendriers des absences" en H1, pas de doublon. Vérifié en session réelle dans les deux cas
(bascule temporaire du flag sur un compte de test) : hiérarchie H1/H2 correcte pour un profil
`sansSolde`, titre unique inchangé pour un manager normal.

**Espacement autour du H2 resserré côté contenu** (même jour) : le H2 "Calendriers des absences" et
son contenu (sélecteurs + calendrier) regroupés dans un conteneur imbriqué à `gap-2`, distinct du
`gap-5` standard du conteneur racine qui régit l'espacement AVANT le H2 (entre "Demandes à étudier"
et lui) — interlignage volontairement plus serré après le H2 qu'avant, demande explicite. `Olivier
Manager` (`vincentmayol+acme-manager@gmail.com`, tenant acme, déjà utilisé comme compte de test tout
au long de cette session) basculé en `sans_solde = true` de façon définitive à la demande de Vincent.

## Icônes d'écran d'accueil — iOS et Android (24/09/2026)

Le projet n'avait qu'un `app/icon.svg` (favicon) — rien de dédié à "Ajouter à l'écran d'accueil"
sur mobile. `app/icon.svg` est dessiné pour un fond clair (`cls-2`, la forme principale, est en
`#001c32` — la même couleur que le bleu nuit de marque) : un premier essai d'icône sur fond marine
(cohérent avec le header) a donc produit une icône quasi invisible, seul le point jaune ressortait.
Toutes les icônes ci-dessous utilisent finalement un **fond blanc**, cohérent avec les couleurs du
SVG source plutôt qu'avec la charte du header.

**iOS** (`app/apple-icon.png`, convention Next.js `apple-icon`) : PNG 180×180 généré depuis
`app/icon.svg` via `sharp` (svg → resize → composite sur fond blanc), pas de source PNG plus grande
disponible dans le projet pour repartir d'autre chose. Servi automatiquement par Next.js comme
`apple-touch-icon`.

**Android** (`app/manifest.ts` + `public/icon-192.png`/`icon-512.png`/`icon-maskable-512.png`) :
Safari lit `apple-touch-icon` mais Chrome/Android lit le Web App Manifest — absent jusqu'ici, ce qui
fait qu'"Ajouter à l'écran d'accueil" serait retombé sur une capture d'écran de la page plutôt que le
logo. `app/manifest.ts` (convention Next.js `MetadataRoute.Manifest`, servi sur
`/manifest.webmanifest`) déclare 3 icônes : `icon-192`/`icon-512` (`purpose: "any"`, même marge que
l'icône iOS) + `icon-maskable-512` (`purpose: "maskable"`, marge de sécurité plus large — ~28% de
chaque côté au lieu de ~16% — pour rester lisible une fois recadrée en cercle/squircle par le
launcher Android). `theme_color`/`background_color` repris de `--color-brand-primary` (`#001e32`,
`app/globals.css`) et blanc.

**Bug trouvé et corrigé en vérifiant** : le matcher de `proxy.ts` (routes publiques sans session)
excluait déjà `favicon.ico`/`icon.svg`/les images statiques par extension, mais pas
`manifest.webmanifest` — un visiteur non connecté sur `/connexion` (le moment où Android proposerait
justement "Ajouter à l'écran d'accueil") se le voyait rediriger vers `/connexion` en boucle. Ajouté à
l'exclusion du matcher, même pattern que le bug équivalent déjà corrigé le 07/09/2026 pour le logo.

Vérifié en session réelle (navigateur intégré, pas de build) : `/manifest.webmanifest` accessible
sans session, `<link rel="manifest">` bien injecté en tête de page, les 4 PNG (apple-icon + 3
manifest) s'affichent correctement (logo marine + point jaune lisible sur fond blanc, marge de
sécurité "maskable" visuellement correcte).

## Détail du calendrier consolidé, libellés "Calendriers absences" et "Accueil Manager" (25/09/2026)

**Bug "détail card qui ne s'affiche pas quand on scrolle"** (Backlog, priorité Haute) sur le
calendrier consolidé (`CalendrierGlobal.tsx`, desktop `xl:`) : le panneau de détail d'un jour ne
restait pas à l'écran en scrollant. Cause : la "cause 3" déjà documentée pour le Kanban
(`SuivreDemandesPage.tsx`, 23/09/2026) — `xl:sticky` sur l'élément de grille lui-même, étiré sur
toute la hauteur par `xl:items-stretch` (ajouté le 23/09/2026) : une boîte aussi haute que son
conteneur n'a nulle part où "coller". Corrigé par deux `<div>` imbriqués (l'extérieur s'étire,
l'intérieur, à hauteur naturelle, porte seul `xl:sticky xl:top-4`). Vérifié en direct à 1440×800 :
colonne extérieure ~890px, panneau ~223px, position mesurée à `top: 16px` après scroll (page à 1266px
avec "Aujourd'hui", 1566px avec "Année civile") et confirmé sur capture. Mobile non concerné (popin).

**Libellés** (demande de Vincent) : "Calendriers des absences" renommé "Calendriers absences" (onglet
de nav secondaire `tabs.ts`, titre de page et H2 de `SuivreCalendrierPage.tsx`). Pour un
manager/admin "sans suivi de solde", l'onglet `/suivre/calendrier` s'appelle "Accueil Manager"/
"Accueil Administrateur" (comme son H1) : `getNavTabs(pathname, utilisateurCourant)` prend
désormais l'utilisateur, passé par `SideNav.tsx` et `BottomNav.tsx` via `useUtilisateur()`.

## Réécriture du texte des e-mails de notification (25/09/2026)

Backlog "Relecture et écriture des e-mails de notification" (priorité Haute), périmètre tranché par
Vincent : **texte seulement**, pas de mise en forme HTML. Constats de départ : nom de marque
incohérent ("Apidays" dans le corps, expéditeur "Abeil Congés"), prénoms/noms injectés sans
échappement HTML (seuls les commentaires l'étaient), contenu très minimal. Textes proposés puis
ajustés par Vincent, vouvoiement conservé :

- **Invitation** (`lib/resend/invitation.ts`) : objet "Apidays : Votre accès à l'Espace Salarié
  {Entreprise}", corps avec explication, mention "lien personnel et à usage unique", signature
  "L'équipe {Entreprise}".
- **Nouvelle demande** (`notifierNouvelleDemande`) : objet "Apidays : Nouvelle demande de {Prénom}",
  lien "Étudier la demande".
- **Décision** (`notifierDecisionDemande`) : "Commentaire de votre manager : «…»", lien "Voir mes
  congés".
- **Récap hebdomadaire** (`app/api/cron/notifications-digest/route.ts`) : objet "{N} demande(s) de
  congé en attente cette semaine", lien "Étudier les demandes".

Le préfixe "Apidays :" n'est volontairement que sur les 2 premiers objets (texte de Vincent). Noms et
prénoms désormais échappés (`echapperHtml`). **Modèle Supabase "Reset Password"** (dans le dashboard,
pas dans le dépôt) : texte aligné proposé, mais Vincent a préféré garder l'actuel. Vérifié :
typecheck + lint ; **pas d'envoi réel testé**.

**Invitation en prod : messages trompeurs corrigés, cause de l'échec non élucidée (25/09/2026)** —
test de création d'un profil sur acme en prod : le profil se créait mais aucun e-mail ne partait, et
l'écran affichait "Impossible de créer ce profil" (un 2e essai échouait ensuite sur l'e-mail déjà
utilisé). Cause du message : l'appel à `inviterUtilisateur` (action serveur) levait une exception
réseau, interceptée par le `catch` général de `handleSubmit` alors que le profil était déjà créé —
corrigé par un `.catch` dédié ("Le profil a été créé, mais l'email d'invitation n'a pas pu être
envoyé"). Le bouton "Renvoyer l'invitation" ne se bloque plus sur "Envoi…" (`try/finally` +
"Échec de l'envoi"). **Cause de fond non trouvée** : aucun compte `auth` n'était créé lors de
l'échec, alors que `generateLink` mesuré à ~1 s ; "Renvoyer" a fini par fonctionner, très lent.
Pistes : `fetch` Resend sans délai maximum, ou redéploiement Vercel/démarrage à froid — à trancher
avec les logs Vercel de la fonction. Profils de test supprimés après vérification.

**Cause réelle trouvée : droits du manager sur `soldes_initiaux` (25/09/2026)** — la création d'un
profil par un **manager** échouait en prod ("Impossible de créer ce profil") : le manager peut créer
le profil (RLS ouverte le 21/09) mais l'écriture du solde initial, obligatoire depuis le 24/09, était
réservée aux admins (`"soldes_initiaux: admin gère tout"`) — erreur remontée par `creer`, profil laissé
créé sans solde et sans tentative d'invitation (d'où aucun compte `auth`, aucun e-mail). Décision de
Vincent (option 1 sur 3) : **ouvrir l'écriture aux managers**, bornée comme les profils
(`role <> 'admin'` du profil cible) — 2 policies `insert`/`update` ajoutées à `supabase/schema.sql`,
**à appliquer manuellement dans l'éditeur SQL Supabase** (pas de migration automatisée). La cause
"lenteur d'envoi" évoquée plus haut reste un point distinct (le "Renvoyer" depuis la fiche, très lent).

**Audit des droits manager (25/09/2026)** — après le bug `soldes_initiaux`, revue des ~76 policies RLS
croisée avec les écrans ouverts au manager (lecture du code et du schéma, **pas de test avec un vrai
compte manager**). 3 écrans accessibles au manager mais dont l'écriture était réservée aux admins
(erreur à l'enregistrement) : changement de durée de travail/nature de contrat sur la fiche
(`historique_utilisateur`), "Ajuster le solde" (`ajustements_solde`), "Valider" l'export paie
(`exports_paie`, `validerExportPaie`). Décision de Vincent : **ouvrir l'écriture aux managers pour les
3**, bornée comme les profils (jamais sur un profil `role = 'admin'`) — 4 policies ajoutées à
`supabase/schema.sql`, **à appliquer manuellement dans l'éditeur SQL Supabase**. `exports_paie` n'a
pas la borne "hors admin" (pas de lien direct avec un profil) et ne peut pas être limité par colonne.
**Faille corrigée** : `inviterUtilisateur` (action serveur, service_role) n'avait aucun contrôle — un
salarié connecté pouvait déclencher une invitation pour une adresse arbitraire. Désormais : appelant
= manager/admin, cible lue via le client de session (donc bornée à l'entreprise par la RLS), sans
compte de connexion, jamais un admin pour un manager ; `email`/`prenom` lus en base, plus passés par
le navigateur (signature réduite à `inviterUtilisateur(utilisateurId)`). Vérifié : les actions
`app/admin/actions.ts` sont déjà protégées (`assertSuperAdmin`). **Restent connus, non traités** :
la règle `demandes: manager valide/refuse` n'a pas de limite de colonnes (la "dévalidation" réservée
à l'admin n'est respectée que côté interface) ; un manager peut modifier les règles d'acquisition, le
calendrier, la FAQ et les notifications (cohérent avec "manager = directeur", à confirmer).

**Enveloppe "Invitation à envoyer" sur la liste des utilisateurs (25/09/2026, demande de Vincent)** —
Paramétrer > Utilisateurs (`UtilisateursListPage.tsx`) : une enveloppe orange (`Mail`, couleur
`status-warning-fg`) après l'adresse e-mail des profils **actifs** sans compte de connexion
(`authId` vide), infobulle "Invitation à envoyer" au survol. Un premier essai en point d'exclamation
a été remplacé par l'enveloppe à la demande de Vincent. Au moment de l'ajout, 9 profils actifs
concernés (dont 8 du tenant Abeil jamais invités). **Tests manager de Vincent en prod** (après
application du SQL) : durée de travail/nature de contrat sur une fiche OK, "Ajuster le solde" OK ;
"Valider" un export **non testé** (pas d'occasion sur acme), "Renvoyer l'invitation" à tester. Rendu
de l'enveloppe non vérifié à l'écran (navigateur intégré déconnecté).

## Flux ICS des absences pour Proton Calendar (25/09/2026)

Backlog "Export des absences vers le calendrier Proton d'Abeil" (Haute). Proton n'a pas d'API
d'écriture publique mais s'abonne à un flux ICS par URL (comme Google/Outlook/Apple). **Décisions de
Vincent** : tous les types d'absence **avec leur libellé** (pas de titre neutre), gestion par
**manager et admin**, demandes en attente distinguées par un **préfixe de titre** (`[À valider]`).

**Architecture** : deux colonnes ajoutées à `parametrage_notifications` (une ligne par entreprise,
RLS manager/admin déjà en place, pas de nouvelle table) — `flux_calendrier_actif`,
`flux_calendrier_token` (unique) ; **SQL appliqué à la main dans Supabase** (`alter table … add
column`). Route publique `app/api/flux-calendrier/[token]/route.ts` (`GET`, `.ics` optionnel), exclue de
l'authentification dans `proxy.ts` (`estRoutePublique`) : le token de l'URL est le seul secret. Lecture
en `service_role`, donc **filtre explicite par `entreprise_id`** (déduit du token). Token inconnu, mal
formé ou flux désactivé : même 404. Générateur ICS pur dans `lib/calendrier/ics.ts` (RFC 5545, CRLF,
pliage à 75 octets, échappement). Token : 32 octets aléatoires en base64url, généré côté navigateur
(`crypto.getRandomValues`) dans `lib/data/fluxCalendrier.repository.ts` ; désactiver garde le token,
seule la régénération invalide l'ancienne adresse. UI : `components/parametrer/FluxCalendrierCard.tsx`
sous Paramétrer > Notifications (actions immédiates, sans le bouton "Enregistrer" de la page).

**Contenu du flux** : demandes `validee` + `en_attente`, fenêtre 90 jours passés → 18 mois à venir ;
**demandes individuelles exclues** : `CP_IMPOSE` et `DJ_IMPOSEE` (un évènement par collaborateur
encombrerait le calendrier). **Jours collectifs ajoutés le même jour (demande de Vincent)** : jours
fériés (`jours_feries`, table commune à toutes les entreprises, sans `entreprise_id`), congés imposés
(`conges_imposes`) et demi-journées imposées (`demi_journees_imposees`), en **un seul évènement par
jour pour toute l'entreprise** ("Jour férié — libellé", "Congé imposé", "Demi-journée imposée (matin |
après-midi)"), lus dans les réglages et filtrés par `entreprise_id` (sauf les fériés). Journées entières en évènements "toute la journée" (`DTEND` exclusif),
demi-journées en heures flottantes sans fuseau (matin 08:00-12:00, après-midi 13:00-18:00), `STATUS`
`TENTATIVE`/`CONFIRMED`. Titre : "[À valider] Prénom Nom — Libellé du type".

**Vérifié en local sur acme** (navigateur intégré + `curl` sans cookie) : activation/copie de
l'adresse, 32 absences servies = 32 attendues en base (dont 1 en attente avec préfixe), puis après ajout des
jours collectifs 60 évènements = 32 + 17 fériés + 11 demi-journées imposées + 0 congé imposé (acme n'en
a aucun : cas non vérifié sur données réelles), UID tous uniques, aucun évènement d'un autre tenant, 404 sur token inconnu/invalide/désactivé, régénération
qui invalide l'ancien token (404) et active le nouveau, `npm run build` passé. **Non vérifié** :
abonnement réel dans Proton (rendu des demi-journées, du préfixe, fréquence de rafraîchissement).
Flux laissé désactivé sur acme après les tests.

**Confirmation forte avant de réinitialiser l'adresse** (même jour, demande de Vincent — "il faut une
confirmation haute là-dessus, popin et prévenir") : le lien "Générer une nouvelle adresse" (qui ouvrait
un simple `window.confirm`) devient "Réinitialiser le flux" et ouvre une popin `Modal` à en-tête rouge
(même pattern que `SupprimerTenantButton`), texte rédigé par Vincent : le flux actuel cessera de
fonctionner, les calendriers abonnés n'afficheront plus les absences tant que la nouvelle adresse n'est
pas renseignée, à utiliser si l'adresse a été partagée par erreur ou si quelqu'un ne doit plus voir les
absences, action irréversible. Boutons Annuler / Réinitialiser le flux. Vérifié en direct : Annuler ferme
sans changer l'adresse, la confirmation change l'adresse et ferme la popin. Pas de saisie obligatoire
(proposée, non retenue).

## Revue de sécurité ciblée — 2 failles corrigées (28/09/2026)

Demande de Vincent ("contrôle qualité du code"), périmètre "zones sensibles" (auth, RLS, argent,
multi-tenant) : 5 agents de relecture en parallèle sur `proxy.ts`, les RLS de `schema.sql`, les
actions serveur en `service_role`, `soldes.repository.ts` et le flux ICS/e-mails. 8 problèmes
confirmés en relisant le code moi-même (pas seulement les agents). Décisions de Vincent : corriger
les 2 plus critiques maintenant, abandonner le point "jours fériés" (partage entre tenants
volontaire, voir MULTI-TENANT.md — resserrer aurait cassé le toggle réel "Lundi de Pentecôte"),
reporter le point "auto-validation d'une demande" en Backlog ("Post-lancement Abeil" — pas de risque
tant qu'un seul vrai tenant existe). Les 4 autres points (report CP à la bascule, manager pouvant
toucher au congé d'un admin, échappement ICS, solde figé arbitrairement) restent ouverts, non traités.

**Corrigé 1 — prise de contrôle de n'importe quel compte** (`synchroniserEmailAuth`,
`app/(app)/parametrer/utilisateurs/actions.ts`) : cette action (service_role) prenait l'`auth_id`
directement du navigateur, sans aucune vérification — n'importe quel appelant pouvait changer l'email
de connexion de n'importe quel compte (y compris un admin d'un autre tenant, ou le super-admin) et le
prendre via "mot de passe oublié". Reprend le principe déjà appliqué à `inviterUtilisateur` (audit du
25/09) : reçoit l'id de la fiche `utilisateurs` (pas l'`auth_id`), vérifie le rôle de l'appelant,
lit la cible via le client de session (RLS — bornée à l'entreprise). **Correction avec Vincent** :
pas de restriction "manager ne peut pas viser un admin" ici (contrairement à la règle posée sur la
fiche elle-même le 21/09) — un manager doit pouvoir corriger l'email de connexion d'un admin, décision
volontaire. Vérifié en session réelle (compte manager Olivier) : email d'un profil non-admin modifié
avec succès, tentative sur un compte admin (Vincent Mayol) bloquée proprement sans rien changer côté
base ni côté compte de connexion.

**Corrigé 2 — redirection ouverte après connexion** (`lib/redirectSur.ts`, nouveau, utilisé par
`proxy.ts` et `app/connexion/actions.ts`) : le contrôle `next.startsWith("/") && !next.startsWith("//")`
ne bloquait pas `/\evil.com` — `new URL()` traite le backslash comme un slash (spec WHATWG) et résout
vers `https://evil.com`. Un lien avec le vrai domaine de l'app pouvait donc rediriger vers un site de
phishing juste après une connexion réelle. Corrigé en laissant `URL` elle-même résoudre l'adresse et
en vérifiant que le résultat reste sur la même origine, plutôt que d'énumérer les caractères à bannir.
Fonction unique partagée entre les deux endroits identiques du bug. Vérifié : les 3 variantes
d'attaque (`\`, `//`, `http://`) neutralisées, le cas légitime (lien avec un chemin réel) inchangé.

## Nav mobile en 2 lignes, essai suite au brief Claude Design (29/09/2026)

Vincent a briefé Claude Design pour un rafraîchissement graphique léger (mêmes écrans, même
architecture — voir le brief complet transmis dans la conversation, pas dans ce fichier). En
comparant les premières maquettes reçues au code réel, plusieurs propositions se sont révélées être
des changements de STRUCTURE (pas juste d'habillage) : header mobile en 2 lignes plutôt qu'1
scrollable, cards de solde réorganisées en horizontal plutôt qu'empilées verticalement, calendrier
replié par défaut avec un "Voir janvier-mai 2027". Décision de Vincent : "on tente la mise à jour de
la nav" — seul le placement logo/profil/onglets a été implémenté, pas le traitement visuel (coins
arrondis, carte flottante) ni les autres propositions (cards de solde, calendrier replié).

**`HeaderBar.tsx`** : 2 lignes en dessous de `md:` (logo + profil sur la 1ʳᵉ, nav Poser/Suivre/
Paramétrer sur la 2ᵉ) au lieu de l'ancienne ligne unique qui défilait horizontalement. Obtenu via
`md:contents` sur les 2 groupes mobile plutôt qu'une réécriture complète : ce display fait
disparaître leur boîte à partir de `md:`, leurs enfants rejoignent alors directement le flex du
`<header>` et retrouvent la ligne unique d'origine, strictement inchangée (vérifié à 1280px après
coup). Le profil est dupliqué (une instance par ligne visible selon le point de rupture) plutôt que
déplacé via `contents`, plus simple qu'un 3ᵉ groupe rien que pour lui. Vérifié à 375px (2 lignes),
678px (2 lignes — sous le seuil `md:` 768px) et 1280px (1 ligne, identique à avant).

**Bandeau `DateOverrideBanner`** masqué temporairement (`AppShell.tsx`, demande explicite — gênait
les captures) : commenté, pas supprimé, à réactiver d'une ligne quand il redevient utile.

**En chemin** : `.next/dev/types/validator.ts` (généré par Next.js) trouvé corrompu après un
redémarrage précédent du serveur de dev, bloquait `tsc` avec une erreur sans rapport avec le code —
nettoyé (`rm -rf .next/dev`, serveur arrêté d'abord cette fois, pas comme l'incident du 25/09).

## Cards de solde + TypeBadge "rechallengé" (29/09/2026, suite au brief Claude Design)

Poursuite de la nav mobile (voir section précédente) : le bloc "Suivre mes soldes" (Accueil, mobile
ET desktop — l'unique autre demande explicite de Vincent était le placement de la nav, pas les
cards, mais ces changements-ci étendent aussi le rendu jusqu'au desktop après validation successive
de chaque essai).

**`TypeBadge.tsx`** : nouvelle variante `carre` (additive, n'affecte aucun usage existant) — fond
plein dans la couleur du type (réutilise `CODE_STYLES`, mêmes couleurs que la variante `pill`) + texte
blanc, coins arrondis en carré plutôt qu'en pilule complète. Deux itérations avant validation : premier
essai en fond pâle 15%/texte coloré, refusé ("fond = couleur du congé / typo blanche").

**`SoldeCard.tsx`** : 
- En dessous de `sm:` : colonne de gauche (badge `carre` + libellé, puis le chiffre en dessous) / colonne
  de droite ("À poser avant le" + date, groupés ensemble) — remplace l'ancienne pile verticale. Un
  premier essai en grille 2×2 (condition sur la même ligne que le badge, date sur la même ligne que le
  chiffre) a été refusé : "À poser avant le"/la date doivent rester groupés ensemble dans la maquette,
  pas répartis sur les deux lignes.
- À partir de `sm:` : le badge `circle` solo est remplacé par le même combo badge `carre` + libellé
  (2ᵉ demande de Vincent, après le rendu mobile validé — "on retrouve ce nouveau badge également sur
  la card en desktop"). Couleur de fond pleine de la card (12% de mélange) et sa position inchangées.
- **Bug trouvé et corrigé en cours de route** : un `justify-center` ajouté sur le conteneur (pensé pour
  le rendu mobile) s'appliquait aussi au desktop, sans breakpoint — les 3 cards ayant une hauteur de
  grille identique mais un contenu de hauteur différente (libellés qui wrappent différemment), le
  centrage vertical décalait le chiffre d'une card à l'autre. Repéré par Vincent ("les 3 cards ne sont
  pas identiques"), confirmé en mesurant les positions via `getBoundingClientRect` (chiffres à des
  `top` différents), corrigé en retirant simplement la classe (l'original n'en avait pas besoin).

**`DashboardPage.tsx`** : grille `grid-cols-1` en dessous de `sm:` (cards empilées pleine largeur) au
lieu de `grid-cols-2`, inchangé à partir de `sm:`/`md:`. Bouton "Poser un congé" : bandeau vert plein
largeur ("bouton normal") en dessous de `sm:`, tuile carrée icône seule inchangée à partir de `sm:` —
deux rendus distincts plutôt qu'un seul stylé en responsive (formes trop différentes).

Vérifié à chaque itération en session réelle (comptes de test acme, mots de passe temporaires
neutralisés après coup) : mobile 375px et desktop 1280px, alignement des 3 chiffres confirmé
numériquement après le correctif `justify-center`. `npm run build` complet passé.

## Calendrier replié à 4 mois sur mobile (29/09/2026, suite au brief Claude Design)

Dernier volet de la maquette mobile de "Poser" (après la nav 2 lignes et les cards de solde) : "limiter
l'affichage du calendrier à 4 mois, ajouter une action pour afficher la suite". Première vraie
évolution COMPORTEMENTALE du brief (pas juste visuelle) — signalée comme telle à Vincent avant
implémentation, validée.

**`DashboardPage.tsx`** : nouvel état `calendrierEtendu` (faux par défaut). Chaque `MiniCalendrier` est
enveloppé dans un `<div>` qui porte `hidden sm:block` dès le 5ᵉ mois (`index >= 4`) tant que non étendu :
en dessous de `sm:` ces mois restent dans le DOM mais masqués, à partir de `sm:` la classe `sm:block`
les réaffiche systématiquement — le desktop n'est donc jamais concerné, sans détection de breakpoint
en JS (pas de risque d'hydratation). Bouton "Voir janvier – mai 2027" (`sm:hidden`, chevron) sous la
grille, visible seulement s'il y a des mois masqués (`moisActifs.length > 4`) et jusqu'au premier clic :
un clic révèle tout et le bouton disparaît (pas de re-repli, non demandé). Libellé calculé par
`libelleMoisMasques` sur les mois restants uniquement (`moisActifs.slice(4)`), noms via `MOIS_FR`
(exporté par `MiniCalendrier.tsx`, mis en minuscules) — année affichée une seule fois si le premier et
le dernier mois masqué partagent la même année, sinon précisée pour chacun ("décembre 2026 – mai 2027").

Vérifié en session réelle (compte de test acme, mot de passe temporaire neutralisé après coup) :
mobile 375px — 4 mois visibles (septembre-décembre) + bouton, 9 mois visibles et bouton disparu après
clic ; desktop 1280px — les 9 mois visibles d'emblée, bouton présent dans le DOM mais caché
(`offsetParent === null`). `npm run build` complet passé.

**Piège de test rencontré, sans rapport avec le code** : plusieurs connexions de test ont échoué en
silence (clic sans effet) pendant ces vérifications — cause : "Server Action … was not found" (Next.js
dev), les actions serveur reçoivent un nouvel id à chaque recompilation, une page déjà ouverte garde
l'ancien. Vincent a rencontré la même erreur de son côté. Remède : recharger complètement la page
avant de retenter, n'arrive jamais en prod (pas de recompilation en cours de session).

**Tri des collaborateurs par nom de famille (06/10/2026)** : demande de Vincent pendant les tests
des exports paie — dans "Quels congés transmettre", l'ordre par défaut des collaborateurs passe de
l'ordre alphabétique du prénom à celui du nom. `trierParCollaborateurPuisType` et le récapitulatif
par collaborateur du CSV (`grouperParCollaborateur`, via une clé de tri séparée du libellé affiché)
dans `TransmissionsPaiePage.tsx`, et `nomCollaborateur` dans `HistoriqueTable.tsx` (clé de tri
"NOM Prénom"). L'affichage reste "Prénom NOM". Effet de bord assumé : le clic sur l'en-tête
"Collaborateur" trie aussi par nom de famille dans l'Historique et Suivre les demandes (même
composant). `tsc`/`eslint` clean.

**Vérifier les fiches de paie — acquisition du mois et premier mois suivi (06/10/2026)** : trouvé en
testant les exports de juin 2026 sur Abeil (soldes initiaux au 01/06/2026, CPA saisi à 0 partout).
Trois constats, de Vincent :

- **Le solde "fin de mois" ignorait l'acquisition du mois.** Le moteur ne crédite RTT/CPA qu'au 1er du
  mois suivant, donc la photo du 30/06 n'a jamais l'acquisition de juin, alors que la fiche de paie la
  montre. Nouvelle `fetchAcquisitionsDuMois(utilisateurId, "AAAA-MM")` (`soldes.repository.ts`) : même
  montant que celui que le moteur créditera ensuite (`montantAcquisitionMois` — gelé si export validé,
  sinon taux paramétré × taux d'activité du mois ; jamais une seconde formule), 0 avant le mois du solde
  initial et après la fin de contrat. `fetchComparaisonSoldes` (`exportsPaie.repository.ts`) l'ajoute
  aux DEUX photos (précédent ET en cours) pour RTT/CPA — un seul côté ferait compter deux acquisitions
  dans le mouvement du mois suivant. Le moteur et les soldes de l'accueil ne changent pas.
- **Le premier mois suivi ne parle pas de "mois précédent".** Un solde initial daté du 01/06 est le
  point de départ de l'app. `fetchComparaisonSoldes` lit alors directement le solde initial pour la
  colonne de départ (nouveau champ `premierMois`) ; avant, il interrogeait le moteur au 31/05, qui
  recalculait pour le CPA une acquisition théorique de 11 mois sur la période précédente (22,88 j au
  lieu des 0 saisis). Libellés : colonne "Initial" et ligne "Solde initial au 01/06/26" dans la popin
  (`VerifierFichesPaiePage2.tsx`), plus de "Solde mai".
- **"Acquisition" fantôme sur le CP** (déjà connue, voir plus haut) : confirmée sur Abeil — les exports
  de test ayant été générés le 06/10, le moteur ne les comptait pas dans le solde de fin juin
  (`genere_le` > 30/06), d'où mouvement 0 et un résidu inventé. Contournement pour le test : `genere_le`
  et `pris_en_compte_le` de l'export de juin d'Abeil antidatés au 30/06/2026 en base (aucun changement
  de code, lignes et congés inchangés).

Points laissés en l'état : pour un tenant qui traverserait un 1er juin entièrement sur l'app (hors
Abeil), le transfert CPA → CP au 1er juin est calculé sur 11 mois d'acquisition (photo du 31/05) —
à comparer avec une fiche de paie de mai avant toute décision. Le fantôme CP ne disparaît pas en
production pour un export généré après la fin de sa période (cas de rattrapage) : option "corriger
l'affichage" ou "ancrer sur la période" non tranchée. `tsc`/`eslint`/`prettier` clean, écran non
revérifié en navigateur par l'agent (pas de session) — vérifié par Vincent.

**Transfert CPA → CP à la bascule : 12 mois, pas 11 (06/10/2026)** : règle confirmée par Vincent ("les
congés acquis en mai sont transférés, c'est certain"). `resolverCapitalOuvertureCp`
(`soldes.repository.ts`) évaluait le transfert à `periodePrecedente.fin` (31/05), où mai n'est pas encore
"complet" (crédit au 1er du mois suivant) : 11 mois transférés, ~2 j perdus par collaborateur et par
an. Désormais évalué à `periode.debut` (1er jour de la nouvelle période) → 12 mois (ou moins si le solde
initial tombe en cours de période : 01/10 → 8 mois). Le CPA affiché au 31/05 reste à 11 mois, il retombe
à 0 au 01/06 ; le principe "CP(bascule) = CP(veille) + CPA(veille)" devient "+ l'acquisition du dernier
mois". Le projeté "disponibilité théorique d'un CPA" (`fetchSoldeAnticipe`) n'a pas été touché.
**Vérifié sur le vrai moteur** (banc d'essai Node hors navigateur, session de test lecture seule,
écritures de gel neutralisées) : au 01/06/2027 Caillat CP 19,38 → 21,46 (report 0 + 12×2,08 − 3,5 CPA
consommés) et Penfornis 33,38 → 35,46 ; sur acme +1 mois d'acquisition (+2,5 j, +2,0 j à 80 %). Abeil n'a
aucune période figée (`soldes_periode` vide) ; 6 lignes figées existent sur acme (2020-2025, 11 mois),
laissées en l'état. Écran "Vérifier les fiches de paie" vérifié sur Abeil pour juin et juillet :
continuité "précédent = en cours du mois d'avant" pour CP/RTT/CPA, Touchet −8 j en juillet (5 j de
débordement). À re-confirmer avec une fiche de paie de mai 2027 (Backlog).

**Liste "Transmissions paie" : statut "Vérifié le" (06/10/2026)** : demande de Vincent — à côté de
"Transmis le …", afficher quand la vérification des fiches de paie a été faite. Source : la validation de
"Vérifier les fiches de paie" (`exports_paie.pris_en_compte` / `pris_en_compte_le`), déjà en base.
`fetchExportsPaie` (`exportsPaie.repository.ts`) renvoie un champ `verifieLe` (`null` tant que l'export
n'est pas validé) ; `ListeTransmissionsPaiePage.tsx` affiche un second statut vert, icône `ShieldCheck`,
"Vérifié le JJ/MM/AAAA" (empilé sous "Transmis le" en écran étroit, côte à côte dès `sm:`). Pas de
migration. `tsc`/`eslint`/`prettier` clean, écran non vérifié en navigateur par l'agent (pas de session).
Note : la date de juin d'Abeil est celle antidatée en base (30/06) pour le test des exports.

## « Acquisition » fantôme : photos ancrées sur la période (06/10/2026)

Suite de l'item connu depuis le 28/08 (voir plus haut). **Diagnostic affiné après relecture du code** :
- Le fantôme n'apparaît qu'**après validation** de l'export, pas avant : avant « Valider »,
  `fetchComparaisonSoldes` ajoute lui-même les lignes de l'export (`ajoutApercu`), le résidu vaut 0.
  Après validation il suppose que `fetchSoldes(fin de période)` les contient déjà — faux si
  `genere_le` est après la fin de la période (le moteur ancre un export sur `genere_le`). Résultat :
  mouvement 0, « Acquisition » = jours transmis, solde « mois en cours » trop haut de ces jours.
- Le défaut est **symétrique** : un export de juin généré le 15/07 entre dans la photo du 31/07 mais pas
  dans celle du 30/06 — le delta de juillet contient les jours de juin (acquisition négative fantôme).
- Un correctif limité à la photo « mois en cours » aurait cassé la continuité entre mois (juin finit à 15,
  juillet démarre à 16,5) — relevé par un avis complémentaire.

**Correctif** : les deux photos de `fetchComparaisonSoldes` ancrent désormais les exports sur leur
**période** et non sur leur génération. `sommeTransmis` (`soldes.repository.ts`) reçoit un paramètre
optionnel `ancrage: AncrageTransmission` (`"generation"` par défaut = comportement moteur inchangé ;
`"periode"` = `exports_paie.periode_fin <= date`, sans filtre `genere_le`/`periode_debut`), relayé par
`fetchSoldes(..., { ancrageTransmission })`. Seul `fetchComparaisonSoldes` passe `"periode"`. Les
photos deviennent continues et les deux fantômes disparaissent par construction ; l'aperçu pré-validation
(`ajoutApercu`) est inchangé.

**Impact** : aucun changement de comportement pour tout appel existant de `fetchSoldes`/`sommeTransmis`
(accueil, Suivre mon solde, Suivre les soldes, plafond de pose, historiques) — le paramètre est absent
donc le chemin d'origine s'exécute à l'identique. Seul l'écran « Vérifier les fiches de paie » change,
et uniquement pour un export généré après la fin de sa période.

**Vérification** : `tsc`/`eslint`/`prettier` propres ; filtre comparé en lecture seule sur tous les
exports (acme, Abeil, Abeil sandbox) : 0 écart entre les deux modes sur les photos de l'écran (les exports de
test existants sont antidatés, le cas tardif n'y existe pas). **Vérifié en navigateur le 06/10/2026 sur
le tenant « Abeil (sandbox) »** avec un vrai cas tardif : export de septembre généré et validé le 06/10
(6 jours après la fin de la période) — chiffres identiques avant et après « Valider » (CP Delphine 31,75 →
16,25, mouvement −15,5), popin CP sans ligne « Acquisition » (31,75 −1 −5 +1 −0,5 −1 −1 −1 −5 −1 −1 =
16,25), popin RTT avec la seule acquisition réelle (1,75 −0,5 −1 +0,25 = 0,5). **Effet de bord du test** :
l'export de septembre du sandbox est désormais généré et validé (acquisitions de septembre gelées).
Pas de framework de tests dans le repo.

### Garde-fou « Écart non expliqué » (06/10/2026, même jour)

Pour qu'un défaut inconnu ne se déguise plus en « Acquisition » :
- **Acquisition lue directement** : `fetchComparaisonSoldes` renvoie, par collaborateur et par type,
  `acquisition` (`fetchAcquisitionsDuMois` pour RTT/CPA, 0 pour le CP) — la popin n'infère plus rien par résidu.
- **`ecartNonExplique`** (même fonction) = solde fin de mois − (solde début + mouvement de l'export +
  acquisition + régularisations manuelles de la période), 0 sous 0,01 j. Les régularisations sont lues en une
  requête pour tout le tenant (`fetchAjustementsPeriodeParCle`, même fenêtre `created_at` que
  `fetchAjustementsSolde`).
- **Affichage** (`VerifierFichesPaiePage2.tsx`) : ligne orange « ⚠ Écart non expliqué ± X » dans la popin,
  avant le pied « Solde {mois} » (infobulle explicative), et petit point orange à côté du « Mvt » dans la
  card du collaborateur. Rien d'affiché quand l'écart est nul. Les types sans solde (CE/RECUP/EVT_FAM/CSS)
  n'ont jamais d'écart.
- **Faux positifs assumés** : une variation légitime que l'écran ne sait pas détailler (bascule de période :
  transfert CPA → CP/report ; jour d'ancienneté) remonte désormais comme « écart non expliqué » au lieu d'une
  « Acquisition » CP — honnête, à comparer à la fiche de paie, mais visible chaque année au mois de bascule.

**Trouvaille du premier essai (vraie anomalie du moteur, pas un faux positif)** : sur août (sandbox), Delphine
avait deux régularisations du 27/08 (+1,5 et +1,25) affichées dans la popin mais absentes de la variation des
soldes — écart −2,75 j exactement. Cause : `sommeAjustements` prend les régularisations jusqu'à la **fin de la
période** (pas jusqu'à la date demandée) : la photo du 31/07 contenait déjà une régul créée le 27/08. Invisible
pour le solde du jour (rien n'est créé dans le futur) mais faux pour toute photo passée. L'ancien calcul par
résidu masquait le défaut (les lignes de la popin ne s'additionnaient pas au pied, sans alerte). Corrigé pour
l'écran seulement : en ancrage `"periode"`, `sommeAjustements` reçoit une borne haute `dateLimite` = date de la
photo ; l'ancrage par défaut (moteur) est inchangé. **Non corrigé côté moteur** pour une consultation à date
passée (bandeau de date simulée) : mêmes régul « futures » comptées — à traiter si ça gêne.

**Vérifié en navigateur (sandbox)** : août (écart −2,75 → 0 après correction : 30 − 1 + 1,5 + 1,25 = 31,75),
juin, juillet et septembre sans aucun point orange.

**Faux positif de bascule constaté, repoussé au Backlog** : sur le sandbox, juin 2027 (début de période CP)
affiche un point orange sur le CP et le CPA de chaque collaborateur (Delphine : CP 16,25 → 42,5 = +26,25 j,
CPA 30 → 2,5 = −27,5 j) — c'est le transfert CPA → CP, que l'écran ne sait pas encore détailler. Piste de
correction (exposer report/transfert/bonus de `resolverCapitalOuvertureCp` en lignes dédiées, garder visible
l'écart validé/transmis) décrite dans Backlog.md, « Écart non expliqué : expliquer les mouvements de bascule ».
Décision de Vincent : laisser tel quel pour l'instant.


**Messages d'erreur des décisions sur une demande (08/10/2026)** : premier point restant du volet 1 du
chantier « Validation des fiches de paie ». « Refuser », « Annuler cette demande » et « Valider »
(`DetailCongePanel.tsx`) affichaient toujours un texte fixe, quelle que soit la cause de l'échec, et
`deciderDemande` (`demandes.repository.ts`) levait lui-même un message unique. Désormais
`messageErreurDecision` traduit la vraie cause (`PGRST116` : demande introuvable ou invisible pour cet
utilisateur, donc droit manquant ; `42501` : droit refusé ; réseau coupé ; autre) et le panneau affiche
`erreur.message` quand il existe (texte fixe en secours). **Limite connue** : l'update ne vérifie pas le
statut courant, donc une demande déjà décidée par quelqu'un d'autre est simplement ré-écrite, sans
erreur — impossible à signaler sans verrou côté base (Backlog « Verrouiller le statut des demandes »).
Vérifié sur le sandbox (compte manager de test, session locale, aucune écriture) : refuser/valider/
retirer un id inexistant renvoient le message « introuvable ou droit manquant » sur la vraie base ; les
cas droit refusé, réseau coupé et autre erreur ont été vérifiés avec un client simulé. L'affichage dans le
panneau n'a pas été observé en navigateur par l'agent. `tsc`/`eslint`/`prettier` clean.

**Export paie : fichier Excel, plus de CSV dans l'interface (08/10/2026)** : demande de Vincent après le
test des exports de juin à septembre sur Abeil. Le CSV (une ligne par type, dates toutes dans une cellule)
est remplacé par un **fichier Excel (.xlsx)** mis en forme — un CSV est du texte brut, sans taille de
police ni couleur ; le fichier d'exemple a été validé par Vincent.

- **Contenu** (`lib/exportPaieCsv.ts` → `construireRangeesSection`, partagé) : par section (période,
  rattrapage, annulés), tableau `Collaborateur · Type de congé · Congé · Total`, **une ligne par congé**
  (cellule « Dates – Durée », durée = part transmise pour un congé à cheval), nom écrit une fois par
  collaborateur, type et total une fois par groupe collaborateur+type, refusés et types sans jour exclus,
  vrai signe moins (U+2212) pour une correction. Bloc « Régularisations » conservé
  (`Collaborateur · Type · Date · Jours · Motif`).
- **Mise en forme** (`lib/exportPaieXlsx.ts`, bibliothèque `write-excel-file`, licence MIT, chargée au clic
  seulement) : titre 16 pt bleu marine, bandeau marine par section, en-têtes grisés, cellule de type colorée
  (couleurs du calendrier éclaircies), corrections en rouge, filet entre collaborateurs, largeurs réglées,
  grille masquée, paysage.
- **Écran** (`TransmissionsPaiePage.tsx`) : lien « Exporter (Excel) » ; **lien « Exporter (CSV) » supprimé**.
  La modale « Transmettre » propose **Excel (par défaut) ou « Ne pas télécharger »** : le fichier est préparé
  AVANT la transmission à partir des données affichées (une erreur de génération arrête tout avant l'action
  irréversible), puis téléchargé une fois `genererExportPaie` réussi. Avant cela, « Transmettre » ne produisait
  aucun fichier.
- **Code mort volontaire** : le générateur CSV (`genererCsvExportPaie`, branche `csv` de `preparerFichier`)
  n'est plus appelé par l'interface ; conservé pour l'instant (le module partage les lignes avec l'Excel).
- **Vérifié** : `tsc`/`eslint`/`prettier`/`npm run build` propres, fichier d'exemple généré et relu en
  aperçu, structure du .xlsx contrôlée (couleurs, largeurs, fusions, paysage). Clic réel sur « Transmettre »
  testé par Vincent sur le sandbox ; exports d'octobre de test annulés en base ensuite (sandbox seulement).
- **Point de vigilance** : `npm audit` signale 14 failles (surtout `next@16.2.10`), sans lien avec cette
  bibliothèque — voir Backlog « Mettre à jour Next.js ».
- **Erratum doc** : les mentions « acme » plus haut pour le banc d'essai du moteur et les 6 lignes
  `soldes_periode` de 2020-2025 concernent en fait le tenant **Abeil (sandbox)** (`c52b18b8…`), pas acme.

**« Vérifier les fiches de paie » : colonnes Acq. et Conso à la place de « Mvt » (08/10/2026)** : demande de
Vincent après le test des exports de juin à septembre sur Abeil. Dans `CardSoldeCollaborateur`
(`VerifierFichesPaiePage2.tsx`), la colonne « Mvt » (variation nette) est remplacée par deux colonnes
**Acq.** (acquisition du mois, `categorie.acquisition`, toujours 0 pour le CP) et **Conso** (jours
transmis sur l'export, `categorie.mouvement`, affichés avec leur signe, « -1,5 j »), de sorte que la ligne se
lise comme une addition : précédent + acq. + conso = solde du mois. Ordre des colonnes : type · précédent (ou
« Initial » au premier mois) · Acq. · Conso · mois · En paie. Les types sans solde (CSS/CE/RÉCUP/EVT_FAM)
affichent « – » en précédent et en acquis, leur total en conso. Le point orange « Écart non expliqué »
suit désormais la pastille du solde du mois.
- **Largeurs** (grille `GRILLE_CARD`) : nom 150 → 140 px, type 72 → 56, précédent 70, Acq. 56, Conso 64,
  mois 70, « En paie » 112 → 88 : ≈ 544 px au total, contre 559 avant la colonne en plus. Popin des
  événements `w-72` (288 px) → **245 px** (-15 %). Les autres réglages envisagés (panneau de détail plus
  étroit, repli sous la card en dessous de 1 280 px, « En paie » masqué quand un panneau est ouvert) ont été
  **refusés** par Vincent.
- **Essai de hiérarchie visuelle** : mois précédent et mois en cours en gras (en-têtes et valeurs), Acq. et
  Conso en poids moyen. Peut être renforcé ou annulé.
- **Colonne « En paie »** : état de l'export entier (`exports_paie.pris_en_compte`), identique sur toutes
  les lignes ; redondante avec la liste des périodes (« Vérifié le ») et le bandeau du bas. Suppression
  proposée (+88 px de marge), **non retenue pour l'instant** (« on s'arrête là sur ce point »).
- `tsc`/`eslint`/`prettier` clean, écran non vérifié en navigateur par l'agent (pas de session).

**Flux Proton : « Repos Abeil » et après-midi à 12h00 (08/10/2026)** : demande de Vincent (« on va unifier »).
Dans le flux ICS (`app/api/flux-calendrier/[token]/route.ts`, `lib/calendrier/ics.ts`) : (1) toute demi-journée
imposée (matin ou après-midi) a désormais pour titre **« Repos Abeil »** (avant : « Demi-journée imposée
(après-midi) ») ; (2) `DEBUT_APRES_MIDI` passe de 13h00 à **12h00** pour **toute** demi-journée d'après-midi,
congés des collaborateurs compris (fin à 18h00 conservée, matin 08h00-12h00 inchangé). Le début d'une
après-midi et la fin d'une matinée coïncident donc à midi. Vérifié sur un flux d'exemple (génération hors
navigateur) : `SUMMARY:Repos Abeil`, `DTSTART:…T120000`/`DTEND:…T180000`, congé du 20/08 après-midi au 21/08
`DTSTART:20260820T120000`. `tsc`/`eslint`/`prettier` clean. Proton rafraîchit son flux à son rythme (souvent
plusieurs heures) : les évènements déjà reçus se mettent à jour d'eux-mêmes. Le reste de l'app garde son
libellé « Demi-journée imposée » jusqu'à l'item « Uniformiser Repos Abeil ».

**Uniformisation de « Repos Abeil » dans l'app (08/10/2026)** : suite du renommage du flux Proton, demande de
Vincent. Option 1 retenue (libellé unique écrit dans le code, pour tous les tenants ; option 2, libellé par
tenant, notée en V2 du Backlog). Nouveau `lib/libellesClient.ts` : `LIBELLE_DJI = "Repos Abeil"` et
`LIBELLE_DJI_COURT = "RA"`. La demi-journée imposée (code « DJI », table `demi_journees_imposees`
inchangés) s'affiche désormais :
- **« Repos Abeil »** : libellé du type DJI (`TypeBadge.tsx`), légende de `CalendrierGlobal.tsx`, titres de
  `parametrer/CalendrierPage.tsx` et `parametrer/CongesRttPage.tsx`, messages d'erreur de
  `calendrier.repository.ts`, titre de l'évènement du flux Proton (`route.ts`).
- **« RA »** : texte court de la pastille ronde (`LABEL_COURT` de `TypeBadge.tsx`).
- **Légende par typologie** (`compterTypologies.ts`, Accueil et `/suivre/calendrier`) : les DJI ne sont plus
  fusionnées dans « C. imposés », une entrée « Repos Abeil » séparée (0,5 j par DJI) — la puce garde la couleur
  du CPI (même couleur `--color-dji`, décision du 07/09).
- **Détail d'un jour** (`DetailJourCommunPanel.tsx`) et **bulle au clic** (`SnippetJourCalendrier.tsx`) : une DJI
  affiche le code DJI / titre « Repos Abeil » au lieu de « CI / Congé imposé ».
- **Non modifié** : la carte `ProchainsJoursOffCard` (désactivée sur l'Accueil par `AFFICHER_PROCHAINS_JOURS_OFF
  = false`, mais toujours utilisée 3 fois dans Paramétrer > Calendrier avec `separerCpiDji`) ; quelques codes « DJI »
  en dur dans cette carte et dans la modale de pose d'un jour imposé (`Mode = "CPI" | "DJI"`). **La FAQ d'Abeil**
  (question 4, « CPI/DJI ») reste à réécrire, voir Backlog.
`tsc`/`eslint`/`prettier` clean, écrans non vérifiés en navigateur par l'agent (pas de session).

**Abeil : règles d'ancienneté, FAQ et intitulés (08/10/2026)** : suite d'une session de relecture de la FAQ avec
Vincent. Modifications de **données** (production, tenant Abeil) et un changement de libellé :
- **Règles d'ancienneté** (`regles_anciennete`) : un seul palier existait (5 ans → +1 j). Ajout de **10 ans → +2 j**
  et **15 ans → +3 j** (règle d'Abeil : « tous les 5 ans un jour de CP en plus », supplément **annuel
  permanent**). Rien au-delà de 15 ans (le plus ancien a 13,8 ans). Mode d'attribution déjà en place :
  `jour_anniversaire` depuis le 01/06/2026. Impact : Rémy Randoing (12 ans) et Florent Touchet (10 ans)
  passent de +1 à +2 j à la prochaine période ; soldes affichés aujourd'hui inchangés (période pilotée par les
  soldes initiaux).
- **Vérifié sur le vrai moteur** (banc d'essai Node, lecture seule) : chaque ligne de règle est un **total** à ce
  niveau, le moteur retient la plus favorable atteinte (`bonusAnciennete`, `Math.max`, pas de cumul) — à 10 ans pile
  (Malloire au 04/09/2027) : 2 j, pas 3 ; 6 ans : 1 j ; 9 ans : 1 j ; 12-13 ans : 2 j. Le bonus est attribué à
  **chaque** anniversaire (annuel et permanent). Un « 2ᵉ jour à 10 ans » n'existe que parce que la ligne
  « 10 ans → 2 » a été saisie.
- **Intitulé des règles** (`CongesRttPage.tsx`) : « N jour(s) de CP supplémentaire(s) **à X ans** » au lieu de « tous
  les X ans » (formulaire et liste) ; texte d'aide complété : « accordés chaque année… chaque règle donne le total
  accordé à partir de cette ancienneté : elle remplace la précédente, elle ne s'y ajoute pas ».
- **FAQ du vrai Abeil** (`faqs`) : question n°2 réécrite (« À quel moment je prends mes congés d'été ? » — semaine
  du 15 août + deux autres semaines avant ou après, à saisir comme congés dans Apidays) ; question n°3
  (« Les jours d'ancienneté… » — +1 j/an dès 5 ans, +2 dès 10, +3 dès 15, ajoutés le jour de l'anniversaire du début de
  contrat). Restent à réécrire : n°1 (solde théorique/réel) et n°4 (jours imposés, à passer à « Repos Abeil »).
`tsc`/`eslint`/`prettier` clean pour le libellé ; écran non vérifié en navigateur par l'agent.

**Audit du moteur de solde : le bonus d'ancienneté manque dans une période pilotée par un solde initial (08/10/2026)** :
signalé par Vincent (Rémy Randoing, 12 ans d'ancienneté, anniversaire le 01/09, « je ne vois pas de jours supp »). Cause :
`resolverCapitalOuvertureCp`, branche `gouvernePar: "solde_initial"`, renvoie `bonus: 0` — le moteur prend le solde
initial tel quel et saute report, transfert CPA et bonus ; or un anniversaire survenu APRÈS la date du solde est un
événement nouveau que le chiffre saisi ne peut pas contenir. Les deux fonctionnalités (solde initial du 21/08, bonus et
ses modes d'attribution du 10-18/09) ont été construites séparément et jamais testées ensemble ; la saisie des soldes
initiaux d'Abeil (23/09) a rendu le cas réel pour tous. **Pas de correction de code à ce stade** (entrée Backlog,
priorité haute, échéance 01/06/2027). **Audit** : calcul indépendant des règles (`scripts/moteur-solde/oracle.mjs`)
comparé à `fetchSoldes` sur les 10 collaborateurs d'Abeil avec solde × 6 dates × CP/RTT/CPA : 27 écarts, tous sur le
CP et tous des jours d'ancienneté (Randoing −2 j, Malloire −1, Lozac'h −1 aujourd'hui ; Dubosclard −1, Touchet −2,
Fontaine −1 à venir) ; RTT et CPA concordent partout, bascule du 01/06/2027 comprise. L'écart se propage au report de la
bascule. Deux risques latents repérés en lisant le code (consommation du report non bornée à la date du solde initial ;
bonus non proratisé au temps partiel) — Backlog. **Nouvel outil** `scripts/moteur-solde/` (README inclus) : exécute le moteur
hors navigateur, en lecture seule (écritures de gel neutralisées), via un lien de connexion généré pour un manager du
tenant (rien n'est envoyé), et affiche tout écart moteur ≠ calcul indépendant. N'est ni compilé ni exécuté par
l'application (vérifié : `tsc`, `eslint` sur tout le projet propres, aucune référence dans les configurations).

**Bonus d'ancienneté crédité dans une période pilotée par un solde initial (14/10/2026)** : correction du défaut trouvé
par l'audit du 08/10 (voir plus haut). Dans `resolverCapitalOuvertureCp` (`lib/data/soldes.repository.ts`), la branche
`gouvernePar: "solde_initial"` calcule désormais le bonus d'ancienneté au lieu de renvoyer `bonus: 0` : modes « événement »
seulement (`jour_anniversaire`, `debut_mois_anniversaire`, `mois_suivant_anniversaire` ; en mode `periode_suivante` le
bonus est considéré déjà inclus dans le chiffre saisi, qui est le capital d'ouverture), compté **à partir de sa date d'effet**
et seulement si celle-ci est postérieure ou égale à `soldeInitial.dateReference` (le solde initial est le solde constaté
AVANT cette date), montant selon l'ancienneté à cette date (paliers de Paramétrer > Congés & RTT, le plus favorable atteint,
sans cumul), jamais d'évènement à 0 j. Le bonus entre dans `total` — donc dans le report de la bascule du 01/06/2027 — et reste
affiché à part, à sa date, par `fetchHistoriqueCp` (« Jour supp. anniversaire <mois> »). Les périodes figées n'étaient pas
concernées (aucune chez Abeil).
- **Vérifié** : `scripts/moteur-solde` (calcul indépendant) — **0 écart** sur 10 collaborateurs × 6 dates × CP/RTT/CPA (27 écarts
  avant) ; Delphine Dubosclard : 8,5 j le 10/04/2027, 9,5 j le 11/04/2027 avec « Jour supp. anniversaire avril 2027 : +1 j ».
  `eslint`/`prettier` clean ; `tsc` ne signale que `.next/dev/types/validator.ts` (fichier généré par le serveur local en cours,
  sans rapport avec le code).
- **Soldes initiaux ajustés dans la foulée, à la demande de Vincent**, pour éviter un double comptage (les soldes saisis par Delphine
  incluaient déjà le jour d'ancienneté du 01/09 ou du 04/09) : Rémy Randoing CP 27 → **25 j**, Anthony Malloire CP 29 → **28 j**. Léna
  Lozac'h inchangée (28 j). Capital CP inchangé pour eux (25 + 2 pour Rémy, 28 + 1 pour Anthony). **Retour de Delphine reçu et validé par
  Vincent le 14/10/2026** : situation confirmée, rien d'autre à corriger sur ces trois soldes.
- **Restent ouverts** (Backlog) : (B) le report soustrait les congés de TOUTE la période précédente (erroné pour un solde initial
  daté en milieu de période) ; (D) bonus non proratisé au temps partiel.

**Mise à jour de Next.js 16.2.10 → 16.4.0 (14/10/2026, fusionnée dans `main` après validation des parcours)** :
traite l'entrée Backlog « Mettre à jour Next.js » (failles signalées par `npm audit`, découvertes en installant
`write-excel-file`). `next` et `eslint-config-next` passent en version exacte 16.4.0 (`package.json`, `package-lock.json` ;
React 19.2.4 inchangé, compatible). **Avant** : 14 failles (1 critique : exécution de code à distance, 12 hautes). **Après** :
10 failles (0 critique) ; `next`, `sharp` et `postcss` ne sont plus listés. Restent des outils de développement
(`eslint-config-next`/`fast-glob`/`micromatch`/`braces`, `js-yaml`, `browserslist`, `brace-expansion`, `source-map-js`,
`baseline-browser-mapping`) : 5 se corrigent par `npm audit fix` (non breaking), les 5 autres dépendent d'`eslint-config-next`
(l'outil propose de redescendre en v14, refusé).
- **Notes de version lues** (16.3.0 et 16.4.0) : pas de breaking change annoncé ; changements à surveiller sans effet ici :
  aucune configuration `next.config.ts`, `moduleResolution: bundler`, pas de runtime Edge, pas de `next/image`, pas de
  `ImageResponse`, pas de `unstable_*`, `proxy.ts` déjà au nouveau nom. Comportements nouveaux par défaut : strict route
  matching, cache de build Turbopack, `validateRSCRequestHeaders`, une Server Action inconnue renvoie une erreur côté client.
- **Vérifié** : `tsc`, `eslint`, `npm run build` complets propres ; application lancée en mode production (`next start`) et
  testée hors connexion : `/` et pages protégées → 307 vers `/connexion?next=…` (proxy intact), `/connexion` 200,
  `manifest.webmanifest`/`icon.svg`/`apple-icon.png` 200, flux Proton avec jeton invalide 404, cron sans secret 401,
  `/_next/image` refuse un SVG (400, voulu). **Parcours connectés vérifiés ensuite en local sur le build de production** (tenant sandbox, comptes de test, aucun e-mail envoyé) : connexion avec mot de passe et déconnexion (Server Actions), pose d'un congé par un salarié, validation par un manager (statut et journal des décisions), transmission paie avec téléchargement de l'Excel, modification d'une règle d'ancienneté, pages Suivre et Paramétrer ; aucune erreur console. Données de test supprimées ensuite (demande, export d'octobre, règle restaurée, mot de passe temporaire neutralisé).

**Suivre les demandes : export Excel en vue Liste, bouton retiré du Kanban (22/10/2026)** : demandes de Vincent.
- Le bouton « Exporter » (qui lançait `window.print()`, impression PDF) n'est plus affiché en vue **Kanban** ; en vue **Liste** il
  télécharge un **fichier Excel** `demandes-conges_AAAA-MM-JJ.xlsx` (icône tableur à la place de l'imprimante).
- Contenu (`lib/exportDemandesXlsx.ts`, module sans React, `write-excel-file` chargée au clic, même charte que l'export paie
  dont il réutilise couleurs et `eclaircir`/`COULEUR_TYPE`, désormais exportés par `lib/exportPaieXlsx.ts`) : une ligne par demande de
  la liste affichée (filtres actifs, même tri) — Collaborateur, Type, Dates (précision « début après-midi » / « fin matin »), Durée,
  Statut (coloré : validé vert, en attente jaune, refusé rouge, annulé gris), Posé le, Décidé le, Décidé par, Message du
  collaborateur, Commentaire du manager ; en-tête : titre, date d'export, nombre de demandes, rappel des filtres.
  Construit dans `exporterExcel` de `SuivreDemandesPage.tsx`. `tsc`/`eslint`/`prettier` clean ; fichier d'exemple généré et relu en
  aperçu ; bouton non cliqué en navigateur par l'agent.

**Données Abeil : validations réattribuées à Olivier Mayol (22/10/2026)** : le compte manager sans solde « Olivier Mayol »
(`vincentmayol+abeil-olivier@gmail.com`), qui servait de validateur fictif depuis le test des exports, a été renommé « Vincent Mayol » ;
le vrai manager Olivier MAYOL (`olivier.mayol@abeil-bretagne.fr`, créé le 22/10) devient le validateur historique. **Réattribué en base
(Abeil seulement, hors code)** : `demandes_conges.validateur_id` (43 lignes) et `decisions_demande.decide_par` (34 lignes) ; aucune autre
table ne référençait l'ancien compte (exports, régularisations, soldes initiaux, gels : 0). Toutes ces décisions datent d'avant le 24/09
(données saisies après coup). **Évalué avant d'agir** : aucun déclencheur en base, aucune règle de sécurité dépendante du validateur, les
soldes ne lisent pas `decide_par`. **Vérifié après** : comptes 43/34 chez Olivier, 0 chez l'ancien compte dans 12 colonnes, identifiants
identiques à la sauvegarde, outil `scripts/moteur-solde` à **0 écart**. Sauvegarde des lignes modifiées dans un fichier local de la
session (non versionné) : retour arrière possible tant qu'elle existe.

**Saisie à la main de congés Abeil, octobre à décembre 2026 (22/10/2026)** : 16 congés insérés pour 9 collaborateurs à partir de la
liste de Vincent, validés par **Olivier Mayol** (le vrai manager, `olivier.mayol@abeil-bretagne.fr`), avec leur entrée dans le journal des
décisions. Données seules, aucun changement de code. Même méthode qu'aux sessions précédentes (liste → simulation → « oui insère » →
insertion → relecture), avec deux ajouts :
- **Dates « posé le » / « validé le » plafonnées à aujourd'hui** (jamais dans le futur) pour les congés proches ou à venir ; règle d'origine
  conservée sinon (posé 5 à 25 jours ouvrés avant le début, jamais avant le 01/06/2026, validé 1 à 4 jours ouvrés après).
- **Contrôle de solde dans la simulation** : calcul indépendant (`scripts/moteur-solde/oracle.mjs`) des soldes avant/après au jour du
  dernier congé de chaque collaborateur, avec avertissement si un solde passe en négatif (ce qui avait obligé à convertir des CP de
  Caillat en CPA lors d'une saisie précédente). Aucun solde négatif cette fois.
- **Contrôle d'écart** entre le nombre de jours annoncé et celui décompté par l'app : Touchet du 21 au 23/10 annoncé 1,5 j, l'app décompte
  2,5 j (vendredi 23 après-midi = Repos Abeil) ; Vincent confirme 2,5 j (erreur de la liste).
- Contenu : Caillat 2 CPA (26-27/10) ; Fontaine 0,5 CP (09/10 matin) et 0,5 CSS (20/11 matin) ; Lozac'h 0,5 CP (09/10 matin) ; Penfornis 4 CP
  (28/10-02/11) et 2 CPA (03-04/11) ; Randoing 4 × 0,5 CSS (23/10, 06/11, 20/11, 04/12, matins) ; Touchet 2,5 CP (21-23/10) ; Dubosclard 0,5 RTT
  (20/11 matin) et 1 RTT (25/11) ; Malloire 1 CP (02/11) et 3,5 CP (05-10/11) ; Pettier 2 CP (09-10/11).
- **Vérifié après insertion** : 59 demandes au total (43 + 16), 50 entrées de journal (34 + 16) toutes validées par Olivier, aucune date de
  pose ou de décision dans le futur, `scripts/moteur-solde` à **0 écart** (10 collaborateurs × 4 dates × CP/RTT/CPA). Soldes théoriques après
  saisie : Penfornis CP 0 (CPA 8,4), Caillat CPA 2,82, Touchet CP 4,5, Malloire CP 13,5, Pettier CP 12, Fontaine CP 15, Lozac'h CP 11,
  Dubosclard RTT 0,5. L'outil de saisie reste dans le dossier de travail de la session (non versionné, il utilise la clé de service).

**Feedback : formulaire du pied de page et page manager (22/10/2026)** : demande de Vincent (« On s'améliore, faites-nous part de vos
remarques, questions ; formulaire nom-prénom + commentaire, intégré au pied de page, et une interface accessible aux managers,
niveau 1 : feedback ») pour le lancement d'Apidays auprès des collaborateurs d'Abeil (2 novembre 2026). Choix validés : accessible aux
personnes **connectées uniquement** (pas de lien public), interface manager en **liste simple, lecture seule**.
- **Base** (`supabase/schema.sql`, table `feedbacks`, exécutée par Vincent dans Supabase le 22/10/2026) : `id`, `entreprise_id` (défaut
  `my_entreprise_id()`), `utilisateur_id` (défaut `my_utilisateur_id()`), `nom` (1-120 car.), `commentaire` (1-2000 car.), `created_at`.
  RLS : un utilisateur **insère** uniquement avec son propre `utilisateur_id` et son tenant ; **seuls manager/admin du tenant lisent** ;
  `grant select, insert … to authenticated`. Aucune modification ni suppression côté application.
- **Formulaire** : lien **« Votre avis compte »** (jaune de la charte `brand-accent`, 14 px semi-gras) ajouté au pied de page
  (`components/layout/Footer.tsx` → `components/feedback/FeedbackLien.tsx`), fenêtre du même titre, « Nom - prénom » pré-rempli depuis le profil (modifiable), « Mon message / ma remarque » avec compteur, confirmation après envoi.
  Dépôt : `lib/data/feedbacks.repository.ts` (`envoyerFeedback`, `fetchFeedbacks`) ; type `Feedback` dans `lib/types.ts`.
- **Page manager** : route `/feedback` (`components/feedback/FeedbackListePage.tsx`), entrée **« Feedback » de niveau 1** dans le header pour
  manager/admin (`niveau1.ts`, onglet unique `FEEDBACK_TABS` dans `tabs.ts`), route protégée par `proxy.ts` (`PREFIXES_MANAGER_ADMIN`) : un
  collaborateur qui l'ouvre est renvoyé à l'accueil.
- **Vérifié** (Chrome automatisé, sandbox, données de test supprimées ensuite) : envoi par un collaborateur via l'interface, message en base
  (tenant `abeil-sandbox`, `utilisateur_id` renseigné), visible par le manager avec le compteur ; un collaborateur **ne lit aucun feedback** (0
  ligne), **ne peut pas écrire au nom d'un autre** (refus RLS), nom vide refusé ; menu sans « Feedback » pour un collaborateur.
  `tsc`/`eslint`/`prettier`/`npm run build` propres.
- **Guide de prise en main (PDF, hors dépôt)** : légende réduite à 5 couleurs (bleu CP, vert RTT, bleu foncé Repos Abeil, bleu-gris clair
  congés en acquisition, jaune fériés), contact Delphine, encart « On s'améliore ! » annonçant le lien Feedback.
- **Rester anonyme (22/10/2026)** : case « Je préfère rester anonyme » sous « Nom - prénom » ; cochée, le champ nom est grisé et le message
  est enregistré avec `utilisateur_id` **null** et `nom` = « Anonyme » (aucune trace de l'auteur en base, seul le tenant reste renseigné).
  La politique d'insertion RLS accepte `utilisateur_id = my_utilisateur_id() OR utilisateur_id IS NULL` (SQL exécuté dans Supabase le
  22/10/2026, voir `schema.sql`).
- **Habillage de la fenêtre** : titre « Votre avis compte » à gauche (sans badge) avec croix, **fond jaune de la FAQ** (nouvelle option
  `surface="faq"` du `Modal`, `#FDF7D9` = `#FCEFB3` à 50 % sur blanc ; `surface="app"` gris également disponible, défaut inchangé pour les
  autres modales), texte d'introduction posé sur ce fond (« Apidays est en amélioration continue. » en semi-gras, puis l'invitation à
  faire part de remarques, questions, bugs ou suggestions), formulaire sur **carte blanche**. Champ « Mon message / ma remarque » limité à
  **1000 caractères** côté application (la base accepte jusqu'à 2000). Lien du pied de page « Votre avis compte » en jaune `brand-accent`.
- **Kit de lancement rangé dans le dépôt** (22/10/2026) : `docs/lancement/` (guide PDF, QR code PNG/SVG vers `https://apidays-seven.vercel.app`, README).
- **Test final (sandbox, Chrome automatisé, données supprimées ensuite)** : envoi anonyme et nominatif OK, base conforme, manager voit les
  deux, collaborateur ne lit rien et ne peut pas écrire au nom d'un autre, `/feedback` renvoie un collaborateur à l'accueil, rendu mobile
  (390 px) et bureau vérifiés, `tsc`/`eslint`/`prettier`/`build` propres.
- **Correctif associé** : `HeaderBar.tsx` n'affiche plus aucune entrée de niveau 1 tant que le profil charge (flash « Poser » seul
  visible quand Supabase était lent, y compris pour un manager sans solde).
- **Pistes non faites** : statut « traité », compteur de messages non lus, notification e-mail à la réception.

**Historique du collaborateur : export Excel au lieu du PDF (22/10/2026)** : le bouton « Exporter » de `/historique` (Poser > Historique)
imprimait la page (PDF) ; il télécharge maintenant un fichier Excel `historique-conges_AAAA-MM-JJ.xlsx` de la liste **affichée** (filtres type /
statut / période respectés, rappelés en en-tête), icône tableur comme sur Suivre les demandes. Même générateur que « Suivre les demandes »
(`lib/exportDemandesXlsx.ts`, factorisé : `ligneDemandeXlsx` partagé, options `titre` et `avecCollaborateur`) ; ici **sans colonne
« Collaborateur »** (toutes les lignes sont celles de la personne), titre « Historique des congés — Prénom Nom ». Test sur le sandbox
(Chrome automatisé, vrai téléchargement) : fichier généré pour un collaborateur (20 demandes, sans la colonne Collaborateur) ; l'export de Suivre
les demandes reste correct (66 demandes, colonne Collaborateur présente). `tsc`/`eslint`/`prettier` propres. Les classes `print:` restantes sur
la page Historique ne servent plus (reliquat de l'impression, laissées en place).

**Pied de page : « Mentions légales » masqué (22/10/2026)** : la page `/mentions-legales` n'étant pas rédigée (placeholder, voir Backlog), le lien
est mis **en commentaire** dans `components/layout/Footer.tsx` (import `Link` compris) — le pied de page n'affiche plus que « © année Citizen D » et
« Votre avis compte ». À réactiver (décommenter les deux blocs) une fois le contenu juridique fourni par Citizen D ; la route reste accessible par
son adresse.

**Next.js 16.4.0 → 16.4.5 (06/11/2026, faille de sécurité publiée)** : lancé via `next upgrade --agent=security`, mise à jour de même version majeure
(pas de codemod). `next` et `eslint-config-next` passent à `16.4.5` (versions exactes), `experimental.agentUpgrade: "security"` ajouté à
`next.config.ts`. Préparé dans un worktree séparé (branche `maj-nextjs-16-4-5`), puis **fusionné dans `main` et poussé sur `origin` le 06/11/2026**
(`df0ebb1`) ; worktree et branche supprimés. Vérifié : `tsc`, `eslint`, `prettier`, `npm run build` propres ; serveur de production démarré
(`/connexion` répond 200, routes protégées redirigées en 307 sans session) ; **parcours complet en local sur le sandbox**, collaborateur (accueil,
soldes, calendrier, popin « Poser un congé », Historique + export Excel, accès `/suivre` refusé, feedback anonyme) et manager (calendrier des
absences, demandes, soldes, transmissions paie, Paramétrer, page Feedback), sans erreur console ni serveur. Non testé : validation d'une demande de
bout en bout et génération d'une transmission paie (écritures en base). `/connexion` de production répond 200 après le push ; **contrôle connecté en
production à faire par Vincent** une fois le déploiement Vercel terminé. Vérification des PR ouvertes impossible (`gh` non authentifié).
- **À surveiller** : avec 16.4.5, `next dev` réécrit `AGENTS.md` (titre abaissé d'un niveau, deux phrases ajoutées par Next.js) ; modification
  laissée de côté, à valider ou refuser par Vincent si elle apparaît dans le dossier de travail.
- **Règle de test rappelée par Vincent (06/11/2026)** : tests uniquement sur le tenant `abeil-sandbox`, jamais de lecture ni d'écriture du tenant
  `abeil` (même base Supabase que le sandbox) ; requêtes de contrôle toujours filtrées par tenant.

**RTT : acquisition du dernier mois de la période comptée dès le 1er du mois (23/11/2026, à valider avec Delphine avant commit)** : cas de Lucie (2,5 j au
23/11, veut poser 3 j en décembre). L'acquisition RTT d'un mois est créditée le 1er du mois suivant ; celle de décembre tombait donc au 1er janvier,
dans la nouvelle période, sans report RTT : 11 mois seulement au 31/12, **0,25 j perdu par collaborateur et par an**, pose bloquée au-delà de 2,75 j.
**Décision de Vincent (option A, RTT uniquement — ni CP ni CPA)** : dans le dernier mois de la période RTT (décembre pour une année civile),
l'acquisition de ce mois est comptée dès le 1er (`moisAcquisRtt`, `lib/data/soldes.repository.ts`, plafonné à 12), aux trois endroits où le RTT est
calculé : solde affiché (`fetchSoldes`), solde projeté à la pose (`fetchSoldeAnticipe`, utilisé par la fenêtre « Poser un congé ») et historique du
solde (`fetchHistoriqueRtt`). Les autres mois ne changent pas. Effet visible : au 1er décembre le solde RTT monte d'un coup de 2 acquisitions (novembre
et décembre, +0,5 j à temps plein).
- **Vérifié sur le sandbox** (jamais sur Abeil) : banc d'essai (`scripts/moteur-solde`, oracle mis à jour avec la même règle) — écart moteur/oracle RTT
  nul en décembre pour Olivier, Delphine et Vincent (avant : −0,25) ; `Salarie Test` (80 %) garde un écart de −0,20 déjà présent en novembre, sans
  rapport (l'oracle suppose un temps plein). Solde projeté RTT d'Olivier : 30/11 = 0,75, 01/12 = **1,25** (avant 1,00), 31/12 = 1,25, 05/01/2027 = 0
  (nouvelle période) ; CPA inchangé. **Fenêtre de pose vérifiée en navigateur** : « À la date de la demande » = 1,25 j pour une demande RTT en
  décembre (21→22/12, 23→24/12, 28→30/12, 30→31/12), 0,75 j pour une demande finissant fin novembre ; le bouton reste désactivé si le solde « après » est négatif.
- **Banc d'essai** : `comparer-abeil.mjs` lit maintenant le tenant `TENANT` (défaut `abeil-sandbox`) et refuse `abeil` sans `AUTORISER_ABEIL=1`
  (règle du 06/11/2026).
- **« Vérifier les fiches de paie » (23/11/2026)** : cet écran ajoute à part l'acquisition du mois aux deux photos de fin de mois
  (`fetchAcquisitionsDuMois`), parce que le moteur ne la comptait pas encore. Avec la nouvelle règle, décembre aurait été compté **deux fois**
  (vérifié sur le sandbox : moisEnCours +0,25 et « écart non expliqué » de 0,25 pour chaque collaborateur). Corrigé : `fetchAcquisitionsDuMois`
  renvoie `rttDejaDansSolde` et `fetchComparaisonSoldes` n'ajoute plus l'acquisition quand le moteur l'a déjà comptée (la colonne « Acquisition »
  affiche toujours 0,25). **Vérifié** sur novembre, décembre 2026 et janvier 2027 (sandbox) : résultats **identiques à ceux d'avant toute
  modification**, pour tous les collaborateurs. Janvier 2027 affiche déjà, avant comme après, un « écart non expliqué » (RTT qui repart à zéro avec
  l'année civile, sans report) : faux positif de bascule, même nature que celui déjà au Backlog pour juin 2027 — non lié à cette modification.
- **Faux positif RTT de janvier corrigé (23/11/2026)** : le RTT n'a pas de report, son compteur repart de zéro à chaque nouvelle période ; l'écran
  comparait pourtant le solde de fin décembre à celui de fin janvier (écart non expliqué −1,25 j pour Olivier). `rttNouvellePeriodeEntre`
  (`soldes.repository.ts`, fondée sur la règle RTT paramétrée) détecte le changement d'année RTT ; `fetchComparaisonSoldes` prend alors **0** comme
  solde de départ RTT (sauf premier mois suivi, déjà ancré sur le solde initial). La colonne « Précédent » affiche donc 0 en janvier, comme la fiche
  de paie ; le reliquat perdu reste lisible sur l'export de décembre. **Vérifié sur le sandbox**, 6 mois comparés avant/après (oct. 2026 → juin
  2027, 4 collaborateurs) : seul janvier change, écart RTT 0 pour tous. CP et CPA non touchés (le faux positif de juin reste au Backlog).
- **Reste à trancher** : accord de Delphine (avance de 0,25 j), cas d'un contrat qui se termine en décembre (le mois est compté comme les autres, via
  `moisLimite`).

**Poser autour de demandes existantes, et calendriers à deux demandes par jour (07/12/2026)**

_Signalements_ : (1) Delphine : RTT posé le 28/12 matin, impossible de poser un CP le 28/12 après-midi, le sélecteur de date restait inactif.
(2) Vincent, après une première correction : la demi-journée seule passait, mais pas un CP du 23/12 au 28/12 après-midi.

_Causes_ :
1. `jourDejaOccupe` (`PoserDemandeModal.tsx`) bloquait la journée **entière** dès qu'une demande ou un CPI la touchait.
2. La première correction (non commitée) interdisait à une période de traverser une demi-journée déjà demandée à ses bornes : trop restrictive.
3. **Défaut plus ancien, découvert en vérifiant** : un jour déjà demandé **au milieu** d'une période était déduit à l'écran mais **pas** à
   l'enregistrement (`calculerNbDemiJournees` ne soustrait que fériés, CPI et DJI — jamais les autres demandes, sur tout l'historique git de la
   fonction). Prouvé sur le sandbox : RTT le 16/12 puis CP 14→17/12 : écran **3 j**, enregistré **4 j** (16 décompté deux fois, donc aussi dans
   le solde et l'export paie). La règle du 18/08 (« la transparence prime sur le blocage ») n'avait été vérifiée qu'à l'écran ; le correctif
   serveur du même jour n'avait ajouté que DJI et CPI.

_Règle retenue par Vincent_ (« on va rester là-dessus ») :
- Une date n'est interdite comme début ou fin que si ses **deux** demi-journées sont prises (férié, CPI, DJI ou demande). Sur une borne à moitié
  prise, seule la demi-journée libre est proposée (sélecteur verrouillé, libellés « Matin » / « A. midi »).
- Une période qui passe par-dessus une demi-journée **déjà demandée** est **découpée** et envoyée en plusieurs demandes, annoncées à l'écran avant
  l'envoi (« Des jours sont déjà posés sur cette période. 2 demandes seront envoyées : … »). Même principe que le CP à cheval sur deux périodes.
- Fériés, CPI et DJI (Repos Abeil) **ne découpent pas** : l'enregistrement les déduit déjà, une seule demande comme avant.
- Sans chevauchement avec une demande, rien ne change.
- Écartée : une seule demande avec déduction à l'enregistrement — si la demande englobée est ensuite refusée ou annulée, le jour n'était plus compté
  nulle part.

_Implémentation_ :
- `lib/segmentsDemande.ts` (nouveau, module pur) : `contournerDemandes(plage, demandes, estImposee)` — découpe en suites de demi-journées libres, ignore
  les demandes refusées, annulées ou générées par un CPI, renvoie la plage inchangée sans chevauchement et `[]` si tout est déjà posé.
- `PoserDemandeModal.tsx` : `jourDejaOccupe` fondé sur les deux demi-journées ; `demiDebut`/`demiFin` **effectifs** dérivés de l'occupation (couvre
  une date pré-remplie depuis le calendrier avant chargement des demandes) ; `portions` (CP à cheval) puis `plagesEnvoi` ; envoi en boucle ;
  message « Tous les jours de cette période sont déjà posés » ; annonce du découpage.
- `DetailPeriodeConges.tsx` : `demiOccupeeSeule`, `deuxDemandesDuJour`.
- `DashboardPage.tsx` et `CalendrierCollaborateur.tsx` : un jour à deux demandes est coupé en deux (variante `partage` de `MiniCalendrier`, couleur et
  contour « en attente » propres à chaque moitié) ; le clic sur une moitié ouvre la demande correspondante ; la continuité avec une période voisine
  se juge entre l'après-midi d'un jour et le matin du suivant.
- `calculerNbDemiJournees`, le moteur de solde et l'export paie ne changent pas.

_Vérifications_ (sandbox uniquement, données de test supprimées) : 16 787 combinaisons tirées au sort, comparées à un calcul indépendant (0 échec) ;
10 cas réels dans le navigateur avec clic sur « Envoyer », notifications e-mail bloquées : le nombre enregistré est celui affiché. Avec RTT le 16
(journée), le 21 après-midi et le 28 matin déjà posés : 28 après-midi = 0,5 j ; 23→28 = 2,5 j en 2 demandes ; 28→30 = 2,5 j ; 23→29 = 3,5 j en 2 ;
21→23 = 2,5 j en 2 ; 17→21 = 2,5 j ; 14→17 = 3 j en 2. CP à cheval 28/05→02/06/2027 = 4 j en 2. Calendriers collaborateur et manager contrôlés
(clic gauche = RTT, droite = CP). `tsc`/`eslint`/`prettier`/`npm run build` propres.

_Limites connues_ (voir Backlog) : le manager reçoit autant de demandes et d'e-mails que de morceaux ; les chevauchements enregistrés **avant** ce
correctif ne sont pas recalculés — **recherche faite le 07/12/2026 chez Abeil, à la demande de Vincent, en lecture seule** (dates, types,
statuts, nombres de jours, calendrier, lignes de paie ; ni commentaires ni messages) : 87 demandes lues dont 84 actives, 10 collaborateurs,
**aucun chevauchement** entre demandes d'un même collaborateur et **aucun** nombre enregistré différent d'un recalcul avec le calendrier actuel
(détection contrôlée avec des cas fictifs en mémoire) : rien à corriger ; le serveur n'interdit toujours pas un chevauchement (contrôle dans le
formulaire seulement) ; si un envoi échoue au milieu d'un découpage, les premiers morceaux restent enregistrés ;
`PoserCongePourCollaborateurModal.tsx` (ouvert nulle part aujourd'hui) garde l'ancien comportement.

## À faire

Voir [Backlog.md](Backlog.md) — liste unique désormais (25/08/2026, cette section faisait doublon,
fusionnée dedans).
