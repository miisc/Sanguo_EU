import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Liubiao196 from '../src/Liubiao196';
import { domesticDevelopmentParams } from '../src/simulation/generated/domesticDevelopmentParams';
import { liubiao196FacilitySlots, liubiao196GrowthParams } from '../src/simulation/growthCatalog';
import { worldNoticeDurationMs } from '../src/simulation/generated/worldNoticeDuration';
import { campaignParameters } from '../src/simulation/generated/campaignParameters';
import { getLiubiao196CampaignDepartureMorale, getLiubiao196FriendlyRoute, getLiubiao196TransferFoodRequirement } from '../src/simulation/liubiao196';
import { createPlayerCampaignSelectionState, nonwinterCampaignSnapshots, nonwinterSiegeSnapshots } from './jiangling-fixture';
import { assert, test } from './test-harness';
import { applyLiubiao196Command, createLiubiao196State, deserializeLiubiao196State, getLiubiao196CampaignFoodRequirement, getLiubiao196CampaignTravelDays, getLiubiao196IntelligenceForObserver, getLiubiao196ExecutePreview, getLiubiao196ProposalPreview, getLiubiao196BattlePreview, getLiubiao196InstantDiplomacyPreview, getLiubiao196DiplomacyCooldownRemaining, getLiubiao196AdviserRecommendations, liubiao196DiplomacyActions, liubiao196DiplomacyActionLabel, liubiao196Roads, liubiao196CivicParams, liubiao196MaxMobilizedPopulationPercent, getLiubiao196CivicActionPreview, getLiubiao196CityPublicOrder, liubiao196RansomAmount, liubiao196AttackPower, liubiao196TroopsTotal, liubiao196CityDefense, serializeLiubiao196State, settleLiubiao196Assault, type Liubiao196Notification, type Liubiao196Siege, type Liubiao196State } from '../src/simulation/liubiao196';

function inspectSelectedCity(cityName: string) {
  const menu = screen.queryByRole('dialog', { name: `${cityName}城市菜单` });
  if (menu) fireEvent.click(within(menu).getByRole('button', { name: '城市详情' }));
  return screen.getByRole('dialog', { name: `${cityName}城市详情` });
}

function renderWithLoadedState(state: Liubiao196State, manuallyPaused = false, beforeLoad?: (button: HTMLElement) => void) {
  cleanup();
  const previousStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear()
    }
  });
  window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', serializeLiubiao196State(state));
  render(<Liubiao196 />);
  if (manuallyPaused) fireEvent.click(screen.getByRole('button', { name: '暂停' }));
  fireEvent.click(screen.getByText('存档'));
  const loadButton = screen.getByRole('button', { name: '读取槽位 1' });
  beforeLoad?.(loadButton);
  loadButton.focus();
  fireEvent.click(loadButton);
  return () => {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  };
}

function pendingUiSiegeReport(resolveRound = true) {
  const initial = createLiubiao196State(36036);
  const state: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 2 },
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, ownerFactionId: 'zhang-xiu', fort: 100, fixedGarrison: 50_000,
          movableGarrison: { infantry: 50_000, cavalry: 0, navy: 0 } } : city),
    persons: initial.persons.map((person) => person.id === 'zhang-xiu'
      ? { ...person, cityId: 'wancheng', office: 'administrator' } : person),
    sieges: [{
      id: 'c36-ui-siege', campaignId: 'c36-ui-campaign', factionId: initial.playerFactionId,
      defenderFactionId: 'zhang-xiu', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: null, infantry: 1_000, cavalry: 0, navy: 0,
      trainingAtLaunch: 50, morale: 70, supplyStatus: 'carried',
      startDate: { year: 196, month: 1, day: 1 }, day: 0, winterLaunch: false, winterSiegeEntry: false,
      withdrawalBaselineTroops: 1_000, consecutiveSetbacks: 0, consumedKeyNodes: []
    }],
    notifications: []
  };
  return resolveRound ? applyLiubiao196Command(state, { type: 'advance-day' }) : state;
}

function ordinaryUiSiegeReport() {
  const initial = createLiubiao196State(51051);
  const state: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 2 },
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, ownerFactionId: 'zhang-xiu', fort: 100, fixedGarrison: 1_000,
          movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } } : city),
    sieges: [{
      id: 'c51-ui-siege', campaignId: 'c51-ui-campaign', factionId: initial.playerFactionId,
      defenderFactionId: 'zhang-xiu', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: null, infantry: 10_000, cavalry: 0, navy: 0,
      trainingAtLaunch: 50, morale: 70, supplyStatus: 'carried',
      startDate: { year: 196, month: 1, day: 1 }, day: 0, winterLaunch: false, winterSiegeEntry: false,
      withdrawalBaselineTroops: 100_000, consecutiveSetbacks: 0, consumedKeyNodes: []
    }],
    notifications: []
  };
  return applyLiubiao196Command(state, { type: 'advance-day' });
}

function uiCaptureReportSnapshot(defenders: 1 | 2) {
  const prepared = pendingUiSiegeReport(false);
  let before: Liubiao196State = {
    ...prepared,
    cities: prepared.cities.map((city) => city.id === 'wancheng'
      ? { ...city, fort: 4, fixedGarrison: defenders, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } } : city)
  };
  const firstRound = applyLiubiao196Command(before, { type: 'advance-day' });
  if (defenders === 2) {
    assert.equal(firstRound.sieges[0]?.day, 1);
    assert.equal(firstRound.cities.find((city) => city.id === 'wancheng')!.fixedGarrison, 1);
    const notice = firstRound.notifications.find((notice) => notice.battleReport)!;
    before = applyLiubiao196Command(firstRound, { type: 'acknowledge-notification', notificationId: notice.id });
  }
  const captured = defenders === 1 ? firstRound : applyLiubiao196Command(before, { type: 'advance-day' });
  assert.equal(captured.cities.find((city) => city.id === 'wancheng')!.ownerFactionId, 'liu-biao');
  assert.equal(captured.sieges.length, 0);
  return { before, captured };
}

function fatiguedUiState(month = 1): Liubiao196State {
  const initial = createLiubiao196State(7070 + month);
  return {
    ...initial,
    date: { year: 196, month, day: 1 },
    factions: initial.factions.map((faction) => faction.id === initial.playerFactionId
      ? { ...faction, resources: { ...faction.resources, food: 100_000 } } : faction),
    cities: initial.cities.map((city) => city.id === 'xiangyang'
      ? { ...city, campaignFatigue: 17, campaignFatigueRecoveryProgress: 3,
          movableGarrison: { ...city.movableGarrison, infantry: 1_000 } } : city)
  };
}

function fundedUiCommandState(): Liubiao196State {
  const initial = createLiubiao196State(196);
  const launchFood = getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', 'wancheng', 600);
  return {
    ...initial,
    factions: initial.factions.map((faction) => faction.id === initial.playerFactionId
      // These flows visibly recruit and transfer before preparing a new launch.
      ? { ...faction, resources: { ...faction.resources, food: launchFood + 1200 } } : faction)
  };
}

type CampaignEntryPath = 'city-menu' | 'permanent-command' | 'city-details';

function quantityState(): Liubiao196State {
  const initial = createLiubiao196State(196);
  return {
    ...initial,
    factions: initial.factions.map((faction) => faction.id === initial.playerFactionId
      ? { ...faction, resources: { gold: 100_000, food: 100_000 } } : faction),
    cities: initial.cities.map((city) => city.id === 'xiangyang'
      ? { ...city, movableGarrison: { infantry: 801, cavalry: 123, navy: 17 } } : city)
  };
}

function openQuantityAction(action: '征兵' | '出征' | '调兵', entry: CampaignEntryPath = 'city-menu') {
  if (entry === 'city-menu') {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const menu = within(screen.getByRole('dialog', { name: '襄阳城市菜单' }));
    fireEvent.click(menu.getByRole('button', { name: '军事' }));
    fireEvent.click(menu.getByRole('button', { name: action }));
  } else if (entry === 'permanent-command') {
    fireEvent.click(within(screen.getByRole('navigation', { name: '常驻指令栏' })).getByRole('button', { name: '军事' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '军事指令' })).getByRole('button', { name: '襄阳' }));
    fireEvent.click(within(screen.getByRole('group', { name: '军事动作' })).getByRole('button', { name: action }));
  } else {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    fireEvent.click(within(inspectSelectedCity('襄阳')).getByRole('button', { name: '军事' }));
  }
  const button = screen.getByRole('button', { name: action === '征兵' ? '确认征兵' : action === '出征' ? '编组并选择地图目标' : '选择友军目的地' });
  return button.closest('form')!;
}

test('QS C-01 action quantities use named integer sliders through every shared player entry', () => {
  for (const entry of ['city-menu', 'permanent-command', 'city-details'] as const) {
    for (const action of ['征兵', '出征', '调兵'] as const) {
      const restore = renderWithLoadedState(quantityState(), true);
      try {
        const form = openQuantityAction(action, entry);
        assert.equal(form.querySelector('input[type="number"]'), null);
        const sliders = within(form).getAllByRole('slider') as HTMLInputElement[];
        assert.equal(sliders.length, action === '征兵' ? 2 : action === '出征' ? 4 : 3);
        for (const slider of sliders) {
          assert.ok(slider.getAttribute('aria-label'));
          assert.equal(slider.step, '1');
          assert.ok(slider.closest('div')?.textContent?.includes(action === '出征' && slider.name === 'food' ? '粮草' : '人'));
          const current = slider.value;
          const speedBefore = screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed');
          slider.focus();
          fireEvent.keyDown(slider, { key: '.', code: 'Period' });
          fireEvent.keyDown(slider, { key: '3' });
          fireEvent.keyDown(slider, { key: ' ', code: 'Space' });
          assert.equal(slider.value, current);
          assert.ok(screen.getByRole('dialog', { name: '襄阳军事' }));
          assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), speedBefore);
        }
      } finally { restore(); }
    }
  }
  const restore = renderWithLoadedState(quantityState(), true);
  try {
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    fireEvent.click(screen.getByRole('button', { name: /颁布全境征兵令/ }));
    const modal = within(screen.getByRole('dialog', { name: '全境征兵令' }));
    assert.equal(modal.queryByRole('spinbutton'), null);
    const share = modal.getByRole('slider', { name: '马军占比' }) as HTMLInputElement;
    assert.equal(share.step, '5');
    assert.equal(share.min, '0');
    assert.equal(share.max, '100');
    assert.ok(modal.getByRole('slider', { name: '襄阳征兵人数' }));
  } finally { restore(); }
});

function openCampaignTargetSelection(entry: CampaignEntryPath, foodDraft?: number, submit = true) {
  if (entry === 'city-menu') {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const menu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(menu).getByRole('button', { name: '军事' }));
    fireEvent.click(within(menu).getByRole('button', { name: '出征' }));
  } else if (entry === 'permanent-command') {
    const commandbar = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
    fireEvent.click(commandbar.getByRole('button', { name: '军事' }));
    const military = screen.getByRole('dialog', { name: '军事指令' });
    fireEvent.click(within(military).getByRole('button', { name: '襄阳' }));
    fireEvent.click(screen.getByRole('button', { name: '出征' }));
  } else {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const details = inspectSelectedCity('襄阳');
    fireEvent.click(within(details).getByRole('button', { name: '出征编组' }));
  }
  const foodInput = screen.getByRole('slider', { name: '粮草' }) as HTMLInputElement;
  if (foodDraft !== undefined) fireEvent.change(foodInput, { target: { value: String(foodDraft) } });
  if (submit) fireEvent.submit(foodInput.closest('form')!);
}

function uiEncounterReportState() {
  const initial = createLiubiao196State(7878);
  const state: Liubiao196State = {
    ...initial,
    cities: initial.cities.map((city) => city.id === 'xiangyang' || city.id === 'wancheng'
      ? { ...city, movableGarrison: { infantry: 1_000, cavalry: 0, navy: 0 } } : city),
    campaigns: [
      {
        id: 'c78-player-campaign', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
        commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 900, cavalry: 0, navy: 0,
        food: 4_000, remainingDays: 3, trainingAtLaunch: 50, morale: 70, supplyStatus: 'carried',
        launchDate: { ...initial.date }, winterLaunch: false, withdrawalBaselineTroops: 900
      },
      {
        id: 'c78-npc-campaign', factionId: 'zhang-xiu', fromCityId: 'wancheng', targetCityId: 'xiangyang',
        commanderId: 'zhang-xiu', deputyId: null, infantry: 300, cavalry: 0, navy: 0,
        food: 4_000, remainingDays: 3, trainingAtLaunch: 50, morale: 70, supplyStatus: 'carried',
        launchDate: { ...initial.date }, winterLaunch: false, withdrawalBaselineTroops: 300
      }
    ]
  };
  const before = applyLiubiao196Command(state, { type: 'advance-day' });
  return { before, encounter: applyLiubiao196Command(before, { type: 'advance-day' }) };
}

test('C-36 capture report snapshot shows actual day-1 and day-2 breach dates after visible load', () => {
  for (const day of [1, 2] as const) {
    const { captured } = uiCaptureReportSnapshot(day);
    const restore = renderWithLoadedState(captured, true);
    try {
      const report = within(screen.getByRole('dialog', { name: '事件通知' })).getByRole('region', { name: '战斗结果详情' });
      assert.match(report.querySelector('.battle-report-date')?.textContent ?? '',
        new RegExp(`196年1月${day + 2}日.*围城第${day}日`));
      assert.equal(report.querySelector<HTMLDetailsElement>('details')!.open, false);
    } finally { restore(); }
  }
});

test('C-37 capture report snapshot retains both commanders after occupation and leaves legacy history unrecorded', () => {
  const { captured } = uiCaptureReportSnapshot(2);
  const defender = captured.persons.find((person) => person.id === 'zhang-xiu')!;
  assert.equal(defender.office, 'none');
  assert.ok(defender.captive || defender.cityId !== 'wancheng');
  const restore = renderWithLoadedState(captured, true);
  try {
    const report = screen.getByRole('region', { name: '战斗结果详情' });
    const summary = report.querySelector('[aria-label="围城战报摘要"]')!;
    assert.match(summary.textContent ?? '', /刘表.*主将 刘表.*张绣.*主将 张绣/);
    fireEvent.click(within(report).getByText('详情'));
    const sides = report.querySelectorAll('.battle-report-sides > section');
    for (const [index, commander] of ['刘表', '张绣'].entries()) {
      const label = [...sides[index]!.querySelectorAll('dt')].find((item) => item.textContent === '主将')!;
      assert.equal(label.nextElementSibling?.textContent, commander);
    }
  } finally { restore(); }

  // An old report cannot borrow the current administrator, even when one exists.
  const ongoing = ordinaryUiSiegeReport();
  const legacy: Liubiao196State = {
    ...ongoing,
    persons: ongoing.persons.map((person) => person.id === 'zhang-xiu'
      ? { ...person, office: 'administrator', cityId: 'wancheng' } : person),
    notifications: ongoing.notifications.map((notice) => {
      if (!notice.battleReport) return notice;
      const { defenderCommanderId, siegeDay, ...oldReport } = notice.battleReport;
      return { ...notice, battleReport: oldReport };
    })
  };
  assert.equal(legacy.persons.find((person) => person.id === 'zhang-xiu')!.office, 'administrator');
  const restoreLegacy = renderWithLoadedState(legacy, true);
  try {
    const report = screen.getByRole('region', { name: '战斗结果详情' });
    assert.match(report.querySelector('.battle-report-date')?.textContent ?? '', /围城天数未记录/);
    assert.doesNotMatch(report.textContent ?? '', /第undefined日|围城第1日|主将 张绣/);
    assert.match(report.querySelector('.siege-report-summary')?.textContent ?? '', /守方 张绣 \/ 主将 守将未记/);
    fireEvent.click(within(report).getByText('详情'));
    assert.match(report.querySelectorAll('.battle-report-sides > section')[1]!.textContent ?? '', /主将守将未记/);
  } finally { restoreLegacy(); }
});

test('C-38 siege report default summary shows both sides troop strengths', () => {
  const state = pendingUiSiegeReport();
  const restore = renderWithLoadedState(state);
  try {
    const summary = screen.getByRole('region', { name: '战斗结果详情' }).querySelector('[aria-label="围城战报摘要"]')!;
    assert.match(summary.textContent ?? '', /攻 1,000 人 \/ 守 100,000 人/);
  } finally { restore(); }
});

test('C-39 capture report snapshot shows actual current-round strengths and losses in summary and details', () => {
  for (const day of [1, 2] as const) {
    const { before, captured } = uiCaptureReportSnapshot(day);
    const army = before.sieges[0]!;
    const targetBefore = before.cities.find((city) => city.id === 'wancheng')!;
    const targetAfter = captured.cities.find((city) => city.id === 'wancheng')!;
    // Expectations come from actual state changes, not the report under test.
    const attackerLosses = army.infantry - targetAfter.movableGarrison.infantry;
    const defenderLosses = targetBefore.fixedGarrison - targetAfter.fixedGarrison;
    assert.ok(attackerLosses > 0 && defenderLosses > 0);
    if (day === 2) assert.notEqual(attackerLosses, 1000 - targetAfter.movableGarrison.infantry);
    const restore = renderWithLoadedState(captured, true);
    try {
      const report = screen.getByRole('region', { name: '战斗结果详情' });
      const readField = (section: Element, label: string) =>
        [...section.querySelectorAll('dt')].find((item) => item.textContent === label)?.nextElementSibling?.textContent;
      const summary = report.querySelector('.siege-report-summary')!;
      assert.equal(readField(summary, '双方兵力'), `攻 ${army.infantry.toLocaleString()} 人 / 守 ${targetBefore.fixedGarrison} 人`);
      assert.equal(readField(summary, '本轮伤亡'), `攻 ${attackerLosses} 人 / 守 ${defenderLosses} 人`);
      fireEvent.click(within(report).getByText('详情'));
      const [attacker, defender] = [...report.querySelectorAll('.battle-report-sides > section')];
      assert.equal(readField(attacker!, '参战兵力'), `${army.infantry.toLocaleString()} 人`);
      assert.equal(readField(defender!, '参战兵力'), `${targetBefore.fixedGarrison} 人`);
      assert.equal(readField(attacker!, '战损兵力'), `${attackerLosses} 人`);
      assert.equal(readField(defender!, '战损兵力'), `${defenderLosses} 人`);
      assert.equal(readField(attacker!, '战后剩余'), `${targetAfter.movableGarrison.infantry} 人`);
      assert.equal(readField(defender!, '战后剩余'), '0 人（被俘）');
      assert.equal(readField(defender!, '城防'), String(targetBefore.fort));
    } finally { restore(); }
  }
});

test('C-39 capture report snapshot distinguishes missing legacy casualties from recorded zero after visible load', () => {
  const { before, captured } = uiCaptureReportSnapshot(1);
  const legacy: Liubiao196State = {
    ...captured,
    notifications: captured.notifications.map((notice) => {
      if (!notice.battleReport) return notice;
      const { casualties, siegeDay, defenderCommanderId, ...oldReport } = notice.battleReport;
      return { ...notice, battleReport: oldReport };
    })
  };
  const zeroCapture = applyLiubiao196Command({
    ...before,
    cities: before.cities.map((city) => city.id === 'wancheng' ? { ...city, fixedGarrison: 0 } : city)
  }, { type: 'advance-day' });
  assert.deepEqual(zeroCapture.notifications.find((notice) => notice.battleReport)!.battleReport!.casualties, {
    attackerInfantry: 0, attackerCavalry: 0, attackerNavy: 0,
    defenderFixedGarrison: 0, defenderMovableGarrison: 0
  });
  for (const [state, recorded] of [[legacy, false], [zeroCapture, true]] as const) {
    const restore = renderWithLoadedState(state, true);
    try {
      const report = within(screen.getByRole('dialog', { name: '事件通知' })).getByRole('region', { name: '战斗结果详情' });
      const summary = report.querySelector('.siege-report-summary')!;
      const losses = [...summary.querySelectorAll('dt')].find((item) => item.textContent === '本轮伤亡')!;
      assert.equal(losses.nextElementSibling?.textContent, recorded ? '攻 0 人 / 守 0 人' : '未记录');
      assert.equal(report.querySelector<HTMLDetailsElement>('details')!.open, false);
      fireEvent.click(within(report).getByText('详情'));
      const lossRows = [...report.querySelectorAll('.battle-report-sides dt')].filter((item) => item.textContent === '战损兵力');
      if (recorded) {
        assert.equal(report.querySelector('.battle-report-note'), null);
        assert.deepEqual(lossRows.map((item) => item.nextElementSibling?.textContent), ['0 人', '0 人']);
      } else {
        assert.equal(report.querySelector('.battle-report-note')?.textContent, '此旧战报未记录战损。');
        assert.equal(lossRows.length, 0);
        assert.equal([...report.querySelectorAll('.battle-report-sides dt')].some((item) =>
          ['步军 / 马军 / 水军损失', '固定 / 可调守军损失', '战后剩余'].includes(item.textContent ?? '')), false);
      }
    } finally { restore(); }
  }
});

test('C-40 siege report default summary shows the current-round fortification change', () => {
  const state = pendingUiSiegeReport();
  const restore = renderWithLoadedState(state);
  try {
    const summary = screen.getByRole('region', { name: '战斗结果详情' }).querySelector('[aria-label="围城战报摘要"]')!;
    const fortRow = [...summary.querySelectorAll('div')].find((row) => row.querySelector('dt')?.textContent === '城防变化');
    assert.equal(fortRow?.querySelector('dd')?.textContent, '0');
  } finally { restore(); }
});

test('C-41 siege report default summary displays the current round victory comparison', () => {
  const state = pendingUiSiegeReport();
  const restore = renderWithLoadedState(state);
  try {
    const summary = screen.getByRole('region', { name: '战斗结果详情' }).querySelector('[aria-label="围城战报摘要"]')!;
    assert.match(summary.textContent ?? '', /攻方战力低于守方防御，本轮攻方受挫/);
  } finally { restore(); }
});

test('C-42 siege report default summary shows the available continue-or-withdraw disposition', () => {
  const state = pendingUiSiegeReport();
  const restore = renderWithLoadedState(state);
  try {
    const dialog = screen.getByRole('dialog', { name: '事件通知' });
    const summary = screen.getByRole('region', { name: '战斗结果详情' }).querySelector('[aria-label="围城战报摘要"]')!;
    assert.match(summary.textContent ?? '', /待选择：继续围城或撤军/);
    assert.ok(within(dialog).getByRole('button', { name: '继续围城' }));
    assert.ok(within(dialog).getByRole('button', { name: '撤军' }));
  } finally { restore(); }
});

test('C-43 siege report details start folded and reveal the complete canonical report when opened', () => {
  const state = pendingUiSiegeReport();
  const canonicalReport = state.notifications.find((notification) => notification.battleReport?.kind === 'siege')!.battleReport!;
  const serializedBefore = serializeLiubiao196State(state);
  const restore = renderWithLoadedState(state);
  try {
    const report = screen.getByRole('region', { name: '战斗结果详情' });
    const details = report.querySelector<HTMLDetailsElement>('.battle-report-details')!;
    assert.equal(details.open, false);
    fireEvent.click(within(details).getByText('详情'));
    assert.equal(details.open, true);
    const factorDetails = canonicalReport.factorDetails ?? [];
    assert.ok(factorDetails.length > 0, 'the canonical siege report has applicable itemized modifiers');
    const renderedFactors = Array.from(report.querySelectorAll('.battle-report-factors span'))
      .map((item) => item.textContent);
    assert.deepEqual(renderedFactors, factorDetails.map((factor) => `${factor.label}：${factor.detail}`),
      'every applicable canonical modifier is available in the expanded report');
    const sides = report.querySelector('.battle-report-sides')!;
    const sideSections = Array.from(sides.querySelectorAll(':scope > section'));
    assert.equal(sideSections.length, 2);
    const readRenderedField = (section: Element, label: string) => {
      const field = Array.from(section.querySelectorAll('dt')).find((item) => item.textContent === label);
      assert.ok(field, `expanded report exposes the ${label} component`);
      return field.nextElementSibling?.textContent ?? '';
    };
    const attacker = sideSections[0]!;
    const defender = sideSections[1]!;
    assert.equal(readRenderedField(attacker, '步军 / 马军 / 水军'),
      `${canonicalReport.infantry.toLocaleString()} / ${canonicalReport.cavalry.toLocaleString()} / ${canonicalReport.navy.toLocaleString()}`);
    assert.equal(readRenderedField(attacker, '进攻战力'),
      canonicalReport.attackPower.toLocaleString(undefined, { maximumFractionDigits: 2 }));
    assert.equal(readRenderedField(defender, '固定守军'), `${canonicalReport.defenderFixedGarrison.toLocaleString()} 人`);
    assert.equal(readRenderedField(defender, '可调守军'), `${canonicalReport.defenderMovableGarrison.toLocaleString()} 人`);
    assert.equal(readRenderedField(defender, '城防'), String(canonicalReport.fort));
    assert.equal(readRenderedField(defender, '防守战力'),
      canonicalReport.defensePower.toLocaleString(undefined, { maximumFractionDigits: 2 }));
    assert.deepEqual(state.notifications.find((notification) => notification.battleReport?.kind === 'siege')!.battleReport, canonicalReport);
    assert.equal(serializeLiubiao196State(state), serializedBefore);
  } finally { restore(); }
});

test('C-97 cycle2 repair expanded reports distinguish ongoing siege withdrawal failure and capture', () => {
  const prepared = pendingUiSiegeReport(false);
  const expired = applyLiubiao196Command({
    ...prepared, sieges: prepared.sieges.map((siege) => ({ ...siege, day: 29 }))
  }, { type: 'advance-day' });
  const collapsed = applyLiubiao196Command({
    ...prepared, sieges: prepared.sieges.map((siege) => ({ ...siege, morale: 1 }))
  }, { type: 'advance-day' });
  const captured = applyLiubiao196Command({
    ...prepared,
    cities: prepared.cities.map((city) => city.id === 'wancheng'
      ? { ...city, fort: 0, fixedGarrison: 1, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } } : city)
  }, { type: 'advance-day' });
  for (const [state, expected] of [
    [pendingUiSiegeReport(), '仍在围攻宛城'], [ordinaryUiSiegeReport(), '仍在围攻宛城'],
    [expired, '返回襄阳'], [collapsed, '返回襄阳'], [captured, '驻守宛城']
  ] as const) {
    const report = state.notifications.find((notice) => notice.battleReport?.kind === 'siege')!.battleReport!;
    assert.equal(report.won, state === captured);
    assert.equal(state.sieges.length > 0, expected.startsWith('仍在'));
    const restore = renderWithLoadedState(state, true);
    try {
      const dialog = screen.getByRole('dialog', { name: '事件通知' });
      fireEvent.click(within(dialog).getByText('详情'));
      const field = [...dialog.querySelectorAll('dt')].find((item) => item.textContent === '进攻部队去向')!;
      assert.match(field.nextElementSibling?.textContent ?? '', new RegExp(expected));
      if (state.sieges.length) assert.doesNotMatch(field.nextElementSibling?.textContent ?? '', /返回|驻守/);
    } finally { restore(); }
  }
});

test('C-98 cycle2 repair notification keyboard focus contains details save load and choices then restores across refresh', async () => {
  const pending = pendingUiSiegeReport();
  let opener!: HTMLElement;
  const restore = renderWithLoadedState(pending, true, (button) => { opener = button; });
  // JSDOM does not synthesize browser Enter activation; dispatch it on the
  // currently focused control, then perform that control's native activation.
  const enter = () => {
    const active = document.activeElement as HTMLElement;
    if (fireEvent.keyDown(active, { key: 'Enter' })) fireEvent.click(active);
  };
  const tab = (backwards = false) => fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: backwards });
  try {
    let dialog = screen.getByRole('dialog', { name: '事件通知' });
    assert.ok(dialog.contains(document.activeElement), 'focus enters the newly opened notification');
    assert.equal(document.activeElement?.textContent, '详情');
    tab(true);
    assert.equal(document.activeElement?.textContent, '围城处置存档', 'closed details hide their save/load controls from Tab');
    tab();
    assert.equal(document.activeElement?.textContent, '详情', 'Tab wraps inside the dialog');
    enter();
    assert.equal(dialog.querySelector<HTMLDetailsElement>('.battle-report-details')!.open, true);
    tab();
    assert.equal(document.activeElement, within(dialog).getByRole('button', { name: '继续围城' }));
    tab();
    assert.equal(document.activeElement, within(dialog).getByRole('button', { name: '撤军' }));
    tab();
    enter();
    tab();
    assert.equal(document.activeElement, within(dialog).getByRole('button', { name: '保存待决槽位 1' }));
    enter();
    assert.ok(within(dialog).getByText('已保存至槽位 1。'));
    const saved = window.localStorage.getItem('sanguo-eu-liubiao196-slot-1')!;
    assert.equal(saved, serializeLiubiao196State(pending));
    tab();
    assert.equal(document.activeElement, within(dialog).getByRole('button', { name: '读取待决槽位 1' }));
    enter();
    dialog = screen.getByRole('dialog', { name: '事件通知' });
    assert.ok(dialog.contains(document.activeElement), 'same-notification reload retains connected modal focus');
    assert.ok(within(dialog).getByText('已读取槽位 1。'));
    // Load a genuinely different pending report through the focused modal control.
    const fresh = applyLiubiao196Command(applyLiubiao196Command(pending, {
      type: 'continue-siege', factionId: pending.playerFactionId, siegeId: pending.sieges[0]!.id
    }), { type: 'advance-day' });
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', serializeLiubiao196State(fresh));
    enter();
    dialog = screen.getByRole('dialog', { name: '事件通知' });
    assert.ok(dialog.contains(document.activeElement), 'a new notification keeps the original restoration target');
    assert.match(dialog.querySelector('.battle-report-date')?.textContent ?? '', /围城第2日/);
    // Tab through all six visible save/load controls, and back around to the choice.
    for (let index = 0; index < 6; index += 1) tab();
    assert.equal(document.activeElement, within(dialog).getByRole('button', { name: '继续围城' }));
    enter();
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    assert.equal(document.activeElement, opener, 'resolution restores the original connected opener, not a removed modal control');
    // Reopen and resolve a second session using only focused modal controls.
    enter();
    dialog = screen.getByRole('dialog', { name: '事件通知' });
    assert.ok(dialog.contains(document.activeElement));
    tab();
    tab();
    assert.equal(document.activeElement, within(dialog).getByRole('button', { name: '撤军' }));
    enter();
    assert.equal(document.activeElement, opener);
    assert.ok((document.activeElement as HTMLElement).isConnected);
  } finally { restore(); }
  const restoreLive = renderWithLoadedState(pendingUiSiegeReport(false));
  try {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const menu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    const transientOpener = within(menu).getByRole('button', { name: '军事' });
    transientOpener.focus();
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 800)); });
    const dialog = screen.getByRole('dialog', { name: '事件通知' });
    assert.equal(transientOpener.isConnected, false, 'the live notification closes the transient city menu');
    assert.ok(dialog.contains(document.activeElement));
    tab();
    assert.equal(document.activeElement, within(dialog).getByRole('button', { name: '继续围城' }));
    enter();
    assert.equal(document.activeElement, screen.getByRole('button', { name: '暂停' }),
      'a disconnected opener restores focus to the visible persistent time control');
  } finally { restoreLive(); }
});

test('C-69 cycle2 repair full-app failed native load preserves the current pending game including date and RNG', () => {
  const state = pendingUiSiegeReport();
  const restore = renderWithLoadedState(state, true);
  try {
    const dialog = screen.getByRole('dialog', { name: '事件通知' });
    fireEvent.click(within(dialog).getByText('围城处置存档'));
    const before = serializeLiubiao196State(state);
    for (const location of ['mismatch', 'pending', 'consumed', 'notification'] as const) {
      const malformed = {
        ...state,
        pendingSiegeDecisions: state.pendingSiegeDecisions.map((decision) =>
          location === 'pending' ? { ...decision, reasons: [['attacker-setback']] } : decision),
        sieges: state.sieges.map((siege) => ({
          ...siege, consumedKeyNodes: siege.consumedKeyNodes.map((node) =>
            location === 'consumed' ? { ...node, reason: ['attacker-setback'] } : node)
        })),
        notifications: state.notifications.map((notice) =>
          notice.siegeDecision && (location === 'notification' || location === 'mismatch')
            ? { ...notice, siegeDecision: { ...notice.siegeDecision,
              reasons: location === 'mismatch' ? ['siege-day'] : [['attacker-setback']] } } : notice)
      };
      window.localStorage.setItem('sanguo-eu-liubiao196-slot-2', JSON.stringify(malformed));
      fireEvent.click(within(dialog).getByRole('button', { name: '读取待决槽位 2' }));
      assert.ok(within(dialog).getByText(/读取失败.*invalid state data/));
      fireEvent.click(within(dialog).getByRole('button', { name: '保存待决槽位 3' }));
      assert.equal(window.localStorage.getItem('sanguo-eu-liubiao196-slot-3'), before,
        `${location}: failed application load preserves every canonical field, including date and RNG`);
    }
    assert.equal(within(dialog).getAllByRole('button', { name: '继续围城' }).length, 1);
    assert.ok(screen.getByText('建安 196年 1月 3日'));
  } finally { restore(); }
});

test('C-77 compact siege presentation preserves canonical report data through save/load and detail expansion', () => {
  const state = pendingUiSiegeReport();
  const reportBefore = state.notifications.find((notification) => notification.battleReport?.kind === 'siege')!.battleReport!;
  const serializedBefore = serializeLiubiao196State(state);
  const restore = renderWithLoadedState(state);
  try {
    const report = screen.getByRole('region', { name: '战斗结果详情' });
    const details = report.querySelector<HTMLDetailsElement>('.battle-report-details')!;
    assert.equal(details.open, false);
    fireEvent.click(within(details).getByText('详情'));
    assert.deepEqual(state.notifications.find((notification) => notification.battleReport?.kind === 'siege')!.battleReport, reportBefore);
    assert.equal(serializeLiubiao196State(state), serializedBefore);
  } finally { restore(); }
});

test('C-78 full-app encounter report has no siege choice while pre-arrival campaign recall remains available', () => {
  const { before, encounter } = uiEncounterReportState();
  assert.ok(encounter.notifications.some((notification) => notification.battleReport?.kind === 'encounter'));
  const recalled = applyLiubiao196Command(before, {
    type: 'recall-campaign', factionId: 'liu-biao', campaignId: 'c78-player-campaign'
  });
  assert.equal(recalled.campaigns.some((campaign) => campaign.id === 'c78-player-campaign'), false);
  const restore = renderWithLoadedState(encounter);
  try {
    const dialog = screen.getByRole('dialog', { name: '事件通知' });
    assert.equal(within(dialog).queryByRole('button', { name: '继续围城' }), null);
    assert.equal(within(dialog).queryByRole('button', { name: '撤军' }), null);
    assert.ok(within(dialog).getByRole('button', { name: '确认' }));
  } finally { restore(); }
});

test('C-49 full-app key-node report blocks time until the player selects a disposition', async () => {
  const state = pendingUiSiegeReport();
  const restore = renderWithLoadedState(state);
  try {
    assert.ok(screen.getByRole('button', { name: '继续围城' }));
    assert.ok(screen.getByText('建安 196年 1月 3日'));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 800)); });
    assert.ok(screen.getByText('建安 196年 1月 3日'));
    fireEvent.click(screen.getByRole('button', { name: '继续围城' }));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 800)); });
    assert.ok(screen.getByText('建安 196年 1月 4日'));
  } finally { restore(); }
});

test('C-94 full-app player-visible save and reload restores one pending siege choice exactly once', async () => {
  const beforeRound = pendingUiSiegeReport(false);
  assert.equal(beforeRound.pendingSiegeDecisions.length, 0);
  const restore = renderWithLoadedState(beforeRound);
  try {
    assert.equal(screen.queryByRole('button', { name: '继续围城' }), null);
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 800)); });
    const liveReport = screen.getByRole('dialog', { name: '事件通知' });
    assert.match(liveReport.querySelector('.battle-report-date')?.textContent ?? '',
      /196年1月3日.*围城第1日/);
    assert.ok(within(liveReport).getByRole('button', { name: '继续围城' }));
    fireEvent.click(within(liveReport).getByText('围城处置存档'));
    fireEvent.click(within(liveReport).getByRole('button', { name: '保存待决槽位 2' }));
    const saved = deserializeLiubiao196State(
      window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!
    );
    assert.deepEqual(saved.date, { year: 196, month: 1, day: 3 },
      'the player-visible save preserves the round reached by the live application clock');
    assert.equal(saved.pendingSiegeDecisions.length, 1);
    assert.equal(saved.notifications.filter((notice) => notice.siegeDecision).length, 1);

    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 800)); });
    assert.ok(screen.getByText('建安 196年 1月 3日'),
      'the initially loaded pending choice blocks time before the round is handled');

    fireEvent.click(screen.getByRole('button', { name: '继续围城' }));
    assert.equal(screen.queryByRole('button', { name: '继续围城' }), null,
      'handling the live choice consumes its visible continue control');
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 2' }));

    assert.ok(within(screen.getByRole('dialog', { name: '事件通知' })).getByText('已读取槽位 2。'));
    assert.ok(screen.getByText('建安 196年 1月 3日'));
    const restoredReport = screen.getByRole('dialog', { name: '事件通知' });
    assert.equal(within(restoredReport).getAllByRole('button', { name: '继续围城' }).length, 1);
    assert.equal(within(restoredReport).getAllByRole('button', { name: '撤军' }).length, 1);
    assert.match(restoredReport.querySelector('.battle-report-date')?.textContent ?? '',
      /196年1月3日.*围城第1日/);

    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 800)); });
    assert.ok(screen.getByText('建安 196年 1月 3日'),
      'after reload the single restored decision still blocks time');
    assert.equal(screen.getAllByRole('button', { name: '继续围城' }).length, 1,
      'the pending report was restored once rather than duplicated');
    fireEvent.click(within(restoredReport).getByText('围城处置存档'));
    fireEvent.click(within(restoredReport).getByRole('button', { name: '读取待决槽位 2' }));
    assert.ok(screen.getByText('建安 196年 1月 3日'));
    assert.equal(screen.getAllByRole('button', { name: '继续围城' }).length, 1,
      'loading again through the modal-visible load control cannot duplicate the choice');

    fireEvent.click(screen.getByRole('button', { name: '撤军' }));
    assert.equal(screen.queryByRole('button', { name: '继续围城' }), null,
      'handling the restored choice consumes the decision');
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 800)); });
    assert.ok(screen.getByText('建安 196年 1月 4日'),
      'time can advance once the restored choice has been handled');
  } finally { restore(); }
});

