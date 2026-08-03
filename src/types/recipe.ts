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
  SNIF: 'Snif',
  TABLESPOON: 'Tablespoon',
  SPOON: 'Spoon',
  PIECE: 'Piece',
  GRAMS: 'Grams',
  MILLILITRES: 'Millilitres',
  CM: 'Cm',
  TO_TASTE: 'To taste',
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
  ADD_INGREDIENT: 'Add ingredient',
  COOK: 'Cook',
  CUT: 'Cut',
  BAKE: 'Bake',
  FRY: 'Fry',
  WAIT: 'Wait',
  WHISK: 'Whisk',
  SERVE: 'Serve',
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
