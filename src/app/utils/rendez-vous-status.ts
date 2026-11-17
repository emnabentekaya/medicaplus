export type RendezVousStatusClass = 'confirme' | 'annule' | 'termine' | 'inconnu';

export function rendezVousEstPasse(
  dateRendezVous: string,
  heureFin: string,
  maintenant = Date.now(),
): boolean {
  const time = String(heureFin).slice(0, 8);
  const normalizedTime = time.length === 5 ? `${time}:00` : time;
  const endTimestamp = new Date(`${dateRendezVous}T${normalizedTime}`).getTime();
  return Number.isFinite(endTimestamp) && endTimestamp < maintenant;
}

function normalizeStatus(status: string | null | undefined): string {
  return (status ?? '')
    .trim()
    .toLocaleLowerCase('fr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function rendezVousStatusClass(
  status: string | null | undefined,
  hasEnded = false,
): RendezVousStatusClass {
  const normalized = normalizeStatus(status);

  if (['termine', 'completed'].includes(normalized)) return 'termine';
  if (['annule', 'annulee', 'cancelled', 'canceled'].includes(normalized)) return 'annule';
  if (['confirme', 'confirmed'].includes(normalized)) {
    return hasEnded ? 'termine' : 'confirme';
  }
  return 'inconnu';
}

export function rendezVousStatusLabel(
  status: string | null | undefined,
  hasEnded = false,
): string {
  switch (rendezVousStatusClass(status, hasEnded)) {
    case 'termine':
      return 'Terminée';
    case 'annule':
      return 'Annulée';
    case 'confirme':
      return 'Confirmé';
    default:
      return 'Statut inconnu';
  }
}