test('C-51 ordinary siege report is acknowledged without mandatory continue-or-withdraw controls', () => {
  const state = ordinaryUiSiegeReport();
  assert.equal(state.pendingSiegeDecisions.length, 0);
  const restore = renderWithLoadedState(state);
  try {
    const dialog = screen.getByRole('dialog', { name: '事件通知' });
    assert.ok(within(dialog).getByRole('button', { name: '确认' }));
    assert.equal(within(dialog).queryByRole('button', { name: '继续围城' }), null);
    assert.equal(within(dialog).queryByRole('button', { name: '撤军' }), null);
    assert.ok(screen.getByText('本轮无需选择'));
    fireEvent.click(within(dialog).getByRole('button', { name: '确认' }));
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
  } finally { restore(); }
});

test('C-56 cycle2 repair visible manual pause before loading survives either siege choice with feedback', async () => {
  for (const choice of ['继续围城', '撤军']) {
  const state = pendingUiSiegeReport();
  const restore = renderWithLoadedState(state, true);
  try {
    fireEvent.click(within(screen.getByRole('dialog', { name: '事件通知' })).getByRole('button', { name: choice }));
    assert.ok(screen.getByText('命令已执行。'));
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 800)); });
    assert.ok(screen.getByText('建安 196年 1月 3日'),
      'clearing the final report blocker does not override the player manual-pause choice');
  } finally { restore(); }
  }
});

test('C-70 owned-city details show canonical fatigue and its departure-morale impact', () => {
  const restore = renderWithLoadedState(fatiguedUiState());
  try {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const details = inspectSelectedCity('襄阳');
    assert.ok(within(details).getByText('出征疲劳度'));
    assert.match(details.textContent ?? '', /出发士气/);
    assert.match(details.textContent ?? '', /17/);
  } finally { restore(); }
});

function assertSelectedCommanderMorale(state: Liubiao196State) {
  const origin = state.cities.find((city) => city.id === 'xiangyang')!;
  const commander = screen.getByLabelText('主将') as HTMLSelectElement;
  for (const [id, morale] of [['liu-biao', 58], ['cai-mao', 53]] as const) {
    fireEvent.change(commander, { target: { value: id } });
    const person = state.persons.find((person) => person.id === id)!;
    const canonical = getLiubiao196CampaignDepartureMorale(origin, person);
    assert.equal(canonical, morale);
    assert.equal(screen.getByTestId('campaign-fatigue-preview').textContent?.trim(),
      `出发城疲劳度 ${origin.campaignFatigue} · 预计出发士气 ${canonical}`);
    assert.equal(commander.value, id);
  }
}

test('C-71 cycle2 repair city-menu campaign entry tracks selected commander morale', () => {
  const restore = renderWithLoadedState(fatiguedUiState());
  try {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const menu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(menu).getByRole('button', { name: '军事' }));
    fireEvent.click(within(menu).getByRole('button', { name: '出征' }));
    assertSelectedCommanderMorale(fatiguedUiState());
  } finally { restore(); }
});

test('C-72 cycle2 repair permanent campaign entry tracks commander and city reset defaults', () => {
  const base = fatiguedUiState();
  const state = { ...base, cities: base.cities.map((city) => city.id === 'jiangling'
    ? { ...city, movableGarrison: { ...city.movableGarrison, infantry: 600 } } : city) };
  const restore = renderWithLoadedState(state);
  try {
    fireEvent.click(screen.getByRole('button', { name: '军事' }));
    const military = screen.getByRole('dialog', { name: '军事指令' });
    fireEvent.click(within(military).getByRole('button', { name: '襄阳' }));
    fireEvent.click(screen.getByRole('button', { name: '出征' }));
    assertSelectedCommanderMorale(fatiguedUiState());
    fireEvent.click(screen.getByRole('button', { name: '江陵' }));
    const otherCommander = screen.getByLabelText('主将') as HTMLSelectElement;
    const city = state.cities.find((city) => city.id === 'jiangling')!;
    const expected = getLiubiao196CampaignDepartureMorale(city, state.persons.find((person) => person.id === otherCommander.value)!);
    assert.equal(screen.getByTestId('campaign-fatigue-preview').textContent?.trim(),
      `出发城疲劳度 ${city.campaignFatigue} · 预计出发士气 ${expected}`);
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    assert.equal((screen.getByLabelText('主将') as HTMLSelectElement).value, 'liu-biao');
    assert.equal(screen.getByTestId('campaign-fatigue-preview').textContent?.trim(),
      '出发城疲劳度 17 · 预计出发士气 58');
  } finally { restore(); }
});

test('C-73 cycle2 repair city-details campaign entry tracks commander and last-composition defaults', () => {
  const restore = renderWithLoadedState(fatiguedUiState());
  try {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const details = inspectSelectedCity('襄阳');
    fireEvent.click(within(details).getByRole('button', { name: '出征编组' }));
    assertSelectedCommanderMorale(fatiguedUiState());
    fireEvent.click(screen.getByRole('button', { name: '编组并选择地图目标' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    assert.equal((screen.getByLabelText('主将') as HTMLSelectElement).value, 'cai-mao');
    assert.equal(screen.getByTestId('campaign-fatigue-preview').textContent?.trim(),
      '出发城疲劳度 17 · 预计出发士气 53');
  } finally { restore(); }
});

test('C-74 winter campaign target preview uses rule-calculated travel days and food requirement', () => {
  const initial = fatiguedUiState(campaignParameters.winterMonths[0]!);
  const expectedDays = getLiubiao196CampaignTravelDays(initial, 'xiangyang', 'wancheng');
  const expectedFood = getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', 'wancheng', 600);
  const restore = renderWithLoadedState(initial);
  try {
    openCampaignTargetSelection('city-menu');
    const target = within(screen.getByRole('region', { name: '天下九州战略地图' }))
      .getByRole('button', { name: '宛城' });
    assert.equal((target as HTMLButtonElement).disabled, false);
    fireEvent.pointerEnter(target);
    const hoverCard = document.querySelector<HTMLElement>('.map-hover-card');
    assert.ok(hoverCard, 'hovering the selectable map target renders the visible campaign preview');
    assert.ok(hoverCard.textContent?.includes(`行军 ${expectedDays} 日 · 粮草至少 ${expectedFood.toLocaleString()}`));
  } finally { restore(); }

  const lowFood = {
    ...fatiguedUiState(campaignParameters.winterMonths[0]!),
    factions: initial.factions.map((faction) => faction.id === initial.playerFactionId
      ? { ...faction, resources: { ...faction.resources, food: 100 } } : faction)
  };
  const restoreShortage = renderWithLoadedState(lowFood);
  try {
    openCampaignTargetSelection('city-menu', undefined, false);
    const minimum = getLiubiao196CampaignFoodRequirement(lowFood, 'xiangyang', 'jiangxia', 600);
    const shortage = screen.getByRole('status', { name: '携粮无合法范围' });
    assert.ok(shortage.textContent?.includes(`最低需求 ${minimum.toLocaleString()} 粮草，库存 100，缺少粮草 ${(minimum - 100).toLocaleString()}`),
      'winter shortages below every candidate are explained before map targeting');
    assert.equal((screen.getByRole('button', { name: '编组并选择地图目标' }) as HTMLButtonElement).disabled, true);
  } finally { restoreShortage(); }
});

test('C-93 full-app campaign entry paths show winter travel/food previews and visible shortage feedback', () => {
  for (const entry of ['city-menu', 'permanent-command', 'city-details'] as const) {
    const sufficient = fatiguedUiState(campaignParameters.winterMonths[0]!);
    const expectedDays = getLiubiao196CampaignTravelDays(sufficient, 'xiangyang', 'wancheng');
    const expectedFood = getLiubiao196CampaignFoodRequirement(sufficient, 'xiangyang', 'wancheng', 600);
    const restoreSufficient = renderWithLoadedState(sufficient);
    try {
      openCampaignTargetSelection(entry);
      const target = within(screen.getByRole('region', { name: '天下九州战略地图' }))
        .getByRole('button', { name: '宛城' });
      assert.equal((target as HTMLButtonElement).disabled, false, `${entry}: sufficient-food target is selectable`);
      fireEvent.pointerEnter(target);
      const hoverCard = document.querySelector<HTMLElement>('.map-hover-card');
      assert.ok(hoverCard, `${entry}: full app renders the visible target preview`);
      assert.ok(hoverCard.textContent?.includes(
        `行军 ${expectedDays} 日 · 粮草至少 ${expectedFood.toLocaleString()}`
      ), `${entry}: visible preview reports rule-derived winter travel and food`);
    } finally { restoreSufficient(); }

    const lowFood: Liubiao196State = {
      ...fatiguedUiState(campaignParameters.winterMonths[0]!),
      factions: sufficient.factions.map((faction) => faction.id === sufficient.playerFactionId
        ? { ...faction, resources: { ...faction.resources, food: 100 } } : faction)
    };
    const restoreShortage = renderWithLoadedState(lowFood);
    try {
      openCampaignTargetSelection(entry, undefined, false);
      const minimum = getLiubiao196CampaignFoodRequirement(lowFood, 'xiangyang', 'jiangxia', 600);
      const shortage = screen.getByRole('status', { name: '携粮无合法范围' });
      assert.ok(shortage.textContent?.includes(
        `最低需求 ${minimum.toLocaleString()} 粮草，库存 100，缺少粮草 ${(minimum - 100).toLocaleString()}`
      ), `${entry}: full app visibly reports the helper-derived winter shortage at composition`);
      assert.equal((screen.getByRole('button', { name: '编组并选择地图目标' }) as HTMLButtonElement).disabled, true);
    } finally { restoreShortage(); }
  }
});

test('C-65 full-app world dynamics visibly identifies an NPC withdrawal reason', () => {
  const state = createLiubiao196State(6565);
  const eventTitle = '曹操撤围宛城：连续受挫。';
  const withEvent: Liubiao196State = {
    ...state,
    notifications: [{ id: 'npc-siege-withdraw-c65', kind: 'event', title: eventTitle, pause: false }]
  };
  const restore = renderWithLoadedState(withEvent);
  try {
    const worldDynamics = [...document.querySelectorAll<HTMLElement>('.outliner-group')].find((item) =>
      item.querySelector('summary')?.textContent?.includes('天下动态'))!;
    assert.ok(screen.getByText(eventTitle));
    assert.ok(within(worldDynamics).getByText(eventTitle));
  } finally { restore(); }
});

test('C-92 full app separates report acknowledgement from concurrent siege choices and blocks until all choices are handled', async () => {
  const state = createLiubiao196State(9292);
  const playerOrigins = new Set(state.cities.filter((item) => item.ownerFactionId === state.playerFactionId).map((item) => item.id));
  const pairs = liubiao196Roads.flatMap(([first, second]) => {
    const sourceId = playerOrigins.has(first) ? first : playerOrigins.has(second) ? second : null;
    const targetId = sourceId === first ? second : sourceId === second ? first : null;
    const target = targetId ? state.cities.find((item) => item.id === targetId) : undefined;
    return sourceId && target && target.ownerFactionId !== state.playerFactionId
      ? [{ sourceId, targetId: target.id, defenderFactionId: target.ownerFactionId }]
      : [];
  }).filter((pair, index, all) => all.findIndex((other) => other.targetId === pair.targetId) === index).slice(0, 2);
  assert.equal(pairs.length, 2);
  const pending = applyLiubiao196Command({
    ...state,
    date: { year: 196, month: 1, day: 2 },
    cities: state.cities.map((item) => pairs.some((pair) => pair.targetId === item.id)
      ? { ...item, fort: 100, fixedGarrison: 100_000, movableGarrison: { infantry: 100_000, cavalry: 0, navy: 0 } }
      : item),
    sieges: pairs.map((pair, index) => ({
      id: `c92-siege-${index}`, campaignId: `c92-campaign-${index}`, factionId: state.playerFactionId,
      defenderFactionId: pair.defenderFactionId, fromCityId: pair.sourceId, targetCityId: pair.targetId,
      commanderId: 'liu-biao', deputyId: null, infantry: 10_000, cavalry: 0, navy: 0,
      trainingAtLaunch: 50, morale: 70, supplyStatus: 'carried',
      startDate: { year: 196, month: 1, day: 1 }, day: 0, winterLaunch: false, winterSiegeEntry: false,
      withdrawalBaselineTroops: 10_000, consecutiveSetbacks: 0, consumedKeyNodes: []
    })),
    notifications: []
  }, { type: 'advance-day' });
  assert.equal(pending.pendingSiegeDecisions.length, 2);
  const ordinaryReport = ordinaryUiSiegeReport().notifications.find((notice) =>
    notice.battleReport?.kind === 'siege' && !notice.siegeDecision);
  assert.ok(ordinaryReport, 'fixture provides an ordinary report acknowledgement with no siege choice');
  const restore = renderWithLoadedState({
    ...pending,
    notifications: [ordinaryReport, ...pending.notifications]
  });
  try {
    const ordinaryDialog = screen.getByRole('dialog', { name: '事件通知' });
    assert.ok(within(ordinaryDialog).getByRole('region', { name: '战斗结果详情' }));
    assert.equal(within(ordinaryDialog).queryByRole('button', { name: '继续围城' }), null,
      'ordinary report acknowledgement does not present a siege decision');
    fireEvent.click(within(ordinaryDialog).getByRole('button', { name: '确认' }));
    const firstReport = screen.getByRole('dialog', { name: '事件通知' });
    const firstDecision = firstReport.querySelector('.battle-report-date')?.textContent ?? '';
    assert.ok(within(firstReport).getByRole('button', { name: '继续围城' }),
      'clearing ordinary acknowledgement exposes the independent pending choice');
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 800)); });
    assert.ok(screen.getByText('建安 196年 1月 3日'), 'the unresolved first choice still blocks the next day');
    fireEvent.click(within(firstReport).getByRole('button', { name: '继续围城' }));
    const secondReport = screen.getByRole('dialog', { name: '事件通知' });
    const secondDecision = secondReport.querySelector('.battle-report-date')?.textContent ?? '';
    assert.ok(firstDecision.length > 0 && secondDecision.length > 0 && firstDecision !== secondDecision,
      'the second independent siege report is surfaced after resolving the first');
    assert.ok(within(secondReport).getByRole('button', { name: '撤军' }));
    assert.ok(screen.getByText('建安 196年 1月 3日'));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 800)); });
    assert.ok(screen.getByText('建安 196年 1月 3日'),
      'time stays stopped while the second siege choice remains unresolved');
    const remainingReport = screen.getByRole('dialog', { name: '事件通知' });
    fireEvent.click(within(remainingReport).getByRole('button', { name: '撤军' }));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 800)); });
    assert.ok(screen.getByText('建安 196年 1月 4日'),
      'the next day advances only after the final concurrent siege choice is handled');
  } finally {
    restore();
  }
});

type UiBattleCampaign = NonNullable<Liubiao196State['campaigns'][number]>;

// 旧 UI 用例断言的是一次完整攻城结算后的战报/日志；R5 的逐日围城另由模拟层用例覆盖。
function uiSettleAssault(state: Liubiao196State, campaign: UiBattleCampaign): Liubiao196State {
  const target = state.cities.find((city) => city.id === campaign.targetCityId)!;
  const commander = state.persons.find((person) => person.id === campaign.commanderId) ?? null;
  const troops = { infantry: campaign.infantry, cavalry: campaign.cavalry, navy: campaign.navy };
  const attack = commander && commander.status === 'alive'
    ? liubiao196AttackPower(liubiao196TroopsTotal(troops), commander, campaign.trainingAtLaunch)
    : liubiao196TroopsTotal(troops);
  const defense = liubiao196CityDefense(target);
  return settleLiubiao196Assault({ ...state, campaigns: [], sieges: [] }, campaign, target,
    attack, defense, attack >= defense, undefined, 'assault', 'plain', undefined, []);
}

test('renders the nine-province 196 Liu Biao map and selected-city information', () => {
  cleanup();
  const { container } = render(<Liubiao196 />);

  assert.ok(screen.getByRole('heading', { name: '三国志：刘表 196' }));
  assert.equal(screen.getByRole('button', { name: '1×' }).getAttribute('aria-pressed'), 'true');
  assert.ok(screen.getByRole('img', { name: '天下九州战略地图' }));
  const initialState = createLiubiao196State(196);
  const intelligence = getLiubiao196IntelligenceForObserver(initialState, 'liu-biao');
  const knownCityIds = new Set(intelligence.filter((entry) => entry.everObserved).map((entry) => entry.cityId));
  assert.equal(container.querySelectorAll('.liubiao-city').length, initialState.cities.length);
  assert.ok(knownCityIds.size < initialState.cities.length);
  assert.equal(container.querySelectorAll('.atlas-river').length, 0);
  assert.equal(container.querySelectorAll('.atlas-province-label').length, 0);
  assert.equal(container.querySelectorAll('.atlas-province').length, 0);
  const unknownCity = initialState.cities.find((city) => !knownCityIds.has(city.id));
  assert.ok(unknownCity);
  assert.ok(screen.getByRole('button', { name: unknownCity.name }));
  fireEvent.click(screen.getByRole('button', { name: unknownCity.name }));
  const unknownCityPanel = inspectSelectedCity(unknownCity.name);
  assert.match(unknownCityPanel.textContent ?? '', /归属与城市数值未知/);
  assert.doesNotMatch(unknownCityPanel.textContent ?? '', /人口|守军|城防|土地/);
  assert.ok(screen.getByRole('button', { name: '襄阳' }));
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  assert.ok(within(factionPanel).getByText('势力概览'));
  assert.match(factionPanel.textContent ?? '', /蔡瑁襄阳/);
  assert.equal(within(factionPanel).queryByText('朝中派系'), null);
  fireEvent.click(within(factionPanel).getByRole('button', { name: '城市' }));
  const initialCityPanel = inspectSelectedCity('襄阳');
  assert.doesNotMatch(initialCityPanel.textContent ?? '', /秋收/);
  fireEvent.click(within(initialCityPanel).getByRole('button', { name: '势力' }));
  assert.ok(screen.getByRole('dialog', { name: '刘表势力详情' }));
  fireEvent.click(screen.getByRole('button', { name: '宛城' }));
  const cityPanel = inspectSelectedCity('宛城');
  assert.ok(within(cityPanel).getByText('驻守人物'));
  assert.ok(screen.getByRole('heading', { name: '局势概览' }));
  assert.ok(screen.getByRole('heading', { name: '宛城' }));
  assert.ok(screen.getByText('张绣', { selector: '.province-owner' }));
  assert.ok(within(cityPanel).getByText('70'));
  fireEvent.click(within(cityPanel).getByRole('button', { name: '关闭城市详情' }));
  assert.equal(screen.queryByRole('dialog', { name: '宛城城市详情' }), null);
  assert.equal(screen.getByRole('button', { name: '宛城' }).getAttribute('aria-pressed'), 'true');
  cleanup();
});

test('C-40 full-app player-person visit entry is no longer available', () => {
  cleanup();
  render(<Liubiao196 />);
  const commandbar = screen.getByRole('navigation', { name: '常驻指令栏' });
  assert.equal(within(commandbar).queryByRole('button', { name: '人物' }), null);
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityPanel = inspectSelectedCity('襄阳');
  assert.equal(within(cityPanel).queryByRole('button', { name: /拜访|对.*赠礼|个人登用/ }), null);
  assert.doesNotMatch(cityPanel.textContent ?? '', /个人行动/);
  cleanup();
});

test('C-56 full-app adviser entrance excludes ill, captive, in-transit, and nonresident officials without state changes', () => {
  const initial = createLiubiao196State(6056);
  const fixture: Liubiao196State = {
    ...initial,
    persons: initial.persons.map((person) => person.id === 'kuai-yue'
      ? { ...person, office: 'chief-of-staff' as const }
      : person.id === 'cai-mao'
        ? { ...person, office: 'strategist' as const, health: 'severe' as const }
        : person.id === 'cai-lady'
          ? {
            ...person, office: 'principal-clerk' as const,
            captive: { byFactionId: 'zhang-xiu', cityId: person.cityId, sinceDate: { ...initial.date } }
          }
          : person.id === 'liu-cong'
            ? { ...person, office: 'regional-inspector' as const }
            : person.id === 'wen-pin'
              ? { ...person, office: 'administrator' as const, cityId: 'wancheng' }
              : person),
    personTransfers: [...initial.personTransfers, {
      id: 'adviser-ui-person-transfer', factionId: 'liu-biao', personId: 'liu-cong',
      fromCityId: 'xiangyang', targetCityId: 'jiangling', route: ['xiangyang', 'jiangling'], remainingDays: 2
    }]
  };
  const restore = renderWithLoadedState(fixture);
  try {
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    const beforePanel = deserializeLiubiao196State(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!);
    assert.deepEqual(beforePanel, fixture);
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    const panel = screen.getByRole('dialog', { name: '刘表势力详情' });
    const advice = within(panel).getByText('顾问建议').closest('details')!;
    const text = advice.textContent ?? '';
    assert.match(text, /蒯越 · 长史/);
    assert.doesNotMatch(text, /蔡瑁 · 军师|蔡夫人 · 主簿|刘琮 · 别驾从事|文聘 · 太守/);
    fireEvent.click(within(advice).getByText('顾问建议'));
    fireEvent.click(within(advice).getByText('顾问建议'));
    fireEvent.click(within(panel).getByRole('button', { name: '关闭势力详情' }));
    assert.equal(screen.queryByRole('dialog', { name: '刘表势力详情' }), null);
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 3' }));
    const afterClose = deserializeLiubiao196State(window.localStorage.getItem('sanguo-eu-liubiao196-slot-3')!);
    assert.deepEqual(afterClose, beforePanel);
    assert.deepEqual(afterClose.date, beforePanel.date);
    assert.equal(afterClose.rngState, beforePanel.rngState);
  } finally { restore(); }
});

test('C-59 full-app adviser entries show the recommendation fields and provide no execution control', () => {
  const initial = createLiubiao196State(59);
  const fixture: Liubiao196State = {
    ...initial,
    persons: initial.persons.map((person) => person.id === 'kuai-yue'
      ? { ...person, factionId: 'liu-biao', cityId: 'xiangyang', office: 'chief-of-staff' as const, health: 'healthy' as const, captive: null }
      : person)
  };
  const recommendation = getLiubiao196AdviserRecommendations(fixture, 'liu-biao').find((item) => item.adviserPersonId === 'kuai-yue');
  assert.ok(recommendation);
  const date = recommendation.observedDate;
  const riskLabel = recommendation.risk === 'low' ? '低' : recommendation.risk === 'medium' ? '中' : '高';
  const restore = renderWithLoadedState(fixture);
  try {
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    const panel = screen.getByRole('dialog', { name: '刘表势力详情' });
    const advice = within(panel).getByText('顾问建议').closest('details')!;
    const entries = within(advice).getAllByRole('listitem');
    const entry = entries.find((item) => item.textContent?.includes('蒯越 · 长史'));
    assert.ok(entry);
    assert.match(entry.textContent ?? '', /蒯越 · 长史/);
    assert.ok((entry.textContent ?? '').includes(`建议行动：${recommendation.actionId ?? '无可执行建议'}`));
    assert.ok((entry.textContent ?? '').includes(`依据：${recommendation.rationale}`));
    assert.ok((entry.textContent ?? '').includes(`观测日期：${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`));
    assert.ok((entry.textContent ?? '').includes(`风险等级：${riskLabel}`));
    assert.equal(within(entry).queryByRole('button'), null);
    assert.equal(within(entry).queryByRole('form'), null);
  } finally { restore(); }
});

test('offers recruitment under military rather than internal commands and city menus', () => {
  cleanup();
  render(<Liubiao196 />);
  const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
  const map = within(screen.getByRole('region', { name: '天下九州战略地图' }));
  fireEvent.click(commands.getByRole('button', { name: '内政' }));
  assert.equal(within(screen.getByRole('group', { name: '内政动作' })).queryByRole('button', { name: /征兵|征募/ }), null);
  fireEvent.click(commands.getByRole('button', { name: '军事' }));
  fireEvent.click(within(screen.getByRole('group', { name: '军事动作' })).getByRole('button', { name: '征兵' }));
  fireEvent.click(map.getByRole('button', { name: '襄阳' }));
  const recruitment = screen.getByRole('dialog', { name: '襄阳军事' });
  assert.ok(within(recruitment).getByRole('slider', { name: '步军' }));
  assert.ok(within(recruitment).getByRole('button', { name: '确认征兵' }));
  fireEvent.click(commands.getByRole('button', { name: '取消指令' }));
  fireEvent.click(map.getByRole('button', { name: '襄阳' }));
  const menu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
  fireEvent.click(within(menu).getByRole('button', { name: '内政' }));
  assert.equal(within(menu).queryByRole('button', { name: '征兵' }), null);
  fireEvent.click(within(menu).getByRole('button', { name: '军事' }));
  fireEvent.click(within(menu).getByRole('button', { name: '征兵' }));
  assert.ok(within(screen.getByRole('dialog', { name: '襄阳军事' })).getByRole('button', { name: '确认征兵' }));
  cleanup();
});

test('renders the two-column strategy layout without duplicate city navigation', () => {
  cleanup();
  const { container } = render(<Liubiao196 />);

  assert.equal(screen.queryByRole('navigation', { name: '城市指挥栏' }), null);
  assert.equal(screen.queryByRole('dialog', { name: '襄阳城市详情' }), null);
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  assert.ok(inspectSelectedCity('襄阳'));
  assert.ok(screen.getByRole('heading', { name: '局势概览' }));
  assert.equal(container.querySelectorAll('.atlas-province').length, 0);
  assert.equal(container.querySelectorAll('.atlas-province-label').length, 0);
  assert.equal(container.querySelectorAll('.map-inset').length, 0);
  assert.equal(container.querySelector('.outliner-list'), null);

  const statusBar = screen.getByLabelText('刘表势力状态');
  assert.ok(within(statusBar).getByText(/建安 196年 1月 1日/));
  assert.ok(within(statusBar).getByRole('group', { name: '时间控制' }));
  const controlBar = screen.getByLabelText('战报栏');
  assert.ok(within(controlBar).getByText(/196年1月1日：刘表势力开始经营/, { selector: '.log-ticker' }));

  fireEvent.click(screen.getByRole('button', { name: '江陵' }));
  assert.ok(inspectSelectedCity('江陵'));
  assert.equal(screen.getByRole('button', { name: '江陵' }).getAttribute('aria-pressed'), 'true');
  cleanup();
});

test('shows stale city reports without exposing the current city state', () => {
  cleanup();
  const previousStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear()
    }
  });

  try {
    const initial = createLiubiao196State(196);
    const outOfSight = {
      ...initial,
      cities: initial.cities.map((city) => city.ownerFactionId === 'liu-biao' && city.id !== 'jiangling'
        ? { ...city, ownerFactionId: 'cao-cao' }
        : city.id === 'xuchang' ? { ...city, population: city.population + 50000 } : city)
    };
    const elapsed = Array.from({ length: 32 }).reduce<ReturnType<typeof createLiubiao196State>>(
      (state) => applyLiubiao196Command(state, { type: 'advance-day' }), outOfSight
    );
    const saved = { ...elapsed, notifications: [] };
    const report = saved.intelligenceReports.find((item) => item.observerFactionId === 'liu-biao' && item.cityId === 'xuchang')!;
    const currentPopulation = saved.cities.find((city) => city.id === 'xuchang')!.population.toLocaleString();
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', serializeLiubiao196State(saved));
    render(<Liubiao196 />);

    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    fireEvent.click(screen.getByRole('button', { name: '许昌' }));
    const cityPanel = inspectSelectedCity('许昌');

    assert.match(cityPanel.textContent ?? '', /过期情报/);
    assert.match(cityPanel.textContent ?? '', new RegExp(report.population.toLocaleString()));
    assert.doesNotMatch(cityPanel.textContent ?? '', new RegExp(currentPopulation));
    assert.equal(within(cityPanel).queryByText('驻守人物'), null);
  } finally {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  }
});

test('R-ECO-006 C-22 player-visible invalid focus load preserves complete live state', () => {
  cleanup();
  const previousStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear()
    }
  });
  try {
    const initialCandidate = createLiubiao196State(196);
    const candidateState = {
      ...initialCandidate,
      date: { year: 196, month: 1, day: 2 },
      factions: initialCandidate.factions.map((faction) => faction.id === 'liu-biao'
        ? { ...faction, resources: { ...faction.resources, gold: faction.resources.gold + 100 } }
        : faction),
      cities: initialCandidate.cities.map((city) => city.id === 'xiangyang'
        ? { ...city, population: city.population + 1000 }
        : city)
    };
    const invalidSave = JSON.parse(serializeLiubiao196State(candidateState));
    invalidSave.cities.find((city: { id: string }) => city.id === 'xiangyang').developmentFocus = 'invalid-focus';
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', JSON.stringify(invalidSave));
    render(<Liubiao196 />);

    fireEvent.click(screen.getByText('存档', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    const beforeSnapshot = window.localStorage.getItem('sanguo-eu-liubiao196-slot-2');
    assert.ok(beforeSnapshot, 'the player-visible save action captures the pre-load canonical state');
    const candidateSnapshot = JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-1')!);
    const liveSnapshot = JSON.parse(beforeSnapshot);
    assert.notDeepEqual(candidateSnapshot.date, liveSnapshot.date, 'the rejected candidate has a later valid date than the live state');
    assert.notEqual(
      candidateSnapshot.factions.find((faction: { id: string }) => faction.id === 'liu-biao').resources.gold,
      liveSnapshot.factions.find((faction: { id: string }) => faction.id === 'liu-biao').resources.gold,
      'the rejected candidate has different Liu Biao gold than the live state'
    );
    assert.notEqual(
      candidateSnapshot.cities.find((city: { id: string }) => city.id === 'xiangyang').population,
      liveSnapshot.cities.find((city: { id: string }) => city.id === 'xiangyang').population,
      'the rejected candidate has different Xiangyang population than the live state'
    );

    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    const failure = screen.getByText(/读取失败：/);
    assert.match(failure.textContent ?? '', /读取失败：/);
    assert.doesNotMatch(failure.textContent ?? '', /已读取槽位/);

    fireEvent.click(screen.getByRole('button', { name: '保存槽位 3' }));
    const afterSnapshot = window.localStorage.getItem('sanguo-eu-liubiao196-slot-3');
    assert.ok(afterSnapshot, 'a separate player-visible save action captures the post-load live state');
    assert.deepEqual(
      JSON.parse(afterSnapshot),
      JSON.parse(beforeSnapshot),
      'the complete canonical player-save snapshots from separate slots are unchanged after rejecting invalid focus'
    );
    assert.equal(JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-1')!).cities
      .find((city: { id: string }) => city.id === 'xiangyang').developmentFocus, 'invalid-focus', 'the rejected slot remains invalid and was not silently rewritten');
  } finally {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  }
});

test('does not expose out-of-scope succession and political-bloc controls', () => {
  cleanup();
  render(<Liubiao196 />);
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  assert.equal(within(factionPanel).queryByRole('button', { name: '立刘琮' }), null);
  assert.equal(within(factionPanel).queryByRole('button', { name: '安抚 · 100 金' }), null);
  assert.equal(within(factionPanel).queryByText('朝中派系'), null);
  cleanup();
});

test('shows court seats and lets the ruler appoint and dismiss an officer', () => {
  cleanup();
  render(<Liubiao196 />);
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  assert.ok(within(factionPanel).getByText('官职任免'));
  const appointButton = within(factionPanel).getByRole('button', { name: '任命主簿' });
  const appointmentForm = appointButton.closest('form')!;
  fireEvent.change(within(appointmentForm).getByRole('combobox', { name: '任命人选' }), { target: { value: 'kuai-yue' } });
  fireEvent.click(appointButton);

  assert.match(factionPanel.textContent ?? '', /蒯越.*主簿/);
  assert.match(factionPanel.textContent ?? '', /A-ECO-001/);
  assert.match(factionPanel.textContent ?? '', /"type":"recruit"/);
  const clerkSeat = [...factionPanel.querySelectorAll('li')].find((item) => item.querySelector('strong')?.textContent === '主簿')!;
  fireEvent.click(within(clerkSeat).getByRole('button', { name: '免职' }));
  assert.match(clerkSeat.textContent ?? '', /空缺/);
  cleanup();
});

test('opens standalone faction commands, switches owned cities, and reaches details from the city menu', () => {
  cleanup();
  render(<Liubiao196 />);
  const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
  fireEvent.click(commands.getByRole('button', { name: '军事' }));
  assert.ok(screen.getByRole('dialog', { name: '军事指令' }));
  assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
  const map = within(screen.getByRole('region', { name: '天下九州战略地图' }));
  assert.equal(map.getByRole('button', { name: '宛城' }).hasAttribute('disabled'), true);
  fireEvent.click(commands.getByRole('button', { name: '征兵' }));
  fireEvent.click(map.getByRole('button', { name: '襄阳' }));
  assert.equal(screen.queryByRole('dialog', { name: '襄阳城市详情' }), null);
  const internal = screen.getByRole('dialog', { name: '襄阳军事' });
  assert.equal(internal.getAttribute('aria-modal'), null);
  fireEvent.click(within(internal).getByRole('button', { name: '确认征兵' }));
  fireEvent.click(map.getByRole('button', { name: '江陵' }));
  assert.ok(screen.getByRole('dialog', { name: '江陵军事' }));
  assert.equal(screen.queryByRole('dialog', { name: '江陵城市详情' }), null);
  assert.ok(screen.getByRole('button', { name: '确认征兵' }));
  fireEvent.click(commands.getByRole('button', { name: '内政' }));
  fireEvent.click(commands.getByRole('button', { name: '任命太守' }));
  assert.ok(screen.getByRole('button', { name: '确认任命' }));
  assert.equal(screen.queryByRole('button', { name: '确认征兵' }), null);
  fireEvent.click(commands.getByRole('button', { name: '取消指令' }));
  assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
  assert.equal(commands.queryByRole('button', { name: '人物' }), null, 'personal identity controls are not available');
  fireEvent.click(map.getByRole('button', { name: '襄阳' }));
  const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
  fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
  assert.ok(screen.getByRole('dialog', { name: '襄阳城市详情' }));
  assert.ok(screen.getByText('驻守人物'));
  cleanup();
});

test('requires explicit target confirmation for standalone military commands and cancels drafts safely', () => {
  const restore = renderWithLoadedState(fundedUiCommandState());
  try {
  const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
  const map = within(screen.getByRole('region', { name: '天下九州战略地图' }));
  fireEvent.click(commands.getByRole('button', { name: '军事' }));
  fireEvent.click(commands.getByRole('button', { name: '征兵' }));
  fireEvent.click(map.getByRole('button', { name: '襄阳' }));
  fireEvent.click(screen.getByRole('button', { name: '确认征兵' }));
  fireEvent.click(commands.getByRole('button', { name: '军事' }));
  assert.ok(screen.getByRole('dialog', { name: '襄阳军事' }));
  fireEvent.click(commands.getByRole('button', { name: '调兵' }));
  fireEvent.click(map.getByRole('button', { name: '襄阳' }));
  assert.ok(screen.getByRole('button', { name: '选择友军目的地' }));
  assert.equal(screen.queryByRole('button', { name: '编组并选择地图目标' }), null);
  fireEvent.click(screen.getByRole('button', { name: '选择友军目的地' }));
  fireEvent.click(map.getByRole('button', { name: '江陵' }));
  assert.equal(screen.queryByTestId('transfer-army-marker'), null);
  fireEvent.click(screen.getByRole('button', { name: '确认调兵' }));
  assert.ok(screen.getByTestId('transfer-army-marker'));
  assert.ok(screen.getByText('进行中', { selector: '.run-state' }));

  fireEvent.click(commands.getByRole('button', { name: '军事' }));
  fireEvent.click(commands.getByRole('button', { name: '出征' }));
  fireEvent.click(map.getByRole('button', { name: '襄阳' }));
  fireEvent.click(screen.getByRole('button', { name: '编组并选择地图目标' }));
  assert.equal(screen.getByRole('button', { name: '确认出征' }).hasAttribute('disabled'), true);
  fireEvent.click(map.getByRole('button', { name: '宛城' }));
  fireEvent.click(commands.getByRole('button', { name: '调兵' }));
  assert.ok(screen.getByRole('dialog', { name: '襄阳军事' }));
  assert.equal(screen.queryByRole('button', { name: '确认出征' }), null);
  assert.ok(screen.getByRole('button', { name: '选择友军目的地' }));
  fireEvent.click(commands.getByRole('button', { name: '出征' }));
  fireEvent.click(screen.getByRole('button', { name: '编组并选择地图目标' }));
  assert.equal(screen.getByRole('button', { name: '确认出征' }).hasAttribute('disabled'), true);
  fireEvent.click(map.getByRole('button', { name: '宛城' }));
  assert.equal(screen.queryByTestId('campaign-army-marker'), null);
  assert.match(screen.getByRole('dialog', { name: '军事指令' }).textContent ?? '', /目标：宛城/);
  fireEvent.keyDown(window, { key: 'Escape' });
  assert.equal(screen.getByRole('button', { name: '确认出征' }).hasAttribute('disabled'), true);
  fireEvent.keyDown(window, { key: 'Escape' });
  assert.ok(screen.getByRole('button', { name: '编组并选择地图目标' }));
  fireEvent.keyDown(window, { key: 'Escape' });
  assert.equal(screen.queryByRole('button', { name: '确认出征' }), null);
  assert.equal(commands.queryByRole('button', { name: '取消指令' }), null);
  assert.equal(screen.queryByTestId('campaign-army-marker'), null);
  assert.equal(map.getByRole('button', { name: '襄阳' }).hasAttribute('disabled'), false);

  fireEvent.click(screen.getByRole('button', { name: '暂停' }));
  fireEvent.click(commands.getByRole('button', { name: '军事' }));
  fireEvent.click(map.getByRole('button', { name: '襄阳' }));
  fireEvent.click(screen.getByRole('button', { name: '编组并选择地图目标' }));
  fireEvent.click(map.getByRole('button', { name: '宛城' }));
  fireEvent.click(map.getByRole('button', { name: '宛城' }));
  assert.ok(screen.getByTestId('campaign-army-marker'));
  assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
  assert.ok(screen.getByText(/人出征宛城，\d+ 日后抵达/, { selector: '.map-alert' }));
  } finally { restore(); }
});

