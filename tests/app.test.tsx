import { fireEvent, render, screen, within } from '@testing-library/react';
import App from '../src/App';
import { assert, test } from './test-harness';

test('renders the Phase 0 shell and responds to pause/resume controls', () => {
  const { unmount } = render(<App />);

  assert.equal(screen.getByRole('heading', { name: '三国志：欧陆篇 · 第一阶段' }).textContent, '三国志：欧陆篇 · 第一阶段');
  assert.equal(screen.getByText('已暂停').textContent, '已暂停');
  assert.ok(screen.getByText('势力').parentElement);
  const ledger = screen.getByText('势力').closest('dl')!;
  assert.ok(within(ledger).getByText('刘表').textContent);

  fireEvent.click(screen.getByRole('button', { name: '继续' }));
  assert.equal(screen.getByText('运行中').textContent, '运行中');
  assert.equal(screen.getByRole('button', { name: '暂停' }).textContent, '暂停');

  fireEvent.click(screen.getByRole('button', { name: '3倍' }));
  assert.equal(screen.getByRole('button', { name: '3倍' }).getAttribute('aria-pressed'), 'true');

  fireEvent.click(screen.getByRole('button', { name: '暂停' }));
  assert.equal(screen.getByText('已暂停').textContent, '已暂停');

  unmount();
});

test('selects a city and opens its province details dialog', () => {
  const { unmount } = render(<App />);

  fireEvent.click(screen.getByRole('button', { name: '查看江陵信息' }));

  const provinceDialog = screen.getByRole('dialog', { name: '江陵' });
  assert.equal(within(provinceDialog).getByRole('heading', { name: '江陵' }).textContent, '江陵');
  assert.ok(within(provinceDialog).getByText((content) => content.includes('所属') && content.includes('刘表')).textContent);

  unmount();
});

test('opens army details before showing military commands', () => {
  const { unmount } = render(<App />);

  const armyGroup = screen.getByText(/军队（/).closest('details')!;
  fireEvent.click(within(armyGroup).getAllByRole('button')[0]);

  const armyDialog = screen.getByRole('dialog', { name: /步兵 ·/ });
  assert.ok(within(armyDialog).getByText('当前位置：襄阳').textContent);
  fireEvent.click(within(armyDialog).getByRole('button', { name: '移动军队' }));
  assert.ok(screen.getByRole('dialog', { name: '移动军队' }));

  unmount();
});

test('opens the officer transfer command from a province dialog', () => {
  const { unmount } = render(<App />);

  fireEvent.click(screen.getByRole('button', { name: '查看襄阳信息' }));
  const provinceDialog = screen.getByRole('dialog', { name: '襄阳' });
  fireEvent.click(within(provinceDialog).getByRole('button', { name: '调动武将' }));

  const transferDialog = screen.getByRole('dialog', { name: '调动武将' });
  assert.equal((within(transferDialog).getByLabelText('当前城市') as HTMLSelectElement).value, 'xiangyang');
  assert.ok(within(transferDialog).getAllByRole('checkbox').some((checkbox) => checkbox.parentElement?.textContent?.includes('蒯越')));
  assert.ok(within(transferDialog).getByLabelText('目标城市').textContent?.includes('江陵'));

  unmount();
});

test('allows multiple officers to execute a city operation', () => {
  const { unmount } = render(<App />);

  fireEvent.click(screen.getByRole('button', { name: '查看襄阳信息' }));
  const provinceDialog = screen.getByRole('dialog', { name: '襄阳' });
  fireEvent.click(within(provinceDialog).getByRole('button', { name: '治理城市' }));

  const commandDialog = screen.getByRole('dialog', { name: '治理城市' });
  const officerCheckboxes = within(commandDialog).getAllByRole('checkbox');
  fireEvent.click(officerCheckboxes[1]);
  assert.equal(officerCheckboxes.filter((checkbox) => (checkbox as HTMLInputElement).checked).length, 2);
  fireEvent.click(within(commandDialog).getByRole('button', { name: '确认执行' }));
  assert.equal(screen.getByRole('status').textContent, '已执行：治理城市（2 项）');

  unmount();
});
