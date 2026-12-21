# 回话研究所 · Reply Studio

> **同一句话，四种回法。** 把对方的消息贴进来，按「温柔型 / 共情型 / 犀利型 / 转移话题型」四种风格各生成三条回复，挑一句顺眼的，复制就能发。

技术栈：**Next.js 14 + Supabase + Vercel + GitHub**，全部在免费额度内，零基础也能跑起来。

---

## 一、这个网站有什么

- **四种回复风格**：温柔型 🌸、共情型 🌊、犀利型 ⚡、转移话题型 🎈，每种风格有自己的代表色、定位和小贴士。
- **11 类聊天场景自动识别**：催促追问、指责阴阳、冷淡敷衍、诉苦低落、求助索取、暧昧想念、夸奖好消息、邀约见面、打招呼、道歉求和、通用回应。识别不准时可以手动切换。
- **176 条现成话术**：每类场景 × 每种风格 × 4 条，每次生成 3 条，点「换一批」会轮换。
- **一键复制**：点「复制」直接写入剪贴板，去微信 / QQ 里粘贴就行。
- **收藏夹**：喜欢的句子点「收藏」存起来。配置了 Supabase 就存云端（按浏览器匿名设备号隔离），没配置就自动存到浏览器本地，**网站永远能正常用**。
- **完整的兜底逻辑**：`/api/generate` 接口异常时，浏览器会自动用同一套引擎本地生成，不会白屏。

> 话术只是参考：发之前按你们真实的关系改一两个字，会更像你。

---

## 二、它是怎么跑起来的

```
┌─────────────────────────────┐
│  浏览器：Next.js 页面         │
│  app/page.js + components/   │
└──────────────┬──────────────┘
               │ ① 点「生成」→ POST /api/generate
               ▼
┌─────────────────────────────┐
│  Vercel Serverless Function  │
│  app/api/generate/route.js   │
│        ↓ 调用                 │
│  lib/engine.js（识别意图+挑话术）│
└─────────────────────────────┘

┌─────────────────────────────┐
│  Supabase 云数据库            │
│  saved_replies 表 + RLS 策略  │
└──────────────▲──────────────┘
               │ ② 点「收藏」→ @supabase/supabase-js 直接读写
               │    （请求头带 x-device-id，只能读写自己的收藏）
```

| 平台 | 负责什么 | 免费额度够不够 |
| --- | --- | --- |
| **GitHub** | 存放代码，Vercel 从仓库自动拉取部署 | 公开仓库无限 |
| **Vercel** | 托管网页 + 运行 `/api/generate` 云函数 | 个人使用完全够 |
| **Supabase** | 云数据库，保存收藏夹 | 免费版 500MB 数据库，够用很久 |

---

## 三、目录结构

```
reply-styles-studio/
├── app/
│   ├── layout.js              # 页面外壳：标题、描述、字体等全局设置
│   ├── page.js                # 首页：导航、首屏、风格图鉴、技术栈、页脚
│   ├── globals.css            # 全部样式（配色变量在最上面的 :root 里）
│   ├── icon.svg               # 站点图标（浏览器标签页上的小图标）
│   └── api/generate/route.js  # 云函数接口：POST /api/generate
├── components/
│   └── Studio.js              # 核心交互组件：输入 → 生成 → 复制 → 收藏
├── lib/
│   ├── engine.js              # ★ 话术库 + 意图识别 + 生成引擎（想改内容改这里）
│   └── storage.js             # 收藏夹存储：Supabase 云端 / localStorage 本地
├── supabase/
│   └── schema.sql             # 建表 + 行级安全策略（在 Supabase 里执行一次）
├── .env.example               # 环境变量模板
├── next.config.mjs
├── jsconfig.json              # 让 @/lib/engine 这种路径别名生效
└── package.json
```

---

## 四、第一步：本地跑起来（约 3 分钟）

**前提**：电脑装了 Node.js 18.17 或更高版本。没有的话去 <https://nodejs.org> 下载 LTS 版安装。终端输入 `node -v` 能看到版本号即可。

```bash
# 1. 进入项目文件夹
cd reply-styles-studio

# 2. 安装依赖（第一次会下载 1~2 分钟）
npm install

# 3. 启动本地开发服务器
npm run dev
```

