// Generated from docs/rules/03_economy.md; do not edit by hand.
export type DomesticDevelopmentParameters = Readonly<{
  commerce: Readonly<{ maxLevel: number; baseCostGold: number; costPerLevelGold: number; cooldownDays: number; monthlyYieldPerLevel: number }>;
  agriculture: Readonly<{ initialLevel: number; maxLevel: number; baseCostGold: number; costPerLevelGold: number; cooldownDays: number; monthlyYieldPerLevel: number }>;
  fortification: Readonly<{ maxFort: number; increment: number; costGold: number; costFood: number; cooldownDays: number }>;
}>;

export const domesticDevelopmentParams: DomesticDevelopmentParameters = {
  "commerce": {
    "maxLevel": 10,
    "baseCostGold": 100,
    "costPerLevelGold": 50,
    "cooldownDays": 30,
    "monthlyYieldPerLevel": 1
  },
  "agriculture": {
    "initialLevel": 0,
    "maxLevel": 10,
    "baseCostGold": 100,
    "costPerLevelGold": 50,
    "cooldownDays": 30,
    "monthlyYieldPerLevel": 1
  },
  "fortification": {
    "maxFort": 100,
    "increment": 5,
    "costGold": 150,
    "costFood": 100,
    "cooldownDays": 30
  }
};
