import type { Demande, DemiJournee } from "@/lib/types";

// Contournement des demandes déjà posées (07/12/2026, bug remonté par Vincent :
// RTT le 28/12 matin, impossible de poser un CP du 23/12 au 28/12 après-midi).
// Quand la période saisie passe par-dessus une demi-journée déjà demandée, on
// envoie les morceaux libres en autant de demandes — même principe qu'un CP à
// cheval sur deux périodes. Aucune demande ne chevauche une autre : le nombre de
// jours enregistré est celui affiché, et refuser ou annuler la première demande
// ne laisse rien de faux dans les suivantes. Module pur (aucun accès aux données).

export interface PlageDemande {
  debut: string;
  fin: string;
  demiDebut: DemiJournee;
  demiFin: DemiJournee;
}

type DemandePosee = Pick<
  Demande,
  "debut" | "fin" | "demiDebut" | "demiFin" | "statut" | "congeImposeId"
>;

function couvre(plage: PlageDemande, iso: string, demi: DemiJournee): boolean {
  if (iso < plage.debut || iso > plage.fin) return false;
  if (iso === plage.debut && plage.demiDebut === "apres_midi" && demi === "matin") return false;
  if (iso === plage.fin && plage.demiFin === "matin" && demi === "apres_midi") return false;
  return true;
}

/**
 * Découpe `plage` autour des demandes personnelles actives. Sans chevauchement,
 * renvoie `plage` telle quelle. Les week-ends et les demi-journées imposées
 * (férié, CPI, DJI — `estImposee`) ne coupent pas une plage : l'enregistrement
 * les déduit déjà. Renvoie `[]` si tout est déjà posé.
 */
export function contournerDemandes(
  plage: PlageDemande,
  demandes: DemandePosee[],
  estImposee: (iso: string, demi: DemiJournee) => boolean,
): PlageDemande[] {
  // Les demandes générées par un CPI sont déjà couvertes par `estImposee`.
  const posees = demandes.filter(
    (d) => d.statut !== "refusé" && d.statut !== "annulé" && !d.congeImposeId,
  );
  const demis: { iso: string; demi: DemiJournee; prise: boolean; imposee: boolean }[] = [];
  const curseur = new Date(`${plage.debut}T00:00:00Z`);
  const fin = new Date(`${plage.fin}T00:00:00Z`);
  while (curseur <= fin) {
    const iso = curseur.toISOString().slice(0, 10);
    if (curseur.getUTCDay() !== 0 && curseur.getUTCDay() !== 6) {
      for (const demi of ["matin", "apres_midi"] as const) {
        if (!couvre(plage, iso, demi)) continue;
        const imposee = estImposee(iso, demi);
        const prise = !imposee && posees.some((d) => couvre(d, iso, demi));
        demis.push({ iso, demi, prise, imposee });
      }
    }
    curseur.setUTCDate(curseur.getUTCDate() + 1);
  }
  if (!demis.some((d) => d.prise)) return [plage];

  const plages: PlageDemande[] = [];
  let suite: typeof demis = [];
  const fermer = () => {
    // Une suite faite uniquement de demi-journées imposées ne demande rien.
    const libres = suite.filter((d) => !d.imposee);
    suite = [];
    if (libres.length === 0) return;
    const premier = libres[0];
    const dernier = libres[libres.length - 1];
    plages.push({
      debut: premier.iso,
      demiDebut: premier.demi,
      fin: dernier.iso,
      demiFin: dernier.demi,
    });
  };
  for (const d of demis) {
    if (d.prise) fermer();
    else suite.push(d);
  }
  fermer();
  return plages;
}