浏览器打开 <http://localhost:3000> 就能看到网站。

> 这时收藏夹显示「💾 本地收藏」，完全正常——收藏会存在浏览器本地，先把第二步做完就能云端同步。

---

## 五、第二步：接入 Supabase（约 3 分钟）

1. 打开 <https://supabase.com> → 注册 / 登录 → **New project**。
   - Name：`reply-styles-studio`
   - Database Password：设一个密码并自己记好（后面一般用不到）
   - Region：选离你近的，比如 `Southeast Asia (Singapore)` 或 `Northeast Asia (Tokyo)`
2. 等 1~2 分钟项目创建完成。左侧菜单点 **SQL Editor** → **New query**，把 `supabase/schema.sql` 的全部内容粘贴进去 → 点 **Run**，看到 `Success` 即可。
3. 左侧最下面 **Project Settings（齿轮图标）→ API**，复制两个值：
   - `Project URL` → 填到 `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → 填到 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. 在项目根目录新建文件 `.env.local`（复制 `.env.example` 改名即可），填入：

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://你的项目编号.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=你的anon public key
   ```

5. 重新启动 `npm run dev`（改环境变量后必须重启）。打开页面，收藏夹右边变成 **「☁️ 已连接 Supabase 云端收藏」** 就成功了。
6. 验证一下：随便生成一条回复点「收藏」→ 回到 Supabase 左侧 **Table Editor** → `saved_replies` 表，看到多了一行数据。

> **安全说明**：`anon public key` 是设计成可以放在浏览器里的公开密钥；真正保护数据的是 `schema.sql` 里的行级安全策略（RLS）——每个浏览器带自己的匿名 `x-device-id` 请求头，只能读写自己的收藏。**千万不要**把 `service_role` key 填进任何 `NEXT_PUBLIC_` 变量或提交到 GitHub。
>
> `.env.local` 已被 `.gitignore` 忽略，不会被推到 GitHub。

---

## 六、第三步：代码放到 GitHub

本项目已创建好公开仓库：<https://github.com/Liu-658/reply-styles-studio>

以后你在本地改了代码，用下面任一种方式同步：

**方式 A：命令行（推荐）**

```bash
# 第一次：把仓库克隆到本地（如果本地已经有项目文件夹，可跳过）
git clone https://github.com/Liu-658/reply-styles-studio.git
cd reply-styles-studio

# 以后每次改完：
git add .
git commit -m "改了什么，比如：新增夸奖类话术"
git push
```

> 第一次 `git push` 会让你登录 GitHub。用户名填 `Liu-658`，密码处要填 **Personal Access Token**（GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token，勾选 `repo`）。

**方式 B：网页上传（不想碰命令行）**

GitHub 打开仓库 → **Add file → Upload files** → 把改好的文件拖进去 → 底部 **Commit changes**。

**方式 C：完全从零新建仓库**

GitHub 右上角 **+ → New repository** → 名字 `reply-styles-studio` → Public → Create。然后按页面提示把本地代码 push 上去即可。

---

## 七、第四步：部署到 Vercel（约 2 分钟）

1. 打开 <https://vercel.com> → **Sign Up / Log In** → 选 **Continue with GitHub** 并授权。
2. 控制台点 **Add New… → Project** → 找到 `reply-styles-studio` → 点 **Import**。
   （也可以直接访问 <https://vercel.com/new> 导入）
3. **Configure Project** 页面：
   - Framework Preset 会自动识别为 **Next.js**，不用改；
   - Root Directory 保持默认；
   - 展开 **Environment Variables**，加两条：
     - Name：`NEXT_PUBLIC_SUPABASE_URL`，Value：你的 Project URL
     - Name：`NEXT_PUBLIC_SUPABASE_ANON_KEY`，Value：你的 anon public key
4. 点 **Deploy**，等约 1 分钟，看到 🎉 就部署好了，会得到一个 `https://reply-styles-studio-xxxx.vercel.app` 的网址。
5. 打开网址检查：生成一条回复、点收藏，徽章显示「☁️ 已连接 Supabase 云端收藏」即全部打通。

**两个容易踩的坑：**

