# 21.10 B GEN-TC-2 跨平台行尾纠偏（cross-platform EOL）

**Status:** Approved

## Source request

用户原话：「列出接下来需要完成的任务 / 请继续完成未完成的任务」。

Orchestrator 从剩余任务中优先选择当前唯一红灯项 `21.10 B GEN-TC-2：相同来源逐字节可重复生成`：该项失败使完整测试套件 exit 1。已有批准清单 `spec/r-diplomacy-generator-newline.checklist.json` 声称修复，但当前环境仍失败；因此本次是针对同一红灯的新纠偏任务，不复用、不改写旧批准规格。

## 当前实测事实（Orchestrator 独立诊断，Designer 未运行测试）

- `scripts/generate-diplomacy-params.ts:7` 定义 `canonicalNewline = '\r\n'`，第 81–82 行以 CRLF 渲染，第 88 行以 `writeFileSync(Buffer.from(...))` 写出。
- `src/simulation/generated/diplomacyParams.ts` 工作区文件与 Git blob 均为纯 LF（30 个 LF、0 个 CRLF）。
- 仓库无根 `.gitattributes`；`core.autocrlf=true`。
- `tests/diplomacy-params.test.ts:16-21` 的 GEN-TC-2 将渲染字符串与 `readFileSync(..., 'utf8')` 全文直接比较，未做行尾归一化；生成器 CRLF 与文件 LF 必然不等。
- 另一个生成器 `scripts/generate-domestic-development-params.ts` 输出 LF，无需改动。

## Scope

- 先在当前工作树复现 GEN-TC-2 红灯并保留证据（命令、退出码、关键输出、字节事实），再做任何改动。
- 定位并记录根因：生成器写出 CRLF、检出文件为 LF，且断言未归一化；确认差异不涉及参数值或解析校验语义。
- 将 `scripts/generate-diplomacy-params.ts` 的 canonical newline 改为 LF：第 81–82 行的 join 与 JSON 缩进替换、末尾换行以及第 88 行的写出路径统一产出 LF，不产生任何 `\r` 字节；`parseDiplomacyParameters` 及参数值保持不变。
- 在 `src/simulation/generated/.gitattributes` 为 `diplomacyParams.ts` 声明 `text eol=lf`，使 Windows 与 Unix 检出均为 LF、与生成器写出一致；不创建或修改仓库根 `.gitattributes`。
- 保持 `tests/diplomacy-params.test.ts:16-21` 中 GEN-TC-2 的逐字节相等断言不变：不引入行尾归一化、`trim`、逐行比较或其它放宽；GEN-TC-1/3/4/5 断言亦不变。
- 验证生成文件与工作区/检出文件逐字节一致，且连续两次生成结果彼此相同并与该文件相同（全文件仅 LF、无 `\r` 字节）。
- 必要时同步实现文档中的生成产物/行尾契约（`docs/implementation/01_architecture.md` §6.3 的「21.10 切片 B 追加」段、`docs/implementation/02_rule_map.md` 的「21.10 切片 B 赠礼/断交差异登记」段）：作为现行口径的陈述必须写 LF；若相关段落已明确标注为历史口径保留不改，则保留原文并在清单证据中记录该判定。
- 用定向测试（`TEST_FILTER="21.10 B GEN-TC-" npx tsx tests/run-tests.ts`）与收尾门禁（`npx tsc --noEmit`、`npx tsx tests/run-tests.ts` 各最多一次）验证；Designer 不运行代码或测试。

## Out of scope

- 不改 `docs/rules/` 任何条款；不改参数值、解析与校验语义（含状态/整数/符号/重复项校验）。
- 不改玩法、UI、存档 schema/版本/迁移或通知/eventType。
- 不把 GEN-TC-2 断言弱化为忽略行尾、trim 或等价放宽；不为凑覆盖新增测试。
- 不改 `scripts/generate-domestic-development-params.ts` 与其产物 `src/simulation/generated/domesticDevelopmentParams.ts`。
- 不新增依赖、不改 npm 脚本、不碰仓库根 `.gitattributes` 或其它仓库根配置，不改全局 Git 设置。
- 不修改旧批准规格 `spec/r-diplomacy-generator-newline.md` / `spec/r-diplomacy-generator-newline.checklist.json`（作为历史记录保留）。
- 不宣称 21.10 整条完成；本任务只修正 GEN-TC-2 这一红灯。

## Key decisions

- 行尾统一为 LF，而非沿用 CRLF。
- 两端同时固定：生成器写出 LF + Git 对 `src/simulation/generated/diplomacyParams.ts` 按 `eol=lf` 检出；仅在测试中归一化或只改一端不足以保证 Windows/Unix 逐字节一致。
- 目录级 `.gitattributes` 位于 `src/` 下，属 Developer 可写范围；仓库根 `.gitattributes` 不在授权范围，禁止触碰。
- 旧批准规格是历史记录，本次是新的 `Draft` 纠偏任务；清单范围变化须经 Orchestrator 重新批准。
- GEN-TC-2 的逐字节断言是本任务的验收基准，不是被修复的对象。
- Designer 仅新建本规格与清单两个文件并标 `Draft`；实现与验证由 Developer / Verifier 按批准后的清单执行。

## Conflicts / open questions

- 实现文档 `docs/implementation/01_architecture.md` §6.3 与 `docs/implementation/02_rule_map.md` 的 21.10 段落把 CRLF 写成现行口径，同时又标注「历史口径保留不改」。改为 LF 后，若这些段落作为历史记录保留，则原文不动并在清单中说明；若存在任何生效中的现行口径仍宣称 CRLF，则必须同步为 LF。该项不改写 `docs/rules/`，由清单 C-07 判定。
- `core.autocrlf=true` 下工作区生成文件仍为 LF 的具体成因不在本任务重新诊断；修复不依赖改变全局或仓库根配置。
- 当前 Git blob 已是 LF，目录级 `eol=lf` 只需固定检出，不需要改写历史 blob 或执行任何 Git 历史改写。
- 无规则层冲突：`docs/rules/05_diplomacy.md` 仍为权威来源；本任务只触及生成文本字节与实现文档口径。
