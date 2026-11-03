import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Liubiao196 from '../src/Liubiao196';
import { assert, test } from './test-harness';
import { applyLiubiao196Command, createLiubiao196State, serializeLiubiao196State } from '../src/simulation/liubiao196';

test('renders the nine-province 196 Liu Biao map and selected-city information', () => {
  cleanup();
  const { container } = render(<Liubiao196 />);

  assert.ok(screen.getByRole('heading', { name: '三国志：刘表 196' }));
  assert.equal(screen.getByRole('button', { name: '1×' }).getAttribute('aria-pressed'), 'true');
  assert.equal(screen.queryByTestId('ambition-status'), null);
  assert.ok(screen.getByRole('img', { name: '天下九州战略地图' }));
  assert.equal(container.querySelectorAll('.liubiao-city').length, 32);
  assert.equal(container.querySelectorAll('.atlas-province-label').length, 0);
  assert.equal(container.querySelectorAll('.atlas-province').length, 0);
  assert.ok(screen.getByRole('button', { name: '建业' }));
  assert.ok(screen.getByRole('button', { name: '襄阳' }));
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  assert.ok(within(factionPanel).getByText('势力概览'));
  assert.match(factionPanel.textContent ?? '', /蔡瑁襄阳/);
  assert.equal(within(factionPanel).queryByText('朝中派系'), null);
  fireEvent.click(within(factionPanel).getByRole('button', { name: '城市' }));
  const initialCityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
  assert.doesNotMatch(initialCityPanel.textContent ?? '', /秋收/);
  fireEvent.click(within(initialCityPanel).getByRole('button', { name: '势力' }));
  assert.ok(screen.getByRole('dialog', { name: '刘表势力详情' }));
  fireEvent.click(screen.getByRole('button', { name: '宛城' }));
  const cityPanel = screen.getByRole('dialog', { name: '宛城城市详情' });
  assert.ok(within(cityPanel).getByText('驻守人物'));
  assert.ok(screen.getByRole('heading', { name: '势力大纲' }));
  assert.ok(screen.getByRole('heading', { name: '宛城' }));
  assert.ok(screen.getByText('张绣', { selector: '.province-owner' }));
  assert.ok(within(cityPanel).getByText('70'));
  fireEvent.click(within(cityPanel).getByRole('button', { name: '关闭城市详情' }));
  assert.equal(screen.queryByRole('dialog', { name: '宛城城市详情' }), null);
  assert.equal(screen.getByRole('button', { name: '宛城' }).getAttribute('aria-pressed'), 'true');
  cleanup();
});

