// Generated from docs/rules/05_diplomacy.md; do not edit by hand.
export type DiplomacyParameters = Readonly<{ proposalDays: number; responseDay: number; favorMax: number; favorMin: number; giftCostGold: number; giftFavorDelta: number; giftProtectionDays: number; giftCooldownDays: number; submissionMaxCities: number; submissionFavorThreshold: number; submissionForceDivisor: number; submissionRejectFavorDelta: number; submissionCooldownDays: number; mergedPersonLoyalty: number; aidFavorThreshold: number; aidGoldRatePercent: number; aidGoldCap: number; aidFoodRatePercent: number; aidFoodCap: number; aidRejectFavorDelta: number; aidCooldownDays: number; truceDays: number; breakFavorDelta: number; breakReputationDelta: number; breakCooldownDays: number }>;

export const diplomacyParams: DiplomacyParameters = {
  "proposalDays": 31,
  "responseDay": 7,
  "favorMax": 100,
  "favorMin": 0,
  "giftCostGold": 200,
  "giftFavorDelta": 10,
  "giftProtectionDays": 30,
  "giftCooldownDays": 30,
  "submissionMaxCities": 1,
  "submissionFavorThreshold": 60,
  "submissionForceDivisor": 2,
  "submissionRejectFavorDelta": -20,
  "submissionCooldownDays": 30,
  "mergedPersonLoyalty": 40,
  "aidFavorThreshold": 50,
  "aidGoldRatePercent": 25,
  "aidGoldCap": 500,
  "aidFoodRatePercent": 25,
  "aidFoodCap": 1000,
  "aidRejectFavorDelta": -10,
  "aidCooldownDays": 30,
  "truceDays": 60,
  "breakFavorDelta": -30,
  "breakReputationDelta": -10,
  "breakCooldownDays": 30
};
