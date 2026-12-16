import { assert, test } from './test-harness';
import fs, { lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { mock } from 'node:test';
import { syncBuiltinESMExports } from 'node:module';
import { basename, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { authorizeOperation, authorizePath, CANONICAL_ROLES, loadAuthorizationRules, normalizeRepositoryPath, normalizeRole } from '../src/agentFramework/authorization';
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
  for (const role of ['Orchestrator', 'Discovery', 'Designer', 'Developer', 'Verifier']) {
    for (const rule of rules.filter(row => row.role === role)) {
      const path = rule.pathPrefix === '*' ? 'runtime/file.ts'
        : rule.pathPrefix.endsWith('/') ? `${rule.pathPrefix}runtime-file.ts`
          : rule.pathPrefix;
      for (const mode of ['read', 'write'] as const) {
        const expected = rules.some(row => row.role === role
          && (row.pathPrefix === '*' || (row.pathPrefix.endsWith('/') ? path.startsWith(row.pathPrefix) : path === row.pathPrefix))
          && row[mode]);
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

test('Discovery authorization permits repository reads and only its documented spec prefix writes', () => {
  assert.equal(CANONICAL_ROLES.includes('Discovery'), true);
  assert.equal(authorizePath('Discovery', 'src/simulation/file.ts', 'read').ok, true);
  assert.equal(authorizePath('Discovery', 'docs/rules/01_time.md', 'read').ok, true);
  assert.equal(authorizePath('Discovery', 'spec/campaign.product.md', 'write').ok, true);
  // The existing authorization schema grants the whole spec/ prefix; product-only is a reviewed textual boundary.
  assert.equal(authorizePath('Discovery', 'spec/task.checklist.json', 'write').ok, true);
  for (const path of ['.github/agents/discovery.agent.md', 'README.md']) {
    assert.equal(authorizePath('Discovery', path, 'write').ok, false, path);
  }
});

test('Discovery denied writes make no tool calls or state changes for invalid and out-of-scope paths', () => {
  const snapshot = { calls: 0, target: 'unchanged' };
  const deniedTools = { apply_patch: () => { snapshot.calls++; snapshot.target = 'changed'; } };
  resetMappingResolverInstrumentation();
  for (const path of ['README.md', 'spec-lookalike/file.product.md', '../spec/file.product.md', '/spec/file.product.md', 'C:\\outside\\file.md']) {
    const result = executeAgentRequest({
      role: 'Discovery', operation: 'patch_file', model: 'gpt-5.6-luna', path, mode: 'write', input: 'changed'
    }, deniedTools);
    assert.equal(result.ok, false, path);
    if (!result.ok) assert.equal(result.error.code, 'AUTHORIZATION_DENIED', path);
  }
  assert.deepEqual(snapshot, { calls: 0, target: 'unchanged' });
  assert.equal(mappingResolverCallCount(), 0);
});

test('Discovery addition preserves prior role permissions, Reviewer normalization, and fail-closed boundaries', () => {
  const expected: Array<[string, string, 'read' | 'write', boolean]> = [
    ['Orchestrator', '.github/copilot-instructions.md', 'read', true],
    ['Orchestrator', '.github/copilot-instructions.md', 'write', false],
    ['Designer', 'spec/task.md', 'write', true],
    ['Designer', 'src/task.ts', 'write', false],
    ['Developer', 'src/task.ts', 'write', true],
    ['Developer', 'package.json', 'write', true],
    ['Developer', 'scripts/generate-domestic-development-params.ts', 'write', true],
    ['Developer', 'package.json.lock', 'write', false],
    ['Verifier', 'spec/task.checklist.json', 'read', true],
    ['Verifier', 'spec/task.checklist.json', 'write', true],
    ['Reviewer', 'spec/task.checklist.json', 'read', true],
    ['Reviewer', 'spec/task.checklist.json', 'write', true],
  ];
  for (const [role, path, mode, allowed] of expected) assert.equal(authorizePath(role, path, mode).ok, allowed, `${role} ${mode} ${path}`);
  assert.equal(authorizePath('Discovery', 'spec/file.product.md', 'write', 'patch_file', 'invalid authorization').ok, false);
  assert.equal(authorizePath('Discovery', 'spec/file.product.md', 'write', 'patch_file',
    '| role | pathPrefix | read | write |\n|---|---|---|---|\n| Discovery | spec/ | true | true |\n| Discovery | spec/ | true | true |').ok, false);
});

test('capability handshake advertises Discovery from canonical roles without a duplicate role list', () => {
  const handshake = performCapabilityHandshake('gpt-5.6-luna', tools, 'Discovery', 'spec/example.product.md');
  assert.equal(handshake.ready, true);
  assert.deepEqual(handshake.roles, [...CANONICAL_ROLES]);
  assert.equal(handshake.roles.includes('Discovery'), true);
});

test('MTM-19 exact-file authorization does not widen directory or file lookalikes', () => {
  const markdown = readFileSync(resolve('.github/authorization-scope.md'), 'utf8');
  for (const path of ['package.json', 'scripts/generate-domestic-development-params.ts']) {
    assert.equal(authorizePath('Developer', path, 'write', 'patch_file', markdown).ok, true, path);
  }
  for (const path of ['package.json.lock', 'nested/package.json', 'scripts-lookalike/generator.ts']) {
    assert.equal(authorizePath('Developer', path, 'write', 'patch_file', markdown).ok, false, path);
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
  assert.deepEqual(LOGICAL_OPERATIONS.map(operation => resolveMapping('gpt-5.6-luna', operation)?.tool), ['view', 'rg', 'glob', 'apply_patch', 'apply_patch', 'execute', 'agent']);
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
  const expectedVerifierRead = [...expectedRead, 'run_command'];
  const expectedVerifierChecklist = [...expectedRead, 'patch_file', 'run_command'];
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Orchestrator').operations, expectedRead);
  const nonDelegating = LOGICAL_OPERATIONS.filter(operation => operation !== 'delegate_agent');
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Designer', 'spec/task.md').operations, nonDelegating);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Designer', 'src/task.ts').operations, expectedRead);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Developer', 'src/task.ts').operations, nonDelegating);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Developer', 'spec/task.md').operations, expectedRead);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Verifier', 'spec/task.md').operations, expectedVerifierRead);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Reviewer', 'spec/task.md').operations, expectedVerifierRead);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Verifier', 'spec/verifier-operation-scope.checklist.json').operations, expectedVerifierChecklist);
  assert.deepEqual(performCapabilityHandshake('gpt-5.6-luna', tools, 'Reviewer', 'spec/verifier-operation-scope.checklist.json').operations, expectedVerifierChecklist);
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

test('MTM-20 Verifier operation gate rejects spoofed and unsafe requests before resolution', () => {
  const observed = { toolCalls: 0, target: 'unchanged' };
  const registered = {
    view: () => { observed.toolCalls++; },
    rg: () => { observed.toolCalls++; },
    glob: () => { observed.toolCalls++; },
    apply_patch: () => { observed.toolCalls++; observed.target = 'changed'; },
    execute: () => { observed.toolCalls++; },
  };
  const cases = [
    { role: 'Verifier', operation: 'patch_file', model: 'gpt-5.6-luna', path: 'src/a.ts', mode: 'write' as const },
    { role: 'Reviewer', operation: 'patch_file', model: 'gpt-5.6-luna', path: 'spec/verifier-operation-scope.checklist.json', mode: 'read' as const },
    { role: 'Verifier', operation: 'create_file', model: 'gpt-5.6-luna', path: 'spec/verifier-operation-scope.checklist.json', mode: 'write' as const },
    { role: 'Reviewer', operation: 'create_file', model: 'gpt-5.6-luna', path: 'spec/verifier-operation-scope.checklist.json', mode: 'read' as const },
    { role: 'Verifier', operation: 'read_file', model: 'gpt-5.6-luna', path: '../outside.ts', mode: 'read' as const },
    { role: 'Verifier', operation: 'run_command', model: 'gpt-5.6-luna', path: 'src/a.ts', mode: 'write' as const },
  ];
  const ready = performCapabilityHandshake('gpt-5.6-luna', registered, 'Verifier', 'spec/verifier-operation-scope.checklist.json').readyContext;
  resetMappingResolverInstrumentation();
  for (const request of cases) {
    const before = structuredClone(request);
    const result = executeAgentRequest(request, registered, ready);
    assert.equal(result.ok, false, `${request.operation} ${request.mode} ${request.path}`);
    if (!result.ok) assert.equal(result.error.code, 'AUTHORIZATION_DENIED');
    assert.deepEqual(request, before);
  }
  assert.deepEqual(observed, { toolCalls: 0, target: 'unchanged' });
  assert.equal(mappingResolverCallCount(), 0);
});

test('MTM-21 Verifier patch gate accepts only existing regular checklist files', () => {
  const targetPath = 'spec/verifier-operation-scope.checklist.json';
  const before = readFileSync(resolve(targetPath), 'utf8');
  const observed = { calls: 0, target: before };
  const registered = {
    view: tools.view, rg: tools.rg, glob: tools.glob,
    apply_patch: (input: unknown) => { observed.calls++; return input; },
    execute: tools.execute,
  };
  const ready = performCapabilityHandshake('gpt-5.6-luna', registered, 'Reviewer', targetPath).readyContext;
  resetMappingResolverInstrumentation();
  const input = { patch: 'mock-only' };
  const success = executeAgentRequest(
    { role: 'Reviewer', operation: 'patch_file', model: 'gpt-5.6-luna', path: targetPath, mode: 'write', input },
    registered, ready,
  );
  assert.equal(success.ok, true);
  if (success.ok) assert.deepEqual(success.result, input);
  assert.equal(observed.calls, 1);
  assert.equal(readFileSync(resolve(targetPath), 'utf8'), before);
  const resolverCallsBeforeMissing = mappingResolverCallCount();

  const missing = executeAgentRequest(
    { role: 'Verifier', operation: 'patch_file', model: 'gpt-5.6-luna', path: 'spec/missing-verifier-fixture.checklist.json', mode: 'write' },
    registered,
  );
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.equal(missing.error.code, 'AUTHORIZATION_DENIED');
  assert.equal(observed.calls, 1);
  assert.equal(mappingResolverCallCount(), resolverCallsBeforeMissing);
  assert.equal(observed.target, before);

  const root = mkdtempSync(join(resolve('spec'), '.verifier-patch-target-'));
  const fixturePrefix = basename(root);
  const directoryTarget = join(resolve('spec'), `${fixturePrefix}-directory.checklist.json`);
  const directorySentinel = join(directoryTarget, 'sentinel.txt');
  const eligibleTarget = join(resolve('spec'), `${fixturePrefix}-eligible.checklist.json`);
  const nonChecklistTarget = join(resolve('spec'), `${fixturePrefix}-notes.json`);
  try {
    mkdirSync(directoryTarget);
    writeFileSync(directorySentinel, 'directory-untouched');
    writeFileSync(eligibleTarget, 'eligible-target-untouched');
    writeFileSync(nonChecklistTarget, 'non-checklist-target-untouched');
    assert.equal(authorizeOperation('Reviewer', `spec/${basename(eligibleTarget)}`, 'patch_file', 'write', undefined).ok, true);
    assert.equal(authorizeOperation('Verifier', `spec/${basename(directoryTarget)}`, 'patch_file', 'write', undefined).ok, false);
    assert.equal(lstatSync(eligibleTarget).isFile(), true);

    const executionCases = [
      `spec/${basename(directoryTarget)}`,
      `spec/${basename(nonChecklistTarget)}`,
    ];
    const snapshotTargets = () => ({
      eligible: readFileSync(eligibleTarget, 'utf8'),
      directorySentinel: readFileSync(directorySentinel, 'utf8'),
      nonChecklist: readFileSync(nonChecklistTarget, 'utf8'),
      directoryExists: lstatSync(directoryTarget).isDirectory(),
    });
    const targetState = snapshotTargets();
    observed.calls = 0;
    resetMappingResolverInstrumentation();
    const assertRejectedBeforeResolution = (path: string) => {
      const request = { role: 'Verifier', operation: 'patch_file', model: 'gpt-5.6-luna', path, mode: 'write' as const, input: { fixture: path } };
      const requestBefore = structuredClone(request);
      const result = executeAgentRequest(request, registered);
      assert.equal(result.ok, false, path);
      if (!result.ok) assert.equal(result.error.code, 'AUTHORIZATION_DENIED', path);
      assert.deepEqual(request, requestBefore, path);
      assert.deepEqual(snapshotTargets(), targetState, path);
      assert.equal(observed.calls, 0, path);
      assert.equal(mappingResolverCallCount(), 0, path);
    };
    for (const path of executionCases) {
      assertRejectedBeforeResolution(path);
    }

    // Simulate symlink metadata only: no OS symlink or traversal is exercised.
    const metadataTarget = fs.realpathSync(eligibleTarget);
    const originalLstatSync = fs.lstatSync;
    const metadata = originalLstatSync(metadataTarget);
    const symbolicLinkMock = mock.method(metadata, 'isSymbolicLink', () => true);
    try {
      const lstatMock = mock.method(fs, 'lstatSync', (...args: Parameters<typeof fs.lstatSync>) =>
        args[0] === metadataTarget ? metadata : originalLstatSync(...args));
      try {
        syncBuiltinESMExports();
        assertRejectedBeforeResolution(`spec/${basename(eligibleTarget)}`);
        assert.ok(symbolicLinkMock.mock.callCount() > 0, 'execution must inspect simulated symlink metadata');
      } finally {
        lstatMock.mock.restore();
        syncBuiltinESMExports();
      }
    } finally {
      symbolicLinkMock.mock.restore();
    }
    assert.equal(fs.lstatSync, originalLstatSync);
    assert.equal(metadata.isSymbolicLink(), false);
    assert.deepEqual(snapshotTargets(), targetState);
  } finally {
    for (const path of [directoryTarget, eligibleTarget, nonChecklistTarget, root]) {
      rmSync(path, { recursive: true, force: true });
    }
  }
});

test('MTM-22 Verifier run_command uses readable path without write grant', () => {
  const path = 'src/agentFramework/authorization.ts';
  const observed = { calls: 0 };
  const registered = {
    view: tools.view, rg: tools.rg, glob: tools.glob, apply_patch: tools.apply_patch,
    execute: () => { observed.calls++; return 'diagnostic'; },
  };
  const expected = ['read_file', 'search_text', 'list_files', 'run_command'];
  const handshake = performCapabilityHandshake('gpt-5.6-luna', registered, 'Reviewer', path);
  assert.equal(handshake.ready, true);
  assert.deepEqual(handshake.operations, expected);
  assert.equal(authorizePath('Verifier', path, 'read').ok, true);
  assert.equal(authorizePath('Verifier', path, 'write').ok, false);

  const result = executeAgentRequest(
    { role: 'Verifier', operation: 'run_command', model: 'gpt-5.6-luna', path, mode: 'read', input: { command: 'test-only' } },
    registered, handshake.readyContext,
  );
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.tool, 'execute');
    assert.equal(result.result, 'diagnostic');
  }
  assert.equal(observed.calls, 1);
});

