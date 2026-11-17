import {
  rendezVousEstPasse,
  rendezVousStatusClass,
  rendezVousStatusLabel,
} from './rendez-vous-status';

describe('rendez-vous status labels', () => {
  it('translates confirmed and completed statuses for patients', () => {
    expect(rendezVousStatusLabel('confirme')).toBe('Confirmé');
    expect(rendezVousStatusLabel('termine')).toBe('Terminée');
    expect(rendezVousStatusClass('termine')).toBe('termine');
  });

  it('displays a past confirmed appointment as completed without changing its stored status', () => {
    expect(rendezVousStatusLabel('confirme', true)).toBe('Terminée');
    expect(rendezVousStatusClass('confirme', true)).toBe('termine');
    expect(rendezVousStatusLabel('confirme', false)).toBe('Confirmé');
    expect(rendezVousStatusLabel('annule', true)).toBe('Annulée');
  });

  it('derives completion from the local scheduled end time', () => {
    const now = new Date(2025, 0, 2, 12, 0).getTime();

    expect(rendezVousEstPasse('2025-01-02', '11:59', now)).toBe(true);
    expect(rendezVousEstPasse('2025-01-02', '12:00:00', now)).toBe(false);
    expect(rendezVousEstPasse('2025-01-02', '12:01', now)).toBe(false);
    expect(rendezVousEstPasse('invalid-date', '11:00', now)).toBe(false);
  });

  it('normalizes accented and legacy status values', () => {
    expect(rendezVousStatusLabel('Annulé')).toBe('Annulée');
    expect(rendezVousStatusLabel('completed')).toBe('Terminée');
    expect(rendezVousStatusClass('unexpected')).toBe('inconnu');
  });
});
