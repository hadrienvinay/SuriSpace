import { describe, expect, it } from 'vitest';
import Action from '@/lib/Action';

const base = { name: 'Air Liquide', ticker: 'AI.PA', price: 180, purchasePrice: 150 };

describe('Action', () => {
  it('convertit les valeurs numériques et applique les défauts', () => {
    const action = new Action({ ...base, quantity: 3 });
    expect(action.quantity).toBe(3);
    expect(action.pe).toBeNull();
    expect(action.dividendYield).toBeNull();
  });

  it('remplace les quantités absentes par 0', () => {
    expect(new Action(base).quantity).toBe(0);
  });

  it('calcule le gain unitaire', () => {
    expect(new Action(base).getGain()).toBe(30);
  });

  it('calcule un gain négatif quand le cours a baissé', () => {
    expect(new Action({ ...base, price: 120 }).getGain()).toBe(-30);
  });

  it('calcule le gain en pourcentage', () => {
    expect(new Action(base).getGainPercent()).toBeCloseTo(20, 10);
  });

  it("renvoie null plutôt que d'exploser quand le prix d'achat est 0", () => {
    expect(new Action({ ...base, purchasePrice: 0 }).getGainPercent()).toBeNull();
  });

  it('sérialise tous les champs exposés à l’API', () => {
    const action = new Action({ ...base, quantity: 2, pe: 24.5, dividendYield: 0.02, where: 'PEA' });
    expect(action.toJSON()).toEqual({
      name: 'Air Liquide',
      ticker: 'AI.PA',
      price: 180,
      purchasePrice: 150,
      quantity: 2,
      pe: 24.5,
      dividendYield: 0.02,
      where: 'PEA',
    });
  });
});
