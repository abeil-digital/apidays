import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CongeATransmettre,
  DemandeEquipe,
  DemiJournee,
  LigneExportPaie,
  NouvelleDemandeInput,
} from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { getTypeAbsenceId } from "@/lib/data/typesAbsences";
import {
  calculerNbDemiJournees,
  getUtilisateurId,
  mapDemandeEquipeDepuisDb,
  SELECT_DEMANDE_EQUIPE,
  TYPES_TRANSMISSIBLES_PAIE,
  type DemandeEquipeRow,
} from "@/lib/data/demandes.repository";
import {
  fetchAcquisitionsDuMois,
  fetchSoldes,
  geleAcquisitionsPourExport,
  rttNouvellePeriodeEntre,
} from "@/lib/data/soldes.repository";
import { fetchSoldeInitial, fetchUtilisateursAdmin } from "@/lib/data/utilisateurs.repository";
import { fetchEntrepriseCourante } from "@/lib/data/entreprise.repository";

/**
 * Repository "Transmissions paie" — transmission des congés vers la comptable
 * (`exports_paie`/`export_paie_lignes`, voir BASE-DE-DONNEES.md). Le statut
 * de transmission vit sur une ligne de ledger, pas sur `demandes_conges` :
 * une demande peut être transmise en plusieurs tranches (congé à cheval sur
 * deux périodes de paie, voir `genererExportPaie`).
 */

interface LigneExportPaieRow {
  jours_inclus: number;
}

interface DemandeAvecLignesRow extends DemandeEquipeRow {
  export_paie_lignes: LigneExportPaieRow[] | null;
}

function soldeTransmission(row: DemandeAvecLignesRow): number {
  return (row.export_paie_lignes ?? []).reduce((total, l) => total + Number(l.jours_inclus), 0);
}

/**
 * Demandes validées ou annulées (types `TYPES_TRANSMISSIBLES_PAIE`), avec
 * leur solde de transmission déjà calculé (`export_paie_lignes` embarqué) —
 * brique partagée par `fetchCongesATransmettre` (affichage) et
 * `genererExportPaie` (calcul des lignes à créer), aucun filtre de date : le
 * principe même de cet écran est de faire remonter aussi les congés d'une
 * période antérieure jamais transmis (voir discussion du 24/08/2026).
 */
async function fetchDemandesAvecSoldeTransmission(
  supabase: SupabaseClient,
): Promise<{ demande: DemandeEquipe; soldeTransmission: number }[]> {
  const { data, error } = await supabase
    .from("demandes_conges")
    .select(`${SELECT_DEMANDE_EQUIPE}, export_paie_lignes(jours_inclus)`)
    .in("statut", ["validee", "annulee"])
    .order("date_debut", { ascending: true });

  if (error) {
    throw new Error("Impossible de charger les congés validés/annulés.");
  }

  return ((data ?? []) as unknown as DemandeAvecLignesRow[])
    .map((row) => ({
      demande: mapDemandeEquipeDepuisDb(row),
      soldeTransmission: soldeTransmission(row),
    }))
    .filter(({ demande }) =>
      (TYPES_TRANSMISSIBLES_PAIE as readonly string[]).includes(demande.type),
    );
}

/**
 * Congés en attente pas encore dus (même règle que les validés/annulés,
 * `demande.debut <= periode.fin`, pas de borne basse) — corrigé le
 * 24/08/2026 : un chevauchement strict avec la période (`d.fin >= debut`)
 * faisait disparaître un congé en attente resté non tranché depuis un mois
 * largement passé (ex. posé le 16/07, jamais décidé) de tous les récaps,
 * validé ou pas — alors que c'est justement ce genre d'oubli que l'écran
 * doit faire remonter pour que Delphine le tranche avant transmission.
 */
async function fetchDemandesEnAttenteAvant(
  supabase: SupabaseClient,
  fin: string,
): Promise<DemandeEquipe[]> {
  const { data, error } = await supabase
    .from("demandes_conges")
    .select(SELECT_DEMANDE_EQUIPE)
    .eq("statut", "en_attente")
    .lte("date_debut", fin)
    .order("date_debut", { ascending: true });

  if (error) {
    throw new Error("Impossible de charger les congés en attente.");
  }

  return ((data ?? []) as unknown as DemandeEquipeRow[])
    .map(mapDemandeEquipeDepuisDb)
    .filter((d) => (TYPES_TRANSMISSIBLES_PAIE as readonly string[]).includes(d.type));
}

/**
 * Onglet "Quels congés transmettre" — trois catégories fusionnées côté
 * client (pas de filtre de date sur les validés/annulés, c'est tout
 * l'intérêt : un congé de juin jamais transmis doit remonter en août) :
 * - Validés dont il reste des jours à transmettre (`joursRestants > 0`).
 * - Annulés dont le solde de transmission n'a pas encore été corrigé
 *   (`joursRestants < 0` — ligne de correction à venir).
 * - En attente pas encore dues (backlog jamais tranché + anticipation).
 */
export async function fetchCongesATransmettre(periode: {
  debut: string;
  fin: string;
}): Promise<CongeATransmettre[]> {
  const supabase = createClient();

  const [avecSolde, enAttente] = await Promise.all([
    fetchDemandesAvecSoldeTransmission(supabase),
    fetchDemandesEnAttenteAvant(supabase, periode.fin),
  ]);

  const resultat: CongeATransmettre[] = [];

  for (const { demande, soldeTransmission: solde } of avecSolde) {
    // Un congé qui démarre après la fin de la période n'est pas encore dû —
    // il remontera à son tour (décision actée : le récap ne montre que la
    // période courante + le backlog jamais transmis, pas les congés déjà
    // validés pour un mois futur).
    if (demande.debut > periode.fin) continue;
    if (demande.statut === "validé") {
      const joursRestants = demande.nbDemiJournees / 2 - solde;
      if (joursRestants > 0) {
        resultat.push({ ...demande, joursRestants, joursDejaTransmis: solde });
      }
    } else if (demande.statut === "annulé" && solde > 0) {
      resultat.push({ ...demande, joursRestants: -solde, joursDejaTransmis: solde });
    }
  }

  for (const demande of enAttente) {
    resultat.push({ ...demande, joursRestants: demande.nbDemiJournees / 2, joursDejaTransmis: 0 });
  }

  return resultat.sort((a, b) => a.debut.localeCompare(b.debut));
}

