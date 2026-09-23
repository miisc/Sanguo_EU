import { fireEvent, render, screen, within } from '@testing-library/react';
import App from '../src/App';
import { assert, test } from './test-harness';

test('renders the Phase 0 shell and responds to pause/resume controls', () => {
  const { unmount } = render(<App />);

  assert.equal(screen.getByRole('heading', { name: '三国志：欧陆篇 · 第一阶段' }).textContent, '三国志：欧陆篇 · 第一阶段');
  assert.equal(screen.getByText('已暂停').textContent, '已暂停');

  const smokeCard = screen.getByText('烟尘值').parentElement;
  assert.ok(smokeCard);
  assert.equal(within(smokeCard).getByText('96').textContent, '96');

  fireEvent.click(screen.getByRole('button', { name: '继续' }));
  assert.equal(screen.getByText('运行中').textContent, '运行中');
  assert.equal(screen.getByRole('button', { name: '暂停' }).textContent, '暂停');

  fireEvent.click(screen.getByRole('button', { name: '4倍' }));
  assert.equal(screen.getByRole('button', { name: '4倍' }).getAttribute('aria-pressed'), 'true');

  fireEvent.click(screen.getByRole('button', { name: '暂停' }));
  assert.equal(screen.getByText('已暂停').textContent, '已暂停');

  unmount();
});