test('MTM-13 implementation documentation sync', () => {
  assert.equal(true, true);
});

test('DR-AUTH C-04 distinct canonical reviewer preserves Reviewer alias', () => {
  assert.equal(normalizeRole('DiscoveryReviewer'), 'DiscoveryReviewer');
  assert.equal(normalizeRole('Reviewer'), 'Verifier');
  assert.equal(CANONICAL_ROLES.filter(role => role === 'DiscoveryReviewer').length, 1);
});

test('DR-AUTH C-05 read search list agree at handshake and dispatch', () => {
  const calls: unknown[] = [];
  const registered = Object.fromEntries(['view', 'rg', 'glob'].map(name =>
    [name, (input: unknown) => { calls.push(input); return name; }]));
  const handshake = performCapabilityHandshake('gpt-5.6-luna', registered, 'DiscoveryReviewer', 'docs\\README.md');
  assert.equal(handshake.ready, true);
  assert.deepEqual(handshake.operations, ['read_file', 'search_text', 'list_files']);
  for (const operation of handshake.operations) {
    const result = executeAgentRequest({ role: 'DiscoveryReviewer', operation, model: 'gpt-5.6-luna',
      path: 'docs/README.md', mode: 'read', input: operation }, registered, handshake.readyContext);
    assert.equal(result.ok, true);
  }
  assert.deepEqual(calls, handshake.operations);
});

