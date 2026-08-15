# AudioScribe AI · 全能音频转文字与 AI 总结

AudioScribe AI 是一个适合正式发布的纯前端通用音频转写网页。它支持上传本地音频文件，或输入可直接访问的音频 URL，调用你自己配置的 OpenAI 兼容转录接口和大模型接口，在浏览器中完成逐字稿生成与 AI 总结。

在线预览：<https://aa2fda7f31da.aime-app.bytedance.net>

## 适用场景

它适合用在会议纪要、课程录音整理、采访整理、播客复盘、语音备忘、内容切片、学习笔记整理、知识沉淀等各类长音频场景，尤其适合希望“不搭后端、直接静态部署”的用法。

## 已实现功能

- 上传 mp3、m4a、wav、aac、flac、ogg 等常见音频文件
- 输入音频直链 URL 并直接拉取音频
- 调用 OpenAI 兼容 `/audio/transcriptions` 接口进行转录
- 调用 OpenAI 兼容 `/chat/completions` 接口进行总结
- 输出核心观点摘要、主要话题列表、金句 / 精彩片段
- 支持一键复制文字稿和总结
- 支持下载文字稿和总结为 `.txt`
- API Key、URL、总结风格和最近结果保存在浏览器 `localStorage`
- 适合 GitHub Pages、静态托管和本地 HTML 直接部署

## 推荐接口组合

### 方案一：Whisper 转录 + 豆包总结

适合大多数长音频整理场景。

- 转录 Base URL：`https://api.openai.com/v1`
- 转录 Model：`whisper-1`
- 总结 Base URL：你自己的豆包兼容网关地址，例如 `https://ark.cn-beijing.volces.com/api/v3`
- 总结 Model：例如 `doubao-seed-1-6`

### 方案二：OpenAI 全套

- 转录 Base URL：`https://api.openai.com/v1`
- 转录 Model：`whisper-1`
- 总结 Base URL：`https://api.openai.com/v1`
- 总结 Model：例如 `gpt-4o-mini`

## 本地使用

如果只是自己本地使用，直接打开 `output/index.html` 即可查看界面。需要注意的是，本地以 `file://` 打开时，部分浏览器会对模块脚本或网络行为有额外限制，所以更推荐在本地起一个静态服务器后访问。

例如：

```bash
cd output
python3 -m http.server 8000
```

然后打开 `http://127.0.0.1:8000`。

## 部署到 GitHub Pages

这个项目本身就是静态网页结构，部署时只需要把 `output` 目录里的文件发布出去即可。

### 方法一：直接把 `output` 内容作为 Pages 根目录

将以下文件上传到仓库用于 GitHub Pages：

- `index.html`
- `styles.css`
- `app.js`
- `favicon.svg`

### 方法二：使用 `docs/` 目录

如果你的仓库主目录还要放其他内容，可以把 `output` 中的全部文件复制到仓库的 `docs/` 目录，然后在 GitHub Pages 设置中把发布源指向 `docs/`。

## 纯前端方案的限制

这个项目刻意不依赖后端，因此也会带来几个天然限制。

第一，如果音频 URL 本身不允许浏览器跨域访问，网页就无法直接读取该音频。第二，如果你使用的模型服务不支持浏览器跨域请求，前端也无法直接调用它。第三，如果你拿到的是页面链接、跳转链接或受限资源链接，网页无法像后端服务那样代你解析页面和鉴权。

遇到这些情况，最稳妥的办法仍然是：先把音频下载到本地，再上传到网页处理。

## 项目结构

```text
xiaoyuzhou-transcriber/
├── README.md
├── site.meta
└── output/
    ├── app.js
    ├── favicon.svg
    ├── index.html
    └── styles.css
```

## 后续可继续扩展的方向

如果你后面还想继续升级，这个正式版比较适合往下面几个方向演进：支持分段转录与超长音频切片、支持 Markdown 导出、支持摘要模板切换、支持 GitHub Actions 自动发布到 Pages，以及支持更多兼容接口的一键预设。 