function finDuMoisCalendaire(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  const fin = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  return fin.toISOString().slice(0, 10);
}

function lendemain(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Répartit les jours d'une demande par mois calendaire (= période de paie,
 * voir `lib/periodePaie.ts`) qu'elle traverse — pour le bandeau "Congé à
 * cheval" de `DetailCongePanel` (29/08/2026), qui doit toujours pouvoir
 * afficher "N j en [mois]" pour chaque tranche, que la demande ait déjà été
 * transmise ou non (contrairement à `joursDansPeriode`/
 * `calculerJoursATransmettreMaintenant` ci-dessous, pensés uniquement pour
 * la tranche "à transmettre maintenant" d'une période donnée). Un aller-
 * retour Supabase par mois traversé (fériés/CPI/DJI de ce seul mois) — les
 * demandes à cheval sur plus de deux mois restent exceptionnelles, pas
 * d'optimisation en un seul appel ici.
 */
export async function repartitionParMoisCalendaire(demande: {
  debut: string;
  fin: string;
  demiDebut: DemiJournee;
  demiFin: DemiJournee;
}): Promise<{ mois: string; jours: number }[]> {
  const supabase = createClient();
  const segments: { mois: string; jours: number }[] = [];
  let curseur = demande.debut;

  while (curseur <= demande.fin) {
    const finSegment = Math.min(
      new Date(`${finDuMoisCalendaire(curseur)}T00:00:00Z`).getTime(),
      new Date(`${demande.fin}T00:00:00Z`).getTime(),
    );
    const finSegmentIso = new Date(finSegment).toISOString().slice(0, 10);
    const demiDebutSegment = curseur === demande.debut ? demande.demiDebut : "matin";
    const demiFinSegment = finSegmentIso === demande.fin ? demande.demiFin : "apres_midi";
    const demiJournees = await calculerNbDemiJournees(
      supabase,
      curseur,
      finSegmentIso,
      demiDebutSegment,
      demiFinSegment,
    );
    segments.push({ mois: curseur.slice(0, 7), jours: demiJournees / 2 });
    curseur = lendemain(finSegmentIso);
  }

  return segments;
}

/**
 * Jours d'une demande qui tombent entre son début et la fin de la période
 * exportée — même calcul que `calculerNbDemiJournees`, borné à
 * `[max(demande.debut, periode.debut), periode.fin]`. Utilisé uniquement
 * pour un congé qui déborde SUR le mois suivant (à cheval, `demande.fin >
 * periode.fin`) : découpe alors la tranche à transmettre maintenant de
 * celle qui attendra un futur export (notation "2/6" de Vincent). Un congé
 * du backlog (déjà entièrement passé, `demande.fin <= periode.fin`) n'a pas
 * besoin de ce découpage — voir `genererExportPaie`, qui transmet directement
 * tout son reliquat dans ce cas (rattrapage complet, pas de fragmentation
 * supplémentaire).
 */
async function joursDansPeriode(
  supabase: SupabaseClient,
  demande: DemandeEquipe,
  periode: { debut: string; fin: string },
): Promise<number> {
  const debut = demande.debut > periode.debut ? demande.debut : periode.debut;
  const fin = periode.fin;
  if (debut > fin) return 0;

  const demiDebut = debut === demande.debut ? demande.demiDebut : "matin";
  const demiJournees = await calculerNbDemiJournees(supabase, debut, fin, demiDebut, "apres_midi");
  return demiJournees / 2;
}

/**
 * Combien de jours d'un `CongeATransmettre` partiraient RÉELLEMENT si on
 * cliquait "Transmettre" maintenant sur cette période — même calcul que la
 * boucle de `genererExportPaie`, exposé séparément pour l'aperçu (colonne
 * Durée de "Quels congés transmettre", récap par type) sans créer de
 * lignes. Un congé annulé (correction) renvoie directement son reliquat
 * négatif — pas de découpage par date pour une correction, voir
 * `genererExportPaie`. Un congé "en attente" renvoie toujours 0 : ce n'est
 * pas encore une décision accordée, `genererExportPaie` ne le prend jamais
 * en compte (`fetchDemandesAvecSoldeTransmission` ne fetch que
 * validée/annulée) tant qu'il n'a pas été validé — bug corrigé le
 * 25/08/2026, signalé par Vincent : le récap par type comptait à tort ces
 * jours-là dans son total (38 j affichés au lieu de 35, l'écart correspondant
 * exactement aux deux demandes encore en attente de la période).
 */
export async function calculerJoursATransmettreMaintenant(
  conge: CongeATransmettre,
  periode: { debut: string; fin: string },
): Promise<number> {
  if (conge.statut === "en attente") return 0;
  if (conge.statut === "annulé") return conge.joursRestants;
  if (conge.joursRestants <= 0) return 0;
  if (conge.debut > periode.fin) return 0;
  if (conge.fin <= periode.fin) return conge.joursRestants;

  const supabase = createClient();
  const intersection = await joursDansPeriode(supabase, conge, periode);
  return Math.min(intersection, conge.joursRestants);
}

/**
 * L'export déjà généré pour une période, s'il existe — pour savoir si le
 * bouton "Transmettre" doit être désactivé et pour alimenter l'onglet
 * "Vérifier les fiches de paie" (qui a besoin de l'id de l'export).
 */
export async function fetchExportPaie(periode: { debut: string; fin: string }): Promise<{
  id: string;
  genereLe: string;
  prisEnCompte: boolean;
  prisEnCompteLe: string | null;
} | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("exports_paie")
    .select("id, genere_le, pris_en_compte, pris_en_compte_le")
    .eq("periode_debut", periode.debut)
    .eq("periode_fin", periode.fin)
    .maybeSingle();

  if (error) {
    throw new Error("Impossible de vérifier si cette période a déjà été transmise.");
  }

  return data
    ? {
        id: data.id,
        genereLe: data.genere_le,
        prisEnCompte: data.pris_en_compte,
        prisEnCompteLe: data.pris_en_compte_le,
      }
    : null;
}

