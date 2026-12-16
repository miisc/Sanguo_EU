import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { assert, runRegisteredTests, test } from './test-harness';
import { authorizePath } from '../src/agentFramework/authorization';
import {
  isChecklistComplete,
  loadRepositoryChecklists,
  loadRepositoryContract,
  ROLE_PATHS,
  ROOT_CONTRACT_PATH,
  validateChecklist,
  validateProductWorkflowDocs,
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

  const missingDesignerExecute = { ...loadRepositoryContract() };
  missingDesignerExecute[ROLE_PATHS.Designer] = missingDesignerExecute[ROLE_PATHS.Designer]!
    .replace(", 'execute'", '');
  assert.ok(validateWorkflowContract(missingDesignerExecute).includes('TOOL_REQUIRED:Designer:execute'));
});

test('Discovery workflow contract rejects missing or altered identity, edit scope, and tools', () => {
  const baseline = loadRepositoryContract();
  const path = ROLE_PATHS.Discovery;
  const missing = { ...baseline };
  delete missing[path];
  assert.ok(validateWorkflowContract(missing).includes('ROLE_FILE_MISSING:Discovery'));

  const discovery = baseline[path]!;
  const renamed = { ...baseline, [path]: discovery.replace('name: Discovery', 'name: Discoverer') };
  assert.ok(validateWorkflowContract(renamed).includes('ROLE_NAME_MISMATCH:Discovery'));

  const wrongEditScope = {
    ...baseline,
    [path]: discovery.replace('"canEdit": "product-spec-only"', '"canEdit": "spec-only"')
  };
  assert.ok(validateWorkflowContract(wrongEditScope).includes('CAN_EDIT_MISMATCH:Discovery'));

  const missingSearch = { ...baseline, [path]: discovery.replace("tools: ['edit', 'read', 'search', 'agent']", "tools: ['edit', 'read', 'agent']") };
  assert.ok(validateWorkflowContract(missingSearch).includes('TOOL_REQUIRED:Discovery:search'));
  assert.ok(validateWorkflowContract(missingSearch).includes('TOOL_SET_MISMATCH:Discovery'));

  for (const forbidden of ['execute']) {
    const altered = { ...baseline, [path]: discovery.replace("tools: ['edit', 'read', 'search', 'agent']", `tools: ['edit', 'read', 'search', 'agent', '${forbidden}']`) };
    assert.ok(validateWorkflowContract(altered).includes(`TOOL_FORBIDDEN:Discovery:${forbidden}`));
    assert.ok(validateWorkflowContract(altered).includes('TOOL_SET_MISMATCH:Discovery'));
  }
});

test('workflow root advertises Discovery while preserving the original core chain and completion gate', () => {
  const root = loadRepositoryContract()[ROOT_CONTRACT_PATH]!;
  const metadata = JSON.parse(root.match(/<!-- workflow-contract:v1\s*([\s\S]*?)\s*-->/)![1]);
  assert.deepEqual(metadata.roles, ['Orchestrator', 'Discovery', 'DiscoveryReviewer', 'Designer', 'Developer', 'Verifier']);
  assert.deepEqual(metadata.coreChain, ['Orchestrator', 'Designer', 'Developer', 'Verifier', 'Orchestrator']);
  assert.equal(metadata.completion, 'all-checklist-items-verified');
  assert.equal(metadata.productGate, 'fresh-approved-product-evidence-and-verifier-attestation');
  assert.equal(metadata.productStateOwner, 'Designer');
  assert.deepEqual(validateWorkflowContract(loadRepositoryContract()), []);
});