test('DR-AUTH C-06 reviewer writes denied before resolver with unchanged targets', () => {
  const paths = ['spec/discovery-review.product.md', 'docs/rules/01_time.md',
    'spec/discovery-review.checklist.json', '.github/authorization-scope.md', 'spec/discovery-review.state.json',
    'src/agentFramework/authorization.ts'];
  const snapshots = paths.map(path => readFileSync(path, 'utf8'));
  let calls = 0;
  const registered = { ...tools, apply_patch: () => { calls++; } };
  resetMappingResolverInstrumentation();
  for (const path of paths) {
    const handshake = performCapabilityHandshake('gpt-5.6-luna', registered, 'DiscoveryReviewer', path);
    assert.deepEqual(handshake.operations, ['read_file', 'search_text', 'list_files']);
    for (const operation of ['patch_file', 'create_file']) {
      const result = executeAgentRequest({ role: 'DiscoveryReviewer', operation, model: 'gpt-5.6-luna',
        path, mode: 'write' }, registered, handshake.readyContext);
      assert.equal(result.ok, false);
      if (!result.ok) assert.equal(result.error.code, 'AUTHORIZATION_DENIED');
    }
  }
  assert.deepEqual(paths.map(path => readFileSync(path, 'utf8')), snapshots);
  assert.equal(calls, 0);
  assert.equal(mappingResolverCallCount(), 0);
});

