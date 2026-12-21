# Gambling Box · 首页复刻

纯静态首页（原生 HTML / CSS / JS），**无需安装依赖或构建**，直接双击 `index.html` 即可打开。

## 主要功能

- **全屏背景**：铺满 `src/assets/background.jpg`，保留深色科技感滤镜（`saturate / hue-rotate / brightness / contrast`）与冷光网格叠层。
- **首页**：背景之上只保留一个较大的「开始游戏」按钮（无标题与副标题），从上方落下出现，动画约 0.9 秒。
- **开始按钮与视频播放**：深蓝低饱和样式并带轻微呼吸光晕；点击「开始游戏」后首页淡出并隐藏，直接进入全屏视频播放 `src/assets/bgm.mp4`（带声音、循环），没有任何占位提示或额外按钮。
- **手机适配**：
  - 按钮尺寸使用 `clamp()` 自适应字号与内边距，适配安全区与横屏矮视口；
  - 视频开启 `playsinline / webkit-playsinline / x5-playsinline`，手机点击后内联播放，不会弹出原生播放器；
  - 横屏视频在手机竖屏下自动旋转 90° 铺满屏幕，手机横屏时 `object-fit: cover` 铺满；
  - `play()` 在点击事件内同步调用，满足移动端浏览器「用户手势后才能带声音播放」的限制；若仍被拦截，点击屏幕即可重试播放。
- **响应式**：使用 `clamp()` 与安全区适配桌面、手机及横屏矮视口；桌面端视频等比完整显示（`object-fit: contain`）。

## 项目结构

```text
index.html                     页面入口（直接打开即可）
src/
  main.js                      首页结构、开始/隐藏首页与视频播放逻辑
  style.css                    背景滤镜叠层、首页样式、下落与淡出动画、视频播放、手机适配
  assets/
    background.jpg             页面背景图
    bgm.mp4                    开始游戏后播放的全屏视频（带声音）
.github/workflows/deploy.yml   推送到 main 后自动部署到 GitHub Pages
```

## 部署到 GitHub Pages

1. 将项目推送到 GitHub 仓库的 `main` 分支。
2. 在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**（工作流中已尝试自动启用，若未生效手动设置一次即可）。
3. 之后每次 `git push origin main` 或手动触发 workflow，都会自动发布整站静态文件，无需 `npm install` 或构建。

页面内所有资源均使用相对路径（`./src/...`、`./assets/...`），可直接部署在 `https://<用户名>.github.io/<仓库名>/` 子路径下。