test('agent write-capability fallback contract rejects weakened preflight, retry, model, and evidence policy', () => {
  const baseline = loadRepositoryContract();
  const root = baseline[ROOT_CONTRACT_PATH]!;
  const metadataMatch = root.match(/<!-- workflow-contract:v1\s*([\s\S]*?)\s*-->/)!;
  const metadata = JSON.parse(metadataMatch[1]);
  assert.deepEqual(metadata.writeCapabilityFallback, {
    preflight: 'actual-host-editor-before-substantive-work',
    requiredCapability: 'edit-existing-intended-files',
    missingCode: 'TOOL_CAPABILITY_MISSING',
    report: ['role', 'intendedPaths', 'actualToolInventory', 'requestedModelWhenObservable', 'actualModelWhenObservable'],
    retry: {
      trigger: 'TOOL_CAPABILITY_MISSING',
      count: 1,
      freshInstance: true,
      sameRole: true,
      models: { Designer: 'gpt-6-luna', Developer: 'gpt-6-luna', Verifier: 'gpt-6.1-sol' },
      stopIf: ['retry-editor-still-missing', 'model-explicitly-unsupported']
    },
    normalModelSelection: 'host-selected',
    denialsRetry: false,
    shellWorkaround: false,
    discoveryAutoReroute: false,
    overrideEvidence: 'parent-session-requested-versus-firstDispatched',
    repositoryTestsProveHostDispatch: false
  });
  assert.match(baseline[ROLE_PATHS.Designer]!, /Before substantive work, inspect the actual exposed tool inventory/);
  assert.match(baseline[ROLE_PATHS.Developer]!, /Before substantive work, inspect the actual exposed tool inventory/);
  assert.match(baseline[ROLE_PATHS.Verifier]!, /Before substantive work, inspect the actual exposed tool inventory/);

  const weaken = (mutate: (policy: Record<string, any>) => void) => {
    const changed = { ...metadata };
    changed.writeCapabilityFallback = structuredClone(metadata.writeCapabilityFallback);
    mutate(changed.writeCapabilityFallback);
    const alteredRoot = root.replace(metadataMatch[1], JSON.stringify(changed, null, 2));
    assert.ok(validateWorkflowContract({ ...baseline, [ROOT_CONTRACT_PATH]: alteredRoot })
      .includes('ROOT_FIELD_MISMATCH:writeCapabilityFallback'));
  };
  weaken(policy => { delete policy.report; });
  weaken(policy => { policy.retry.count = 2; });
  weaken(policy => { policy.retry.trigger = 'any-write-failure'; });
  weaken(policy => { policy.retry.freshInstance = false; });
  weaken(policy => { policy.retry.sameRole = false; });
  weaken(policy => { policy.retry.models.Designer = 'gpt-6.1-sol'; });
  weaken(policy => { policy.retry.models.Developer = 'gpt-6.1-sol'; });
  weaken(policy => { policy.retry.models.Verifier = 'gpt-6-luna'; });
  weaken(policy => { policy.normalModelSelection = 'fixed-model'; });
  weaken(policy => { policy.repositoryTestsProveHostDispatch = true; });

  const missingRolePreflight = {
    ...baseline,
    [ROLE_PATHS.Designer]: baseline[ROLE_PATHS.Designer]!.replace('"beforeSubstantiveWork": true', '"beforeSubstantiveWork": false')
  };
  assert.ok(validateWorkflowContract(missingRolePreflight).includes('WRITE_CAPABILITY_CHECK_MISMATCH:Designer'));
  const removedEarlyCheck = {
    ...baseline,
    [ROLE_PATHS.Developer]: baseline[ROLE_PATHS.Developer]!.replace(/- Before substantive work,[\s\S]*?shell workaround\.\r?\n/, '')
  };
  assert.ok(validateWorkflowContract(removedEarlyCheck).includes('ROLE_GUIDANCE_MISSING:Developer:3'));
  const removedRootCapabilityReport = {
    ...baseline,
    [ROOT_CONTRACT_PATH]: root.replace('报告 `TOOL_CAPABILITY_MISSING`、角色、目标路径、实际工具清单及可观察到的请求/实际模型', '报告角色与路径')
  };
  assert.ok(validateWorkflowContract(removedRootCapabilityReport).includes('ROOT_WRITE_CAPABILITY_GUIDANCE_INCOMPLETE'));

  const orchestrator = baseline[ROLE_PATHS.Orchestrator]!;
  const retryPolicy =
    'Only for `TOOL_CAPABILITY_MISSING`, re-dispatch exactly once to a fresh instance of the same role, explicitly requesting `gpt-6-luna` for Designer/Developer or `gpt-6.1-sol` for Verifier. Normal runs use host model selection without a model pin.';
  const broadenedRetryTrigger = validateWorkflowContract({
    ...baseline,
    [ROLE_PATHS.Orchestrator]: orchestrator.replace(
      retryPolicy,
      'For any write failure, re-dispatch exactly once to a fresh instance of the same role, explicitly requesting `gpt-6-luna` for Designer/Developer or `gpt-6.1-sol` for Verifier. Normal runs use host model selection without a model pin.'
    )
  });
  assert.ok(broadenedRetryTrigger.includes('ORCHESTRATOR_RETRY_POLICY_MISSING'));

  const retryStop = 'If the retry still lacks an editor or the explicit model is unsupported, stop and report; do not loop.';
  const retryStopMutation = (replacement: string) => ({
    ...baseline,
    [ROLE_PATHS.Orchestrator]: orchestrator.replace(retryStop, replacement)
  });
  const stillMissingRetries = validateWorkflowContract(retryStopMutation(
    'If the retry still lacks an editor, retry again; if the explicit model is unsupported, stop and report; do not loop.'
  ));
  assert.ok(stillMissingRetries.includes('ORCHESTRATOR_RETRY_STOP_POLICY_MISSING'));
  assert.ok(stillMissingRetries.includes('ORCHESTRATOR_RETRY_STOP_POLICY_CONTRADICTED'));
  const unsupportedModelRetries = validateWorkflowContract(retryStopMutation(
    'If the retry still lacks an editor, stop and report; if the explicit model is unsupported, retry again.'
  ));
  assert.ok(unsupportedModelRetries.includes('ORCHESTRATOR_RETRY_STOP_POLICY_MISSING'));
  assert.ok(unsupportedModelRetries.includes('ORCHESTRATOR_RETRY_STOP_POLICY_CONTRADICTED'));
});

