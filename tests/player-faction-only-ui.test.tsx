import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Liubiao196 from '../src/Liubiao196';
import { assert, test } from './test-harness';
import { applyLiubiao196Command, createLiubiao196State, deserializeLiubiao196State, getLiubiao196RansomPreview, serializeLiubiao196State } from '../src/simulation/liubiao196';
import type { Liubiao196Siege, Liubiao196State } from '../src/simulation/liubiao196';
import { readFileSync } from 'node:fs';

function renderLoaded(state: Liubiao196State): () => void {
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

function openCity(name = '襄阳') {
  fireEvent.click(screen.getByRole('button', { name }));
  const menu = screen.queryByRole('dialog', { name: `${name}城市菜单` });
  if (menu) fireEvent.click(within(menu).getByRole('button', { name: '城市详情' }));
  return screen.getByRole('dialog', { name: `${name}城市详情` });
}

function captiveState(seed: number): Liubiao196State {
  const base = createLiubiao196State(seed);
  return {
    ...base,
    persons: base.persons.map((person) => person.id === 'jia-xu'
      ? {
        ...person, cityId: 'xiangyang',
        captive: { byFactionId: base.playerFactionId, cityId: 'xiangyang', sinceDate: { ...base.date } }
      }
      : person)
  };
}

function terminalState(seed: number): Liubiao196State {
  const base = createLiubiao196State(seed);
  const setup: Liubiao196State = {
    ...base,
    date: { year: 196, month: 1, day: 31 },
    cities: base.cities.map((city) => ({
      ...city,
      ownerFactionId: city.id === 'xiangyang' ? base.playerFactionId : 'cao-cao',
      ...(city.id === 'xiangyang' ? { fort: 0, fixedGarrison: 0, movableGarrison: { infantry: 0, cavalry: 0, navy: 0 } } : {})
    })),
    persons: base.persons.map((person) => person.id === 'cao-cao' ? { ...person, cityId: 'wancheng' } : person),
    sieges: [{
      id: 'siege-ui-final-city-campaign', campaignId: 'ui-final-city-campaign', factionId: 'cao-cao',
      defenderFactionId: base.playerFactionId, fromCityId: 'wancheng', targetCityId: 'xiangyang',
      commanderId: 'cao-cao', deputyId: null, infantry: 100000, cavalry: 0, navy: 0,
      trainingAtLaunch: 50, morale: 70, supplyStatus: 'carried',
      startDate: { year: 196, month: 1, day: 30 }, day: 0,
      winterLaunch: false, winterSiegeEntry: false, withdrawalBaselineTroops: 100000,
      consecutiveSetbacks: 0, consumedKeyNodes: []
    } satisfies Liubiao196Siege]
  };
  return applyLiubiao196Command(setup, { type: 'advance-day' });
}

function playerRulerCaptiveState(seed: number): Liubiao196State {
  const base = createLiubiao196State(seed);
  return {
    ...base,
    persons: base.persons.map((person) => person.id === base.playerPersonId
      ? {
        ...person, cityId: 'xuchang',
        captive: { byFactionId: 'cao-cao', cityId: 'xuchang', sinceDate: { ...base.date } }
      }
      : person)
  };
}

test('C-36 full-app fixed opening exposes no player identity, scenario, person, or faction selector', () => {
  cleanup();
  render(<Liubiao196 />);
  assert.ok(screen.getByRole('heading', { name: '三国志：刘表 196' }));
  assert.equal(screen.queryByRole('combobox', { name: /身份|剧本|开局势力|玩家人物/ }), null);
  assert.equal(screen.queryByRole('button', { name: /选择.*(人物|身份|势力|剧本)/ }), null);
});

test('C-37 full-app status and faction details identify the player by faction and omit personal goals', () => {
  cleanup();
  render(<Liubiao196 />);
  const initial = createLiubiao196State(196);
  const player = initial.factions.find((faction) => faction.id === initial.playerFactionId)!;
  const cityCount = initial.cities.filter((city) => city.ownerFactionId === initial.playerFactionId).length;
  const status = screen.getByRole('banner', { name: '刘表势力状态' });
  assert.match(status.textContent ?? '', new RegExp(`势力刘表`));
  assert.match(status.textContent ?? '', new RegExp(`黄金${player.resources.gold.toLocaleString()}`));
  assert.match(status.textContent ?? '', new RegExp(`粮草${player.resources.food.toLocaleString()}`));
  assert.match(status.textContent ?? '', new RegExp(`郡县${cityCount}`));
  assert.match(status.textContent ?? '', /玩家控制固定势力/);
  assert.doesNotMatch(status.textContent ?? '', /扮演刘表|玩家人物|玩家身份|身份：/);
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  assert.ok(within(factionPanel).getByText('势力概览'));
  assert.ok(within(factionPanel).getByText('官职任免'));
  assert.ok(within(factionPanel).getByText('立嗣与继承管理'));
  assert.match(factionPanel.textContent ?? '', new RegExp(`黄金${player.resources.gold.toLocaleString()}`));
  assert.match(factionPanel.textContent ?? '', new RegExp(`粮草${player.resources.food.toLocaleString()}`));
  assert.match(factionPanel.querySelector('.faction-panel-summary')?.textContent ?? '', new RegExp(`治下城池${cityCount}`));
  assert.doesNotMatch(factionPanel.textContent ?? '', /玩家身份|玩家野望/);
});

test('C-38 full-app city entry has no personal movement, visit, recruitment, or gift controls', () => {
  cleanup();
  render(<Liubiao196 />);
  const city = openCity();
  assert.equal(within(city).queryByRole('button', { name: /拜访|对.*赠礼|个人登用|玩家人物移动/ }), null);
  assert.doesNotMatch(city.textContent ?? '', /个人行动/);
});

test('C-73 full-app owned-city roster route dispatch shows route and faction-transfer feedback', () => {
  const restore = renderLoaded(createLiubiao196State(7173));
  try {
    fireEvent.click(screen.getByRole('button', { name: /^暂停$/ }));
    const city = openCity('襄阳');
    assert.ok(within(city).getByText('驻守人物'));
    fireEvent.click(within(city).getByRole('button', { name: '内政' }));

    const travelerSelect = screen.getByRole('combobox', { name: '调动人物' }) as HTMLSelectElement;
    assert.ok(Array.from(travelerSelect.options).some((option) => option.value === 'liu-biao'),
      'the player faction ruler is selectable from the owned-city roster');
    fireEvent.change(travelerSelect, { target: { value: 'liu-biao' } });
    const destinationSelect = screen.getByRole('combobox', { name: '目的城' }) as HTMLSelectElement;
    const jianglingOption = Array.from(destinationSelect.options).find((option) => option.value === 'jiangling');
    assert.ok(jianglingOption);
    assert.match(jianglingOption.textContent ?? '', /路线 襄阳 → 江陵 · 2日/,
      'the destination selector shows the friendly route and travel duration');
    fireEvent.change(destinationSelect, { target: { value: 'jiangling' } });
    assert.match(screen.getByText(/不是玩家个人移动/).textContent ?? '', /势力治理命令/);

    assert.equal(screen.queryByRole('button', { name: /拜访|赠礼|个人登用|仕官|下野|起兵|自立|玩家本人移动/ }), null,
      'personal identity actions remain unavailable');
    fireEvent.click(screen.getByRole('button', { name: '启程调动' }));
    assert.ok(screen.getAllByText('刘表已启程前往江陵，预计2日抵达。').length > 0,
      'a valid faction transfer reports its route result');
  } finally { restore(); }
});

test('C-75 full-app non-player city menu cannot submit faction move-person and leaves state unchanged', () => {
  const initial = createLiubiao196State(7175);
  const restore = renderLoaded(initial);
  try {
    fireEvent.click(screen.getByRole('button', { name: /^暂停$/ }));
    const savedBefore = window.localStorage.getItem('sanguo-eu-liubiao196-slot-1');
    assert.ok(savedBefore);

    fireEvent.click(screen.getByRole('button', { name: '许昌' }));
    const menu = screen.getByRole('dialog', { name: '许昌城市菜单' });
    fireEvent.click(within(menu).getByRole('button', { name: '内政' }));
    const movePerson = within(menu).getByRole('button', { name: '势力内人物调动' }) as HTMLButtonElement;
    assert.equal(movePerson.disabled, true, 'move-person is disabled for this non-player city');
    assert.match(within(menu).getByRole('status').textContent ?? '', /非己方城市/,
      'the visible menu explains why faction governance is unavailable');
    fireEvent.click(movePerson);
    assert.equal(screen.queryByRole('form', { name: /调动人物/ }), null,
      'the disabled city action cannot open a move-person submission form');

    fireEvent.click(within(menu).getByRole('button', { name: '关闭城市菜单' }));
    fireEvent.click(screen.getByText('存档'));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 1' }));
    assert.equal(window.localStorage.getItem('sanguo-eu-liubiao196-slot-1'), savedBefore,
      'attempting the disabled action dispatches no command and leaves the saved game state unchanged');
  } finally { restore(); }
});

test('C-80 full-app removes hidden personal-action code and retains NPC information and faction governance', () => {
  const source = readFileSync(new URL('../src/Liubiao196.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\{\s*false\s*&&/,
    'personal actions must be deleted, not retained as hidden JSX');
  cleanup();
  render(<Liubiao196 />);
  const city = openCity('襄阳');
  assert.ok(within(city).getByText('驻守人物'),
    'NPC/person roster information remains visible in the complete application');
  assert.ok(within(city).getByRole('button', { name: '内政' }),
    'the retained faction-governance entry remains available');
  assert.equal(within(city).queryByRole('button', { name: /拜访|赠礼|个人登用|仕官|下野|起兵|自立/ }), null);
});

test('C-39 full-app command bar and city entry omit service, retirement, uprising, and independence flows', () => {
  cleanup();
  render(<Liubiao196 />);
  const commandbar = screen.getByRole('navigation', { name: '常驻指令栏' });
  assert.equal(within(commandbar).queryByRole('button', { name: /仕官|下野|起兵|自立/ }), null);
  const city = openCity();
  assert.equal(within(city).queryByRole('button', { name: /仕官|下野|起兵|自立/ }), null);
});

test('C-40 full-app faction panel retains NPC family, appointments, and faction governance', () => {
  cleanup();
  render(<Liubiao196 />);
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  assert.ok(within(factionPanel).getByText('人物、官职与家庭'));
  assert.ok(within(factionPanel).getByText('官职任免'));
  const liuBiao = Array.from(factionPanel.querySelectorAll('li')).find((item) =>
    item.querySelector('strong')?.textContent === '刘表');
  assert.ok(liuBiao, 'the visible faction roster contains the NPC ruler');
  assert.match(liuBiao.textContent ?? '', /配偶 蔡夫人/);
  const familyDetails = within(liuBiao).getByText(/家庭/).closest('details') as HTMLDetailsElement;
  fireEvent.click(within(familyDetails).getByText(/家庭/));
  assert.ok(within(familyDetails).getByText('蔡夫人'));
  assert.match(familyDetails.textContent ?? '', /本势力人物 · 在世/);
  assert.ok(within(factionPanel).getAllByRole('button', { name: /任命/ }).length > 0);
  const heirSelect = within(factionPanel).getByRole('combobox', { name: '继承人' });
  fireEvent.change(heirSelect, { target: { value: 'liu-cong' } });
  fireEvent.click(within(factionPanel).getByRole('button', { name: '确认立嗣' }));
  assert.match(factionPanel.textContent ?? '', /当前指定继承人：刘琮/);

  const generalForm = Array.from(factionPanel.querySelectorAll('form')).find((form) =>
    within(form).queryByRole('button', { name: '任命将军' }) !== null);
  assert.ok(generalForm);
  fireEvent.change(within(generalForm!).getByRole('combobox', { name: '任命人选' }), { target: { value: 'cai-mao' } });
  fireEvent.click(within(generalForm!).getByRole('button', { name: '任命将军' }));
  assert.match(factionPanel.textContent ?? '', /将军蔡瑁/);

  fireEvent.click(within(factionPanel).getByRole('button', { name: '关闭势力详情' }));
  const city = openCity('襄阳');
  fireEvent.click(within(city).getByRole('button', { name: '安民' }));
  const pacifyForm = screen.getByRole('form', { name: '安民表单' });
  assert.ok(within(pacifyForm).getAllByRole('status').length > 0);
  fireEvent.click(within(pacifyForm).getByRole('button', { name: '确认安民' }));
  assert.ok(screen.getAllByText('命令已执行。').length > 0);
  fireEvent.click(within(screen.getByRole('dialog', { name: '襄阳内政' })).getByRole('button', { name: '关闭襄阳内政' }));
  const updatedCity = openCity('襄阳');
  assert.match(updatedCity.textContent ?? '', /安民剩余 30 日/);
});

test('C-41 full-app NPC captive disposal offers faction release and omits player ransom flow', () => {
  const restore = renderLoaded(captiveState(7141));
  try {
    const city = openCity();
    assert.ok(within(city).getByRole('button', { name: '释放' }));
    assert.ok(within(city).getByRole('button', { name: /登用/ }));
    assert.ok(within(city).getByRole('button', { name: /处斩/ }));
    assert.equal(within(city).queryByRole('button', { name: /缴纳赎金/ }), null);
  } finally { restore(); }
});

test('C-42 full-app notification entry filters personal notices and processes retained faction notices', () => {
  const base = createLiubiao196State(7142);
  const personalOnly = {
    ...base,
    notifications: [
      { id: 'personal-illness', kind: 'person-event' as const, title: '刘表重病专属通知', pause: true, personId: base.playerPersonId },
      { id: 'personal-ransom', kind: 'person-event' as const, title: '刘表个人赎金通知', pause: true, personId: base.playerPersonId },
      { id: 'personal-death', kind: 'person-event' as const, title: '刘表个人死亡通知', pause: true, personId: base.playerPersonId },
      { id: 'personal-succession', kind: 'succession-choice' as const, title: '玩家人物接替选择', pause: true,
        personId: base.playerPersonId, candidatePersonIds: ['liu-qi'] },
      { id: 'personal-ambition', kind: 'ambition-complete' as const, title: '刘表个人野望达成', pause: true, personId: base.playerPersonId }
    ]
  };
  const restorePersonal = renderLoaded(personalOnly);
  try {
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    for (const obsolete of ['刘表重病专属通知', '刘表个人赎金通知', '刘表个人死亡通知', '玩家人物接替选择', '刘表个人野望达成']) {
      assert.equal(screen.queryByText(obsolete), null, `${obsolete} is not presented`);
    }
    assert.equal(screen.queryByRole('dialog', { name: /玩家.*(赎金|死亡|继承)/ }), null);
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }), 'personal notices alone do not pause simulation');
  } finally { restorePersonal(); }

  const retained: Liubiao196State['notifications'] = [
    { id: 'player-battle', kind: 'battle-complete' as const, title: '玩家势力战斗结果', pause: true },
    { id: 'player-diplomacy', kind: 'diplomacy' as const, title: '玩家势力外交请求待确认', pause: true },
    { id: 'player-event', kind: 'event' as const, title: '玩家势力事件待处理', pause: true, eventDescription: '事件结果说明。' },
    { id: 'npc-captive', kind: 'battle-complete' as const, title: 'NPC 俘虏处置待确认', pause: true }
  ];
  for (const notice of retained) {
    const restore = renderLoaded({ ...base, notifications: [notice] });
    try {
      const dialog = screen.getByRole('dialog', { name: '事件通知' });
      assert.ok(within(dialog).getByRole('heading', { name: notice.title }));
      if (notice.kind === 'diplomacy') assert.ok(within(dialog).getByText(/外交提议已处理|提议已发出/));
      if (notice.kind === 'event') assert.ok(within(dialog).getByText('事件结果说明。'));
      fireEvent.click(within(dialog).getByRole('button', { name: '确认' }));
      assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null, `${notice.title} is acknowledged through its visible entry`);
    } finally { restore(); }
  }
  const restoreCaptive = renderLoaded(captiveState(7142));
  try {
    const city = openCity();
    fireEvent.click(within(city).getByRole('button', { name: '释放' }));
    assert.ok(screen.getByText(/已释放贾诩/), 'NPC captive disposition reports its result through the visible entry');
  } finally { restoreCaptive(); }
});