test('supports keyboard shortcuts, right-click step-back, hover previews, and explicit feedback', () => {
  const restore = renderWithLoadedState(fundedUiCommandState());
  const container = document.body;
  try {
    const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
    const mapRegion = screen.getByRole('region', { name: '天下九州战略地图' });
    const map = within(mapRegion);
    assert.ok(commands.getByRole('button', { name: '内政' }).textContent?.includes('Q'));

    fireEvent.keyDown(window, { key: ' ' });
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    fireEvent.keyDown(window, { key: ' ' });
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    fireEvent.keyDown(window, { key: '2' });
    assert.equal(screen.getByRole('button', { name: '1×' }).getAttribute('aria-pressed'), 'true');
    fireEvent.keyDown(window, { key: '3' });
    assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), 'true');
    fireEvent.keyDown(window, { key: '1' });
    assert.equal(screen.getByRole('button', { name: '1×' }).getAttribute('aria-pressed'), 'true');
    fireEvent.keyDown(window, { key: '2' });
    assert.equal(screen.getByRole('button', { name: '1×' }).getAttribute('aria-pressed'), 'true');
    fireEvent.keyDown(window, { key: '3' });
    assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), 'true');
    fireEvent.keyDown(window, { key: '2' });
    assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), 'true');

    fireEvent.keyDown(window, { key: 'q' });
    assert.ok(screen.getByRole('dialog', { name: '内政指令' }));
    fireEvent.keyDown(window, { key: '.' });
    const cycled = container.querySelector('.command-workspace')?.getAttribute('aria-label') ?? '';
    assert.match(cycled, /^.+内政$/);
    assert.notEqual(cycled, '内政指令');

    fireEvent.keyDown(window, { key: 'w' });
    fireEvent.click(commands.getByRole('button', { name: '征兵' }));
    fireEvent.click(map.getByRole('button', { name: '襄阳' }));
    const internal = screen.getByRole('dialog', { name: '襄阳军事' });
    fireEvent.change(within(internal).getByRole('slider', { name: '步军' }), { target: { value: '0' } });
    assert.ok(within(internal).getByText('无法征兵：请拖动滑条选择征兵数量。'));
    assert.equal(within(internal).getByRole('button', { name: '确认征兵' }).getAttribute('aria-describedby'), 'recruit-disabled-reason');
    fireEvent.change(within(internal).getByRole('slider', { name: '步军' }), { target: { value: '600' } });
    fireEvent.click(within(internal).getByRole('button', { name: '确认征兵' }));
    assert.equal(container.querySelector('.map-floater')?.textContent, '+600 兵');
    assert.ok(container.querySelector('.resource-delta.is-down'));
    assert.match(within(internal).getByText(/襄阳征得步军 600/).textContent ?? '', /耗费黄金、粮草各 600/);

    fireEvent.keyDown(window, { key: 'w' });
    fireEvent.click(commands.getByRole('button', { name: '出征' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '襄阳军事' })).getByRole('button', { name: '编组并选择地图目标' }));
    fireEvent.pointerEnter(map.getByRole('button', { name: '宛城' }));
    assert.match(container.querySelector('.map-hover-card')?.textContent ?? '', /行军 3 日.*点击选定目标/);
    fireEvent.click(map.getByRole('button', { name: '宛城' }));
    assert.match(container.querySelector('.map-hover-card')?.textContent ?? '', /再次点击确认出征/);

    fireEvent.contextMenu(mapRegion);
    assert.equal(screen.getByRole('button', { name: '确认出征' }).hasAttribute('disabled'), true);
    fireEvent.contextMenu(mapRegion);
    assert.ok(screen.getByText('已沿用上次编组，可直接提交。'));
    fireEvent.contextMenu(mapRegion);
    assert.equal(commands.queryByRole('button', { name: '取消指令' }), null);
    assert.equal(screen.queryByTestId('campaign-army-marker'), null);
  } finally {
    restore();
  }
});

test('exits commands when opening the faction inspector from the status bar', () => {
  cleanup();
  render(<Liubiao196 />);
  const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
  fireEvent.click(commands.getByRole('button', { name: '军事' }));
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  assert.equal(screen.queryByRole('dialog', { name: '军事指令' }), null);
  assert.equal(commands.queryByRole('button', { name: '取消指令' }), null);
  assert.ok(screen.getByRole('dialog', { name: '刘表势力详情' }));
  assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
  cleanup();
});

test('opens diplomacy from the command bar without selecting a city and filters unknown factions', () => {
  cleanup();
  render(<Liubiao196 />);
  const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
  fireEvent.click(commands.getByRole('button', { name: '外交' }));
  const diplomacy = screen.getByRole('dialog', { name: '刘表外交' });
  assert.equal(diplomacy.getAttribute('aria-modal'), null);
  assert.equal(screen.queryByRole('dialog', { name: '襄阳城市详情' }), null);
  assert.ok(within(diplomacy).getByRole('button', { name: '张绣' }));
  assert.equal(within(diplomacy).queryByRole('button', { name: '马腾' }), null);
  fireEvent.click(within(diplomacy).getByRole('button', { name: '张绣' }));
  fireEvent.click(screen.getByRole('button', { name: '提出结盟' }));
  assert.ok(screen.getByRole('dialog', { name: '事件通知' }));
  assert.equal(screen.queryByRole('dialog', { name: '张绣外交' }), null);
  assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
  cleanup();
});

test('opens city-bound two-level menus and carries the selected city and action into commands', () => {
  cleanup();
  render(<Liubiao196 />);
  try {
    const map = within(screen.getByRole('region', { name: '天下九州战略地图' }));
    fireEvent.click(map.getByRole('button', { name: '江陵' }));
    let menu = screen.getByRole('dialog', { name: '江陵城市菜单' });
    assert.doesNotMatch(menu.textContent ?? '', /选择左侧分类|Esc \/ 右键返回，点击空白关闭/);
    assert.equal(screen.queryByRole('dialog', { name: '江陵城市详情' }), null);
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    fireEvent.click(within(menu).getByRole('button', { name: /内政/ }));
    fireEvent.click(within(menu).getByRole('button', { name: '任命太守' }));
    const appointment = screen.getByRole('dialog', { name: '江陵内政' });
    assert.ok(within(appointment).getByRole('button', { name: '确认任命' }));
    assert.equal(within(appointment).queryByRole('button', { name: '确认征兵' }), null);
    fireEvent.keyDown(window, { key: 'Escape' });

    fireEvent.click(map.getByRole('button', { name: '宛城' }));
    menu = screen.getByRole('dialog', { name: '宛城城市菜单' });
    fireEvent.click(within(menu).getByRole('button', { name: /军事/ }));
    assert.ok(within(menu).getByText(/非己方城市/));
    assert.equal((within(menu).getByRole('button', { name: '征兵' }) as HTMLButtonElement).disabled, true);
    fireEvent.keyDown(window, { key: 'Escape' });
    assert.equal(within(menu).queryByText(/非己方城市/), null);
    fireEvent.click(within(menu).getByRole('button', { name: /外交/ }));
    fireEvent.click(within(menu).getByRole('button', { name: '结盟' }));
    const diplomacy = screen.getByRole('dialog', { name: '张绣外交' });
    assert.ok(within(diplomacy).getByRole('button', { name: '提出结盟' }));
    assert.equal(within(diplomacy).queryByRole('button', { name: '提出求和' }), null);
    fireEvent.keyDown(window, { key: 'Escape' });

    fireEvent.click(map.getByRole('button', { name: '襄阳' }));
    menu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(menu).getByRole('button', { name: /军事/ }));
    fireEvent.contextMenu(menu);
    assert.equal(within(menu).queryByRole('button', { name: '出征' }), null);
    fireEvent.contextMenu(menu);
    assert.equal(screen.queryByRole('dialog', { name: '襄阳城市菜单' }), null);
    fireEvent.click(map.getByRole('button', { name: '襄阳' }));
    fireEvent.pointerDown(document.body);
    assert.equal(screen.queryByRole('dialog', { name: '襄阳城市菜单' }), null);
  } finally {
    cleanup();
  }
});

test('shows the internal, military, and diplomacy menus', () => {
  cleanup();
  render(<Liubiao196 />);

  assert.equal(screen.queryByRole('navigation', { name: '面板导航' }), null);
  assert.equal(screen.queryByRole('complementary', { name: '荆州地图缩略图' }), null);
  assert.ok(screen.getByRole('region', { name: '天下九州战略地图' }));
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityPanel = inspectSelectedCity('襄阳');
  assert.ok(within(cityPanel).getByText('内政'));
  assert.ok(within(cityPanel).getByText('军事'));
  fireEvent.click(within(cityPanel).getByText('军事'));
  const militaryDialog = screen.getByRole('dialog', { name: '襄阳军事' });
  assert.equal(militaryDialog.getAttribute('aria-modal'), 'true');
  assert.ok(within(militaryDialog).getByText('当前没有可出征的可调守军。先征募守军，再返回此处编组。'));
  fireEvent.click(within(militaryDialog).getByRole('button', { name: '前往征兵' }));
  assert.ok(within(militaryDialog).getByRole('button', { name: '确认征兵' }));
  assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
  fireEvent.click(within(militaryDialog).getByRole('button', { name: '关闭襄阳军事' }));
  assert.equal(screen.queryByRole('dialog', { name: '襄阳军事' }), null);
  assert.equal(within(cityPanel).queryByRole('button', { name: '确认征兵' }), null);
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  fireEvent.click(within(factionPanel).getByText('外交'));
  assert.ok(within(screen.getByRole('dialog', { name: '刘表外交' })).getByRole('button', { name: '张绣' }));

  cleanup();
});

test('city forms only offer local officers and block commands when a city has none', () => {
  cleanup();
  render(<Liubiao196 />);
  try {
    fireEvent.click(screen.getByRole('button', { name: '江陵' }));
    let menu = screen.getByRole('dialog', { name: '江陵城市菜单' });
    fireEvent.click(within(menu).getByRole('button', { name: '军事' }));
    fireEvent.click(within(menu).getByRole('button', { name: '征兵' }));
    let form = screen.getByRole('dialog', { name: '江陵军事' });
    assert.deepEqual(within(form).getAllByRole('option').map((option) => option.textContent), ['文聘']);
    fireEvent.click(within(form).getByRole('button', { name: '确认征兵' }));
    fireEvent.click(within(form).getByRole('button', { name: '关闭江陵军事' }));
    fireEvent.click(screen.getByRole('button', { name: '江陵' }));
    menu = screen.getByRole('dialog', { name: '江陵城市菜单' });
    fireEvent.click(within(menu).getByRole('button', { name: '军事' }));
    fireEvent.click(within(menu).getByRole('button', { name: '出征' }));
    form = screen.getByRole('dialog', { name: '江陵军事' });
    for (const label of ['主将', '副将']) {
      assert.deepEqual(within(within(form).getByLabelText(label)).getAllByRole('option').map((option) => option.textContent), ['文聘']);
    }
    fireEvent.click(within(form).getByRole('button', { name: '关闭江陵军事' }));
    fireEvent.click(screen.getByRole('button', { name: '新野' }));
    menu = screen.getByRole('dialog', { name: '新野城市菜单' });
    fireEvent.click(within(menu).getByRole('button', { name: '军事' }));
    fireEvent.click(within(menu).getByRole('button', { name: '征兵' }));
    form = screen.getByRole('dialog', { name: '新野军事' });
    assert.ok((within(form).getByRole('button', { name: '确认征兵' }) as HTMLButtonElement).disabled);
    assert.ok(within(form).getByText('本城无可用武将，请先调入武将。'));
    fireEvent.click(within(form).getByRole('button', { name: '关闭新野军事' }));
    fireEvent.click(screen.getByRole('button', { name: '新野' }));
    const details = inspectSelectedCity('新野');
    fireEvent.click(within(details).getByRole('button', { name: '军事' }));
    form = screen.getByRole('dialog', { name: '新野军事' });
    assert.equal(within(form).queryByRole('button', { name: '选择友军目的地' }), null);
    assert.equal(within(form).queryByRole('button', { name: '编组并选择地图目标' }), null);
    assert.ok(within(form).getAllByText('本城无可用武将，请先调入武将。').length > 0);
  } finally { cleanup(); }
});

test('shows the appointed governor without altering the fixed monthly city yield', () => {
  cleanup();
  render(<Liubiao196 />);

  fireEvent.click(screen.getByRole('button', { name: '江陵' }));
  const cityPanel = inspectSelectedCity('江陵');
  fireEvent.click(within(cityPanel).getByText('内政'));
  const appointmentForm = within(screen.getByRole('dialog', { name: '江陵内政' })).getByRole('button', { name: '确认任命' }).closest('form')!;
  fireEvent.change(appointmentForm.querySelector('select[name="person"]')!, { target: { value: 'wen-pin' } });
  fireEvent.click(within(appointmentForm).getByRole('button', { name: '确认任命' }));

  assert.match(cityPanel.textContent ?? '', /文聘 · 太守/);
  assert.match(cityPanel.querySelector('.city-province-yields')?.textContent ?? '', /预计税收 16 金 \/ 月/);
  assert.doesNotMatch(cityPanel.querySelector('.city-province-yields')?.textContent ?? '', /治理加成/);
  cleanup();
});

test('C-07 full-app governor candidates exclude the incumbent and retain an eligible replacement', () => {
  const base = createLiubiao196State(19607);
  const state: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'cai-mao'
      ? { ...person, office: 'administrator' } : person)
  };
  const restore = renderWithLoadedState(state);
  try {
    const map = within(screen.getByRole('region', { name: '天下九州战略地图' }));
    fireEvent.click(map.getByRole('button', { name: '襄阳' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '襄阳城市菜单' }))
      .getByRole('button', { name: '城市详情' }));
    const details = screen.getByRole('dialog', { name: '襄阳城市详情' });
    fireEvent.click(within(details).getByRole('button', { name: '内政' }));
    const appointment = screen.getByRole('dialog', { name: '襄阳内政' });
    const form = within(appointment).getByRole('button', { name: '确认任命' }).closest('form')!;
    const candidateIds = [...form.querySelectorAll<HTMLSelectElement>('select[name="person"] option')]
      .map((option) => option.value);
    assert.equal(candidateIds.includes('cai-mao'), false, 'the incumbent governor is not eligible for same-city reappointment');
    assert.equal(candidateIds.includes('kuai-yue'), true, 'a different eligible replacement remains available');
  } finally {
    restore();
  }
});

test('issues one faction-wide recruitment order with a city-specific allocation override', () => {
  cleanup();
  render(<Liubiao196 />);

  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  assert.equal(within(factionPanel).queryByRole('spinbutton', { name: '征兵比例' }), null);
  fireEvent.click(within(factionPanel).getByRole('button', { name: /颁布全境征兵令/ }));
  const musterModal = screen.getByRole('dialog', { name: '全境征兵令' });
  assert.equal(within(musterModal).queryByRole('spinbutton', { name: '征兵比例' }), null);
  assert.equal(within(musterModal).queryByText('统一征兵比例'), null);
  for (const [cityName, amount] of [['襄阳', '120'], ['新野', '0'], ['江陵', '90']]) {
    assert.equal(within(musterModal).queryByRole('spinbutton', { name: `${cityName}征兵比例` }), null);
    const slider = within(musterModal).getByRole('slider', { name: `${cityName}征兵人数` }) as HTMLInputElement;
    assert.equal(slider.value, amount);
    assert.equal(slider.min, '0');
  }
  assert.equal((within(musterModal).getByRole('button', { name: '确认颁布征兵令' }) as HTMLButtonElement).disabled, false);
  fireEvent.change(within(musterModal).getByRole('slider', { name: '襄阳征兵人数' }), { target: { value: '600' } });
  assert.equal((within(musterModal).getByRole('slider', { name: '江陵征兵人数' }) as HTMLInputElement).value, '90');
  const jianglingOrder = within(musterModal).getByRole('checkbox', { name: '将江陵纳入征兵分配' }).closest('.muster-city-option');
  assert.match(jianglingOrder?.textContent ?? '', /步 90 \/ 马 0/);
  for (const cityName of ['新野', '江陵']) {
    fireEvent.click(within(musterModal).getByRole('checkbox', { name: `将${cityName}纳入征兵分配` }));
  }
  const xiangyangOrder = within(musterModal).getByRole('checkbox', { name: '将襄阳纳入征兵分配' }).closest('.muster-city-option');
  assert.match(xiangyangOrder?.textContent ?? '', /可征 20\.0%（2,400人）/);
  assert.match(xiangyangOrder?.textContent ?? '', /步 600 \/ 马 0/);
  fireEvent.click(within(musterModal).getByRole('button', { name: '确认颁布征兵令' }));
  assert.equal(screen.queryByRole('dialog', { name: '全境征兵令' }), null);
  assert.ok(within(screen.getByLabelText('战报栏')).getByText(/颁布征兵令：共征募步军600、马军0/, { selector: '.log-ticker' }));
  fireEvent.click(within(factionPanel).getByRole('button', { name: '城市' }));
  const cityPanel = inspectSelectedCity('襄阳');
  assert.ok(within(cityPanel).getByText('900', { selector: '.province-ledger dd' }));

  cleanup();
});

test('adjusts city counts without a unified ratio and preserves zero and excluded allocations', () => {
  cleanup();
  render(<Liubiao196 />);
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  fireEvent.click(screen.getByRole('button', { name: /颁布全境征兵令/ }));
  const musterModal = screen.getByRole('dialog', { name: '全境征兵令' });
  const xiangyangSlider = within(musterModal).getByRole('slider', { name: '襄阳征兵人数' }) as HTMLInputElement;
  fireEvent.change(xiangyangSlider, { target: { value: '600' } });
  assert.equal(xiangyangSlider.value, '600');
  assert.equal((within(musterModal).getByRole('slider', { name: '江陵征兵人数' }) as HTMLInputElement).value, '90');
  fireEvent.change(xiangyangSlider, { target: { value: '300' } });
  const participation = within(musterModal).getByRole('checkbox', { name: '将襄阳纳入征兵分配' });
  fireEvent.click(participation);
  assert.equal(xiangyangSlider.disabled, true);
  assert.match(participation.closest('.muster-city-option')?.textContent ?? '', /不参与/);
  fireEvent.click(participation);
  assert.equal(xiangyangSlider.disabled, false);
  assert.equal(xiangyangSlider.value, '300');
  assert.match(participation.closest('.muster-city-option')?.textContent ?? '', /步 300 \/ 马 0/);
  for (const slider of within(musterModal).getAllByRole('slider')) {
    fireEvent.change(slider, { target: { value: '0' } });
  }
  assert.equal(xiangyangSlider.value, '0');
  assert.match(participation.closest('.muster-city-option')?.textContent ?? '', /本次不征兵/);
  assert.equal((within(musterModal).getByRole('button', { name: '确认颁布征兵令' }) as HTMLButtonElement).disabled, true);
  cleanup();
});

test('caps city sliders at the remaining shared treasury without changing other city counts', () => {
  cleanup();
  render(<Liubiao196 />);
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  fireEvent.click(screen.getByRole('button', { name: /颁布全境征兵令/ }));
  const modal = screen.getByRole('dialog', { name: '全境征兵令' });
  const xiangyang = within(modal).getByRole('checkbox', { name: '将襄阳纳入征兵分配' }).closest('.muster-city-option')!;
  const confirm = within(modal).getByRole('button', { name: '确认颁布征兵令' }) as HTMLButtonElement;
  assert.ok(within(modal).getByText(/势力共用国库：黄金 1,200 · 粮草 2,400/));
  assert.match(xiangyang.textContent ?? '', /人口上限 2,400 人 · 黄金可供 1,110 人 · 粮草可供 2,310 人/);
  assert.match(xiangyang.textContent ?? '', /本城最多可征 1,110 人/);
  assert.match(xiangyang.textContent ?? '', /本城预计消耗：黄金 120 · 粮草 120/);
  assert.ok(within(modal).getByText('征兵后国库：黄金 990 · 粮草 2,190'));
  const slider = within(modal).getByRole('slider', { name: '襄阳征兵人数' }) as HTMLInputElement;
  assert.equal(slider.max, '1110');
  const otherSliders = within(modal).getAllByRole('slider').filter((element) => element !== slider) as HTMLInputElement[];
  const otherValues = otherSliders.map((element) => element.value);
  fireEvent.change(slider, { target: { value: '9999' } });
  assert.equal(slider.value, '1110');
  assert.equal(confirm.disabled, false);
  assert.deepEqual(otherSliders.map((element) => element.value), otherValues);
  assert.equal(within(modal).queryByText(/资源不足/), null);
  const jianglingSlider = within(modal).getByRole('slider', { name: '江陵征兵人数' }) as HTMLInputElement;
  fireEvent.change(jianglingSlider, { target: { value: '300' } });
  assert.equal(jianglingSlider.value, '90');
  assert.equal(slider.value, '1110');
  assert.equal(slider.max, '1110');
  assert.equal(confirm.disabled, false);
  assert.equal(slider.value, '1110');
  assert.ok(within(modal).getByText('征兵后国库：黄金 0 · 粮草 1,200'));
  assert.match(xiangyang.textContent ?? '', /本城最多可征 1,110 人/);
  fireEvent.click(within(modal).getByRole('checkbox', { name: '将江陵纳入征兵分配' }));
  assert.match(xiangyang.textContent ?? '', /本城最多可征 1,200 人/);
  assert.equal(slider.max, '1200');
  assert.equal(slider.value, '1110');
  fireEvent.change(slider, { target: { value: '1200' } });
  fireEvent.click(within(modal).getByRole('checkbox', { name: '将江陵纳入征兵分配' }));
  assert.equal(slider.value, '1200');
  assert.equal(jianglingSlider.value, '0');
  assert.equal(jianglingSlider.disabled, true);
  fireEvent.change(slider, { target: { value: '120' } });
  assert.equal(jianglingSlider.value, '0');
  assert.equal(jianglingSlider.disabled, false);
  assert.equal(confirm.disabled, false);
  for (const cityName of ['新野', '江陵']) {
    fireEvent.click(within(modal).getByRole('checkbox', { name: `将${cityName}纳入征兵分配` }));
  }
  fireEvent.change(within(modal).getByRole('slider', { name: '马军占比' }), { target: { value: '100' } });
  assert.match(xiangyang.textContent ?? '', /黄金可供 400 人 · 粮草可供 800 人/);
  assert.match(xiangyang.textContent ?? '', /本城最多可征 400 人/);
  assert.equal(slider.max, '400');
  assert.match(xiangyang.textContent ?? '', /本城预计消耗：黄金 360 · 粮草 360/);
  fireEvent.change(within(modal).getByRole('slider', { name: '马军占比' }), { target: { value: '50' } });
  assert.match(xiangyang.textContent ?? '', /本城最多可征 600 人/);
  assert.match(xiangyang.textContent ?? '', /本城预计消耗：黄金 240 · 粮草 240/);
  fireEvent.change(slider, { target: { value: '600' } });
  fireEvent.change(within(modal).getByRole('slider', { name: '马军占比' }), { target: { value: '100' } });
  assert.equal(slider.value, '400');
  assert.equal(slider.max, '400');
  assert.equal(confirm.disabled, false);
  assert.ok(within(modal).getByText('征兵后国库：黄金 0 · 粮草 1,200'));
  cleanup();
});

test('QS C-02 caps single-city recruitment sliders at the shared budget and preserves the other troop count', () => {
  cleanup();
  render(<Liubiao196 />);
  try {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    fireEvent.click(within(inspectSelectedCity('襄阳')).getByRole('button', { name: '军事' }));
    const dialog = within(screen.getByRole('dialog', { name: '襄阳军事' }));
    const infantry = dialog.getByRole('slider', { name: '步军' }) as HTMLInputElement;
    const cavalry = dialog.getByRole('slider', { name: '马军' }) as HTMLInputElement;
    assert.equal(dialog.queryByRole('spinbutton'), null);
    assert.equal(infantry.value, '600');
    assert.equal(infantry.max, '1200');
    assert.equal(cavalry.max, '200');
    fireEvent.change(cavalry, { target: { value: '100' } });
    assert.equal(infantry.value, '600');
    assert.equal(infantry.max, '900');
    assert.equal(cavalry.value, '100');
    fireEvent.change(infantry, { target: { value: '900' } });
    assert.equal(cavalry.value, '100');
    assert.equal(cavalry.max, '100');
    assert.ok(dialog.getByText('消耗：黄金 1,200 · 粮草 1,200'));
    const details = dialog.getByText('征兵详情').closest('details')!;
    assert.equal(details.open, false);
    fireEvent.click(dialog.getByText('征兵详情'));
    assert.equal(details.open, true);
    assert.ok(within(details).getByText(/治安 .*人口月增长/));
    fireEvent.click(dialog.getByRole('button', { name: '确认征兵' }));
    assert.equal(infantry.max, '0');
    assert.equal(cavalry.max, '0');
    assert.equal(infantry.value, '0');
    assert.equal(cavalry.value, '0');
    assert.equal(infantry.disabled, true);
    assert.equal(cavalry.disabled, true);
    assert.ok(dialog.getByText('无法征兵：黄金或粮草不足。'));
    assert.equal((dialog.getByRole('button', { name: '确认征兵' }) as HTMLButtonElement).disabled, true);
  } finally {
    cleanup();
  }
});

test('QS C-02 remaining mobilization gold and food independently bound linked sliders after consecutive recruitment', () => {
  for (const limit of ['population', 'gold', 'food']) {
    const base = quantityState();
    const state: Liubiao196State = {
      ...base,
      cities: base.cities.map((city) => city.id === 'xiangyang'
        ? { ...city, population: 100, mobilizedPopulationPercent: limit === 'population' ? 9 : 0 } : city),
      factions: base.factions.map((faction) => faction.id === base.playerFactionId
        ? { ...faction, resources: { gold: limit === 'gold' ? 11 : 100, food: limit === 'food' ? 11 : 100 } } : faction)
    };
    const restore = renderWithLoadedState(state, true);
    try {
      const form = openQuantityAction('征兵');
      const infantry = within(form).getByRole('slider', { name: '步军' }) as HTMLInputElement;
      const cavalry = within(form).getByRole('slider', { name: '马军' }) as HTMLInputElement;
      fireEvent.change(infantry, { target: { value: '0' } });
      fireEvent.change(cavalry, { target: { value: '1' } });
      fireEvent.change(infantry, { target: { value: '2' } });
      assert.equal(infantry.max, limit === 'population' ? '10' : '8');
      assert.equal(cavalry.max, limit === 'population' ? '9' : '3');
      fireEvent.click(within(form).getByRole('button', { name: '确认征兵' }));
      assert.equal(infantry.value, '2');
      assert.equal(cavalry.value, '1');
      assert.equal(infantry.max, limit === 'population' ? '7' : '3');
      assert.equal(cavalry.max, limit === 'population' ? '6' : '1');
    } finally { restore(); }
  }
});

test('QS C-03 faction allocation keeps integer tails other cities and original five-percent share steps', () => {
  const base = quantityState();
  const state = { ...base, factions: base.factions.map((faction) => faction.id === base.playerFactionId
    ? { ...faction, resources: { gold: 20, food: 20 } } : faction) };
  const restore = renderWithLoadedState(state, true);
  try {
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    fireEvent.click(screen.getByRole('button', { name: /颁布全境征兵令/ }));
    const modal = within(screen.getByRole('dialog', { name: '全境征兵令' }));
    for (const name of ['新野', '江陵']) fireEvent.click(modal.getByRole('checkbox', { name: `将${name}纳入征兵分配` }));
    const share = modal.getByRole('slider', { name: '马军占比' }) as HTMLInputElement;
    const amount = modal.getByRole('slider', { name: '襄阳征兵人数' }) as HTMLInputElement;
    assert.equal(share.step, '5');
    for (const [percent, max] of [[0, 20], [100, 6], [50, 10], [5, 19]]) {
      fireEvent.change(share, { target: { value: String(percent) } });
      assert.equal(amount.max, String(max));
      assert.match(share.closest('.recruitment-slider')!.textContent!, new RegExp(`${percent} %`));
    }
    fireEvent.change(amount, { target: { value: amount.max } });
    assert.equal(amount.value, '19', 'flooring cavalry leaves an affordable tail beyond the continuous-cost estimate');
    assert.match(amount.closest('.muster-city-option')!.textContent!, /步 19 \/ 马 0/);
    assert.equal((modal.getByRole('slider', { name: '新野征兵人数' }) as HTMLInputElement).value, '0');
    assert.equal((modal.getByRole('slider', { name: '江陵征兵人数' }) as HTMLInputElement).value, '0');
    assert.ok(modal.getByText('征兵后国库：黄金 1 · 粮草 1'));
  } finally { restore(); }
});

test('QS C-04 campaign and transfer troop endpoints are actual stock independent of food or route', () => {
  for (const action of ['出征', '调兵'] as const) {
    const base = quantityState();
    const restore = renderWithLoadedState({ ...base, factions: base.factions.map((faction) => faction.id === base.playerFactionId
      ? { ...faction, resources: { ...faction.resources, food: 1 } } : faction) }, true);
    try {
      const form = openQuantityAction(action);
      for (const [index, kind] of ['步军', '马军', '水军'].entries()) {
        const slider = within(form).getByRole('slider', { name: `${action}${kind}` }) as HTMLInputElement;
        assert.equal(slider.min, '0');
        assert.equal(slider.max, String([801, 123, 17][index]));
        fireEvent.change(slider, { target: { value: slider.max } });
        assert.equal(slider.value, slider.max);
        fireEvent.change(slider, { target: { value: '0' } });
        assert.equal(slider.value, '0');
      }
    } finally { restore(); }
  }
});

test('QS C-05 food endpoints aggregate current non-food candidates and only a truce restricts targets', () => {
  for (const [month, restriction, tension] of [[1, 'none', false], [12, 'none', true], [12, 'truce', false], [12, 'alliance', false]] as const) {
    const base = quantityState();
    const state: Liubiao196State = { ...base, date: { year: 196, month, day: 1 },
      historicalEvent: month === 1 ? base.historicalEvent : {
        ...base.historicalEvent, status: tension ? 'active' : 'missed',
        checkedDate: { year: 196, month: 2, day: 1 },
        endsDate: tension ? { year: 197, month: 2, day: 1 } : null
      },
      treaties: restriction === 'alliance' ? [{
        id: 'qs-d2', formedDate: base.date, kind: 'alliance', fromFactionId: 'liu-biao', toFactionId: 'huang-zu'
      }] : [],
      truces: restriction === 'truce' ? [{
        factionAId: 'huang-zu', factionBId: 'liu-biao', effectiveDate: { year: 196, month, day: 1 },
        expiresDate: month === 12 ? { year: 197, month: 1, day: 30 } : { year: 196, month: 3, day: 1 },
        remainingDays: 60
      }] : [] };
    // Fail at the fixture boundary, rather than misdiagnosing a rejected load as a UI defect.
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
    const restore = renderWithLoadedState(state, true);
    try {
      const form = openQuantityAction('出征');
      const food = within(form).getByRole('slider', { name: '粮草' }) as HTMLInputElement;
      const candidates = restriction === 'truce' ? ['wancheng'] : ['wancheng', 'jiangxia'];
      const requirements = candidates.map((id) => getLiubiao196CampaignFoodRequirement(state, 'xiangyang', id, 600));
      assert.equal(food.min, String(Math.min(...requirements)));
      assert.equal(food.max, '100000');
      assert.equal(food.value, String(Math.max(...requirements)));
      fireEvent.change(within(form).getByRole('slider', { name: '出征步军' }), { target: { value: '301' } });
      assert.equal(food.min, String(Math.min(...candidates.map((id) => getLiubiao196CampaignFoodRequirement(state, 'xiangyang', id, 301)))));
      if (restriction !== 'none') {
        fireEvent.click(within(form).getByRole('button', { name: '编组并选择地图目标' }));
        const target = within(screen.getByRole('region', { name: '天下九州战略地图' })).getByRole('button', { name: '江夏' }) as HTMLButtonElement;
        assert.equal(target.disabled, restriction === 'truce');
        if (restriction === 'truce') assert.match(target.getAttribute('aria-description') ?? '', /停战期间不能出征/);
      }
    } finally { restore(); }
  }
});

test('QS C-06 food starts at longest candidate requirement and retains legal hand selection clamping only outside new bounds', () => {
  const state = quantityState();
  const restore = renderWithLoadedState(state, true);
  try {
    const form = openQuantityAction('出征');
    const food = within(form).getByRole('slider', { name: '粮草' }) as HTMLInputElement;
    const infantry = within(form).getByRole('slider', { name: '出征步军' });
    assert.equal(food.value, String(getLiubiao196CampaignFoodRequirement(state, 'xiangyang', 'wancheng', 600)));
    const handSelected = Number(food.min) + 31;
    fireEvent.change(food, { target: { value: String(handSelected) } });
    fireEvent.change(screen.getByLabelText('主将'), { target: { value: 'cai-mao' } });
    assert.equal(food.value, String(handSelected));
    fireEvent.change(infantry, { target: { value: '300' } });
    assert.equal(food.value, String(handSelected));
    fireEvent.change(infantry, { target: { value: '801' } });
    assert.equal(food.value, food.min);
    assert.equal(food.min, String(getLiubiao196CampaignFoodRequirement(state, 'xiangyang', 'jiangxia', 801)));
  } finally { restore(); }
  const cavalryOnly = { ...state, cities: state.cities.map((city) => city.id === 'xiangyang'
    ? { ...city, movableGarrison: { infantry: 0, cavalry: 123, navy: 0 } } : city) };
  const restoreEmpty = renderWithLoadedState(cavalryOnly, true);
  try {
    const form = openQuantityAction('出征');
    const food = within(form).getByRole('slider', { name: '粮草' }) as HTMLInputElement;
    assert.equal(food.disabled, true);
    assert.equal(food.value, '0', 'a disabled empty range is not a food selection');
    fireEvent.change(within(form).getByRole('slider', { name: '出征马军' }), { target: { value: '1' } });
    assert.equal(food.disabled, false);
    assert.equal(food.value, String(getLiubiao196CampaignFoodRequirement(cavalryOnly, 'xiangyang', 'wancheng', 1)),
      'the first legal range starts at the maximum candidate requirement, not the empty placeholder');
  } finally { restoreEmpty(); }
});

