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
  assert.ok(within(factionPanel).getByText('势力资源'));
  fireEvent.click(screen.getByRole('button', { name: '宛城' }));
  const cityPanel = screen.getByRole('dialog', { name: '宛城城市详情' });
  assert.ok(within(cityPanel).getByText('城市操作'));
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

  assert.ok(screen.getByRole('navigation', { name: '行动菜单' }));
  assert.ok(screen.getByRole('heading', { name: '内政' }));
  assert.ok(screen.getByRole('heading', { name: '军事' }));
  assert.ok(screen.getByRole('heading', { name: '外交' }));
  assert.ok(screen.getByRole('button', { name: '与张绣结盟' }));

  cleanup();
});

test('zooms the map in, out, with the wheel, and resets to the default scale', () => {
  cleanup();
  render(<Liubiao196 />);

  const mapStage = screen.getByRole('region', { name: '四州战略地图' });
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

test('provides confirmed time controls, recruitment, campaign, and three save slots', () => {
  cleanup();
  render(<Liubiao196 />);

  assert.ok(screen.getByRole('button', { name: '暂停' }));
  assert.ok(screen.getByRole('button', { name: '1×' }));
  assert.ok(screen.getByRole('button', { name: '2×' }));
  fireEvent.click(screen.getAllByRole('button', { name: '征募 600 步军' })[0]);
  fireEvent.click(screen.getByRole('button', { name: '宛城' }));
  assert.ok(screen.getByRole('button', { name: '出征 宛城' }));
  fireEvent.click(screen.getByText('存档', { exact: true }));
  assert.ok(screen.getByRole('button', { name: '保存槽位 1' }));
  assert.ok(screen.getByRole('button', { name: '读取槽位 3' }));
  cleanup();
});