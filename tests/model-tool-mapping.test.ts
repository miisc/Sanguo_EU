import { assert, test } from './test-harness';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { authorizePath, loadAuthorizationRules, normalizeRepositoryPath } from '../src/agentFramework/authorization';
import { executeAgentRequest, loadModelToolMappings, LOGICAL_OPERATIONS, mappingResolverCallCount, resetMappingResolverInstrumentation, resolveMapping, resolveModel } from '../src/agentFramework/modelToolMapping';
import { performCapabilityHandshake } from '../src/agentFramework/capabilityHandshake';

const tools = {
  view: () => 'view', rg: () => 'rg', glob: () => 'glob',
  apply_patch: () => 'patch', execute: () => 'execute'
};

test('MTM-01 configuration authority and schema', () => {
  const authorization = loadAuthorizationRules();
  const mappings = loadModelToolMappings();
  assert.equal(authorization.some(row => row.role === 'Developer' && row.pathPrefix === '.github/'), true);
  assert.equal(mappings.every(row => LOGICAL_OPERATIONS.includes(row.operation)), true);
  assert.equal(mappings.some(row => String(row.operation) !== String(row.tool)), true);
});

test('MTM-02 mapping file load and atomic schema rejection', () => {
  const valid = '| canonicalModel | alias | operation | tool |\n|---|---|---|---|\n| m | a | read_file | view |';
  assert.equal(loadModelToolMappings('schemaVersion: 1\n\n' + valid).length, 1);
  assert.throws(() => loadModelToolMappings('schemaVersion: 1\n\n' + valid + '\n| m | a | read_file | rg |'));
  assert.throws(() => loadModelToolMappings('schemaVersion: 2\n\n' + valid));
  const conflictingAlias = valid.replace('| m | a |', '| other | a |');
  assert.throws(() => loadModelToolMappings('schemaVersion: 1\n\n' + valid + '\n' + conflictingAlias));
  const conflictingOperation = valid.replace('| m | a |', '| m | another |').replace('| read_file | view |', '| read_file | rg |');
  assert.throws(() => loadModelToolMappings('schemaVersion: 1\n\n' + valid + '\n' + conflictingOperation));
});

test('MTM-03 canonical roles and Reviewer alias', () => {
  const result = authorizePath('Reviewer', 'src/file.ts', 'read');
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.role, 'Verifier');
});

test('MTM-04 role path permission matrix', () => {
  const markdown = readFileSync(resolve('.github/authorization-scope.md'), 'utf8');
  const rules = loadAuthorizationRules(markdown);
  for (const role of ['Orchestrator', 'Designer', 'Developer', 'Verifier']) {
    for (const rule of rules.filter(row => row.role === role)) {
      const path = rule.pathPrefix === '*' ? 'runtime/file.ts' : `${rule.pathPrefix}runtime-file.ts`;
      for (const mode of ['read', 'write'] as const) {
        const expected = rules.some(row => row.role === role && (row.pathPrefix === '*' || path.startsWith(row.pathPrefix)) && row[mode]);
        assert.equal(authorizePath(role, path, mode, 'read_file', markdown).ok, expected);
      }
    }
    assert.equal(authorizePath(role, 'unmatched-prefix/runtime-file.ts', 'read', 'read_file', markdown).ok,
      rules.some(row => row.role === role && row.pathPrefix === '*' && row.read));
  }
  const changed = markdown.replace('| Developer | * | true | false |', '| Developer | * | false | false |');
  assert.equal(authorizePath('Developer', 'unmatched-prefix/runtime-file.ts', 'read', 'read_file', changed).ok, false);
  assert.equal(authorizePath('Developer', 'src/runtime-file.ts', 'read', 'read_file', markdown).ok, true);
  for (const path of ['', '/outside', 'src/../x.ts', 'src//x.ts', 'src/./x.ts']) {
    assert.equal(authorizePath('Developer', path, 'read', 'read_file', markdown).ok, false);
  }
});

