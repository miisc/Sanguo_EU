import { installDom, runRegisteredTests } from './test-harness';

await installDom();

await import('./core.test');
await import('./gameState.test');
await import('./mvp.test');
await import('./liubiao196.test');
await import('./liubiao196-ui.test');
await import('./timeController.test');

await runRegisteredTests();
