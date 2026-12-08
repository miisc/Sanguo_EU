import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Liubiao196 from '../src/Liubiao196';
import { domesticDevelopmentParams } from '../src/simulation/generated/domesticDevelopmentParams';
import { identityActionParams } from '../src/simulation/generated/identityActionParams';
import { createJianglingSelectionState } from './jiangling-fixture';
import { assert, test } from './test-harness';
import { applyLiubiao196Command, createLiubiao196State, deserializeLiubiao196State, getLiubiao196CampaignFoodRequirement, getLiubiao196IntelligenceForObserver, getLiubiao196ExecutePreview, getLiubiao196ServePreview, getLiubiao196RetirePreview, getLiubiao196RiseInArmsPreview, getLiubiao196DeclareIndependencePreview, getLiubiao196ProposalPreview, getLiubiao196InstantDiplomacyPreview, getLiubiao196DiplomacyCooldownRemaining, getLiubiao196AdviserRecommendations, getLiubiao196PersonActionPreview, liubiao196DiplomacyActions, liubiao196DiplomacyActionLabel, liubiao196Roads, liubiao196FortifyParams, liubiao196CivicParams, liubiao196MaxMobilizedPopulationPercent, getLiubiao196CivicActionPreview, getLiubiao196CityPublicOrder, liubiao196RansomAmount, liubiao196PayRansomAmount, serializeLiubiao196State, type Liubiao196Notification, type Liubiao196State } from '../src/simulation/liubiao196';

function inspectSelectedCity(cityName: string) {
  const menu = screen.queryByRole('dialog', { name: `${cityName}城市菜单` });
  if (menu) fireEvent.click(within(menu).getByRole('button', { name: '城市详情' }));
  return screen.getByRole('dialog', { name: `${cityName}城市详情` });
}

function renderWithLoadedState(state: Liubiao196State) {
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
  fireEvent.click(screen.getByText('存档'));
  fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
  return () => {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  };
}

