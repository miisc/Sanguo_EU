import {
  applyLiubiao196Command as apply, createLiubiao196State,
  getLiubiao196CampaignFoodRequirement
} from '../src/simulation/liubiao196';

// No ownership injection: recruit, march along the documented road, settle battle.
// Test quantities are legal inputs, not new gameplay defaults.
export function createOccupiedJianglingState() {
  let state = createLiubiao196State(196);
  state = apply(state, { type: 'recruit', factionId: 'jingnan-gentry', cityId: 'changsha', infantry: 500, cavalry: 0, officerId: 'jingnan-commander' });
  state = apply(state, { type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', infantry: 600, cavalry: 0, officerId: 'cai-mao' });
  state = apply(state, {
    type: 'launch-campaign', factionId: 'jingnan-gentry', fromCityId: 'changsha', targetCityId: 'jiangling',
    commanderId: 'jingnan-commander', deputyId: 'jingnan-commander', infantry: 500, cavalry: 0, navy: 0,
    food: getLiubiao196CampaignFoodRequirement(state, 'changsha', 'jiangling', 500)
  });
  const days = state.campaigns[0]!.remainingDays;
  for (let day = 0; day < days; day += 1) state = apply(state, { type: 'advance-day' });
  return state;
}

export function createJianglingSelectionState() {
  let state = createOccupiedJianglingState();
  for (const notification of state.notifications) {
    state = apply(state, { type: 'acknowledge-notification', notificationId: notification.id });
  }
  return state;
}
