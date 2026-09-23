import { normalizeSeed, nextRandom } from './rng';

export type GameDate = Readonly<{ year: number; month: number }>;

export type Resources = Readonly<{
  gold: number;
  food: number;
  manpower: number;
  troops: number;
  recruitmentCapacity: number;
}>;

export type Faction = Readonly<{
  id: string;
  name: string;
  resources: Resources;
  cityIds: readonly string[];
  personIds: readonly string[];
}>;

export type City = Readonly<{
  id: string;
  name: string;
  ownerFactionId: string;
  population: number;
  baseIncome: number;
  foodProduction: number;
  upkeep: number;
  manpowerCapacity: number;
  governance: number;
}>;

export type Person = Readonly<{
  id: string;
  name: string;
  factionId: string;
  role: string;
}>;

export type GameCommand =
  | Readonly<{ type: 'recruit'; factionId: string; cityId: string; amount: number }>
  | Readonly<{ type: 'set-governance'; cityId: string; value: number }>;

export type GameState = Readonly<{
  version: 1;
  seed: number;
  rngState: number;
  date: GameDate;
  factions: readonly Faction[];
  cities: readonly City[];
  persons: readonly Person[];
  commandQueue: readonly GameCommand[];
}>;

const SAVE_VERSION = 1 as const;

function invalidCommand(message: string): never {
  throw new Error(`Invalid command: ${message}`);
}

function invalidSave(message: string): never {
  throw new Error(`Invalid save state: ${message}`);
}

function assertFiniteNonNegative(value: unknown, path: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    invalidSave(`${path} must be a finite non-negative number`);
  }
}

function cloneCommand(command: GameCommand): GameCommand {
  return { ...command };
}

export function createInitialGameState(seed: number): GameState {
  const normalizedSeed = normalizeSeed(seed);
  return {
    version: SAVE_VERSION,
    seed: normalizedSeed,
    rngState: normalizedSeed,
    date: { year: 196, month: 1 },
    factions: [{
      id: 'cao',
      name: 'Cao faction',
      resources: { gold: 100, food: 100, manpower: 100, troops: 0, recruitmentCapacity: 0 },
      cityIds: ['xuchang'],
      personIds: ['cao-cao']
    }],
    cities: [{
      id: 'xuchang',
      name: 'Xuchang',
      ownerFactionId: 'cao',
      population: 1000,
      baseIncome: 20,
      foodProduction: 20,
      upkeep: 2,
      manpowerCapacity: 20,
      governance: 100
    }],
    persons: [{ id: 'cao-cao', name: 'Cao Cao', factionId: 'cao', role: 'ruler' }],
    commandQueue: []
  };
}

function validateCommand(state: GameState, command: unknown): asserts command is GameCommand {
  if (!command || typeof command !== 'object' || typeof (command as { type?: unknown }).type !== 'string') {
    invalidCommand('must be an object with a string type');
  }
  const candidate = command as GameCommand;
  if (candidate.type === 'recruit') {
    if (!state.factions.some((faction) => faction.id === candidate.factionId)) {
      invalidCommand(`factionId "${candidate.factionId}" does not exist`);
    }
    const city = state.cities.find((item) => item.id === candidate.cityId);
    if (!city) {
      invalidCommand(`cityId "${candidate.cityId}" does not exist`);
    }
    if (city.ownerFactionId !== candidate.factionId) {
      invalidCommand(`cityId "${candidate.cityId}" is not owned by factionId "${candidate.factionId}"`);
    }
    if (!Number.isInteger(candidate.amount) || candidate.amount <= 0) {
      invalidCommand('amount must be a positive integer');
    }
    return;
  }

  if (candidate.type === 'set-governance') {
    if (!state.cities.some((city) => city.id === candidate.cityId)) {
      invalidCommand(`cityId "${candidate.cityId}" does not exist`);
    }
    if (!Number.isInteger(candidate.value) || candidate.value < 0 || candidate.value > 100) {
      invalidCommand('governance value must be an integer from 0 to 100');
    }
    return;
  }

  invalidCommand(`unknown type "${(command as { type: unknown }).type}"`);
}

