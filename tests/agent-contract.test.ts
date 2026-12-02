import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { assert, runRegisteredTests, test } from './test-harness';
import {
  isChecklistComplete,
  loadRepositoryChecklists,
  loadRepositoryContract,
  ROLE_PATHS,
  validateChecklist,
  validateWorkflowContract,
  type Checklist
} from './agent-contract';

test('agent workflow files agree on roles, tools, and edit scopes', () => {
  assert.deepEqual(validateWorkflowContract(loadRepositoryContract()), []);
});

test('agent workflow contract rejects a missing role, a renamed role, and an editing Orchestrator', () => {
  const files = { ...loadRepositoryContract() };
  delete files[ROLE_PATHS.Verifier];
  files[ROLE_PATHS.Designer] = files[ROLE_PATHS.Designer]!.replace('name: Designer', 'name: Planner');
  files[ROLE_PATHS.Orchestrator] = files[ROLE_PATHS.Orchestrator]!.replace("tools: ['agent',", "tools: ['edit', 'agent',");
  const problems = validateWorkflowContract(files);
  assert.ok(problems.includes('ROLE_FILE_MISSING:Verifier'));
  assert.ok(problems.includes('ROLE_NAME_MISMATCH:Designer'));
  assert.ok(problems.includes('TOOL_FORBIDDEN:Orchestrator:edit'));
});

test('every repository completion checklist is structurally valid', () => {
  for (const [path, checklist] of Object.entries(loadRepositoryChecklists())) {
    assert.deepEqual(validateChecklist(checklist), [], path);
  }
});

test('checklist validation rejects unsourced, untested, unevidenced, and unexplained items', () => {
  const checklist: Checklist = {
    task: 'sample',
    request: 'sample request',
    spec: 'spec/sample.md',
    status: 'Approved',
    items: [
      { id: 'C-01', layer: 'logic', source: '', then: 'x', status: 'todo' },
      { id: 'C-02', layer: 'ui', source: 'docs/design/02_ui.md', then: 'x', status: 'done', implementedIn: ['src/a.tsx'], dependsOn: ['C-09'] },
      { id: 'C-03', layer: 'logic', source: 'docs/rules/03_economy.md', then: 'x', status: 'verified', implementedIn: ['src/a.ts'], test: 't' },
      { id: 'C-04', layer: 'doc', source: 'docs/README.md', then: 'x', status: 'gap' }
    ]
  };
  assert.deepEqual(validateChecklist(checklist), [
    'ITEM_SOURCE_MISSING:C-01',
    'ITEM_DEPENDENCY_UNKNOWN:C-02:C-09',
    'ITEM_TEST_MISSING:C-02',
    'ITEM_EVIDENCE_MISSING:C-03',
    'ITEM_NOTE_MISSING:C-04'
  ]);
  assert.equal(isChecklistComplete(checklist), false);

  const done: Checklist = {
    ...checklist,
    items: [{ id: 'C-01', layer: 'doc', source: 'docs/README.md', then: 'x', status: 'verified', implementedIn: ['docs/README.md'], evidence: 'read §6' }]
  };
  assert.equal(isChecklistComplete(done), true);
  assert.equal(isChecklistComplete({ ...done, status: 'Draft' }), false);
});

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) {
  runRegisteredTests().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
