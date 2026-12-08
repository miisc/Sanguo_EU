// Generated from docs/rules/10_identity.md; do not edit by hand.
export type IdentityActionParameters = Readonly<{
  visit: Readonly<{ cooldownDays: number; favorBase: number; charismaDivisor: number; trustDelta: number; relationInitial: number; relationFloor: number; relationCap: number }>;
  recruit: Readonly<{ favorThreshold: number; reputationMargin: number; successLoyalty: number; successReputationDelta: number; failureFavorDelta: number; cooldownDays: number }>;
  gift: Readonly<{ costGold: number; favorDelta: number; cooldownDays: number; relationCap: number }>;
}>;

export const identityActionParams: IdentityActionParameters = {
  "visit": {
    "cooldownDays": 30,
    "favorBase": 5,
    "charismaDivisor": 20,
    "trustDelta": 2,
    "relationInitial": 50,
    "relationFloor": 0,
    "relationCap": 100
  },
  "recruit": {
    "favorThreshold": 60,
    "reputationMargin": 100,
    "successLoyalty": 50,
    "successReputationDelta": 5,
    "failureFavorDelta": -10,
    "cooldownDays": 30
  },
  "gift": {
    "costGold": 100,
    "favorDelta": 5,
    "cooldownDays": 30,
    "relationCap": 100
  }
};
