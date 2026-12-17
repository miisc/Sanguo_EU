// Generated from docs/rules/03_economy.md; do not edit by hand.
export type FoodScaleParameters = Readonly<{
  production: Readonly<{ monthlyFoodPerBasePoint: number; autumnHarvestPointsPerThousand: number }>;
  garrison: Readonly<{ dailyFoodPerSoldier: number }>;
  shortage: Readonly<{
    dailyShortageStep: number; dailyRecoveryStep: number; qMaximum: number;
    efficiencyDivisor: number; efficiencyFloorPercent: number; lossDivisor: number;
    maximumDailyLossPercent: number;
  }>;
}>;

export const foodScaleParams: FoodScaleParameters = {
  "production": {
    "monthlyFoodPerBasePoint": 1308,
    "autumnHarvestPointsPerThousand": 2
  },
  "garrison": {
    "dailyFoodPerSoldier": 1
  },
  "shortage": {
    "dailyShortageStep": 1,
    "dailyRecoveryStep": 1,
    "qMaximum": 10,
    "efficiencyDivisor": 20,
    "efficiencyFloorPercent": 50,
    "lossDivisor": 1000,
    "maximumDailyLossPercent": 1
  }
};
