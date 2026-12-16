// Generated from campaign pacing and siege parameters in docs/rules/; do not edit by hand.
export type CampaignParameters = Readonly<{
  simultaneousBase: number;
  citiesPerAdditionalCampaign: number;
  factionFoodSafetyNumerator: number;
  factionFoodSafetyDenominator: number;
  minimumOriginReservePercent: number;
  npcMinimumDepartureMorale: number;
  winterMonths: readonly number[];
  marchMultiplierNumerator: number;
  marchMultiplierDenominator: number;
  carriedSiegeDays: number;
  foodMultiplierNumerator: number;
  foodMultiplierDenominator: number;
  decisionSiegeDay: number;
  playerLowMoraleThreshold: number;
  playerLossThresholdPercent: number;
  npcStrengthWithdrawalPercent: number;
  npcMoraleWithdrawalThreshold: number;
  npcConsecutiveSetbacks: number;
  fatiguePerCommittedLaunch: number;
  fatigueMaximum: number;
  fatigueRecoveryIntervalDays: number;
  fatigueRecoveryAmount: number;
  fatigueDepartureMoraleFloor: number;
  status: 'inferred';
}>;

export const campaignParameters: CampaignParameters = {
  simultaneousBase: 1,
  citiesPerAdditionalCampaign: 6,
  factionFoodSafetyNumerator: 3,
  factionFoodSafetyDenominator: 2,
  minimumOriginReservePercent: 25,
  npcMinimumDepartureMorale: 50,
  winterMonths: [10,11,12],
  marchMultiplierNumerator: 5,
  marchMultiplierDenominator: 4,
  carriedSiegeDays: 10,
  foodMultiplierNumerator: 5,
  foodMultiplierDenominator: 4,
  decisionSiegeDay: 10,
  playerLowMoraleThreshold: 50,
  playerLossThresholdPercent: 25,
  npcStrengthWithdrawalPercent: 50,
  npcMoraleWithdrawalThreshold: 40,
  npcConsecutiveSetbacks: 2,
  fatiguePerCommittedLaunch: 10,
  fatigueMaximum: 30,
  fatigueRecoveryIntervalDays: 5,
  fatigueRecoveryAmount: 1,
  fatigueDepartureMoraleFloor: 40,
  status: 'inferred'
};
