# DiscoveryReviewer implementation handoff

Status: Approved

审批历史：Orchestrator 于 2026-12-16 11:53 +08:00 批准原任务、71 项清单及使命计划。首轮已到 Orchestrator 决策；父级已明确确认并批准 C-72/C-73 属于未变 R1 的 AC-05/AC-08。**Orchestrator 于 2026-12-16T13:57:59.856+08:00 明确批准原覆盖层 digest `c63b54781c0d27b74fb3661b68588ae3ed37ba152d7dd50f7510f1c3ea1f8253` 及匹配 Draft 任务规格（原文件 SHA-256 `feb59b9598fa89e3051f5e93b19ae0e3d42affebbb5f351325138a3c25de06d4`），包括全部窄技术决定；两份任务文件及 correctionPlan 现为 Approved。**这是仅余的第二次纠正实现 pass（最多两轮），无第三轮。产品批准、任务计划批准及 Verifier 验收互不替代。

## Request

用户原始目标：创建并启用 **DiscoveryReviewer**。上游发现请求为“给discovery 单独设计一个审阅的agent，待其审阅后，无法判断或者必须提出给我的，再提出”。

绑定 `spec/discovery-review.product.md` R1 Approved，approvalHash `51630828c44024eedfc15a23ccff173866ed92518b163924b0aa4ec0466e9756`；使命与 AC-01..AC-12 不变。本轮重读完整产品及相关工作流来源，不修改产品正文或批准记录。早先“不实施”属于发现阶段边界，后续已授权独立实施任务。

## Scope

- 真正独立、只读的 DiscoveryReviewer；Discovery 仅向它委派前置审阅，不复用 Reviewer/Verifier。
- 完整来源上下文、独立找漏、证据分流、内部纠错复审、用户问题门槛、实质内容/依据新鲜度、当前修订显式批准分离、有限预算及故障反馈。
- 既有 adapter 的角色/operation 授权与契约测试，当前角色、权限、工具映射及 `docs/README.md` §6 要求的流程文档同步。
- 静态配置、adapter 行为测试、实际宿主激活和基于来源的独立审阅分别验收；不可互相替代。
- 本次仅记录上述明确批准、重绑覆盖层及两任务文件 hash，并以 CLI checkpoint 交接；不改实质计划、条目或核查字段，不实施、不运行最终全量或 typecheck。

## Out of scope / applicability

- 不修改产品规格、玩法规则/数值、游戏实现、浏览器 UI、存档/迁移、构建配置、依赖或框架；不新增后台调度器、通用 agent 框架或辅助审阅交付物。
- 不安装、不提交、不改变宿主/用户/全局设置及其权限审批配置；仓库内角色授权表只按本任务批准范围同步。不在当前会话强制重载，不调用枚举外 agent，不通过通用角色冒充审阅者。
- 游戏 R/UI/A/F 追踪、规则映射、数据契约、游戏失败结算和冷却均 N/A：任务仅改变 agent 工作流；有限调用/纠错停止纪律仍适用。
- workflow、integration、edge-case 证据适用。persistence 仅适用于同一产品文档内审阅记录、来源及中断恢复的真实文件往返；不是游戏存档或 Designer 状态文件写入冒充产品持久性。
- 无游戏 UI 入口，故无 `ui` 项、浏览器冒烟、build 或 E2E；无 lint 工具。改 TypeScript 后直接 typecheck，最终全量单元/UI 套件一次；开发只做定向检查，禁止 npm pre-hooks。

## Key decisions / approved second-cycle overlay

完整可执行修正覆盖层位于清单根对象 `correctionPlan`（`DR-CYCLE-2`）：逐步列明 source、layer、依赖、目标条目、工作、可判定结果、接口与负例。原使命/里程碑/六个 required check ID 不替换；73 项原需求及 Verifier 字段原样保留。