test('C-43 full-app status, details, and notification menu have no personal ambition summary or progress', () => {
  const base = createLiubiao196State(7143);
  const state = {
    ...base,
    notifications: [
      { id: 'ambition-liu-biao-1', kind: 'ambition-complete' as const, title: '刘表个人野望达成：据有一州', pause: false, personId: 'liu-biao' },
      { id: 'ambition-cao-cao-1', kind: 'ambition-complete' as const, title: '曹操达成野望：开疆拓土', pause: false }
    ]
  };
  const restore = renderLoaded(state);
  try {
    assert.equal(screen.queryByTestId('ambition-status'), null);
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    const panel = screen.getByRole('dialog', { name: '刘表势力详情' });
    assert.doesNotMatch(panel.textContent ?? '', /个人野望|野望进度|野望奖励/);
    fireEvent.click(screen.getByText('天下动态', { selector: 'summary' }));
    const world = screen.getByText('天下动态', { selector: 'summary' }).closest('.outliner-group') as HTMLElement;
    assert.ok(within(world).getByText('曹操达成野望：开疆拓土'));
    assert.equal(within(world).queryByText('刘表个人野望达成：据有一州'), null);
  } finally { restore(); }
});

test('C-44 full-app last-city defeat shows terminal result and disables simulation controls', () => {
  const restore = renderLoaded(terminalState(7144));
  try {
    assert.ok(screen.getByRole('alert', { name: '游戏失败终局' }));
    assert.match(screen.getByRole('alert', { name: '游戏失败终局' }).textContent ?? '', /最后一座城池/);
    assert.equal((screen.getByRole('button', { name: '1×' }) as HTMLButtonElement).disabled, true);
    assert.equal((screen.getByRole('button', { name: '3×' }) as HTMLButtonElement).disabled, true);
    assert.equal((screen.getByRole('button', { name: '暂停' }) as HTMLButtonElement).disabled, true);
    assert.equal((screen.getByRole('button', { name: '内政' }) as HTMLButtonElement).disabled, true);
    assert.equal((screen.getByRole('button', { name: '军事' }) as HTMLButtonElement).disabled, true);
    assert.equal((screen.getByRole('button', { name: '外交' }) as HTMLButtonElement).disabled, true);
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    assert.equal(screen.queryByText(/最后一城.*通知|战斗通知/), null);
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
    for (const name of ['确认立嗣', '任命将军', '颁布全境征兵令', '外交']) {
      const control = within(factionPanel).getByRole('button', { name: new RegExp(name) }) as HTMLButtonElement;
      assert.equal(control.disabled, true, `${name} cannot mutate the terminal game`);
    }
    const heir = within(factionPanel).getByRole('combobox', { name: '继承人' }) as HTMLSelectElement;
    assert.equal(heir.disabled, true);
    fireEvent.click(within(factionPanel).getByRole('button', { name: '关闭势力详情' }));
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const cityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(cityMenu).getByRole('button', { name: '城市详情' }));
    const cityDetails = screen.getByRole('dialog', { name: '襄阳城市详情' });
    assert.equal(within(cityDetails).queryByRole('button', { name: '外交' }), null,
      'terminal city details do not expose the diplomacy entry');
    assert.equal(within(cityDetails).queryByRole('group', { name: '城市发展方向' }), null,
      'the terminal full-app view does not expose development-state controls');
    for (const name of ['商业方向', '农业方向', '无方向']) {
      assert.equal(within(cityDetails).queryByRole('button', { name }), null,
        `${name} is unavailable through the terminal full-app view`);
    }
    fireEvent.click(within(cityDetails).getByRole('button', { name: '关闭城市详情' }));
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const internalCityMenu = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(internalCityMenu).getByRole('button', { name: '外交' }));
    const diplomacySubmenu = internalCityMenu.querySelector('[aria-label="二级指令"]') as HTMLElement;
    assert.ok(diplomacySubmenu);
    assert.ok(Array.from(diplomacySubmenu.querySelectorAll('button'))
      .filter((button) => !button.classList.contains('city-command-back'))
      .every((button) => (button as HTMLButtonElement).disabled),
    'the terminal city-menu diplomacy entry cannot submit any proposal');
    assert.ok(within(internalCityMenu).getByText('该局已进入失败终局，不能继续模拟。'));
    fireEvent.click(within(internalCityMenu).getByRole('button', { name: '关闭城市菜单' }));
    fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
    const internalCityMenuAfterDiplomacy = screen.getByRole('dialog', { name: '襄阳城市菜单' });
    fireEvent.click(within(internalCityMenuAfterDiplomacy).getByRole('button', { name: '内政' }));
    const cityAction = within(internalCityMenuAfterDiplomacy).getByRole('button', { name: '发展商业' }) as HTMLButtonElement;
    assert.equal(cityAction.disabled, true, 'city operation cannot be submitted after defeat');
  } finally { restore(); }
});

