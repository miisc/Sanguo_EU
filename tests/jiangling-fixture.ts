import {
  applyLiubiao196Command as apply, createLiubiao196State,
  getLiubiao196CampaignFoodRequirement
} from '../src/simulation/liubiao196';

// Fixture states are reached only through commands issued by the fixed player faction.
// Test quantities are legal inputs, not new gameplay defaults.
export function createPlayerCampaignSelectionState() {
  const initial = createLiubiao196State(196);
  return apply(initial, {
    type: 'recruit', factionId: initial.playerFactionId, cityId: 'xiangyang',
    infantry: 600, cavalry: 0, officerId: 'cai-mao'
  });
}

export function createPlayerOccupiedWanchengState() {
  let state = createPlayerCampaignSelectionState();
  const food = getLiubiao196CampaignFoodRequirement(state, 'xiangyang', 'wancheng', 600);
  state = apply(state, {
    type: 'launch-campaign', factionId: state.playerFactionId, fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'cai-mao', deputyId: 'liu-biao', infantry: 600, cavalry: 0, navy: 0, food
  });
  // 夹具只验证占领后的可见状态；把目标城降到最低可行防御，确保单日围城即可破城。
  state = {
    ...state,
    cities: state.cities.map((city) => city.id === 'wancheng'
      ? { ...city, fort: 0, fixedGarrison: 0, movableGarrison: { infantry: 1, cavalry: 0, navy: 0 } }
      : city),
    factions: state.factions.map((faction) => faction.id === state.playerFactionId
      ? { ...faction, resources: { ...faction.resources, food: faction.resources.food + 10000 } }
      : faction.id === 'zhang-xiu'
        ? { ...faction, resources: { ...faction.resources, gold: 0, food: 0 } }
        : faction)
  };
  // R5：敌方目标到达后先进入围城，再从次日起逐日推进；夹具必须把围城也推进到终局。
  let guard = 0;
  const playerActive = () => state.campaigns.some((item) => item.factionId === state.playerFactionId)
    || state.sieges.some((item) => item.factionId === state.playerFactionId);
  while (playerActive()) {
    if (guard++ > 60) throw new Error('createPlayerOccupiedWanchengState: siege did not resolve');
    state = apply(state, { type: 'advance-day' });
    if (playerActive()) {
      for (const notification of [...state.notifications]) {
        state = apply(state, { type: 'acknowledge-notification', notificationId: notification.id });
      }
    }
  }
  return state;
}