1. **先修完整记录（C-53/C-73）**：在现有 `discoveryReview.ts` 内引入闭合、版本化的同文档 history envelope；区分 review-return、disposition/progress、approval-receipt。原返回完整保留所有 finding 字段、未完范围及下次证据，绑定原 packet/body/source、实际返回 trace ref 与 payload digest；后续处置追加引用，不覆盖原意见或由作者自签关闭。读取恢复全文，不以 hash 代替内容。
2. **再修批准生命周期（C-45/C-72）**：只规范化产品 preamble 中唯一、精确枚举的 Status 控制行。实际批准原话/修订/trace 作为 data-only receipt，不宽泛忽略 approval heading；自由正文仍属权威内容。Status-only 可以保持结构新鲜，但不是批准证据。先完成 status/记录写入，再按原 `productWorkflow` 全文精确 hash 计算 marker；后续 metadata 改动仍令该批准 hash 过期，绝不削弱它。
3. **完整稿边界（C-47）**：从相关产品来源载入完整当前 snapshot `{path, content, sha256}`，纯构造边界逐字保留到 packet，拒绝 snapshot/packet 不符。真实文件夹具比较完整正文，不能以“有标题及 Revision”证明不是摘要；结构校验接受作者提供的带标题摘要这一限制必须明说。真实语义完整性和独立阅读仍须宿主 source/packet/return 证据。
4. **严守语义边界**：仅精确解析的封闭记录是 history。意见/批准原话可以含文字，但只是 trace-bound 引文数据，不是新增要求、采纳决定、当前问题或批准权。采纳建议必须改权威正文/decisions 并使旧结论失效。历史事件保留原修订/来源及原始返回；只对选中的当前返回判断 current，不把旧记录升级授权，也不因留存历史而阻止新 Draft 绑定。禁止任意忽略 heading/comment；未知嵌套字段、伪造/错配返回摘要、重复/畸形控制、终止符注入均须负例。schema/hash 不认证真实性；全文件自洽伪造仍须外部实际返回证据识别。旧丢失字段不得捏造，旧自由文字不得追溯性豁免。
5. **一次窄修及文档同步**：按上述依赖修 helper → Draft 后批准/完整稿/反夹带定向测试 → 真 OS-temp 单产品文件 post-return/reload/处置追加/reload → `spec/README.md`、Discovery 指令和 architecture 现有流程块。检查 reviewer/root/template 仅在实际措辞受影响时同步；不改 adapter 权限、游戏段落或 architecture §1.4。
6. **交接/预算及最终检查决定**：首轮完成，仅余一次纠正实现 pass；保留八个相关条目的首次 correction return 计数，不新增计数、不表示修复成功。CLI invocation 1 仍 0/20，六个 check 全 pending；不 reinit/resume/rollover。Developer 只跑 changed-input 定向测试，Verifier 独立复核受影响项。Orchestrator 现明确裁定：Developer 早跑旧最终检查违反执行所有权，偏差原样保留，旧结果仅为 historical/stale，不是新鲜证据。第二次修正落定后，因证据相关输入已实质变化，Designer 必须通过既有必需 ID `DR-TYPECHECK`、`DR-FULL` 分别采集一次 current-tree 类型检查及完整单元/UI 套件；这是新输入必要验证，不是不变输入重试。本 invocation 此后不得再重复 typecheck/full；任一最终检查失败须记录精确结果并在纠正上限 PAUSED，不得第三次修复。Developer/Verifier 不得自行运行最终 typecheck/full。本次不跑、不复制历史命令充证据。

现有 CLI 无 replan 命令：不直接 patch state、不重建 init/resume；原 approved `state.plan` 保留，通过 M-03/M-04 的 action/progress note 持久化这份已批准覆盖层。CLI note 记录本次明确批准、覆盖层引用及精确的新任务规格/清单文件 hash，再交 Developer。CLI 不自动把新增根字段当成 `state.plan`；Designer 在批准/开发/各 checkpoint 边界显式比较覆盖层 digest，不符即交 Orchestrator；这不是自动门禁或语义验收。实质变更必须同步此 spec 并重新批准，此 spec/helper/tests/联动文档字节仍在现有 implementation freshness 范围内。覆盖层中待批/等待最终检查决定的原设计措辞保留为审批输入历史，本节及当前 CLI note 记录已满足的审批和 Orchestrator 最终检查决定，不借审批改写设计。