/**
 * "Valider" sur "Vérifier les fiches de paie" (11/09/2026) — bouton câblé à
 * vide depuis le 27/08/2026 ("action réelle pas encore tranchée"). Passe
 * `exports_paie.pris_en_compte` à `true` pour tout l'export (une seule
 * action à l'échelle de la période entière, pas ligne par ligne) — devient
 * la vraie définition du "solde réel" (`soldes.repository.ts`).
 *
 * Fige aussi l'acquisition RTT/CPA des mois couverts par cette période
 * (11/09/2026, "chaque export paie validé = un point de gel" — demande
 * explicite de Vincent, voir `acquisitions_gelees` dans schema.sql) : la
 * fiche de paie confirmée devient le fait qui fige l'acquisition du mois, au
 * même titre qu'elle fige déjà la consommation juste au-dessus.
 */
export async function validerExportPaie(exportId: string): Promise<void> {
  const supabase = createClient();
  const auteurId = await getUtilisateurId(supabase);

  const { data, error } = await supabase
    .from("exports_paie")
    .update({
      pris_en_compte: true,
      pris_en_compte_le: new Date().toISOString(),
      pris_en_compte_par: auteurId,
    })
    .eq("id", exportId)
    .select("entreprise_id, periode_debut, periode_fin")
    .single();

  if (error || !data) {
    throw new Error("Impossible de valider cet export.");
  }

  await geleAcquisitionsPourExport(
    supabase,
    data.entreprise_id,
    data.periode_debut,
    data.periode_fin,
    auteurId,
  );
}

/**
 * Statut de transmission de plusieurs périodes en un seul aller-retour —
 * pour la liste `/suivre/transmissions-paie` (25/08/2026, repasse technique :
 * la liste n'affichait aucun statut, alors que `exports_paie` le porte
 * depuis le 24/08/2026 — un `fetchExportPaie` par période aurait fait
 * NB_ARCHIVES + 1 aller-retours). Clé du record : `periode.debut` (même
 * convention que l'URL `/suivre/transmissions-paie/[debut]`).
 */
export async function fetchExportsPaie(
  periodes: { debut: string; fin: string }[],
): Promise<Record<string, { id: string; genereLe: string; verifieLe: string | null }>> {
  if (periodes.length === 0) return {};
  const supabase = createClient();

  const { data, error } = await supabase
    .from("exports_paie")
    .select("id, genere_le, periode_debut, pris_en_compte, pris_en_compte_le")
    .in(
      "periode_debut",
      periodes.map((p) => p.debut),
    );

  if (error) {
    throw new Error("Impossible de vérifier les périodes déjà transmises.");
  }

  const parPeriode: Record<string, { id: string; genereLe: string; verifieLe: string | null }> = {};
  for (const row of data ?? []) {
    parPeriode[row.periode_debut] = {
      id: row.id,
      genereLe: row.genere_le,
      // "Vérifié le" (06/10/2026) : la validation des fiches de paie dans
      // "Vérifier les fiches de paie" (`pris_en_compte`), `null` tant que non faite.
      verifieLe: row.pris_en_compte ? row.pris_en_compte_le : null,
    };
  }
  return parPeriode;
}

/**
 * Mois d'effet le plus ancien qu'un changement de nature de contrat/durée de
 * travail peut encore viser — le mois qui SUIT le dernier mois déjà transmis
 * en paie (`exports_paie`), ou `null` si aucune transmission n'a encore eu
 * lieu (04/09/2026, règle explicite : "Delphine ne peut pas définir de
 * changement au-delà des mois passés en paie" — un mois déjà transmis a déjà
 * généré des fiches de paie, y toucher rétroactivement fausserait un calcul
 * déjà figé). Les exports sont des mois calendaires complets, communs à
 * toute l'entreprise (pas par collaborateur) — un seul mois maximum à
 * chercher, pas une période par personne. */
export async function fetchMoisMinimumChangementRH(): Promise<string | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("exports_paie")
    .select("periode_fin")
    .order("periode_fin", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error("Impossible de vérifier les mois déjà transmis en paie.");
  }
  if (!data) return null;

  const finDernierMoisTransmis = new Date(`${data.periode_fin}T00:00:00Z`);
  const premierMoisAutorise = new Date(
    Date.UTC(finDernierMoisTransmis.getUTCFullYear(), finDernierMoisTransmis.getUTCMonth() + 1, 1),
  );
  return premierMoisAutorise.toISOString().slice(0, 7);
}