export function queueCommand(state: GameState, command: GameCommand): GameState {
  validateCommand(state, command);
  return { ...state, commandQueue: [...state.commandQueue, cloneCommand(command)] };
}

export const applyCommand = queueCommand;

function applyQueuedCommands(state: GameState): GameState {
  let cities = state.cities.map((city) => ({ ...city }));
  let factions = state.factions.map((faction) => ({
    ...faction,
    resources: { ...faction.resources },
    cityIds: [...faction.cityIds],
    personIds: [...faction.personIds]
  }));

  const recruitedByCity = new Map<string, number>();
  for (const command of state.commandQueue) {
    if (command.type === 'set-governance') {
      cities = cities.map((city) => city.id === command.cityId ? { ...city, governance: command.value } : city);
      continue;
    }

    const city = cities.find((candidate) => candidate.id === command.cityId);
    const faction = factions.find((candidate) => candidate.id === command.factionId);
    if (!city || !faction) {
      throw new Error('Invalid command queue: referenced entity no longer exists');
    }
    const capacity = Math.floor(city.manpowerCapacity * city.governance / 100);
    const remainingCapacity = Math.max(0, capacity - (recruitedByCity.get(city.id) ?? 0));
    const amount = Math.min(command.amount, remainingCapacity, faction.resources.manpower);
    recruitedByCity.set(city.id, (recruitedByCity.get(city.id) ?? 0) + amount);
    faction.resources = {
      ...faction.resources,
      manpower: faction.resources.manpower - amount,
      troops: faction.resources.troops + amount
    };
  }

  return { ...state, cities, factions, commandQueue: [] };
}

export function advanceGameMonth(state: GameState): GameState {
  const commanded = applyQueuedCommands(state);
  const nextRng = nextRandom(commanded.rngState).state;
  const factions = commanded.factions.map((faction) => {
    const cities = commanded.cities.filter((city) => city.ownerFactionId === faction.id);
    const income = cities.reduce((sum, city) => sum + Math.floor(city.baseIncome * city.governance / 100), 0);
    const food = cities.reduce((sum, city) => sum + Math.floor(city.foodProduction * city.governance / 100), 0);
    const upkeep = cities.reduce((sum, city) => sum + city.upkeep, 0);
    const recruitmentCapacity = cities.reduce((sum, city) => sum + Math.floor(city.manpowerCapacity * city.governance / 100), 0);
    const resources = faction.resources;
    return {
      ...faction,
      resources: {
        gold: Math.max(0, resources.gold + income - upkeep),
        food: Math.max(0, resources.food + food - upkeep),
        manpower: Math.max(0, resources.manpower),
        troops: Math.max(0, resources.troops),
        recruitmentCapacity
      }
    };
  });
  const month = commanded.date.month === 12 ? 1 : commanded.date.month + 1;
  return {
    ...commanded,
    rngState: nextRng,
    date: { year: commanded.date.year + (month === 1 ? 1 : 0), month },
    factions
  };
}

