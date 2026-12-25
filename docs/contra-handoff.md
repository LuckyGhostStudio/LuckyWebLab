# 童年游戏厅第二作 · 单人八关交接单

**在哪里做**　GitHub 仓库 [LuckyGhostStudio/LuckyWebLab](https://github.com/LuckyGhostStudio/LuckyWebLab/tree/studio-paper)，开发分支 `studio-paper`，Node.js 24。

**当前网站**　[工作室主站](https://luckyghoststudio.github.io/LuckyWebLab/)已上线，[童年游戏厅](https://luckyghoststudio.github.io/LuckyWebLab/#/arcade)已有《退潮以后》。最新部署状态见[项目交接](../HANDOFF.md)。

**已确认**　秦线线选择以 1988 年初代《魂斗罗》家用机版的体验为参考。先做单人八关，完成后再讨论双人，其他扩展以后再议。重视跑跳射击、趴下躲弹和拾取强力武器的乐趣。角色、世界观、美术、关卡和声音原创。游戏独立开发、运行和验证，完成后由网站会话接入。

**已选 A1 像素风**　秦线线试玩 [V1《落日货场》](design/switchyard/README.md)后反馈“有那种感觉，操作也比较顺手”，保留操作手感。[第一轮选稿](design/switchyard/worlds/README.md)倾向 A《锈海快线》，停止 B、C。经过[第二轮概念与模型验证](design/switchyard/rust-sea/README.md)和[同场试玩](design/switchyard/trial/README.md)，秦线线认为 A2 有点 AI 味道，选定 A1。后续按 A1 制作，注意人物比例、来弹辨识和手机表现。

**结构评审**　秦线线希望逐关对应童年版布局，特别提到第一关会断的桥。先设计，再制作。尚未收到关卡地图。当前的[八关结构稿](design/switchyard/plan/README.md)与[第一关断桥剖面](design/switchyard/first-stage.md)采用原创示意布局，均待评审。原吊机方案搁置。名称、机位、路线和关底都还没定。[玩法调研](contra-research.md)留档。

**本轮先玩**　[《拆船滩》货台试战与敌人图鉴](design/switchyard/bridge/README.md)。秦线线反馈断桥短段偏短、舷梯炮塔打不中。已修复炮塔，水面平射三发或潜水绕过。另有加长路线，加入从吊轨落下的巡轨兵和贴地冲来的切缆锯。脚本无伤通关从约 11 秒增至约 24 秒。下一步看两路战斗节奏，再做高低火力组合、关底绞盘和登车段。完整第一关尚未完成，练习场不计入八关。[开发路线](contra-roadmap.md)

**独立入口**　私有站 `/rust-sea-bridge/?route=yard` 为货台试战，`/rust-sea-bridge/` 保留修复后的断桥短段，`/rust-sea/` 练习场默认 A1。`/rust-sea/#A2` 保留对照稿，右上角或 Q 可原地切换。`/switchyard-art/` 保留第一轮三稿，`/switchyard/` 保留 V1。更新私有站时同时保留工作室和 `/scale-cut/`。见[重建命令](studio.md#并行开发与私有试玩)。

[新会话提示词](contra-prompt.md) · [项目交接](../HANDOFF.md) · [原作资料](arcade-shooters.md)
