# 第三关 · 悬轨桥

[私有站直接试玩](https://luckyweblab-dev.peachybaron512.chatgpt.site/rust-sea-bridge/?route=viaduct) · [八关设计](../plan/README.md) · [独立交付](../../../standalone.md#锈海快线)

第 63 版先验证在两列车之间起跳、落脚和交火的手感。可从第二关的结算页带着剩余生命、武器和速射强化登上车顶。标题页直接开始或重试本关时，恢复三条命和脉冲枪。

## 车顶交火

![跃向青色列车](crossing.png)

八段车顶，七次换车。近处橙车作为移动参照，远处青车每 5.5 秒完成一次相对往返，前后各移动 56 像素。两边高差 49 像素。踩在青车上会跟着移动，离开车顶后惯性逐渐减弱。亮色顶边与碰撞面对应，深色桁架在背景里。掉下去会回到最后站稳的那段车顶。

巡逻兵、炮车和无人机保留各自的位置和血量。车顶依次有机枪、速射、散射和激光补给。沿途没有倒计时换场。背景沿用出站时的晚霞，加入跨海桥、风机和双层钢轨。配乐暂用第二关已有的原创曲目。

## 登上检修车

![跳过贴地电轮](core.png)

检修车靠近时伸出黄黑踏板。首次落脚后两车相对速度归零，牵引器打开护板。前两发平射可以趴下躲，接着夹臂抬起，车顶亮起一串短线，电轮贴地扫过。击毁牵引器后结算。

## 复核

- Node.js 24 运行 `node --test scripts/test-switchyard*.mjs`，其中六项覆盖本关。固定输入用时 1809 帧，约 30 秒，保留三条命。
- 运行 `node scripts/build-switchyard-bridge.mjs` 后用 `BRIDGE_VIADUCT=1 node scripts/check-switchyard-bridge.mjs` 复核键盘和模拟双指，用 `BRIDGE_STATION=1` 复核两线过关继承和重试。
- 运行 `npm run offline:rust-sea` 后用 `BRIDGE_FILE=offline/RustSea-01.html node scripts/check-switchyard-bridge.mjs` 断网检查单文件入口。

下一轮先看手机上能否判断两车间距，以及转向时是否容易错过踏板。确认后再做车厢内侧路线、低横梁和沿途战斗。