test('renders the two-column strategy layout without duplicate city navigation', () => {
  cleanup();
  const { container } = render(<Liubiao196 />);

  assert.equal(screen.queryByRole('navigation', { name: '城市指挥栏' }), null);
  assert.equal(screen.queryByRole('dialog', { name: '襄阳城市详情' }), null);
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  assert.ok(screen.getByRole('dialog', { name: '襄阳城市详情' }));
  assert.ok(screen.getByRole('heading', { name: '势力大纲' }));
  assert.equal(container.querySelectorAll('.atlas-province').length, 0);
  assert.equal(container.querySelectorAll('.atlas-province-label').length, 0);
  assert.equal(container.querySelectorAll('.map-inset').length, 0);
  assert.equal(container.querySelector('.outliner-list'), null);

  const controlBar = screen.getByLabelText('时间与战报');
  assert.ok(within(controlBar).getByText(/建安 196年 1月 1日/));
  assert.ok(within(controlBar).getByRole('group', { name: '时间控制' }));
  assert.ok(within(controlBar).getByText(/196年1月1日：刘表势力开始经营/, { selector: '.log-ticker' }));

  fireEvent.click(screen.getByRole('button', { name: '江陵' }));
  assert.ok(screen.getByRole('dialog', { name: '江陵城市详情' }));
  assert.equal(screen.getByRole('button', { name: '江陵' }).getAttribute('aria-pressed'), 'true');
  cleanup();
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

test('shows the internal, military, and diplomacy menus', () => {
  cleanup();
  render(<Liubiao196 />);

  assert.equal(screen.queryByRole('navigation', { name: '面板导航' }), null);
  assert.equal(screen.queryByRole('complementary', { name: '荆州地图缩略图' }), null);
  assert.ok(screen.getByRole('region', { name: '天下九州战略地图' }));
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
  assert.ok(within(cityPanel).getByText('内政'));
  assert.ok(within(cityPanel).getByText('军事'));
  fireEvent.click(within(cityPanel).getByText('军事'));
  const militaryDialog = screen.getByRole('dialog', { name: '襄阳军事' });
  assert.equal(militaryDialog.getAttribute('aria-modal'), 'true');
  assert.ok(within(militaryDialog).getByText('当前没有可调动守军，请先在“内政”中征兵后再编组出征。'));
  assert.equal(within(cityPanel).queryByRole('button', { name: '确认征兵' }), null);
  assert.ok(screen.getByText('已暂停', { selector: '.run-state' }));
  fireEvent.click(within(militaryDialog).getByRole('button', { name: '关闭襄阳军事' }));
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  fireEvent.click(within(factionPanel).getByText('外交'));
  assert.ok(within(screen.getByRole('dialog', { name: '刘表外交' })).getByRole('button', { name: '张绣' }));

  cleanup();
});

test('shows the appointed governor without altering the fixed monthly city yield', () => {
  cleanup();
  render(<Liubiao196 />);

  fireEvent.click(screen.getByRole('button', { name: '江陵' }));
  const cityPanel = screen.getByRole('dialog', { name: '江陵城市详情' });
  fireEvent.click(within(cityPanel).getByText('内政'));
  const appointmentForm = within(screen.getByRole('dialog', { name: '江陵内政' })).getByRole('button', { name: '确认任命' }).closest('form')!;
  fireEvent.change(appointmentForm.querySelector('select[name="person"]')!, { target: { value: 'cai-mao' } });
  fireEvent.click(within(appointmentForm).getByRole('button', { name: '确认任命' }));

  assert.match(cityPanel.textContent ?? '', /蔡瑁 · 太守/);
  assert.match(cityPanel.querySelector('.city-province-yields')?.textContent ?? '', /预计税收 16 金 \/ 月/);
  assert.doesNotMatch(cityPanel.querySelector('.city-province-yields')?.textContent ?? '', /治理加成/);
  cleanup();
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
  for (const [cityName, amount] of [['襄阳', '120'], ['新野', '70'], ['江陵', '90']]) {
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
  assert.ok(within(screen.getByLabelText('时间与战报')).getByText(/颁布征兵令：共征募步军600、马军0/, { selector: '.log-ticker' }));
  fireEvent.click(within(factionPanel).getByRole('button', { name: '城市' }));
  const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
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
  assert.match(xiangyang.textContent ?? '', /人口上限 2,400 人 · 黄金可供 1,040 人 · 粮草可供 2,240 人/);
  assert.match(xiangyang.textContent ?? '', /本城最多可征 1,040 人/);
  assert.match(xiangyang.textContent ?? '', /本城预计消耗：黄金 120 · 粮草 120/);
  assert.ok(within(modal).getByText('征兵后国库：黄金 920 · 粮草 2,120'));
  const slider = within(modal).getByRole('slider', { name: '襄阳征兵人数' }) as HTMLInputElement;
  assert.equal(slider.max, '1040');
  const otherSliders = within(modal).getAllByRole('slider').filter((element) => element !== slider) as HTMLInputElement[];
  const otherValues = otherSliders.map((element) => element.value);
  fireEvent.change(slider, { target: { value: '9999' } });
  assert.equal(slider.value, '1040');
  assert.equal(confirm.disabled, false);
  assert.deepEqual(otherSliders.map((element) => element.value), otherValues);
  assert.equal(within(modal).queryByText(/资源不足/), null);
  const jianglingSlider = within(modal).getByRole('slider', { name: '江陵征兵人数' }) as HTMLInputElement;
  fireEvent.change(jianglingSlider, { target: { value: '300' } });
  assert.equal(jianglingSlider.value, '90');
  assert.equal(slider.value, '1040');
  assert.equal(slider.max, '1040');
  assert.equal(confirm.disabled, false);
  assert.equal(slider.value, '1040');
  assert.ok(within(modal).getByText('征兵后国库：黄金 0 · 粮草 1,200'));
  assert.match(xiangyang.textContent ?? '', /本城最多可征 1,040 人/);
  fireEvent.click(within(modal).getByRole('checkbox', { name: '将江陵纳入征兵分配' }));
  assert.match(xiangyang.textContent ?? '', /本城最多可征 1,130 人/);
  assert.equal(slider.max, '1130');
  assert.equal(slider.value, '1040');
  fireEvent.change(slider, { target: { value: '1130' } });
  fireEvent.click(within(modal).getByRole('checkbox', { name: '将江陵纳入征兵分配' }));
  assert.equal(slider.value, '1130');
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
  assert.ok(screen.getByRole('button', { name: '2×' }));
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
  fireEvent.click(within(cityPanel).getByText('内政'));
  fireEvent.click(screen.getByRole('button', { name: '确认征兵' }));
  fireEvent.click(screen.getByRole('button', { name: '关闭襄阳内政' }));
  fireEvent.click(within(cityPanel).getByText('军事'));
  fireEvent.click(screen.getByRole('button', { name: '编组并选择地图目标' }));
  assert.equal(screen.queryByRole('dialog', { name: '襄阳军事' }), null);
  fireEvent.click(screen.getByRole('button', { name: '宛城' }));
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
  const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
  fireEvent.click(within(cityPanel).getByText('内政'));
  fireEvent.click(screen.getByRole('button', { name: '确认征兵' }));
  fireEvent.click(screen.getByRole('button', { name: '关闭襄阳内政' }));
  fireEvent.click(within(cityPanel).getByText('军事'));
  fireEvent.click(screen.getByRole('button', { name: '编组并选择地图目标' }));
  fireEvent.click(within(screen.getByRole('region', { name: '天下九州战略地图' })).getByRole('button', { name: '宛城' }));

  const armyMarker = screen.getByRole('img', { name: /刘表军，刘表领军，襄阳至宛城，剩余3日/ });
  const startingPosition = armyMarker.getAttribute('style');
  assert.match(startingPosition ?? '', /left: 48%/);
  assert.ok(container.querySelector('.campaign-army-label')?.textContent?.includes('600'));

  fireEvent.click(screen.getByRole('button', { name: '2×' }));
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
  assert.equal(screen.getByRole('button', { name: '2×' }).getAttribute('aria-pressed'), 'true');
  cleanup();
});

test('moves troops through friendly roads to a selected friendly city', () => {
  cleanup();
  const { container } = render(<Liubiao196 />);

  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
  fireEvent.click(within(cityPanel).getByText('内政'));
  fireEvent.click(screen.getByRole('button', { name: '确认征兵' }));
  fireEvent.click(screen.getByRole('button', { name: '关闭襄阳内政' }));
  fireEvent.click(within(cityPanel).getByText('军事'));
  fireEvent.click(screen.getByRole('button', { name: '选择友军目的地' }));
  assert.equal(screen.queryByRole('dialog', { name: '襄阳军事' }), null);

  const mapAlert = container.querySelector('.map-alert')!;
  assert.match(mapAlert.textContent ?? '', /江陵（2日，粮草 600）/);
  fireEvent.click(screen.getByRole('region', { name: '天下九州战略地图' }).querySelector('button[aria-label="江陵"]')!);

  assert.ok(screen.getByRole('img', { name: /刘表军调动，襄阳至江陵，剩余2日/ }));
  assert.ok(screen.getByText(/襄阳 → 江陵 · 调动 · 2日/));
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const originPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
  assert.ok(within(originPanel).getByText('600', { selector: '.province-ledger dd' }));

  cleanup();
});

test('moves a person from the city roster and shows their route on the map', () => {
  cleanup();
  const { container } = render(<Liubiao196 />);

  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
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