/**
 * Action "Transmettre" — crée l'export puis ses lignes :
 * - Congés validés avec un reliquat : seule la portion tombant dans la
 *   période est transmise maintenant (`joursDansPeriode`), plafonnée au
 *   reliquat réel (`joursRestants`) pour ne jamais transmettre plus que ce
 *   qui reste. Le reliquat hors période n'est pas touché, repris par un
 *   futur export.
 * - Congés annulés avec un solde de transmission positif : une seule ligne
 *   de correction négative (`-soldeTransmission`), qui ramène leur solde à
 *   0 d'un coup — les lignes de l'export d'origine ne sont jamais modifiées
 *   (décision actée avec Vincent : pas de réécriture de l'historique).
 *
 * La contrainte unique `exports_paie_periode_unique` empêche un doublon si
 * l'action est rejouée sur une période déjà transmise (erreur Postgres
 * 23505, remontée telle quelle à l'appelant).
 */
export async function genererExportPaie(periode: {
  debut: string;
  fin: string;
}): Promise<{ exportId: string; nbLignes: number }> {
  const supabase = createClient();
  const utilisateurId = await getUtilisateurId(supabase);

  // Garde-fou serveur, en plus de la borne `min` posée côté UI
  // (`TransmissionsPaiePage.tsx`) — plafond "date de début d'utilisation de
  // l'outil" (11/09/2026) : pas de transmission pour une période antérieure
  // au démarrage réel du tenant. `null` (tenant créé avant ce champ) ⇒ pas
  // de borne, comportement inchangé.
  const { dateDebutUtilisation } = await fetchEntrepriseCourante();
  if (dateDebutUtilisation && periode.debut < dateDebutUtilisation) {
    throw new Error("Cette période est antérieure à la date de début d'utilisation de l'outil.");
  }

  const { data: exportPaie, error: errorExport } = await supabase
    .from("exports_paie")
    .insert({ periode_debut: periode.debut, periode_fin: periode.fin, genere_par: utilisateurId })
    .select("id")
    .single();

  if (errorExport || !exportPaie) {
    if (errorExport?.code === "23505") {
      throw new Error("Un export a déjà été généré pour cette période.");
    }
    throw new Error("Impossible de créer l'export.");
  }

  const avecSolde = await fetchDemandesAvecSoldeTransmission(supabase);
  const lignes: { export_paie_id: string; demande_id: string; jours_inclus: number }[] = [];

  for (const { demande, soldeTransmission: solde } of avecSolde) {
    // Congé pas encore dû (démarre après cette période) — laissé de côté
    // pour un futur export, voir `fetchCongesATransmettre`.
    if (demande.debut > periode.fin) continue;

    if (demande.statut === "validé") {
      const joursRestants = demande.nbDemiJournees / 2 - solde;
      if (joursRestants <= 0) continue;
      // Backlog ou congé entièrement dans la période : rattrapage complet
      // du reliquat, pas de fragmentation (aucun futur export ne le
      // réclamerait sinon). À cheval sur le mois suivant : seule la
      // tranche jusqu'à `periode.fin` part maintenant.
      const joursCettePeriode =
        demande.fin <= periode.fin
          ? joursRestants
          : Math.min(await joursDansPeriode(supabase, demande, periode), joursRestants);
      if (joursCettePeriode > 0) {
        lignes.push({
          export_paie_id: exportPaie.id,
          demande_id: demande.id,
          jours_inclus: joursCettePeriode,
        });
      }
    } else if (demande.statut === "annulé" && solde > 0) {
      lignes.push({ export_paie_id: exportPaie.id, demande_id: demande.id, jours_inclus: -solde });
    }
  }

  if (lignes.length > 0) {
    const { error: errorLignes } = await supabase.from("export_paie_lignes").insert(lignes);
    if (errorLignes) {
      throw new Error("Export créé, mais impossible d'enregistrer les lignes transmises.");
    }
  }

  return { exportId: exportPaie.id, nbLignes: lignes.length };
}

export interface CheckFichePaieCollaborateur {
  utilisateur: { id: string; prenom: string; nom: string };
  totalJours: number;
  lignes: { ligne: LigneExportPaie; demande: DemandeEquipe }[];
}

interface LigneCheckRow extends LigneExportPaieRow {
  id: string;
  demande_id: string;
  demandes_conges: DemandeEquipeRow | DemandeEquipeRow[] | null;
}

/**
 * Onglet "Vérifier les fiches de paie" — les lignes d'un export, groupées
 * par collaborateur (solde + total transmis, ce qui est littéralement
 * imprimé sur la fiche de paie), avec le détail par congé pour isoler un
 * écart précis (décision actée : "il faut passer en mode détail").
 */
