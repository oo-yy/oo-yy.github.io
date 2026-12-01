# Oo 的博客 · Git 操作手册

适用于 Windows PowerShell。**第一次上线看第 2 节，已经上线后发文章或传图看第 3、4 节，下载别人的项目看第 5 节。**

## 1. 先弄清改动存在哪里

| 你做的操作 | 改动到了哪里 | 怎么检查 |
| --- | --- | --- |
| 用编辑器保存文件 | 本地工作区 | 刷新桌面快捷方式打开的博客 |
| `git add` | 暂存区，准备装进下一次提交 | `git diff --staged` |
| `git commit` | 本机的 Git 提交历史 | `git log -1 --oneline` |
| `git push` | GitHub 仓库 | 刷新仓库的 **Code** 页面看最新提交 |
| GitHub Pages 完成部署 | 公开网站 | 仓库的 **Settings → Pages → Visit site** |

## 在博客里直接写文章

1. 双击桌面的 **Oo 的博客**，点击导航里的 **写作**。填标题、分类、标签和正文，旁边会即时预览。可用常见 Markdown 格式，包括小标题、粗体、列表、链接和代码块。
2. 点击 **导入 TXT / Markdown** 可载入已有正文。文件用 UTF-8 编码。点击 **添加图片或附件** 可选图片、PDF、Word（.docx）或 ZIP。图片会显示在文章末尾，其他文件会显示下载链接。Word 当作附件，若要导入正文可先把文字另存为 UTF-8 的 TXT。
3. 点 **连接博客文件夹** 并选择整个 `personal-blog`，允许浏览器访问。连接后从下拉菜单选择已有文章，或点 **新建文章**。
4. 点 **保存草稿** 可把文字留在这个浏览器中。刚选的附件需要一起保存到博客，或关闭页面后重新选择。
5. 点 **保存到本地博客** 会更新文章和文章列表。新附件会放进 `media/`，分类、搜索和归档也会随文章列表更新。点导航里的 **文章** 检查结果。
6. 如果浏览器无法授予文件夹权限，可展开 **手动导出文件**。选择当前的 `posts.html`，下载文章和更新后的文章列表。将文章放进 `posts/`，文章列表放回项目根目录。新附件通过附件列表的 **下载附件** 按文件名放进 `media/`。也可以点 **导出 Markdown** 取走标题和正文。

### 用 GitHub 网页上线

先确认 GitHub 上已有博客仓库和发布分支。本地保存后，在 GitHub 仓库 **Code** 页面选发布分支，使用 **Add file → Upload files**。上传改动的 `posts/文章名.html`、`posts.html` 和新增的 `media/` 文件，保持原目录结构，再输入提交说明。若发布分支受保护，提交到新分支后通过 Pull Request 合并。Pages 部署成功后，从 **Settings → Pages → Visit site** 检查文章和附件。[GitHub 网页上传文档](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)

如果网页上的文章列表已经有人改过，先把本地文章列表和远端版本核对一下，避免覆盖其他文章。你也可以使用 GitHub Desktop 的提交、推送按钮，或继续使用下面的 Git 命令。

## 打开正确的终端目录

运行命令前，在文件资源管理器里打开 `personal-blog` 文件夹。在地址栏输入 `powershell` 并回车，再运行：

```powershell
Get-Location
Get-ChildItem -Name
git --version
```

当前路径应以 `personal-blog` 结尾，并且能看到 `index.html`、`style.css`、`blog.js` 和 `posts`。桌面上的 **Oo 的博客** 快捷方式用于预览，终端要在实际的项目目录里打开。

## 2. 第一次发布到 GitHub Pages

### 第一步：准备 GitHub 仓库