function validateLoadedState(value: unknown): GameState {
  if (!value || typeof value !== 'object') invalidSave('root must be an object');
  const candidate = value as Partial<GameState>;
  if (candidate.version !== SAVE_VERSION) invalidSave(`version must be ${SAVE_VERSION}`);
  if (typeof candidate.seed !== 'number') invalidSave('missing seed');
  if (!Number.isInteger(candidate.seed) || candidate.seed < 0) invalidSave('seed must be a non-negative integer');
  if (typeof candidate.rngState !== 'number' || !Number.isInteger(candidate.rngState) || candidate.rngState < 0) invalidSave('rngState must be a non-negative integer');
  if (!candidate.date || typeof candidate.date !== 'object') invalidSave('missing date');
  const date = candidate.date as GameDate;
  if (!Number.isInteger(date.year) || !Number.isInteger(date.month) || date.month < 1 || date.month > 12) invalidSave('date must contain integer year and month 1-12');
  if (date.year < 196 || (date.year === 196 && date.month < 1)) invalidSave('date must be 196-01 or later');
  if (!Array.isArray(candidate.factions)) invalidSave('factions must be an array');
  if (!Array.isArray(candidate.cities)) invalidSave('cities must be an array');
  if (!Array.isArray(candidate.persons)) invalidSave('persons must be an array');
  if (!Array.isArray(candidate.commandQueue)) invalidSave('commandQueue must be an array');

  for (const faction of candidate.factions) {
    if (!faction || typeof faction.id !== 'string' || typeof faction.name !== 'string') invalidSave('faction must have string id and name');
    if (!faction.resources || typeof faction.resources !== 'object') invalidSave(`faction "${faction.id}" is missing resources`);
    for (const key of ['gold', 'food', 'manpower', 'troops', 'recruitmentCapacity'] as const) {
      if (!(key in faction.resources)) invalidSave(`faction "${faction.id}" is missing resource ${key}`);
      assertFiniteNonNegative(faction.resources[key], `faction "${faction.id}" resource ${key}`);
    }
    if (!Array.isArray(faction.cityIds) || !Array.isArray(faction.personIds)) invalidSave(`faction "${faction.id}" references must be arrays`);
  }
  for (const city of candidate.cities) {
    if (!city || typeof city.id !== 'string' || typeof city.name !== 'string' || typeof city.ownerFactionId !== 'string') invalidSave('city must have string id, name, and ownerFactionId');
    assertFiniteNonNegative(city.population, `city "${city.id}" population`);
    assertFiniteNonNegative(city.baseIncome, `city "${city.id}" baseIncome`);
    assertFiniteNonNegative(city.foodProduction, `city "${city.id}" foodProduction`);
    assertFiniteNonNegative(city.upkeep, `city "${city.id}" upkeep`);
    assertFiniteNonNegative(city.manpowerCapacity, `city "${city.id}" manpowerCapacity`);
    if (!Number.isInteger(city.governance) || city.governance < 0 || city.governance > 100) invalidSave(`city "${city.id}" governance must be an integer from 0 to 100`);
  }
  const factionIds = new Set(candidate.factions.map((faction) => faction && typeof faction === 'object' ? faction.id : undefined));
  const cityIds = new Set(candidate.cities.map((city) => city && typeof city === 'object' ? city.id : undefined));
  const personIds = new Set(candidate.persons.map((person) => person && typeof person === 'object' ? person.id : undefined));
  if (factionIds.size !== candidate.factions.length) invalidSave('faction ids must be unique');
  if (cityIds.size !== candidate.cities.length) invalidSave('city ids must be unique');
  if (personIds.size !== candidate.persons.length) invalidSave('person ids must be unique');
  for (const city of candidate.cities) if (!factionIds.has(city.ownerFactionId)) invalidSave(`city "${city.id}" references missing faction "${city.ownerFactionId}"`);
  for (const person of candidate.persons) {
    if (!person || typeof person.id !== 'string' || typeof person.name !== 'string' || typeof person.factionId !== 'string' || typeof person.role !== 'string') invalidSave('person must have string id, name, factionId, and role');
    if (!factionIds.has(person.factionId)) invalidSave(`person "${person.id}" references missing faction "${person.factionId}"`);
  }
  for (const faction of candidate.factions) {
    if (faction.cityIds.some((id: string) => !cityIds.has(id))) invalidSave(`faction "${faction.id}" references a missing city`);
    if (faction.personIds.some((id: string) => !personIds.has(id))) invalidSave(`faction "${faction.id}" references a missing person`);
  }
  for (const command of candidate.commandQueue) validateCommand({ ...candidate, factions: candidate.factions, cities: candidate.cities, persons: candidate.persons, commandQueue: [] } as GameState, command);
  return JSON.parse(JSON.stringify(candidate)) as GameState;
}

export function serializeGameState(state: GameState): string {
  validateLoadedState(state);
  return JSON.stringify(state);
}

export function deserializeGameState(serialized: string): GameState {
  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch {
    invalidSave('must be valid JSON');
  }
  return validateLoadedState(value);
}
