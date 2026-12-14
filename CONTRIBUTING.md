# 贡献指南 · Contributing

欢迎用合成数学题复现错误、补充测试或改进触控体验。公开反馈前请阅读 [SECURITY.md](SECURITY.md)。

## 重现与验证

使用 Node.js 22 或更高版本和 Chrome，在根目录执行

```sh
npm ci
npm test
npm run build
npm run test:browser
```

Windows 上安装 Microsoft YaHei 字体后还可以执行 `npm run test:ocr`，它在浏览器中绘制两张测试图，核对识别文字、临界位置与分数。字体会影响像素结果，因此持续集成执行稳定的文本解析、几何计算和浏览器交互测试。手动检查参见[试讲指南](docs/demo.md)。

## 如何改动

- 函数和区间逻辑在 `shared/math.mjs`，相似三角形模型在 `shared/pair.mjs`，构造解析在 `shared/recognize.mjs` 和 `shared/geometry.mjs`。
- 修改题型时，用未见过的数值和一个不适用的反例验证识别边界。未知条件保留为未知，避免猜测数字。
- `web/`、`desktop/`、`tablet/` 使用不同入口。只改源码，构建产物无需提交。生成截图可执行 `node scripts/browser.mjs --screenshots`，逐张检查，不要添加真实课件。
- 在独立分支提交 PR，说明现象、原因、改动和验证环境。涉及界面的改动附合成示例截图。仅主分支通过测试后可发布 Pages。

## English

Use Node.js 22+ and Chrome. Run the four commands above. The additional OCR smoke test depends on Microsoft YaHei and is separate from CI. Include a minimal synthetic example, the expected math and a regression test in your pull request. Never upload real homework or credentials. The default branch publishes the browser build only.