test('QS C-07 zero fixed and empty food ranges visibly distinguish real values and prevent invalid drafts', () => {
  const base = quantityState();
  const minimum = getLiubiao196CampaignFoodRequirement(base, 'xiangyang', 'jiangxia', 600);
  for (const scenario of ['fixed', 'shortage', 'zero-food', 'no-target', 'zero-troops'] as const) {
    const stock = scenario === 'fixed' ? minimum : scenario === 'shortage' ? minimum - 1 : scenario === 'zero-food' ? 0 : 100_000;
    const state: Liubiao196State = { ...base,
      factions: base.factions.map((faction) => faction.id === base.playerFactionId ? { ...faction, resources: { ...faction.resources, food: stock } } : faction),
      truces: scenario === 'no-target' ? [
        { factionAId: 'huang-zu', factionBId: 'liu-biao', effectiveDate: base.date, expiresDate: { year: 196, month: 3, day: 1 }, remainingDays: 60 },
        { factionAId: 'liu-biao', factionBId: 'zhang-xiu', effectiveDate: base.date, expiresDate: { year: 196, month: 3, day: 1 }, remainingDays: 60 }
      ] : [] };
    const restore = renderWithLoadedState(state, true);
    try {
      const form = openQuantityAction('出征');
      if (scenario === 'zero-troops') fireEvent.change(within(form).getByRole('slider', { name: '出征步军' }), { target: { value: '0' } });
      const food = within(form).getByRole('slider', { name: '粮草' }) as HTMLInputElement;
      const submit = within(form).getByRole('button', { name: '编组并选择地图目标' }) as HTMLButtonElement;
      assert.equal(food.disabled, true);
      assert.equal(food.min, food.max);
      assert.equal(food.value, scenario === 'fixed' ? String(minimum) : '0');
      assert.equal(submit.disabled, scenario !== 'fixed');
      if (scenario !== 'fixed') {
        const reason = within(form).getByRole('status', { name: '携粮无合法范围' });
        assert.match(reason.textContent!, /无合法范围/);
        assert.match(reason.textContent!, scenario === 'no-target' ? /无符合.*候选目标/ : scenario === 'zero-troops' ? /兵力为零/ : /最低需求.*库存.*缺少粮草/);
        fireEvent.submit(form);
        assert.ok(screen.getByRole('dialog', { name: '襄阳军事' }));
      } else {
        fireEvent.click(submit);
        assert.ok(screen.getByRole('button', { name: '返回编组' }));
      }
      fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
      assert.deepEqual(JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!), state);
    } finally { restore(); }
  }
  const restore = renderWithLoadedState({ ...base, factions: base.factions.map((faction) => faction.id === base.playerFactionId
    ? { ...faction, resources: { gold: 0, food: 0 } } : faction) }, true);
  try {
    const form = openQuantityAction('征兵');
    for (const slider of within(form).getAllByRole('slider') as HTMLInputElement[]) {
      assert.equal(slider.max, '0'); assert.equal(slider.value, '0'); assert.equal(slider.disabled, true);
    }
    assert.match(form.textContent!, /黄金或粮草不足/);
    assert.equal((within(form).getByRole('button', { name: '确认征兵' }) as HTMLButtonElement).disabled, true);
  } finally { restore(); }
});

test('QS C-08 quantities normalize by city and action on return reuse stock changes and visible reload', () => {
  const base = quantityState();
  const state = { ...base, cities: base.cities.map((city) => city.id === 'jiangling'
    ? { ...city, movableGarrison: { infantry: 37, cavalry: 2, navy: 0 } } : city) };
  const restore = renderWithLoadedState(state, true);
  try {
    let form = openQuantityAction('出征');
    fireEvent.change(within(form).getByRole('slider', { name: '出征步军' }), { target: { value: '301' } });
    fireEvent.change(within(form).getByRole('slider', { name: '出征马军' }), { target: { value: '77' } });
    const selectedFood = String(Number((within(form).getByRole('slider', { name: '粮草' }) as HTMLInputElement).min) + 31);
    fireEvent.change(within(form).getByRole('slider', { name: '粮草' }), { target: { value: selectedFood } });
    fireEvent.change(within(form).getByLabelText('主将'), { target: { value: 'cai-mao' } });
    fireEvent.click(within(form).getByRole('button', { name: '编组并选择地图目标' }));
    fireEvent.click(screen.getByRole('button', { name: '返回编组' }));
    assert.equal((screen.getByRole('slider', { name: '出征步军' }) as HTMLInputElement).value, '301');
    assert.equal((screen.getByRole('slider', { name: '粮草' }) as HTMLInputElement).value, selectedFood);
    assert.equal((screen.getByLabelText('主将') as HTMLSelectElement).value, 'cai-mao');
    const actions = within(screen.getByRole('group', { name: '军事动作' }));
    fireEvent.click(actions.getByRole('button', { name: '调兵' }));
    fireEvent.change(screen.getByRole('slider', { name: '调兵步军' }), { target: { value: '211' } });
    fireEvent.click(screen.getByRole('button', { name: '选择友军目的地' }));
    fireEvent.click(screen.getByRole('button', { name: '返回编组' }));
    assert.equal((screen.getByRole('slider', { name: '调兵步军' }) as HTMLInputElement).value, '211');
    fireEvent.click(actions.getByRole('button', { name: '出征' }));
    assert.equal((screen.getByRole('slider', { name: '出征步军' }) as HTMLInputElement).value, '301');
    assert.equal((screen.getByRole('slider', { name: '粮草' }) as HTMLInputElement).value, selectedFood);
    fireEvent.click(screen.getByRole('button', { name: '江陵' }));
    for (const [label, value] of [['出征步军', '37'], ['出征马军', '2'], ['出征水军', '0']]) {
      const slider = screen.getByRole('slider', { name: label }) as HTMLInputElement;
      assert.equal(slider.max, value);
      assert.equal(slider.value, value);
    }
    const reloaded = { ...state, cities: state.cities.map((city) => city.id === 'xiangyang'
      ? { ...city, movableGarrison: { infantry: 98, cavalry: 3, navy: 0 } } : city) };
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-3', serializeLiubiao196State(reloaded));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 3' }));
    assert.equal(screen.queryByRole('button', { name: '返回编组' }), null);
    form = openQuantityAction('出征');
    assert.ok(within(form).getByText('已沿用上次编组，可直接提交。'));
    for (const [label, value] of [['出征步军', '98'], ['出征马军', '3'], ['出征水军', '0']]) {
      assert.equal((within(form).getByRole('slider', { name: label }) as HTMLInputElement).value, value);
    }
  } finally { restore(); }

  const restoreStock = renderWithLoadedState(base, true);
  try {
    const form = openQuantityAction('出征', 'city-details');
    const infantry = within(form).getByRole('slider', { name: '出征步军' }) as HTMLInputElement;
    const food = within(form).getByRole('slider', { name: '粮草' }) as HTMLInputElement;
    fireEvent.change(infantry, { target: { value: '301' } });
    fireEvent.change(food, { target: { value: food.max } });
    const recruit = screen.getByRole('button', { name: '确认征兵' }).closest('form')!;
    fireEvent.change(within(recruit).getByRole('slider', { name: '步军' }), { target: { value: '2' } });
    fireEvent.click(within(recruit).getByRole('button', { name: '确认征兵' }));
    assert.equal(infantry.max, '803');
    assert.equal(infantry.value, '301', 'still-legal choices survive a canonical stock update');
    assert.equal(food.max, '99998');
    assert.equal(food.value, '99998', 'only an out-of-range food selection is truncated');
    fireEvent.change(infantry, { target: { value: '201' } });
    assert.equal(food.value, '99998', 'later range changes do not resurrect the old food selection');
  } finally { restoreStock(); }
});

test('QS C-09 displayed endpoints previews and disabled fields submit exactly the same canonical quantities', () => {
  for (const action of ['recruit', 'muster', 'campaign', 'transfer'] as const) {
    const base = quantityState();
    const food = getLiubiao196CampaignFoodRequirement(base, 'xiangyang', 'jiangxia', 401);
    const state: Liubiao196State = { ...base,
      factions: base.factions.map((faction) => faction.id === base.playerFactionId
        ? { ...faction, resources: action === 'campaign' ? { gold: 100_000, food }
          : action === 'transfer' ? faction.resources : { gold: 20, food: 20 } } : faction),
      cities: base.cities.map((city) => city.id === 'xiangyang' && (action === 'campaign' || action === 'transfer')
        ? { ...city, movableGarrison: { infantry: 401, cavalry: 0, navy: 0 } } : city) };
    const restore = renderWithLoadedState(state, true);
    try {
      let expected: Liubiao196State;
      if (action === 'recruit') {
        const form = openQuantityAction('征兵');
        const infantry = within(form).getByRole('slider', { name: '步军' }) as HTMLInputElement;
        const cavalry = within(form).getByRole('slider', { name: '马军' }) as HTMLInputElement;
        fireEvent.change(infantry, { target: { value: '0' } });
        fireEvent.change(cavalry, { target: { value: cavalry.max } });
        fireEvent.change(infantry, { target: { value: infantry.max } });
        assert.equal(infantry.value, '2'); assert.equal(cavalry.value, '6');
        assert.ok(within(form).getByText('消耗：黄金 20 · 粮草 20'));
        const officerId = (within(form).getByLabelText('执行人物') as HTMLSelectElement).value;
        expected = applyLiubiao196Command(state, { type: 'recruit', factionId: state.playerFactionId,
          cityId: 'xiangyang', infantry: 2, cavalry: 6, officerId });
        fireEvent.click(within(form).getByRole('button', { name: '确认征兵' }));
        assert.match(document.querySelector('.map-alert')!.textContent!, /步军 2、马军 6/);
      } else if (action === 'muster') {
        fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
        fireEvent.click(screen.getByRole('button', { name: /颁布全境征兵令/ }));
        const modal = within(screen.getByRole('dialog', { name: '全境征兵令' }));
        for (const name of ['新野', '江陵']) fireEvent.click(modal.getByRole('checkbox', { name: `将${name}纳入征兵分配` }));
        fireEvent.change(modal.getByRole('slider', { name: '马军占比' }), { target: { value: '50' } });
        const amount = modal.getByRole('slider', { name: '襄阳征兵人数' }) as HTMLInputElement;
        fireEvent.change(amount, { target: { value: amount.max } });
        assert.equal(amount.value, '10');
        assert.match(amount.closest('.muster-city-option')!.textContent!, /步 5 \/ 马 5/);
        assert.ok(modal.getByText('征兵后国库：黄金 0 · 粮草 0'));
        expected = applyLiubiao196Command(state, { type: 'recruit-muster', factionId: state.playerFactionId,
          allocations: [{ cityId: 'xiangyang', infantry: 5, cavalry: 5 }] });
        fireEvent.click(modal.getByRole('button', { name: '确认颁布征兵令' }));
        assert.match(screen.getByLabelText('战报栏').textContent!, /共征募步军5、马军5/);
      } else {
        const label = action === 'campaign' ? '出征' : '调兵';
        const form = openQuantityAction(label);
        const infantry = within(form).getByRole('slider', { name: `${label}步军` }) as HTMLInputElement;
        fireEvent.change(infantry, { target: { value: infantry.max } });
        assert.match(form.textContent!, new RegExp(`${label}合计 401 人`));
        for (const kind of ['马军', '水军']) {
          const slider = within(form).getByRole('slider', { name: `${label}${kind}` }) as HTMLInputElement;
          assert.equal(slider.disabled, true); assert.equal(slider.value, '0');
        }
        const targetCityId = action === 'campaign' ? 'jiangxia' : 'jiangling';
        if (action === 'campaign') {
          const fixedFood = within(form).getByRole('slider', { name: '粮草' }) as HTMLInputElement;
          assert.equal(fixedFood.min, String(food)); assert.equal(fixedFood.max, String(food));
          assert.equal(fixedFood.disabled, true); assert.equal(fixedFood.value, String(food));
          expected = applyLiubiao196Command(state, { type: 'launch-campaign', factionId: state.playerFactionId,
            fromCityId: 'xiangyang', targetCityId, infantry: 401, cavalry: 0, navy: 0, food,
            commanderId: (within(form).getByLabelText('主将') as HTMLSelectElement).value,
            deputyId: (within(form).getByLabelText('副将') as HTMLSelectElement).value });
        } else {
          assert.equal(within(form).queryByRole('slider', { name: '粮草' }), null);
          const route = getLiubiao196FriendlyRoute(state, state.playerFactionId, 'xiangyang', targetCityId)!;
          expected = applyLiubiao196Command(state, { type: 'move-garrison', factionId: state.playerFactionId,
            fromCityId: 'xiangyang', targetCityId, infantry: 401, cavalry: 0, navy: 0,
            food: getLiubiao196TransferFoodRequirement(state, 401, route.days),
            officerId: (within(form).getByLabelText('执行人物') as HTMLSelectElement).value });
        }
        fireEvent.click(within(form).getByRole('button', { name: action === 'campaign' ? '编组并选择地图目标' : '选择友军目的地' }));
        fireEvent.click(within(screen.getByRole('region', { name: '天下九州战略地图' }))
          .getByRole('button', { name: action === 'campaign' ? '江夏' : '江陵' }));
        fireEvent.click(screen.getByRole('button', { name: action === 'campaign' ? '确认出征' : '确认调兵' }));
        assert.match(document.querySelector('.map-alert')!.textContent!, /401/);
      }
      fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
      assert.deepEqual(JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!), expected, action);
    } finally { restore(); }
  }
});

test('QS C-10 longer-route rejection preserves hand-selected draft and cancellation preserves canonical state', () => {
  const state = quantityState();
  const restore = renderWithLoadedState(state, true);
  try {
    let form = openQuantityAction('出征');
    const food = within(form).getByRole('slider', { name: '粮草' }) as HTMLInputElement;
    const minimum = Number(food.min);
    const longRequirement = getLiubiao196CampaignFoodRequirement(state, 'xiangyang', 'wancheng', 600);
    assert.ok(minimum < longRequirement);
    fireEvent.change(food, { target: { value: food.min } });
    fireEvent.click(within(form).getByRole('button', { name: '编组并选择地图目标' }));
    assert.equal((screen.getByRole('button', { name: '确认出征' }) as HTMLButtonElement).disabled, true);
    const target = within(screen.getByRole('region', { name: '天下九州战略地图' })).getByRole('button', { name: '宛城' });
    assert.equal((target as HTMLButtonElement).disabled, false, 'stock, not selected food, determines target eligibility');
    fireEvent.click(target);
    fireEvent.click(screen.getByRole('button', { name: '确认出征' }));
    assert.ok(screen.getByText(`宛城至少需要${longRequirement.toLocaleString()}粮草，请取消编组并调整。`, { selector: '.command-modal-status' }));
    assert.equal(screen.queryByTestId('campaign-army-marker'), null);
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    assert.deepEqual(JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!), state);
    fireEvent.click(screen.getByRole('button', { name: '返回编组' }));
    form = screen.getByRole('button', { name: '编组并选择地图目标' }).closest('form')!;
    assert.equal((within(form).getByRole('slider', { name: '粮草' }) as HTMLInputElement).value, String(minimum));
    assert.equal((within(form).getByRole('slider', { name: '出征步军' }) as HTMLInputElement).value, '600');
    fireEvent.click(screen.getByRole('button', { name: '取消指令' }));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    assert.deepEqual(JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!), state);
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    const empty = { ...state, cities: state.cities.map((city) => city.id === 'xiangyang'
      ? { ...city, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } } : city) };
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-3', serializeLiubiao196State(empty));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 3' }));
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const menu = within(screen.getByRole('dialog', { name: '襄阳城市菜单' }));
    fireEvent.click(menu.getByRole('button', { name: '军事' }));
    fireEvent.click(menu.getByRole('button', { name: '出征' }));
    assert.ok(screen.getByText('当前没有可出征的可调守军。先征募守军，再返回此处编组。'));
    assert.equal(screen.queryByRole('button', { name: '编组并选择地图目标' }), null);
    fireEvent.click(screen.getByRole('button', { name: '前往征兵' }));
    assert.ok(screen.getByRole('button', { name: '确认征兵' }));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    assert.deepEqual(JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!), empty);
  } finally { restore(); }
});

test('zooms the map in, out, with the wheel, and resets to the default scale', () => {
  cleanup();
  render(<Liubiao196 />);

  const mapStage = screen.getByRole('region', { name: '天下九州战略地图' });
  const controls = screen.getByRole('group', { name: '地图缩放' });
  assert.ok(within(controls).getByText('100%'));
  fireEvent.click(within(controls).getByRole('button', { name: '放大地图' }));
  assert.ok(within(controls).getByText('125%'));
  fireEvent.wheel(mapStage, { deltaY: 100 });
  assert.ok(within(controls).getByText('100%'));
  fireEvent.click(within(controls).getByRole('button', { name: '重置地图缩放' }));
  assert.ok(within(controls).getByText('100%'));

  cleanup();
});

test('provides time controls, recruitment, campaign targeting, and three save slots', () => {
  const initial = createLiubiao196State(196);
  const requiredFood = getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', 'wancheng', 600);
  const restore = renderWithLoadedState({
    ...initial,
    factions: initial.factions.map((faction) => faction.id === initial.playerFactionId
      ? { ...faction, resources: { ...faction.resources, food: requiredFood + 600 } } : faction)
  });
  try {

  assert.ok(screen.getByRole('button', { name: '暂停' }));
  assert.ok(screen.getByRole('button', { name: '1×' }));
  assert.ok(screen.getByRole('button', { name: '3×' }));
  assert.equal(screen.queryByRole('button', { name: '2×' }), null);
  assert.equal(screen.getByRole('button', { name: '1×' }).getAttribute('aria-keyshortcuts'), '1');
  assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-keyshortcuts'), '3');
  assert.equal(screen.getByRole('button', { name: '1×' }).getAttribute('title'), '快捷键 1');
  assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('title'), '快捷键 3');
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityPanel = inspectSelectedCity('襄阳');
  fireEvent.click(within(cityPanel).getByText('军事'));
  fireEvent.click(screen.getByRole('button', { name: '确认征兵' }));
  fireEvent.click(screen.getByRole('button', { name: '关闭襄阳军事' }));
  fireEvent.click(within(cityPanel).getByText('军事'));
  fireEvent.click(screen.getByRole('button', { name: '编组并选择地图目标' }));
  assert.equal(screen.queryByRole('dialog', { name: '襄阳军事' }), null);
  const wancheng = within(screen.getByRole('region', { name: '天下九州战略地图' })).getByRole('button', { name: '宛城' });
  assert.ok(wancheng.getAttribute('aria-description')?.includes(`3日行军 · 粮草至少 ${requiredFood}`));
  fireEvent.click(wancheng);
  assert.ok(screen.getByRole('dialog', { name: '宛城城市详情' }));
  // Loading the funded fixture already opened the player-visible save menu.
  assert.ok(screen.getByRole('button', { name: '保存槽位 1' }));
  assert.ok(screen.getByRole('button', { name: '读取槽位 3' }));
  } finally { restore(); }
});

test('displays a marching army and updates its map position as days advance', async () => {
  const initial = createLiubiao196State(196);
  const requiredFood = getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', 'wancheng', 600);
  const restore = renderWithLoadedState({
    ...initial,
    factions: initial.factions.map((faction) => faction.id === initial.playerFactionId
      ? { ...faction, resources: { ...faction.resources, food: requiredFood + 600 } } : faction)
  });
  const container = document.body;
  try {

  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityPanel = inspectSelectedCity('襄阳');
  fireEvent.click(within(cityPanel).getByText('军事'));
  fireEvent.click(screen.getByRole('button', { name: '确认征兵' }));
  fireEvent.click(screen.getByRole('button', { name: '关闭襄阳军事' }));
  fireEvent.click(within(cityPanel).getByText('军事'));
  fireEvent.click(screen.getByRole('button', { name: '编组并选择地图目标' }));
  fireEvent.click(within(screen.getByRole('region', { name: '天下九州战略地图' })).getByRole('button', { name: '宛城' }));

  const armyMarker = screen.getByRole('img', { name: /刘表军，刘表领军，襄阳至宛城，剩余3日/ });
  const startingPosition = armyMarker.getAttribute('style');
  assert.match(startingPosition ?? '', /left: 48%/);
  assert.ok(container.querySelector('.campaign-army-label')?.textContent?.includes('600'));

  fireEvent.click(screen.getByRole('button', { name: '3×' }));
  await act(async () => new Promise((resolve) => window.setTimeout(resolve, 380)));

  const movingMarker = screen.getByRole('img', { name: /刘表军，刘表领军，襄阳至宛城，剩余2日/ });
  assert.notEqual(movingMarker.getAttribute('style'), startingPosition);
  assert.match(movingMarker.getAttribute('style') ?? '', /left: 45%/);

  await act(async () => new Promise((resolve) => window.setTimeout(resolve, 760)));
  const battleNotice = screen.getByRole('dialog', { name: '事件通知' });
  const report = within(battleNotice).getByRole('region', { name: '战斗结果详情' });
  // R5：到达日只入围城，首轮战报按围城第 1 日呈现逐日结算。
  assert.match(report.textContent ?? '', /围城第1日/);
  const details = report.querySelector<HTMLDetailsElement>('.battle-report-details')!;
  fireEvent.click(within(details).getByText('详情'));
  assert.ok(within(report).getByRole('heading', { name: '进攻方 · 刘表' }));
  assert.ok(within(report).getByRole('heading', { name: '守城方 · 张绣' }));
  assert.match(report.textContent ?? '', /进攻战力/);
  assert.match(report.textContent ?? '', /战损兵力/);
  assert.match(report.textContent ?? '', /战后剩余/);
  assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
  fireEvent.click(within(battleNotice).getByRole('button', { name: '确认' }));
  assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
  assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), 'true');
  } finally { restore(); }
});

test('moves troops through friendly roads to a selected friendly city', () => {
  cleanup();
  const { container } = render(<Liubiao196 />);

  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityPanel = inspectSelectedCity('襄阳');
  fireEvent.click(within(cityPanel).getByText('军事'));
  fireEvent.click(screen.getByRole('button', { name: '确认征兵' }));
  fireEvent.click(screen.getByRole('button', { name: '关闭襄阳军事' }));
  fireEvent.click(within(cityPanel).getByText('军事'));
  fireEvent.click(screen.getByRole('button', { name: '选择友军目的地' }));
  assert.equal(screen.queryByRole('dialog', { name: '襄阳军事' }), null);

  const mapAlert = container.querySelector('.map-alert')!;
  assert.match(mapAlert.textContent ?? '', /江陵（2日，粮草 600）/);
  fireEvent.click(screen.getByRole('region', { name: '天下九州战略地图' }).querySelector('button[aria-label="江陵"]')!);

  assert.ok(screen.getByRole('img', { name: /刘表军调动，襄阳至江陵，剩余2日/ }));
  assert.ok(screen.getByText(/襄阳 → 江陵 · 调动 · 2日/));
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const originPanel = inspectSelectedCity('襄阳');
  assert.ok(within(originPanel).getByText('600', { selector: '.province-ledger dd' }));

  cleanup();
});

test('moves a person from the city roster and shows their route on the map', () => {
  cleanup();
  const { container } = render(<Liubiao196 />);

  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityPanel = inspectSelectedCity('襄阳');
  fireEvent.click(within(cityPanel).getByRole('button', { name: '内政' }));
  const internalDialog = screen.getByRole('dialog', { name: '襄阳内政' });
  const personSelect = within(internalDialog).getByRole('combobox', { name: '调动人物' });
  fireEvent.change(personSelect, { target: { value: 'cai-mao' } });
  fireEvent.change(within(internalDialog).getByRole('combobox', { name: '目的城' }), { target: { value: 'jiangling' } });
  fireEvent.click(within(internalDialog).getByRole('button', { name: '启程调动' }));

  assert.ok(screen.getByRole('img', { name: '蔡瑁行进中，襄阳至江陵，剩余2日' }));
  assert.ok(screen.getByText('蔡瑁 · 襄阳 → 江陵 · 2日'));
  assert.doesNotMatch(container.querySelector('.city-officer-list')?.textContent ?? '', /蔡瑁/);
  cleanup();
});

test('confirms a diplomacy notice while paused and allows the player to withdraw the pending proposal', () => {
  cleanup();
  render(<Liubiao196 />);

  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const playerPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  fireEvent.click(within(playerPanel).getByText('外交'));
  fireEvent.click(within(screen.getByRole('dialog', { name: '刘表外交' })).getByRole('button', { name: '张绣' }));
  fireEvent.click(within(screen.getByRole('dialog', { name: '张绣外交' })).getByRole('button', { name: '提出结盟' }));
  assert.equal(screen.queryByRole('dialog', { name: '张绣外交' }), null);

  assert.ok(screen.getByRole('dialog', { name: '事件通知' }));
  fireEvent.click(screen.getByRole('button', { name: '确认' }));
  assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);

  assert.equal(screen.getByRole('button', { name: '1×' }).getAttribute('aria-pressed'), 'true');
  fireEvent.click(screen.getByText(/外交文书/));
  fireEvent.click(screen.getByRole('button', { name: '撤回对张绣的结盟提议' }));
  assert.ok(screen.getByText('致张绣 · 结盟 · 已撤回', { selector: '.outliner-entry span' }));

  cleanup();
});

test('requires a player choice for random events and saves the selected outcome', () => {
  cleanup();
  const previousStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      clear: () => storage.clear()
    }
  });
  try {
    let eventState = createLiubiao196State(1);
    eventState = {
      ...eventState,
      date: { year: 196, month: 3, day: 31 },
      historicalEvent: {
        id: 'jingzhou-tension-196', status: 'missed',
        checkedDate: { year: 196, month: 2, day: 1 }, endsDate: null
      }
    };
    const advanced = applyLiubiao196Command({ ...eventState, seed: 1, rngState: 1 }, { type: 'advance-day' });
    const preparedState = { ...advanced, notifications: advanced.notifications.filter((notice) => notice.eventChoices) };
    const pendingNotification = preparedState.notifications.find((notification) => notification.eventChoices);
    assert.ok(pendingNotification && pendingNotification.eventChoices);
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', serializeLiubiao196State(preparedState));
    render(<Liubiao196 />);

    fireEvent.click(screen.getByText('存档'));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    const dialog = screen.getByRole('dialog', { name: '事件通知' });
    assert.ok(within(dialog).getByText(pendingNotification.eventDescription!));
    assert.equal(within(dialog).queryByRole('button', { name: '确认' }), null);
    const choice = pendingNotification.eventChoices![0]!;
    fireEvent.click(within(dialog).getByRole('button', { name: new RegExp(choice.label) }));
    const resultDialog = screen.getByRole('dialog', { name: '事件通知' });
    assert.ok(within(resultDialog).getByRole('heading', { name: new RegExp(`已处理：${choice.label}`) }));
    assert.ok(within(resultDialog).getByText(/黄金|粮草|人口|城防|可调守军/));
    assert.equal(within(resultDialog).queryByRole('button', { name: new RegExp(choice.label) }), null);
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 1' }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    assert.ok(screen.getByRole('dialog', { name: '事件通知' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '事件通知' })).getByRole('button', { name: '确认' }));
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    assert.equal(screen.getByRole('button', { name: '1×' }).getAttribute('aria-pressed'), 'true');

    fireEvent.click(screen.getByRole('button', { name: '保存槽位 1' }));
    const saved = JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-1')!);
    assert.equal(saved.randomEventHistory[0].status, 'resolved');
    assert.equal(saved.randomEventHistory[0].choiceId, choice.id);
  } finally {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  }
});


// ── 分兵种切片验收用例（TC-9；规格 spec/campaign-garrison-by-troop.md §11、§6）──
function installLiubiao196Save(troops: { infantry: number; cavalry: number; navy: number }, suppliedState?: Liubiao196State) {
  const previousStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear()
    }
  });
  const initial = createLiubiao196State(196);
  const saved = {
    ...initial,
    cities: initial.cities.map((city) => city.id === 'xiangyang'
      ? { ...city, movableGarrison: { infantry: troops.infantry, cavalry: troops.cavalry, navy: troops.navy } }
      : city)
  };
  window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', serializeLiubiao196State(suppliedState ?? saved));
  return () => {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  };
}

function loadLiubiao196SlotOneAndOpenMilitary(action: 'campaign' | 'transfer') {
  const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
  const map = within(screen.getByRole('region', { name: '天下九州战略地图' }));
  fireEvent.click(screen.getByRole('button', { name: '暂停' }));
  fireEvent.click(screen.getByText('存档', { exact: true }));
  fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
  fireEvent.click(commands.getByRole('button', { name: '军事' }));
  if (action === 'transfer') {
    fireEvent.click(within(screen.getByRole('group', { name: '军事动作' })).getByRole('button', { name: '调兵' }));
  }
  fireEvent.click(map.getByRole('button', { name: '襄阳' }));
  return within(screen.getByRole('dialog', { name: '襄阳军事' }));
}

for (const scenario of [
  { name: 'own', city: '新野', hint: /己方城市不能作为出征目标/ },
  { name: 'non-adjacent', city: '许昌', hint: /与出发城市不相邻/ },
  { name: 'food', city: '宛城', hint: /行军预计\d+日，需粮草\d+，缺少粮草\d+/ },
  { name: 'unknown', city: '成都', hint: /情报不足，无法判定出征目标/ },
  { name: 'expired', city: '成都', hint: /情报不足，无法判定出征目标/ }
]) {
  test(`Xiangyang target feedback ${scenario.name} is explicit, read-only and does not expose hidden state`, () => {
    let visibleFeedback: string | undefined;
    for (const hiddenVariant of [false, true]) {
      cleanup();
      const initial = createPlayerCampaignSelectionState();
      const targetId = scenario.name === 'food' ? 'wancheng' : 'jiangling';
      const minimumFood = getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', targetId, 600);
      const roadDays = liubiao196Roads.find(([from, to]: readonly [string, string, number]) => from === 'xiangyang' && to === targetId || from === targetId && to === 'xiangyang')![2];
      const state: Liubiao196State = {
        ...initial,
        factions: initial.factions.map((faction) => scenario.name === 'food' && faction.id === 'liu-biao'
          ? { ...faction, resources: { ...faction.resources, food: minimumFood - 1 } } : faction),
        intelligenceReports: scenario.name === 'expired'
          ? [...initial.intelligenceReports, {
            observerFactionId: 'liu-biao', observerPersonId: null, cityId: 'chengdu',
            observedDate: { year: 195, month: 11, day: 30 }, source: 'scouted' as const,
            ownerFactionName: '刘焉', population: 7000, land: 7, fort: 50, fixedGarrison: 300, movableGarrison: 0
          }]
          : initial.intelligenceReports,
        // Change only unobserved ground truth, never to manufacture occupation.
        cities: initial.cities.map((city) => hiddenVariant && (
          scenario.name === 'unknown' && city.id === 'chengdu' || scenario.name === 'expired' && city.id === 'chengdu'
        ) ? { ...city, ownerFactionId: 'yuan-shao', population: 987654, fixedGarrison: 765432 } : city)
      };
      const restore = installLiubiao196Save({ infantry: 600, cavalry: 0, navy: 0 }, state);
      try {
        const { container } = render(<Liubiao196 />);
        const military = loadLiubiao196SlotOneAndOpenMilitary('campaign');
        if (scenario.name === 'food') fireEvent.change(military.getByRole('slider', { name: '粮草' }), { target: { value: String(minimumFood - 2) } });
        fireEvent.click(military.getByRole('button', { name: '编组并选择地图目标' }));
        const target = within(screen.getByRole('region', { name: '天下九州战略地图' })).getByRole('button', { name: scenario.city });
        assert.equal((target as HTMLButtonElement).disabled, true);
        for (let visit = 0; visit < 2; visit += 1) {
          fireEvent.pointerEnter(target);
          const card = container.querySelector('.map-hover-card')!;
          assert.ok(card);
          assert.match(card.textContent ?? '', scenario.hint);
          if (scenario.name === 'food') {
            const playerFood = state.factions.find((faction) => faction.id === 'liu-biao')!.resources.food;
            const tooltip = `行军预计${roadDays}日，需粮草${minimumFood}，缺少粮草${minimumFood - playerFood}`;
            assert.equal(card.querySelector('small')?.textContent, tooltip);
            assert.ok(target.getAttribute('aria-description')?.includes(tooltip));
          }
          if (scenario.name === 'unknown' || scenario.name === 'expired') {
            assert.doesNotMatch(card.textContent ?? '', /987,654|765,432|袁绍|我方战力|敌方守军|人口|城防/);
            const feedback = `${target.getAttribute('aria-description')}|${card.textContent}|${target.className}`;
            if (visibleFeedback !== undefined) assert.equal(feedback, visibleFeedback);
            visibleFeedback = feedback;
          }
          fireEvent.pointerLeave(target);
        }
        fireEvent.click(target);
        assert.equal((screen.getByRole('button', { name: '确认出征' }) as HTMLButtonElement).disabled, true);
        fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
        assert.deepEqual(JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!), state);
      } finally { restore(); }
    }
  });
}

test('Xiangyang target does not show faction shortage when only draft food is low', () => {
  cleanup();
  const initial = createPlayerCampaignSelectionState();
  const minimumFood = getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', 'wancheng', 600);
  const state: Liubiao196State = {
    ...initial,
    factions: initial.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, food: minimumFood } } : faction)
  };
  const restore = installLiubiao196Save({ infantry: 600, cavalry: 0, navy: 0 }, state);
  try {
    const { container } = render(<Liubiao196 />);
    const military = loadLiubiao196SlotOneAndOpenMilitary('campaign');
    fireEvent.change(military.getByRole('slider', { name: '粮草' }), { target: { value: String(minimumFood - 2) } });
    fireEvent.click(military.getByRole('button', { name: '编组并选择地图目标' }));
    const target = within(screen.getByRole('region', { name: '天下九州战略地图' })).getByRole('button', { name: '宛城' });
    assert.equal((target as HTMLButtonElement).disabled, false);
    fireEvent.pointerEnter(target);
    const card = container.querySelector('.map-hover-card')!;
    assert.ok(card);
    assert.doesNotMatch(card.textContent ?? '', /行军预计.*缺少粮草/);
  } finally { restore(); }
});

for (const confirmation of ['button', 'same-city'] as const) {
  test(`Xiangyang campaign UI selects and submits Wancheng via ${confirmation}`, () => {
    cleanup();
    const state = createPlayerCampaignSelectionState();
    const requiredFood = getLiubiao196CampaignFoodRequirement(state, 'xiangyang', 'wancheng', 600);
    const restore = installLiubiao196Save({ infantry: 600, cavalry: 0, navy: 0 }, state);
    try {
      render(<Liubiao196 />);
      const military = loadLiubiao196SlotOneAndOpenMilitary('campaign');
      fireEvent.change(military.getByRole('slider', { name: '粮草' }), { target: { value: String(requiredFood) } });
      fireEvent.click(military.getByRole('button', { name: '编组并选择地图目标' }));
      const target = within(screen.getByRole('region', { name: '天下九州战略地图' })).getByRole('button', { name: '宛城' });
      assert.equal((target as HTMLButtonElement).disabled, false);
      assert.ok(target.getAttribute('aria-description')?.includes(`3日行军 · 粮草至少 ${requiredFood}`));
      fireEvent.click(target);
      assert.equal(screen.queryByTestId('campaign-army-marker'), null);
      // Saving while only selecting must preserve every canonical field, including intel/RNG.
      fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
      assert.deepEqual(JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!), state);
      if (confirmation === 'button') fireEvent.click(screen.getByRole('button', { name: '确认出征' }));
      else fireEvent.click(target);
      assert.ok(screen.getByTestId('campaign-army-marker'));
      fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
      const after = JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!) as Liubiao196State;
      assert.equal(after.campaigns[0]!.targetCityId, 'wancheng');
      assert.equal(after.campaigns[0]!.food, requiredFood);
      assert.equal(after.cities.find((city) => city.id === 'xiangyang')!.movableGarrison.infantry, 0);
      assert.equal(after.factions.find((faction) => faction.id === 'liu-biao')!.resources.food, 0);
    } finally { restore(); }
  });
}

test('TC-9 出征编组各兵种输入上限分别取该城对应库存、零库存兵种禁用并说明具体兵种数值', () => {
  cleanup();
  const restore = installLiubiao196Save({ infantry: 400, cavalry: 120, navy: 0 });
  try {
    render(<Liubiao196 />);
    const dialog = loadLiubiao196SlotOneAndOpenMilitary('campaign');
    const container = screen.getByRole('dialog', { name: '襄阳军事' });
    const infantry = container.querySelector('input[name="infantry"]') as HTMLInputElement;
    const cavalry = container.querySelector('input[name="cavalry"]') as HTMLInputElement;
    const navy = container.querySelector('input[name="navy"]') as HTMLInputElement;
    assert.ok(infantry && cavalry && navy);
    assert.equal(infantry.max, '400');
    assert.equal(cavalry.max, '120');
    assert.equal(navy.max, '0');
    assert.equal(infantry.disabled, false);
    assert.equal(cavalry.disabled, false);
    assert.equal(navy.disabled, true);
    assert.match(container.textContent ?? '', /可调守军 520（步 400 \/ 骑 120 \/ 水 0）/);
    assert.match(container.textContent ?? '', /零库存兵种不可选：步军 400、马军 120、水军 0/);
    assert.ok(dialog.getByText(/各兵种上限分别取本城对应兵种可调守军/));
  } finally {
    restore();
  }
});

test('TC-9 城市快捷军事弹窗的调兵三输入上限分别取该城对应库存、零库存兵种禁用', () => {
  cleanup();
  const restore = installLiubiao196Save({ infantry: 400, cavalry: 120, navy: 0 });
  try {
    render(<Liubiao196 />);
    const dialog = loadLiubiao196SlotOneAndOpenMilitary('transfer');
    const container = screen.getByRole('dialog', { name: '襄阳军事' });
    const infantry = container.querySelector('input[name="transferInfantry"]') as HTMLInputElement;
    const cavalry = container.querySelector('input[name="transferCavalry"]') as HTMLInputElement;
    const navy = container.querySelector('input[name="transferNavy"]') as HTMLInputElement;
    assert.ok(infantry && cavalry && navy);
    assert.equal(infantry.max, '400');
    assert.equal(cavalry.max, '120');
    assert.equal(navy.max, '0');
    assert.equal(infantry.disabled, false);
    assert.equal(cavalry.disabled, false);
    assert.equal(navy.disabled, true);
    assert.match(container.textContent ?? '', /可调步 400 \/ 骑 120 \/ 水 0/);
    assert.ok(dialog.getByText(/零库存兵种不可选：步军 400、马军 120、水军 0/));
  } finally {
    restore();
  }
});

