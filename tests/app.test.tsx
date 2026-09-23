import { fireEvent, render, screen, within } from '@testing-library/react';
import App from '../src/App';
import { assert, test } from './test-harness';

test('renders the Phase 0 shell and responds to pause/resume controls', () => {
  const { unmount } = render(<App />);

  assert.equal(screen.getByRole('heading', { name: '三国志：欧陆篇 · 第一阶段' }).textContent, '三国志：欧陆篇 · 第一阶段');
  assert.equal(screen.getByText('已暂停').textContent, '已暂停');
  assert.ok(screen.getByText('势力').parentElement);
  assert.ok(screen.getByText('刘表').textContent);

  fireEvent.click(screen.getByRole('button', { name: '继续' }));
  assert.equal(screen.getByText('运行中').textContent, '运行中');
  assert.equal(screen.getByRole('button', { name: '暂停' }).textContent, '暂停');

  fireEvent.click(screen.getByRole('button', { name: '4倍' }));
  assert.equal(screen.getByRole('button', { name: '4倍' }).getAttribute('aria-pressed'), 'true');

  fireEvent.click(screen.getByRole('button', { name: '暂停' }));
  assert.equal(screen.getByText('已暂停').textContent, '已暂停');

  unmount();
});

test('selects a city and shows its information panel', () => {
  const { unmount } = render(<App />);

  fireEvent.click(screen.getByRole('button', { name: '查看江陵信息' }));

  const infoPanel = screen.getByRole('complementary', { name: '信息面板' });
  assert.equal(within(infoPanel).getByRole('heading', { name: '江陵' }).textContent, '江陵');
  assert.ok(within(infoPanel).getByText((content) => content.includes('所属') && content.includes('刘表')).textContent);

  unmount();
});