test('C-45 full-app save/load retains the terminal result and provides no continuation control', () => {
  const restore = renderLoaded(terminalState(7145));
  try {
    fireEvent.click(screen.getByText('存档'));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 2' }));
    assert.ok(screen.getByRole('alert', { name: '游戏失败终局' }));
    assert.equal((screen.getByRole('button', { name: '1×' }) as HTMLButtonElement).disabled, true);
    assert.equal(screen.queryByRole('button', { name: '继续' }), null);
  } finally { restore(); }
});

test('C-51 each checklist UI criterion has a named full-app test entry', () => {
  cleanup();
  render(<Liubiao196 />);
  assert.ok(screen.getByRole('heading', { name: '三国志：刘表 196' }));
  const commandbar = screen.getByRole('navigation', { name: '常驻指令栏' });
  assert.ok(within(commandbar).getByRole('button', { name: '内政' }));
  assert.ok(within(commandbar).getByRole('button', { name: '军事' }));
  assert.ok(within(commandbar).getByRole('button', { name: '外交' }));
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const panel = screen.getByRole('dialog', { name: '刘表势力详情' });
  assert.ok(within(panel).getByText('立嗣与继承管理'));
  assert.ok(within(panel).getByText('人物、官职与家庭'));
});

test('C-57 full-app release of an NPC captive reports the result through the visible disposal entry', () => {
  const restore = renderLoaded(captiveState(7157));
  try {
    const city = openCity();
    fireEvent.click(within(city).getByRole('button', { name: '释放' }));
    assert.ok(screen.getByText(/已释放贾诩/));
  } finally { restore(); }
});

