import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Liubiao196 from '../src/Liubiao196';
import { assert, test } from './test-harness';

test('renders the 196 Liu Biao desktop map and selected-city information', () => {
  cleanup();
  render(<Liubiao196 />);

  assert.ok(screen.getByRole('heading', { name: '三国志：刘表 196' }));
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
  cleanup();
});

test('shows the internal, military, and diplomacy menus', () => {
  cleanup();
  render(<Liubiao196 />);

  assert.equal(screen.queryByRole('navigation', { name: '面板导航' }), null);
  assert.ok(screen.getByRole('complementary', { name: '荆州地图缩略图' }));
  assert.ok(screen.getByRole('region', { name: '荆州战略地图' }));
  const cityPanel = screen.getByRole('dialog', { name: '襄阳城市详情' });
  assert.ok(within(cityPanel).getByText('内政'));
  assert.ok(within(cityPanel).getByText('军事'));
  fireEvent.click(screen.getByRole('button', { name: '打开刘表势力面板' }));
  const factionPanel = screen.getByRole('dialog', { name: '刘表势力详情' });
  fireEvent.click(within(factionPanel).getByText('外交'));
  assert.ok(within(factionPanel).getByRole('button', { name: '张绣' }));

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
  assert.ok(screen.getByText('暂无待回应文书'));

  cleanup();
});