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
  id?: string;
  ingredientName: string;
  /** null als de hoeveelheid of eenheid niet is ingevuld. */
  amount: number | null;
  unit: Unit | null;
}

export interface Instruction {
  id?: string;
  step: number;
  action: Action;
  description: string;
  ingredients: Ingredient[];
  duration: number;
  appliance: string;
}

export interface Recipe {
  id?: string;
  name: string;
  description: string;
  serves: number;
  /** E-mailadres van de eigenaar; de API vult dit in. */
  createdBy?: string | null;
  /** Lokale tijd van de server, zonder tijdzone. */
  createdAt?: string | null;
  instructions: Instruction[];
}

export interface MadeSummary {
  count: number;
  /** Lokale tijd van de server, zonder tijdzone; null als het recept nog niet gekookt is. */
  lastMadeAt: string | null;
}

export interface LastMade {
  recipeId: string;
  lastMadeAt: string;
}