- 如果先部署、后加环境变量：改完环境变量必须去 **Deployments → 最新一条右边的 ⋯ → Redeploy**，否则网站还是旧配置。
- 以后每次 `git push` 到 `main` 分支，Vercel 都会自动重新部署，不用手动操作。

（可选）想用自己的域名：Vercel 项目 → **Settings → Domains** → 添加域名 → 按提示到域名服务商配置 CNAME。

---

## 八、环境变量一览

| 变量名 | 必填 | 在哪填 | 说明 |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | 可选 | 本地 `.env.local` / Vercel 环境变量 | Supabase 项目地址 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 可选 | 本地 `.env.local` / Vercel 环境变量 | Supabase 匿名公开密钥 |

两条都不填：网站照常运行，收藏存浏览器本地。
两条都填：收藏同步到 Supabase 云端。

---

## 九、想改内容？最常改的 3 个地方

1. **改话术 / 加话术** → `lib/engine.js` 里的 `TEMPLATES`。
   结构是 `TEMPLATES.场景key.风格key = [四条句子]`，例如：

   ```js
   chase: {                       // 场景：催促追问
     gentle: [                    // 风格：温柔型
       '我在呢，别急呀～给我十分钟，弄完第一时间回你。',
       // ……
     ],
   },
   ```

   改完保存，本地刷新页面就能看到；push 后 Vercel 自动更新。

2. **改首页示例句** → `lib/engine.js` 里的 `EXAMPLES` 数组。

3. **改配色 / 字体 / 字号** → `app/globals.css` 最上面的 `:root` 变量（四种风格颜色、纸张底色、圆角阴影都在那）。

4. **想新增一种风格** → `lib/engine.js` 的 `STYLES` 加一项、`TEMPLATES` 每个场景下加对应数组、`supabase/schema.sql` 的 `check (style in (...))` 加上新 key 并在 Supabase 重新执行一次；`app/page.js` 里的统计数字和示例映射也顺手补上。

---

## 十、接口说明

### `POST /api/generate`

请求体（JSON）：

```json
{ "text": "在吗？怎么还不回我消息", "scene": "auto", "seed": 0 }
```

- `text`：对方说的话，必填，最多 500 字
- `scene`：`auto` 自动识别，或指定意图 key：`chase` / `conflict` / `cold` / `vent` / `request` / `flirt` / `praise` / `invite` / `greeting` / `apology` / `default`
- `seed`：任意整数，换一个值结果就轮换一批

返回（节选）：

```json
{
  "ok": true,
  "intent": "chase",
  "intentLabel": "催促追问",
  "advice": "对方在催：先给一个明确的时间点……",
  "results": [
    {
      "key": "gentle",
      "name": "温柔型",
      "replies": ["我在呢，别着急呀～……", "……", "……"]
    }
  ]
}
```

---

## 十一、常见问题

**Q1：不配置 Supabase 能用吗？**
能。所有生成、复制功能都不依赖数据库，收藏会存在当前浏览器里。

**Q2：明明填了环境变量，为什么还显示「本地收藏」？**
本地开发：改完 `.env.local` 要重启 `npm run dev`。Vercel：加完变量要 Redeploy 一次。另外检查变量名是否完全一致（`NEXT_PUBLIC_` 前缀不能少）。

**Q3：点收藏报错 / 一直提示「云端没存上」？**
① `supabase/schema.sql` 没执行或执行失败；② `NEXT_PUBLIC_SUPABASE_URL` 填错（应该以 `https://` 开头、以 `.supabase.co` 结尾）；③ 填成了 `service_role` key。重新检查后在浏览器按 F12 看 Console 里的具体报错最准。

**Q4：`npm install` 很慢或报超时？**
换国内镜像：`npm config set registry https://registry.npmmirror.com`，再重新 `npm install`。

**Q5：3000 端口被占用？**
`npm run dev -- -p 3001`，然后打开 <http://localhost:3001>。

**Q6：部署到 Vercel 后打不开 / 构建失败？**
先看 Vercel 部署日志里红色的报错行；最常见的还是 Node 版本太低（需要 18.17+）或环境变量名写错。本项目只用了 Next.js 14 + React 18 + @supabase/supabase-js，没有其他依赖，正常情况下首次构建即可通过。

---

## 十二、许可

个人学习与课程实训可自由使用和修改。话术内容仅为沟通参考，请结合真实关系使用。