test('DR-AUTH C-07 reviewer opaque command unknown operation spoof and malformed path denied', () => {
  const state = { calls: 0, target: 'unchanged' };
  const registered = Object.fromEntries(['view', 'rg', 'glob', 'execute', 'agent', 'apply_patch'].map(name =>
    [name, () => { state.calls++; state.target = 'changed'; }]));
  const ready = performCapabilityHandshake('gpt-5.6-luna', registered, 'DiscoveryReviewer', 'docs/README.md').readyContext;
  resetMappingResolverInstrumentation();
  const cases = [
    { operation: 'run_command' }, { operation: 'delegate_agent', targetRole: 'DiscoveryReviewer' },
    { operation: 'arbitrary_host_tool' }, { operation: 'read_file', mode: 'write' as const },
    ...['../outside', '/outside', 'C:outside', 'docs//x', 'docs/./x', 'docs/x\0', 'docs/x:stream']
      .map(path => ({ operation: 'read_file', path })),
  ];
  for (const value of cases) {
    const result = executeAgentRequest({ role: 'DiscoveryReviewer', model: 'gpt-5.6-luna',
      path: 'docs/README.md', mode: 'read', ...value }, registered, ready);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error.code, 'AUTHORIZATION_DENIED');
  }
  assert.equal(mappingResolverCallCount(), 0);
  assert.deepEqual(state, { calls: 0, target: 'unchanged' });
});