export async function fetchCheckFichesPaie(
  exportId: string,
): Promise<CheckFichePaieCollaborateur[]> {
  const supabase = createClient();

  const { data: exportPaie, error: errorExport } = await supabase
    .from("exports_paie")
    .select(
      // FK explicites (`!exports_paie_..._fkey`) — deux colonnes référencent
      // `utilisateurs` (genere_par, pris_en_compte_par, 11/09/2026), un
      // `utilisateurs(...)` non qualifié devient ambigu (PGRST201).
      "genere_le, periode_debut, periode_fin, pris_en_compte, pris_en_compte_le, utilisateurs!exports_paie_genere_par_fkey(prenom), pris_en_compte_utilisateur:utilisateurs!exports_paie_pris_en_compte_par_fkey(prenom)",
    )
    .eq("id", exportId)
    .single();

  if (errorExport || !exportPaie) {
    throw new Error("Export introuvable.");
  }

  const genereParUtilisateur = Array.isArray(exportPaie.utilisateurs)
    ? exportPaie.utilisateurs[0]
    : exportPaie.utilisateurs;
  const genereParNom = genereParUtilisateur?.prenom ?? "";
  const prisEnCompteUtilisateur = Array.isArray(exportPaie.pris_en_compte_utilisateur)
    ? exportPaie.pris_en_compte_utilisateur[0]
    : exportPaie.pris_en_compte_utilisateur;
  const prisEnComptePar = exportPaie.pris_en_compte
    ? (prisEnCompteUtilisateur?.prenom ?? "")
    : null;
  const prisEnCompteLe = exportPaie.pris_en_compte ? exportPaie.pris_en_compte_le : null;

  const { data, error } = await supabase
    .from("export_paie_lignes")
    .select(`id, demande_id, jours_inclus, demandes_conges(${SELECT_DEMANDE_EQUIPE})`)
    .eq("export_paie_id", exportId);

  if (error) {
    throw new Error("Impossible de charger les lignes de cet export.");
  }

  const parCollaborateur = new Map<string, CheckFichePaieCollaborateur>();

  for (const row of (data ?? []) as unknown as LigneCheckRow[]) {
    const demandeRow = Array.isArray(row.demandes_conges)
      ? row.demandes_conges[0]
      : row.demandes_conges;
    if (!demandeRow) continue;
    const demande = mapDemandeEquipeDepuisDb(demandeRow);

    const ligne: LigneExportPaie = {
      id: row.id,
      demandeId: row.demande_id,
      joursInclus: Number(row.jours_inclus),
      genereLe: exportPaie.genere_le,
      genereParNom,
      periodeDebut: exportPaie.periode_debut,
      periodeFin: exportPaie.periode_fin,
      prisEnCompteLe,
      prisEnComptePar,
    };

    const existant = parCollaborateur.get(demande.demandeur.id);
    if (existant) {
      existant.totalJours += ligne.joursInclus;
      existant.lignes.push({ ligne, demande });
    } else {
      parCollaborateur.set(demande.demandeur.id, {
        utilisateur: demande.demandeur,
        totalJours: ligne.joursInclus,
        lignes: [{ ligne, demande }],
      });
    }
  }

  return Array.from(parCollaborateur.values()).sort((a, b) =>
    a.utilisateur.nom.localeCompare(b.utilisateur.nom),
  );
}

interface ExportPaieAvecAuteur {
  genere_le: string;
  periode_debut: string;
  periode_fin: string;
  pris_en_compte: boolean;
  pris_en_compte_le: string | null;
  utilisateurs: { prenom: string } | { prenom: string }[] | null;
  pris_en_compte_utilisateur: { prenom: string } | { prenom: string }[] | null;
}

interface LigneTransmissionRow {
  id: string;
  demande_id: string;
  jours_inclus: number;
  exports_paie: ExportPaieAvecAuteur | ExportPaieAvecAuteur[] | null;
}

/**
 * Lignes de transmission de plusieurs demandes en un seul aller-retour,
 * groupées par `demande_id` — pour afficher le statut "Transmis"/"En paye"/
 * "Écart" dans "Suivre les demandes" (badge par ligne du tableau) et pour
 * alimenter `DetailCongePanel.lignesTransmission` sans un fetch par demande.
 */
export async function fetchLignesTransmissionParDemande(
  demandeIds: string[],
): Promise<Record<string, LigneExportPaie[]>> {
  if (demandeIds.length === 0) return {};
  const supabase = createClient();

  const { data, error } = await supabase
    .from("export_paie_lignes")
    .select(
      // FK explicites (voir `fetchCheckFichesPaie`) — deux colonnes
      // référencent `utilisateurs` sur `exports_paie`.
      "id, demande_id, jours_inclus, exports_paie(genere_le, periode_debut, periode_fin, pris_en_compte, pris_en_compte_le, utilisateurs!exports_paie_genere_par_fkey(prenom), pris_en_compte_utilisateur:utilisateurs!exports_paie_pris_en_compte_par_fkey(prenom))",
    )
    .in("demande_id", demandeIds);

  if (error) {
    throw new Error("Impossible de charger les lignes de transmission.");
  }

  const parDemande: Record<string, LigneExportPaie[]> = {};
  for (const row of (data ?? []) as unknown as LigneTransmissionRow[]) {
    const exportPaie = Array.isArray(row.exports_paie) ? row.exports_paie[0] : row.exports_paie;
    if (!exportPaie) continue;
    const genereParUtilisateur = Array.isArray(exportPaie.utilisateurs)
      ? exportPaie.utilisateurs[0]
      : exportPaie.utilisateurs;
    const prisEnCompteUtilisateur = Array.isArray(exportPaie.pris_en_compte_utilisateur)
      ? exportPaie.pris_en_compte_utilisateur[0]
      : exportPaie.pris_en_compte_utilisateur;
    const ligne: LigneExportPaie = {
      id: row.id,
      demandeId: row.demande_id,
      joursInclus: Number(row.jours_inclus),
      genereLe: exportPaie.genere_le,
      genereParNom: genereParUtilisateur?.prenom ?? "",
      periodeDebut: exportPaie.periode_debut,
      periodeFin: exportPaie.periode_fin,
      prisEnCompteLe: exportPaie.pris_en_compte ? exportPaie.pris_en_compte_le : null,
      prisEnComptePar: exportPaie.pris_en_compte ? (prisEnCompteUtilisateur?.prenom ?? "") : null,
    };
    (parDemande[row.demande_id] ??= []).push(ligne);
  }
  return parDemande;
}

/**
 * "Poser pour un collaborateur" — Delphine crée une demande déjà validée au
 * nom d'un collaborateur (oubli du salarié, correction ponctuelle — maladie
 * hors scope, décision actée). Visible dans l'historique du salarié
 * concerné (transparence totale, décision actée) : `commentaire_decision`
 * trace qui l'a ajoutée.
 */
