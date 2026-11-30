# 牧场好手

《牧场好手》是一款 3D 牧场经营养成游戏。带羊群轮牧、给羊补水、训练牧羊犬麦芽，逐步解锁农田、商店、雇工和羊圈扩建。夜间可以点亮圈门灯、派麦芽巡逻，并在小地图上查看狼的位置。

[GitHub Pages 在线试玩](https://chenziq.github.io/woolridge-ranch/)

当前版本 v0.5.15。支持电脑和手机浏览器，存档保存在当前浏览器中。使用视角工具栏的「抓手」可拖动 3D 牧场画面，小地图视野框会随镜头移动和缩放。顶部时钟显示当前时段，天黑前会提醒羊群归圈。午夜后可继续经营，凌晨天色渐亮，早上 08:00 起满足条件即可自动日结。背景音乐、游戏音效和随天气变化的环境音可在设置中单独开关和调节音量。

## 本地运行

需要支持 WebGL 2 的浏览器。用 Python 3 启动本地服务器。

```sh
python3 -m http.server 8000
```

打开 [本地试玩](http://localhost:8000/)。使用 Node.js 运行游戏规则测试。

```sh
node --test tests/*.test.mjs
```

Three.js 的授权许可见 [src/vendor/LICENSE](src/vendor/LICENSE)。