test('renders the nine-province 196 Liu Biao map and selected-city information', () => {
  cleanup();
  const { container } = render(<Liubiao196 />);

  assert.ok(screen.getByRole('heading', { name: '三国志：刘表 196' }));
  assert.equal(screen.getByRole('button', { name: '1×' }).getAttribute('aria-pressed'), 'true');
  const ambitionStatus = screen.getByTestId('ambition-status');
  assert.match(ambitionStatus.textContent ?? '', /据有一州/);
  assert.match(ambitionStatus.textContent ?? '', /进度 \d+ \/ \d+/);
  assert.match(ambitionStatus.textContent ?? '', /金钱 \+600/);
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

test('C-40 full-app personal visit shows ready result and blocked cooldown feedback', () => {
  cleanup();
  render(<Liubiao196 />);
  fireEvent.click(within(screen.getByRole('navigation', { name: '常驻指令栏' })).getByRole('button', { name: '人物' }));
  const cityPanel = inspectSelectedCity('襄阳');
  assert.equal((within(cityPanel).getByRole('button', { name: '拜访蔡瑁' }) as HTMLButtonElement).disabled, false);
  assert.match(cityPanel.textContent ?? '', /冷却状态：已就绪/);
  fireEvent.click(within(cityPanel).getByRole('button', { name: '拜访蔡瑁' }));
  assert.match(cityPanel.textContent ?? '', /好感 50 → 58 · 信任 50 → 52/);
  assert.match(screen.getByLabelText('战报栏').textContent ?? '', /拜访/);
  cleanup();

  const initial = createLiubiao196State(40);
  const blocked: Liubiao196State = {
    ...initial,
    personActionCooldowns: [{
      actorPersonId: initial.playerPersonId, targetPersonId: 'cai-mao', action: 'visit', lastUsedDate: { ...initial.date }
    }]
  };
  const preview = getLiubiao196PersonActionPreview(blocked, 'visit', 'cai-mao');
  const restore = renderWithLoadedState(blocked);
  try {
    fireEvent.click(within(screen.getByRole('navigation', { name: '常驻指令栏' })).getByRole('button', { name: '人物' }));
    const blockedPanel = inspectSelectedCity('襄阳');
    const button = within(blockedPanel).getByRole('button', { name: '拜访蔡瑁' }) as HTMLButtonElement;
    assert.equal(preview.available, false);
    assert.equal(button.disabled, true);
    assert.match(blockedPanel.textContent ?? '', new RegExp(`冷却状态：剩余 ${preview.cooldownRemaining} 日`));
    assert.ok((blockedPanel.textContent ?? '').includes(preview.disabledReason!));
  } finally { restore(); }
});

test('C-41 full-app recruitment shows authority, eligibility, legal failure preview, and cooldown feedback', () => {
  const initial = createLiubiao196State(41);
  const candidate: Liubiao196State = {
    ...initial,
    persons: initial.persons.map((person) => person.id === 'jia-xu'
      ? { ...person, cityId: 'xiangyang', factionId: null, reputation: 1000 }
      : person.id === 'wen-pin' ? { ...person, cityId: 'xiangyang' }
        : person.id === initial.playerPersonId ? { ...person, reputation: 0 } : person),
    personRelations: [...initial.personRelations.filter((relation) =>
      relation.fromPersonId !== 'jia-xu' || relation.toPersonId !== 'liu-biao'),
    { fromPersonId: 'jia-xu', toPersonId: 'liu-biao', favor: identityActionParams.recruit.favorThreshold - 1, trust: 50 }]
  };
  const failurePreview = getLiubiao196PersonActionPreview(candidate, 'recruit', 'jia-xu');
  const ineligiblePreview = getLiubiao196PersonActionPreview(candidate, 'recruit', 'wen-pin');
  assert.equal(failurePreview.available, true);
  assert.equal(failurePreview.result, 'failure');
  assert.equal(ineligiblePreview.available, false);
  const restore = renderWithLoadedState(candidate);
  try {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityPanel = inspectSelectedCity('襄阳');
    const validButton = within(cityPanel).getByRole('button', { name: '登用贾诩' }) as HTMLButtonElement;
    assert.equal(validButton.disabled, false, 'the player ruler can attempt an eligible foreign target');
    assert.match(cityPanel.textContent ?? '', /预计失败/);
    assert.equal((within(cityPanel).getByRole('button', { name: '登用文聘' }) as HTMLButtonElement).disabled, true);
    assert.ok((cityPanel.textContent ?? '').includes(ineligiblePreview.disabledReason!));
    fireEvent.click(validButton);
    assert.match(screen.getByLabelText('战报栏').textContent ?? '', /登用贾诩/);
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    const afterFailure = deserializeLiubiao196State(window.localStorage.getItem('sanguo-eu-liubiao196-slot-2')!);
    const cooldownPreview = getLiubiao196PersonActionPreview(afterFailure, 'recruit', 'jia-xu');
    const cooldownButton = within(cityPanel).getByRole('button', { name: '登用贾诩' }) as HTMLButtonElement;
    assert.equal(cooldownPreview.available, false);
    assert.equal(cooldownButton.disabled, true);
    assert.match(cityPanel.textContent ?? '', new RegExp(`冷却状态：剩余 ${cooldownPreview.cooldownRemaining} 日`));
    assert.ok((cityPanel.textContent ?? '').includes(cooldownPreview.disabledReason!));
  } finally { restore(); }
});

test('C-42 full-app gift shows shared-cost result, insufficient-inventory, and cooldown feedback', () => {
  cleanup();
  render(<Liubiao196 />);
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityPanel = inspectSelectedCity('襄阳');
  assert.match(cityPanel.textContent ?? '', /赠礼：目标好感 50 → 55 · 共同库存支付 100 金/);
  fireEvent.click(within(cityPanel).getByRole('button', { name: '赠礼蔡瑁' }));
  assert.match(screen.getByLabelText('战报栏').textContent ?? '', /赠礼/);
  const afterGiftButton = within(cityPanel).getByRole('button', { name: '赠礼蔡瑁' }) as HTMLButtonElement;
  assert.equal(afterGiftButton.disabled, true);
  assert.match(cityPanel.textContent ?? '', /冷却状态：剩余 \d+ 日/);
  cleanup();

  const initial = createLiubiao196State(42);
  const giftCost = getLiubiao196PersonActionPreview(initial, 'gift', 'cai-mao').costGold;
  const insufficient: Liubiao196State = {
    ...initial,
    factions: initial.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, gold: giftCost - 1 } } : faction)
  };
  const insufficientPreview = getLiubiao196PersonActionPreview(insufficient, 'gift', 'cai-mao');
  const restoreInsufficient = renderWithLoadedState(insufficient);
  try {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const panel = inspectSelectedCity('襄阳');
    const button = within(panel).getByRole('button', { name: '赠礼蔡瑁' }) as HTMLButtonElement;
    assert.equal(insufficientPreview.available, false);
    assert.equal(button.disabled, true);
    assert.ok((panel.textContent ?? '').includes(insufficientPreview.disabledReason!));
    assert.match(panel.textContent ?? '', /冷却状态：已就绪/);
    assert.match(panel.textContent ?? '', new RegExp(`共同库存支付 ${insufficientPreview.costGold} 金`));
  } finally { restoreInsufficient(); }

  const cooldown: Liubiao196State = {
    ...initial,
    personActionCooldowns: [{
      actorPersonId: initial.playerPersonId, targetPersonId: 'cai-mao', action: 'gift', lastUsedDate: { ...initial.date }
    }]
  };
  const giftCooldownPreview = getLiubiao196PersonActionPreview(cooldown, 'gift', 'cai-mao');
  const restoreCooldown = renderWithLoadedState(cooldown);
  try {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const panel = inspectSelectedCity('襄阳');
    const button = within(panel).getByRole('button', { name: '赠礼蔡瑁' }) as HTMLButtonElement;
    assert.equal(giftCooldownPreview.available, false);
    assert.equal(button.disabled, true);
    assert.match(panel.textContent ?? '', new RegExp(`冷却状态：剩余 ${giftCooldownPreview.cooldownRemaining} 日`));
    assert.ok((panel.textContent ?? '').includes(giftCooldownPreview.disabledReason!));
  } finally { restoreCooldown(); }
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

test('C-58 full-app target list displays authoritative favor, recruitment reputation threshold, and cooldown status', () => {
  const initial = createLiubiao196State(58);
  const target = initial.persons.find((person) => person.id === 'jia-xu')!;
  const fixture: Liubiao196State = {
    ...initial,
    persons: initial.persons.map((person) => person.id === target.id ? { ...person, cityId: 'xiangyang' } : person),
    personRelations: [...initial.personRelations.filter((relation) =>
      relation.fromPersonId !== 'jia-xu' || relation.toPersonId !== initial.playerPersonId),
    { fromPersonId: 'jia-xu', toPersonId: initial.playerPersonId, favor: 43, trust: 50 }],
    personActionCooldowns: (['recruit', 'gift'] as const).map((action) => ({
      actorPersonId: initial.playerPersonId, targetPersonId: 'jia-xu', action, lastUsedDate: { ...initial.date }
    }))
  };
  const recruitPreview = getLiubiao196PersonActionPreview(fixture, 'recruit', 'jia-xu');
  const giftPreview = getLiubiao196PersonActionPreview(fixture, 'gift', 'jia-xu');
  assert.notEqual(recruitPreview.reputationThreshold, null);
  const restore = renderWithLoadedState(fixture);
  try {
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const panel = inspectSelectedCity('襄阳');
    const text = panel.textContent ?? '';
    assert.ok(text.includes(`目标好感 ${recruitPreview.favor}`));
    assert.ok(text.includes(`名望门槛 ${recruitPreview.reputationThreshold}`));
    assert.ok(text.includes(`冷却状态：剩余 ${recruitPreview.cooldownRemaining} 日`));
    assert.ok(text.includes(`冷却状态：剩余 ${giftPreview.cooldownRemaining} 日`));
    assert.equal((within(panel).getByRole('button', { name: '登用贾诩' }) as HTMLButtonElement).disabled, true);
    assert.equal((within(panel).getByRole('button', { name: '赠礼贾诩' }) as HTMLButtonElement).disabled, true);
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
      cities: initial.cities.map((city) => city.ownerFactionId === 'liu-biao'
        ? { ...city, ownerFactionId: 'cao-cao', population: city.id === 'xiangyang' ? city.population + 50000 : city.population }
        : city)
    };
    const elapsed = Array.from({ length: 32 }).reduce<ReturnType<typeof createLiubiao196State>>(
      (state) => applyLiubiao196Command(state, { type: 'advance-day' }), outOfSight
    );
    const saved = { ...elapsed, notifications: [] };
    const report = saved.intelligenceReports.find((item) => item.observerFactionId === 'liu-biao' && item.cityId === 'xiangyang')!;
    const currentPopulation = saved.cities.find((city) => city.id === 'xiangyang')!.population.toLocaleString();
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', serializeLiubiao196State(saved));
    render(<Liubiao196 />);

    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    fireEvent.click(screen.getByText('存档', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityPanel = inspectSelectedCity('襄阳');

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

test('allows the player character to marry an eligible person from the city panel', () => {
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
    const initial = createLiubiao196State(58);
    const concubine = {
      ...initial.persons.find((person) => person.id === 'cai-lady')!,
      id: 'test-concubine', name: '测试人物', birthYear: 171, spouseId: null, concubineIds: [], politicalBlocId: null
    };
    const eligible = {
      ...initial,
      persons: [...initial.persons.map((person) => ['liu-biao', 'cai-lady'].includes(person.id) ? { ...person, spouseId: null }
        : person.id === 'liu-cong' ? { ...person, birthYear: 185 } : person), concubine],
      personRelations: [
        { fromPersonId: 'cai-lady', toPersonId: 'liu-biao', favor: 60, trust: 50 },
        { fromPersonId: 'test-concubine', toPersonId: 'liu-biao', favor: 60, trust: 50 }
      ],
      familyHistory: initial.familyHistory.map((relation) => ({ ...relation, endedDate: { year: 195, month: 12, day: 31 } }))
    };
    window.localStorage.setItem('sanguo-eu-liubiao196-slot-1', serializeLiubiao196State(eligible));
    render(<Liubiao196 />);
    fireEvent.click(screen.getByText('存档'));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityPanel = inspectSelectedCity('襄阳');
    fireEvent.change(within(cityPanel).getByRole('combobox', { name: '正式婚配对象' }), { target: { value: 'cai-lady' } });
    fireEvent.click(within(cityPanel).getByRole('button', { name: '确认婚配' }));

    assert.equal(within(cityPanel).queryByRole('button', { name: '确认婚配' }), null);
    fireEvent.click(within(cityPanel).getByRole('button', { name: '纳为妾室' }));
    assert.ok(within(cityPanel).getByText(/妾室：测试人物/));
    fireEvent.click(within(cityPanel).getByRole('button', { name: '收为养子女' }));
    assert.ok(within(cityPanel).getByText('暂无符合条件的收养对象。'));
    assert.ok(within(cityPanel).getByText('刘琮'));
    assert.match(cityPanel.textContent ?? '', /养子女/);
    fireEvent.change(within(cityPanel).getByRole('combobox', { name: '教育重点' }), { target: { value: 'strategy' } });
    fireEvent.click(within(cityPanel).getByRole('button', { name: '设定重点' }));
    assert.match(cityPanel.textContent ?? '', /谋略/);
    assert.ok(within(cityPanel).getByText('收养', { exact: true }));
  } finally {
    cleanup();
    if (previousStorage) Object.defineProperty(window, 'localStorage', previousStorage);
    else Reflect.deleteProperty(window, 'localStorage');
  }
});

test('opens standalone commands and switches owned cities without opening their details', () => {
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
  fireEvent.click(commands.getByRole('button', { name: '人物' }));
  assert.ok(screen.getByRole('dialog', { name: '襄阳城市详情' }));
  assert.ok(screen.getByText('人物详情与家庭'));
  cleanup();
});

test('requires explicit target confirmation for standalone military commands and cancels drafts safely', () => {
  cleanup();
  render(<Liubiao196 />);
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
  cleanup();
});

test('supports keyboard shortcuts, right-click step-back, hover previews, and explicit feedback', () => {
  cleanup();
  const { container } = render(<Liubiao196 />);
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
    cleanup();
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
  fireEvent.change(within(modal).getByRole('spinbutton', { name: '马军占比' }), { target: { value: '100' } });
  assert.match(xiangyang.textContent ?? '', /黄金可供 400 人 · 粮草可供 800 人/);
  assert.match(xiangyang.textContent ?? '', /本城最多可征 400 人/);
  assert.equal(slider.max, '400');
  assert.match(xiangyang.textContent ?? '', /本城预计消耗：黄金 360 · 粮草 360/);
  fireEvent.change(within(modal).getByRole('spinbutton', { name: '马军占比' }), { target: { value: '50' } });
  assert.match(xiangyang.textContent ?? '', /本城最多可征 600 人/);
  assert.match(xiangyang.textContent ?? '', /本城预计消耗：黄金 240 · 粮草 240/);
  fireEvent.change(slider, { target: { value: '600' } });
  fireEvent.change(within(modal).getByRole('spinbutton', { name: '马军占比' }), { target: { value: '100' } });
  assert.equal(slider.value, '400');
  assert.equal(slider.max, '400');
  assert.equal(confirm.disabled, false);
  assert.ok(within(modal).getByText('征兵后国库：黄金 0 · 粮草 1,200'));
  cleanup();
});

test('caps single-city recruitment sliders at the shared budget and preserves the other troop count', () => {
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
  cleanup();
  render(<Liubiao196 />);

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
  assert.match(wancheng.getAttribute('aria-description') ?? '', /3日行军 · 粮草至少 1800/);
  fireEvent.click(wancheng);
  assert.ok(screen.getByRole('dialog', { name: '宛城城市详情' }));
  fireEvent.click(screen.getByText('存档', { exact: true }));
  assert.ok(screen.getByRole('button', { name: '保存槽位 1' }));
  assert.ok(screen.getByRole('button', { name: '读取槽位 3' }));
  cleanup();
});

test('displays a marching army and updates its map position as days advance', async () => {
  cleanup();
  const { container } = render(<Liubiao196 />);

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
  assert.ok(within(report).getByText('进攻方胜利，城池易主'));
  assert.ok(within(report).getByRole('heading', { name: '进攻方 · 刘表' }));
  assert.ok(within(report).getByRole('heading', { name: '守城方 · 张绣' }));
  assert.ok(within(report).getByText('990'));
  assert.ok(within(report).getByText('730'));
  assert.match(report.textContent ?? '', /固定 \/ 可调守军损失/);
  assert.match(report.textContent ?? '', /战后剩余/);
  assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
  fireEvent.click(within(battleNotice).getByRole('button', { name: '确认' }));
  assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
  assert.equal(screen.getByRole('button', { name: '3×' }).getAttribute('aria-pressed'), 'true');
  cleanup();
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
    let preparedState = eventState;
    for (let seed = 1; seed <= 1000; seed += 1) {
      const candidate = applyLiubiao196Command({ ...eventState, seed, rngState: seed }, { type: 'advance-day' });
      if (candidate.notifications.some((notification) => notification.eventChoices)) {
        preparedState = candidate;
        break;
      }
    }
    const pendingNotification = preparedState.notifications.find((notification) => notification.eventChoices)!;
    assert.ok(pendingNotification.eventChoices);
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
  { name: 'food', city: '江陵', hint: /行军预计\d+日，缺少粮草\d+/ },
  { name: 'unknown', city: '成都', hint: /情报不足，无法判定出征目标/ },
  { name: 'expired', city: '长沙', hint: /情报不足，无法判定出征目标/ }
]) {
  test(`Jiangling target feedback ${scenario.name} is explicit, read-only and does not expose hidden state`, () => {
    let visibleFeedback: string | undefined;
    for (const hiddenVariant of [false, true]) {
      cleanup();
      const initial = createJianglingSelectionState();
      const minimumFood = getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', 'jiangling', 600);
      const roadDays = liubiao196Roads.find(([from, to]: readonly [string, string, number]) => from === 'xiangyang' && to === 'jiangling' || from === 'jiangling' && to === 'xiangyang')![2];
      const state: Liubiao196State = {
        ...initial,
        factions: initial.factions.map((faction) => scenario.name === 'food' && faction.id === 'liu-biao'
          ? { ...faction, resources: { ...faction.resources, food: minimumFood - 1 } } : faction),
        intelligenceReports: initial.intelligenceReports.map((report) => scenario.name === 'expired' && report.cityId === 'changsha'
          ? { ...report, observedDate: { year: 195, month: 11, day: 30 } } : report),
        // Change only unobserved ground truth, never to manufacture occupation.
        cities: initial.cities.map((city) => hiddenVariant && (
          scenario.name === 'unknown' && city.id === 'chengdu' || scenario.name === 'expired' && city.id === 'changsha'
        ) ? { ...city, ownerFactionId: 'yuan-shao', population: 987654, fixedGarrison: 765432 } : city)
      };
      const restore = installLiubiao196Save({ infantry: 600, cavalry: 0, navy: 0 }, state);
      try {
        const { container } = render(<Liubiao196 />);
        const military = loadLiubiao196SlotOneAndOpenMilitary('campaign');
        if (scenario.name === 'food') fireEvent.change(military.getByLabelText('粮草'), { target: { value: String(minimumFood - 2) } });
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
            const tooltip = `行军预计${roadDays}日，缺少粮草${minimumFood - playerFood}`;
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

test('Jiangling target does not show faction shortage when only draft food is low', () => {
  cleanup();
  const initial = createJianglingSelectionState();
  const minimumFood = getLiubiao196CampaignFoodRequirement(initial, 'xiangyang', 'jiangling', 600);
  const state: Liubiao196State = {
    ...initial,
    factions: initial.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, food: minimumFood } } : faction)
  };
  const restore = installLiubiao196Save({ infantry: 600, cavalry: 0, navy: 0 }, state);
  try {
    const { container } = render(<Liubiao196 />);
    const military = loadLiubiao196SlotOneAndOpenMilitary('campaign');
    fireEvent.change(military.getByLabelText('粮草'), { target: { value: String(minimumFood - 2) } });
    fireEvent.click(military.getByRole('button', { name: '编组并选择地图目标' }));
    const target = within(screen.getByRole('region', { name: '天下九州战略地图' })).getByRole('button', { name: '江陵' });
    assert.equal((target as HTMLButtonElement).disabled, false);
    fireEvent.pointerEnter(target);
    const card = container.querySelector('.map-hover-card')!;
    assert.ok(card);
    assert.doesNotMatch(card.textContent ?? '', /行军预计.*缺少粮草/);
  } finally { restore(); }
});

for (const confirmation of ['button', 'same-city'] as const) {
  test(`Jiangling actual occupation UI selects and submits via ${confirmation}`, () => {
    cleanup();
    const state = createJianglingSelectionState();
    const restore = installLiubiao196Save({ infantry: 600, cavalry: 0, navy: 0 }, state);
    try {
      render(<Liubiao196 />);
      const military = loadLiubiao196SlotOneAndOpenMilitary('campaign');
      fireEvent.change(military.getByLabelText('粮草'), { target: { value: '1200' } });
      fireEvent.click(military.getByRole('button', { name: '编组并选择地图目标' }));
      const target = within(screen.getByRole('region', { name: '天下九州战略地图' })).getByRole('button', { name: '江陵' });
      assert.equal((target as HTMLButtonElement).disabled, false);
      assert.match(target.getAttribute('aria-description') ?? '', /2日行军 · 粮草至少 1200/);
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
      assert.equal(after.campaigns[0]!.targetCityId, 'jiangling');
      assert.equal(after.campaigns[0]!.food, 1200);
      assert.equal(after.cities.find((city) => city.id === 'xiangyang')!.movableGarrison.infantry, 0);
      assert.equal(after.factions.find((faction) => faction.id === 'liu-biao')!.resources.food, 600);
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

test('TC-9 出征编组超额提交按兵种分别说明具体库存上限并拒绝', () => {
  cleanup();
  const restore = installLiubiao196Save({ infantry: 400, cavalry: 120, navy: 0 });
  try {
    render(<Liubiao196 />);
    const dialog = loadLiubiao196SlotOneAndOpenMilitary('campaign');
    const container = screen.getByRole('dialog', { name: '襄阳军事' });
    const cavalry = container.querySelector('input[name="cavalry"]') as HTMLInputElement;
    const food = container.querySelector('input[name="food"]') as HTMLInputElement;
    const form = container.querySelector('form.panel-form') as HTMLFormElement;
    fireEvent.change(cavalry, { target: { value: '121' } });
    fireEvent.change(food, { target: { value: '1' } });
    // 直接派发 submit 以绕过原生 max 约束校验，验证 JS 层「按兵种分别说明具体库存上限」的拒绝路径。
    fireEvent.submit(form);
    assert.match(container.textContent ?? '', /出征编组必须按兵种分别不超过本城可调守军：步军 400、马军 120、水军 0/);
    assert.equal(screen.queryByTestId('campaign-army-marker'), null);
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

test('训练守军无权限身份可查看原因但不能提交', () => {
  cleanup();
  const restore = installTrainingSave({ playerPersonId: 'cai-lady' });
  try {
    render(<Liubiao196 />);
    const form = trainingForm(openTrainingFromCityDetailsMilitaryShortcut());
    assert.match(form.textContent ?? '', /当前身份无权发起训练/);
    assert.equal((within(form).getByRole('button', { name: '确认训练' }) as HTMLButtonElement).disabled, true);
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
    assert.match(within(form).getByText(/当前等级的实际下月收入预览/).textContent ?? '', /预计金 21 \/ 月 · 粮 12 \/ 月/);
    assert.match(within(form).getByText(/本次若成功升级的假设下月收入/).textContent ?? '', /预计金 21 \/ 月 · 粮 13 \/ 月/);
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

test('C-27/C-30 安民表单逐情形给出禁用原因，任一资源不足均阻止提交', () => {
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
    { label: 'player permission', state: playerPermissionState, reason: /玩家权限不足/ },
    { label: 'no qualified officer', state: { ...base, persons: base.persons.map((person) => person.factionId === 'liu-biao' && person.cityId === 'xiangyang' ? { ...person, health: 'severe' as const } : person) }, reason: /无合格执行者.*未被俘.*未在途调动或出征/ }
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
      if (scenario.label === 'player permission') {
        fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
        const details = inspectSelectedCity('襄阳');
        fireEvent.click(within(details).getByRole('button', { name: '安民' }));
        form = screen.getByRole('form', { name: '安民表单' });
      } else {
        form = openCivicFromResidentBar('安民');
      }
      const reason = within(form).getByText(scenario.reason, { selector: 'p.disabled-reason[role="status"]' });
      const confirm = within(form).getByRole('button', { name: '确认安民' });
      assert.match(reason.textContent ?? '', scenario.reason, scenario.label);
      assert.equal((confirm as HTMLButtonElement).disabled, true, scenario.label);
      assert.equal(confirm.getAttribute('aria-describedby'), reason.getAttribute('id'), scenario.label);
    } finally { restore(); }
  }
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
        '当前等级的实际下月收入预览：预计金 20 / 月 · 粮 12 / 月（下月月初结算，本次操作当天不结算收入）');
      const afterGold = kind === 'commerce' ? 21 : 20;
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
        const gold = kind === 'commerce' ? 12 + level : 20;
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
  const marching: Liubiao196State = {
    ...initial,
    campaigns: [{
      id: 'scale-ui-persons', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: null, infantry: 1000, cavalry: 0, navy: 0,
      food: 0, remainingDays: 1, trainingAtLaunch: 50
    }]
  };
  const settled = applyLiubiao196Command(marching, { type: 'advance-day' });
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
    food: 1800, remainingDays: 1, trainingAtLaunch: 50, ...overrides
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

test('召回 TC-11 UI：玩家非君主时召回入口禁用并说明「仅君主可召回」', () => {
  cleanup();
  const initial = createLiubiao196State(196);
  const state: Liubiao196State = {
    ...initial,
    playerPersonId: 'cai-mao',
    // 非君主玩家须用「以功立名」野心，并把刘表的君主野心补入 rulerAmbitions（初始状态里它放在 ambition 中），否则存档加载校验拒绝。
    ambition: { id: 'earn-merit', title: '以功立名', status: 'active', completedDate: null },
    rulerAmbitions: [...initial.rulerAmbitions, initial.ambition as Liubiao196State['rulerAmbitions'][number]],
    campaigns: [makeUiCampaign('ui-recall-non-ruler')]
  };
  const restore = installLiubiao196Save({ infantry: 0, cavalry: 0, navy: 0 }, state);
  try {
    render(<Liubiao196 />);
    loadRecallState();
    const button = screen.getByRole('button', { name: '召回出征ui-recall-non-ruler' }) as HTMLButtonElement;
    assert.equal(button.disabled, true);
    assert.match(button.title, /仅君主可召回/);
  } finally { restore(); }
});

// ===== Gap 21.05 §5.1 战死 UI：TC-11（新增用例不使用 exact，沿用 G1 基线约束）=====

test('战死 TC-11 UI：既有战报modal与战报栏呈现全军覆没战死、战后剩余0人与战死日志', () => {
  cleanup();
  const initial = createLiubiao196State(196);
  const state: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 30 },
    campaigns: [{
      id: 'ui-battle-death', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1, cavalry: 0, navy: 0,
      food: 1, remainingDays: 1, trainingAtLaunch: 50
    }],
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, fort: 0, fixedGarrison: 500, movableGarrison: { infantry: 100, cavalry: 0, navy: 0 }, training: 50 }
      : city)
  };
  const settled = applyLiubiao196Command(state, { type: 'advance-day' });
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
  const state: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 30 },
    campaigns: [{
      id: 'ui-evacuation', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1000, cavalry: 0, navy: 0,
      food: 1000, remainingDays: 1, trainingAtLaunch: 50
    }],
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, fort: 0, fixedGarrison: 500, movableGarrison: { infantry: 100, cavalry: 0, navy: 0 }, training: 50 }
      : city.id === 'xinye' ? { ...city, ownerFactionId: 'zhang-xiu' } : city)
  };
  const settled = applyLiubiao196Command(state, { type: 'advance-day' });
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
  const state: Liubiao196State = {
    ...initial,
    date: { year: 196, month: 1, day: 30 },
    campaigns: [{
      id: 'ui-captive', factionId: 'liu-biao', fromCityId: 'xiangyang', targetCityId: 'wancheng',
      commanderId: 'liu-biao', deputyId: 'cai-mao', infantry: 1000, cavalry: 0, navy: 0,
      food: 1000, remainingDays: 1, trainingAtLaunch: 50
    }],
    cities: initial.cities.map((city) => city.id === 'wancheng'
      ? { ...city, fort: 0, fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 }, training: 50 }
      : city.id === 'xinye' ? { ...city, ownerFactionId: 'zhang-xiu' } : city),
    persons: initial.persons.map((person) => person.id === 'zhang-xiu' ? { ...person, office: 'administrator' } : person),
    factions: initial.factions.map((faction) => faction.id === 'zhang-xiu' ? { ...faction, resources: { gold: 0, food: 0 } } : faction)
  };
  const settled = applyLiubiao196Command(state, { type: 'advance-day' });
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
    const params = liubiao196FortifyParams;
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

test('修筑城防 UI 禁用原因：满级/冷却/金不足/粮不足/无合格执行者/无权限均禁用并写明原因（含未被俘）', () => {
  const scenarios: readonly { label: string; overrides: FortifyUiOverrides; reason: RegExp }[] = [
    { label: 'fort capped', overrides: { fort: 100 }, reason: /城防已达上限 100，无法继续修筑/ },
    { label: 'cooldown', overrides: { cooldown: true }, reason: /修筑冷却未满：还需 30 日（本项 30 日冷却）/ },
    { label: 'gold shortage', overrides: { gold: 149 }, reason: /资源不足：需黄金 150、粮草 100/ },
    { label: 'food shortage', overrides: { food: 99 }, reason: /资源不足：需黄金 150、粮草 100/ },
    { label: 'no eligible officer', overrides: { noOfficer: true }, reason: /无合格执行者：需要驻城的太守或本势力君主，且存活、成年、健康、未被俘、未在途或执行任务。/ },
    { label: 'player permission', overrides: { playerPersonId: 'cai-lady' }, reason: /无修筑权限：玩家须为君主或该城合格太守/ }
  ];
  for (const scenario of scenarios) {
    cleanup();
    const restore = installFortifySave(scenario.overrides);
    try {
      render(<Liubiao196 />);
      let form: HTMLElement;
      if (scenario.label === 'player permission') {
        fireEvent.click(screen.getByRole('button', { name: '暂停' }));
        fireEvent.click(screen.getByText('存档'));
        fireEvent.click(screen.getByRole('button', { name: '读取槽位 1' }));
        fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
        const cityPanel = inspectSelectedCity('襄阳');
        fireEvent.click(within(cityPanel).getByRole('button', { name: '修筑城防' }));
        form = screen.getByRole('form', { name: '修筑城防表单' });
      } else {
        form = openFortifyFromSlotOne();
      }
      assert.match(form.textContent ?? '', scenario.reason, scenario.label);
      assert.equal((within(form).getByRole('button', { name: '确认修筑城防' }) as HTMLButtonElement).disabled, true, scenario.label);
    } finally { restore(); }
  }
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
        fort: liubiao196FortifyParams.maxFort, welfare: liubiao196CivicParams.minWelfare,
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

test('C-16 full application military advice never chooses captive disposal or pays ransom without player submission', () => {
  cleanup();
  const initial = createLiubiao196State(616);
  const player = initial.persons.find((person) => person.id === initial.playerPersonId)!;
  const ransomAmount = liubiao196PayRansomAmount(player.charisma);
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
      ? { ...faction, resources: { ...faction.resources, gold: ransomAmount + 50000 } }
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
  assert.equal(recommendations[0]!.actionId, 'A-MIL-005');
  assert.deepEqual(recommendations[0]!.command, { type: 'pay-ransom' });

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
    assert.match(adviserEntries[0]!.textContent ?? '', /A-MIL-005/);
    assert.ok([...adviserEntries[0]!.querySelectorAll('code')]
      .some((node) => node.textContent === JSON.stringify({ type: 'pay-ransom' })));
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
    const payButton = within(playerEntry).getByRole<HTMLButtonElement>('button', { name: /缴纳赎金/ });
    assert.equal(payButton.disabled, false);

    fireEvent.click(payButton);
    const afterExplicitPayment = saveToSlot(3);
    assert.equal(afterExplicitPayment.persons.find((person) => person.id === 'liu-biao')!.captive, null);
    assert.equal(afterExplicitPayment.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold,
      fixture.factions.find((faction) => faction.id === 'liu-biao')!.resources.gold - ransomAmount);
    assert.notEqual(afterExplicitPayment.persons.find((person) => person.id === 'jia-xu')!.captive, null);

    const jiaAfterPayment = [...cityPanel.querySelectorAll<HTMLLIElement>('.city-officer-list > li')]
      .find((entry) => entry.textContent?.includes('贾诩'))!;
    fireEvent.click(within(jiaAfterPayment).getByRole<HTMLButtonElement>('button', { name: '登用' }));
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

// 21.06 NPC 俘玩家缴纳赎金最小 UI（TC-22 / U11）：金额/库存/届满日期全部由模拟侧权威预览派生，
// 库存不足禁用并说明原因；经既有 dispatch 路径提交；新增用例不用 exact，E2E 路径不稳定如实不适用。
test('缴纳赎金 UI TC-22：被俘条目按钮与 charisma×20 派生预览、库存不足禁用说明原因（无 exact）', () => {
  const initial = createLiubiao196State(196);
  const amount = liubiao196PayRansomAmount(70);
  assert.equal(amount, 1400);
  const makeState = (gold: number): Liubiao196State => ({
    ...initial,
    date: { year: 196, month: 1, day: 30 },
    campaigns: [],
    notifications: [{
      id: 'captive-liu-biao-196-1-1', kind: 'person-event',
      title: '刘表被俘，需要缴纳赎金或等待处置。', pause: true, personId: 'liu-biao'
    }],
    persons: initial.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, charisma: 70, captive: { byFactionId: 'cao-cao', cityId: 'xiangyang', sinceDate: { year: 196, month: 1, day: 1 } } }
      : person),
    factions: initial.factions.map((faction) => faction.id === 'liu-biao'
      ? { ...faction, resources: { ...faction.resources, gold } } : faction)
  });
  const openCaptiveEntry = (gold: number) => {
    const restore = installLiubiao196Save({ infantry: 1000, cavalry: 0, navy: 0 }, makeState(gold));
    render(<Liubiao196 />);
    loadRecallState();
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
    return { restore, panel: screen.getByRole('dialog', { name: '襄阳城市详情' }) };
  };
  {
    const { restore, panel } = openCaptiveEntry(amount + 100);
    try {
      assert.match(panel.textContent ?? '', new RegExp(`缴纳赎金 ${amount.toLocaleString()} 金`));
      assert.match(panel.textContent ?? '', /曹操俘获/);
      assert.match(panel.textContent ?? '', /原势力刘表支付，现有 1,500 金/);
      assert.match(panel.textContent ?? '', /届满 196年1月31日/);
      const button = within(panel).getByRole('button', { name: /缴纳赎金/ }) as HTMLButtonElement;
      assert.equal(button.disabled, false);
      fireEvent.click(button);
      assert.match(screen.getByLabelText('战报栏').textContent ?? '', /缴纳赎金/);
      assert.equal(within(panel).queryByRole('button', { name: /缴纳赎金/ }), null);
    } finally { restore(); }
  }
  cleanup();
  {
    const { restore, panel } = openCaptiveEntry(amount - 1);
    try {
      assert.match(panel.textContent ?? '', new RegExp(`缴纳赎金 ${amount.toLocaleString()} 金`));
      assert.match(panel.textContent ?? '', /需 1,400 金，现有 1,399/);
      assert.equal((within(panel).getByRole('button', { name: /缴纳赎金/ }) as HTMLButtonElement).disabled, true);
    } finally { restore(); }
  }
  cleanup();
  // E2E：既有路径无法稳定构造「NPC 俘玩家且未届满」的可交互浏览器场景，本轮 Not applicable，不伪造证据。
});

// ===== 21.13/21.14 身份推导 + 仕官/下野最小 UI（TC-21–TC-23，新增用例不用 exact）=====
type UiIdentityOptions = { favor?: number; reputation?: number; lordId?: string | null; inCampaign?: boolean };
function makeUiIdentityState(role: 'ronin' | 'officer', options: UiIdentityOptions = {}): Liubiao196State {
  const initial = createLiubiao196State(196);
  const lordId = options.lordId === undefined ? 'cai-mao' : options.lordId;
  const favorFrom = lordId ?? 'cai-mao';
  const relations = options.favor === undefined ? initial.personRelations
    : initial.personRelations.filter((relation) => !(relation.fromPersonId === favorFrom && relation.toPersonId === 'liu-biao'))
      .concat({ fromPersonId: favorFrom, toPersonId: 'liu-biao', favor: options.favor, trust: 70 });
  const rulerAmbitions = lordId === null || initial.rulerAmbitions.some((item) => item.holderPersonId === lordId)
    ? initial.rulerAmbitions
    : [...initial.rulerAmbitions, {
      holderPersonId: lordId, id: 'AMB-L-03' as const, title: '广积粮草', generatedIdentity: 'ruler' as const,
      generatedDate: { ...initial.date }, chain: 1, targetRegion: null, targetValue: 100,
      status: 'active' as const, completedDate: null
    }];
  const raw: Liubiao196State = {
    ...initial,
    rulerPersonId: role === 'ronin' ? null : initial.rulerPersonId,
    ambition: role === 'ronin'
      ? { id: 'earn-merit', title: '以功立名', status: 'active', completedDate: null }
      : initial.ambition,
    factions: initial.factions.map((faction) => faction.id === 'liu-biao' ? { ...faction, rulerPersonId: lordId } : faction),
    persons: initial.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, factionId: role === 'ronin' ? null : person.factionId,
          office: role === 'ronin' ? 'none' as const : 'administrator' as const,
          reputation: options.reputation ?? person.reputation }
      : person),
    personRelations: relations,
    rulerAmbitions,
    campaigns: options.inCampaign ? [makeUiCampaign('ui-identity-campaign')] : []
  };
  // 浪人玩家改由「人物所在城」观测，借临时通知的 acknowledge 走统一包装刷新情报快照。
  const withNotice: Liubiao196State = {
    ...raw,
    notifications: [...raw.notifications, { id: '__ui_identity_refresh__', kind: 'event', title: '临时', pause: false }]
  };
  return applyLiubiao196Command(withNotice, { type: 'acknowledge-notification', notificationId: '__ui_identity_refresh__' });
}
function openIdentityPanel(state: Liubiao196State) {
  const restore = installLiubiao196Save({ infantry: 1000, cavalry: 0, navy: 0 }, state);
  render(<Liubiao196 />);
  loadRecallState();
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
  fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
  return { restore, panel: screen.getByRole('dialog', { name: '襄阳城市详情' }) };
}

test('身份 UI TC-21：浪人见仕官、武将见下野、君主无身份按钮，NPC 不出现按钮（无 exact）', () => {
  const cases: readonly [Liubiao196State, '仕官' | '下野' | null][] = [
    [makeUiIdentityState('ronin'), '仕官'],
    [makeUiIdentityState('officer'), '下野'],
    [createLiubiao196State(196), null]
  ];
  for (const [state, expected] of cases) {
    const { restore, panel } = openIdentityPanel(state);
    try {
      assert.ok(panel.querySelectorAll('.city-officer-list li').length > 1);
      const identityButtons = within(panel).queryAllByRole('button')
        .filter((button) => button.textContent === '仕官' || button.textContent === '下野');
      assert.equal(identityButtons.length, expected === null ? 0 : 1);
      if (expected !== null) assert.equal(identityButtons[0]!.textContent, expected);
      assert.equal([...panel.querySelectorAll('button')].some((button) => button.textContent === '身份转换'), false);
    } finally { restore(); cleanup(); }
  }
});

test('身份 UI TC-22：仕官预览数值取自权威 helper、可用时点击生效、阈值不足禁用（无 exact）', () => {
  const successState = makeUiIdentityState('ronin', { favor: 49, reputation: 200 });
  const preview = getLiubiao196ServePreview(successState);
  assert.equal(preview.available, true);
  {
    const { restore, panel } = openIdentityPanel(successState);
    try {
      assert.match(panel.textContent ?? '', new RegExp(`君主好感 ${preview.currentFavor} / ${preview.favorThreshold}`));
      assert.match(panel.textContent ?? '', new RegExp(`名望 ${preview.reputation} / ${preview.reputationThreshold}`));
      assert.match(panel.textContent ?? '', new RegExp(`忠诚 ${preview.loyalty}`));
      const button = within(panel).getByRole('button', { name: '仕官' }) as HTMLButtonElement;
      assert.equal(button.disabled, false);
      fireEvent.click(button);
      assert.match(screen.getByLabelText('战报栏').textContent ?? '', /仕官/);
    } finally { restore(); }
  }
  cleanup();
  const failState = makeUiIdentityState('ronin', { favor: 49, reputation: 199 });
  const failPreview = getLiubiao196ServePreview(failState);
  assert.equal(failPreview.available, false);
  assert.equal(failPreview.disabledReason, 'threshold-not-met');
  const { restore, panel } = openIdentityPanel(failState);
  try {
    assert.match(panel.textContent ?? '', /君主好感不足 50 且名望不足 200/);
    assert.equal((within(panel).getByRole('button', { name: '仕官' }) as HTMLButtonElement).disabled, true);
  } finally { restore(); }
});

test('身份 UI TC-23：下野预览 60→30 / 100→80、驻地不变；在途禁用原因来自权威预览（无 exact）', () => {
  const okState = makeUiIdentityState('officer', { favor: 60, reputation: 100 });
  const preview = getLiubiao196RetirePreview(okState);
  assert.equal(preview.available, true);
  {
    const { restore, panel } = openIdentityPanel(okState);
    try {
      assert.match(panel.textContent ?? '', /原君主好感 60 → 30/);
      assert.match(panel.textContent ?? '', /名望 100 → 80/);
      assert.match(panel.textContent ?? '', /驻地不变/);
      const button = within(panel).getByRole('button', { name: '下野' }) as HTMLButtonElement;
      assert.equal(button.disabled, false);
      fireEvent.click(button);
      assert.match(screen.getByLabelText('战报栏').textContent ?? '', /下野/);
    } finally { restore(); }
  }
  cleanup();
  const transitState = makeUiIdentityState('officer', { inCampaign: true });
  const transitPreview = getLiubiao196RetirePreview(transitState);
  assert.equal(transitPreview.available, false);
  assert.equal(transitPreview.disabledReason, 'campaign-reference');
  const { restore, panel } = openIdentityPanel(transitState);
  try {
    assert.match(panel.textContent ?? '', new RegExp(transitPreview.disabledMessage!));
    assert.equal((within(panel).getByRole('button', { name: '下野' }) as HTMLButtonElement).disabled, true);
  } finally { restore(); }
});

// ===== 21.15 起兵/自立最小 UI（TC-21–TC-23，新增用例不用 exact）=====
type UiPoliticalOptions = {
  reputation?: number; favor?: number; mobilized?: number; tension?: boolean;
  campaignTarget?: string; onlyOneCity?: boolean; doctrine?: 'wangdao' | 'badao' | 'wodao' | 'local';
};
function makeUiPoliticalState(role: 'ronin' | 'officer', options: UiPoliticalOptions = {}): Liubiao196State {
  const initial = createLiubiao196State(196);
  const playerId = initial.playerPersonId;
  const cityId = 'xiangyang';
  const lordId = 'cai-mao';
  const tension = options.tension !== false;
  const rulerAmbitions = initial.rulerAmbitions.some((item) => item.holderPersonId === lordId)
    ? initial.rulerAmbitions
    : [...initial.rulerAmbitions, {
      holderPersonId: lordId, id: 'AMB-L-03' as const, title: '广积粮草', generatedIdentity: 'ruler' as const,
      generatedDate: { ...initial.date }, chain: 1, targetRegion: null, targetValue: 100,
      status: 'active' as const, completedDate: null
    }];
  let cities = initial.cities.map((city) => city.id === cityId
    ? { ...city, mobilizedPopulationPercent: options.mobilized ?? 20 } : city);
  if (options.onlyOneCity) cities = cities.map((city) => city.ownerFactionId === 'liu-biao' && city.id !== cityId
    ? { ...city, ownerFactionId: 'huang-zu' } : city);
  const factions = initial.factions.map((faction) => faction.id === 'liu-biao'
    ? { ...faction, rulerPersonId: lordId, doctrine: options.doctrine ?? faction.doctrine } : faction);
  const persons = initial.persons.map((person) => person.id === playerId ? {
    ...person,
    factionId: role === 'ronin' ? null : person.factionId,
    office: role === 'ronin' ? 'none' as const : 'administrator' as const,
    reputation: options.reputation ?? person.reputation
  } : person);
  const personRelations = options.favor === undefined ? initial.personRelations
    : initial.personRelations.filter((relation) => !(relation.fromPersonId === lordId && relation.toPersonId === playerId))
      .concat({ fromPersonId: lordId, toPersonId: playerId, favor: options.favor, trust: 70 });
  const campaigns = options.campaignTarget ? [{
    id: 'ui-political-campaign', factionId: 'zhang-xiu', fromCityId: 'wancheng', targetCityId: options.campaignTarget,
    commanderId: 'zhang-xiu', deputyId: null, infantry: 100, cavalry: 0, navy: 0, food: 100,
    remainingDays: 3, trainingAtLaunch: 50
  }] : initial.campaigns;
  const xiangyang = initial.cities.find((item) => item.id === cityId)!;
  const raw: Liubiao196State = {
    ...initial,
    rulerPersonId: playerId,
    ambition: initial.ambition,
    rulerAmbitions,
    historicalEvent: tension
      ? { ...initial.historicalEvent, status: 'active', checkedDate: { year: 196, month: 2, day: 1 }, endsDate: { year: 197, month: 2, day: 1 } }
      : initial.historicalEvent,
    cities, factions, persons, personRelations, campaigns,
    // 顶层君主镜像为玩家时，刷新不会自动生成玩家个人视角报告；显式补一条当日 person-location 报告。
    intelligenceReports: [{
      observerFactionId: null, observerPersonId: playerId, cityId, observedDate: { ...initial.date },
      source: 'person-location', ownerFactionName: '刘表', population: xiangyang.population,
      land: xiangyang.land, fort: xiangyang.fort, fixedGarrison: xiangyang.fixedGarrison,
      movableGarrison: xiangyang.movableGarrison.infantry + xiangyang.movableGarrison.cavalry + xiangyang.movableGarrison.navy
    }]
  };
  // 借临时通知的 acknowledge 走统一包装刷新情报快照，使夹具经存档加载后仍满足深度相等断言。
  const withNotice: Liubiao196State = {
    ...raw, notifications: [...raw.notifications, { id: '__ui_political_refresh__', kind: 'event', title: '临时', pause: false }]
  };
  return applyLiubiao196Command(withNotice, { type: 'acknowledge-notification', notificationId: '__ui_political_refresh__' });
}

test('起兵/自立 UI TC-21：浪人见起兵、太守武将见自立，君主与 NPC 无按钮（无 exact）', () => {
  const cases: readonly [Liubiao196State, '起兵' | '自立' | null][] = [
    [makeUiPoliticalState('ronin', { reputation: 300 }), '起兵'],
    [makeUiPoliticalState('officer', { reputation: 250 }), '自立'],
    [createLiubiao196State(196), null]
  ];
  for (const [state, expected] of cases) {
    const { restore, panel } = openIdentityPanel(state);
    try {
      assert.ok(panel.querySelectorAll('.city-officer-list li').length > 1);
      const buttons = within(panel).queryAllByRole('button')
        .filter((button) => button.textContent === '起兵' || button.textContent === '自立');
      assert.equal(buttons.length, expected === null ? 0 : 1);
      if (expected !== null) assert.equal(buttons[0]!.textContent, expected);
      assert.equal([...panel.querySelectorAll('button')].some((button) => button.textContent === '身份转换'), false);
    } finally { restore(); cleanup(); }
  }
});

test('起兵/自立 UI TC-22：权威预览数值（300/50/600/300-600、250/2/500-1000）且可用态点击生效（无 exact）', () => {
  const riseState = makeUiPoliticalState('ronin', { reputation: 300, favor: 80 });
  const risePreview = getLiubiao196RiseInArmsPreview(riseState);
  assert.equal(risePreview.available, true);
  {
    const { restore, panel } = openIdentityPanel(riseState);
    try {
      assert.match(panel.textContent ?? '', new RegExp(`名望 ${risePreview.reputation} / ${risePreview.reputationThreshold}`));
      assert.match(panel.textContent ?? '', new RegExp(`治安 ${risePreview.publicOrder} / ${risePreview.publicOrderThreshold}`));
      assert.match(panel.textContent ?? '', /新势力金 300\/粮 600/);
      assert.match(panel.textContent ?? '', /可调 600/);
      assert.match(panel.textContent ?? '', /原君主好感 80 → 30/);
      assert.match(panel.textContent ?? '', new RegExp(`rebel-${riseState.playerPersonId}`));
      const button = within(panel).getByRole('button', { name: '起兵' }) as HTMLButtonElement;
      assert.equal(button.disabled, false);
      fireEvent.click(button);
      assert.match(screen.getByLabelText('战报栏').textContent ?? '', /起兵/);
    } finally { restore(); }
  }
  cleanup();
  const indState = makeUiPoliticalState('officer', { reputation: 250, doctrine: 'badao' });
  const indPreview = getLiubiao196DeclareIndependencePreview(indState);
  assert.equal(indPreview.available, true);
  {
    const { restore, panel } = openIdentityPanel(indState);
    try {
      assert.match(panel.textContent ?? '', new RegExp(`名望 ${indPreview.reputation} / ${indPreview.reputationThreshold}`));
      assert.match(panel.textContent ?? '', new RegExp(`原势力城数 ${indPreview.cityCount} / ${indPreview.cityCountThreshold}`));
      assert.match(panel.textContent ?? '', /方针沿用 badao/);
      assert.match(panel.textContent ?? '', /新势力金 500\/粮 1000/);
      assert.match(panel.textContent ?? '', /守军保留/);
      const button = within(panel).getByRole('button', { name: '自立' }) as HTMLButtonElement;
      assert.equal(button.disabled, false);
      fireEvent.click(button);
      assert.match(screen.getByLabelText('战报栏').textContent ?? '', /自立/);
    } finally { restore(); }
  }
});

test('起兵/自立 UI TC-23：名望/治安/在途/单城禁用原因来自权威预览且点击不 dispatch（无 exact）', () => {
  const cases: readonly [Liubiao196State, 'rise-in-arms' | 'declare-independence', '起兵' | '自立'][] = [
    [makeUiPoliticalState('ronin', { reputation: 299 }), 'rise-in-arms', '起兵'],
    [makeUiPoliticalState('ronin', { reputation: 300, mobilized: 19.5 }), 'rise-in-arms', '起兵'],
    [makeUiPoliticalState('ronin', { reputation: 300, campaignTarget: 'xiangyang' }), 'rise-in-arms', '起兵'],
    [makeUiPoliticalState('officer', { reputation: 250, onlyOneCity: true }), 'declare-independence', '自立']
  ];
  for (const [state, , label] of cases) {
    const preview = label === '起兵' ? getLiubiao196RiseInArmsPreview(state) : getLiubiao196DeclareIndependencePreview(state);
    assert.equal(preview.available, false);
    const { restore, panel } = openIdentityPanel(state);
    try {
      const button = within(panel).getByRole('button', { name: label }) as HTMLButtonElement;
      assert.equal(button.disabled, true);
      assert.ok(preview.disabledMessage);
      assert.match(panel.textContent ?? '', new RegExp(preview.disabledMessage!));
      const before = screen.getByLabelText('战报栏').textContent;
      fireEvent.click(button);
      assert.equal(screen.getByLabelText('战报栏').textContent, before);
    } finally { restore(); cleanup(); }
  }
});

// ===== 21.17 FR-5 / TC-13：家庭入口候选过滤被俘目标、浪人婚配可见且纳妾不可用（无 exact）=====
function m21OpenFamilyPanel(state: Liubiao196State) {
  const restore = installLiubiao196Save({ infantry: 1000, cavalry: 0, navy: 0 }, state);
  cleanup();
  render(<Liubiao196 />);
  loadRecallState();
  const map = within(screen.getByRole('region', { name: '天下九州战略地图' }));
  fireEvent.click(map.getByRole('button', { name: '襄阳' }));
  const menu = screen.queryByRole('dialog', { name: '襄阳城市菜单' });
  if (menu) fireEvent.click(within(menu).getByRole('button', { name: '城市详情' }));
  return { restore, panel: screen.getByRole('dialog', { name: '襄阳城市详情' }) };
}

function m21UiCaptiveFilterState(): Liubiao196State {
  const base = createLiubiao196State(45);
  const lady = base.persons.find((entry) => entry.id === 'cai-lady')!;
  const captiveLady = { ...lady, captive: { byFactionId: 'cao-cao', cityId: lady.cityId, sinceDate: { ...base.date } } };
  const eligibleLady = { ...lady, id: 'eligible-lady', name: '合格对象', spouseId: null, concubineIds: [], captive: null, politicalBlocId: null };
  return {
    ...base,
    persons: [
      ...base.persons.map((entry) => entry.id === 'liu-biao' ? { ...entry, spouseId: null }
        : entry.id === 'cai-lady' ? captiveLady : entry),
      eligibleLady
    ],
    personRelations: [
      { fromPersonId: 'cai-lady', toPersonId: 'liu-biao', favor: 60, trust: 50 },
      { fromPersonId: eligibleLady.id, toPersonId: 'liu-biao', favor: 60, trust: 50 }
    ],
    familyHistory: base.familyHistory.map((entry) => ({ ...entry, endedDate: { year: 195, month: 12, day: 31 } }))
  };
}

function m21UiRoninFamilyState(withWife: boolean): Liubiao196State {
  const base = makeUiPoliticalState('ronin');
  const lady = {
    ...base.persons.find((entry) => entry.id === 'cai-lady')!,
    factionId: null, spouseId: withWife ? 'liu-biao' : null, captive: null
  };
  return {
    ...base,
    persons: base.persons.map((entry) => entry.id === 'cai-lady' ? lady
      : entry.id === 'liu-biao' ? { ...entry, spouseId: withWife ? 'cai-lady' : null } : entry),
    personRelations: [{ fromPersonId: 'cai-lady', toPersonId: 'liu-biao', favor: 60, trust: 50 }],
    familyHistory: base.familyHistory.map((entry) => ({ ...entry, endedDate: { ...base.date } }))
  };
}

test('21.17 TC-13：婚配候选过滤被俘目标，浪人同城对象可见且浪人纳妾不可用（无 exact）', () => {
  {
    const { restore, panel } = m21OpenFamilyPanel(m21UiCaptiveFilterState());
    try {
      const combobox = within(panel).getByRole('combobox', { name: '正式婚配对象' });
      assert.equal(within(combobox).queryByRole('option', { name: /蔡夫人/ }), null);
      assert.ok(within(combobox).getByRole('option', { name: /合格对象/ }));
      assert.ok(within(panel).getByRole('button', { name: '确认婚配' }));
    } finally { restore(); }
  }
  cleanup();
  {
    const { restore, panel } = m21OpenFamilyPanel(m21UiRoninFamilyState(false));
    try {
      const combobox = within(panel).getByRole('combobox', { name: '正式婚配对象' });
      assert.ok(within(combobox).getByRole('option', { name: /蔡夫人/ }));
      assert.ok(within(panel).getByRole('button', { name: '确认婚配' }));
    } finally { restore(); }
  }
  cleanup();
  {
    const { restore, panel } = m21OpenFamilyPanel(m21UiRoninFamilyState(true));
    try {
      assert.equal(within(panel).queryByRole('button', { name: '纳为妾室' }), null);
      assert.equal(within(panel).queryByRole('combobox', { name: '纳妾对象' }), null);
      assert.match(panel.textContent ?? '', /浪人不可纳妾/);
    } finally { restore(); }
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

// 捕获 12 秒天下动态计时，避免真实等待；其它定时器保持真实实现。
function rtime005CaptureWorldTimers() {
  const win = window as any;
  const original = win.setTimeout;
  const pending: Array<() => void> = [];
  let captured = 0;
  win.setTimeout = (handler: any, timeout?: number, ...args: any[]) => {
    if (timeout === 12000) {
      captured += 1;
      pending.push(() => handler(...args));
      return pending.length;
    }
    return original(handler, timeout, ...args);
  };
  return {
    count: () => captured, // 12000ms 计时器创建次数：重置会额外创建，读档会先清后建。
    flush: () => { while (pending.length) { const run = pending.shift()!; act(() => { run(); }); } },
    restore: () => { win.setTimeout = original; }
  };
}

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
    id: 'rtime005-ui-blocking', kind: 'person-event', title: '需要确认的探针通知', pause: true, personId: base.playerPersonId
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
    id: 'rtime005-ui-world', kind: 'person-event', title: '不阻断的世界动态探针', pause: false, personId: base.playerPersonId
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
    id: 'rtime005-ui-block', kind: 'person-event', title: '阻断时间探针', pause: true, personId: base.playerPersonId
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
    id: 'rtime005-ui-world-a', kind: 'person-event', title: '旧世界动态探针', pause: false, personId: base.playerPersonId
  };
  const blockingNotice: Liubiao196Notification = {
    id: 'rtime005-ui-pending-b', kind: 'person-event', title: '待处理通知探针', pause: true, personId: base.playerPersonId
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

    // 新动态到来：推进到 199-01-01 时 pause:false 历史事件通知只为自身新建计时器，不为旧动态重建。
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyUp(window, { key: ' ' });
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    const before = rtime005GameDay();
    assert.equal(before, 198 * 372 + 12 * 31 + 31);
    await rtime005Wait(800); // 1× 约 700ms，推进一天到 199-01-01
    assert.equal(rtime005GameDay(), 199 * 372 + 1 * 31 + 1);
    const feed = world();
    assert.match(feed.textContent ?? '', /旧世界动态探针/);
    assert.match(feed.textContent ?? '', /张绣率部归附曹操/);
    assert.equal(timers.count(), 3);

    // 两条世界动态统一到期后移除，战报日志条数不减少。
    const logCount = () => Number((screen.getByLabelText('战报栏').textContent ?? '').match(/战报 \((\d+)\)/)?.[1]);
    const logsBeforeFlush = logCount();
    timers.flush();
    assert.doesNotMatch(feed.textContent ?? '', /旧世界动态探针/);
    assert.doesNotMatch(feed.textContent ?? '', /张绣率部归附曹操/);
    assert.equal(logCount(), logsBeforeFlush);
  } finally { timers.restore(); slots.restore(); }
});

test('R-TIME-005 C-16 shortcuts are inert while inputs, selects, notices or dialogs are active', async () => {
  cleanup();
  const base = createLiubiao196State(196);
  const notice: Liubiao196Notification = {
    id: 'rtime005-ui-shortcut-block', kind: 'person-event', title: '快捷键阻断探针', pause: true, personId: base.playerPersonId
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
    const spin = within(muster).getByRole('spinbutton', { name: '马军占比' });
    spin.focus();
    pressAll(spin);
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
    id: 'rtime005-ui-two-blockers', kind: 'person-event', title: '双阻断通知探针', pause: true, personId: base.playerPersonId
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