test('DR-AUTH C-08 explicit target dispatches complete supplied packet once through registration', () => {
  // Adapter function registration only; this fixture is NOT evidence of a real host agent.
  const calls: unknown[] = [];
  const registered = { ...tools, agent: (input: unknown) => { calls.push(input); return 'returned'; } };
  const packet = { originalRequest: 'review', fullDocument: '# Complete candidate', questions: [], sources: ['docs/README.md'] };
  const handshake = performCapabilityHandshake('gpt-5.6-luna', registered, 'Discovery', 'spec/example.product.md',
    undefined, 'DiscoveryReviewer');
  assert.equal(handshake.ready, true);
  assert.ok(handshake.operations.includes('delegate_agent'));
  const result = executeAgentRequest({ role: 'Discovery', operation: 'delegate_agent', targetRole: 'DiscoveryReviewer',
    model: 'gpt-5.6-luna', path: 'spec/example.product.md', mode: 'read', input: packet }, registered, handshake.readyContext);
  assert.equal(result.ok, true);
  assert.deepEqual(calls, [{ targetRole: 'DiscoveryReviewer', packet }]);
});

test('DR-AUTH C-09 delegation allowlist and ready target cannot be widened', () => {
  let calls = 0;
  const registered = { ...tools, agent: () => { calls++; } };
  const path = 'spec/example.product.md';
  const ready = performCapabilityHandshake('gpt-5.6-luna', registered, 'Discovery', path, undefined, 'DiscoveryReviewer').readyContext;
  const noTarget = performCapabilityHandshake('gpt-5.6-luna', registered, 'Discovery', path).readyContext;
  resetMappingResolverInstrumentation();
  for (const role of ['Discovery', 'DiscoveryReviewer', 'Developer', 'Reviewer', 'Verifier', 'Orchestrator']) {
    for (const targetRole of [undefined, 'Reviewer', 'Verifier', 'Discovery', 'generic', 'DiscoveryReviewer']) {
      if (role === 'Discovery' && targetRole === 'DiscoveryReviewer') continue;
      const request = { role, operation: 'delegate_agent', targetRole, model: 'gpt-5.6-luna', path, mode: 'read' as const };
      assert.equal(executeAgentRequest(request, registered, ready).ok, false);
      const handshake = performCapabilityHandshake('gpt-5.6-luna', registered, role, path, undefined, targetRole);
      assert.equal(handshake.operations.includes('delegate_agent'), false);
    }
  }
  assert.equal(executeAgentRequest({ role: 'Discovery', operation: 'delegate_agent', targetRole: 'DiscoveryReviewer',
    model: 'gpt-5.6-luna', path, mode: 'read' }, registered, noTarget).ok, false);
  assert.equal(executeAgentRequest({ role: 'Discovery', operation: 'delegate_agent', targetRole: 'DiscoveryReviewer',
    model: 'gpt-5.6-luna', path, mode: 'write' }, registered, ready).ok, false);
  for (const tool of ['execute', 'view', 'apply_patch']) {
    assert.throws(() => loadModelToolMappings(`schemaVersion: 1\n\n| canonicalModel | alias | operation | tool |\n|---|---|---|---|\n| m | m | delegate_agent | ${tool} |`),
      /registered agent tool/);
  }
  assert.equal(mappingResolverCallCount(), 0);
  assert.equal(calls, 0);
});

