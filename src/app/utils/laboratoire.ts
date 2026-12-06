export interface CreneauLaboratoire {
  debut: string;
  fin: string;
}

export interface HoraireLaboratoire {
  heure_debut: string;
  heure_fin: string;
  duree_analyse_min: number;
}

export interface ReservationLaboratoire {
  heure_debut: string;
  heure_fin: string;
}

export function parseAnalysesProposees(value: string): string[] {
  return [...new Set(value.split(/[\n,;]/).map((item) => item.trim()).filter(Boolean))];
}

export function calculerCreneauxLaboratoire(
  horaires: HoraireLaboratoire[],
  reservations: ReservationLaboratoire[],
  date: string,
  aujourdHui: string,
  minutesActuelles: number,
): CreneauLaboratoire[] {
  if (date < aujourdHui) return [];

  const slots = new Map<string, CreneauLaboratoire>();
  const minutes = (time: string): number => {
    const [hours, mins] = time.split(':').map(Number);
    return hours * 60 + mins;
  };
  const format = (value: number): string =>
    `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;

  for (const horaire of horaires) {
    const duration = Number(horaire.duree_analyse_min);
    if (!Number.isFinite(duration) || duration <= 0) continue;

    const opening = minutes(horaire.heure_debut);
    const closing = minutes(horaire.heure_fin);
    for (let start = opening; start + duration <= closing; start += duration) {
      const end = start + duration;
      const startText = format(start);
      const endText = format(end);
      const isFuture = date !== aujourdHui || start > minutesActuelles;
      const overlapsReservation = reservations.some((reservation) =>
        minutes(reservation.heure_debut) < end && minutes(reservation.heure_fin) > start,
      );

      if (isFuture && !overlapsReservation) slots.set(startText, { debut: startText, fin: endText });
    }
  }

  return [...slots.values()].sort((a, b) => a.debut.localeCompare(b.debut));
}
