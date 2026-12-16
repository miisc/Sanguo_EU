import {
  applyLiubiao196Command as apply, createLiubiao196State,
  getLiubiao196CampaignFoodRequirement, liubiao196TroopsTotal,
  type Liubiao196Campaign, type Liubiao196Siege, type Liubiao196State, type Liubiao196Troops
} from '../src/simulation/liubiao196';

// Existing pre-R2 fixtures have no seasonal/history evidence. Use the documented
// §6.16 migration defaults, not today's month or retroactive launch strength.
export function nonwinterCampaignSnapshots(troops: Liubiao196Troops): Pick<
  Liubiao196Campaign, 'winterLaunch' | 'withdrawalBaselineTroops'
> {
  return { winterLaunch: false, withdrawalBaselineTroops: liubiao196TroopsTotal(troops) };
}

export function nonwinterSiegeSnapshots(troops: Liubiao196Troops): Pick<
  Liubiao196Siege, 'winterLaunch' | 'winterSiegeEntry' | 'withdrawalBaselineTroops'
    | 'consecutiveSetbacks' | 'consumedKeyNodes'
> {
  return {
    ...nonwinterCampaignSnapshots(troops), winterSiegeEntry: false,
    consecutiveSetbacks: 0, consumedKeyNodes: []
  };
}

// Fixture states are reached only through commands issued by the fixed player faction.
// Test quantities are legal inputs, not new gameplay defaults.
export function createPlayerCampaignRecruitmentState(): Liubiao196State {
  const initial = createLiubiao196State(196);
  const recruited = apply(initial, {
    type: 'recruit', factionId: initial.playerFactionId, cityId: 'xiangyang',
    infantry: 600, cavalry: 0, officerId: 'cai-mao'
  });
  const food = getLiubiao196CampaignFoodRequirement(recruited, 'xiangyang', 'wancheng', 600);
  const recruitmentFood = initial.factions.find((faction) => faction.id === initial.playerFactionId)!.resources.food
    - recruited.factions.find((faction) => faction.id === recruited.playerFactionId)!.resources.food;
  return {
    ...initial,
    factions: initial.factions.map((faction) => faction.id === initial.playerFactionId
      ? { ...faction, resources: { ...faction.resources, food: food + recruitmentFood } } : faction)
  };
}

export function createPlayerCampaignSelectionState(): Liubiao196State {
  const initial = createPlayerCampaignRecruitmentState();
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
        state = notification.siegeDecision
          ? apply(state, { type: 'continue-siege', factionId: state.playerFactionId, siegeId: notification.siegeDecision.siegeId })
          : apply(state, { type: 'acknowledge-notification', notificationId: notification.id });
      }
    }
  }
  return state;
}