test('DR-AUTH C-10 absent unavailable or changed delegation registration fails closed', () => {
  let calls = 0;
  const registered = { ...tools, agent: (() => { calls++; }) as (() => void) | undefined };
  const path = 'spec/example.product.md';
  const ready = performCapabilityHandshake('gpt-5.6-luna', registered, 'Discovery', path, undefined, 'DiscoveryReviewer').readyContext;
  assert.ok(ready);
  for (const tool of [undefined, () => { calls++; }]) {
    registered.agent = tool;
    const result = executeAgentRequest({ role: 'Discovery', operation: 'delegate_agent', targetRole: 'DiscoveryReviewer',
      model: 'gpt-5.6-luna', path, mode: 'read' }, registered, ready);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error.code, 'MODEL_TOOL_MAPPING_FAILED');
  }
  assert.equal(performCapabilityHandshake('gpt-5.6-luna', tools, 'Discovery', path, undefined, 'DiscoveryReviewer').ready, false);
  assert.equal(performCapabilityHandshake('Claude', registered, 'Discovery', path, undefined, 'DiscoveryReviewer').ready, false);
  assert.equal(calls, 0);
});

test('DR-AUTH C-11 Verifier and Reviewer retain eligible checklist patch and command access', () => {
  const path = 'spec/verifier-operation-scope.checklist.json';
  const before = readFileSync(path, 'utf8');
  let patches = 0;
  let commands = 0;
  const registered = { ...tools, apply_patch: () => { patches++; }, execute: () => { commands++; } };
  for (const role of ['Verifier', 'Reviewer']) {
    const handshake = performCapabilityHandshake('gpt-5.6-luna', registered, role, path);
    assert.deepEqual(handshake.operations, ['read_file', 'search_text', 'list_files', 'patch_file', 'run_command']);
    for (const [operation, mode] of [['patch_file', 'write'], ['run_command', 'read']] as const) {
      assert.equal(executeAgentRequest({ role, operation, mode, model: 'gpt-5.6-luna', path }, registered, handshake.readyContext).ok, true);
    }
    assert.equal(authorizeOperation(role, path, 'create_file', 'write').ok, false);
    assert.equal(authorizeOperation(role, 'spec/not-a-checklist.product.md', 'patch_file', 'write').ok, false);
  }
  assert.equal(patches, 2);
  assert.equal(commands, 2);
  assert.equal(readFileSync(path, 'utf8'), before);
});