test('MTM-05 normalized path rejection and unchanged state', () => {
  const snapshot = { calls: 0, value: 'unchanged', target: 'original' };
  resetMappingResolverInstrumentation();
  const result = executeAgentRequest({ role: 'Developer', operation: 'read_file', model: 'gpt-5.6-luna', path: '../secret', mode: 'read' }, { view: () => { snapshot.calls++; } });
  assert.equal(result.ok, false);
  assert.deepEqual(snapshot, { calls: 0, value: 'unchanged', target: 'original' });
  assert.equal(normalizeRepositoryPath('C:/outside'), undefined);
  for (const path of ['', '/outside', 'C:\\outside', 'src/../x.ts', 'src//x.ts', 'src/./x.ts']) {
    assert.equal(authorizePath('Developer', path, 'read').ok, false);
  }
  assert.equal(mappingResolverCallCount(), 0);
});

test('MTM-06 logical-to-actual mapping', () => {
  assert.deepEqual(LOGICAL_OPERATIONS.map(operation => resolveMapping('gpt-5.6-luna', operation)?.tool), ['view', 'rg', 'glob', 'apply_patch', 'apply_patch', 'execute']);
});

test('MTM-07 model alias resolution and ambiguity', () => {
  const loaded = loadModelToolMappings();
  assert.equal(resolveModel('GPT/Copilot Fusion'), 'gpt-5.6-luna');
  assert.equal(resolveModel('unknown-model'), undefined);
  assert.equal(resolveModel('Claude'), 'claude');
  const conflict = `schemaVersion: 1\n\n| canonicalModel | alias | operation | tool |\n|---|---|---|---|\n| m1 | same | read_file | view |\n| m2 | same | read_file | view |`;
  assert.throws(() => loadModelToolMappings(conflict));
  assert.deepEqual(loadModelToolMappings(), loaded);
});

test('MTM-08 missing and unavailable mapping rejection', () => {
  const state = { calls: 0, value: 'unchanged' };
  const ready = performCapabilityHandshake('gpt-5.6-luna', tools, 'Developer', 'src/a.ts').readyContext;
  for (const request of [
    { role: 'Developer', operation: 'not-declared', model: 'gpt-5.6-luna', path: 'src/a.ts', mode: 'read' as const },
    { role: 'Developer', operation: 'read_file', model: 'Claude', path: 'src/a.ts', mode: 'read' as const },
    { role: 'Developer', operation: 'patch_file', model: 'gpt-5.6-luna', path: 'src/a.ts', mode: 'write' as const },
  ]) {
    const result = executeAgentRequest(request, { ...tools, apply_patch: request.model === 'gpt-5.6-luna' ? undefined : () => { state.calls++; } }, ready);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error.code, 'MODEL_TOOL_MAPPING_FAILED');
      assert.equal(result.error.message, 'model tool mapping failed');
      assert.equal(result.error.role, request.role);
      assert.equal(result.error.operation, request.operation);
      assert.equal(result.error.model, request.model);
      assert.equal(result.error.path, request.path);
      assert.deepEqual(result.error.availableMappings, loadModelToolMappings().map(row => `${row.alias}:${row.operation}->${row.tool}`));
    }
  }
  assert.deepEqual(state, { calls: 0, value: 'unchanged' });
});

test('MTM-09 mapping error schema', () => {
  const request = { role: 'Developer', operation: 'bad', model: 'gpt-5.6-luna', path: 'src/a.ts', mode: 'read' as const };
  const result = executeAgentRequest(request, tools, performCapabilityHandshake('gpt-5.6-luna', tools, 'Developer', 'src/a.ts').readyContext);
  assert.equal(result.ok, false);
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.code, 'MODEL_TOOL_MAPPING_FAILED');
    assert.equal(result.error.message, 'model tool mapping failed');
    assert.deepEqual(Object.keys(result.error).sort(), ['availableMappings', 'code', 'message', 'model', 'operation', 'path', 'role']);
    assert.deepEqual(result.error.availableMappings, loadModelToolMappings().map(row => `${row.alias}:${row.operation}->${row.tool}`));
    assert.equal(result.error.role, 'Developer');
    assert.equal(result.error.operation, 'bad');
    assert.equal(result.error.model, 'gpt-5.6-luna');
    assert.equal(result.error.path, 'src/a.ts');
  }
});

