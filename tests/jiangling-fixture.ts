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
  while (state.campaigns.length > 0) {
    state = apply(state, { type: 'advance-day' });
    if (state.campaigns.length > 0) {
      for (const notification of state.notifications) {
        state = apply(state, { type: 'acknowledge-notification', notificationId: notification.id });
      }
    }
  }
  return state;
}
