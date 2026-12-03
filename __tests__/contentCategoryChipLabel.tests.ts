import {categoryChipLabel} from '../src/features/content/logic/categoryTree';

describe('texte des chips de catégorie', () => {
  it('nom et total (descendants compris)', () => {
    expect(categoryChipLabel('Musique', 32, true)).toBe('Musique · 32');
  });
  it('sans compteur demandé ou total nul : nom seul', () => {
    expect(categoryChipLabel('Musique', 32, false)).toBe('Musique');
    expect(categoryChipLabel('Vide', 0, true)).toBe('Vide');
  });
});
