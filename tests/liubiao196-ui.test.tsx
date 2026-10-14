import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Liubiao196 from '../src/Liubiao196';
import { assert, test } from './test-harness';

test('renders the 196 Liu Biao desktop map and selected-city information', () => {
  cleanup();
  render(<Liubiao196 />);

  assert.ok(screen.getByRole('heading', { name: '三国志：刘表 196' }));
  assert.match(screen.getByTestId('ambition-status').textContent ?? '', /野望 · 据有荆州6\/7城/);
  assert.ok(screen.getByRole('button', { name: '襄阳' }));
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  assert.ok(within(factionPanel).getByText('势力概览'));
  fireEvent.click(within(factionPanel).getByRole('button', { name: '城市' }));
  const initialCityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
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
  assert.equal(container.querySelectorAll('.atlas-territory-region').length, 2);
  assert.equal(container.querySelectorAll('.map-inset').length, 0);
  assert.equal(container.querySelectorAll('.atlas-faction-border').length, 1);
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

test('shows the internal, military, and diplomacy menus', () => {
  cleanup();
  render(<Liubiao196 />);

  assert.equal(screen.queryByRole('navigation', { name: '面板导航' }), null);
  assert.equal(screen.queryByRole('complementary', { name: '荆州地图缩略图' }), null);
  assert.ok(screen.getByRole('region', { name: '荆州战略地图' }));
  fireEvent.click(screen.getByRole('button', { name: '襄阳' }));
  const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
  assert.ok(within(cityPanel).getByText('内政'));
  assert.ok(within(cityPanel).getByText('军事'));
  fireEvent.click(within(cityPanel).getByText('军事'));
  assert.ok(within(cityPanel).getByText('当前没有可调动守军，请先在“内政”中征兵后再编组出征。'));
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  fireEvent.click(within(factionPanel).getByText('外交'));
  assert.ok(within(factionPanel).getByRole('button', { name: '张绣' }));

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
  assert.equal((within(musterModal).getByRole('spinbutton', { name: '征兵比例' }) as HTMLInputElement).value, '2');
  assert.equal((within(musterModal).getByRole('button', { name: '确认颁布征兵令' }) as HTMLButtonElement).disabled, false);
  for (const cityName of ['新野', '江陵', '江夏', '长沙', '武陵']) {
    fireEvent.click(within(musterModal).getByRole('checkbox', { name: `将${cityName}纳入征兵分配` }));
  }
  fireEvent.change(within(musterModal).getByRole('spinbutton', { name: '征兵比例' }), { target: { value: '5' } });
  const xiangyangOrder = within(musterModal).getByRole('checkbox', { name: '将襄阳纳入征兵分配' }).closest('.muster-city-option');
  assert.match(xiangyangOrder?.textContent ?? '', /可征 20\.0%（2,400人）/);
  assert.match(xiangyangOrder?.textContent ?? '', /步 600 \/ 马 0/);
  assert.ok(within(musterModal).getByRole('spinbutton', { name: '征兵比例' }).getAttribute('max') === '20');
  fireEvent.click(within(musterModal).getByRole('button', { name: '确认颁布征兵令' }));
  assert.equal(screen.queryByRole('dialog', { name: '全境征兵令' }), null);
  assert.ok(within(screen.getByLabelText('时间与战报')).getByText(/颁布征兵令：共征募步军600、马军0/, { selector: '.log-ticker' }));
  fireEvent.click(within(factionPanel).getByRole('button', { name: '城市' }));
  const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
  assert.ok(within(cityPanel).getByText('1,600', { selector: '.province-ledger dd' }));

  cleanup();
});

test('zooms the map in, out, with the wheel, and resets to the default scale', () => {
  cleanup();
  render(<Liubiao196 />);

  const mapStage = screen.getByRole('region', { name: '荆州战略地图' });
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
  fireEvent.click(within(cityPanel).getByRole('button', { name: '确认征兵' }));
  fireEvent.click(within(cityPanel).getByText('军事'));
  fireEvent.click(within(cityPanel).getByRole('button', { name: '编组并选择地图目标' }));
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
  fireEvent.click(within(cityPanel).getByRole('button', { name: '确认征兵' }));
  fireEvent.click(within(cityPanel).getByText('军事'));
  fireEvent.click(within(cityPanel).getByRole('button', { name: '编组并选择地图目标' }));
  fireEvent.click(within(screen.getByRole('region', { name: '荆州战略地图' })).getByRole('button', { name: '宛城' }));

  const armyMarker = screen.getByRole('img', { name: /刘表军，刘表领军，襄阳至宛城，剩余3日/ });
  const startingPosition = armyMarker.getAttribute('style');
  assert.match(startingPosition ?? '', /left: 26\.6/);
  assert.ok(container.querySelector('.campaign-army-label')?.textContent?.includes('600'));

  fireEvent.click(screen.getByRole('button', { name: '2×' }));
  await act(async () => new Promise((resolve) => window.setTimeout(resolve, 380)));

  const movingMarker = screen.getByRole('img', { name: /刘表军，刘表领军，襄阳至宛城，剩余2日/ });
  assert.notEqual(movingMarker.getAttribute('style'), startingPosition);
  assert.match(movingMarker.getAttribute('style') ?? '', /left: 40/);

  fireEvent.click(screen.getByRole('button', { name: '暂停' }));
  cleanup();
});

test('confirms a diplomacy notice while paused and allows the player to withdraw the pending proposal', () => {
  cleanup();
  render(<Liubiao196 />);

  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const playerPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  fireEvent.click(within(playerPanel).getByText('外交'));
  fireEvent.click(within(playerPanel).getByRole('button', { name: '张绣' }));
  const targetPanel = screen.getByRole('dialog', { name: '张绣势力详情' });
  fireEvent.click(within(targetPanel).getByText('外交'));
  fireEvent.click(within(targetPanel).getByRole('button', { name: '提出结盟' }));

  assert.ok(screen.getByRole('dialog', { name: '事件通知' }));
  fireEvent.click(screen.getByRole('button', { name: '确认' }));
  assert.equal(screen.queryByRole('dialog', { name: '事件通知' }), null);
  fireEvent.click(screen.getByText(/外交文书/));
  fireEvent.click(screen.getByRole('button', { name: '撤回对张绣的结盟提议' }));
  assert.ok(screen.getByText('致张绣 · 结盟 · 已撤回', { selector: '.outliner-entry span' }));

  cleanup();
});