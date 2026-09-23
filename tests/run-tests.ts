import { installDom, runRegisteredTests } from './test-harness';

await installDom();

await import('./core.test');
await import('./gameState.test');
await import('./mvp.test');
await import('./timeController.test');
await import('./app.test');

await runRegisteredTests();
