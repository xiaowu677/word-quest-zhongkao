# 词途 · 中考英语高频词

一个离线优先的中考英语高频词练习 PWA。内置1000词，支持中英闪配、词义四选一、听音辨词、例句补词和搭配速配。

![词途今日任务](docs/screenshots/dashboard-desktop.png)

## 快速启动（Windows）

直接双击项目根目录中的 `启动游戏.cmd`。脚本会自动安装首次依赖、启动本地服务并打开浏览器。

停止运行时，关闭命令窗口或按 `Ctrl+C`。

## 功能

- 10章 × 5关 × 20词，确定性覆盖全部1000词
- 到期复习、错词重试、间隔阶梯和跨题型稳固判定
- 今日混合任务、章节地图、自由练习、错词本和统计页
- 1000个 Microsoft Aria 神经自然语音音频，正常语速并自动裁掉首尾静音
- 点击、答对、答错三种预加载音效，可单独开关
- 1000词语音离线包后台下载，并显示实时进度
- IndexedDB 本地进度、JSON 导出与导入
- PWA 离线缓存、GitHub Pages 部署配置

## 开发

```bash
npm install
npm run dev
```

常用命令：

```bash
npm test          # 单元与组件测试
npm run data:build
npm run audio:sfx   # 可从 public/sounds 下的 WAV 重新生成压缩音效
npm run build
npm run preview
```

Windows PowerShell 若禁止运行 `npm.ps1`，将命令中的 `npm` 改为 `npm.cmd` 即可。

## 重新生成微软单词音频

项目已包含 `public/audio/words` 下1000个 MP3 文件。首次重新生成前安装语音工具：

```powershell
python -m pip install -r .\requirements-audio.txt
```

然后运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\generate-audio.ps1
```

默认使用 Microsoft Edge 神经语音 `en-US-AriaNeural`，语速为 `+0%`。生成器会读取微软返回的逐词时间戳，只保留实际发音和少量前后留白，输出适合移动端离线播放的 MP3；当前1000词约5.4 MB，平均时长约0.9秒。可通过 `-Voice "en-US-JennyNeural"` 指定其他神经语音，通过 `-Rate "+5%"` 调整语速。生成器和构建校验都会检查文件是否完整。

## 词表格式

内容源为 `data/vocabulary.csv`，当前版本包含以下字段：

```text
编号,层级,单词,词性,中文释义,常见搭配/用法,简短例句,真题覆盖卷数,出现次数,依据来源
```

构建时会自动：

- 生成稳定的小写 `wordId`
- 校验重复词和必需字段
- 提取简短释义
- 拆分常见搭配
- 标记例句是否可直接用于补词题
- 生成带内容版本号的静态词库

替换词表后重新运行 `npm run data:build` 或直接构建即可。

## GitHub Pages

仓库包含 `.github/workflows/deploy.yml`。首次部署时，在 GitHub 仓库设置中将 Pages 的来源选择为 **GitHub Actions**。

如果项目部署在子路径，例如 `https://user.github.io/repo/`，构建时应设置：

```bash
VITE_BASE_PATH=/repo/ npm run build
```

应用使用 Hash Router，因此不需要额外的服务器路由回退配置。

## 数据与许可

- 应用代码采用 MIT License。
- 词表、中文释义和例句可能来自不同公开资料。公开分发词库前，请自行确认这些内容允许再分发或替换为自己拥有授权的内容。
- 单词发音通过 Microsoft Edge 神经语音预生成，移动端播放内置文件；只有文件无法播放时才回退到设备 Speech Synthesis API。
- 公开分发微软神经语音生成的音频前，请确认 Microsoft 相关服务条款允许该用途；正式商业发布可改用带 API Key 的 Azure Speech 服务。

## 学习规则

- 一局20个目标词：5个中英配对、10个四选一、5个轮换题
- 轮换题依次为听音、语境补词和搭配速配
- 复习阶梯：1、3、7、14、30天
- 错词插入4题后重问，单局最多重问2次
- 关卡内20词全部正式作答后才算覆盖完成
