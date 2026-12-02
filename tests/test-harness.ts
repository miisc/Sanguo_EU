import assert from 'node:assert/strict';

type TestCase = {
  readonly name: string;
  readonly fn: () => void | Promise<void>;
};

const tests: TestCase[] = [];

export { assert };

export function test(name: string, fn: () => void | Promise<void>) {
  tests.push({ name, fn });
}

export async function installDom() {
  if (typeof globalThis.document !== 'undefined') {
    return;
  }

  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>');
  const { window } = dom;

  const globalObject = globalThis as any;
  globalObject.window = window;
  globalObject.document = window.document;
  globalObject.HTMLElement = window.HTMLElement;
  globalObject.Node = window.Node;
  globalObject.FormData = window.FormData;
  globalObject.MutationObserver = window.MutationObserver;
  globalObject.getComputedStyle = window.getComputedStyle.bind(window);
  globalObject.requestAnimationFrame = window.requestAnimationFrame
    ? window.requestAnimationFrame.bind(window)
    : ((callback: FrameRequestCallback) => window.setTimeout(() => callback(Date.now()), 16) as unknown as number);
  globalObject.cancelAnimationFrame = window.cancelAnimationFrame
    ? window.cancelAnimationFrame.bind(window)
    : ((handle: number) => window.clearTimeout(handle));

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: window.navigator
  });
}

export async function runRegisteredTests() {
  let failures = 0;
  // TEST_FILTER runs only tests whose name contains the keyword, so agents can check one item quickly.
  const filter = process.env.TEST_FILTER?.trim().toLowerCase();
  const selected = filter ? tests.filter(({ name }) => name.toLowerCase().includes(filter)) : tests;
  if (filter && selected.length === 0) {
    throw new Error(`TEST_FILTER "${filter}" matched no tests`);
  }

  for (const { name, fn } of selected) {
    try {
      await fn();
      console.log(`✓ ${name}`);
    } catch (error) {
      failures += 1;
      console.error(`✗ ${name}`);
      console.error(error);
    }
  }

  if (failures > 0) {
    throw new Error(`${failures} test(s) failed`);
  }
}