export async function poserCongePourCollaborateur(
  input: NouvelleDemandeInput & { utilisateurId: string },
): Promise<void> {
  const supabase = createClient();
  const auteurId = await getUtilisateurId(supabase);

  const [typeAbsenceId, nbDemiJournees, { data: auteur }] = await Promise.all([
    getTypeAbsenceId(supabase, input.type),
    calculerNbDemiJournees(supabase, input.debut, input.fin, input.demiDebut, input.demiFin),
    supabase.from("utilisateurs").select("prenom, nom").eq("id", auteurId).single(),
  ]);

  const commentaire = auteur
    ? `Ajouté par ${auteur.prenom} ${auteur.nom}${input.note ? " — " + input.note : ""}`
    : input.note || null;

  const { data: demande, error } = await supabase
    .from("demandes_conges")
    .insert({
      utilisateur_id: input.utilisateurId,
      type_absence_id: typeAbsenceId,
      date_debut: input.debut,
      date_fin: input.fin,
      demi_debut: input.demiDebut,
      demi_fin: input.demiFin,
      nb_demi_journees: nbDemiJournees,
      is_anticipation: input.isAnticipation,
      commentaire_salarie: input.note || null,
      statut: "validee",
      validateur_id: auteurId,
      commentaire_decision: commentaire,
      date_decision: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error || !demande) {
    throw new Error("Impossible d'ajouter ce congé.");
  }

  // Journal des décisions (`decisions_demande`, 25/08/2026) — même principe
  // que `deciderDemande` : best-effort, une erreur ici ne doit pas remonter
  // (le congé est déjà créé et validé).
  await supabase
    .from("decisions_demande")
    .insert({ demande_id: demande.id, statut: "validee", commentaire, decide_par: auteurId })
    .then(({ error: erreurJournal }) => {
      if (erreurJournal) {
        console.error("Impossible d'enregistrer la décision dans le journal.", erreurJournal);
      }
    });
}

export interface SoldeComparaisonCategorie {
  moisPrecedent: number;
  moisEnCours: number;
  mouvement: number;
  /** Acquisition du mois lue directement (RTT/CPA ; toujours 0 pour le CP,
   * qui n'a pas d'acquisition mensuelle) — plus déduite par résidu. */
  acquisition: number;
  /** Variation du solde que ni les lignes de l'export, ni l'acquisition du
   * mois, ni les régularisations manuelles n'expliquent (garde-fou du
   * 06/10/2026) — 0 quand tout s'explique (tolérance 0,01 j). Peut être
   * légitime (bascule de période, jour d'ancienneté) ou signaler une
   * anomalie : l'écran la montre telle quelle plutôt que de la déguiser en
   * « Acquisition ». */
  ecartNonExplique: number;
}

const TOLERANCE_ECART_JOURS = 0.01;

function ecartNonExplique(params: {
  moisPrecedent: number;
  moisEnCours: number;
  mouvement: number;
  acquisition: number;
  ajustements: number;
}): number {
  const attendu = params.moisPrecedent + params.mouvement + params.acquisition + params.ajustements;
  const ecart = Math.round((params.moisEnCours - attendu) * 100) / 100;
  return Math.abs(ecart) < TOLERANCE_ECART_JOURS ? 0 : ecart;
}

function categorie(
  moisPrecedent: number,
  moisEnCours: number,
  mouvement: number,
  acquisition: number,
  ajustements: number,
): SoldeComparaisonCategorie {
  return {
    moisPrecedent,
    moisEnCours,
    mouvement,
    acquisition,
    ecartNonExplique: ecartNonExplique({
      moisPrecedent,
      moisEnCours,
      mouvement,
      acquisition,
      ajustements,
    }),
  };
}

/** Somme des régularisations manuelles (`ajustements_solde`) créées sur la
 * période affichée, par `"<utilisateurId>:<CP|RTT|CPA>"` — même fenêtre
 * (`created_at` dans la période) que `fetchAjustementsSolde`, qui alimente
 * les lignes « Régul » de la popin. Une seule requête pour tout le tenant
 * (la RLS restreint déjà aux manager/admin). */
async function fetchAjustementsPeriodeParCle(periode: {
  debut: string;
  fin: string;
}): Promise<Record<string, number>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("ajustements_solde")
    .select("utilisateur_id, delta_jours, is_anticipation, types_absences!type_absence_id(code)")
    .gte("created_at", `${periode.debut}T00:00:00.000Z`)
    .lte("created_at", `${periode.fin}T23:59:59.999Z`);
  if (error) {
    throw new Error("Impossible de charger les ajustements de la période.");
  }
  const parCle: Record<string, number> = {};
  for (const row of data ?? []) {
    const typeAbsence = Array.isArray(row.types_absences)
      ? row.types_absences[0]
      : row.types_absences;
    const code = typeAbsence?.code === "RTT" ? "RTT" : row.is_anticipation ? "CPA" : "CP";
    const cle = `${row.utilisateur_id}:${code}`;
    parCle[cle] = (parCle[cle] ?? 0) + Number(row.delta_jours);
  }
  return parCle;
}

export interface ComparaisonSoldeCollaborateur {
  utilisateur: { id: string; prenom: string; nom: string };
  cp: SoldeComparaisonCategorie;
  rtt: SoldeComparaisonCategorie;
  cpa: SoldeComparaisonCategorie;
  /** Vrai quand la période affichée est le mois même du solde initial du
   * collaborateur (06/10/2026) : il n'y a alors pas de "mois précédent" à
   * montrer, le point de départ est le solde initial lui-même. */
  premierMois: boolean;
}

/** Somme signée des `export_paie_lignes` d'un export, par collaborateur et par
 * type (CP/RTT/CPA) — un `jours_inclus` positif (transmission normale) réduit
 * le solde, un `jours_inclus` négatif (correction/retro) le restitue ; d'où
 * l'inversion de signe (`-total`) pour obtenir un "mouvement de solde"
 * directement comparable à la fiche de paie. */
