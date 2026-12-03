# Model tool mapping

Status: Approved

## Request

统一两张表的 role/path 权限与 model/tool 映射；role/path 授权先于
model mapping，映射失败统一返回 `model tool mapping failed`。

## Scope

- `.github/authorization-scope.md` 是唯一的 role→path read/write 权威表。
- `.github/model-tool-mapping.md` 是唯一的 model alias→logical operation→actual
  tool 来源；运行时必须加载并校验，禁止硬编码或猜测替代工具。
- 实现授权、映射解析、启动 capability handshake、Reviewer→Verifier 兼容、
  统一错误结构，以及配置拒绝的原子性。
- Developer 获批后可修改：
  `.github/authorization-scope.md`、`.github/model-tool-mapping.md`、
  `src/agentFramework/authorization.ts`、
  `src/agentFramework/modelToolMapping.ts`、
  `src/agentFramework/capabilityHandshake.ts`、
  `tests/model-tool-mapping.test.ts`、
  `docs/implementation/01_architecture.md`、
  `docs/implementation/03_data_contract.md`；若模块边界不同，须在清单回填
  等价路径。

## Out of scope

- UI 可见入口、`src/Liubiao196.tsx`、Liubiao196 游戏逻辑耦合。
- 游戏存档迁移、存档 round-trip、存档字段或游戏规则变更。
- 模型服务及实际工具实现；`docs/rules/`、`docs/content/` 与无关文档。

## Key decisions

1. 授权表保留既有语义并以 `role | pathPrefix | read | write` canonical 表为准；
   canonical roles 为 `Orchestrator`、`Designer`、`Developer`、`Verifier`，
   `Reviewer` 入口规范化为 `Verifier`，不建立独立角色。
2. mapping 文件采用现有 Markdown 格式和 `schemaVersion: 1`，包含
   `canonicalModel`、`alias`、`operation`、`tool`；逻辑操作名与实际工具名分离。
   所有 alias、operation、tool 均只能来自该文件。
3. 每次请求先规范化路径并检查 role/path；越权或路径非法 fail-closed，mapping
   resolver 不被调用，且输入、配置与目标状态不变。
4. alias/未知模型、缺 operation、工具缺失或不可用、handshake 失败统一返回
   `MODEL_TOOL_MAPPING_FAILED`、固定 message 及 `role`、`operation`、`model`、
   `path`、`availableMappings`；后者只能来自已加载配置。
5. 启动 handshake 必须枚举该 role 的全部允许逻辑操作，并在任何写操作前完成；
   未 ready 不调用工具。配置 schema、未知/重复/冲突映射拒绝且不产生部分状态。
6. 不引入存档迁移；配置与游戏存档保持分离。

## Conflicts

先前已批准版本及 Verifier 结果包含 UI 入口、Liubiao196 耦合和存档
round-trip，它们超出本次请求，已从本修订与清单移出。现有实现文档仍需由
Developer 按本任务同步；这不是规则冲突。两文件仍为 Draft，待 Orchestrator
明确批准后才可改为 Approved。
