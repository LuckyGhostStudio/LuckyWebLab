# 童年游戏厅第二作 · 单人八关交接单

**在哪里做**　GitHub 仓库 [LuckyGhostStudio/LuckyWebLab](https://github.com/LuckyGhostStudio/LuckyWebLab/tree/studio-paper)，开发分支 `studio-paper`，Node.js 24。

**当前网站**　[工作室主站](https://luckyghoststudio.github.io/LuckyWebLab/)已上线，[童年游戏厅](https://luckyghoststudio.github.io/LuckyWebLab/#/arcade)已有《退潮以后》。最新部署状态见[项目交接](../HANDOFF.md)。

**已确认**　秦线线选择以 1988 年初代《魂斗罗》家用机版的体验为参考。先做单人八关，完成后再讨论双人，其他扩展以后再议。重视跑跳射击、趴下躲弹和拾取强力武器的乐趣。角色、世界观、美术、关卡和声音原创。游戏独立开发、运行和验证，完成后由网站会话接入。

**已选 A1 像素风**　秦线线试玩 [V1《落日货场》](design/switchyard/README.md)后反馈“有那种感觉，操作也比较顺手”，保留操作手感。[第一轮选稿](design/switchyard/worlds/README.md)倾向 A《锈海快线》，停止 B、C。经过[第二轮概念与模型验证](design/switchyard/rust-sea/README.md)和[同场试玩](design/switchyard/trial/README.md)，秦线线认为 A2 有点 AI 味道，选定 A1。后续按 A1 制作，注意人物比例、来弹辨识和手机表现。

**结构评审**　秦线线特别提到第一关会断的桥。现有[八关结构稿](design/switchyard/plan/README.md)采用原创布局，第一关已按[断桥与水路设计](design/switchyard/first-stage.md)接成完整试玩，原吊机方案搁置。其余七关待评审。[玩法调研](contra-research.md)留档。

**本轮先玩**　[《锈海快线》第一关《拆船滩》](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=stage) · [实机画面、敌人和计时](design/switchyard/bridge/README.md)。秦线线反馈试玩偏短、敌人少、一直按射击就能过。上一轮把相同距离的货台试战从 13 个敌人增加到 25 个。这次保留前半段战斗，接上吊运区、绞盘室外围、三枚锁销与登车。两条固定路线均触发 52 个常规敌人，约 49–50 秒进绞盘室、65.6 秒击破、69 秒结算。保留三条命，室内阵亡丢散射枪，保留锁销伤害。下一步看真人能否识别钢缆高度、接上第三轮的趴下与起跳，核实手机手感和首次通关时间。练习场不计入八关。[开发路线](contra-roadmap.md)

**独立入口**　私有站 `/rust-sea-bridge/?route=stage` 为完整第一关，`/rust-sea-bridge/?route=yard` 为货台试战，`/rust-sea-bridge/` 保留修复后的断桥短段，`/rust-sea/` 练习场默认 A1。`/rust-sea/#A2` 保留对照稿，右上角或 Q 可原地切换。`/switchyard-art/` 保留第一轮三稿，`/switchyard/` 保留 V1。更新私有站时同时保留工作室和整个 `/scale-cut/`，包括 `/scale-cut/universe/`。见[重建命令](studio.md#并行开发与私有试玩)。

[新会话提示词](contra-prompt.md) · [项目交接](../HANDOFF.md) · [原作资料](arcade-shooters.md)