async function fetchMouvementsExport(
  exportId: string,
): Promise<Record<string, { cp: number; rtt: number; cpa: number }>> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("export_paie_lignes")
    .select(`jours_inclus, demandes_conges(utilisateur_id, type_absence_id, is_anticipation)`)
    .eq("export_paie_id", exportId);

  if (error) {
    throw new Error("Impossible de charger les mouvements de cet export.");
  }

  const [idCp, idRtt] = await Promise.all([
    getTypeAbsenceId(supabase, "CP"),
    getTypeAbsenceId(supabase, "RTT"),
  ]);

  const parUtilisateur: Record<string, { cp: number; rtt: number; cpa: number }> = {};
  for (const row of (data ?? []) as unknown as {
    jours_inclus: number;
    demandes_conges:
      | { utilisateur_id: string; type_absence_id: string; is_anticipation: boolean }
      | { utilisateur_id: string; type_absence_id: string; is_anticipation: boolean }[]
      | null;
  }[]) {
    const demande = Array.isArray(row.demandes_conges)
      ? row.demandes_conges[0]
      : row.demandes_conges;
    if (!demande) continue;

    const entree = (parUtilisateur[demande.utilisateur_id] ??= { cp: 0, rtt: 0, cpa: 0 });
    const jours = -Number(row.jours_inclus);
    if (demande.type_absence_id === idRtt) {
      entree.rtt += jours;
    } else if (demande.type_absence_id === idCp && demande.is_anticipation) {
      entree.cpa += jours;
    } else if (demande.type_absence_id === idCp) {
      entree.cp += jours;
    }
  }
  return parUtilisateur;
}

/**
 * Comparaison de soldes par collaborateur pour "Vérifier les fiches de
 * paie" (25/08/2026, demande explicite de Vincent) — "Delphine envoie les
 * mouvements de congés qui ont eu lieu pendant le mois au comptable (export
 * CSV) ; le comptable crée les fiches de paie en conséquence, qui contiennent
 * les soldes ; Delphine doit vérifier que les soldes sont ok, que les jours
 * consommés sont bien implémentés et que les jours acquis sont bien pris en
 * compte."
 *
 * **Mise à jour du sens (27/08/2026, refonte du modèle solde théorique/réel,
 * voir CONTEXTE.md)** : `moisPrecedent` vient de `fetchSoldes(...).valeur`,
 * ancré sur ce qui a été transmis en paie ET validé (`pris_en_compte`) — le
 * réel confirmé à la fin du mois précédent.
 *
 * **`moisEnCours` = aperçu post-export, pas le réel actuel (14/09/2026,
 * bug remonté par Vincent — "même nombre entre nov et déc avec -4j")** :
 * tant que CET export n'est pas encore validé, `fetchSoldes(...).valeur` du
 * mois en cours ne bouge pas encore (il ne reflète que ce qui est déjà
 * `pris_en_compte`), alors que `mouvement` (`fetchMouvementsExport`) lit les
 * lignes de cet export sans filtrer sur `pris_en_compte` — deux définitions
 * différentes qui ne se recoupent pas naturellement avant validation. On
 * calcule donc explicitement `moisEnCours = fetchSoldes(...).valeur +
 * mouvement` : ce que sera le solde réel une fois cet export validé, seule
 * lecture qui a un sens pour un écran de vérification PRÉ-validation.
 *
 * **`exportPrisEnCompte` (14/09/2026, 2e bug remonté par Vincent — écart
 * incohérent avec les congés listés une fois l'export DÉJÀ validé, ex.
 * lambda CP -3,5j pour un seul congé de 2j "à régulariser")** : une fois cet
 * export validé, `fetchSoldes(...).valeur` du mois en cours l'inclut DÉJÀ
 * (il est `pris_en_compte`) — ajouter `mouvement` par-dessus le comptait une
 * seconde fois. `moisEnCours` n'ajoute donc `mouvement` que si l'export
 * n'est pas encore pris en compte ; une fois validé, `fetchSoldes(...).valeur`
 * seul est déjà le nombre à jour, aucun aperçu à construire.
 *
 * **Dernier mois de la période RTT (23/11/2026)** : le moteur y compte déjà
 * l'acquisition du mois dès le 1er (`moisAcquisRtt`) — `rttDejaDansSolde`
 * évite de l'ajouter une deuxième fois à la photo de fin de mois (décembre).
 *
 * **Acquisition du mois incluse dans la photo de fin de mois (06/10/2026)** :
 * le moteur ne crédite RTT/CPA qu'au 1er du mois suivant, donc `fetchSoldes`
 * au 30/06 ignore l'acquisition de juin alors que la fiche de paie la montre.
 * `fetchAcquisitionsDuMois` l'ajoute aux DEUX photos (précédent ET en cours) —
 * un seul côté ferait compter deux acquisitions dans le mouvement du mois
 * suivant. Rien n'est ajouté avant le mois du solde initial.
 *
 * **Photos ancrées sur la période de l'export (06/10/2026)** : `fetchSoldes`
 * est appelé avec `ancrageTransmission: "periode"` pour les deux photos. En
 * ancrage "génération" (moteur, défaut), un export généré APRÈS la fin de sa
 * période n'est pas dans la photo de fin de période : mouvement 0 et
 * « Acquisition » fantôme dans la popin une fois l'export validé (le code
 * suppose alors qu'il est déjà compté), puis delta du mois SUIVANT pollué
 * par les jours de ce mois. Ancrés sur `periode_fin`, les deux photos sont
 * continues (fin de juin = début de juillet) et cohérentes avec la fiche de
 * paie du mois. Le moteur et les autres écrans ne changent pas.
 *
 * Tous les collaborateurs ACTIFS sont inclus, pas seulement ceux qui ont des
 * lignes transmises sur cet export — "le 0 mouvement est important" (Vincent) :
 * un collaborateur sans aucun mouvement doit apparaître avec 0 explicite,
 * pas être absent de la liste.
 */