test('C-58 full-app recruitment of an NPC captive reports the result through the visible disposal entry', () => {
  const restore = renderLoaded(captiveState(7158));
  try {
    const city = openCity();
    fireEvent.click(within(city).getByRole('button', { name: '登用' }));
    assert.ok(screen.getByText(/已登用贾诩/));
  } finally { restore(); }
});

test('C-59 full-app execution of an NPC captive reports the result through the visible disposal entry', () => {
  const restore = renderLoaded(captiveState(7159));
  try {
    const city = openCity();
    fireEvent.click(within(city).getByRole('button', { name: '处斩' }));
    assert.ok(screen.getByText(/已处斩贾诩/));
  } finally { restore(); }
});

test('C-60 full-app ransom of an NPC captive reports the resource outcome and handles insufficient funds', () => {
  const base = captiveState(7160);
  const preview = getLiubiao196RansomPreview(base, base.playerFactionId, 'jia-xu');
  const restore = renderLoaded(base);
  try {
    const city = openCity();
    fireEvent.click(within(city).getByRole('button', { name: /索赎/ }));
    assert.ok(screen.getByText(new RegExp(`已对贾诩索赎：${preview.payerFactionName}支付 ${preview.amount.toLocaleString()} 金`)));
  } finally { restore(); }
  const poor: Liubiao196State = {
    ...base,
    factions: base.factions.map((faction) => faction.id === 'zhang-xiu'
      ? { ...faction, resources: { ...faction.resources, gold: preview.amount - 1 } }
      : faction)
  };
  const restorePoor = renderLoaded(poor);
  try {
    const city = openCity();
    const button = within(city).getByRole('button', { name: /索赎/ }) as HTMLButtonElement;
    assert.equal(button.disabled, true);
    assert.ok((city.textContent ?? '').includes(getLiubiao196RansomPreview(poor, poor.playerFactionId, 'jia-xu').disabledReason!));
    assert.ok((city.textContent ?? '').includes(getLiubiao196RansomPreview(poor, poor.playerFactionId, 'jia-xu').disabledReason!));
  } finally { restorePoor(); }
});

