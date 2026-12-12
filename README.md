# 地铁驾驶模拟器

手机横版、原生 Canvas 2D、零依赖的地铁第一人称驾驶模拟器。

## 目录结构

```
src/                 源码（按模块拆分，日常改这里）
  index.html         开发版页面，外链 css/js，可直接双击打开调试
  style.css          页面样式（铺满、禁缩放、禁选中）
  js/
    00-core.js       画布初始化、数学/绘图工具、透视投影 P()、隧道断面剖面数据
    01-state.js      全局状态 game、城市与线路数据、站台里程、物理常量、雨刮/照明灯状态、布局与手柄几何
    02-sim.js        物理更新 update()、到站停靠、开关门推进
    03-world.js      隧道/高架共用的世界绘制：隧道壁、地面、轨道、顶灯、站台、屏蔽门、纵深压暗
    04-outdoor.js    高架段环境：天空、城市天际线、随里程滚动的护栏、雨丝
    05-cockpit.js    驾驶舱：操作台、风挡玻璃、雨滴与雨刮、手柄、仪表、车门/照明灯按钮、HUD
    06-content.js    版本号与「关于」正文文案
    07-cover.js      主界面右侧 3D 车站封面动画（进站/停靠/开门/驶出）
    08-ui.js         主界面、关于页、选城市、线路图
    09-main.js       主循环 frame()、指针交互、调试参数
tools/
  split.py           一次性拆分脚本（已执行完毕，留作记录）
  build.py           把 src/ 内联成单文件
dist/                构建产物目录（不进 git）
  地铁驾驶模拟器.html  自包含单文件，用于发布
```

## 改代码的流程

1. 改 `src/js/` 下对应模块（改完刷新 `src/index.html` 即可看效果）。
2. `python3 tools/build.py` 重新生成 `dist/地铁驾驶模拟器.html`。
3. 发布：`lark-cli apps +deploy --file-path ./dist/地铁驾驶模拟器.html --app-id app_17k4f8egfrr`。
4. `git add -A && git commit && git push`。

## 版本号

只改 `src/js/06-content.js` 里的 `VER = [主, 次, 修订]`：

- 升修订：末位 +1
- 升次：次位 +1，修订清零
- 升主：主位 +1，次位与修订都清零

主界面左下角角标与「关于」页标题都引用同一个 `VSTR`。