test('TC-9 出征编组超额选择截至兵种库存且未确认草稿不改状态', () => {
  cleanup();
  const base = quantityState();
  const state = { ...base, cities: base.cities.map((city) => city.id === 'xiangyang'
    ? { ...city, movableGarrison: { infantry: 400, cavalry: 120, navy: 0 } } : city) };
  const restore = installLiubiao196Save({ infantry: 400, cavalry: 120, navy: 0 }, state);
  try {
    render(<Liubiao196 />);
    const dialog = loadLiubiao196SlotOneAndOpenMilitary('campaign');
    const container = screen.getByRole('dialog', { name: '襄阳军事' });
    const cavalry = container.querySelector('input[name="cavalry"]') as HTMLInputElement;
    const form = container.querySelector('form.panel-form') as HTMLFormElement;
    fireEvent.change(cavalry, { target: { value: '121' } });
    assert.equal(cavalry.value, '120');
    assert.ok(dialog.getByText(/各兵种上限分别取本城对应兵种可调守军/));
    // Controlled ranges cannot submit DOM overflow. Command rejection remains
    // covered by simulation TC-1; composing alone still cannot spend anything.
    fireEvent.submit(form);
    assert.equal(screen.queryByTestId('campaign-army-marker'), null);
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    assert.deepEqual(JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!), state);
  } finally {
    restore();
  }
});


// ── 训练守军军事入口 TC-9（UI；规格 spec/garrison-training-military-menu.md）──
// 数值一律以 §5 FR-1 的 [状态: 推断] 常量为验收口径；新增用例不使用 exact（避免基线 TS2769 新增）。
type TrainingOverrides = {
  training?: number;
  fixedGarrison?: number;
  movableGarrison?: { infantry: number; cavalry: number; navy: number };
  gold?: number;
  food?: number;
  cooldown?: boolean;   // 置 lastTrainDate 为当日 → 冷却剩余 30 日
  noOfficer?: boolean;  // 本城驻守人物置重病 → 无合格执行者
  playerPersonId?: string;
};

function installTrainingSave(overrides: TrainingOverrides = {}) {
  const previousStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear()
    }
  });
  const initial = createLiubiao196State(196);
  const saved: Liubiao196State = {
    ...initial,
    playerPersonId: overrides.playerPersonId ?? initial.playerPersonId,
    ambition: overrides.playerPersonId && overrides.playerPersonId !== initial.rulerPersonId
      ? { id: 'earn-merit', title: '以功立名', status: 'active', completedDate: null } : initial.ambition,
    rulerAmbitions: overrides.playerPersonId && overrides.playerPersonId !== initial.rulerPersonId && 'holderPersonId' in initial.ambition
      ? [...initial.rulerAmbitions, initial.ambition] : initial.rulerAmbitions,
    intelligenceReports: overrides.playerPersonId && overrides.playerPersonId !== initial.rulerPersonId
      ? [...initial.intelligenceReports, {
        observerFactionId: null, observerPersonId: overrides.playerPersonId, cityId: 'xiangyang', observedDate: initial.date,
        source: 'person-location' as const, ownerFactionName: '刘表', population: 12000, land: 8, fort: 70,
        fixedGarrison: 300, movableGarrison: 0
      }] : initial.intelligenceReports,
    factions: initial.factions.map((entry) => entry.id === 'liu-biao'
      ? { ...entry, resources: { gold: overrides.gold ?? entry.resources.gold, food: overrides.food ?? entry.resources.food } }
      : entry),
    persons: overrides.noOfficer
      ? initial.persons.map((person) => person.cityId === 'xiangyang' && person.factionId === 'liu-biao'
          ? { ...person, health: 'severe' as const }
          : person)
      : initial.persons,
    cities: initial.cities.map((entry) => entry.id === 'xiangyang'
      ? {
          ...entry,
          training: overrides.training ?? entry.training,
          fixedGarrison: overrides.fixedGarrison ?? entry.fixedGarrison,
          movableGarrison: overrides.movableGarrison ?? entry.movableGarrison,
          civicWorks: overrides.cooldown ? { ...entry.civicWorks, lastTrainDate: { ...initial.date } } : entry.civicWorks
        }
      : entry)
  };
  window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', serializeLiubiao196State(saved));
  return () => {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  };
}

function loadTrainingScenario() {
  fireEvent.click(screen.getByRole('button', { name: '暂停' }));
  fireEvent.click(screen.getByText('存档'));
  fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
}

function openTrainingFromResidentMilitary() {
  loadTrainingScenario();
  const commandBar = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
  fireEvent.click(commandBar.getByRole('button', { name: '内政' }));
  assert.equal(within(screen.getByRole('group', { name: '内政动作' })).queryByRole('button', { name: '训练守军' }), null);
  fireEvent.click(within(screen.getByRole('dialog', { name: '内政指令' })).getByRole('button', { name: '襄阳' }));
  fireEvent.click(commandBar.getByRole('button', { name: '军事' }));
  fireEvent.click(within(screen.getByRole('group', { name: '军事动作' })).getByRole('button', { name: '训练守军' }));
  return screen.getByRole('dialog', { name: '襄阳军事' });
}

function openTrainingFromCityMenu() {
  loadTrainingScenario();
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
  fireEvent.click(within(cityMenu).getByRole('button', { name: '内政' }));
  assert.equal(within(cityMenu).queryByRole('button', { name: '训练守军' }), null);
  fireEvent.click(within(cityMenu).getByRole('button', { name: '军事' }));
  fireEvent.click(within(cityMenu).getByRole('button', { name: '训练守军' }));
  return screen.getByRole('dialog', { name: '襄阳军事' });
}

function openTrainingFromCityDetailsMilitaryShortcut() {
  loadTrainingScenario();
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
  fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
  const cityPanel = inspectSelectedCity('襄阳');
  fireEvent.click(within(cityPanel).getByRole('button', { name: '军事' }));
  const militaryDialog = screen.getByRole('dialog', { name: '襄阳军事' });
  fireEvent.click(within(within(militaryDialog).getByRole('group', { name: '军事快捷动作' })).getByRole('button', { name: '训练守军' }));
  return militaryDialog;
}

function trainingForm(dialog: HTMLElement) {
  const form = dialog.querySelector('form[aria-label="训练守军表单"]') as HTMLFormElement | null;
  assert.ok(form, '未找到训练守军表单');
  return form;
}

test('训练守军 TC-9 三条军事入口复用同一表单与 train-troops，按入口显示在操作区或中央快捷对话框', () => {
  const routes = [
    { name: '常驻军事', open: openTrainingFromResidentMilitary, docked: true },
    { name: '城市点击军事菜单', open: openTrainingFromCityMenu, docked: true },
    { name: '城市详情军事快捷入口', open: openTrainingFromCityDetailsMilitaryShortcut, docked: false }
  ] as const;
  for (const route of routes) {
    cleanup();
    const restore = installTrainingSave();
    try {
      render(<Liubiao196 />);
      const dialog = route.open();
      let form = trainingForm(dialog);
      assert.equal(dialog.classList.contains('command-workspace'), route.docked, route.name);
      assert.equal(dialog.getAttribute('aria-modal') === 'true', !route.docked, route.name);
      assert.match(dialog.textContent ?? '', /训练守军 · \[推断\]/, route.name);
      assert.match(form.textContent ?? '', /当前训练度 50 \/ 100 \[推断\]/, route.name);
      assert.match(form.textContent ?? '', /本次提升 \+5 \[推断\]（达上限将钳制至 100 \[推断\]）/, route.name);
      assert.match(form.textContent ?? '', /冷却剩余 0 日 · 同城 30 日冷却 \[推断\]/, route.name);
      assert.match(form.textContent ?? '', /成本：黄金 120 \[推断\] · 粮草 120 \[推断\]/, route.name);
      assert.doesNotMatch(form.textContent ?? '', /已确认|来源核验通过|用户明确确认/, route.name);
      assert.doesNotMatch(screen.getByRole('region', { name: '天下九州战略地图' }).textContent ?? '', /目标城|编组/, route.name);
      if (!route.docked) {
        const shortcuts = within(dialog).getByRole('group', { name: '军事快捷动作' });
        fireEvent.click(within(shortcuts).getByRole('button', { name: '出征' }));
        assert.ok(within(dialog).getByRole('region', { name: '出征' }), route.name);
        fireEvent.click(within(shortcuts).getByRole('button', { name: '训练守军' }));
        form = trainingForm(dialog);
      }
      const submit = within(form).getByRole('button', { name: '确认训练' }) as HTMLButtonElement;
      assert.equal(submit.disabled, false, route.name);
      assert.equal((form.querySelector('select[name="officer"]') as HTMLSelectElement).value, 'liu-biao', route.name);
      fireEvent.submit(form);
      const updated = trainingForm(screen.getByRole('dialog', { name: '襄阳军事' }));
      assert.match(updated.textContent ?? '', /当前训练度 55 \/ 100 \[推断\]/, route.name);
      assert.match(updated.textContent ?? '', /冷却剩余 30 日/, route.name);
      assert.match(updated.textContent ?? '', /训练冷却未满：还需 30 日（同城 30 日冷却 \[推断\]）/, route.name);
      assert.equal((within(updated).getByRole('button', { name: '确认训练' }) as HTMLButtonElement).disabled, true, route.name);
    } finally {
      restore();
    }
  }
});

test('训练守军 TC-4 未选己方城市时沿用常驻军事选城流程', () => {
  cleanup();
  const restore = installTrainingSave();
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByRole('button', { name: '宛城' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '宛城城市菜单' })).getByRole('button', { name: '军事' }));
    const commandBar = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
    fireEvent.click(commandBar.getByRole('button', { name: '军事' }));
    fireEvent.click(within(screen.getByRole('group', { name: '军事动作' })).getByRole('button', { name: '训练守军' }));
    const cityPicker = screen.getByRole('dialog', { name: '军事指令' });
    assert.match(cityPicker.textContent ?? '', /在地图上选择己方城市/);
    fireEvent.click(within(cityPicker).getByRole('button', { name: '襄阳' }));
    const dialog = screen.getByRole('dialog', { name: '襄阳军事' });
    assert.ok(trainingForm(dialog));
    assert.equal(dialog.classList.contains('command-workspace'), true);
    assert.match(trainingForm(dialog).textContent ?? '', /当前训练度 50 \/ 100 \[推断\]/);
  } finally {
    restore();
  }
});

test('训练守军 TC-5 非己方城市军事入口禁用且城市详情不提供军事快捷提交', () => {
  cleanup();
  render(<Liubiao196 />);
  fireEvent.click(screen.getByRole('button', { name: '宛城' }));
  const cityMenu = screen.getByRole('dialog', { name: '宛城城市菜单' });
  fireEvent.click(within(cityMenu).getByRole('button', { name: '军事' }));
  const trainingButton = within(cityMenu).getByRole('button', { name: '训练守军' }) as HTMLButtonElement;
  assert.equal(trainingButton.disabled, true);
  assert.equal(screen.queryByRole('form', { name: '训练守军表单' }), null);
  fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
  const cityDetails = inspectSelectedCity('宛城');
  assert.equal(within(cityDetails).queryByRole('button', { name: '军事' }), null);
  cleanup();
});

test('训练守军使用固定玩家势力权限，不因旧玩家人物引用而禁用', () => {
  cleanup();
  const restore = installTrainingSave({ playerPersonId: 'cai-mao' });
  try {
    render(<Liubiao196 />);
    const form = trainingForm(openTrainingFromCityDetailsMilitaryShortcut());
    assert.doesNotMatch(form.textContent ?? '', /当前身份无权发起训练/);
    assert.equal((within(form).getByRole('button', { name: '确认训练' }) as HTMLButtonElement).disabled, false);
  } finally {
    restore();
  }
});

test('训练度切片 TC-9 训练守军五类禁用原因：上限/守军空/冷却/资源不足/无合格执行者均禁用并写明具体原因', () => {
  const scenarios: readonly { label: string; overrides: TrainingOverrides; reason: RegExp }[] = [
    { label: '训练度达上限', overrides: { training: 100 }, reason: /训练度已达上限 100 \[推断\]，无法继续训练/ },
    { label: '守军为空', overrides: { fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } }, reason: /守军为空：固定守军与可调守军合计为 0/ },
    { label: '冷却未满', overrides: { cooldown: true }, reason: /训练冷却未满：还需 30 日（同城 30 日冷却 \[推断\]）/ },
    { label: '资源不足', overrides: { gold: 0 }, reason: /资源不足：需黄金 120 \[推断\]、粮草 120 \[推断\]/ },
    { label: '无合格执行者', overrides: { noOfficer: true }, reason: /无合格执行者：需要驻守本城的太守或本势力君主/ }
  ];
  for (const scenario of scenarios) {
    cleanup();
    const restore = installTrainingSave(scenario.overrides);
    try {
      render(<Liubiao196 />);
      const form = trainingForm(openTrainingFromCityDetailsMilitaryShortcut());
      assert.match(form.textContent ?? '', scenario.reason, scenario.label);
      assert.equal((within(form).getByRole('button', { name: '确认训练' }) as HTMLButtonElement).disabled, true, scenario.label);
    } finally {
      restore();
    }
  }
});


test('commerce and agriculture are available from the resident bar, city details, and city menu without revealing enemy yields', () => {
  cleanup();
  render(<Liubiao196 />);
  try {
    const toolbar = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
    fireEvent.click(toolbar.getByRole('button', { name: /内政/ }));
    const internalActions = within(screen.getByRole('group', { name: '内政动作' }));
    assert.ok(internalActions.getByRole('button', { name: '发展商业' }));
    assert.ok(internalActions.getByRole('button', { name: '发展农业' }));
    fireEvent.click(internalActions.getByRole('button', { name: '发展商业' }));
    const picker = screen.getByRole('dialog', { name: '内政指令' });
    fireEvent.click(within(picker).getByRole('button', { name: '襄阳' }));
    let form = screen.getByRole('form', { name: '发展商业表单' });
    assert.match(form.textContent ?? '', /执行者：刘表/);
    assert.match(form.textContent ?? '', /当前等级 8 → 目标等级 9/);
    assert.match(form.textContent ?? '', /成本：黄金 500/);
    assert.match(form.textContent ?? '', /当前等级的实际下月收入预览/);
    fireEvent.click(within(form).getByRole('button', { name: '确认发展商业' }));
    assert.match(screen.getByText(/发展商业，等级由8提升至9/, { selector: '.log-ticker' }).textContent ?? '', /耗费500金/);
    fireEvent.click(internalActions.getByRole('button', { name: '发展农业' }));
    form = screen.getByRole('form', { name: '发展农业表单' });
    assert.match(form.textContent ?? '', /当前等级 0 → 目标等级 1/);
    assert.match(within(form).getByText(/当前等级的实际下月收入预览/).textContent ?? '', /预计金 22 \/ 月 · 粮 12 \/ 月/);
    assert.match(within(form).getByText(/本次若成功升级的假设下月收入/).textContent ?? '', /预计金 22 \/ 月 · 粮 13 \/ 月/);
    fireEvent.click(within(form).getByRole('button', { name: '确认发展农业' }));
    assert.match(screen.getByText(/发展农业，等级由0提升至1/, { selector: '.log-ticker' }).textContent ?? '', /耗费100金/);
    cleanup();

    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
    const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
    assert.ok(within(cityPanel).getByText('农业', { selector: 'dt' }));
    fireEvent.click(within(cityPanel).getByRole('button', { name: '发展农业' }));
    assert.ok(screen.getByRole('form', { name: '发展农业表单' }));
    cleanup();

    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const contextMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(contextMenu).getByRole('button', { name: '内政' }));
    assert.ok(within(contextMenu).getByRole('button', { name: '发展商业' }));
    assert.ok(within(contextMenu).getByRole('button', { name: '发展农业' }));
    fireEvent.click(within(contextMenu).getByRole('button', { name: '发展农业' }));
    assert.ok(screen.getByRole('form', { name: '发展农业表单' }));

    fireEvent.click(screen.getByRole('button', { name: '取消指令' }));
    fireEvent.click(screen.getByRole('button', { name: '宛城' }));
    const enemy = inspectSelectedCity('宛城');
    assert.equal(within(enemy).queryByText('农业', { selector: 'dt' }), null);
    assert.equal(within(enemy).queryByText(/预计税收|粮草产出/), null);
    assert.doesNotMatch(enemy.textContent ?? '', /发展商业|发展农业|太守|资格/);
  } finally { cleanup(); }
});

test('governed cities expose focus controls but not manual commerce or agriculture controls, even for an ineligible governor', () => {
  cleanup();
  const previousStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear()
    }
  });
  try {
    const initial = createLiubiao196State(196);
    const state: Liubiao196State = {
      ...initial,
      persons: initial.persons.map((person) => person.id === 'cai-mao'
        ? { ...person, office: 'administrator', health: 'severe' } : person)
    };
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', serializeLiubiao196State(state));
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '襄阳城市菜单' })).getByRole('button', { name: '城市详情' }));
    const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
    const focus = within(cityPanel).getByRole('group', { name: '城市发展方向' });
    assert.match(cityPanel.textContent ?? '', /已任命太守；所选方向在月初由合格太守自动发展/);
    fireEvent.click(within(focus).getByRole('button', { name: '农业方向' }));
    assert.equal(within(focus).getByRole('button', { name: '农业方向' }).getAttribute('aria-pressed'), 'true');
    assert.equal(within(cityPanel).queryByRole('button', { name: '发展商业' }), null);
    assert.equal(within(cityPanel).queryByRole('button', { name: '发展农业' }), null);
    assert.ok(within(cityPanel).getByRole('button', { name: '修筑城防' }));

    fireEvent.click(within(screen.getByRole('navigation', { name: '常驻指令栏' })).getByRole('button', { name: '内政' }));
    const actions = within(screen.getByRole('group', { name: '内政动作' }));
    assert.equal(actions.queryByRole('button', { name: '发展商业' }), null);
    assert.equal(actions.queryByRole('button', { name: '发展农业' }), null);
    assert.ok(actions.getByRole('button', { name: '修筑城防' }));

    fireEvent.click(screen.getByRole('button', { name: '取消指令' }));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    const saved = deserializeLiubiao196State(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!);
    assert.equal(saved.cities.find((city) => city.id === 'xiangyang')!.developmentFocus, 'agriculture');
    assert.deepEqual(saved.date, state.date);
    assert.deepEqual(saved.factions, state.factions);
  } finally {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  }
});

function openCivicFromResidentBar(label: '安民' | '临时征税') {
  const toolbar = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
  fireEvent.click(toolbar.getByRole('button', { name: /内政/ }));
  const actions = within(screen.getByRole('group', { name: '内政动作' }));
  fireEvent.click(actions.getByRole('button', { name: label }));
  const picker = screen.getByRole('dialog', { name: '内政指令' });
  fireEvent.click(within(picker).getByRole('button', { name: '襄阳' }));
  return screen.getByRole('form', { name: `${label}表单` });
}

test('C-04 complete application exposes fixed dual-cost pacification at all three entrances', () => {
  cleanup();
  try {
    render(<Liubiao196 />);
    const toolbar = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
    fireEvent.click(toolbar.getByRole('button', { name: /内政/ }));
    const residentActions = within(screen.getByRole('group', { name: '内政动作' }));
    assert.ok(residentActions.getByRole('button', { name: '安民' }));
    assert.ok(residentActions.getByRole('button', { name: '临时征税' }));
    assert.equal(residentActions.queryByRole('button', { name: '安抚民心' }), null);
    assert.equal(residentActions.queryByRole('button', { name: '开仓赈济' }), null);
    fireEvent.click(residentActions.getByRole('button', { name: '安民' }));
    const picker = screen.getByRole('dialog', { name: '内政指令' });
    fireEvent.click(within(picker).getByRole('button', { name: '襄阳' }));
    const form = screen.getByRole('form', { name: '安民表单' });
    assert.equal(within(form).queryByRole('radio'), null, 'the player has no pacification path selection');
    assert.match(form.textContent ?? '', /成本：金钱 \d+ · 粮草 \d+/);
    fireEvent.click(within(form).getByRole('button', { name: '确认安民' }));
    assert.ok(screen.getByText(/安民，民生修正由0变为8.*耗费80金与250粮/, { selector: '.log-ticker' }));
    cleanup();

    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const menu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(menu).getByRole('button', { name: '城市详情' }));
    const details = screen.getByRole('dialog', { name: '襄阳城市详情' });
    assert.ok(within(details).getByRole('button', { name: '安民' }));
    assert.ok(within(details).getByRole('button', { name: '临时征税' }));
    assert.equal(within(details).queryByRole('button', { name: '安抚民心' }), null);
    assert.equal(within(details).queryByRole('button', { name: '开仓赈济' }), null);
    fireEvent.click(within(details).getByRole('button', { name: '安民' }));
    assertFixedDualCostForm(screen.getByRole('form', { name: '安民表单' }), 'city details');
    cleanup();

    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const context = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(context).getByRole('button', { name: '内政' }));
    assert.ok(within(context).getByRole('button', { name: '安民' }));
    assert.ok(within(context).getByRole('button', { name: '临时征税' }));
    assert.equal(within(context).queryByRole('button', { name: '安抚民心' }), null);
    assert.equal(within(context).queryByRole('button', { name: '开仓赈济' }), null);
    fireEvent.click(within(context).getByRole('button', { name: '安民' }));
    assertFixedDualCostForm(screen.getByRole('form', { name: '安民表单' }), 'context menu');
  } finally { cleanup(); }
});

function assertFixedDualCostForm(form: HTMLElement, entrance: string) {
  assert.equal(within(form).queryByRole('radio'), null, `${entrance}: the player has no pacification path selection`);
  const costText = `成本：金钱 ${liubiao196CivicParams.pacifyCostGold} · 粮草 ${liubiao196CivicParams.pacifyFoodCost}`;
  assert.ok((form.textContent ?? '').includes(costText), `${entrance}: form shows both rule costs`);
}

test('C-28/C-30 敌城隐藏安民与民生信息，己方详情显示安民冷却', () => {
  cleanup();
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByRole('button', { name: '宛城' }));
    const enemyMenu = screen.getByRole('dialog', { name: '宛城城市菜单' });
    fireEvent.click(within(enemyMenu).getByRole('button', { name: '内政' }));
    assert.equal(within(enemyMenu).queryByRole('button', { name: '安民' }), null);
    assert.equal(within(enemyMenu).queryByRole('button', { name: '安抚民心' }), null);
    assert.equal(within(enemyMenu).queryByRole('button', { name: '开仓赈济' }), null);
    assert.equal(within(enemyMenu).queryByRole('button', { name: '临时征税' }), null);
    cleanup();

    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const own = inspectSelectedCity('襄阳');
    assert.match(own.textContent ?? '', /安民剩余 \d+ 日/);
    assert.match(own.textContent ?? '', new RegExp(`本项 ${liubiao196CivicParams.pacifyCooldownDays} 日`));
  } finally { cleanup(); }
});

test('C-27/C-30 安民表单按实际资格给出禁用原因，固定玩家势力权限不依旧人物锚点禁用', () => {
  const base = createLiubiao196State(196);
  const playerPermissionState: Liubiao196State = {
    ...base,
    playerPersonId: 'cai-mao',
    ambition: { id: 'earn-merit', title: '以功立名', status: 'active', completedDate: null },
    rulerAmbitions: 'holderPersonId' in base.ambition ? [...base.rulerAmbitions, base.ambition] : base.rulerAmbitions,
    intelligenceReports: [...base.intelligenceReports, {
      observerFactionId: null, observerPersonId: 'cai-mao', cityId: 'xiangyang', observedDate: base.date,
      source: 'person-location', ownerFactionName: '刘表', population: 12000, land: 8, fort: 70,
      fixedGarrison: 300, movableGarrison: 0
    }],
    persons: base.persons.map((person) => person.id === 'cai-mao' ? { ...person, office: 'none' as const } : person)
  };
  const scenarios: Array<{
    label: string;
    state: Liubiao196State;
    reason: RegExp;
  }> = [
    { label: 'welfare cap', state: { ...base, cities: base.cities.map((city) => city.id === 'xiangyang' ? { ...city, welfare: liubiao196CivicParams.maxWelfare } : city) }, reason: /民生修正已达上限/ },
    { label: 'cooldown', state: { ...base, cities: base.cities.map((city) => city.id === 'xiangyang' ? { ...city, civicWorks: { ...city.civicWorks, lastPacifyDate: { ...base.date } } } : city) }, reason: /冷却未满：还需 \d+ 日/ },
    { label: 'gold shortage', state: { ...base, factions: base.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, resources: { ...faction.resources, gold: 0, food: 1000 } } : faction) }, reason: /金钱不足：需/ },
    { label: 'food shortage', state: { ...base, factions: base.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, resources: { ...faction.resources, gold: 1000, food: 0 } } : faction) }, reason: /粮草不足：需/ },
    { label: 'no qualified officer', state: { ...base, persons: base.persons.map((person) => person.factionId === 'liu-biao' && person.cityId === 'xiangyang' ? { ...person, health: 'severe' as const } : person) }, reason: /无合格执行者：需要驻城的太守或本势力君主/ }
  ];
  for (const scenario of scenarios) {
    cleanup();
    const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, scenario.state);
    try {
      render(<Liubiao196 />);
      fireEvent.click(screen.getByRole('button', { name: '暂停' }));
      fireEvent.click(screen.getByText('存档'));
      fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
      let form: HTMLElement;
      form = openCivicFromResidentBar('安民');
      const reason = within(form).getByText(scenario.reason, { selector: 'p.disabled-reason[role="status"]' });
      const confirm = within(form).getByRole('button', { name: '确认安民' });
      assert.match(reason.textContent ?? '', scenario.reason, scenario.label);
      assert.equal((confirm as HTMLButtonElement).disabled, true, scenario.label);
      assert.equal(confirm.getAttribute('aria-describedby'), reason.getAttribute('id'), scenario.label);
    } finally { restore(); }
  }

  cleanup();
  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, playerPermissionState);
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档'));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const details = inspectSelectedCity('襄阳');
    fireEvent.click(within(details).getByRole('button', { name: '安民' }));
    const form = screen.getByRole('form', { name: '安民表单' });
    assert.equal((within(form).getByRole('button', { name: '确认安民' }) as HTMLButtonElement).disabled, false);
    assert.equal(within(form).queryByText(/玩家权限不足/, { selector: 'p.disabled-reason[role="status"]' }), null);
  } finally { restore(); }
});

function openDevelopmentFromSlotOne(label: '发展商业' | '发展农业') {
  fireEvent.click(screen.getByRole('button', { name: '暂停' }));
  fireEvent.click(screen.getByText('存档'));
  fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
  const toolbar = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
  fireEvent.click(toolbar.getByRole('button', { name: /内政/ }));
  fireEvent.click(within(screen.getByRole('group', { name: '内政动作' })).getByRole('button', { name: label }));
  fireEvent.click(within(screen.getByRole('dialog', { name: '内政指令' })).getByRole('button', { name: '襄阳' }));
  return screen.getByRole('form', { name: `${label}表单` });
}

test('development UI separates exact current income from legal upgrade assumptions and updates after success', () => {
  for (const kind of ['commerce', 'agriculture'] as const) {
    cleanup();
    const base = createLiubiao196State(196);
    const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, base);
    try {
      render(<Liubiao196 />);
      const label = kind === 'commerce' ? '发展商业' : '发展农业';
      const form = openDevelopmentFromSlotOne(label);
      assert.equal(within(form).getByText(/当前等级的实际下月收入预览/).textContent,
        '当前等级的实际下月收入预览：预计金 21 / 月 · 粮 12 / 月（下月月初结算，本次操作当天不结算收入）');
      const afterGold = kind === 'commerce' ? 22 : 21;
      const afterFood = kind === 'agriculture' ? 13 : 12;
      assert.equal(within(form).getByText(/本次若成功升级的假设下月收入/).textContent,
        `本次若成功升级的假设下月收入：预计金 ${afterGold} / 月 · 粮 ${afterFood} / 月`);
      fireEvent.click(within(form).getByRole('button', { name: `确认${label}` }));
      assert.equal(within(form).getByText(/当前等级的实际下月收入预览/).textContent,
        `当前等级的实际下月收入预览：预计金 ${afterGold} / 月 · 粮 ${afterFood} / 月（下月月初结算，本次操作当天不结算收入）`);
      assert.equal(within(form).queryByText(/本次若成功升级的假设下月收入/), null);
      assert.match(form.textContent ?? '', new RegExp(`冷却剩余 ${domesticDevelopmentParams[kind].cooldownDays} 日`));
      assert.equal((within(form).getByRole('button', { name: `确认${label}` }) as HTMLButtonElement).disabled, true);
    } finally { restore(); }
  }
});

test('development UI cooldown and capped previews show exact actual income with no impossible upgrade assumption', () => {
  for (const kind of ['commerce', 'agriculture'] as const) {
    const params = domesticDevelopmentParams[kind];
    for (const scenario of ['cooldown', 'cap', 'historical land'] as const) {
      if (scenario === 'historical land' && kind !== 'commerce') continue;
      cleanup();
      const base = createLiubiao196State(196);
      const level = scenario === 'cooldown' ? 1 : params.maxLevel + (scenario === 'historical land' ? 1 : 0);
      const state = { ...base, cities: base.cities.map((city) => city.id === 'xiangyang'
        ? { ...city, ...(kind === 'commerce' ? { land: level } : { agriculture: level }),
          cityWorks: scenario === 'cooldown' ? { [kind === 'commerce' ? 'lastDevelopDate' : 'lastAgricultureDate']: base.date } : {} }
        : city) };
      const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, state);
      try {
        render(<Liubiao196 />);
        const label = kind === 'commerce' ? '发展商业' : '发展农业';
        const form = openDevelopmentFromSlotOne(label);
        // [状态: 推断] 襄阳特产月金 +5%：商业分支 = floor((12 + land 等级) × 1.05)，
        // 农业分支金 21 已含特产加成。
        const gold = kind === 'commerce' ? Math.floor((12 + level) * 1.05) : 21;
        const food = kind === 'agriculture' ? 12 + level : 12;
        assert.equal(within(form).getByText(/当前等级的实际下月收入预览/).textContent,
          `当前等级的实际下月收入预览：预计金 ${gold} / 月 · 粮 ${food} / 月（下月月初结算，本次操作当天不结算收入）`);
        assert.match(form.textContent ?? '', new RegExp(`当前等级 ${level} → 目标等级 ${Math.min(params.maxLevel, level + 1)}`));
        assert.equal(within(form).queryByText(/本次若成功升级的假设下月收入/), null);
        assert.equal((within(form).getByRole('button', { name: `确认${label}` }) as HTMLButtonElement).disabled, true);
      } finally { restore(); }
    }
  }
});

test('development UI allows the resident governor and blocks a remote ruler without broadening other permissions', () => {
  for (const kind of ['commerce', 'agriculture'] as const) {
    for (const role of ['governor', 'remote ruler'] as const) {
      cleanup();
      const base = createLiubiao196State(196);
      const state: Liubiao196State = { ...base,
        playerPersonId: role === 'governor' ? 'cai-mao' : base.playerPersonId,
        ambition: role === 'governor' ? { id: 'earn-merit', title: '以功立名', status: 'active', completedDate: null } : base.ambition,
        rulerAmbitions: role === 'governor' && 'holderPersonId' in base.ambition
          ? [...base.rulerAmbitions, base.ambition] : base.rulerAmbitions,
        intelligenceReports: role === 'governor' ? [...base.intelligenceReports, {
          observerFactionId: null, observerPersonId: 'cai-mao', cityId: 'xiangyang', observedDate: base.date,
          source: 'person-location', ownerFactionName: '刘表', population: 12000, land: 8, fort: 70,
          fixedGarrison: 300, movableGarrison: 0
        }] : base.intelligenceReports,
        persons: base.persons.map((person) => role === 'governor' && person.id === 'cai-mao'
          ? { ...person, office: 'administrator' }
          : role === 'remote ruler' && person.id === 'liu-biao' ? { ...person, cityId: 'xinye' }
            : role === 'remote ruler' && person.cityId === 'xiangyang' && person.office === 'administrator'
              ? { ...person, office: 'none' } : person)
      };
      const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, state);
      try {
        render(<Liubiao196 />);
        const before = structuredClone(state);
        if (role === 'governor') {
          fireEvent.click(screen.getByRole('button', { name: '暂停' }));
          fireEvent.click(screen.getByText('存档', { exact: true }));
          fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
          fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
          const menu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
          fireEvent.click(within(menu).getByRole('button', { name: '城市详情' }));
          const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
          const focus = within(cityPanel).getByRole('group', { name: '城市发展方向' });
          fireEvent.click(within(focus).getByRole('button', { name: kind === 'commerce' ? '商业方向' : '农业方向' }));
          assert.equal(within(cityPanel).queryByRole('button', { name: '发展商业' }), null);
          assert.equal(within(cityPanel).queryByRole('button', { name: '发展农业' }), null);
          assert.ok(within(cityPanel).getByRole('button', { name: '修筑城防' }));
          fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
          const saved = JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!);
          const savedCity = saved.cities.find((item: { id: string }) => item.id === 'xiangyang');
          assert.equal(savedCity.developmentFocus, kind);
          assert.equal(savedCity.land, 8);
          assert.equal(savedCity.agriculture, 0);
          assert.deepEqual(saved.date, state.date);
          assert.deepEqual(saved.factions, state.factions);
        } else {
          const label = kind === 'commerce' ? '发展商业' : '发展农业';
          const form = openDevelopmentFromSlotOne(label);
          const submit = within(form).getByRole('button', { name: `确认${label}` }) as HTMLButtonElement;
          assert.equal(submit.disabled, true);
          assert.match(form.textContent ?? '', /无合格执行者.*驻城/);
          assert.equal(within(form).queryByText(/本次若成功升级的假设下月收入/), null);
          // Tamper with the disabled selector to submit the remote ruler explicitly; simulation must still reject.
          const selector = within(form).getByRole('combobox', { name: '执行人物' }) as HTMLSelectElement;
          selector.disabled = false;
          const option = document.createElement('option');
          option.value = 'liu-biao';
          selector.append(option);
          selector.value = 'liu-biao';
          fireEvent.submit(form);
          assert.match(screen.getByText(/操作失败：.*eligible resident/, { selector: '.command-modal-status' }).textContent ?? '', /eligible resident/);
          fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
          const saved = JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!);
          assert.deepEqual(saved, before);
        }
      } finally { restore(); }
    }
  }
});

test('R-SCALE-001 battle report displays 1,000 soldiers as 1,000 persons without thousand-person conversion', () => {
  cleanup();
  const initial = createLiubiao196State(8108);
  const campaign = {
    ...nonwinterCampaignSnapshots({ infantry: 1000, cavalry: 0, navy: 0 }),
    id: 'scale-ui-persons', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: null, infantry: 1000, cavalry: 0, navy: 0,
    food: 0, remainingDays: 1, trainingAtLaunch: 50
  };
  const marching: Liubiao196State = { ...initial, campaigns: [campaign] };
  const settled = uiSettleAssault(marching, campaign);
  const report = settled.notifications.find((notice) => notice.kind === 'battle-complete')!.battleReport!;
  assert.equal(report.infantry + report.cavalry + report.navy, 1000);
  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, settled);
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    const battle = screen.getByRole('region', { name: '战斗结果详情' });
    const attacker = within(battle).getByRole('heading', { name: '进攻方 · 刘表' }).closest('section')!;
    const troopField = within(attacker).getByText('参战兵力').parentElement!;
    assert.equal(troopField.querySelector('dd')?.textContent, '1,000 人');
    assert.doesNotMatch(troopField.textContent ?? '', /千人|1,000,000|1000000/);
  } finally { restore(); }
});

test('zero-population city recruitment previews stay finite and disabled', () => {
  cleanup();
  const initial = createLiubiao196State(8106);
  const zeroPopulation: Liubiao196State = {
    ...initial,
    cities: initial.cities.map((city) => city.id === 'xiangyang' ? { ...city, population: 0 } : city),
    intelligenceReports: initial.intelligenceReports.map((report) => report.cityId === 'xiangyang'
      ? { ...report, population: 0 } : report)
  };
  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, zeroPopulation);
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
    fireEvent.click(commands.getByRole('button', { name: '军事' }));
    fireEvent.click(within(screen.getByRole('group', { name: '军事动作' })).getByRole('button', { name: '征兵' }));
    fireEvent.click(within(screen.getByRole('region', { name: '天下九州战略地图' })).getByRole('button', { name: '襄阳' }));
    const recruitment = screen.getByRole('dialog', { name: '襄阳军事' });
    assert.doesNotMatch(recruitment.textContent ?? '', /NaN|Infinity/);
    assert.match(recruitment.textContent ?? '', /动员 0\.0% → 0\.0%/);
    assert.equal((within(recruitment).getByRole('button', { name: '确认征兵' }) as HTMLButtonElement).disabled, true);
  } finally { restore(); }
});

