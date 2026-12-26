[![语芽 LingoLeaf · 读中文，顺便学 English](https://supermeipork.github.io/LingoLeaf/share.jpg)](https://supermeipork.github.io/LingoLeaf/)

<div align="center">

**[在线试读](https://supermeipork.github.io/LingoLeaf/#try) · [下载 Chrome 扩展](https://github.com/supermeipork/LingoLeaf/releases/latest/download/lingoleaf-chrome.zip) · [安装指南](#安装) · [English](README.en.md)**

</div>

# 语芽 LingoLeaf

> 周末的早晨，我喜欢沿着海边散步。小镇还没醒，一只 **seagull** 跟着渔船，慢慢飞向远处的灯塔。

读到这里，你大概已经猜到了 *seagull* 的意思。点击它，就能确认原文是「海鸥」，还可以听发音。

语芽是一款给中文读者的 Chrome 扩展。读新闻、博客或长文时，它把符合你英语水平的部分词语换成英文，保留句子里熟悉的中文。鼠标经过时不会弹窗。

[![在同一篇文章中切换等级，点击 seagull 查看中文](https://supermeipork.github.io/LingoLeaf/media/levels.webp)](https://supermeipork.github.io/LingoLeaf/#try)

## 安装

1. [下载最新版的 lingoleaf-chrome.zip](https://github.com/supermeipork/LingoLeaf/releases/latest/download/lingoleaf-chrome.zip)，解压到一个长期保留的文件夹。
2. 在电脑的 Chrome 地址栏输入 `chrome://extensions/`，开启右上角的「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择直接包含 `manifest.json` 的文件夹。首次安装会打开试读文章。
4. 从工具栏的拼图菜单固定「语芽」。安装前已打开的中文网页，刷新一次即可。

此版本通过 GitHub Releases 分发。更新时用新版替换原目录中的扩展文件，在扩展管理页点击「重新加载」，再刷新网页。

## 调到读得下去的难度

| 英语水平 | A1 入门 | A2 初级 | B1 中级 | B2 中高级 | C1 高级 | C2 精通 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 预设英文比例 | 20% | 30% | 45% | 60% | 75% | 90% |

- **调节比例**　默认 B1。可以从 5% 调到 100%。百分比针对能匹配且符合等级的词，短句会按整词取舍。等级是学习难度估计。
- **点击查词**　点击绿色标记的英文查看中文和难度，点喇叭听本机英语语音。再点一次、点空白、滚动或按 Esc 都能关闭词卡。
- **每周增加英文**　默认关闭。开启后每过 7 天提高 5 个百分点，最高 100%。手动调节比例或等级会重新计时。关闭时保留当前比例。
- **随时还原**　工具栏总开关可暂停全部页面。「当前网站」只影响当前主机名。

[查看工具栏弹窗](https://supermeipork.github.io/LingoLeaf/media/popup.png) · [查看试读页和词卡](https://supermeipork.github.io/LingoLeaf/media/reader.jpg) · [反馈问题](https://github.com/supermeipork/LingoLeaf/issues)

## 哪些内容会被替换

语芽内置 **4,745 个中文词条**和 3,628 种转换写法。浏览器本地分词，优先匹配较长词组。它保留中文语序，遇到多义词和专名可能选错释义，英文也不会自动变形。支持普通 HTTP 和 HTTPS 网页主文档中的文字以及动态加载的段落。

扩展跳过链接、按钮、输入框、编辑器、代码块和明确标记为不翻译的区域。浏览器内部页面、扩展商店、内置 PDF 阅读器、图片、内嵌框架和 Shadow DOM 不在处理范围。跨标签拆开的词可能无法匹配。

无需账号、密钥或翻译服务器。复制文字时会复制屏幕上显示的内容，需要原文时请先暂停。[隐私说明](PRIVACY.md)

## 从源码构建

使用 Node.js 22.22 或兼容的较新版本、npm 和系统的 `zip` 命令。

```sh
npm ci
npm run build
npm test
npx playwright install chromium
npm run e2e
npm run test:reader
npm run test:ui
```

构建生成 `extension/`、`lingoleaf-chrome.zip` 和 `docs/` 中的试读脚本与图片。修改 `src/`、`static/` 或 `vocab/` 后重新构建，直接编辑 `extension/` 会在下次构建时被覆盖。词条可在 [extra.tsv](vocab/extra.tsv) 中增加或修正，按「等级、中文、英文」三列用制表符分隔。繁体写法在构建时由 opencc-js 生成。

[测试记录与复现方法](TESTING.md) · [插画与演示素材](media/ART.md) · [发布记录](https://github.com/supermeipork/LingoLeaf/releases)
