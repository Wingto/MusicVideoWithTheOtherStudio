# 节气声事 · MusicVideoWithTheOtherStudio

参源社 × 他者间「节气声事」视听共创网站。代码从 Figma Make 项目 [Mobile website from design](https://www.figma.com/make/KZwEGDudqajwONU7sNmQ4i/Mobile-website-from-design) 迁移而来。

- 前端：Vite + React + TypeScript + Tailwind CSS 4，Hash 路由（`#` 欢迎页 → `#listen` 试听 → `#artist` 作品详情 / 申请共创）
- 数据：仓库内 JSON（`content/`），字段与原数据模型一致
- 部署：GitHub Actions → GitHub Pages（`https://wingto.github.io/MusicVideoWithTheOtherStudio/`）
- 后台：`/admin/`（[Sveltia CMS](https://sveltiacms.app/)，GitHub Token 登录，无需额外 OAuth 服务器）
- 申请共创：打开访客邮件 App，发到 `VITE_CONTACT_EMAIL`

网站不依赖 Supabase 或其它后端。字体使用系统宋体 / 黑体，不加载 Google Fonts，便于中国大陆访问。

## 目录

```
index.html               前台入口
public/admin/            Sveltia CMS 后台（构建后为 /admin/）
content/                 音乐人 / 作品 / 视觉创作人 / 视觉作品 JSON
src/App.tsx              前台页面
src/data/                读取 JSON、申请 mailto
public/assets/           原型图片、纸纹、示例音频
public/media/            CMS 上传的音频和封面
.github/workflows/       构建、测试与部署
```

## 你需要做的配置

### 1. 开启 GitHub Pages

1. 仓库 **Settings → Pages → Build and deployment → Source** 选 **GitHub Actions**。
2. 合并到 `main`（或在 **Actions → Build and deploy to GitHub Pages → Run workflow** 手动运行）。
3. 部署完成后访问：
   - 网站：`https://wingto.github.io/MusicVideoWithTheOtherStudio/`
   - 后台：`https://wingto.github.io/MusicVideoWithTheOtherStudio/admin/`
4. 使用自定义域名时，在 Pages 设置里填写域名即可，工作流会自动把 base 路径改为 `/`。

### 2. 设置联系邮箱（GitHub Variable）

仓库 **Settings → Secrets and variables → Actions → Variables**：

| 名称 | 值 |
|---|---|
| `VITE_CONTACT_EMAIL` | 工作室邮箱。访客点「申请共创」会打开邮件 App 发到这里 |

不填则前台提示「申请通道暂未开放」。修改变量后需要重新运行一次工作流，新的值才会进入构建。

### 3. 用 GitHub Token 登录后台

后台用 [Sveltia CMS](https://sveltiacms.app/docs/backends/github)，**Sign in with Token**，不需要自建 OAuth 应用。

1. GitHub **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**
2. Resource owner 选仓库所有者；Repository access 只勾选本仓库
3. Repository permissions：
   - **Contents**：Read and write（读写 JSON 和上传的音频 / 封面）
4. 打开 `/admin/`，点 **Sign in with Token**，把 token 贴进去。Token 只存在你的浏览器本地。

账号需要对本仓库有写权限。保存后 CMS 会直接提交到 `main`，GitHub Actions 随后重新构建网站（大约一两分钟）。

### 4. 在后台编辑内容 / 标记领取

| 集合 | JSON | 说明 |
|---|---|---|
| 音乐人 | `content/musicians.json` | 名字、介绍、头像 |
| 音乐作品 | `content/tracks.json` | 作品名、介绍、音频、时长、节气、领取状态、发布时间 |
| 视觉创作人 | `content/visual_creators.json` | 名字、介绍、邮箱 |
| 视觉作品 | `content/visual_works.json` | 作品名、介绍、视频外链、封面 |

- **领取状态**由管理员在「音乐作品」里改：`可申请` / `已被领取（共创中）` / `已完成`。访客申请只会发邮件，不会自动锁定。
- `发布时间`留空 = 草稿，网站不展示。
- 仓库是公开的：视觉创作人邮箱会出现在 GitHub 上，请谨慎填写。
- 音频、封面可在后台直接上传到 `public/media/`。

### 5. 补齐 Figma Make 中的图片和示例音频

Figma 的接口只能导出文本源码，以下二进制文件需要手动从 Make 项目导出，放到仓库的同名路径并提交：

| 文件 | 用途 |
|---|---|
| `public/assets/0bf11ffbfb7137fb.png` | 欢迎页主视觉 |
| `public/assets/6d12a5cc7393aa3a.png` | 页面底部 THE OTHER·STUDIO 标志 |
| `public/assets/listening-demo.mp3` | 《白序》示例音频（可随后在后台换成原曲） |
| `public/favicon.png`（可选） | 网站图标，放入后在 `index.html` 加 `<link rel="icon" href="favicon.png" />` |

缺少这些文件时，页面会在对应位置显示文字替代，不会报错。曲目列表原本是图片，现已改为文字渲染。

### 6. 音频与 1080P 视频（仓库大小限制）

GitHub 对仓库和单文件有限制，**不要把 1080P 视频提交进 git**：

| 限制 | 数值 | 建议 |
|---|---|---|
| 单文件警告 / 硬上限 | 50 MB / 100 MB | 音频单首尽量小于 10 MB（192–256 kbps MP3 / AAC） |
| GitHub Releases 单文件 | 2 GB | **1080P 视频放这里**，或放其它可直链的对象存储 |
| 仓库体积 | 宜保持较小 | 封面用压缩 JPG/WebP；不要把成片视频推进 `public/` |

视觉作品的 `video_url` 填完整 `https://` 地址，例如：

```
https://github.com/Wingto/MusicVideoWithTheOtherStudio/releases/download/videos-v1/prelude-1080p.mp4
```

上传 Releases 资源：仓库 **Releases → Create a new release**，挂上 MP4（建议 H.264 + faststart，短边 ≥ 1080）。后台「视频地址」粘贴资源链接即可。封面仍可上传到仓库。

## 数据字段（与原模型对应）

访客只能看到已发布的音乐作品；领取状态为「共创中 / 已完成」时，详情页隐藏申请表单。

| 集合 | 主要字段 |
|---|---|
| `musicians` | `id` `name` `bio` `avatar_path` `created_at` |
| `tracks` | `id` `musician_id` `title` `description` `audio_path` `duration_sec` `solar_term` `claim_status` `claimed_by` `published_at` `sort_order` |
| `visual_creators` | `id` `name` `bio` `email` `created_at` |
| `visual_works` | `id` `creator_id` `track_id` `title` `description` `video_url` `video_aspect` `video_width` `video_height` `cover_path` `published_at` |

## 本地开发

```bash
cp .env.example .env.local   # 填入 VITE_CONTACT_EMAIL
npm install
npm run dev                  # http://localhost:5173/ ，后台 http://localhost:5173/admin/
npm test                     # 单元测试
npm run test:e2e             # Playwright（会先 build 再 preview）
npm run build                # 类型检查 + 构建到 dist/
```

本地打开 `/admin/` 仍通过 GitHub API 读写本仓库（登录后提交到 `main`）。
