import { installDom, runRegisteredTests } from './test-harness';

await installDom();

await import('./core.test');
await import('./gameState.test');
await import('./liubiao196.test');
await import('./player-faction-only.test');
await import('./player-faction-only-ui.test');
await import('./diplomacy-params.test');
await import('./liubiao196-ui.test');
await import('./timeController.test');
await import('./agent-contract.test');
await import('./model-tool-mapping.test');

await runRegisteredTests();