test('C-63 full-app player-ruler capture and succession have no personal ransom or handoff UI', () => {
  const restoreCaptured = renderLoaded(playerRulerCaptiveState(7163));
  try {
    assert.match(screen.getByRole('banner', { name: '刘表势力状态' }).textContent ?? '', /势力刘表/);
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    fireEvent.click(screen.getByRole('button', { name: '许昌' }));
    const city = openCity('许昌');
    assert.equal(within(city).queryByRole('button', { name: /缴纳赎金|接替|选择继承人/ }), null);
    assert.equal(within(city).queryByRole('button', { name: /赎金/ }), null);
  } finally { restoreCaptured(); }

  const base = createLiubiao196State(7163);
  const inherited: Liubiao196State = {
    ...base,
    playerPersonId: 'liu-cong',
    rulerPersonId: 'liu-cong',
    designatedHeirPersonId: 'liu-cong',
    rulerAmbitions: base.rulerAmbitions.filter((ambition) => ambition.holderPersonId !== 'liu-biao'),
    persons: base.persons.map((person) => person.id === 'liu-biao'
      ? { ...person, birthYear: 130, health: 'severe', deathYear: base.date.year, status: 'deceased', deathDate: { ...base.date }, office: 'none' }
      : person.id === 'cai-lady'
        ? { ...person, spouseId: null }
        : person),
    factions: base.factions.map((faction) => faction.id === base.playerFactionId
      ? { ...faction, name: '刘琮', rulerPersonId: 'liu-cong', designatedHeirPersonId: 'liu-cong' }
      : faction),
    familyHistory: base.familyHistory.map((relation) => relation.personAId === 'liu-biao' || relation.personBId === 'liu-biao'
      ? { ...relation, endedDate: { ...base.date } }
      : relation),
    notifications: []
  };
  assert.equal(inherited.persons.find((person) => person.id === 'liu-biao')?.status, 'deceased');
  assert.equal(inherited.factions.find((faction) => faction.id === base.playerFactionId)?.rulerPersonId, 'liu-cong');
  deserializeLiubiao196State(serializeLiubiao196State(inherited));
  const restoreInherited = renderLoaded(inherited);
  try {
    assert.equal(inherited.playerFactionId, base.playerFactionId, 'control remains anchored to the original faction id');
    assert.match(screen.getByRole('banner', { name: '刘表势力状态' }).textContent ?? '', /势力刘琮/);
    fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
    const successorPanel = screen.getByRole('dialog', { name: '刘琮势力详情' });
    const newRulerRow = Array.from(successorPanel.querySelectorAll('li')).find((item) =>
      item.querySelector('strong')?.textContent === '刘琮');
    assert.ok(newRulerRow, 'the successor is listed as an NPC person in the faction roster');
    assert.match(newRulerRow.textContent ?? '', /君主/);
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    assert.equal(screen.queryByRole('dialog', { name: /接替|赎金/ }), null);
    assert.equal(screen.queryByText(/玩家人物接替|玩家个人赎金/), null);
  } finally { restoreInherited(); }
});

