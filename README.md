# Pipi's English Island — 皮皮英语岛

一款面向 **4～5 岁幼儿园中班儿童**、针对 **iPad 横屏** 优化的沉浸式游戏化英语启蒙与语感培养 Web/PWA 应用，支持直接托管至 **GitHub Pages (HTTPS)**。

## 核心功能特性

- **四阶段、24 主题单元、96 个互动关卡**：覆盖 L1 声音唤醒 → L2 动作指令（TPR）→ L3 句式韵律 → L4 情境表达，内置 20% 螺旋复习机制。
- **四步微循环学习闭环**：
  1. `Story & Song`（沉浸绘本躲猫猫 + 原创韵律儿歌）
  2. `Play & Find`（喂食小熊拖拽/点击 + 泡泡点破，含 5/10/15 秒三级静默引导与零惩罚温和容错）
  3. `Magic Voice`（儿童宽容语音识别 ASR + 麦克风音量 VAD 兜底 + 3 拍节奏鼓点跟唱）
  4. `My Postcard`（自由拼搭明信片 + 真实原声录音，自动保存至家长端原声馆）
- **三层音频引擎**：0.85 倍速地道英语 TTS 配音 > 趣味拟音（SFX）> 自动压低（Ducking）的柔和背景音乐。
- **树屋装扮 & 韵律唱跳厅**：正向收集养成激励，无焦虑排行榜。
- **家长专区（含 Kids Category 合规 Parental Gate）**：学习周报、词汇热力图、亲子陪伴小贴士、宝贝原声馆、离线磨耳朵电台、单次游玩时长与温和晚安护眼遮罩。

## 本地运行

```bash
npm install
npm run dev
```

## 部署到 GitHub Pages（HTTPS）

1. 在 GitHub 上创建一个新仓库（例如 `pipis-english-island`）。
2. 将本工程推送到 `main` 分支：
   ```bash
   git init
   git add .
   git commit -m "Initial release of Pipi's English Island"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/<仓库名>.git
   git push -u origin main
   ```
3. 在 GitHub 仓库页面进入 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
4. 工作流 `.github/workflows/deploy.yml` 将自动构建并发布到 HTTPS 地址：`https://<你的用户名>.github.io/<仓库名>/`。
5. 在 **iPad Safari** 打开该 HTTPS 地址，点击「分享 → 添加到主屏幕」，即可作为全屏横屏 App 使用（HTTPS 环境下麦克风语音识别与原声录音均可正常启用）。
