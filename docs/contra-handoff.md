# 童年游戏厅第二作 · 单人八关交接单

**在哪里做**　GitHub 仓库 [LuckyGhostStudio/LuckyWebLab](https://github.com/LuckyGhostStudio/LuckyWebLab/tree/studio-paper)，开发分支 `studio-paper`，Node.js 24。

**当前网站**　[工作室主站](https://luckyghoststudio.github.io/LuckyWebLab/)已上线，[童年游戏厅](https://luckyghoststudio.github.io/LuckyWebLab/#/arcade)已有《退潮以后》。最新部署状态见[项目交接](../HANDOFF.md)。

**已确认**　秦线线选择以 1988 年初代《魂斗罗》家用机版的体验为参考。先做单人八关，完成后再讨论双人，其他扩展以后再议。重视跑跳射击、趴下躲弹和拾取强力武器的乐趣。角色、世界观、美术、关卡和声音原创。游戏独立开发、运行和验证，完成后由网站会话接入。

**进度与下一步**　[玩法调研](contra-research.md)已存档。秦线线试玩 [V1《落日货场》](design/switchyard/README.md)后反馈“有那种感觉，操作也比较顺手”。保留本轮手感。[开发路线](contra-roadmap.md)第二阶段，[第一轮选稿](design/switchyard/worlds/README.md)倾向 A《锈海快线》，不继续 B、C。秦线线觉得 A 的角色、敌人和画风有点像“小玩具”，想看更多选择，并评估使用 3D 素材的 2.5D。

**本轮先看**　[锈海快线第二轮概念与模型验证](design/switchyard/rust-sea/README.md)。秦线线觉得拉远的 A2 有那种感觉，A1 也不错，认为模型渲染显假，关心手机浏览器能否流畅运行。名称、角色、画法和技术方案未定。下一步建议用 A2 的视野和 A1 的清晰轮廓，先做[轻量的二维实机对照](design/switchyard/rust-sea/README.md#手机网页的取舍)，验证动作、辨识度和真机性能。

**独立入口**　私有站 `/switchyard-art/` 保留第一轮三稿，`/switchyard/` 仍可操作。第二轮仅存档，尚未接入试玩。更新私有站时同时保留工作室和 `/scale-cut/`。见[重建命令](studio.md#并行开发与私有试玩)。

[新会话提示词](contra-prompt.md) · [项目交接](../HANDOFF.md) · [原作资料](arcade-shooters.md)