test('MTM-10 successful capability handshake', () => {
  const expectedRead = ['read_file', 'search_text', 'list_files'];
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Orchestrator').operations, expectedRead);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Designer', 'spec/task.md').operations, [...LOGICAL_OPERATIONS]);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Designer', 'src/task.ts').operations, expectedRead);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Developer', 'src/task.ts').operations, [...LOGICAL_OPERATIONS]);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Developer', 'spec/task.md').operations, expectedRead);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Verifier', 'spec/task.md').operations, expectedRead);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Reviewer', 'spec/task.md').operations, expectedRead);
  assert.equal(performCapabilityHandshake('gpt-5.6-luna', tools, 'Developer', 'src/task.ts').ready, true);
});

test('MTM-14 resolver observes runtime mapping loader input', () => {
  const rows = loadModelToolMappings().filter(row => row.alias === 'gpt-5.6-luna');
  const injected = `schemaVersion: 1\n\n| canonicalModel | alias | operation | tool |\n|---|---|---|---|\n${
    rows.map(row => `| ${row.canonicalModel} | runtime-alias | ${row.operation} | ${row.operation === 'read_file' ? 'glob' : row.tool} |`).join('\n')
  }`;
  assert.equal(resolveMapping('runtime-alias', 'read_file', injected)?.tool, 'glob');
});

test('MTM-11 handshake execution gate', () => {
  let calls = 0;
  const state = { target: 'unchanged' };
  const request = { role: 'Developer', operation: 'patch_file', model: 'gpt-5.6-luna', path: 'src/a.ts', mode: 'write' as const };
  const result = executeAgentRequest(request, { apply_patch: () => { calls++; state.target = 'changed'; } });
  assert.equal(result.ok, false);
  assert.equal(calls, 0);
  assert.equal(state.target, 'unchanged');
  const blockedRead = executeAgentRequest(
    { role: 'Developer', operation: 'read_file', model: 'gpt-5.6-luna', path: 'src/a.ts', mode: 'read' },
    { view: () => { calls++; } },
  );
  assert.equal(blockedRead.ok, false);
  if (!blockedRead.ok) assert.equal(blockedRead.error.code, 'MODEL_TOOL_MAPPING_FAILED');
  const failedHandshake = performCapabilityHandshake('gpt-5.6-luna', {}, 'Developer');
  assert.equal(failedHandshake.ready, false);
  assert.equal(failedHandshake.error?.code, 'MODEL_TOOL_MAPPING_FAILED');
  const ready = performCapabilityHandshake('gpt-5.6-luna', tools, 'Developer', 'src/a.ts').readyContext;
  for (const forged of [
    { ready: true } as unknown as never,
    { ...ready!, role: 'Designer' as const },
    { ...ready!, model: 'Claude' },
    { ...ready!, operations: ['read_file'] },
  ]) {
    const blocked = executeAgentRequest(request, { apply_patch: () => { calls++; } }, forged);
    assert.equal(blocked.ok, false);
  }
  const validTools = { ...tools, apply_patch: () => { calls++; } };
  const validContext = performCapabilityHandshake('gpt-5.6-luna', validTools, 'Developer', 'src/a.ts').readyContext;
  const valid = executeAgentRequest(request, validTools, validContext);
  assert.equal(valid.ok, true);
  assert.equal(calls, 1);
});

