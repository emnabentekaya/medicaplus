import { calculerCreneauxLaboratoire, parseAnalysesProposees } from './laboratoire';

describe('laboratory workflow helpers', () => {
  it('parses and de-duplicates analysis names from the signup form', () => {
    expect(parseAnalysesProposees('NFS\nGlycémie, NFS;  CRP ')).toEqual([
      'NFS', 'Glycémie', 'CRP',
    ]);
    expect(parseAnalysesProposees(' \n, ; ')).toEqual([]);
  });

  it('generates future slots and excludes overlapping reservations', () => {
    const slots = calculerCreneauxLaboratoire(
      [{ heure_debut: '09:00:00', heure_fin: '11:00:00', duree_analyse_min: 30 }],
      [{ heure_debut: '09:30:00', heure_fin: '10:00:00' }],
      '2026-12-07',
      '2026-12-06',
      8 * 60,
    );

    expect(slots).toEqual([
      { debut: '09:00', fin: '09:30' },
      { debut: '10:00', fin: '10:30' },
      { debut: '10:30', fin: '11:00' },
    ]);
  });

  it('filters past times today and all dates before today', () => {
    const hours = [{ heure_debut: '09:00', heure_fin: '11:00', duree_analyse_min: 30 }];
    expect(calculerCreneauxLaboratoire(hours, [], '2026-12-06', '2026-12-06', 9 * 60)).toEqual([
      { debut: '09:30', fin: '10:00' },
      { debut: '10:00', fin: '10:30' },
      { debut: '10:30', fin: '11:00' },
    ]);
    expect(calculerCreneauxLaboratoire(hours, [], '2026-12-05', '2026-12-06', 8 * 60)).toEqual([]);
  });
});
