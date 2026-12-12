# M02-RESIDUAL-01 闭合规格

状态：Approved（用户 2026-12-12 选择处理本缺陷并确认守方粮尽判据）
性质：R5 gameplay rebaseline 最终门禁 SUCCESS 后的非阻断缺陷闭合切片；不重开 M-01～M-04，不改动已 verified 的主验收清单与产品门禁结论。

## 1. 缺陷范围

`spec/gameplay-rebaseline.state.json` 中 `M02-RESIDUAL-01` 登记三项规则族差异。经当前实现与权威规则复核：

1. **守方粮尽 ×0.5 未驱动**：`src/simulation/liubiao196.ts` 每日围城结算 `resolveSieges` 硬编码 `defenderStarvation = false`；`battleMechanics.ts` 的 `STARVATION_DEFENSE_MULTIPLIER` 与战报因子已就绪但未接入。
2. **最近连通己方城市 / 最短路补给源未消费**：`dailySupply` 以"出发城仍属攻方 + 势力共同库存充足"作补给资格，未按 `rules/03_economy.md` §6.1 / D-28 在道路图上选"最近、连通的己方城市"。
3. **城墙设施降低城防日降量**：`03_data_contract.md`、`01_architecture.md` 与缺陷描述仍登记"未接入"，但 M-04 已实现（`liubiao196.ts` 2899 行 `target.facilities.some(kind === 'wall') ? 1 : 2`）。此项为过期登记，闭合时只修正文档与缺陷描述，不重写代码。

不在范围：战斗数值来源生成化（属 `tasks/18`）、`supplyCut` 独立持久化、个人粮运进城、围城中守方从共同库存补给。

## 2. 权威依据与已定口径

- `docs/rules/03_economy.md` §6.1：携粮耗尽后每日以最近、路线连通的己方城市为补给来源；补给线 = 部队当前位置与最近己方城市之间的路线，按 `rules/02_map.md` §3–§4 连通与最短路判定；围城守方不得接收外来粮运，粮尽后防御 ×0.5；判定由状态唯一确定、无随机数。
- `docs/rules/03_economy.md` §8.1 用例 35：有城墙的城围城每轮城防下降 1，无城墙为 2。
- `docs/rules/04_military.md` §1.4、§2.2：`resolveSieges` 每轮比较、粮尽修正位于地形之后。
- `spec/gameplay-rebaseline.product.md` D-22 / D-28：10 日携粮期、守方粮尽 ×0.5、最近连通补给线口径。
- 用户 2026-12-12 决定：守方粮尽采用**围城日数口径**（见 §3.1）。

## 3. 实施规则

### 3.1 守方粮尽（零 schema）

在每日围城结算中，用围城当前日数驱动 `defenderStarvation`：

- `day > liubiao196SiegeParams.carriedSiegeDays`（即进入围城第 11 轮起）时守方粮尽，`defenderStarvation = true`；
- 第 1–10 轮维持 `false`，与"围城携粮覆盖 10 日"口径一致；
- 不新增城市存粮字段、不改存档版本、不改迁移；守方粮尽只由围城日数派生；
- 战斗因子、战报 `factorDetails` 与战前预判由既有 `computeBattleContext` 自动携带 starvation 因子，MUST NOT 另造第二条公式。

### 3.2 最近连通己方城市补给源（零 schema）

在 `dailySupply` 中把补给资格从"出发城仍属攻方"改为"存在按道路最短路可达的最近己方城市且势力共同库存足以扣当日粮"：

- 己方城市集合：`state.cities.filter(city => city.ownerFactionId === factionId)`；
- 原点：在途部队为 `campaign.fromCityId`（若出发城已易主，改以部队目标方向的道路连通判定，见下）；围城为 `siege.fromCityId`（当前实现原点），并保证目标城被敌方控制不阻断己方补给；
- 连通判定按 `rules/02_map.md` §3–§4：只走 `liubiao196Roads` 列出的双向道路、道路正向天数、不得穿过敌方/无主城市；多路线取总天数最小，并列按城市 ID 字典序（与 `getLiubiao196FriendlyRoute` 一致）；
- 最近己方城市不可作为补给来源或路线不连通时判无法补给（`starving`），当日士气 −5；恢复后停止扣减并恢复从共同库存扣粮；
- 补给线被敌军交会切断的既有 `interrupted` 判据与优先级不变；
- 补给仍从势力共同库存扣，不给城市新增粮仓字段，不改变 §7 资源来源类别。

### 3.3 城墙城防日降量登记闭合

- 修正 `docs/implementation/03_data_contract.md` §M-02 差异登记第 3 条与 `docs/implementation/01_architecture.md` 规则差异行，改为"已由 M-04 按 §8.1 用例 35 接入"。
- 修正 `spec/gameplay-rebaseline.state.json` 的 `M02-RESIDUAL-01` 描述，闭合后 `resolved: true`、`blocking: false`。

## 4. 验收点

1. 围城第 1–10 轮 `defenderStarvation=false`、无 starvation 因子；第 11 轮起为 `true`、战报含"守方粮尽"因子且防御按 0.5 计算；阈值由状态唯一确定。
2. 出发城仍属己方且道路最短路可达最近己方城市、库存充足 → `resupplied`；库存不足或无可连通己方城市 → `starving` 并每日士气 −5；敌军交会 → `interrupted` 优先。
3. 有城墙的城每日城防下降 1、无城墙 2，由真实 `build-facility` 完成后的状态驱动。
4. 零 schema / version / migration 变化；v33 存读档往返不变。
5. 具名测试 + 全量 tsc/test 通过；无回归；更新缺陷登记为已闭合。

## 5. 不做的事

- 不修改任何 `docs/rules/` 或 `docs/content/` 权威条款。
- 不更新主验收清单 C-01～C-30（已 verified）、不改产品工作流 `outcome: SUCCESS`。
- 不把 `M02-RESIDUAL-01` 之外的数值来源差异（`tasks/18`）混进来。