覆盖层绑定：`SHA-256(JSON.stringify(checklist.correctionPlan)) = 39577be390833d6b059dec0190af7c203263f250c7dad9575fc3649247009ff1`。这是仅批准状态/记录/下一步 bookkeeping 后的当前 digest；原明确批准输入 hash `c63b54781c0d27b74fb3661b68588ae3ed37ba152d7dd50f7510f1c3ea1f8253` 永久保留于清单 approvalRecord，实质设计不变。R1 原精确 approvalHash `51630828c44024eedfc15a23ccff173866ed92518b163924b0aa4ec0466e9756` 不变。

## Conflicts / material issues

1. **DR-LOCAL-01/02 为 Verifier 独立 blocking 缺陷**：真实 Draft→批准的 status/prose 写入使 review 自失效；持久记录仅存 id/detailSha256/disposition，无法恢复完整意见，事后忠实补录也使 review 过期。不能靠预置 Approved 或预写缩略 progress 夹具掩盖。
2. **DR-EVIDENCE-01**：带标题/Revision 的摘要通过结构校验；C-47 现有测试不能证明全文复审。不能靠加必填标题或作者自报修补语义验收。
3. **DR-HOST-01 独立保留**：实际宿主未注册/未委派，当前工具无 agent/刷新能力；需受支持的新会话注册角色、真实 Discovery→DiscoveryReviewer 独立执行、原请求/完整目标稿/实际来源及返回和子实例工具 trace。配置/mock 不补足；不改 R1 作夹具、不探无效名称、不换通用角色、不改设置。
4. Designer 仅记录返回，不关闭以上缺陷或生成 per-AC acceptance/attestation。局部修正可继续规划；到真实宿主/会话边界用 CLI PAUSED session，不用根本 BLOCKED 或 SUCCESS。预算耗尽亦 PAUSED，后续调用明确 rollover；没有第三轮实现计划。

## Returned evidence / next step

Verifier 更新后 **73 项：24 verified、49 gap**；重开 C-45/C-47/C-53/C-63/C-65/C-71，追加 C-72/C-73。定向 `TEST_FILTER='DR-' npx tsx tests/run-tests.ts` exit 0（19）；独立 synthetic regression exit 1：Draft_to_Approved_review_current false、status_only false、persisted fields id/detailSha256/disposition、truthful_post_return_details_current false、headered_summary_accepted true。这是责任角色返回的历史 direct-process 结果，不写入 CLI testOutcomes。Verifier 未跑 full/typecheck，无成功 attestation/per-AC acceptance，全部 AC 仍运行不完整/有缺陷。先前 Developer 早跑最终检查的偏差与过期结果留在 state，不重试不变输入。

保留依据：Verifier 报告 36 个无关基线路径字节相同，architecture 精确逆操作复得原基线；本轮仅允许两份任务文件及 CLI state 写入，保留 baseline 对象原样。只读自检比较 73 项完整内容摘要和基线，不作语义验收。已消除旧任务说明中“仍为 71/todo、首轮未完成、下一步直接 Developer”的过时口径。

**下一步：Designer CLI 记录已批准覆盖层、新 digest 及两任务文件精确 hash → Developer 执行第二轮唯一窄修 → Verifier 独立复核受影响项并返回 Designer checkpoint；修正落定后 Designer 按上述决定采集最终检查。**不向用户追问常规计划，本次不运行最终全量/typecheck，不声明 SUCCESS，不冒充宿主注册或独立审阅。持久状态为 `spec/discovery-review.state.json`，六个必需检查继续 pending，CLI 预算保持 0/20，无第三轮。