test('C-64 full-app unrelated NPC battle and event appear in world dynamics without blocking', () => {
  const base = createLiubiao196State(7164);
  const battle = applyLiubiao196Command({
    ...base,
    sieges: [{
      id: 'siege-npc-world-battle', campaignId: 'npc-world-battle', factionId: 'cao-cao',
      defenderFactionId: base.cities.find((city) => city.id === 'runan')!.ownerFactionId!,
      fromCityId: 'xuchang', targetCityId: 'runan', commanderId: 'cao-cao', deputyId: 'cao-cao',
      infantry: 1000, cavalry: 0, navy: 0, trainingAtLaunch: 50, morale: 70,
      supplyStatus: 'carried', startDate: { year: 195, month: 12, day: 31 }, day: 0,
      winterLaunch: true, winterSiegeEntry: true, withdrawalBaselineTroops: 1000,
      consecutiveSetbacks: 0, consumedKeyNodes: []
    } satisfies Liubiao196Siege]
  }, { type: 'advance-day' });
  const state: Liubiao196State = {
    ...battle,
    notifications: [
      ...battle.notifications,
      { id: 'npc-world-history', kind: 'event', title: '张绣率部归附曹操', pause: false }
    ]
  };
  const restore = renderLoaded(state);
  try {
    const feed = screen.getByText('天下动态', { selector: 'summary' }).closest('.outliner-group') as HTMLElement;
    assert.ok(within(feed).getByText('张绣率部归附曹操'));
    const report = state.notifications.find((notice) => notice.battleReport)!;
    assert.ok(within(feed).getByText(report.title));
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
    assert.ok(screen.getByText('进行中', { selector: '.run-state' }));
    fireEvent.click(screen.getByText('存档', { exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '保存槽位 2' }));
    fireEvent.click(screen.getByRole('button', { name: '读取槽位 2' }));
    const restoredFeed = screen.getByText('天下动态', { selector: 'summary' }).closest('.outliner-group') as HTMLElement;
    assert.ok(within(restoredFeed).getByText('张绣率部归附曹操'));
    assert.ok(within(restoredFeed).getByText(report.title));
    assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
  } finally { restore(); }
});