test('agent write-denial policy forbids retries and workarounds while Discovery stays user-invoked', () => {
  const baseline = loadRepositoryContract();
  const root = baseline[ROOT_CONTRACT_PATH]!;
  const metadataMatch = root.match(/<!-- workflow-contract:v1\s*([\s\S]*?)\s*-->/)!;
  const metadata = JSON.parse(metadataMatch[1]);
  const mutateRoot = (mutate: (policy: Record<string, any>) => void) => {
    const changed = { ...metadata, writeCapabilityFallback: structuredClone(metadata.writeCapabilityFallback) };
    mutate(changed.writeCapabilityFallback);
    return root.replace(metadataMatch[1], JSON.stringify(changed, null, 2));
  };
  for (const [field, weakened] of [['denialsRetry', true], ['shellWorkaround', true], ['discoveryAutoReroute', true]] as const) {
    const altered = mutateRoot(policy => { policy[field] = weakened; });
    assert.ok(validateWorkflowContract({ ...baseline, [ROOT_CONTRACT_PATH]: altered })
      .includes('ROOT_FIELD_MISMATCH:writeCapabilityFallback'));
  }
  assert.match(baseline[ROLE_PATHS.Orchestrator]!, /Permission, content, and approval denials are not capability failures: do not retry/);
  assert.match(baseline[ROLE_PATHS.Orchestrator]!, /Missing edit capability MUST NOT auto-invoke Discovery/);
  assert.match(baseline[ROLE_PATHS.Discovery]!, /user-invocable: true/);
  const weakenedDenialText = {
    ...baseline,
    [ROLE_PATHS.Orchestrator]: baseline[ROLE_PATHS.Orchestrator]!.replace(
      'Permission, content, and approval denials are not capability failures',
      'Permission denials are not capability failures'
    )
  };
  assert.ok(validateWorkflowContract(weakenedDenialText).includes('ROLE_GUIDANCE_MISSING:Orchestrator:12'));

  const orchestrator = baseline[ROLE_PATHS.Orchestrator]!;
  const denialPolicy = 'Permission, content, and approval denials are not capability failures: do not retry, switch paths/tools, or use a shell workaround.';
  const denialPolicyMutation = (replacement: string) => ({
    ...baseline,
    [ROLE_PATHS.Orchestrator]: orchestrator.replace(denialPolicy, replacement)
  });
  const denialRetry = validateWorkflowContract(denialPolicyMutation(
    'Permission, content, and approval denials are not capability failures: retry with another model; do not switch paths/tools or use a shell workaround.'
  ));
  assert.ok(denialRetry.includes('ORCHESTRATOR_DENIAL_POLICY_MISSING'));
  assert.ok(denialRetry.includes('ORCHESTRATOR_DENIAL_POLICY_CONTRADICTED'));
  const denialShellWorkaround = validateWorkflowContract(denialPolicyMutation(
    'Permission, content, and approval denials are not capability failures: do not retry or switch paths/tools; use a shell workaround instead.'
  ));
  assert.ok(denialShellWorkaround.includes('ORCHESTRATOR_DENIAL_POLICY_MISSING'));
  assert.ok(denialShellWorkaround.includes('ORCHESTRATOR_DENIAL_POLICY_CONTRADICTED'));
  for (const [omitted, remaining] of [
    ['Permission, ', 'content, and approval'],
    ['content, ', 'Permission and approval'],
    ['and approval', 'Permission, content']
  ]) {
    const omittedClass = validateWorkflowContract(denialPolicyMutation(
      `${remaining} denials are not capability failures: do not retry, switch paths/tools, or use a shell workaround.`
    ));
    assert.ok(omittedClass.includes('ORCHESTRATOR_DENIAL_POLICY_MISSING'), `missing denial class: ${omitted}`);
  }

  const pinned = {
    ...baseline,
    [ROLE_PATHS.Verifier]: baseline[ROLE_PATHS.Verifier]!.replace('name: Verifier', 'name: Verifier\nmodel: gpt-6.1-sol')
  };
  assert.ok(validateWorkflowContract(pinned).includes('MODEL_PIN_FORBIDDEN:Verifier'));
});