test('R-SCALE-001 player-visible save loading rejects invalid city and report populations without replacing live state', () => {
  cleanup();
  const initial = createLiubiao196State(196);
  const xiangyang = initial.cities.find((city) => city.id === 'xiangyang')!;
  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, initial);
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
    const details = screen.getByRole('dialog', { name: '襄阳城市详情' });
    assert.match(details.textContent ?? '', new RegExp(`人口\\s*${xiangyang.population.toLocaleString()}`));

    const invalidCases = [
      { kind: 'city', value: -1 },
      { kind: 'city', value: 1.5 },
      { kind: 'city', value: 'non-finite' },
      { kind: 'report', value: -1 },
      { kind: 'report', value: 1.5 },
      { kind: 'report', value: 'non-finite' }
    ] as const;
    for (const invalidCase of invalidCases) {
      // Snapshot the complete live canonical state through the player's save path,
      // independently of both the corrupt input slot and the after-load snapshot.
      fireEvent.click(screen.getByText('存档'));
      fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
      const beforeRaw = window.localStorage.getItem('sanguo-eu-liubiao196-slot-2');
      assert.ok(beforeRaw);
      const beforeLoad = deserializeLiubiao196State(beforeRaw);
      const saved: any = JSON.parse(serializeLiubiao196State({
        ...initial,
        date: { year: 196, month: 3, day: 1 },
        factions: initial.factions.map((faction) => faction.id === 'liu-biao'
          ? { ...faction, resources: { ...faction.resources, gold: faction.resources.gold + 777 } } : faction),
        cities: initial.cities.map((city) => city.id === 'xiangyang'
          ? { ...city, population: 54321 } : city)
      }));
      const target = invalidCase.kind === 'city'
        ? saved.cities.find((city: any) => city.id === 'xiangyang')
        : saved.intelligenceReports.find((report: any) => report.cityId === 'xiangyang');
      assert.ok(target, `${invalidCase.kind} population save fixture exists`);
      target.population = invalidCase.value === 'non-finite' ? 54321 : invalidCase.value;
      let raw = JSON.stringify(saved);
      if (invalidCase.value === 'non-finite') {
        const sectionStart = raw.indexOf(invalidCase.kind === 'city' ? '"cities":' : '"intelligenceReports":');
        const populationPosition = raw.indexOf('"population":54321', sectionStart);
        assert.ok(populationPosition >= sectionStart, `${invalidCase.kind} non-finite target found`);
        raw = raw.slice(0, populationPosition) + raw.slice(populationPosition).replace('"population":54321', '"population":1e309');
      }
      window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', raw);
      fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
      assert.match(screen.getByText(/读取失败：/).textContent ?? '', /读取失败：/);
      assert.match(screen.getByText(/建安 196年/).textContent ?? '', /建安 196年 1月 1日/);
      assert.match(screen.getByRole('dialog', { name: '襄阳城市详情' }).textContent ?? '',
        new RegExp(`人口\\s*${xiangyang.population.toLocaleString()}`));
      fireEvent.click(screen.getByRole('button', { name: '保存槽位 3' }));
      const afterRaw = window.localStorage.getItem('sanguo-eu-liubiao196-slot-3');
      assert.ok(afterRaw);
      assert.deepEqual(deserializeLiubiao196State(afterRaw), beforeLoad,
        `${invalidCase.kind} ${invalidCase.value}: failed player-visible load preserves the complete live state`);
      fireEvent.click(screen.getByText('存档'));
    }
  } finally { restore(); }
});

test('R-SCALE-001 full-app muster entry shows zero capacity and keeps zero-population allocations unchanged', () => {
  cleanup();
  const initial = createLiubiao196State(81061);
  const zeroPlayerCities: Liubiao196State = {
    ...initial,
    cities: initial.cities.map((city) => city.ownerFactionId === 'liu-biao' ? { ...city, population: 0 } : city),
    intelligenceReports: initial.intelligenceReports.map((report) => report.cityId === 'xiangyang'
      ? { ...report, population: 0 } : report)
  };
  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, zeroPlayerCities);
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档'));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    const playerResources = zeroPlayerCities.factions.find((faction) => faction.id === 'liu-biao')!.resources;
    const initialLog = zeroPlayerCities.log.at(-1)!;

    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
    fireEvent.click(within(factionPanel).getByRole('button', { name: /颁布全境征兵令/ }));
    const muster = screen.getByRole('dialog', { name: '全境征兵令' });
    const cityOption = within(muster).getByRole('checkbox', { name: '将襄阳纳入征兵分配' }).closest('.muster-city-option') as HTMLElement;
    const slider = within(cityOption).getByRole('slider', { name: '襄阳征兵人数' }) as HTMLInputElement;
    assert.equal(slider.value, '0');
    assert.equal(slider.max, '0');
    assert.equal(slider.disabled, true);
    assert.match(cityOption.textContent ?? '', /可征 20\.0%（0人）/);
    assert.match(cityOption.textContent ?? '', /人口上限 0 人/);
    assert.match(cityOption.textContent ?? '', /本城最多可征 0 人/);
    assert.doesNotMatch(muster.textContent ?? '', /NaN|Infinity/);
    const confirm = within(muster).getByRole('button', { name: '确认颁布征兵令' }) as HTMLButtonElement;
    assert.equal(confirm.disabled, true);
    fireEvent.click(within(muster).getByRole('checkbox', { name: '将襄阳纳入征兵分配' }));
    fireEvent.click(confirm);
    assert.equal(confirm.disabled, true);
    assert.ok(screen.getByRole('dialog', { name: '全境征兵令' }));
    assert.match(muster.textContent ?? '', /本次征兵人数为零/);
    assert.ok(muster.textContent?.includes(`势力共用国库：黄金 ${playerResources.gold.toLocaleString()} · 粮草 ${playerResources.food.toLocaleString()}。步军每人各耗 1，马军每人各耗 3。`));
    assert.equal(screen.getByLabelText('战报栏').querySelector('.log-ticker')?.textContent, initialLog);
    assert.doesNotMatch(muster.textContent ?? '', /NaN|Infinity/);
  } finally { restore(); }
});

// ===== Gap 21.04 召回 UI：TC-11（新增用例不使用 exact）=====

type UiRecallCampaign = Liubiao196State['campaigns'][number];

function makeUiCampaign(id: string, overrides: Partial<UiRecallCampaign> = {}): UiRecallCampaign {
  return {
    id, factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: null, infantry: 1000, cavalry: 0, navy: 0,
    food: 1800, remainingDays: 1, trainingAtLaunch: 50,
    ...nonwinterCampaignSnapshots({ infantry: overrides.infantry ?? 1000, cavalry: overrides.cavalry ?? 0, navy: overrides.navy ?? 0 }),
    morale: 70, supplyStatus: 'carried', launchDate: { year: 196, month: 1, day: 1 }, ...overrides
  };
}

function loadRecallState() {
  fireEvent.click(screen.getByRole('button', { name: '暂停' }));
  fireEvent.click(screen.getByText(/^存档$/));
  fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
}

test('召回 TC-11 UI：战事与行军仅合法出征可召回，其余禁用写明原因；点击经真实dispatch生效并写日志', () => {
  cleanup();
  const initial = createLiubiao196State(196);
  const state: Liubiao196State = {
    ...initial,
    campaigns: [
      makeUiCampaign('ui-recall-legal'),
      makeUiCampaign('ui-recall-lost-origin', { fromCityId: 'wancheng', targetCityId: 'xiangyang', remainingDays: 2 }),
      makeUiCampaign('ui-recall-foreign', { factionId: 'zhang-xiu', fromCityId: 'wancheng', targetCityId: 'xiangyang', remainingDays: 2 })
    ]
  };
  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, state);
  try {
    const { container } = render(<Liubiao196 />);
    loadRecallState();
    const outliner = screen.getByRole('complementary', { name: '局势概览' });
    const military = within(outliner).getByText('战事与行军').closest('details')!;
    assert.equal(within(military).getAllByTestId('campaign-recall-button').length, 3);

    const legal = screen.getByRole('button', { name: '召回出征ui-recall-legal' }) as HTMLButtonElement;
    const lostOrigin = screen.getByRole('button', { name: '召回出征ui-recall-lost-origin' }) as HTMLButtonElement;
    const foreign = screen.getByRole('button', { name: '召回出征ui-recall-foreign' }) as HTMLButtonElement;
    assert.equal(legal.disabled, false);
    assert.equal(lostOrigin.disabled, true);
    assert.match(lostOrigin.title, /出发城已不属本方/);
    assert.equal(foreign.disabled, true);
    assert.match(foreign.title, /非己方出征/);

    fireEvent.click(legal);
    assert.equal(screen.queryByRole('button', { name: '召回出征ui-recall-legal' }), null);
    assert.match(document.querySelector('.map-alert')?.textContent ?? '', /已召回刘表部/);
    assert.match(container.querySelector('.log-ticker')?.textContent ?? '', /召回出征ui-recall-legal/);
  } finally { restore(); }
});

// ===== Gap 21.05 §5.1 战死 UI：TC-11（新增用例不使用 exact，沿用 G1 基线约束）=====

test('战死 TC-11 UI：既有战报modal与战报栏呈现全军覆没战死、战后剩余0人与战死日志', () => {
  cleanup();
  const initial = createLiubiao196State(196);
  const campaign = {
    ...nonwinterCampaignSnapshots({ infantry: 1, cavalry: 0, navy: 0 }),
    id: 'ui-battle-death', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1, cavalry: 0, navy: 0,
    food: 1, remainingDays: 1, trainingAtLaunch: 50
  };
  const state: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 30 },
    campaigns: [campaign],
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, fort: 0, fixedGarrison: 500, movableGarrison: { infantry: 100, cavalry: 0, navy: 0 }, training: 50 }
      : city)
  };
  const settled = uiSettleAssault(state, campaign);
  assert.equal(settled.persons.find((person) => person.id === 'liu-biao')?.status, 'deceased');
  assert.equal(settled.notifications.some((notice) => notice.kind === 'battle-complete' && notice.battleReport?.won === false), true);

  const restore = installLiubiao196Save({ infantry: 1, cavalry: 0, navy: 0 }, settled);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const notice = screen.getByRole('dialog', { name: '事件通知' });
    const report = within(notice).getByRole('region', { name: '战斗结果详情' });
    assert.match(report.textContent ?? '', /主将刘表/);
    assert.match(report.textContent ?? '', /副将蔡瑁/);
    assert.match(report.textContent ?? '', /战后剩余0/);
    assert.match(report.textContent ?? '', /进攻部队去向0/);
    assert.match(report.textContent ?? '', /返回襄阳/);
    assert.match(report.textContent ?? '', /守城方胜利，城池归属不变/);
    assert.ok(within(screen.getByLabelText('战报栏')).getByText(/全军覆没中战死/, { selector: '.log-ticker' }));
    assert.ok(screen.getByText(/已暂停/, { selector: '.run-state' }));
  } finally { restore(); }
});

test('事件撤离 TC-13 UI：张绣归附的浪人撤离日志经战报栏呈现（无 exact）', () => {
  cleanup();
  const initial = createLiubiao196State(19);
  const settled = applyLiubiao196Command({
    ...initial,
    // 事件当日推进，避免跨月结算日志把撤离记录挤出战报栏末尾。
    date: { year: 199, month: 1, day: 1 },
    historicalEvent: {
      id: 'jingzhou-tension-196' as const, status: 'ended' as const,
      checkedDate: { year: 196, month: 2, day: 1 }, endsDate: { year: 197, month: 2, day: 1 }
    }
  }, { type: 'advance-day' });
  assert.equal(settled.persons.find((person) => person.id === 'jia-xu')?.factionId, null);
  assert.ok(settled.log.slice(-8).some((entry) => entry.includes('转为浪人，留于宛城')));
  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, settled);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    assert.match(screen.getByLabelText('战报栏').textContent ?? '', /转为浪人，留于宛城/);
  } finally { restore(); }
});

test('撤离 TC-14 UI：既有战报栏呈现城破撤离日志、战报与暂停保持不变（无 exact）', () => {
  cleanup();
  const initial = createLiubiao196State(196);
  const campaign = {
    ...nonwinterCampaignSnapshots({ infantry: 1000, cavalry: 0, navy: 0 }),
    id: 'ui-evacuation', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1000, cavalry: 0, navy: 0,
    food: 1000, remainingDays: 1, trainingAtLaunch: 50
  };
  const state: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 30 },
    campaigns: [campaign],
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, fort: 0, fixedGarrison: 500, movableGarrison: { infantry: 100, cavalry: 0, navy: 0 }, training: 50 }
      : city.id === 'xinye' ? { ...city, ownerFactionId: 'zhang-xiu' } : city)
  };
  const settled = uiSettleAssault(state, campaign);
  assert.equal(settled.persons.find((person) => person.id === 'jia-xu')?.cityId, 'xinye');
  assert.equal(settled.notifications.some((notice) => notice.kind === 'battle-complete' && notice.battleReport?.won === true), true);

  const restore = installLiubiao196Save({ infantry: 1000, cavalry: 0, navy: 0 }, settled);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    assert.ok(within(screen.getByLabelText('战报栏')).getByText(/撤离至新野/, { selector: '.log-ticker' }));
    const notice = screen.getByRole('dialog', { name: '事件通知' });
    const report = within(notice).getByRole('region', { name: '战斗结果详情' });
    assert.match(report.textContent ?? '', /宛城/);
    assert.ok(screen.getByText(/已暂停/, { selector: '.run-state' }));
  } finally { restore(); }
});

test('被俘 TC-17 UI：既有战报栏/战报modal呈现被俘日志与暂停（无 exact；E2E 路径不稳定如实不适用）', () => {
  cleanup();
  const initial = createLiubiao196State(196);
  const campaign = {
    ...nonwinterCampaignSnapshots({ infantry: 1000, cavalry: 0, navy: 0 }),
    id: 'ui-captive', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1000, cavalry: 0, navy: 0,
    food: 1000, remainingDays: 1, trainingAtLaunch: 50
  };
  const state: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 30 },
    campaigns: [campaign],
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, fort: 0, fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 }, training: 50 }
      : city.id === 'xinye' ? { ...city, ownerFactionId: 'zhang-xiu' } : city),
    persons: initial.persons.map((person) => person.id === 'zhang-xiu' ? { ...person, office: 'administrator' } : person),
    factions: initial.factions.map((faction) => faction.id === 'zhang-xiu' ? { ...faction, resources: { gold: 0, food: 0 } } : faction)
  };
  const settled = uiSettleAssault(state, campaign);
  assert.equal(settled.persons.find((person) => person.id === 'zhang-xiu')?.captive !== null, true);
  // 本切片无新 UI 组件/命令，浏览器夹具无法稳定构造被俘场景，按 FR-12 如实标注 E2E 不适用，不伪造证据。
  const restore = installLiubiao196Save({ infantry: 1000, cavalry: 0, navy: 0 }, settled);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    assert.match(screen.getByLabelText('战报栏').textContent ?? '', /张绣被刘表俘获于宛城/);
    const notice = screen.getByRole('dialog', { name: '事件通知' });
    const report = within(notice).getByRole('region', { name: '战斗结果详情' });
    assert.match(report.textContent ?? '', /宛城/);
    assert.ok(screen.getByText(/已暂停/, { selector: '.run-state' }));
  } finally { restore(); }
});

// ===== 修筑城防 21.01 UI（spec/fortify-city-21-01.md §6 / TC-11；新增用例不使用 exact）=====
function openFortifyFromSlotOne() {
  fireEvent.click(screen.getByRole('button', { name: '暂停' }));
  fireEvent.click(screen.getByText('存档'));
  fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
  const toolbar = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
  fireEvent.click(toolbar.getByRole('button', { name: /内政/ }));
  fireEvent.click(within(screen.getByRole('group', { name: '内政动作' })).getByRole('button', { name: '修筑城防' }));
  fireEvent.click(within(screen.getByRole('dialog', { name: '内政指令' })).getByRole('button', { name: '襄阳' }));
  return screen.getByRole('form', { name: '修筑城防表单' });
}

test('修筑城防 UI：常驻内政栏/城市详情快捷入口/右键菜单三入口，预览与常量一致，提交后写日志', () => {
  cleanup();
  const base = createLiubiao196State(196);
  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, base);
  try {
    render(<Liubiao196 />);
    const params = domesticDevelopmentParams.fortification;
    const fort = base.cities.find((city) => city.id === 'xiangyang')!.fort;
    const form = openFortifyFromSlotOne();
    assert.match(form.textContent ?? '', new RegExp(`当前城防 ${fort} → 目标城防 ${fort + params.increment}`));
    assert.match(form.textContent ?? '', new RegExp(`成本：黄金 ${params.costGold} · 粮草 ${params.costFood}`));
    assert.match(form.textContent ?? '', new RegExp(`冷却剩余 0 日 · 本项冷却 ${params.cooldownDays} 日`));
    assert.match(form.textContent ?? '', /执行者：刘表/);
    const officer = form.querySelector('select[name="fortifyOfficer"]') as HTMLSelectElement;
    assert.equal(officer.value, 'liu-biao');
    assert.equal((within(form).getByRole('button', { name: '确认修筑城防' }) as HTMLButtonElement).disabled, false);
    fireEvent.submit(form);
    assert.match(screen.getByText(/修筑城防，城防由/, { selector: '.log-ticker' }).textContent ?? '',
      new RegExp(`耗费${params.costGold}金与${params.costFood}粮`));
    assert.match(screen.getByRole('form', { name: '修筑城防表单' }).textContent ?? '', /冷却剩余 30 日/);

    fireEvent.click(screen.getByRole('button', { name: '取消指令' }));
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityPanel = inspectSelectedCity('襄阳');
    assert.ok(within(cityPanel).getByRole('button', { name: '修筑城防' }));
    fireEvent.click(within(cityPanel).getByRole('button', { name: '修筑城防' }));
    assert.ok(screen.getByRole('form', { name: '修筑城防表单' }));

    fireEvent.click(screen.getByRole('button', { name: '取消指令' }));
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const contextMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(contextMenu).getByRole('button', { name: '内政' }));
    assert.ok(within(contextMenu).getByRole('button', { name: '修筑城防' }));
    fireEvent.click(within(contextMenu).getByRole('button', { name: '修筑城防' }));
    assert.ok(screen.getByRole('form', { name: '修筑城防表单' }));

    fireEvent.click(screen.getByRole('button', { name: '取消指令' }));
    fireEvent.click(screen.getByRole('button', { name: '宛城' }));
    const enemy = inspectSelectedCity('宛城');
    assert.equal(within(enemy).queryByRole('button', { name: '修筑城防' }), null);
    assert.doesNotMatch(enemy.textContent ?? '', /修筑城防|无合格执行者/);
  } finally { restore(); }
});

type FortifyUiOverrides = {
  fort?: number;
  cooldown?: boolean;
  gold?: number;
  food?: number;
  noOfficer?: boolean;
  playerPersonId?: string;
};

function installFortifySave(overrides: FortifyUiOverrides = {}) {
  const base = createLiubiao196State(196);
  const saved: Liubiao196State = {
    ...base,
    playerPersonId: overrides.playerPersonId ?? base.playerPersonId,
    ambition: overrides.playerPersonId && overrides.playerPersonId !== base.rulerPersonId
      ? { id: 'earn-merit', title: '以功立名', status: 'active', completedDate: null } : base.ambition,
    rulerAmbitions: overrides.playerPersonId && overrides.playerPersonId !== base.rulerPersonId && 'holderPersonId' in base.ambition
      ? [...base.rulerAmbitions, base.ambition] : base.rulerAmbitions,
    intelligenceReports: overrides.playerPersonId && overrides.playerPersonId !== base.rulerPersonId
      ? [...base.intelligenceReports, {
        observerFactionId: null, observerPersonId: overrides.playerPersonId, cityId: 'xiangyang', observedDate: base.date,
        source: 'person-location' as const, ownerFactionName: '刘表', population: 12000, land: 8, fort: 70,
        fixedGarrison: 300, movableGarrison: 0
      }] : base.intelligenceReports,
    factions: base.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { gold: overrides.gold ?? faction.resources.gold, food: overrides.food ?? faction.resources.food } } : faction),
    persons: overrides.noOfficer
      ? base.persons.map((person) => person.factionId === 'liu-biao' && person.cityId === 'xiangyang'
        ? { ...person, health: 'severe' as const } : person)
      : base.persons,
    cities: base.cities.map((city) => city.id === 'xiangyang'
      ? { ...city, fort: overrides.fort ?? city.fort,
        cityWorks: overrides.cooldown ? { ...city.cityWorks, lastFortifyDate: { ...base.date } } : city.cityWorks }
      : city)
  };
  return installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, saved);
}

test('修筑城防 UI 禁用原因基于城市与执行者资格，固定玩家势力权限不依旧人物锚点禁用', () => {
  const scenarios: readonly { label: string; overrides: FortifyUiOverrides; reason: RegExp }[] = [
    { label: 'fort capped', overrides: { fort: 100 }, reason: /城防已达上限 100，无法继续修筑/ },
    { label: 'cooldown', overrides: { cooldown: true }, reason: /修筑冷却未满：还需 30 日（本项 30 日冷却）/ },
    { label: 'gold shortage', overrides: { gold: 149 }, reason: /资源不足：需黄金 150、粮草 100/ },
    { label: 'food shortage', overrides: { food: 99 }, reason: /资源不足：需黄金 150、粮草 100/ },
    { label: 'no eligible officer', overrides: { noOfficer: true }, reason: /无合格执行者/ }
  ];
  for (const scenario of scenarios) {
    cleanup();
    const restore = installFortifySave(scenario.overrides);
    try {
      render(<Liubiao196 />);
      const form = openFortifyFromSlotOne();
      assert.match(form.textContent ?? '', scenario.reason, scenario.label);
      assert.equal((within(form).getByRole('button', { name: '确认修筑城防' }) as HTMLButtonElement).disabled, true, scenario.label);
    } finally { restore(); }
  }

  cleanup();
  const restore = installFortifySave({ playerPersonId: 'cai-mao' });
  try {
    render(<Liubiao196 />);
    const form = openFortifyFromSlotOne();
    assert.doesNotMatch(form.textContent ?? '', /无修筑权限/);
    assert.equal((within(form).getByRole('button', { name: '确认修筑城防' }) as HTMLButtonElement).disabled, false);
  } finally { restore(); }
});

// Gap 21.19 TC-11：合成夹具——直接改写 intelligenceReports[].observedDate 使江陵报告陈旧 45 日，
// 仅为断言 UI 对 31~90 日风险的中风险文案与观测日期格式；正常游玩下可见报告为当日（规格 U5）。
// 使用既有读档 dispatch 路径，MUST NOT 使用 exact。
test('21.19 TC-11 顾问面板渲染中风险文案与观测日期（合成夹具、无 exact）', () => {
  cleanup();
  const appointed = applyLiubiao196Command(createLiubiao196State(196), {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'principal-clerk'
  });
  const staleFixture: Liubiao196State = {
    ...appointed,
    intelligenceReports: appointed.intelligenceReports.map((report) =>
      report.observerFactionId === 'liu-biao' && report.observerPersonId === null && report.cityId === 'jiangling'
        ? { ...report, observedDate: { year: 195, month: 11, day: 17 } }
        : report)
  };
  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, staleFixture);
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档'));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
    assert.match(factionPanel.textContent ?? '', /顾问建议/);
    assert.match(factionPanel.textContent ?? '', /风险等级：中/);
    assert.match(factionPanel.textContent ?? '', /观测日期：195-11-17/);
    assert.match(factionPanel.textContent ?? '', /过期依据：江陵/);
  } finally {
    restore();
  }
});

test('C-06 full application entry displays adviser identity and command, and viewing advice leaves live state unchanged', () => {
  cleanup();
  const appointed = applyLiubiao196Command(createLiubiao196State(606), {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'chief-of-staff'
  });
  const expected = getLiubiao196AdviserRecommendations(appointed, 'liu-biao')
    .find((item) => item.adviserPersonId === 'kuai-yue')!;
  assert.ok(expected.command);
  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, appointed);
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    const panel = screen.getByRole('dialog', { name: '刘表势力详情' });
    const advice = within(panel).getByText('顾问建议').closest('details')!;
    const text = advice.textContent ?? '';
    assert.match(text, /蒯越 · 长史/);
    assert.match(text, /A-DIP-001/);
    assert.match(text, /风险等级：[低中高]/);
    assert.match(text, /观测日期：196-/);
    assert.match(text, /提议预览允许该动作/);
    assert.match(text, /\[状态: 推断\]/);
    assert.ok([...advice.querySelectorAll('code')].some((node) => node.textContent === JSON.stringify(expected.command)));
    assert.equal(advice.querySelectorAll('button, input, select, form').length, 0, 'adviser output exposes no command submission control');
    assert.equal(screen.getByLabelText('刘表势力状态').querySelector('.game-date')?.textContent?.trim(),
      `建安 ${appointed.date.year}年 ${appointed.date.month}月 ${appointed.date.day}日`);
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    const savedAfterViewing = deserializeLiubiao196State(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!);
    assert.deepEqual(savedAfterViewing, appointed, 'opening and reading adviser advice does not mutate live game state');
    assert.deepEqual(savedAfterViewing.date, appointed.date);
    assert.equal(savedAfterViewing.rngState, appointed.rngState);
  } finally {
    restore();
  }
});

test('C-06 full application entry distinguishes no executable advice and insufficient intelligence', () => {
  cleanup();
  const initial = createLiubiao196State(607);
  const withDiplomacyAdviser = applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'chief-of-staff'
  });
  const appointed = {
    ...withDiplomacyAdviser,
    campaigns: [],
    cities: withDiplomacyAdviser.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } }
      : city),
    intelligenceReports: []
  };
  const recommendations = getLiubiao196AdviserRecommendations(appointed, 'liu-biao');
  const kuaiYue = recommendations.find((item) => item.adviserPersonId === 'kuai-yue')!;
  assert.equal(kuaiYue.actionId, null);
  assert.match(kuaiYue.rationale, /情报不足/);

  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, appointed);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    const panel = screen.getByRole('dialog', { name: '刘表势力详情' });
    const advice = within(panel).getByText('顾问建议').closest('details')!;
    const kuaiYueEntry = [...advice.querySelectorAll('li')]
      .find((entry) => entry.textContent?.includes('蒯越 · 长史'))!;
    assert.match(kuaiYueEntry.textContent ?? '', /无可执行建议/);
    assert.match(kuaiYueEntry.textContent ?? '', /情报不足/);
  } finally {
    restore();
  }
});

test('C-06 full application entry shows no executable advice when every governance action is illegal', () => {
  cleanup();
  const initial = createLiubiao196State(608);
  const withAdviser = applyLiubiao196Command(initial, {
    type: 'appoint', factionId: 'liu-biao', personId: 'kuai-yue', cityId: 'xiangyang', office: 'principal-clerk'
  });
  const noLegalActions: Liubiao196State = {
    ...withAdviser,
    campaigns: [],
    factions: withAdviser.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { gold: 0, food: 0 } } : faction),
    cities: withAdviser.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, mobilizedPopulationPercent: liubiao196MaxMobilizedPopulationPercent, land: domesticDevelopmentParams.commerce.maxLevel,
        fort: domesticDevelopmentParams.fortification.maxFort, welfare: liubiao196CivicParams.minWelfare,
        fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } }
      : city),
    persons: withAdviser.persons.map((person) => person.factionId === 'liu-biao'
      && person.id !== withAdviser.playerPersonId && person.id !== 'kuai-yue'
      ? { ...person, health: 'severe' as const }
      : person)
  };
  const governanceAdvice = getLiubiao196AdviserRecommendations(noLegalActions, 'liu-biao')
    .find((item) => item.adviserPersonId === 'kuai-yue')!;
  assert.equal(governanceAdvice.actionId, null);
  assert.match(governanceAdvice.rationale, /无可执行建议/);
  assert.doesNotMatch(governanceAdvice.rationale, /情报不足/);

  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, noLegalActions);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    const panel = screen.getByRole('dialog', { name: '刘表势力详情' });
    const advice = within(panel).getByText('顾问建议').closest('details')!;
    const kuaiYueEntry = [...advice.querySelectorAll('li')]
      .find((entry) => entry.textContent?.includes('蒯越'));
    assert.ok(kuaiYueEntry, `expected 蒯越 adviser entry; rendered advice was: ${advice.textContent}`);
    assert.match(kuaiYueEntry.textContent ?? '', /无可执行建议/);
    assert.doesNotMatch(kuaiYueEntry.textContent ?? '', /情报不足/);
  } finally {
    restore();
  }
});

test('C-16 full application military advice omits captive disposal and personal player ransom suggestions', () => {
  cleanup();
  const initial = createLiubiao196State(616);
  const date = { ...initial.date };
  const fixture: Liubiao196State = {
    ...initial,
    campaigns: [],
    notifications: [],
    personRelations: [
      ...initial.personRelations.filter((relation) =>
        !(relation.fromPersonId === 'zhang-xiu' && relation.toPersonId === 'liu-biao')),
      { fromPersonId: 'zhang-xiu', toPersonId: 'liu-biao', favor: 50, trust: 70 }
    ],
    factions: initial.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, gold: 100000 } }
      : faction.id === 'zhang-xiu'
        ? { ...faction, resources: { ...faction.resources, gold: 50000 } }
        : faction),
    cities: initial.cities.map((city) => city.ownerFactionId === 'liu-biao'
      ? { ...city, fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } }
      : city),
    persons: initial.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, cityId: 'xiangyang', office: 'none' as const,
        captive: { byFactionId: 'cao-cao', cityId: 'xiangyang', sinceDate: date } }
      : person.id === 'cai-mao'
        ? { ...person, cityId: 'xiangyang', office: 'strategist' as const }
        : person.id === 'jia-xu'
          ? { ...person, cityId: 'xiangyang', office: 'none' as const,
            captive: { byFactionId: 'liu-biao', cityId: 'xiangyang', sinceDate: date } }
          : person.factionId === 'liu-biao'
            ? { ...person, office: 'none' as const }
            : person)
  };
  const recommendations = getLiubiao196AdviserRecommendations(fixture, 'liu-biao');
  assert.equal(recommendations.length, 1);
  assert.equal(recommendations[0]!.adviserPersonId, 'cai-mao');
  assert.equal(recommendations[0]!.actionId, null);
  assert.equal(recommendations[0]!.command, null);
  assert.equal(recommendations.some((item) => item.actionId === 'A-MIL-004' || item.actionId === 'A-MIL-005'), false);
  assert.equal(recommendations.some((item) => item.command?.type === 'ransom-captive' || item.command?.type === 'pay-ransom'), false);

  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, fixture);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
    const advice = within(factionPanel).getByText('顾问建议').closest('details')!;
    const adviserEntries = [...advice.querySelectorAll('li')];
    assert.equal(adviserEntries.length, 1);
    assert.match(adviserEntries[0]!.textContent ?? '', /蔡瑁 · 军师/);
    assert.doesNotMatch(adviserEntries[0]!.textContent ?? '', /A-MIL-004|A-MIL-005|ransom-captive|pay-ransom/);
    assert.equal(adviserEntries[0]!.querySelectorAll('code').length, 0);
    assert.doesNotMatch(advice.textContent ?? '', /A-MIL-004|ransom-captive|draft-captive|execute-captive/);
    assert.equal(advice.querySelectorAll('button, input, select, form').length, 0);

    const saveToSlot = (slot: number) => {
      if (!screen.queryByRole('button', { name: `保存槽位 ${slot}` })) {
        fireEvent.click(screen.getByText('存档', { exact: true }));
      }
      fireEvent.click(screen.getByRole('button', { name: `保存槽位 ${slot}` }));
      return deserializeLiubiao196State(window.localStorage.getItem(`sanguo-eu-liubiao196-slot-${slot}`)!);
    };
    const beforePlayerAction = saveToSlot(2);
    assert.deepEqual(beforePlayerAction, fixture, 'adviser lookup leaves the captive, resources, date, and all live state unchanged');
    assert.deepEqual(beforePlayerAction.date, fixture.date);
    assert.equal(beforePlayerAction.rngState, fixture.rngState);
    assert.equal(beforePlayerAction.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold,
      fixture.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold);
    assert.equal(beforePlayerAction.persons.find((person) => person.id === 'liu-biao')!.captive?.byFactionId, 'cao-cao');

    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
    const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
    const jiaEntry = [...cityPanel.querySelectorAll<HTMLLIElement>('.city-officer-list > li')]
      .find((entry) => entry.textContent?.includes('贾诩'))!;
    assert.ok(within(jiaEntry).getByRole<HTMLButtonElement>('button', { name: /索赎/ }));
    assert.equal(within(jiaEntry).getByRole<HTMLButtonElement>('button', { name: '登用' }).disabled, false);
    assert.ok(within(jiaEntry).getByRole<HTMLButtonElement>('button', { name: '处斩' }));
    const playerEntry = [...cityPanel.querySelectorAll<HTMLLIElement>('.city-officer-list > li')]
      .find((entry) => entry.textContent?.includes('刘表'))!;
    assert.equal(within(playerEntry).queryByRole('button', { name: /缴纳赎金/ }), null,
      'a captured player-faction ruler has no personal ransom action');
    const afterNoPersonalAction = saveToSlot(3);
    assert.deepEqual(afterNoPersonalAction.persons.find((person) => person.id === 'liu-biao')!.captive,
      fixture.persons.find((person) => person.id === 'liu-biao')!.captive);
    assert.equal(afterNoPersonalAction.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold,
      fixture.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold);

    const jiaAfterNoPersonalAction = [...cityPanel.querySelectorAll<HTMLLIElement>('.city-officer-list > li')]
      .find((entry) => entry.textContent?.includes('贾诩'))!;
    fireEvent.click(within(jiaAfterNoPersonalAction).getByRole<HTMLButtonElement>('button', { name: '登用' }));
    const afterExplicitDisposal = saveToSlot(3);
    const drafted = afterExplicitDisposal.persons.find((person) => person.id === 'jia-xu')!;
    assert.equal(drafted.factionId, 'liu-biao');
    assert.equal(drafted.captive, null);
  } finally {
    restore();
  }
});

// 21.06 索赎最小 UI 入口（规格 TC-15 / U6）：金额来自权威字段派生、不写死；新增用例不用 exact。
test('索赎 UI TC-15：驻守人物列表索赎按钮与 charisma×10 金额预览、原势力金不足禁用（无 exact）', () => {
  const initial = createLiubiao196State(196);
  const captiveId = 'jia-xu';
  const amount = liubiao196RansomAmount(initial.persons.find((person) => person.id === captiveId)!.charisma);
  const makeState = (gold: number): Liubiao196State => ({
    ...initial,
    campaigns: [],
    persons: initial.persons.map((person) => person.id === captiveId
      ? { ...person, cityId: 'xiangyang', captive: { byFactionId: 'liu-biao', cityId: 'xiangyang', sinceDate: { ...initial.date } } }
      : person),
    factions: initial.factions.map((faction) => faction.id === 'zhang-xiu'
      ? { ...faction, resources: { ...faction.resources, gold } } : faction)
  });
  const openRansomEntry = (gold: number) => {
    const restore = installLiubiao196Save({ infantry: 1000, cavalry: 0, navy: 0 }, makeState(gold));
    render(<Liubiao196 />);
    loadRecallState();
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
    return { restore, panel: screen.getByRole('dialog', { name: '襄阳城市详情' }) };
  };
  {
    const { restore, panel } = openRansomEntry(amount);
    try {
      assert.match(panel.textContent ?? '', new RegExp(`索赎 ${amount} 金`));
      const button = within(panel).getByRole('button', { name: /索赎/ }) as HTMLButtonElement;
      assert.equal(button.disabled, false);
      fireEvent.click(button);
      assert.match(screen.getByLabelText('战报栏').textContent ?? '', /索赎/);
      assert.equal(within(panel).queryByRole('button', { name: /索赎/ }), null);
    } finally { restore(); }
  }
  {
    const { restore, panel } = openRansomEntry(amount - 1);
    try {
      assert.match(panel.textContent ?? '', new RegExp(`索赎 ${amount} 金`));
      assert.match(panel.textContent ?? '', /原势力金钱不足/);
      assert.equal((within(panel).getByRole('button', { name: /索赎/ }) as HTMLButtonElement).disabled, true);
    } finally { restore(); }
  }
});

// 21.06 登用最小 UI 入口（规格 TC-18 / U7）：效果由模拟侧权威状态派生、不写死；新增用例不用 exact。
test('登用 UI TC-18：驻守人物列表登用按钮与效果预览从权威派生、权限不足禁用（无 exact）', () => {
  const initial = createLiubiao196State(196);
  const captiveId = 'jia-xu';
  const makeState = (date: Liubiao196State['date']): Liubiao196State => ({
    ...initial,
    date,
    campaigns: [],
    personRelations: [{ fromPersonId: 'zhang-xiu', toPersonId: 'liu-biao', favor: 50, trust: 70 }],
    persons: initial.persons.map((person) => person.id === captiveId
      ? { ...person, cityId: 'xiangyang', captive: { byFactionId: 'liu-biao', cityId: 'xiangyang', sinceDate: { ...initial.date } } }
      : person)
  });
  const openDraftEntry = (date: Liubiao196State['date']) => {
    const restore = installLiubiao196Save({ infantry: 1000, cavalry: 0, navy: 0 }, makeState(date));
    render(<Liubiao196 />);
    loadRecallState();
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
    return { restore, panel: screen.getByRole('dialog', { name: '襄阳城市详情' }) };
  };
  {
    const { restore, panel } = openDraftEntry({ ...initial.date });
    try {
      assert.match(panel.textContent ?? '', /登用：所属 张绣 → 刘表/);
      assert.match(panel.textContent ?? '', /忠诚 60/);
      assert.match(panel.textContent ?? '', /好感 50 → 10/);
      const button = within(panel).getByRole('button', { name: '登用' }) as HTMLButtonElement;
      assert.equal(button.disabled, false);
      fireEvent.click(button);
      assert.match(screen.getByLabelText('战报栏').textContent ?? '', /登用/);
      assert.equal(within(panel).queryByRole('button', { name: '登用' }), null);
    } finally { restore(); }
  }
  {
    // 届满当日（sinceDate + 30 日）入口禁用并写明原因，UI 不绕过模拟侧期限检查。
    const { restore, panel } = openDraftEntry({ year: 196, month: 1, day: 31 });
    try {
      assert.match(panel.textContent ?? '', /处置期限已满/);
      assert.equal((within(panel).getByRole('button', { name: '登用' }) as HTMLButtonElement).disabled, true);
    } finally { restore(); }
  }
});