export async function fetchComparaisonSoldes(
  periode: { debut: string; fin: string },
  exportId: string | null,
  exportPrisEnCompte = false,
): Promise<ComparaisonSoldeCollaborateur[]> {
  const veilleDebut = new Date(`${periode.debut}T00:00:00Z`);
  veilleDebut.setUTCDate(veilleDebut.getUTCDate() - 1);
  const finMoisPrecedent = veilleDebut;
  const finMoisEnCours = new Date(`${periode.fin}T00:00:00Z`);
  // Changement d'année RTT entre les deux photos (23/11/2026) : le RTT n'a pas de
  // report, son compteur repart de zéro — voir `rttNouvellePeriodeEntre`.
  const rttNouvellePeriode = await rttNouvellePeriodeEntre(finMoisPrecedent, finMoisEnCours);

  const [utilisateurs, mouvementsParUtilisateur, ajustementsParCle] = await Promise.all([
    fetchUtilisateursAdmin(),
    exportId
      ? fetchMouvementsExport(exportId)
      : Promise.resolve<Record<string, { cp: number; rtt: number; cpa: number }>>({}),
    fetchAjustementsPeriodeParCle(periode),
  ]);
  // `!u.sansSolde` (24/09/2026) : évite d'appeler `fetchSoldes` ci-dessous
  // pour un manager/admin "sans suivi de solde" — son solde serait de toute
  // façon dénué de sens (aucune règle d'acquisition pertinente pour lui).
  const actifs = utilisateurs.filter((u) => u.statut === "actif" && !u.sansSolde);

  return Promise.all(
    actifs.map(async (u) => {
      const soldeInitial = await fetchSoldeInitial(u.id);
      const premierMois = soldeInitial?.dateReference.slice(0, 7) === periode.debut.slice(0, 7);
      // Premier mois suivi (06/10/2026, bug remonté par Vincent — un CPA
      // "initial" à 22,88 j alors que le solde initial saisi est 0) : le
      // moteur, interrogé AVANT la date du solde initial, recalcule une
      // acquisition théorique sur la période précédente au lieu de lire la
      // valeur saisie. Le point de départ est donc le solde initial lui-même,
      // sans appel au moteur ni acquisition du mois précédent.
      const [soldesEnCours, acqEnCours] = await Promise.all([
        fetchSoldes(u.id, finMoisEnCours, { ancrageTransmission: "periode" }),
        fetchAcquisitionsDuMois(u.id, finMoisEnCours.toISOString().slice(0, 7)),
      ]);
      const [soldesPrecedent, acqPrecedent] =
        premierMois && soldeInitial
          ? [
              {
                cp: { valeur: soldeInitial.cp },
                rtt: { valeur: soldeInitial.rtt },
                cpa: { valeur: soldeInitial.cpa },
              },
              { rtt: 0, cpa: 0, rttDejaDansSolde: false },
            ]
          : await Promise.all([
              fetchSoldes(u.id, finMoisPrecedent, { ancrageTransmission: "periode" }),
              fetchAcquisitionsDuMois(u.id, finMoisPrecedent.toISOString().slice(0, 7)),
            ]);
      const mouvements = mouvementsParUtilisateur[u.id] ?? { cp: 0, rtt: 0, cpa: 0 };
      // `mouvement` de l'export : 0 une fois cet export déjà pris en compte
      // (`fetchSoldes(...).valeur` l'inclut déjà, voir doc ci-dessus) — reste
      // affiché tel quel côté détail ("effet de CET export"), seul
      // `moisEnCours` change de formule selon l'état de validation.
      const ajoutApercu = exportPrisEnCompte ? { cp: 0, rtt: 0, cpa: 0 } : mouvements;

      // `moisEnCours` est un aperçu post-export (14/09/2026, "oui option 1") :
      // tant que cet export n'est pas encore validé (`pris_en_compte`),
      // `soldesEnCours` (ancré sur le réel confirmé) ne bouge pas encore —
      // on ajoute donc le mouvement de CET export pour montrer à Delphine ce
      // que sera le solde une fois qu'elle aura cliqué "Valider", plutôt que
      // le réel actuel encore inchangé.
      return {
        utilisateur: { id: u.id, prenom: u.prenom, nom: u.nom },
        premierMois,
        cp: categorie(
          soldesPrecedent.cp.valeur,
          soldesEnCours.cp.valeur + ajoutApercu.cp,
          mouvements.cp,
          0,
          ajustementsParCle[`${u.id}:CP`] ?? 0,
        ),
        rtt: categorie(
          // Nouvelle année RTT (hors premier mois, déjà ancré sur le solde initial) :
          // le compteur repart de zéro, le reliquat de l'année précédente est perdu.
          rttNouvellePeriode && !premierMois
            ? 0
            : soldesPrecedent.rtt.valeur + (acqPrecedent.rttDejaDansSolde ? 0 : acqPrecedent.rtt),
          soldesEnCours.rtt.valeur +
            (acqEnCours.rttDejaDansSolde ? 0 : acqEnCours.rtt) +
            ajoutApercu.rtt,
          mouvements.rtt,
          acqEnCours.rtt,
          ajustementsParCle[`${u.id}:RTT`] ?? 0,
        ),
        cpa: categorie(
          soldesPrecedent.cpa.valeur + acqPrecedent.cpa,
          soldesEnCours.cpa.valeur + acqEnCours.cpa + ajoutApercu.cpa,
          mouvements.cpa,
          acqEnCours.cpa,
          ajustementsParCle[`${u.id}:CPA`] ?? 0,
        ),
      };
    }),
  );
}