test('four-role guidance preserves direct tasks and Discovery while separating mission product completion', () => {
  const files = loadRepositoryContract();
  assert.deepEqual(validateWorkflowContract(files), []);
  const root = files[ROOT_CONTRACT_PATH]!;
  assert.match(root, /Orchestrator/);
  assert.match(root, /Discovery/);
  assert.match(root, /direct-task|direct task/i);
  assert.match(files[ROLE_PATHS.Orchestrator]!, /never edit repository files/i);
  assert.match(files[ROLE_PATHS.Designer]!, /sole operational product-state file/i);
  assert.match(files[ROLE_PATHS.Designer]!, /scripts\/product-workflow\.ts/i);
  assert.match(files[ROLE_PATHS.Developer]!, /only Designer persists/i);
  assert.match(files[ROLE_PATHS.Verifier]!, /independent semantic product verifier/i);
  assert.match(files[ROLE_PATHS.Verifier]!, /verification fields only/i);
  assert.equal(authorizePath('Verifier', 'spec/task.checklist.json', 'write').ok, true);
  assert.match(files[ROLE_PATHS.Verifier]!, /not a runtime sandbox/i);
});

test('product-state ownership, checkpoint docs, and real process evidence remain consistent', () => {
  const docs = {
    authorization: readFileSync(resolve('.github/authorization-scope.md'), 'utf8'),
    specReadme: readFileSync(resolve('spec/README.md'), 'utf8'),
    implementation: readFileSync(resolve('docs/implementation/01_architecture.md'), 'utf8')
  };
  assert.deepEqual(validateProductWorkflowDocs(docs), []);
  assert.deepEqual(validateProductWorkflowDocs({
    ...docs,
    authorization: docs.authorization.replaceAll('Designer', 'Developer')
  }), ['AUTHORIZATION_PRODUCT_STATE_OWNER_MISMATCH']);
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

test('DR-CONTRACT reviewer read-only identity and Discovery single-target declarations reject mutations', () => {
  const files = loadRepositoryContract();
  assert.deepEqual(validateWorkflowContract(files), []);
  const path = ROLE_PATHS.DiscoveryReviewer;
  for (const tool of ['edit', 'execute', 'agent', 'unrecognized_writer']) {
    const changed = { ...files, [path]: files[path]!.replace("tools: ['read', 'search']", `tools: ['read', 'search', '${tool}']`) };
    assert.ok(validateWorkflowContract(changed).includes('TOOL_SET_MISMATCH:DiscoveryReviewer'));
  }
  const missing = { ...files };
  delete missing[path];
  assert.ok(validateWorkflowContract(missing).includes('ROLE_FILE_MISSING:DiscoveryReviewer'));
  assert.ok(validateWorkflowContract({ ...files, [path]: files[path]!.replace('name: DiscoveryReviewer', 'name: Reviewer') })
    .includes('ROLE_NAME_MISMATCH:DiscoveryReviewer'));
  for (const replacement of ['', "agents: ['Verifier']", "agents: ['DiscoveryReviewer', 'Reviewer']", "agents: '*'",
    "agents: ['DiscoveryReviewer']\nagents: ['Verifier']"]) {
    assert.ok(validateWorkflowContract({ ...files,
      [ROLE_PATHS.Discovery]: files[ROLE_PATHS.Discovery]!.replace("agents: ['DiscoveryReviewer']", replacement),
    }).includes('DISCOVERY_DELEGATION_ALLOWLIST_MISMATCH'));
  }
  assert.ok(validateWorkflowContract({ ...files,
    [ROLE_PATHS.Discovery]: files[ROLE_PATHS.Discovery]!.replace('"delegationTargets": ["DiscoveryReviewer"]', '"delegationTargets": ["Verifier"]'),
  }).includes('DISCOVERY_DELEGATION_ALLOWLIST_MISMATCH'));
});

test('DR-CONTRACT C-12 direct-task route adds no Discovery scan or review gate', () => {
  const files = loadRepositoryContract();
  const root = JSON.parse(files[ROOT_CONTRACT_PATH]!.match(/<!-- workflow-contract:v1\s*([\s\S]*?)\s*-->/)![1]);
  assert.equal(root.discoveryReview.directTaskGate, false);
  assert.match(files[ROLE_PATHS.Orchestrator]!, /Use the direct path when this request neither references Discovery output nor establishes pending Discovery output/);
  assert.match(files[ROLE_PATHS.Orchestrator]!, /Do not scan unrelated product files as gates/);
  assert.deepEqual(validateWorkflowContract(files), []);
});

test('DR-CONTRACT C-13 distinct review role leaves core chain and authorities unchanged', () => {
  const files = loadRepositoryContract();
  const root = JSON.parse(files[ROOT_CONTRACT_PATH]!.match(/<!-- workflow-contract:v1\s*([\s\S]*?)\s*-->/)![1]);
  assert.ok(root.roles.includes('DiscoveryReviewer'));
  assert.deepEqual(root.coreChain, ['Orchestrator', 'Designer', 'Developer', 'Verifier', 'Orchestrator']);
  assert.equal(root.productStateOwner, 'Designer');
  assert.equal(root.discoveryReview.hostEvidenceRequired, true);
  const mutation = { ...root, coreChain: ['Discovery', 'DiscoveryReviewer', ...root.coreChain] };
  assert.ok(validateWorkflowContract({ ...files, [ROOT_CONTRACT_PATH]: files[ROOT_CONTRACT_PATH]!.replace(
    /<!-- workflow-contract:v1[\s\S]*?-->/, `<!-- workflow-contract:v1\n${JSON.stringify(mutation)}\n-->`,
  ) }).includes('ROOT_FIELD_MISMATCH:coreChain'));
});

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) {
  runRegisteredTests().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