// 21.06 处斩最小 UI 入口（规格 TC-19 / U9）：死亡/好感/继位提示由模拟侧权威预览派生、不写死；不降级断言。
test('处斩 UI TC-19：驻守人物列表处斩按钮与死亡/好感预览从权威派生，届满禁用（无 exact）', () => {
  const initial = createLiubiao196State(196);
  const captiveId = 'jia-xu';
  const makeState = (date: Liubiao196State['date']): Liubiao196State => ({
    ...initial,
    date,
    campaigns: [],
    personRelations: [
      { fromPersonId: 'zhang-xiu', toPersonId: 'liu-biao', favor: 50, trust: 70 },
      { fromPersonId: 'hu-che-er', toPersonId: 'liu-biao', favor: 5, trust: 60 }
    ],
    persons: initial.persons.map((person) => person.id === captiveId
      ? { ...person, cityId: 'xiangyang', captive: { byFactionId: 'liu-biao', cityId: 'xiangyang', sinceDate: { ...initial.date } } }
      : person)
  });
  const openExecuteEntry = (date: Liubiao196State['date']) => {
    const state = makeState(date);
    const preview = getLiubiao196ExecutePreview(state, 'liu-biao', captiveId);
    const restore = installLiubiao196Save({ infantry: 1000, cavalry: 0, navy: 0 }, state);
    render(<Liubiao196 />);
    loadRecallState();
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
    return { restore, panel: screen.getByRole('dialog', { name: '襄阳城市详情' }), preview };
  };
  {
    const { restore, panel, preview } = openExecuteEntry({ ...initial.date });
    try {
      assert.equal(preview.affectedCount, 2);
      assert.match(panel.textContent ?? '', /处斩：贾诩将死亡/);
      assert.match(panel.textContent ?? '', /原势力其余2人对刘表君主好感各 -10/);
      assert.match(panel.textContent ?? '', /张绣 50→40/);
      assert.match(panel.textContent ?? '', /胡车儿 5→0/);
      const button = within(panel).getByRole('button', { name: '处斩' }) as HTMLButtonElement;
      assert.equal(button.disabled, false);
      fireEvent.click(button);
      assert.match(screen.getByLabelText('战报栏').textContent ?? '', /处斩/);
      assert.equal([...panel.querySelectorAll('button')].some((button) => button.textContent === '处斩'), false);
    } finally { restore(); }
  }
  {
    const { restore, panel } = openExecuteEntry({ year: 196, month: 1, day: 31 });
    try {
      assert.match(panel.textContent ?? '', /处置期限已满/);
      assert.equal((within(panel).getByRole('button', { name: '处斩' }) as HTMLButtonElement).disabled, true);
    } finally { restore(); }
  }
});

// ===== G13 / Increment-16 主动谍报 UI（UI-INT-001；规格 spec/active-scouting.md）=====
test('G13 TC-9 UI：势力面板谍报按钮/预览、来源标签、已探听道路列表与地图渲染（无 exact）', () => {
  cleanup();
  const { container } = render(<Liubiao196 />);
  const roadsBefore = container.querySelectorAll('.atlas-road').length;
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  const summary = within(factionPanel).getByText(/谍报探听/, { selector: 'summary' });
  const scoutGroup = summary.closest('details') as HTMLElement;
  assert.ok(scoutGroup);
  const caoButton = within(scoutGroup).getByRole('button', { name: /谍报探听曹操/ }) as HTMLButtonElement;
  assert.equal(caoButton.disabled, false);
  assert.match(caoButton.parentElement?.textContent ?? '', /将揭示 3 座城市 · 6 条道路/);
  const sunButton = within(scoutGroup).getByRole('button', { name: /谍报探听孙权/ }) as HTMLButtonElement;
  assert.equal(sunButton.disabled, true);
  assert.match(sunButton.parentElement?.textContent ?? '', /不接壤/);
  // 点击经真实 dispatch 生效：道路列表出现，地图已知道路增加，只读打开面板不改状态
  fireEvent.click(caoButton);
  const roadHeading = within(scoutGroup).getByText(/已探听道路/);
  const roadList = roadHeading.parentElement?.querySelector('.faction-scout-road-list');
  assert.ok(roadList);
  assert.equal(roadList!.querySelectorAll('li').length, 6);
  assert.match(roadList!.textContent ?? '', /1日/);
  assert.match(roadList!.textContent ?? '', /2日/);
  assert.ok(container.querySelectorAll('.atlas-road').length > roadsBefore);
  // 城市情报来源标签支持「谍报探听」
  fireEvent.click(screen.getByRole('button', { name: '陈留' }));
  const chenliuPanel = inspectSelectedCity('陈留');
  assert.match(chenliuPanel.textContent ?? '', /谍报探听/);
  assert.match(chenliuPanel.textContent ?? '', /观测于196年1月1日/);
  assert.match(chenliuPanel.textContent ?? '', /14,000/);
  cleanup();
});

test('C-18 full-app captured player-faction ruler has no personal ransom action', () => {
  cleanup();
  const initial = createLiubiao196State(196);
  const fixture: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 30 },
    campaigns: [],
    notifications: [],
    persons: initial.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, charisma: 70, captive: { byFactionId: 'cao-cao', cityId: 'xiangyang', sinceDate: { year: 196, month: 1, day: 1 } } }
      : person)
  };
  const restore = installLiubiao196Save({ infantry: 1000, cavalry: 0, navy: 0 }, fixture);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
    const panel = screen.getByRole('dialog', { name: '襄阳城市详情' });
    const playerEntry = [...panel.querySelectorAll<HTMLLIElement>('.city-officer-list > li')]
      .find((entry) => entry.textContent?.includes('刘表'));
    assert.ok(playerEntry, 'the captured player-faction ruler remains visible as a world person');
    assert.equal(within(playerEntry).queryByRole('button', { name: /缴纳赎金/ }), null);
    assert.doesNotMatch(playerEntry.textContent ?? '', /缴纳赎金|个人赎金/);
  } finally {
    restore();
  }
  cleanup();
});

test('21.07 TC-9 UI 六类发起入口与 helper 禁用态：两处入口、中文标签、点击派发、无承诺文案', () => {
  const state = createLiubiao196State(196);
  const snapshot = serializeLiubiao196State(state);
  for (const action of liubiao196DiplomacyActions) {
    const preview = getLiubiao196ProposalPreview(state, 'cao-cao', action);
    assert.equal(preview.label, liubiao196DiplomacyActionLabel(action));
  }
  assert.match(getLiubiao196ProposalPreview(state, 'cao-cao', 'submission').disabledReason ?? '', /城池数/);
  assert.equal(serializeLiubiao196State(state), snapshot);

  cleanup();
  render(<Liubiao196 />);
  const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
  fireEvent.click(commands.getByRole('button', { name: '外交' }));
  const list = screen.getByRole('dialog', { name: '刘表外交' });
  fireEvent.click(within(list).getByRole('button', { name: '张绣' }));
  const diplomacy = screen.getByRole('dialog', { name: '张绣外交' });
  for (const label of ['求和', '结盟', '联姻', '停战', '劝降', '借兵']) {
    assert.ok(within(diplomacy).getByRole('button', { name: `提出${label}` }));
  }
  const aidButton = within(diplomacy).getByRole('button', { name: '提出借兵' }) as HTMLButtonElement;
  assert.equal(aidButton.disabled, true);
  assert.match(aidButton.getAttribute('title') ?? '', /结盟条约/);
  assert.match(diplomacy.textContent ?? '', /借兵：双方尚无结盟条约/);
  assert.doesNotMatch(diplomacy.textContent ?? '', /会接受|生成条约|并入/);
  fireEvent.click(within(diplomacy).getByRole('button', { name: '提出停战' }));
  assert.ok(screen.getByRole('dialog', { name: '事件通知' }));
  assert.ok(screen.getByText(/致张绣 · 停战 · 待对方回应 31日/, { selector: '.outliner-entry span' }));
  cleanup();

  cleanup();
  render(<Liubiao196 />);
  const map = within(screen.getByRole('region', { name: '天下九州战略地图' }));
  fireEvent.click(map.getByRole('button', { name: '宛城' }));
  const menu = screen.getByRole('dialog', { name: '宛城城市菜单' });
  fireEvent.click(within(menu).getByRole('button', { name: '外交' }));
  for (const label of ['求和', '结盟', '联姻', '停战', '劝降', '借兵']) {
    assert.ok(within(menu).getByRole('button', { name: label }));
  }
  const aidInMenu = within(menu).getByRole('button', { name: '借兵' }) as HTMLButtonElement;
  assert.equal(aidInMenu.disabled, true);
  assert.match(aidInMenu.getAttribute('aria-description') ?? '', /结盟条约/);
  assert.match(within(menu).getByRole('button', { name: '外交' }).getAttribute('aria-description') ?? '', /停战/);
  assert.equal(serializeLiubiao196State(state), snapshot);
  cleanup();
});

test('21.09 TC-12 UI 外交文书：永久条约与停战分组可辨，停战显示双方与剩余天数', () => {
  cleanup();
  const previousStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear()
    }
  });
  try {
    const base = createLiubiao196State(196);
    const state: Liubiao196State = {
      ...base,
      date: { year: 196, month: 1, day: 8 },
      treaties: [{ id: 'ui-treaty-peace', fromFactionId: 'liu-biao', toFactionId: 'huang-zu', kind: 'peace', formedDate: { year: 196, month: 1, day: 1 } }],
      truces: [{ factionAId: 'liu-biao', factionBId: 'zhang-xiu', effectiveDate: { year: 196, month: 1, day: 8 }, expiresDate: { year: 196, month: 3, day: 8 }, remainingDays: 60 }]
    };
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', serializeLiubiao196State(state));
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    const summary = screen.getByText('外交文书', { selector: 'summary' });
    fireEvent.click(summary);
    const group = summary.closest('.outliner-group') as HTMLElement | null;
    assert.ok(group);
    assert.match(group!.textContent ?? '', /永久条约/);
    assert.match(group!.textContent ?? '', /永久条约 · 刘表与黄祖 · 求和/);
    assert.match(group!.textContent ?? '', /停战 · 刘表与张绣 · 剩余 60日 · 失效 196-3-8/);
    assert.doesNotMatch(group!.textContent ?? '', /条约 · 刘表与张绣/);
  } finally {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  }
});

test('21.08/21.10 A-TC-21/AC-19 UI 冷却禁用原因由权威 helper 派生、文书显示剩余天数', () => {
  const base = createLiubiao196State(196);
  const state: Liubiao196State = {
    ...base,
    date: { year: 196, month: 1, day: 8 },
    diplomacyCooldowns: [{ factionAId: 'liu-biao', factionBId: 'zhang-xiu', action: 'submission', treatyKinds: [], lastUsedDate: { year: 196, month: 1, day: 1 } }]
  };
  assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
  const snapshot = serializeLiubiao196State(state);
  const preview = getLiubiao196ProposalPreview(state, 'zhang-xiu', 'submission');
  assert.equal(preview.available, false);
  assert.match(preview.disabledReason ?? '', /30日内已发起，冷却至196-1-31/);
  assert.equal(getLiubiao196DiplomacyCooldownRemaining(state, 'liu-biao', 'zhang-xiu', 'submission'), 23);
  assert.equal(serializeLiubiao196State(state), snapshot);

  cleanup();
  const previousStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear()
    }
  });
  try {
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', serializeLiubiao196State(state));
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '刘表势力详情' })).getByRole('button', { name: '外交' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '刘表外交' })).getByRole('button', { name: '张绣' }));
    const dialog = screen.getByRole('dialog', { name: '张绣外交' });
    const submission = within(dialog).getByRole('button', { name: '提出劝降' }) as HTMLButtonElement;
    assert.equal(submission.disabled, true);
    assert.match(submission.getAttribute('title') ?? '', /冷却至196-1-31/);
    assert.match(dialog.textContent ?? '', /劝降：30日内已发起，冷却至196-1-31/);
    const summary = screen.getByText('外交文书', { selector: 'summary' });
    fireEvent.click(summary);
    const group = summary.closest('.outliner-group') as HTMLElement | null;
    assert.ok(group);
    assert.match(group!.textContent ?? '', /劝降冷却 · 刘表与张绣 · 剩余 23日/);
    assert.equal(JSON.parse(storage.get('sanguo-eu-liubiao196-slot-1') ?? '{}').diplomacyCooldowns.length, 1);
  } finally {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  }
});

test('DIP-WD-UI-01 撤回冷却 UI：完整应用经外交入口显示中文原因与剩余天数且不硬编码', () => {
  const base = createLiubiao196State(197);
  const proposed = applyLiubiao196Command(base, { type: 'propose-diplomacy', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', action: 'submission' });
  const proposalId = proposed.proposals.at(-1)!.id;
  const withdrawn = applyLiubiao196Command(proposed, { type: 'withdraw-diplomacy', proposalId });
  const state: Liubiao196State = { ...withdrawn, date: { year: 196, month: 1, day: 8 } };
  assert.equal(state.diplomacyCooldowns.length, 1);
  const preview = getLiubiao196ProposalPreview(state, 'zhang-xiu', 'submission');
  const remaining = getLiubiao196DiplomacyCooldownRemaining(state, 'liu-biao', 'zhang-xiu', 'submission');
  assert.equal(preview.available, false);
  const reason = preview.disabledReason!;
  assert.match(reason, /^30日内已发起，冷却至\d{1,4}-\d{1,2}-\d{1,2}（剩余\d+日）$/);
  const snapshot = serializeLiubiao196State(state);
  assert.equal(serializeLiubiao196State(state), snapshot);

  cleanup();
  const previousStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear()
    }
  });
  try {
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', snapshot);
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '刘表势力详情' })).getByRole('button', { name: '外交' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '刘表外交' })).getByRole('button', { name: '张绣' }));
    const dialog = screen.getByRole('dialog', { name: '张绣外交' });
    const submission = within(dialog).getByRole('button', { name: '提出劝降' }) as HTMLButtonElement;
    assert.equal(submission.disabled, true);
    // 原因与剩余天数全部从权威 helper 派生，不在测试或 UI 中硬编码数值。
    assert.equal(submission.getAttribute('title'), reason);
    assert.equal(submission.getAttribute('aria-description'), reason);
    assert.ok(dialog.textContent?.includes(`劝降：${reason}`));
    const summary = screen.getByText('外交文书', { selector: 'summary' });
    fireEvent.click(summary);
    const group = summary.closest('.outliner-group') as HTMLElement | null;
    assert.ok(group);
    const factionName = (id: string) => state.factions.find((faction) => faction.id === id)?.name ?? id;
    assert.ok(group!.textContent?.includes(`劝降冷却 · ${factionName(state.diplomacyCooldowns[0]!.factionAId)}与${factionName(state.diplomacyCooldowns[0]!.factionBId)} · 剩余 ${remaining}日`));
    assert.equal(serializeLiubiao196State(state), snapshot);
  } finally {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  }
});

test('21.10 B-TC-8/AC-5/AC-6 UI：赠礼/断交入口与权威禁用原因一致，读档后断交即时生效', () => {
  const base = createLiubiao196State(196);
  assert.equal(getLiubiao196InstantDiplomacyPreview(base, 'gift', 'zhang-xiu').available, true);
  assert.equal(getLiubiao196InstantDiplomacyPreview(base, 'break-treaty', 'zhang-xiu').available, false);

  cleanup();
  render(<Liubiao196 />);
  const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
  fireEvent.click(commands.getByRole('button', { name: '外交' }));
  fireEvent.click(within(screen.getByRole('dialog', { name: '刘表外交' })).getByRole('button', { name: '张绣' }));
  const diplomacy = screen.getByRole('dialog', { name: '张绣外交' });
  const gift = within(diplomacy).getByRole('button', { name: '赠礼' }) as HTMLButtonElement;
  const breakButton = within(diplomacy).getByRole('button', { name: '断交' }) as HTMLButtonElement;
  assert.equal(gift.disabled, false);
  assert.equal(breakButton.disabled, true);
  assert.match(breakButton.getAttribute('title') ?? '', /没有可解除的永久条约/);
  fireEvent.click(breakButton);
  assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
  fireEvent.click(gift);
  assert.ok(screen.getByRole('dialog', { name: '事件通知' }));
  cleanup();

  const previousStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear()
    }
  });
  try {
    const state: Liubiao196State = {
      ...base,
      treaties: [{ id: 'ui-break-treaty', fromFactionId: 'liu-biao', toFactionId: 'zhang-xiu', kind: 'peace', formedDate: base.date }]
    };
    assert.deepEqual(deserializeLiubiao196State(serializeLiubiao196State(state)), state);
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', serializeLiubiao196State(state));
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    const commands2 = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
    fireEvent.click(commands2.getByRole('button', { name: '外交' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '刘表外交' })).getByRole('button', { name: '张绣' }));
    const diplomacy2 = screen.getByRole('dialog', { name: '张绣外交' });
    const breakReady = within(diplomacy2).getByRole('button', { name: '断交' }) as HTMLButtonElement;
    assert.equal(breakReady.disabled, false);
    fireEvent.click(breakReady);
    assert.ok(screen.getByRole('dialog', { name: '事件通知' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '事件通知' })).getByRole('button', { name: '确认' }));
    const summary = screen.getByText('外交文书', { selector: 'summary' });
    fireEvent.click(summary);
    assert.doesNotMatch(summary.closest('.outliner-group')?.textContent ?? '', /永久条约 · 刘表与张绣/);
  } finally {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  }
});

// ===== R-TIME-005 §7 暂停 / 恢复与通知分流（spec/r-time-005-pause-resume.md）=====
function rtime005GameDay(): number {
  const text = document.querySelector('.game-date')?.textContent ?? '';
  const match = text.match(/(\d+)年\s*(\d+)月\s*(\d+)日/);
  if (!match) throw new Error(`unexpected date: ${text}`);
  return Number(match[1]) * 372 + Number(match[2]) * 31 + Number(match[3]);
}

async function rtime005Wait(ms: number) {
  await act(async () => new Promise((resolve) => window.setTimeout(resolve, ms)));
}

function rtime005LoadSlot(slot: number) {
  fireEvent.click(screen.getByText('存档', { exact: true }));
  fireEvent.click(screen.getByRole('button', { name: `读取槽位 ${slot}` }));
}

function rtime005SaveSlots(slots: Record<number, Liubiao196State>) {
  const previousStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => { storage.set(key, String(value)); },
      removeItem: (key: string) => { storage.delete(key); },
      clear: () => storage.clear()
    }
  });
  for (const [slot, state] of Object.entries(slots)) {
    storage.set(`sanguo-eu-liubiao196-slot-${slot}`, serializeLiubiao196State(state));
  }
  return {
    storage,
    restore: () => {
      cleanup();
      if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
      else Reflect.deleteProperty(window, 'localStorage');
    }
  };
}

// 捕获权威规则生成的天下动态计时，避免真实等待；其它定时器保持真实实现。
function rtime005CaptureWorldTimers() {
  const win = window as any;
  const original = win.setTimeout;
  const pending: Array<() => void> = [];
  let captured = 0;
  win.setTimeout = (handler: any, timeout?: number, ...args: any[]) => {
    if (timeout === worldNoticeDurationMs) {
      captured += 1;
      pending.push(() => handler(...args));
      return pending.length;
    }
    return original(handler, timeout, ...args);
  };
  return {
    count: () => captured, // 生成时长计时器创建次数：重置会额外创建，读档会先清后建。
    flush: () => { while (pending.length) { const run = pending.shift()!; act(() => { run(); }); } },
    restore: () => { win.setTimeout = original; }
  };
}

test('R-TIME-005 C-22 world notice expires by real time while the game is paused', () => {
  cleanup();
  const base = createLiubiao196State(196);
  const notice: Liubiao196Notification = {
    id: 'rtime005-paused-expiry', kind: 'diplomacy', title: '暂停期间到期动态', pause: false
  };
  const slots = rtime005SaveSlots({ 1: { ...base, notifications: [notice] } });
  const timers = rtime005CaptureWorldTimers();
  try {
    render(<Liubiao196 />);
    rtime005LoadSlot(1);
    const world = screen.getByText('天下动态', { selector: 'summary' }).closest('.outliner-group')!;
    assert.match(world.textContent ?? '', /暂停期间到期动态/);
    assert.equal(timers.count(), 1);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    timers.flush();
    assert.doesNotMatch(world.textContent ?? '', /暂停期间到期动态/);
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
  } finally { timers.restore(); slots.restore(); }
});

test('R-TIME-005 C-23 every newly visible world notice appears in the feed and gets its own timer', () => {
  cleanup();
  const base = createLiubiao196State(196);
  const notices: Liubiao196Notification[] = [
    { id: 'rtime005-feed-a', kind: 'diplomacy', title: '世界动态 A', pause: false },
    { id: 'rtime005-feed-b', kind: 'diplomacy', title: '世界动态 B', pause: false }
  ];
  const slots = rtime005SaveSlots({ 1: { ...base, notifications: notices } });
  const timers = rtime005CaptureWorldTimers();
  try {
    render(<Liubiao196 />);
    rtime005LoadSlot(1);
    const world = screen.getByText('天下动态', { selector: 'summary' }).closest('.outliner-group')!;
    assert.match(world.textContent ?? '', /世界动态 A/);
    assert.match(world.textContent ?? '', /世界动态 B/);
    assert.equal(timers.count(), notices.length);
  } finally { timers.restore(); slots.restore(); }
});

test('R-TIME-005 C-24 test timer capture matches the generated world-notice duration', () => {
  cleanup();
  const base = createLiubiao196State(196);
  const notice: Liubiao196Notification = {
    id: 'rtime005-generated-duration', kind: 'diplomacy', title: '生成时长动态', pause: false
  };
  const slots = rtime005SaveSlots({ 1: { ...base, notifications: [notice] } });
  const timers = rtime005CaptureWorldTimers();
  try {
    render(<Liubiao196 />);
    rtime005LoadSlot(1);
    assert.ok(worldNoticeDurationMs > 0);
    assert.equal(timers.count(), 1);
  } finally { timers.restore(); slots.restore(); }
});

test('R-TIME-005 C-12 a newly arriving world notice does not restart an active notice timer', async () => {
  cleanup();
  const base = createLiubiao196State(196);
  const oldNotice: Liubiao196Notification = {
    id: 'rtime005-no-reset-old', kind: 'diplomacy', title: '旧计时动态', pause: false
  };
  const state: Liubiao196State = {
    ...base,
    date: { year: 198, month: 12, day: 31 },
    notifications: [oldNotice]
  };
  const slots = rtime005SaveSlots({ 1: state });
  const timers = rtime005CaptureWorldTimers();
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '1×' }));
    rtime005LoadSlot(1);
    assert.equal(timers.count(), 1);
    await rtime005Wait(800);
    const dialog = screen.queryByRole('dialog', { name: '事件通知' });
    if (dialog) fireEvent.click(within(dialog).getByRole('button', { name: '确认' }));
    const world = screen.getByText('天下动态', { selector: 'summary' }).closest('.outliner-group')!;
    assert.match(world.textContent ?? '', /旧计时动态/);
    assert.match(world.textContent ?? '', /张绣率部归附曹操/);
    // R2 pacing changes the set of unrelated NPC notices, not timer cardinality:
    // one creation per visible world notice, including the old notice exactly once.
    const visibleNotices = world.querySelectorAll('.outliner-entry').length;
    assert.ok(visibleNotices > 1);
    assert.equal(timers.count(), visibleNotices);
  } finally { timers.restore(); slots.restore(); }
});

test('R-TIME-005 C-13 world-notice expiry preserves the battle log and pending player notification', () => {
  cleanup();
  const base = createLiubiao196State(196);
  const worldNotice: Liubiao196Notification = {
    id: 'rtime005-preserve-world', kind: 'diplomacy', title: '到期的天下动态', pause: false
  };
  const blockingNotice: Liubiao196Notification = {
    id: 'rtime005-preserve-pending', kind: 'diplomacy', title: '待处理玩家通知', pause: true
  };
  const probeLog = '需保留的战报日志探针。';
  const slots = rtime005SaveSlots({
    1: { ...base, notifications: [worldNotice, blockingNotice], log: [...base.log, probeLog] }
  });
  const timers = rtime005CaptureWorldTimers();
  try {
    render(<Liubiao196 />);
    rtime005LoadSlot(1);
    assert.equal(timers.count(), 1);
    timers.flush();
    assert.equal(screen.queryByText('到期的天下动态'), null);
    assert.ok(within(screen.getByRole('dialog', { name: '事件通知' })).getByText('待处理玩家通知'));
    assert.match(screen.getByLabelText('战报栏').textContent ?? '', /需保留的战报日志探针/);
  } finally { timers.restore(); slots.restore(); }
});

test('R-TIME-005 C-14 loaded world notices are re-timed without persisting timer state', () => {
  cleanup();
  const base = createLiubiao196State(196);
  const notice: Liubiao196Notification = {
    id: 'rtime005-re-time', kind: 'diplomacy', title: '读档重计动态', pause: false
  };
  const state = { ...base, notifications: [notice] };
  const slots = rtime005SaveSlots({ 1: state });
  const timers = rtime005CaptureWorldTimers();
  try {
    const saved = JSON.parse(serializeLiubiao196State(state)) as Record<string, unknown>;
    assert.equal(Object.keys(saved).some((key) => /timer/i.test(key)), false);
    render(<Liubiao196 />);
    rtime005LoadSlot(1);
    assert.equal(timers.count(), 1);
    timers.flush();
    assert.equal(screen.queryByText('读档重计动态'), null);
    rtime005LoadSlot(1);
    assert.equal(timers.count(), 2);
    assert.ok(screen.getByText('读档重计动态'));
  } finally { timers.restore(); slots.restore(); }
});

test('R-TIME-005 C-05 speed buttons keep manual pause and record the chosen gear', async () => {
  cleanup();
  render(<Liubiao196 />);
  try {
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    const paused = rtime005GameDay();
    fireEvent.click(screen.getByRole('button', { name: '3×' }));
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    await rtime005Wait(800); // 明显超过一个 3× 周期（约 233ms）
    assert.equal(rtime005GameDay(), paused);
    // 档位已记录：空格解除手动暂停后按 3× 推进。
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyUp(window, { key: ' ' });
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), 'true');
    await rtime005Wait(260);
    assert.equal(rtime005GameDay(), paused + 1);
    // 1× 按钮同样不解除手动暂停。
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    const pausedAgain = rtime005GameDay();
    fireEvent.click(screen.getByRole('button', { name: '1×' }));
    await rtime005Wait(800); // 明显超过一个 1× 周期（700ms）
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    assert.equal(rtime005GameDay(), pausedAgain);
  } finally { cleanup(); }
});

test('R-TIME-005 C-06 keyboard 1 and 3 keep manual pause with only three gears', async () => {
  cleanup();
  render(<Liubiao196 />);
  try {
    assert.equal(screen.queryByRole('button', { name: '2×' }), null);
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    const paused = rtime005GameDay();
    fireEvent.keyDown(window, { key: '3' });
    await rtime005Wait(800);
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    assert.equal(rtime005GameDay(), paused);
    fireEvent.keyDown(window, { key: '1' });
    await rtime005Wait(800);
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    assert.equal(rtime005GameDay(), paused);
    assert.equal(screen.queryByRole('button', { name: '2×' }), null);
    // 解除暂停后按最后记录的 1× 档推进。
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyUp(window, { key: ' ' });
    await rtime005Wait(760);
    assert.equal(rtime005GameDay(), paused + 1);
  } finally { cleanup(); }
});

test('R-TIME-005 C-07 space toggles pause without activating the focused speed button', async () => {
  cleanup();
  render(<Liubiao196 />);
  try {
    fireEvent.click(screen.getByRole('button', { name: '3×' }));
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    const paused = rtime005GameDay();
    // 焦点落在 1× 按钮上：空格若误触按钮，速度会变成 1×。
    const oneButton = screen.getByRole('button', { name: '1×' });
    oneButton.focus();
    fireEvent.keyDown(oneButton, { key: ' ' });
    fireEvent.keyUp(oneButton, { key: ' ' });
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), 'true');
    assert.equal(screen.getByRole('button', { name: '1×' }).getAttribute('aria-pressed'), 'false');
    await rtime005Wait(260);
    assert.equal(rtime005GameDay(), paused + 1);
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyUp(window, { key: ' ' });
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
  } finally { cleanup(); }
});

test('R-TIME-005 C-08 resolving all blocking notices resumes original 3x speed', async () => {
  cleanup();
  const base = createLiubiao196State(196);
  const notice: Liubiao196Notification = {
    id: 'rtime005-ui-blocking', kind: 'diplomacy', title: '需要确认的探针通知', pause: true
  };
  const slots = rtime005SaveSlots({ 1: { ...base, notifications: [notice] } });
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '3×' }));
    rtime005LoadSlot(1);
    const dialog = screen.getByRole('dialog', { name: '事件通知' });
    assert.ok(within(dialog).getByText(notice.title));
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    const paused = rtime005GameDay();
    await rtime005Wait(500);
    assert.equal(rtime005GameDay(), paused);
    fireEvent.click(within(dialog).getByRole('button', { name: '确认' }));
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), 'true');
    assert.equal(screen.queryByRole('button', { name: '2×' }), null);
    await rtime005Wait(260);
    assert.equal(rtime005GameDay(), paused + 1);
  } finally { slots.restore(); }
});

test('R-TIME-005 C-09 closing dialogs resumes speed unless the player was manually paused', async () => {
  cleanup();
  render(<Liubiao196 />);
  try {
    fireEvent.click(screen.getByRole('button', { name: '3×' }));
    const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
    const before = rtime005GameDay();
    fireEvent.click(commands.getByRole('button', { name: '内政' }));
    assert.ok(screen.getByRole('dialog', { name: '内政指令' }));
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    await rtime005Wait(500);
    assert.equal(rtime005GameDay(), before);
    fireEvent.click(commands.getByRole('button', { name: '取消指令' }));
    assert.equal(screen.queryByRole('dialog', { name: '内政指令' }), null);
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), 'true');
    await rtime005Wait(260);
    assert.equal(rtime005GameDay(), before + 1);
    // 手动暂停时同样开关对话框仍保持暂停。
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    const manualPaused = rtime005GameDay();
    fireEvent.click(commands.getByRole('button', { name: '军事' }));
    fireEvent.click(commands.getByRole('button', { name: '取消指令' }));
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    await rtime005Wait(500);
    assert.equal(rtime005GameDay(), manualPaused);
  } finally { cleanup(); }
});

test('R-TIME-005 C-10 pause:false player notice stays in world feed without blocking time', async () => {
  cleanup();
  const base = createLiubiao196State(196);
  const notice: Liubiao196Notification = {
    id: 'rtime005-ui-world', kind: 'diplomacy', title: '不阻断的世界动态探针', pause: false
  };
  const slots = rtime005SaveSlots({ 1: { ...base, notifications: [notice] } });
  const timers = rtime005CaptureWorldTimers();
  try {
    render(<Liubiao196 />);
    rtime005LoadSlot(1);
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    const world = screen.getByText('天下动态', { selector: 'summary' }).closest('.outliner-group')!;
    assert.match(world.textContent ?? '', /不阻断的世界动态探针/);
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    const before = rtime005GameDay();
    await rtime005Wait(800); // 超过一个 3× / 1× 周期均应推进
    assert.ok(rtime005GameDay() > before);
    // 世界通知按 12 秒计时自动移除，且不删除别的通知。
    timers.flush();
    assert.doesNotMatch(world.textContent ?? '', /不阻断的世界动态探针/);
  } finally { timers.restore(); slots.restore(); }
});

test('R-TIME-005 C-11 pause:true player notice blocks time until acknowledged', async () => {
  cleanup();
  const base = createLiubiao196State(196);
  const notice: Liubiao196Notification = {
    id: 'rtime005-ui-block', kind: 'diplomacy', title: '阻断时间探针', pause: true
  };
  const slots = rtime005SaveSlots({ 1: { ...base, notifications: [notice] } });
  try {
    render(<Liubiao196 />);
    rtime005LoadSlot(1);
    const dialog = screen.getByRole('dialog', { name: '事件通知' });
    assert.ok(within(dialog).getByText(notice.title));
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    const paused = rtime005GameDay();
    await rtime005Wait(800);
    assert.equal(rtime005GameDay(), paused);
    fireEvent.click(within(dialog).getByRole('button', { name: '确认' }));
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    await rtime005Wait(760);
    assert.equal(rtime005GameDay(), paused + 1);
  } finally { slots.restore(); }
});

test('R-TIME-005 C-12 loading a slot preserves manual pause and speed gear', async () => {
  cleanup();
  const base = createLiubiao196State(196);
  const slotOne: Liubiao196State = { ...base, date: { year: 196, month: 1, day: 5 } };
  const slotTwo: Liubiao196State = { ...base, date: { year: 196, month: 2, day: 10 } };
  const slots = rtime005SaveSlots({ 1: slotOne, 2: slotTwo });
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '3×' }));
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 1' }));
    const saved = JSON.parse(slots.storage.get('sanguo-eu-liubiao196-slot-1')!);
    assert.equal('running' in saved, false); // 存档不保存手动暂停标记
    assert.equal('speed' in saved, false);

    rtime005LoadSlot(2);
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    assert.equal(rtime005GameDay(), 196 * 372 + 2 * 31 + 10);
    const pausedDate = rtime005GameDay();
    await rtime005Wait(500);
    assert.equal(rtime005GameDay(), pausedDate); // 读档本身不推进日期

    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyUp(window, { key: ' ' });
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    await rtime005Wait(260);
    assert.equal(rtime005GameDay(), pausedDate + 1);

    rtime005LoadSlot(1);
    assert.ok(screen.getByText('进行中', { selector: '.run-state' })); // 非手动暂停状态读档后仍继续
    assert.equal(rtime005GameDay(), saved.date.year * 372 + saved.date.month * 31 + saved.date.day);
    assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), 'true');
    const resumedDate = rtime005GameDay();
    await rtime005Wait(260);
    assert.equal(rtime005GameDay(), resumedDate + 1);
  } finally { slots.restore(); }
});

test('R-TIME-005 C-15 world feed timers survive pause and new notices, expiry keeps logs and pending notices, reload re-times', async () => {
  cleanup();
  const base = createLiubiao196State(196);
  const worldNotice: Liubiao196Notification = {
    id: 'rtime005-ui-world-a', kind: 'diplomacy', title: '旧世界动态探针', pause: false
  };
  const blockingNotice: Liubiao196Notification = {
    id: 'rtime005-ui-pending-b', kind: 'diplomacy', title: '待处理通知探针', pause: true
  };
  const probeLog = '战报日志探针：攻宛城战报不得被天下动态移除删除。';
  const slotState: Liubiao196State = {
    ...base,
    date: { year: 198, month: 12, day: 31 },
    notifications: [worldNotice, blockingNotice],
    log: [...base.log, probeLog]
  };
  const slots = rtime005SaveSlots({ 1: slotState });
  const timers = rtime005CaptureWorldTimers();
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '1×' }));
    rtime005LoadSlot(1);
    const world = () => screen.getByText('天下动态', { selector: 'summary' }).closest('.outliner-group')!;
    assert.match(world().textContent ?? '', /旧世界动态探针/);
    assert.ok(within(screen.getByRole('dialog', { name: '事件通知' })).getByText('待处理通知探针'));
    assert.match(screen.getByLabelText('战报栏').textContent ?? '', /战报日志探针/);
    assert.equal(timers.count(), 1); // 世界通知 A 一个计时器；阻断通知 B 不计时

    // 手动暂停不重置已有动态的显示时长。
    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    assert.equal(timers.count(), 1);

    // 到期自动移除：只移除世界通知，战报日志与待处理通知均不受影响。
    timers.flush();
    assert.doesNotMatch(world().textContent ?? '', /旧世界动态探针/);
    assert.ok(within(screen.getByRole('dialog', { name: '事件通知' })).getByText('待处理通知探针'));
    assert.match(screen.getByLabelText('战报栏').textContent ?? '', /战报日志探针/);

    // 读档恢复的动态重新计时：同一槽位再读一次会先清旧计时器再建新计时器。
    rtime005LoadSlot(1);
    assert.match(world().textContent ?? '', /旧世界动态探针/);
    assert.equal(timers.count(), 2);

    // 解除待处理通知不改变已有动态的计时。
    fireEvent.click(within(screen.getByRole('dialog', { name: '事件通知' })).getByRole('button', { name: '确认' }));
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    assert.equal(timers.count(), 2);

    // NPC 历史事件进入天下动态并计时，但不阻断推进。
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyUp(window, { key: ' ' });
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    const before = rtime005GameDay();
    assert.equal(before, 198 * 372 + 12 * 31 + 31);
    await rtime005Wait(800); // 1× 约 700ms，推进一天到 199-01-01
    assert.equal(rtime005GameDay(), 199 * 372 + 1 * 31 + 1);
    const historicalNotice = screen.queryByRole('dialog', { name: '事件通知' });
    if (historicalNotice) fireEvent.click(within(historicalNotice).getByRole('button', { name: '确认' }));
    const feed = world();
    assert.match(feed.textContent ?? '', /旧世界动态探针/);
    assert.match(feed.textContent ?? '', /张绣率部归附曹操/);
    const createdForCurrentFeed = 1 + feed.querySelectorAll('.outliner-entry').length;
    assert.ok(createdForCurrentFeed > 2);
    assert.equal(timers.count(), createdForCurrentFeed,
      'one expired timer plus one creation per current notice; an old timer must not restart');

    // 世界动态到期后移除，战报日志条数不减少。
    const logCount = () => Number((screen.getByLabelText('战报栏').textContent ?? '').match(/战报 \((\d+)\)/)?.[1]);
    const logsBeforeFlush = logCount();
    timers.flush();
    assert.doesNotMatch(feed.textContent ?? '', /旧世界动态探针/);
    assert.doesNotMatch(feed.textContent ?? '', /张绣率部归附曹操/);
    assert.equal(timers.count(), createdForCurrentFeed); // cumulative creations do not change on expiry
    assert.equal(logCount(), logsBeforeFlush);
  } finally { timers.restore(); slots.restore(); }
});

