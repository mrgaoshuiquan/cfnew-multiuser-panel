<img src="./docs/logo.svg" width="56" height="56" alt="CFnew">

# CFnew 多用户面板（cfnew-multiuser-panel）

[![Node.js 22](https://img.shields.io/badge/Node.js-22-43853d)](https://nodejs.org/)
[![部署平台](https://img.shields.io/badge/部署-Vercel-black)](https://vercel.com/)
[![源码许可](https://img.shields.io/badge/源码许可-署名与禁止冒充原创-blue)](./LICENSE)

> **这是 [byJoey/cfnew-panel](https://github.com/byJoey/cfnew-panel) 的二次开发版本，不是原版。**
> 在原版「单人使用」的基础上，增加了**注册 / 登录 / 管理员后台 / 一人一个 UUID / 一键封禁**，适合一个人给一群朋友（几十到上百人）分发订阅，并且能随时封掉某一个人。
> 原作者的版权、许可和来源说明全部保留，见文末「[来源、许可与修改说明](#来源许可与修改说明)」。

配套后端（Cloudflare 端）：**[cfnew-multiuser-core](https://github.com/mrgaoshuiquan/cfnew-multiuser-core)**。**两个仓库必须配合使用**，本仓库是前端面板，只负责网页和订阅；真正转发节点流量的是后端。

> 本项目供学习与网络技术研究，请遵守当地法律及所用平台的服务条款。

<picture>
  <img alt="用户面板" src="./docs/user-panel.jpg">
</picture>

## 目录

- [它能做什么](#它能做什么)
- [工作原理（一张图看懂）](#工作原理一张图看懂)
- [部署前准备](#部署前准备)
- [第一步：部署后端（Cloudflare）](#第一步部署后端cloudflare)
- [第二步：创建 KV 并拿到三个编号](#第二步创建-kv-并拿到三个编号)
- [第三步：创建 API 令牌](#第三步创建-api-令牌)
- [第四步：把本仓库放到你自己的 GitHub](#第四步把本仓库放到你自己的-github)
- [第五步：部署到 Vercel](#第五步部署到-vercel)
- [第六步：第一次使用](#第六步第一次使用)
- [环境变量总表](#环境变量总表)
- [管理员后台怎么用](#管理员后台怎么用)
- [普通用户怎么用](#普通用户怎么用)
- [用户能改什么，不能改什么](#用户能改什么不能改什么)
- [封禁的原理与局限](#封禁的原理与局限)
- [安全说明](#安全说明)
- [自定义外观](#自定义外观)
- [让订阅客户端能访问](#让订阅客户端能访问)
- [Free CPU 保护](#free-cpu-保护)
- [KV 数据结构](#kv-数据结构)
- [常见问题排查](#常见问题排查)
- [更新与限制](#更新与限制)
- [开发与验证](#开发与验证)
- [来源、许可与修改说明](#来源许可与修改说明)

## 它能做什么

| 功能 | 说明 |
| --- | --- |
| 注册 / 登录 | 用户在 `/login`、`/register` 注册登录。默认**需要邀请码**才能注册，也可以改成开放注册。 |
| 一人一个 UUID | 每个用户注册时自动生成独立 UUID，订阅链接互不相同。 |
| 一人一份配置 | 用户在自己的面板里改优选地址、IPv4/IPv6、运营商等，**只影响自己**，不影响别人。 |
| 管理员后台 | `/administrator`：用户列表、搜索、封禁 / 解封、改密码、设置到期时间、重置 UUID、删除；邀请码管理。 |
| 邀请码 | 可自定义邀请码（如 `VIP888`），可设置可用次数（0 = 无限次）和账号有效天数（0 = 永久）。 |
| 账号管理 | 用户可复制自己的订阅链接和 UUID、修改密码、退出所有设备。 |
| 防暴力破解 | 登录、注册、管理员登录都有次数限制，记录存在 KV，换浏览器或清缓存也绕不过。 |
| 客户端图标 | 订阅区的 Clash、Stash、Surge、sing-box、Loon、Quantumult X、v2rayNG、NekoRay、Shadowrocket 按钮带图标。 |
| 随机二次元背景 | 登录 / 注册 / 管理员登录页使用随机背景图，可一键关闭（见[自定义外观](#自定义外观)）。 |

原版保留的能力：WebSocket / XHTTP、出站代理、ECH、IPv6、各客户端订阅生成（`base64`、`v2ray`、`clash`、`stash`、`singbox`、`surge`、`loon`、`quanx`、`vg`）、Free CPU 保护、深浅色主题。

## 工作原理（一张图看懂）

```text
 用户浏览器 / 订阅客户端
        │  登录、看面板、拉订阅
        ▼
 ┌───────────────────────────┐        读写用户表 / 配置（Cloudflare REST API）
 │ Vercel：本仓库（前端面板） │ ───────────────────────────────┐
 │ 登录 · 管理后台 · 订阅生成 │                                │
 └───────────────────────────┘                                ▼
        │ 读取管理员全局配置                         ┌──────────────────────┐
        ▼                                            │  Cloudflare KV（C）   │
 ┌───────────────────────────┐   连接时按 UUID 查表   │ user:…  th:…  cfg:… │
 │ Cloudflare Pages / Worker │ ◀────────────────────  │ name:…  invite:…    │
 │ 后端：cfnew-multiuser-core │                       └──────────────────────┘
 └───────────────────────────┘
        ▲
        │ 节点流量直接连这里，不经过面板
     客户端节点
```

要点：

1. **面板（Vercel）和后端（Cloudflare）共用同一个 KV。** 面板写用户，后端读用户。
2. 后端被打过补丁：连接进来时，先看是不是管理员 UUID，不是就去 KV 里查这个 UUID 是否属于某个**状态为 active** 的用户。
3. 所以封禁 = 把 KV 里这个用户的状态改成 `banned`，后端约 30 秒内就拒绝他的新连接。

## 部署前准备

你需要：

- 一个 **GitHub** 账号（放代码）。
- 一个 **Cloudflare** 账号（后端 + KV），免费即可。
- 一个 **Vercel** 账号（前端面板），免费 Hobby 即可。建议用 GitHub 登录。
- 一台能上网的电脑。**如果是公用电脑**：不要保存密码、令牌，用完退出所有账号，并删除下载的压缩包。
- 一个文本文件，用来临时记录下面要用到的几个值（用完请删除，不要截图发给别人）。

> 提醒：密码、`SESSION_SECRET`、`CF_API_TOKEN` 这些**只填在 Vercel 的环境变量里**，不要写进代码、不要提交到 GitHub、不要发给任何人。

## 第一步：部署后端（Cloudflare）

后端在另一个仓库，**请先完整按照后端仓库的 README 做完**：
👉 [cfnew-multiuser-core 的 README](https://github.com/mrgaoshuiquan/cfnew-multiuser-core#readme)

做完后你应该得到：

- 一个后端地址，例如 `https://你的后端.pages.dev`（**末尾不要带 `/`**）。
- 一个**管理员 UUID**（你自己生成的，格式像 `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`，全部小写）。
- 后端已绑定名为 `C` 的 KV，并已重新部署。
- 浏览器打开 `https://你的后端.pages.dev/管理员UUID/api/config` 能看到一段 JSON，里面有 `"kvEnabled":true`。

> 生成 UUID：可在任意在线 UUID 生成器网站生成，选 v4，复制下来保存到你的文本文件里。

## 第二步：创建 KV 并拿到三个编号

> 如果你在后端教程里已经创建并绑定了 KV，这一步只需要**找到编号**。

1. 登录 [Cloudflare 控制台](https://dash.cloudflare.com/)。
2. 左侧菜单找到 **存储和数据库（Storage & Databases）→ KV**。
3. 点击 **创建（Create）**，名称随意（例如 `cfnew-kv`），创建。
4. 点进这个 KV，页面上有 **命名空间 ID（Namespace ID）**，一串 32 位字母数字——这就是 `CF_KV_NAMESPACE_ID`，复制保存。
5. 账户 ID（Account ID）：回到控制台首页，在右侧或账户名旁边的 `⋮` 菜单里能看到 **复制账户 ID**；也可以看浏览器地址栏，`dash.cloudflare.com/` 后面那串 32 位字符就是 `CF_ACCOUNT_ID`。
6. 确认后端 Pages / Worker 的 **设置 → 绑定** 里，KV 的变量名是 `C`，并指向**同一个** KV。

你现在手上有：`CF_ACCOUNT_ID`、`CF_KV_NAMESPACE_ID`。下一步拿第三个。

## 第三步：创建 API 令牌

**这个令牌是干什么的？** 面板在 Vercel 上，KV 在 Cloudflare 上，面板要读写 KV（保存用户、邀请码）就需要一把"钥匙"，这把钥匙就是 API 令牌（API Token）。我们只给它 **KV 的读写权限**，别的什么都不给。

> 令牌创建后**只显示一次**。请提前准备好一个文本文件，创建出来马上复制粘贴保存。

### 1. 进入令牌页面

1. 登录 [Cloudflare 控制台](https://dash.cloudflare.com/)。
2. 点击右上角**头像** → **我的个人资料（My Profile）**。
3. 左侧菜单点 **API 令牌（API Tokens）**。
   - 直接访问也可以：`https://dash.cloudflare.com/profile/api-tokens`
4. 点蓝色按钮 **创建令牌（Create Token）**。

### 2. 选择"自定义令牌"

页面会列出很多现成模板（编辑 Cloudflare Workers、读取账户设置等），**一个都不要选**。

- 拉到页面**最下面**，找到 **创建自定义令牌（Create Custom Token）**，点它右边的 **开始使用（Get started）**。
- 如果你的界面是"从头开始（Start from scratch）"，选它，效果相同。

### 3. 填写令牌信息

1. **令牌名称（Token name）**：随便起，例如 `cfnew-panel-kv`，方便以后认出它。
2. **权限（Permissions）**：这里有三个下拉框，**从左到右依次选**：

   | 第 1 个下拉框 | 第 2 个下拉框 | 第 3 个下拉框 |
   | --- | --- | --- |
   | **账户（Account）** | **Workers KV 存储（Workers KV Storage）** | **编辑（Edit）** |

   - 第 1 个下拉框默认可能是"区域（Zone）"，**要改成"账户（Account）"**，否则下面找不到 KV 选项。
   - 第 2 个下拉框选项很多，可以直接在框里输入 `KV` 来筛选。
   - "编辑"已经包含"读取"。想更保险，也可以再点 **+ 添加更多（Add more）** 加一行：账户 → Workers KV 存储 → 读取，两行都有也没问题。
   - **除此以外不要加别的权限。**
3. **账户资源（Account Resources）**：
   - 第一个下拉框选 **包括（Include）**
   - 第二个下拉框选 **你的账户**（只有一个账户时选"所有账户"也行）
4. **客户端 IP 地址筛选（Client IP Address Filtering）**：**留空，不要填**。Vercel 的出口 IP 不固定，填了会导致面板被拒绝。
5. **TTL（生效/失效日期）**：可以不填（长期有效）。如果设置了过期日期，过期后面板会读不到 KV，请记得到期前换新令牌。

### 4. 创建并复制令牌

1. 点页面下方 **继续以显示摘要（Continue to summary）**。
2. 摘要里应该能看到类似：`账户 — Workers KV 存储：编辑`。确认无误后点 **创建令牌（Create Token）**。
3. 页面会显示一长串字符（通常 40 位左右，包含大小写字母、数字、下划线和短横线）——**这就是 `CF_API_TOKEN`**。
4. 点 **复制（Copy）**，立刻粘贴到你的文本文件里保存。
5. **不要点页面上的"测试"按钮里的命令发给别人**，也**不要截图发给任何人**（包括问问题时）。需要截图求助时，请先把令牌打码。

> 如果关闭了页面没复制到：回到令牌列表，找到这个令牌，点右侧 **⋯ → 滚动（Roll）** 可以生成新的令牌值，旧值立即失效。滚动后记得到 Vercel 把 `CF_API_TOKEN` 更新为新值，并 Redeploy。

### 5. 填到哪里

令牌**只填一个地方**：Vercel 项目的环境变量 `CF_API_TOKEN`（见[第五步](#第五步部署到-vercel)）。

- 变量名：`CF_API_TOKEN`（全大写）
- 值：刚才复制的那串字符，**前后不能有空格或换行**

不要写进代码，不要提交到 GitHub，不要放在聊天或截图里。

### 6. 怎么确认令牌是对的

部署完成后，打开 `https://你的面板域名/administrator` 登录，到 **邀请码** 页生成一个邀请码：

- 生成成功 → 令牌、账户 ID、命名空间 ID 三个值都正确。
- 提示 KV 相关错误 → 看下面的对照表。

| 现象 | 可能原因 | 处理 |
| --- | --- | --- |
| 提示 KV 错误 / 401 / 403 / Authentication error | 令牌复制不完整、带了空格，或权限选错（没选"账户"层级的 Workers KV 存储） | 重新检查权限；必要时删除令牌重建，更新 Vercel 变量后 Redeploy |
| 提示 404 / namespace not found | `CF_KV_NAMESPACE_ID` 填错，或不是这个账户下的 KV | 回到第二步重新复制命名空间 ID |
| 提示 account 相关错误 | `CF_ACCOUNT_ID` 填错，或令牌的"账户资源"没选到这个账户 | 重新核对账户 ID 和令牌账户资源 |
| 一开始正常，过一段时间突然全部报错 | 令牌设置了过期时间，或被你在 Cloudflare 里删除/滚动了 | 新建令牌并更新变量 |
| 改了变量还是旧错误 | Vercel 没重新部署 | Deployments → Redeploy |

### 安全提醒

- 这个令牌只有 KV 权限，即使泄露，别人也动不了你的域名、Worker 和账号，但**能读写你所有用户的数据**，所以仍要保密。
- 怀疑泄露时：到令牌列表**删除**它，重新创建，再更新 Vercel 变量。
- 公用电脑：用完后退出 Cloudflare 账号，不要让浏览器保存页面内容，并清空保存令牌的文本文件。

## 第四步：把本仓库放到你自己的 GitHub

Vercel 需要从你自己的 GitHub 仓库部署。

**方式 A：Fork（最简单）**

1. 打开本仓库页面，右上角点 **Fork**，创建到你自己的账号下。
2. 建议把 Fork 出来的仓库设为 **Private**（Settings → General → 最底部 Change visibility）。这样别人看不到你的部署配置。

**方式 B：下载后上传**

1. 点绿色 **Code → Download ZIP**，解压。
2. GitHub 右上角 **+ → New repository**，起个名字，选 Private，创建。
3. 在新仓库页面点 **uploading an existing file**，把解压出来的**文件夹里面的全部内容**拖进去，**不要上传外面那一层文件夹本身**，也不要上传 `node_modules`。
4. 点 **Commit changes**。

仓库根目录应该能看到 `api`、`src`、`public`、`package.json`、`vercel.json` 等。

## 第五步：部署到 Vercel

1. 打开 [vercel.com](https://vercel.com/)，用 GitHub 登录。若看不到仓库，到 Vercel 账号设置里连接 GitHub，并允许访问该仓库。
2. 点 **Add New… → Project**，在列表里找到你的仓库，点 **Import**。
3. **Application Preset（旧界面叫 Framework Preset）选择 `Other`。** 如果被自动识别成 Node / 其它，请手动改成 `Other`。
4. Root Directory 保持默认（仓库根目录）；Build Command、Output Directory 不用填。
5. 展开 **Environment Variables**，按[环境变量总表](#环境变量总表)逐个添加。变量名**区分大小写**，`w` 必须是小写。
6. 点 **Deploy**，等待 1～2 分钟，显示 Congratulations 即成功。
7. 点 **Continue to Dashboard**，记下分配的域名（例如 `xxx.vercel.app`）。
8. 修改任何环境变量后，都要 **Deployments → 最新一条右侧 `⋯` → Redeploy** 才会生效。

### 必须检查：关闭 Vercel 的访问保护

如果别人（或订阅客户端）打开你的域名先看到 **Vercel 登录页**，说明开了保护：

1. 项目 **Settings → Deployment Protection**。
2. 把 **Vercel Authentication** 关掉（或对 Production 设为公开）。
3. 用**没登录 Vercel 的浏览器**（或手机流量）再打开域名确认。

### 可选：绑定自己的域名

项目 **Settings → Domains → Add**，按提示到你的域名服务商添加 DNS 记录。绑定后，订阅链接会使用你的域名。

## 第六步：第一次使用

1. **管理员登录：** 打开 `https://你的面板域名/administrator`，输入你设置的 `ADMIN_USER` 和 `ADMIN_PASSWORD`。
2. **生成邀请码：** 管理后台 → **邀请码** 页，填写
   - 邀请码：留空则自动生成，也可自定义（4～64 位字母数字，如 `VIP888`）
   - 可用次数：`1` 为一次性，`0` 为无限次
   - 账号有效天数：`0` 为永久
   - 备注：自己看的
3. 把邀请码发给朋友。
4. **用户注册：** 朋友打开 `https://你的面板域名/register`，填邀请码、用户名、密码。
5. **用户登录：** `https://你的面板域名/login`，登录后进入自己的面板，复制订阅链接导入客户端即可。

> 想要无需邀请码的开放注册：在 Vercel 加环境变量 `OPEN_REGISTRATION=yes` 并重新部署。**用户量大、不想被陌生人注册时不要开。**

## 环境变量总表

设置位置：Vercel 项目 → **Settings → Environment Variables**。选 Production（需要预览也生效就同时选 Preview）。

| 变量名 | 必填 | 示例 / 说明 |
| --- | --- | --- |
| `w` | ✅ | 后端地址，`https://你的后端.pages.dev`，**小写变量名，末尾不带 `/`**。 |
| `ADMIN_UUID` | ✅ | 管理员 UUID，必须与后端环境变量 `u` **完全一致**（小写）。 |
| `ADMIN_USER` | ✅ | 管理员后台用户名，自己定。 |
| `ADMIN_PASSWORD` | ✅ | 管理员后台密码，**请用强密码**（建议 12 位以上，大小写 + 数字 + 符号）。 |
| `SESSION_SECRET` | ✅ | 登录签名密钥，**至少 24 个字符**的随机字符串。修改它会让所有人退出登录。 |
| `CF_ACCOUNT_ID` | ✅ | 第二步拿到的账户 ID。 |
| `CF_KV_NAMESPACE_ID` | ✅ | 第二步拿到的 KV 命名空间 ID，必须与后端绑定的是**同一个**。 |
| `CF_API_TOKEN` | ✅ | 第三步拿到的令牌（Workers KV Storage: Edit）。 |
| `OPEN_REGISTRATION` | 可选 | 填 `yes` 开放注册（无需邀请码）。默认关闭。 |
| `CFNEW_MEMORY_KV` | ⚠️ 仅测试 | 使用内存 KV，**线上绝对不要设置**。 |
| `CFNEW_ALLOW_PRIVATE` | ⚠️ 仅测试 | 允许访问内网地址，**线上绝对不要设置**。 |

> 小贴士：`SESSION_SECRET` 可以在电脑终端用 `openssl rand -hex 32` 生成，或用密码管理器生成一串随机字符。仓库里的 `.env.example` 列出了全部变量，仅供参考，**不要把真实值写进去并提交**。

## 管理员后台怎么用

地址：`/administrator`。

- **统计：** 用户总数、正常、封禁、已过期。
- **用户列表：** 可搜索、可按状态筛选。每个用户可以：
  - **封禁 / 解封**
  - **改密码**（用户忘记密码时由你重置）
  - **设置到期时间**
  - **重置 UUID**（订阅泄露时用，旧链接立即失效）
  - **删除**
- **邀请码：** 生成（单个自定义 / 批量随机）、查看已用次数、删除。
- **全局配置：** 后台右上角的 **全局节点配置** 按钮会打开原版控制台（`/管理员UUID`），这里改的是**全局配置**，会作为所有用户的基础。进入后顶部有「返回管理后台」。

> 管理员 UUID 的订阅链接（`/管理员UUID/sub`）：该路径需要管理员登录态才能通过面板，**订阅客户端拉取不到**。给自己用的节点，请也注册一个普通账号来使用订阅。

## 普通用户怎么用

- 登录后看到自己的面板：订阅链接、客户端按钮、配置项。
- 右上角显示当前账号；点 **账号管理** 可以：复制订阅链接 / UUID、修改密码、**退出所有设备**。
- 右下角 **刷新配置 / 重置配置 / 保存全部**。改完记得保存。

## 用户能改什么，不能改什么

用户配置 = 管理员的**全局配置**（去掉 `s`、`tp`、`d`、`p`、`ae`、`homepage` 这些管理员专属项）+ 用户自己的**可改项**。可改项白名单：

```text
yx yxURL yxby ipv4 ipv6 ispMobile ispUnicom ispTelecom scu
ev et ex alpn qj epd epi egi ena
```

通俗地说：优选地址、IPv4 / IPv6、运营商筛选、订阅转换等**个人偏好**可以改；入口路径、伪装站点、全局密码这类**安全相关项**用户改不了。

**协议开关的注意事项：** VLESS / Trojan / xhttp（`ev` / `et` / `ex`）最终由后端按**管理员的全局配置**决定。如果管理员只开了 VLESS，某个用户在自己面板里勾上 Trojan，生成的 Trojan 节点是**连不上**的。想让所有人能用某协议，请在管理员全局配置里开启。

用户 A 的改动只写入 `cfg:<A的UUID>`，**不会影响用户 B**。

## 封禁的原理与局限

**原理：**

1. 在后台点封禁，面板把 KV 里 `user:<uuid>` 的 `status` 改成 `banned`，并让该用户的登录会话失效。
2. 后端收到连接时，会去 KV 查 UUID 对应的用户（带 30 秒内存缓存）。状态不是 `active` 或已过期，就拒绝。
3. 面板的订阅接口同样会拒绝封禁用户。

**局限（请知悉）：**

- 缓存导致**约 30 秒后**对新连接生效。
- **已经建立的长连接不会被强制切断**，直到它自己断开或重连。
- UUID 本身就是凭证：如果 A 知道 B 的 UUID，A 就能用 B 的节点。所以请提醒用户**不要公开订阅链接**，泄露后让管理员「重置 UUID」。
- 封禁只拦住你这套系统。已导出的节点信息无法收回，只能靠重置 UUID 让旧信息失效。

## 安全说明

- **密码：** 使用 scrypt 加盐哈希存储，KV 里没有明文密码。
- **会话：** HMAC 签名 Cookie。用户会话 7 天，管理员会话 12 小时，`HttpOnly` + `SameSite=Strict`。
- **防暴力破解（存 KV，换浏览器无效）：**
  - 用户登录：同一账号 15 分钟内失败 5 次锁定；同一 IP 15 分钟内失败 30 次锁定
  - 管理员登录：同一 IP 30 分钟内失败 5 次锁定
  - 注册：同一 IP 每小时 10 次
- **跨站请求：** 所有会修改数据的请求都校验来源（Origin）。
- **入口收紧：** 原版的 `/panel?uuid=`、`/worker-api/` 等公共入口已关闭（返回 404），避免绕过登录。
- **管理员密码泄露 = 全部沦陷**，务必用强密码，不要在公用电脑保存。
- **随机背景图隐私：** 登录页背景来自第三方 `https://www.loliapi.com/acg/`，访客的 IP 会被该站看到，图片内容也不受你控制。介意的话把 `src/pages.mjs` 里的 `BG_API` 设为 `''` 即可关闭，页面会变回纯色渐变背景。
- **KV 免费额度：** 每天 1000 次写入、10 万次读取。一般百人规模足够；用户非常多时留意写入量（登录限流记录、最近登录时间会产生写入）。
- 把仓库设为 **Private** 能减少暴露，但真正的秘密永远只放在 Vercel 环境变量。

## 自定义外观

修改后提交到 GitHub，Vercel 会自动重新部署。

| 想改什么 | 改哪里 |
| --- | --- |
| 页面名称（登录页、账号页的标题） | `src/pages.mjs` 顶部 `NAME='订阅面板'` |
| 随机背景图 / 关闭背景 | `src/pages.mjs` 里的 `BG_API`，设为 `''` 即关闭 |
| 站点 Logo | 替换 `src/logo.svg`（同时被登录页等使用） |
| 客户端按钮图标 | 替换 `src/icons/` 下对应名称的 PNG（`clash`、`stash`、`surge`、`sing-box`、`loon`、`quantumult-x`、`v2rayng`、`nekoray`、`shadowrocket`、`v2ray`），建议约 96×96 |
| 用户面板左上角 Logo / 浏览器标签小图标 | `src/engine.mjs` 里搜索 `cp-brand` 和 `rel="icon"`（原版面板由这个文件输出） |
| 用户面板标签页标题 | `src/engine.mjs` 里搜索 `<title>` |
| 管理员面板标签页标题 | `src/app.mjs` 里搜索 `管理员订阅中心`，改成你要的文案 |

> `v2ray.png` 是占位图标（不是官方 Logo）；想用官方图标请自行替换。

## 让订阅客户端能访问

先用**没登录 Vercel** 的浏览器打开面板。若被 Vercel 登录页拦住，到 Settings → Deployment Protection 关闭 Vercel Authentication（见上文）。

用户订阅链接格式：

```text
订阅：  https://面板域名/用户UUID/sub
Clash： https://面板域名/用户UUID/sub?target=clash
```

支持 `base64`、`v2ray`、`clash`、`stash`、`singbox`、`surge`、`loon`、`quanx`，开启家宽链式后可用 `target=vg`。不指定时按客户端请求头自动识别。**订阅链接里的 UUID 就是令牌，客户端无需登录，但链接不能公开。**

## Free CPU 保护

后端为 `2026.10.17.2` 或更新版本时，在管理员全局配置里开启 **Free CPU 保护**，保存后对新连接生效，默认关闭。

开启后保留 WS 和 XHTTP：每条连接上下载合计最多 **384 KiB 或 96 个数据块**，超过就主动断开；新连接重新计算。没有 KV 时可设置后端变量 `freeCpu=yes` 或 `FREE_CPU=yes`，KV 中的设置优先。这是估算保护，不能保证所有免费账号零超限；正在进行的下载、视频和长连接可能中断，需要客户端重连。

## KV 数据结构

供想了解原理或二次开发的人参考：

| Key | 内容 |
| --- | --- |
| `user:<uuid>` | 用户记录：`uuid`、`name`、`pass`（scrypt）、`status`（`active` / `banned`）、`created`、`expire`、`sv`（会话版本）、`lastLogin` |
| `name:<小写用户名>` | 指向该用户的 uuid，用于用户名唯一和登录查找 |
| `th:<sha224(uuid)>` | Trojan 密码哈希 → uuid，后端用来识别 Trojan 连接 |
| `cfg:<uuid>` | 该用户的个性化配置（白名单字段） |
| `invite:<code>` | 邀请码：`created`、`days`、`note`、`max`、`used`、最近使用者等 |
| `rl:<key>` | 限流计数（自动过期） |

## 常见问题排查

| 现象 | 原因与解决 |
| --- | --- |
| 打开面板显示「服务器未设置 w / ADMIN_UUID 环境变量」 | 没配 `w` 或 `ADMIN_UUID`。补上后到 Deployments 里 **Redeploy**。 |
| 访问任何页面都是 404 | 路径不对。用户用 `/login`，管理员用 `/administrator`；`/` 未登录会跳登录页。 |
| 订阅 / 登录时报 KV 相关错误 | 检查 `CF_ACCOUNT_ID`、`CF_KV_NAMESPACE_ID`、`CF_API_TOKEN` 是否填对，令牌权限是否为 Workers KV Storage 编辑；改完要 Redeploy。 |
| 能登录，节点连不上 | ① 后端 `u` 与面板 `ADMIN_UUID` 是否一致；② 后端 KV 是否与面板的 `CF_KV_NAMESPACE_ID` 是**同一个**；③ 后端是否为打过多用户补丁的版本；④ 后端改完变量是否重新部署。 |
| `/administrator` 一直提示锁定 | 触发了防暴力破解（30 分钟内失败 5 次）。等待过期，或在 Cloudflare KV 里删除 `rl:` 开头的对应记录。 |
| 忘记管理员密码 | 到 Vercel 修改环境变量 `ADMIN_PASSWORD` 并 Redeploy。 |
| 用户忘记密码 | 管理后台 → 该用户 → 改密码。 |
| 注册提示邀请码无效 | 邀请码已用完 / 已删除 / 输错。自定义邀请码长度要 4～64 位字母数字。 |
| 订阅客户端更新失败，浏览器能打开 | 多半是 Vercel 访问保护没关，见上文。 |
| 封禁后用户还能连一会儿 | 正常，约 30 秒缓存；已建立的连接要等它断开。 |
| 登录页背景图不显示 | 第三方图片接口不可用或被网络屏蔽，不影响登录。可设置 `BG_API=''` 关闭。 |
| 改了环境变量没生效 | 必须 Redeploy。 |

## 更新与限制

- 通过 Fork 或导入仓库部署后，向 `main` 推送会自动更新正式站；修改环境变量需手动重新部署。
- **本项目只支持部署在 Vercel。** 原版 README 提到的「自有服务器 / Docker / `npm start`」运行的是**原版单人服务**，**没有登录与多用户功能，不要用于对外服务**；本仓库已移除 Dockerfile 和 compose 文件。
- 在线 IP 检测在 Vercel 服务器执行，延迟是服务器视角，IPv6 在线检测可能受平台限制，不能代替客户端实测。
- sing-box 使用 1.12 起的 DNS / 路由格式，内置分流规则，规则许可见 [NOTICE](./NOTICE.md) 和 `/rules-license`。
- 请求正文上限 1 MiB；健康检查 `/health`。
- GitHub Pages 只能托管静态页面，运行不了本项目。

## 开发与验证

```bash
npm ci
npm test                 # 原版测试
npm run test:multiuser   # 多用户功能检查（注册、登录、封禁、邀请码、限流等）
```

测试使用内存 KV 与本地隔离的模拟 Worker，不会访问你的真实 Cloudflare。样式源文件 `src/styles/theme.tailwind.css`（Tailwind CSS 4），修改后运行 `npm run build:css` 并一起提交 `src/theme.css`；部署不需要构建步骤。

主要文件：

| 文件 | 作用 |
| --- | --- |
| `api/index.mjs` | Vercel 入口，转交 `src/app.mjs` |
| `src/app.mjs` | 路由：登录、注册、管理后台、用户面板、订阅 |
| `src/accounts.mjs` | 用户、密码、会话、限流、邀请码 |
| `src/kv.mjs` | Cloudflare KV REST 客户端 |
| `src/pages.mjs` | 登录 / 注册 / 管理员 / 账号管理页面 |
| `src/client-icons.mjs`、`src/icons/` | 客户端按钮图标 |
| `src/engine.mjs`、`src/server.mjs` | 原版面板与服务（server 仅加了一个配置钩子） |
| `多用户改造说明.md` | 本次改造的详细说明 |

<picture>
  <img alt="管理后台" src="./docs/admin.jpg">
</picture>

<picture>
  <img alt="邀请码管理" src="./docs/admin-invites.jpg">
</picture>

<picture>
  <img alt="登录页" src="./docs/login.jpg">
</picture>

<picture>
  <img alt="账号管理" src="./docs/account.jpg">
</picture>

> 截图中的背景图为演示用占位图，实际运行时为随机二次元图片。

## 来源、许可与修改说明

**本项目基于 [byJoey/cfnew-panel](https://github.com/byJoey/cfnew-panel) 二次开发，原作者 byjoey，版权所有 © 2026 byjoey。** 配套后端基于 [byJoey/cfnew](https://github.com/byJoey/cfnew)。

本版本沿用原项目的自定义 [CFnew 源码使用与署名许可](./LICENSE)：允许修改和再分发，但必须保留版权声明、来源、许可和第三方说明，并写明所做修改；**禁止将本项目的衍生版本冒充为原创**。来源与第三方许可见 [NOTICE.md](./NOTICE.md)，内置规则数据（MetaCubeX/meta-rules-dat，GPL-3.0）与 Geist 字体（OFL 1.1）遵循其各自许可。

### 本版本所做的修改

- 新增注册 / 登录、管理员后台（`/administrator`）、邀请码、账号管理页。
- 新增基于 Cloudflare KV 的用户表、每用户独立 UUID 与个人配置（白名单字段）。
- 新增封禁 / 解封、到期时间、重置 UUID、删除用户。
- 新增登录 / 管理员登录 / 注册限流，会话签名与来源校验。
- 关闭原版的公共面板入口（`/panel`、`/worker-api/` 等）。
- 用户面板与管理员面板界面调整：顶部账号信息、底部操作按钮位置、客户端按钮图标、管理员页标题。
- 配套后端增加按 UUID 查 KV 用户表的补丁（见后端仓库）。
- 删除了 Dockerfile、compose 与 GitHub 工作流等与多用户部署无关的文件。

感谢：原作者 byjoey，以及原项目致谢的 zizifn/edgetunnel、cmliu、qwer-search、bestcfipas。

原作者交流渠道：[博客](https://joeyblog.net) · [YouTube](https://youtube.com/@joeyblog) · [Telegram](https://t.me/+ft-zI76oovgwNmRh)

> 本项目供学习与网络技术研究，请遵守当地法律及所用平台的服务条款。使用者需自行承担使用责任。