登录 GitHub，从个人主页地址确认自己的 **GitHub 登录名**。博客上的 `Oo` 是显示名，仓库地址以你实际登录的账号为准。创建一个名为 `你的登录名.github.io` 的空仓库，仓库名用小写。使用 GitHub Free 时选择 **Public**，创建时跳过 README、许可证和 .gitignore。若同名仓库已有内容，先看第 6 节如何保留远端历史。[GitHub Pages 快速入门](https://docs.github.com/en/pages/quickstart)

### 第二步：在本地创建第一条提交

在 `personal-blog` 目录逐行执行：

```powershell
git init -b main
git rev-parse --show-toplevel
git add -- .nojekyll index.html topics.html posts.html archive.html about.html style.css blog.js write.html write.js posts README.md
if (Test-Path -LiteralPath 'media' -PathType Container) { git add -- media }
git diff --staged --stat
git commit -m "创建 Oo 的个人博客"
git log -1 --oneline
```

如果已经在写作台添加过附件，命令会将 `media/` 一并纳入首次提交。可用 `git status --short` 核对文件。

`git init -b main` 只在这个博客目录首次建立仓库时执行。**第二条命令打印的仓库根目录应是 `personal-blog`**。如果显示的是外层目录，先停下检查位置。提交前可运行 `git diff --staged` 看具体内容，终端进入翻页视图时按 `q` 退出。最后一条命令应能看到提交编号和「创建 Oo 的个人博客」。

若提交时报 `Author identity unknown`，设置这个仓库的提交身份。把示例邮箱换成你在 GitHub 验证过的邮箱，或 GitHub 邮箱设置提供的 noreply 地址：

```powershell
git config user.name "Oo"
git config user.email "YOUR_EMAIL"
git commit -m "创建 Oo 的个人博客"
```

### 第三步：推送到 GitHub

在刚创建的仓库页面复制 **HTTPS 仓库地址**。运行下面第一行时，PowerShell 会提示粘贴地址：

```powershell
$blogRepoUrl = Read-Host "粘贴你的 GitHub 仓库 HTTPS 地址"
git remote add origin $blogRepoUrl
git remote -v
git push -u origin main
```

`git remote -v` 显示的 `origin` 应指向你的博客仓库。若弹出浏览器登录，选择有该仓库写权限的账号。首次推送成功后，刷新 GitHub 的 **Code** 页面，确认 `main` 上能看到 `index.html` 和刚才的提交。以后同一分支用 `git push` 即可。[GitHub 的 Windows 登录说明](https://docs.github.com/en/get-started/git-basics/caching-your-github-credentials-in-git)

### 第四步：开启网站并验收

进入仓库的 **Settings → Pages**。来源选择 **Deploy from a branch**，分支选 **main**，目录选 **/(root)**，然后保存。到 **Actions** 查看 Pages 部署是否成功，再从 **Settings → Pages** 点击 **Visit site**。打开首页后点一篇文章，确认文章和样式都能正常加载。[GitHub Pages 发布源设置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 3. 用编辑器发文章

先在项目里复制一份文章模板：

```powershell
Copy-Item -LiteralPath 'posts/hello-blog.html' -Destination 'posts/git-diff-note.html'
```

文件名请选还没用过的。在编辑器打开新文件，修改浏览器标题 `<title>`、正文标题 `<h1>`、摘要、日期、分类和正文。分类可从 **问题记录、实践总结、开源探索、个人项目、学习笔记、随笔** 里选。

打开文章页的 `posts.html`，在包含 `data-post-list` 的列表里加一项。这个示例放在列表靠前的位置，日期换成实际发布日期：

```html
<li data-category="问题记录" data-keywords="Git diff 暂存区">
  <a href="posts/git-diff-note.html">
    <div class="post-meta">
      <span>问题记录</span>
      <time datetime="2026-11-30">2026.11.30</time>
    </div>
    <h3>为什么 git diff 没有输出</h3>
    <p>记录执行 git add 后如何查看已经暂存的改动。</p>
  </a>
</li>
```

`href` 要与文件名完全一致，`data-category` 要与分类卡片上的名字一致。首页的计数和归档会从文章列表生成。通过本地 HTTP 服务预览计数和归档，点开新文章，并试一下分类和返回链接。

确认后提交并推送：

```powershell
git status --short
git add -- posts.html posts/git-diff-note.html
git diff --staged --stat
git diff --staged
git commit -m "发布 git diff 问题记录"
git push
```

暂存前，新文件会在 `git status --short` 中显示为 `??`。`git diff` 默认查看已跟踪文件中尚未暂存的改动，所以新文件先用 `git status` 找，暂存后再用 `git diff --staged` 看内容。

## 4. 上传截图、照片或扫描件

1. 在博客目录里创建 `images` 文件夹。把图片放进去，例如 `images/git-status.png`。
2. 在 `posts/` 下的文章正文里加一行 HTML。若图片放在首页，路径改成 `images/git-status.png`。

```html
<img src="../images/git-status.png" alt="终端中 git status 的输出">
```

3. 刷新本地文章，确认图片能显示。公开前检查截图是否包含账号凭据或个人信息。
4. 把图片和引用它的文章一起加入提交。如果同时修改了文章列表，也把 `posts.html` 加进去。

```powershell
git add -- images/git-status.png posts/git-diff-note.html
git diff --staged --stat
git commit -m "为 Git 笔记添加截图"
git push
```

对于 PDF 扫描件，可以放到 `files/`，文章里用 `<a href="../files/example.pdf">查看扫描件</a>`，提交时把对应 PDF 和文章一起加入。文件名建议用小写英文、数字和连字符，引用时保持大小写一致。

## 5. 下载别人的项目或把博客下载到新电脑

在对方的仓库页面通过 **Code → HTTPS** 复制地址。在你打算存项目的目录打开 PowerShell：

```powershell
$sourceRepoUrl = Read-Host "粘贴要下载的仓库 HTTPS 地址"
git clone $sourceRepoUrl
Get-ChildItem -Directory
```

进入新建的文件夹后，先查看 `README.md`。本地修改、`git diff` 和 `git commit` 可以照常用。如果想把改动推到自己的 GitHub，先在 GitHub 上 **Fork**，再克隆自己账号下的副本。想请原作者合并时，再从你的分支发 **Pull Request**。私有仓库需要访问权限。

在新电脑下载自己的博客也用 `git clone`。旧电脑上的博客已经克隆或初始化过时，在原目录同步即可。先用 `git status --short` 确认工作区干净，再运行 `git pull --ff-only`。

## 6. 遇到提示时怎么处理

| 看到的提示或现象 | 先做什么 |
| --- | --- |
| `not a git repository` | 用 `Get-Location` 检查目录。准备首次发布时按第 2 节初始化，已有仓库时进入它的目录。 |
| `remote origin already exists` | 用 `git remote -v` 查看已有地址。地址正确可直接推送，确认地址需要更正时用 `git remote set-url origin $blogRepoUrl`。 |
| `Permission denied`、`403` 或 `Repository not found` | 核对远端地址。确认该仓库存在，以及浏览器或凭据管理器登录的账号有写权限。 |
| `rejected (non-fast-forward)` | 远端已有你本地没有的提交。工作区干净时先试 `git pull --ff-only`。如果仍拒绝，先检查两边的改动。 |
| 新仓库建好时已经带有 README | 把远端 `git clone` 到另一目录，把博客源文件复制进去，先处理同名文件，保留远端已有历史再提交。 |
| 已推送但网站没更新 | 先在 **Code** 确认最新提交，再看 **Actions** 里的 Pages 部署结果，最后用 **Visit site** 验证。 |
| 网页加载，图片却不显示 | 在 GitHub 的文件列表确认图片已上传，核对相对路径以及文件名大小写。 |

## 7. 常用命令速查

| 命令 | 用途 |
| --- | --- |
| `git status --short` | 查看哪些文件修改、新建或已暂存 |
| `git diff -- index.html` | 只看首页尚未暂存的改动 |
| `git diff --staged` | 检查准备提交的内容 |
| `git restore --staged -- index.html` | 把首页移出暂存区，保留文件里的改动 |
| `git log -5 --oneline` | 看最近五条本地提交 |
| `git branch --show-current` | 看当前分支名 |
| `git remote -v` | 看当前仓库连接的 GitHub 地址 |
| `git push` | 上传当前分支的本地提交 |
