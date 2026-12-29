import { describe, expect, it } from 'vitest';
import type { Ingredient, Instruction, Recipe } from '../types/recipe';
import { formatIngredient } from './formatIngredient';
import { formatRecipeText, mailUrl, whatsAppUrl } from './shareRecipe';
import { aggregateIngredients } from './shoppingList';

const ui: Ingredient = { ingredientName: 'Grote ui', amount: 1, unit: 'PIECE' };
const rijst: Ingredient = { ingredientName: 'Risottorijst', amount: 150, unit: 'GRAMS' };
const zout: Ingredient = { ingredientName: 'Zout', amount: null, unit: 'SNIF' };

function step(overrides: Partial<Instruction> = {}): Instruction {
  return {
    step: 1,
    action: 'CUT',
    description: 'Snijd de ui fijn.',
    duration: 5,
    appliance: '',
    ingredients: [ui],
    ...overrides,
  };
}

const risotto: Recipe = {
  name: 'Risotto',
  description: 'Lekker met een glas witte wijn.',
  serves: 2,
  createdBy: 'kok@example.com',
  createdAt: '2026-12-01T18:00:00',
  instructions: [
    step({
      step: 2,
      action: 'BAKE',
      description: 'Bak de ui glazig en voeg de rijst en het zout toe.',
      duration: 10,
      appliance: 'pan',
      ingredients: [rijst, zout],
    }),
    step(),
  ],
};

describe('formatRecipeText', () => {
  it('zet het hele recept in de tekst, met de stappen op volgorde en zonder eigenaar of datum', () => {
    expect(formatRecipeText(risotto)).toBe(
      `Risotto
Voor 2 personen

Lekker met een glas witte wijn.

Ingrediënten
- Grote ui (1 stuk)
- Risottorijst (150 gram)
- Zout (snufje)

Bereiding
1. Snijd de ui fijn.
   Snijden · 5 min — Grote ui (1 stuk)
2. Bak de ui glazig en voeg de rijst en het zout toe.
   Bakken · 10 min · pan — Risottorijst (150 gram), Zout (snufje)`,
    );
  });

  it('telt ingrediënten op zoals de boodschappenlijst', () => {
    const recipe = {
      ...risotto,
      instructions: [step(), step({ step: 2, ingredients: [{ ...ui, amount: 2 }, zout] })],
    };
    const text = formatRecipeText(recipe);

    expect(text).toContain('Ingrediënten\n- Grote ui (3 stuk)\n- Zout (snufje)\n\n');
    for (const item of aggregateIngredients(recipe)) {
      expect(text).toContain(`\n- ${formatIngredient(item)}\n`);
    }
  });

  it('deelt een recept zonder stappen, zonder lege kopjes', () => {
    expect(formatRecipeText({ ...risotto, instructions: [] })).toBe(
      'Risotto\nVoor 2 personen\n\nLekker met een glas witte wijn.',
    );
  });

  it.each([{ leeg: null }, { leeg: '' }, { leeg: ' \n' }])(
    'laat lege gegevens weg ($leeg)',
    ({ leeg }) => {
      // De API geeft null terug voor lege velden, al zeggen de types van niet.
      const empty = leeg as string;
      const recipe = {
        ...risotto,
        description: empty,
        serves: null as unknown as number,
        instructions: [
          step({ description: empty, appliance: empty, duration: 0, ingredients: [] }),
          step({
            step: 2,
            action: null as unknown as Instruction['action'],
            duration: null as unknown as number,
            appliance: empty,
            ingredients: [],
          }),
          step({
            step: 3,
            action: null as unknown as Instruction['action'],
            description: empty,
            duration: 0,
            appliance: empty,
            ingredients: [{ ingredientName: 'Peper', amount: null, unit: null }],
          }),
        ],
      };

      expect(formatRecipeText(recipe)).toBe(
        'Risotto\n\nIngrediënten\n- Peper\n\nBereiding\n1. Snijden\n2. Snijd de ui fijn.\n3. Peper',
      );
    },
  );

  it('schrijft een persoon in enkelvoud', () => {
    expect(formatRecipeText({ ...risotto, serves: 1 })).toContain('Voor 1 persoon\n');
  });

  it('laat een stapbeschrijving van meer regels inspringen, ook bij twee cijfers', () => {
    const recipe = {
      ...risotto,
      instructions: [step({ step: 10, description: 'Snijd de ui.\n\nLaat staan.' })],
    };

    expect(formatRecipeText(recipe)).toContain(
      '10. Snijd de ui.\n\n    Laat staan.\n    Snijden · 5 min — ',
    );
  });
});

describe('links', () => {
  const special = 'Crème & co #1 + 50% = één?\n\n- Zout; "snufje"';

  it('geeft bijzondere tekens ongewijzigd door aan WhatsApp, zonder ontvanger', () => {
    const url = new URL(whatsAppUrl(special));

    expect(url.origin + url.pathname).toBe('https://wa.me/');
    expect([...url.searchParams]).toEqual([['text', special]]);
  });

  it('geeft bijzondere tekens ongewijzigd door aan e-mail, zonder ontvanger', () => {
    const url = mailUrl('Vis & friet #1 100%', special);
    const [address, query] = url.split('?');
    const fields = query.split('&').map((field) => field.split('=').map(decodeURIComponent));

    expect(address).toBe('mailto:');
    // Een mailprogramma leest + als plusteken, dus een spatie moet %20 zijn.
    expect(url).not.toContain('+');
    expect(fields).toEqual([
      ['subject', 'Vis & friet #1 100%'],
      ['body', special.replaceAll('\n', '\r\n')],
    ]);
  });
});
