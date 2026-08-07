export const UNITS = [
  'SNIF',
  'TABLESPOON',
  'SPOON',
  'PIECE',
  'GRAMS',
  'MILLILITRES',
  'CM',
  'TO_TASTE',
] as const;

export type Unit = (typeof UNITS)[number];

export const UNIT_LABELS: Record<Unit, string> = {
  SNIF: 'Snufje',
  TABLESPOON: 'Eetlepel',
  SPOON: 'Lepel',
  PIECE: 'Stuk',
  GRAMS: 'Gram',
  MILLILITRES: 'Milliliter',
  CM: 'Cm',
  TO_TASTE: 'Naar smaak',
};

export const NON_ADDITIVE_UNITS: ReadonlySet<Unit> = new Set(['SNIF', 'TO_TASTE']);

export const ACTIONS = [
  'ADD_INGREDIENT',
  'COOK',
  'CUT',
  'BAKE',
  'FRY',
  'WAIT',
  'WHISK',
  'SERVE',
] as const;

export type Action = (typeof ACTIONS)[number];

export const ACTION_LABELS: Record<Action, string> = {
  ADD_INGREDIENT: 'Ingrediënt toevoegen',
  COOK: 'Koken',
  CUT: 'Snijden',
  BAKE: 'Bakken',
  FRY: 'Braden',
  WAIT: 'Wachten',
  WHISK: 'Kloppen',
  SERVE: 'Serveren',
};

export interface Ingredient {
  id?: number;
  ingredientName: string;
  amount: number;
  unit: Unit;
}

export interface Instruction {
  id?: number;
  step: number;
  action: Action;
  description: string;
  ingredients: Ingredient[];
  duration: number;
  appliance: string;
}

export interface Recipe {
  id?: number;
  name: string;
  description: string;
  serves: number;
  instructions: Instruction[];
}
