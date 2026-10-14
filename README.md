# 三国志：刘表 196

以 196 年刘表势力为背景的桌面浏览器策略 MVP。当前版本聚焦荆州七城，玩家可经营城市、征兵、任命太守、沿道路出征并处理基础外交。

## MVP 范围与文档

- [当前 MVP 规格](docs/02_mvp.md)：玩法闭环、当前实现和明确的 Post-MVP 边界。
- [MVP 范围评审](docs/mvp_scope_review.md)：区分验收必需、后续开发和可选内容。
- [产品愿景](docs/01_vision.md)、[UI 设计](docs/03_ui.md)、[世界模型](docs/04_world.md)、[NPC 设计](docs/05_npc.md)、[事件设计](docs/06_event.md)、[架构说明](docs/07_architecture.md)。

## 当前功能

- 196 年 1 月 1 日刘表开局，荆州七城战略地图。
- 日级时间推进、暂停、1×/2×速度和月度基础税收。
- 城市详情、征兵、太守任命、出征编组、相邻行军及简化自动战斗。
- 玩家外发外交提议、撤回与到期；曹操于 196 年 1 月 5 日发出固定结盟请求，可接受、拒绝或暂缓。
- 战斗/外交通知、地图缩放与拖拽、三个浏览器本地存档槽。
- 确定性 TypeScript 模拟核心及存档数据校验。

AI 自主行动、完整战争规则、历史/随机事件系统、复杂外交关系、胜负条件和人物人生系统不属于当前 MVP。

## 开发与验证

需要 Node.js 和 npm：

```bash
npm install
npm run dev
npm test
npm run typecheck
npm run build
npm run test:e2e
```

端到端测试使用 Playwright 启动 Vite，并在 Chromium 中验证征兵攻城、外交、时间推进和存档恢复流程。