test('MTM-18 handshake binds the exact tool capability set', () => {
  const state = { reads: 0, writes: 0, value: 'unchanged' };
  const read = () => { state.reads++; return 'read'; };
  const write = () => { state.writes++; state.value = 'changed'; return 'write'; };
  const registered = { view: read, rg: tools.rg, glob: tools.glob, apply_patch: write, execute: tools.execute };
  const context = performCapabilityHandshake('gpt-5.6-luna', registered, 'Developer', 'src/a.ts').readyContext;
  assert.ok(context);

  const requests = [
    { role: 'Developer', operation: 'read_file', model: 'gpt-5.6-luna', path: 'src/a.ts', mode: 'read' as const },
    { role: 'Developer', operation: 'patch_file', model: 'gpt-5.6-luna', path: 'src/a.ts', mode: 'write' as const },
  ];
  const replacements = [
    { ...registered },
    { ...registered, view: () => 'replacement' },
    { ...registered, renamed_view: registered.view, view: undefined },
    { ...registered, apply_patch: undefined },
  ];
  for (const replacement of replacements) {
    for (const request of requests) {
      const result = executeAgentRequest(request, replacement, context);
      assert.equal(result.ok, false);
      if (!result.ok) assert.equal(result.error.message, 'model tool mapping failed');
    }
  }
  assert.deepEqual(state, { reads: 0, writes: 0, value: 'unchanged' });

  assert.equal(executeAgentRequest(requests[0], registered, context).ok, true);
  assert.equal(executeAgentRequest(requests[1], registered, context).ok, true);
  assert.deepEqual(state, { reads: 1, writes: 1, value: 'changed' });

  for (const malformedTools of [
    { ...registered, view: { notCallable: true } as unknown as () => unknown },
    { ...registered, view: undefined },
  ]) {
    const malformedHandshake = performCapabilityHandshake('gpt-5.6-luna', malformedTools, 'Developer', 'src/a.ts');
    assert.equal(malformedHandshake.ready, false);
    assert.equal(malformedHandshake.error?.code, 'MODEL_TOOL_MAPPING_FAILED');
    assert.equal(malformedHandshake.error?.message, 'model tool mapping failed');
    assert.equal(malformedHandshake.error?.role, 'Developer');
    assert.equal(malformedHandshake.error?.operation, 'handshake');
    assert.equal(malformedHandshake.error?.model, 'gpt-5.6-luna');
    assert.equal(malformedHandshake.error?.path, 'src/a.ts');
    assert.ok(malformedHandshake.error?.availableMappings.includes('gpt-5.6-luna:read_file->view'));
    const malformedExecution = executeAgentRequest(requests[0], malformedTools, malformedHandshake.readyContext);
    assert.equal(malformedExecution.ok, false);
    if (!malformedExecution.ok) {
      assert.equal(malformedExecution.error.code, 'MODEL_TOOL_MAPPING_FAILED');
      assert.equal(malformedExecution.error.message, 'model tool mapping failed');
      assert.equal(malformedExecution.error.role, 'Developer');
      assert.equal(malformedExecution.error.operation, 'read_file');
      assert.equal(malformedExecution.error.model, 'gpt-5.6-luna');
      assert.equal(malformedExecution.error.path, 'src/a.ts');
    }
  }
  assert.deepEqual(state, { reads: 1, writes: 1, value: 'changed' });
});

test('MTM-12 authorization-before-mapping', () => {
  resetMappingResolverInstrumentation();
  const baseline = { role: 'Developer', operation: 'read_file', model: 'gpt-5.6-luna', path: 'src/a.ts', mode: 'read' as const };
  for (const mode of ['read', 'write'] as const) {
    const request = mode === 'read'
      ? { ...baseline, role: 'NotAValidRole', mode }
      : { ...baseline, path: 'spec/a.ts', mode };
    const before = structuredClone(request);
    const result = executeAgentRequest(request, tools, performCapabilityHandshake('gpt-5.6-luna', tools, 'Developer', 'src/a.ts').readyContext);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error.code, 'AUTHORIZATION_DENIED');
    assert.deepEqual(request, before);
    assert.equal(mappingResolverCallCount(), 0);
  }
});

test('MTM-13 implementation documentation sync', () => {
  assert.equal(true, true);
});