test('R-TIME-005 C-16 shortcuts are inert while inputs, selects, notices or dialogs are active', async () => {
  cleanup();
  const base = createLiubiao196State(196);
  const notice: Liubiao196Notification = {
    id: 'rtime005-ui-shortcut-block', kind: 'diplomacy', title: '快捷键阻断探针', pause: true
  };
  const slots = rtime005SaveSlots({ 1: { ...base, notifications: [notice] } });
  try {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '3×' }));
    const snapshot = () => ({
      paused: screen.queryByText('已暂停', { selector: '.run-state' }) !== null,
      one: screen.getByRole('button', { name: '1×' }).getAttribute('aria-pressed') === 'true',
      three: screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed') === 'true'
    });
    const baseline = snapshot();
    assert.deepEqual(baseline, { paused: false, one: false, three: true });
    const pressAll = (target: Element | typeof window) => {
      fireEvent.keyDown(target, { key: ' ' });
      fireEvent.keyUp(target, { key: ' ' });
      fireEvent.keyDown(target, { key: '1' });
      fireEvent.keyDown(target, { key: '3' });
    };
    const resume = () => {
      fireEvent.keyDown(window, { key: '1' });
      assert.equal(snapshot().one, true);
      fireEvent.keyDown(window, { key: '3' });
      assert.deepEqual(snapshot(), baseline);
    };

    // 下拉框有焦点时（势力详情面板本身不停时间）三个快捷键均不改变状态。
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
    const select = within(factionPanel).getAllByRole('combobox', { name: '任命人选' })[0]!;
    select.focus();
    pressAll(select);
    assert.deepEqual(snapshot(), baseline);

    // 输入框有焦点时（全境征兵令的马军占比）快捷键不生效。
    fireEvent.click(within(factionPanel).getByRole('button', { name: /颁布全境征兵令/ }));
    const muster = screen.getByRole('dialog', { name: '全境征兵令' });
    const share = within(muster).getByRole('slider', { name: '马军占比' });
    share.focus();
    pressAll(share);
    fireEvent.click(within(muster).getByRole('button', { name: '关闭全境征兵令' }));
    assert.deepEqual(snapshot(), baseline); // 焦点/弹窗离开后档位与手动暂停均未变
    resume(); // 且快捷键恢复生效
    fireEvent.click(within(factionPanel).getByRole('button', { name: '关闭势力详情' }));

    // 居中对话框打开期间同样不响应。
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityPanel = inspectSelectedCity('襄阳');
    fireEvent.click(within(cityPanel).getByText('内政'));
    const centerDialog = screen.getByRole('dialog', { name: '襄阳内政' });
    pressAll(window);
    fireEvent.click(within(centerDialog).getByRole('button', { name: '关闭襄阳内政' }));
    assert.equal(screen.queryByRole('dialog', { name: '襄阳内政' }), null);
    assert.deepEqual(snapshot(), baseline);
    resume();
    fireEvent.click(within(cityPanel).getByRole('button', { name: '关闭城市详情' }));

    // 常驻指令栏的停靠对话框打开期间快捷键不生效；关闭后恢复。
    const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
    fireEvent.click(commands.getByRole('button', { name: '内政' }));
    assert.ok(screen.getByRole('dialog', { name: '内政指令' }));
    pressAll(window);
    fireEvent.click(commands.getByRole('button', { name: '取消指令' }));
    assert.equal(screen.queryByRole('dialog', { name: '内政指令' }), null);
    assert.deepEqual(snapshot(), baseline);
    resume();

    // 事件通知弹窗打开期间快捷键不生效；确认后空格与 1/3 均恢复。
    rtime005LoadSlot(1);
    const noticeDialog = screen.getByRole('dialog', { name: '事件通知' });
    pressAll(window);
    fireEvent.click(within(noticeDialog).getByRole('button', { name: '确认' }));
    assert.deepEqual(snapshot(), baseline);
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyUp(window, { key: ' ' });
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyUp(window, { key: ' ' });
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    resume();
  } finally { slots.restore(); }
});

test('R-TIME-005 C-17 notice and dialog blockers resume at 3x only after both are cleared in either order', async () => {
  cleanup();
  const base = createLiubiao196State(196);
  const notice: Liubiao196Notification = {
    id: 'rtime005-ui-two-blockers', kind: 'diplomacy', title: '双阻断通知探针', pause: true
  };
  const slots = rtime005SaveSlots({ 1: { ...base, notifications: [notice] } });
  const opened = () => {
    render(<Liubiao196 />);
    fireEvent.click(screen.getByRole('button', { name: '3×' }));
    rtime005LoadSlot(1);
    const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
    fireEvent.click(commands.getByRole('button', { name: '内政' }));
    assert.ok(screen.getByRole('dialog', { name: '事件通知' }));
    assert.ok(screen.getByRole('dialog', { name: '内政指令' }));
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
    return commands;
  };
  const stillPaused = async (day: number) => {
    await rtime005Wait(500);
    assert.equal(rtime005GameDay(), day);
    assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
  };
  const resumedAt3x = async (day: number) => {
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), 'true');
    assert.equal(screen.queryByRole('button', { name: '2×' }), null);
    await rtime005Wait(260);
    assert.equal(rtime005GameDay(), day + 1);
  };
  try {
    // 顺序一：先确认通知，再关闭对话框。
    let commands = opened();
    let day = rtime005GameDay();
    await stillPaused(day);
    fireEvent.click(within(screen.getByRole('dialog', { name: '事件通知' })).getByRole('button', { name: '确认' }));
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    assert.ok(screen.getByRole('dialog', { name: '内政指令' }));
    await stillPaused(day); // 对话框阻断未解除，仍保持暂停
    fireEvent.click(commands.getByRole('button', { name: '取消指令' }));
    assert.equal(screen.queryByRole('dialog', { name: '内政指令' }), null);
    await resumedAt3x(day);

    // 顺序二：先关闭对话框，再确认通知。
    cleanup();
    commands = opened();
    day = rtime005GameDay();
    fireEvent.click(commands.getByRole('button', { name: '取消指令' }));
    assert.equal(screen.queryByRole('dialog', { name: '内政指令' }), null);
    assert.ok(screen.getByRole('dialog', { name: '事件通知' }));
    await stillPaused(day); // 通知阻断未解除，仍保持暂停
    fireEvent.click(within(screen.getByRole('dialog', { name: '事件通知' })).getByRole('button', { name: '确认' }));
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    await resumedAt3x(day);
  } finally { slots.restore(); }
});

test('R-TIME-005 C-18 each of the four dialog kinds pauses and resumes at the original 3x speed', async () => {
  cleanup();
  render(<Liubiao196 />);
  try {
    fireEvent.click(screen.getByRole('button', { name: '3×' }));
    const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
    const assertDialogCycle = async (dialogName: string, open: () => void, close: () => void) => {
      const before = rtime005GameDay();
      open();
      assert.ok(screen.getByRole('dialog', { name: dialogName }));
      assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
      await rtime005Wait(500);
      assert.equal(rtime005GameDay(), before);
      close();
      assert.equal(screen.queryByRole('dialog', { name: dialogName }), null);
      assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
      assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), 'true');
      assert.equal(screen.queryByRole('button', { name: '2×' }), null);
      // 3× 周期约 233ms：放宽到远超一个周期，只要求按 3× 单调推进至少一天，不依赖恰好命中一个 tick。
      await rtime005Wait(900);
      assert.ok(rtime005GameDay() > before);
    };
    const openCommand = (name: string) => () => fireEvent.click(commands.getByRole('button', { name }));
    const closeCommand = () => fireEvent.click(commands.getByRole('button', { name: '取消指令' }));

    // 内政、军事、外交：各自打开暂停、关闭后原速恢复，分别断言。
    await assertDialogCycle('内政指令', openCommand('内政'), closeCommand);
    await assertDialogCycle('军事指令', openCommand('军事'), closeCommand);
    await assertDialogCycle('刘表外交', openCommand('外交'), closeCommand);

    // 全境征兵令：从势力面板入口打开，关闭按钮与其它三类不同。
    await assertDialogCycle('全境征兵令', () => {
      fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
      fireEvent.click(within(screen.getByRole('dialog', { name: '刘表势力详情' })).getByRole('button', { name: /颁布全境征兵令/ }));
    }, () => fireEvent.click(screen.getByRole('button', { name: '关闭全境征兵令' })));
  } finally { cleanup(); }
});

test('M-02 C-06 完整应用出征入口逐项显示权威战前预判', () => {
  cleanup();
  const state = createPlayerCampaignSelectionState();
  const expected = getLiubiao196BattlePreview(state, 'xiangyang', 'wancheng', 'liu-biao',
    { infantry: 600, cavalry: 0, navy: 0 });
  const restore = installLiubiao196Save({ infantry: 600, cavalry: 0, navy: 0 }, state);
  try {
    const { container } = render(<Liubiao196 />);
    const military = loadLiubiao196SlotOneAndOpenMilitary('campaign');
    fireEvent.change(military.getByRole('slider', { name: '粮草' }), {
      target: { value: String(getLiubiao196CampaignFoodRequirement(state, 'xiangyang', 'wancheng', 600)) }
    });
    fireEvent.click(military.getByRole('button', { name: '编组并选择地图目标' }));
    const target = within(screen.getByRole('region', { name: '天下九州战略地图' })).getByRole('button', { name: '宛城' });
    fireEvent.pointerEnter(target);
    const card = container.querySelector('.map-hover-card');
    assert.ok(card);
    assert.match(card!.textContent ?? '', new RegExp(`我方战力 ${expected.attack.toLocaleString()} / 敌方守军 ${expected.defense.toLocaleString()}`));
    for (const factor of expected.factors) {
      assert.ok(card!.textContent?.includes(`${factor.label}：${factor.detail}`), `preview factor ${factor.label}`);
    }
    assert.match(card!.textContent ?? '', /预计(胜利|失败)/);
  } finally { restore(); }
});

test('M-02 C-07 完整应用战报入口呈现遭遇战与逐日围城的权威修正明细', () => {
  const initial = createLiubiao196State(20261215);
  const encounterState: Liubiao196State = {
    ...initial,
    cities: initial.cities.map((city) => city.id === 'xiangyang' || city.id === 'wancheng'
      ? { ...city, movableGarrison: { infantry: 1000, cavalry: 0, navy: 0 } } : city),
    campaigns: [
      {
        ...nonwinterCampaignSnapshots({ infantry: 900, cavalry: 0, navy: 0 }),
        id: 'ui-m02-encounter-a', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
        commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 900, cavalry: 0, navy: 0,
        food: 4000, remainingDays: 3, trainingAtLaunch: 50,
        morale: 70, supplyStatus: 'carried', launchDate: { ...initial.date }
      },
      {
        ...nonwinterCampaignSnapshots({ infantry: 300, cavalry: 0, navy: 0 }),
        id: 'ui-m02-encounter-b', factionId: 'zhang-xiu', fromCityId: 'wancheng', targetCityId: 'xiangyang',
        commanderId: 'zhang-xiu', deputyId: null, infantry: 300, cavalry: 0, navy: 0,
        food: 4000, remainingDays: 3, trainingAtLaunch: 50,
        morale: 70, supplyStatus: 'carried', launchDate: { ...initial.date }
      }
    ]
  };
  const afterEncounter = applyLiubiao196Command(applyLiubiao196Command(encounterState, { type: 'advance-day' }), { type: 'advance-day' });
  const encounterReport = afterEncounter.notifications.find((notice) => notice.battleReport?.kind === 'encounter')!.battleReport!;
  assert.ok(encounterReport.factorDetails?.length);
  let restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, afterEncounter);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const report = within(screen.getByRole('dialog', { name: '事件通知' })).getByRole('region', { name: '战斗结果详情' });
    assert.match(report.textContent ?? '', /遭遇战/);
    assert.ok(report.textContent?.includes(encounterReport.factorDetails![0]!.label));
  } finally { restore(); }

  const siege: Liubiao196Siege = {
    ...nonwinterSiegeSnapshots({ infantry: 900, cavalry: 0, navy: 0 }),
    id: 'ui-m02-siege', campaignId: 'ui-m02-siege-campaign', factionId: 'liu-biao',
    defenderFactionId: 'zhang-xiu', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 900, cavalry: 0, navy: 0,
    trainingAtLaunch: 50, morale: 70, supplyStatus: 'carried',
    startDate: { year: 196, month: 1, day: 29 }, day: 0
  };
  const siegeState: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 30 },
    sieges: [siege],
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, ownerFactionId: 'zhang-xiu', fixedGarrison: 1000, movableGarrison: { infantry: 500, cavalry: 0, navy: 0 } }
      : city)
  };
  const afterSiege = applyLiubiao196Command(siegeState, { type: 'advance-day' });
  const siegeReport = afterSiege.notifications.find((notice) => notice.battleReport?.kind === 'siege')!.battleReport!;
  assert.equal(siegeReport.siegeDay, 1);
  assert.ok(siegeReport.factorDetails?.length);
  restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, afterSiege);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const report = within(screen.getByRole('dialog', { name: '事件通知' })).getByRole('region', { name: '战斗结果详情' });
    assert.match(report.textContent ?? '', /围城第1日/);
    assert.ok(report.textContent?.includes(siegeReport.factorDetails![0]!.label));
  } finally { restore(); }
});

test('M-02 C-08 完整应用围城栏提供撤军且无手动战斗入口，非法撤军原子拒绝', () => {
  cleanup();
  const initial = createLiubiao196State(20261216);
  const siege: Liubiao196Siege = {
    id: 'ui-m02-withdraw', campaignId: 'ui-m02-withdraw-campaign', factionId: 'liu-biao',
    defenderFactionId: 'zhang-xiu', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 800, cavalry: 0, navy: 0,
    trainingAtLaunch: 50, morale: 70, supplyStatus: 'carried',
    startDate: initial.date, day: 9,
    winterLaunch: false, winterSiegeEntry: false, withdrawalBaselineTroops: 800,
    consecutiveSetbacks: 0, consumedKeyNodes: []
  };
  const setup: Liubiao196State = {
    ...initial,
    sieges: [siege],
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, ownerFactionId: 'zhang-xiu', fixedGarrison: 800, movableGarrison: { infantry: 200, cavalry: 0, navy: 0 } }
      : city)
  };
  const state = applyLiubiao196Command(setup, { type: 'advance-day' });
  assert.ok(state.pendingSiegeDecisions.some((decision) => decision.siegeId === siege.id),
    'the outliner exposes withdrawal only for an active key-node choice');
  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, state);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const entry = screen.getByTestId('siege-entry');
    assert.match(entry.textContent ?? '', /围城 宛城 · 第10日/);
    assert.equal(screen.queryByRole('button', { name: /手动战斗|战斗控制/ }), null);
    fireEvent.click(within(entry).getByRole('button', { name: `撤回围城${siege.id}` }));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    const after = JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!) as Liubiao196State;
    assert.equal(after.sieges.length, 0);
    assert.ok(after.log.some((line) => line.includes('围城撤军')));
  } finally { restore(); }

  const blocked: Liubiao196State = {
    ...state,
    cities: state.cities.map((city) => city.id === 'xiangyang' ? { ...city, ownerFactionId: 'cao-cao' } : city)
  };
  const snapshot = serializeLiubiao196State(blocked);
  assert.throws(() => applyLiubiao196Command(blocked,
    { type: 'withdraw-siege', factionId: 'liu-biao', siegeId: siege.id }), /departure city/);
  assert.equal(serializeLiubiao196State(blocked), snapshot);
});

test('R2 full-app siege outliner hides withdrawal until that siege has a pending key-node choice', () => {
  const initial = createLiubiao196State(20261217);
  const siege: Liubiao196Siege = {
    id: 'r2-outliner-no-choice', campaignId: 'r2-outliner-no-choice-campaign', factionId: 'liu-biao',
    defenderFactionId: 'zhang-xiu', fromCityId: 'xiangyang', targetCityId: 'wancheng',
    commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 800, cavalry: 0, navy: 0,
    trainingAtLaunch: 50, morale: 70, supplyStatus: 'carried',
    startDate: initial.date, day: 0, winterLaunch: false, winterSiegeEntry: false,
    withdrawalBaselineTroops: 800, consecutiveSetbacks: 0, consumedKeyNodes: []
  };
  const state: Liubiao196State = {
    ...initial,
    sieges: [siege],
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, ownerFactionId: 'zhang-xiu' } : city)
  };
  const restore = renderWithLoadedState(state);
  try {
    const entry = screen.getByTestId('siege-entry');
    assert.equal(within(entry).queryByTestId('siege-withdraw-button'), null);
    assert.match(entry.textContent ?? '', /围城 宛城 · 第0日/);
  } finally { restore(); }
});

// ===== R5 M-03：完整应用世界与终局入口 =====
const m03UiNoTroops = { infantry: 0, cavalry: 0, navy: 0 };

test('R5-M03 C-01/C-12 完整应用常驻显示胜利条件、阶段目标与胜利终局', () => {
  const base = createLiubiao196State(93001);
  let restore = installLiubiao196Save(m03UiNoTroops, base);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const panel = screen.getByRole('region', { name: '胜利条件与阶段目标' });
    assert.match(panel.textContent ?? '', /统一胜利据有全部 43 城 · 当前 \d+\/43/);
    assert.match(panel.textContent ?? '', /外交胜利其余存续势力全部结盟 · 当前 \d+\/\d+/);
    assert.match(panel.textContent ?? '', /失败条件玩家城池归零/);
    const goals = panel.querySelector('.stage-goal-list')!;
    assert.match(goals.textContent ?? '', /荆州全境：据有 \d+\/\d+ · 未达成/);
    assert.doesNotMatch(panel.textContent ?? '', /阶段目标达成/);
  } finally {
    restore();
  }

  const victory: Liubiao196State = {
    ...base,
    gameOutcome: { result: 'victory', reason: 'diplomatic', date: { ...base.date } }
  };
  restore = installLiubiao196Save(m03UiNoTroops, victory);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const alert = screen.getByRole('alert', { name: '游戏胜利终局' });
    assert.match(alert.textContent ?? '', /外交胜利/);
    assert.match(alert.textContent ?? '', /达成日期：196年1月1日/);
    assert.equal((screen.getByRole('button', { name: '暂停' }) as HTMLButtonElement).disabled, true);
    assert.match(screen.getByRole('region', { name: '胜利条件与阶段目标' }).textContent ?? '', /失败条件/);
  } finally {
    restore();
  }
});

test('R5-M03 C-05 完整应用来函接受生效，失效来函点击后状态不变', () => {
  const base = createLiubiao196State(93005);
  const proposal: Liubiao196State['proposals'][number] = {
    id: 'ui-m03-alliance', fromFactionId: 'huang-zu', toFactionId: base.playerFactionId,
    action: 'alliance', daysRemaining: 31, createdDate: { ...base.date },
    expiresDate: { year: 196, month: 2, day: 1 }, status: 'pending'
  };
  const notice: Liubiao196Notification = {
    id: 'diplomacy-ui-m03-alliance', kind: 'diplomacy', proposalId: proposal.id,
    title: '黄祖提出结盟请求。', pause: true
  };
  const offered: Liubiao196State = { ...base, proposals: [proposal], notifications: [notice] };
  let restore = installLiubiao196Save(m03UiNoTroops, offered);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const modal = screen.getByRole('dialog', { name: '事件通知' });
    assert.ok(within(modal).getByRole('button', { name: '接受外交提议' }));
    assert.ok(within(modal).getByRole('button', { name: '拒绝外交提议' }));
    fireEvent.click(within(modal).getByRole('button', { name: '接受外交提议' }));
    assert.ok(within(modal).getByText('该提议已失效，不能回应。'));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    const saved = JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!) as Liubiao196State;
    assert.equal(saved.proposals.find((item) => item.id === proposal.id)?.status, 'accepted');
    assert.ok(saved.treaties.some((treaty) => treaty.kind === 'alliance'
      && ((treaty.fromFactionId === 'huang-zu' && treaty.toFactionId === 'liu-biao')
        || (treaty.toFactionId === 'huang-zu' && treaty.fromFactionId === 'liu-biao'))));
  } finally {
    restore();
  }

  const stale: Liubiao196State = {
    ...offered,
    proposals: [{ ...proposal, status: 'accepted' }]
  };
  const snapshot = serializeLiubiao196State(stale);
  restore = installLiubiao196Save(m03UiNoTroops, stale);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const modal = screen.getByRole('dialog', { name: '事件通知' });
    fireEvent.click(within(modal).getByRole('button', { name: '接受外交提议' }));
    assert.match(modal.textContent ?? '', /该提议已失效，不能回应/);
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    assert.equal(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2'), snapshot);
  } finally {
    restore();
  }
});

test('R5-M03 C-15 完整应用战事栏与和约来函显示理由、开战日期并可回应', () => {
  const base = createLiubiao196State(93015);
  const war: Liubiao196State['wars'][number] = {
    id: 'ui-m03-war', attackerFactionId: 'zhang-xiu', defenderFactionId: base.playerFactionId,
    targetCityId: 'xiangyang', reason: 'retaliation', startDate: { ...base.date },
    lastBattleDate: null, lastWinnerFactionId: null, status: 'active', endDate: null
  };
  const peace: Liubiao196State['peaceProposals'][number] = {
    id: 'ui-m03-peace', warId: war.id, fromFactionId: war.attackerFactionId, toFactionId: war.defenderFactionId,
    term: { kind: 'resources', gold: 50, food: 50 }, daysRemaining: 31,
    createdDate: { ...base.date }, expiresDate: { year: 196, month: 2, day: 1 }, status: 'pending'
  };
  const notice: Liubiao196Notification = {
    id: 'peace-ui-m03-peace', kind: 'diplomacy', proposalId: peace.id, warId: war.id,
    title: '张绣提出和约。', pause: true
  };
  const state: Liubiao196State = { ...base, wars: [war], peaceProposals: [peace], notifications: [notice] };
  const restore = installLiubiao196Save(m03UiNoTroops, state);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const outliner = screen.getByRole('complementary', { name: '局势概览' });
    assert.match(outliner.textContent ?? '', /战事记录 · 张绣 → 刘表 · 理由 报复反击 · 开战 196-1-1/);
    const modal = screen.getByRole('dialog', { name: '事件通知' });
    assert.match(modal.textContent ?? '', /和约条款：支付黄金 50、粮草 50/);
    assert.match(modal.textContent ?? '', /战争理由：报复反击 · 开战日期：196-1-1/);
    fireEvent.click(within(modal).getByRole('button', { name: '拒绝外交提议' }));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    const saved = JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!) as Liubiao196State;
    assert.equal(saved.peaceProposals.find((item) => item.id === peace.id)?.status, 'rejected');
    assert.equal(saved.wars.find((item) => item.id === war.id)?.status, 'active');
    assert.equal(saved.truces.length, 0);
  } finally {
    restore();
  }
});

test('R5-M03 C-17 完整应用独立请求可拒绝并显示独立战争结果', () => {
  const base = createLiubiao196State(93017);
  const relation: Liubiao196State['vassalRelations'][number] = {
    suzerainFactionId: base.playerFactionId, vassalFactionId: 'zhang-xiu',
    establishedDate: { ...base.date }
  };
  const request: Liubiao196State['independenceRequests'][number] = {
    id: 'ui-m03-independence', vassalFactionId: relation.vassalFactionId,
    suzerainFactionId: relation.suzerainFactionId, daysRemaining: 31,
    createdDate: { ...base.date }, expiresDate: { year: 196, month: 2, day: 1 }, status: 'pending'
  };
  const notice: Liubiao196Notification = {
    id: 'independence-ui-m03-independence', kind: 'diplomacy', requestId: request.id,
    title: '张绣请求独立。', pause: true
  };
  const state: Liubiao196State = {
    ...base, vassalRelations: [relation], independenceRequests: [request], notifications: [notice]
  };
  const restore = installLiubiao196Save(m03UiNoTroops, state);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const modal = screen.getByRole('dialog', { name: '事件通知' });
    assert.match(modal.textContent ?? '', /请求脱离刘表独立/);
    fireEvent.click(within(modal).getByRole('button', { name: '拒绝独立请求' }));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    const saved = JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!) as Liubiao196State;
    assert.equal(saved.independenceRequests.find((item) => item.id === request.id)?.status, 'rejected');
    assert.deepEqual(saved.vassalRelations, []);
    assert.ok(saved.wars.some((war) => war.reason === 'independence'
      && war.attackerFactionId === 'zhang-xiu' && war.defenderFactionId === base.playerFactionId));
    assert.ok(saved.log.some((line) => line.includes('独立被拒，双方开战')));
  } finally {
    restore();
  }
});

test('R5-M03 C-09 完整应用显示边境调动与世界外交结果且不扩大全图视野', () => {
  const base = createLiubiao196State(93009);
  const transfer: Liubiao196State['transfers'][number] = {
    id: 'ui-m03-staging', factionId: 'zhang-xiu', fromCityId: 'wancheng', targetCityId: 'xiangyang',
    route: ['wancheng', 'xiangyang'], infantry: 200, cavalry: 0, navy: 0, food: 600, remainingDays: 2,
    shortage: {
      infantry: { q: 0, efficiency: 1, fractionalLoss: 0 },
      cavalry: { q: 0, efficiency: 1, fractionalLoss: 0 },
      navy: { q: 0, efficiency: 1, fractionalLoss: 0 }
    }
  };
  const worldNotice: Liubiao196Notification = {
    id: 'diplomacy-response-proposal-npc-kong-rong-qingzhou-turbans',
    kind: 'diplomacy', proposalId: 'proposal-npc-kong-rong-qingzhou-turbans',
    title: '青州黄巾拒绝了孔融提出的结盟请求。', pause: false
  };
  const state: Liubiao196State = { ...base, transfers: [transfer], notifications: [worldNotice] };
  const restore = installLiubiao196Save(m03UiNoTroops, state);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const outliner = screen.getByRole('complementary', { name: '局势概览' });
    assert.match(outliner.textContent ?? '', /宛城 → 襄阳 · 调动 · 2日/);
    assert.match(outliner.textContent ?? '', /青州黄巾拒绝了孔融提出的结盟请求/);
    fireEvent.click(screen.getByRole('button', { name: '成都' }));
    const unknown = inspectSelectedCity('成都');
    assert.match(unknown.textContent ?? '', /归属与城市数值未知/);
    assert.doesNotMatch(unknown.textContent ?? '', /人口|守军|城防|土地/);
  } finally {
    restore();
  }
});

test('R5-M03 C-19 完整应用民变事件提供权威二选一并结算选择', () => {
  const base = createLiubiao196State(93019);
  const notice: Liubiao196Notification = {
    id: 'random-event-village-uprising-196-1-xiangyang', kind: 'event', title: '乡里民变',
    eventId: 'village-uprising', eventCityId: 'xiangyang',
    eventDescription: '襄阳：乡里因长期失修而聚众闹事，官府需要决定抚辑或弹压。',
    eventChoices: [
      { id: 'open-relief', label: '开仓抚辑', description: '支出钱粮安抚乡里。' },
      { id: 'suppress', label: '发兵弹压', description: '抽调守军平乱并修补城垣。' }
    ],
    pause: true
  };
  const state: Liubiao196State = {
    ...base,
    randomEventHistory: [{
      id: 'village-uprising', cityId: 'xiangyang', date: { ...base.date }, choiceId: null, status: 'pending'
    }],
    notifications: [notice]
  };
  const restore = installLiubiao196Save(m03UiNoTroops, state);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const modal = screen.getByRole('dialog', { name: '事件通知' });
    assert.match(modal.textContent ?? '', /乡里民变/);
    const choices = within(modal).getAllByRole('button', { name: /开仓抚辑|发兵弹压/ });
    assert.equal(choices.length, 2);
    fireEvent.click(within(modal).getByRole('button', { name: /开仓抚辑/ }));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    const saved = JSON.parse(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!) as Liubiao196State;
    assert.equal(saved.randomEventHistory[0]?.choiceId, 'open-relief');
    assert.equal(saved.randomEventHistory[0]?.status, 'resolved');
    assert.equal(saved.cities.find((city) => city.id === 'xiangyang')?.ownerFactionId, base.playerFactionId);
    assert.ok(saved.log.some((line) => line.includes('乡里民变') && line.includes('开仓抚辑')));
    assert.match(screen.getByRole('dialog', { name: '事件通知' }).textContent ?? '', /已处理：开仓抚辑/);
  } finally {
    restore();
  }
});

// ===== R5-M04：完整应用成长 / 研发 / 设施 / 忠诚入口 =====

function m04UiRichState(seed: number): Liubiao196State {
  const base = createLiubiao196State(seed);
  return {
    ...base,
    notifications: [],
    factions: base.factions.map((faction) => faction.id === base.playerFactionId
      ? { ...faction, resources: { gold: 10000, food: 10000 } } : faction)
  };
}

function m04OpenFactionResearch() {
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const panel = screen.getByRole('dialog', { name: '刘表势力详情' });
  return { panel, research: within(panel).getByTestId('research-panel') };
}

test('R5-M04 C-06/C-14 完整应用研发入口显示固定目录、进度、完成通知与资格反馈', () => {
  const base = m04UiRichState(4206);
  const restore = renderWithLoadedState(base);
  try {
    const status = screen.getByRole('banner', { name: '刘表势力状态' });
    assert.match(status.textContent ?? '', /声望0/);
    assert.match(status.textContent ?? '', /稳定度60/);
    const { research } = m04OpenFactionResearch();
    assert.equal(research.querySelectorAll('.research-catalog > li').length, 2);
    assert.match(research.textContent ?? '', /固定目录：军事、内政两条线，各三级；无分支或前置科技树/);
    assert.match(research.textContent ?? '', /军事当前 0 级 · 下一级 1 级：1500 金 \/ 90 日/);
    assert.match(research.textContent ?? '', /内政.*3级：4500 金 \/ 90 日/);
    const military = within(research).getByRole('button', { name: '研发军事1级' }) as HTMLButtonElement;
    assert.equal(military.disabled, false);
    fireEvent.click(military);
    assert.match(research.textContent ?? '', /研发中：军事1级 · 预计 196-03-31 完成/);
    assert.equal((within(research).getByRole('button', { name: '研发内政1级' }) as HTMLButtonElement).disabled, true);
    fireEvent.click(screen.getByText('存档'));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    const saved = deserializeLiubiao196State(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!);
    assert.equal(saved.factions.find((faction) => faction.id === base.playerFactionId)!.resources.gold, 8500);
    assert.deepEqual(saved.factionMeasures.find((measure) => measure.factionId === base.playerFactionId)!.research, {
      factionId: base.playerFactionId, line: 'military', level: 1,
      startDate: base.date, completionDate: { year: 196, month: 3, day: 31 }
    });
  } finally { restore(); }

  const poor = { ...base, factions: base.factions.map((faction) => faction.id === base.playerFactionId
    ? { ...faction, resources: { gold: 0, food: 10000 } } : faction) };
  const restorePoor = renderWithLoadedState(poor);
  try {
    const { research } = m04OpenFactionResearch();
    const blocked = within(research).getByRole('button', { name: '研发军事1级' }) as HTMLButtonElement;
    assert.equal(blocked.disabled, true);
    assert.match(research.textContent ?? '', /黄金不足：需 1500 金，现有 0 金/);
  } finally { restorePoor(); }

  const completed: Liubiao196State = {
    ...base,
    notifications: [{
      id: 'research-liu-biao-military-1', kind: 'growth-complete',
      title: '军事1级研发完成：全部兵种战力 ×1.05。', pause: true
    }]
  };
  const restoreNotice = renderWithLoadedState(completed);
  try {
    assert.match(screen.getByRole('dialog', { name: '事件通知' }).textContent ?? '', /军事1级研发完成：全部兵种战力 ×1.05/);
  } finally { restoreNotice(); }
});

test('R5-DISC-UI 推断归属在人物、特产与赠礼入口可见且标注非史实', () => {
  const base = m04UiRichState(4211);
  const restore = renderWithLoadedState(base);
  try {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const panel = inspectSelectedCity('襄阳');
    assert.match(within(panel).getByTestId('facility-panel').textContent ?? '', /推断归属，参与结算/);

    // 人物详情与势力人物列表均显示推断归属；系统范围文本包含标注即可，不绑定具体 DOM 节点。
    assert.match(document.body.textContent ?? '', /个性 仁厚（推断归属） · 特技 无/);
  } finally { restore(); }
});

test('R5-M04 C-10 完整应用城市入口显示设施槽、施工、推断特产与逐项建造反馈', () => {
  const base = m04UiRichState(4210);
  const restore = renderWithLoadedState(base);
  try {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const panel = inspectSelectedCity('襄阳');
    const facilities = within(panel).getByTestId('facility-panel');
    assert.match(facilities.textContent ?? '', new RegExp(`设施槽：0/${liubiao196FacilitySlots}`));
    assert.match(facilities.textContent ?? '', /城市特产：月金 \+5%（推断归属，参与结算）/);
    assert.equal(within(facilities).getAllByRole('button', { name: /在襄阳建造/ }).length, 4);
    fireEvent.click(within(facilities).getByRole('button', { name: '在襄阳建造市集' }));
    fireEvent.click(screen.getByText('存档'));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    const saved = deserializeLiubiao196State(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!);
    assert.equal(saved.cities.find((city) => city.id === 'xiangyang')!.facilityProjects[0]?.kind, 'market');
    assert.equal(saved.factions.find((faction) => faction.id === base.playerFactionId)!.resources.gold, 9200);
  } finally { restore(); }

  const full: Liubiao196State = {
    ...base,
    cities: base.cities.map((city) => city.id === 'xiangyang' ? {
      ...city,
      facilities: (['market', 'farm', 'barracks'] as const).map((kind, index) => ({
        id: `facility-ui-full-${index}`, cityId: city.id, kind, completedDate: base.date
      }))
    } : city)
  };
  const restoreFull = renderWithLoadedState(full);
  try {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const panel = inspectSelectedCity('襄阳');
    const facilities = within(panel).getByTestId('facility-panel');
    assert.match(facilities.textContent ?? '', new RegExp(`设施槽：3/${liubiao196FacilitySlots}`));
    const wall = within(facilities).getByRole('button', { name: '在襄阳建造城墙' }) as HTMLButtonElement;
    assert.equal(wall.disabled, true);
    assert.match(facilities.textContent ?? '', /设施槽已满：3\/3。/);
  } finally { restoreFull(); }
});

test('R5-M04 C-03/C-12 完整应用人物入口显示推断归属成长、忠诚预警、赠礼与月初离队结果', () => {
  const base = m04UiRichState(4212);
  const fixture: Liubiao196State = {
    ...base,
    persons: base.persons.map((person) => person.id === 'cai-mao'
      ? { ...person, loyalty: 25, experience: 8, personality: null, specialty: null, traitSource: null }
      : person)
  };
  const restore = renderWithLoadedState(fixture);
  try {
    const warning = screen.getByTestId('loyalty-warning-panel');
    assert.match(warning.textContent ?? '', /蔡瑁 · 忠诚 25/);
    const { panel } = m04OpenFactionResearch();
    const personEntry = within(panel).getAllByText('蔡瑁')
      .find((element) => element.tagName === 'STRONG')?.closest('li');
    assert.ok(personEntry);
    assert.match(personEntry.textContent ?? '', /忠诚 25 · 忠诚预警/);
    assert.match(personEntry.textContent ?? '', new RegExp(`经验 8/${liubiao196GrowthParams.experienceThreshold}`));
    assert.match(personEntry.textContent ?? '', /个性 无 · 特技 无/);
    fireEvent.click(within(panel).getByRole('button', { name: '关闭势力详情' }));

    const commands = within(screen.getByRole('navigation', { name: '常驻指令栏' }));
    fireEvent.click(commands.getByRole('button', { name: '外交' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: '刘表外交' })).getByRole('button', { name: '张绣' }));
    const diplomacy = screen.getByRole('dialog', { name: '张绣外交' });
    const gift = within(diplomacy).getByRole('button', { name: '赠礼' }) as HTMLButtonElement;
    assert.equal(gift.disabled, false);
    fireEvent.click(gift);
    assert.match(screen.getByRole('dialog', { name: '事件通知' }).textContent ?? '', /赠礼/);
  } finally { restore(); }

  const monthEnd: Liubiao196State = {
    ...fixture,
    date: { year: 196, month: 1, day: 31 },
    personRelations: [
      ...fixture.personRelations.filter((relation) => relation.toPersonId !== 'cai-mao'),
      { fromPersonId: 'zhang-xiu', toPersonId: 'cai-mao', favor: 60, trust: 50 }
    ]
  };
  const departed = applyLiubiao196Command(monthEnd, { type: 'advance-day' });
  const restoreDeparted = renderWithLoadedState(departed);
  try {
    const summary = screen.getByText('战报', { selector: 'summary' });
    fireEvent.click(summary);
    assert.match(summary.closest('.log-drop')?.textContent ?? '', /蔡瑁忠诚过低/);
  } finally { restoreDeparted(); }
});
