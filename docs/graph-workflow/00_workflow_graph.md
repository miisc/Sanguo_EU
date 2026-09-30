# Graph Workflow：建安三年 AI 驱动三国策略 MVP

> 产出者：Planner Agent ｜ 性质：设计与分析文档，不含代码、不改代码。
> 目标：构建一个**从建安三年（198 年）开始**的 AI 驱动三国策略游戏 MVP。

## 1. 输入基线（Planner 已读取）

| 类别 | 文件 | 状态 |
|---|---|---|
| 产品文档 | [01_vision.md](../01_vision.md) … [07_architecture.md](../07_architecture.md) | 7 份，均以 196 年 1 月刘表场景为基线 |
| 入口文档 | [README.md](../../README.md) | 引用 4 份不存在的文档；Phase 0/1 描述已过时 |
| 当前运行代码 | [Liubiao196.tsx](../../src/Liubiao196.tsx)、[liubiao196.ts](../../src/simulation/liubiao196.ts)、[rng.ts](../../src/simulation/rng.ts) | 7 城、日级推进、征兵/任命/出征/外交提议/三槽存档 |
| 遗留代码 | [core.ts](../../src/simulation/core.ts)、[gameState.ts](../../src/simulation/gameState.ts)、[timeController.ts](../../src/simulation/timeController.ts) | 不在当前页面运行链路中 |
| 测试 | [tests/](../../tests)、[e2e/](../../e2e) | `npm test`：25 项中 5 项失败；`npm run typecheck`：通过 |
| 配置 | package.json、tsconfig.json、vite.config.ts、playwright.config.ts | React 18 + Vite 6 + TS 5 + tsx + Playwright |

## 2. 节点定义

| 节点 | Agent | 输入 | 输出 | 通过条件（Gate） |
|---|---|---|---|---|
| N0 | Planner | 全仓库 | 本文件、项目现状 | 已读完全部文档与代码 |
| N1 | Vision Agent | N0、01_vision、02_mvp | [specs/vision_spec.md](specs/vision_spec.md) | MVP 身份、目标、胜负与“AI 驱动”含义已定义 |
| N2 | World Agent | N1、04_world、场景数据 | [specs/world_spec.md](specs/world_spec.md) | 198 年地图、势力、人物、朝廷清单确认 |
| N3 | NPC Agent | N1、N2、05_npc | [specs/npc_spec.md](specs/npc_spec.md) | 人物数据字段、AI 决策范围与节奏确认 |
| N4 | Economy Agent | N1、N2、02_mvp、代码 | [specs/economy_spec.md](specs/economy_spec.md) | 钱粮兵三类资源的来源、消耗与周期确认 |
| N5 | Event Agent | N2、N3、N4、06_event | [specs/event_spec.md](specs/event_spec.md) | 198 年起首批事件表、modifier 模型确认 |
| N6 | UI Agent | N1–N5、03_ui、CSS | [specs/ui_spec.md](specs/ui_spec.md) | 所有新增状态都有显示位置与交互路径 |
| N7 | Architecture Agent | N1–N6、07_architecture、代码 | [specs/architecture_spec.md](specs/architecture_spec.md) | 状态模型、命令、存档、AI 调度的边界确认 |
| N8 | Conflict Aggregator | N1–N7 | [conflicts.md](conflicts.md) | 冲突均有编号、来源、影响与待决问题 |
| N9 | Master Review | N8 | [MASTER_REVIEW_REPORT.md](MASTER_REVIEW_REPORT.md) | 列出阻塞问题，交由人类裁决 |
| H1 | 人类裁决 | N9 问题清单 | 决策记录 | 阻塞问题全部回答后，回流 N1 |

## 3. 依赖图

```mermaid
flowchart TD
    N0[N0 Planner<br/>上下文读取] --> N1[N1 Vision Agent]
    N1 --> N2[N2 World Agent]
    N1 --> N4[N4 Economy Agent]
    N2 --> N3[N3 NPC Agent]
    N2 --> N4
    N2 --> N5[N5 Event Agent]
    N3 --> N5
    N4 --> N5
    N1 --> N6[N6 UI Agent]
    N3 --> N6
    N4 --> N6
    N5 --> N6
    N2 --> N7[N7 Architecture Agent]
    N3 --> N7
    N4 --> N7
    N5 --> N7
    N6 --> N7
    N1 & N2 & N3 & N4 & N5 & N6 & N7 --> N8[N8 冲突汇总]
    N8 --> N9[N9 Master Review]
    N9 --> H1{H1 人类裁决}
    H1 -- 阻塞问题已回答 --> N1
    H1 -- 全部 Gate 通过 --> DEV[进入开发阶段<br/>（不在本轮范围）]
```

## 4. 运行规则

1. **不猜测**：任何 Agent 发现缺失信息时，只能写入“待决问题”，不得自行补设定。（第 3 轮起：人类授权依史料与《三国志》系列惯例推断，推断必须标注依据并可被否决。）
2. **事实分级**：每条陈述标注为【代码事实】【文档设计】【史实参考·待确认】【待决】之一。
3. **单向权威**：人类裁决 > 已确认 Spec > 现有 docs > 代码现状。代码现状只说明“做了什么”，不说明“应该怎样”。
4. **回流**：H1 的任一回答改变 N1 或 N2 时，下游节点全部失效并重跑。
5. **本轮终点**：N9 输出报告；本轮不进入 DEV。

## 5. 节点状态（第 3 轮后，见 [decisions.md](decisions.md)）

| 节点 | 状态 | 说明 |
|---|---|---|
| H1 第 1–3 轮 | 完成 | 第 3 轮授权 Planner 依史料与系列惯例推断 |
| N1 Vision | **已产出 D-01** | 待人类复核推断 |
| N2 World | **已产出 D-03** | — |
| N3 NPC | **可定稿** | — |
| N4 Economy | **可定稿** | 数值为初值 |
| N5 Event | **可定稿** | — |
| N6 UI | **可定稿** | — |
| N7 Architecture | **可定稿** | — |
| N8 冲突 | 完成 | 48 项全部关闭 |
| N9 报告 | 完成 | 无阻塞问题 |
