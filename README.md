# AI数学识图课堂

[English](README.en.md) · [打开网页版](https://kyyxx-706.github.io/ai-math-vision-classroom/) · [下载离线版](https://github.com/KYYXX-706/ai-math-vision-classroom/releases/latest) · [反馈问题](https://github.com/KYYXX-706/ai-math-vision-classroom/issues/new/choose)

[![构建和课堂回归测试](https://github.com/KYYXX-706/ai-math-vision-classroom/actions/workflows/classroom.yml/badge.svg)](https://github.com/KYYXX-706/ai-math-vision-classroom/actions/workflows/classroom.yml)

把中文数学题变成能拖动、批注和分步讲解的图。浏览器版内置中文 OCR，打开后就能试，无需注册或提供 API Key。Windows 版可选用本机已登录的 Codex 处理复杂题。

## 试讲一分钟

[打开相似三角形示例](https://kyyxx-706.github.io/ai-math-vision-classroom/#similarity)。让学生先预测，P 向右移时，哪一个 Q 会先离开线段 AC？

1. 拖动蓝点 P，比较绿色与橙色两种对应关系。
2. 点「移到临界点」。此时橙色的 Q₂ 与 C 重合。题目允许 Q 在端点，所以右端点可以取到。
3. 点「下一步」核对结果 $0 < AP \leq \frac{16}{3}$。再把 P 向右拖，验证为什么只剩一个 Q。

[![两种相似关系同时显示，P 点可拖动](docs/similarity.png)](https://kyyxx-706.github.io/ai-math-vision-classroom/#similarity)

| 直接进入课堂 | 可以验证什么 |
| --- | --- |
| [二次函数](https://kyyxx-706.github.io/ai-math-vision-classroom/#quadratic) | 比较区间端点和顶点的函数值 |
| [圆与动点](https://kyyxx-706.github.io/ai-math-vision-classroom/#circle) | 拖动圆周上的 C，观察直径所对的角 |
| [组合构造](https://kyyxx-706.github.io/ai-math-vision-classroom/#construction) | 逐步添加中点、平行线、垂足和交点 |

[图文操作与试用任务](docs/demo.md) · [开发路线与验收案例](PROJECT.md)

## 导入自己的题

拍照、选择图片、粘贴截图或输入文字。建议一次只导入一道题。核对识别出的数字、指数和点名，再开始授课。可添加辅助线、手写批注，修改每一步讲解，保存 JSON 课件或导出 SVG、PNG 和互动 HTML。小屏幕部分按钮收在题目面板内。

**能力边界**　网页版用规则匹配常见构造和一次、二次函数。未识别的题可保留原图板书，或手动使用 ChatGPT 辅助面板。不能保证任意题目都能自动生成证明。临界点和答案请教师核对。

## 本地运行

安装 Node.js 22 或更高版本，在项目根目录运行

```sh
npm ci
npm test
npm run build
```

| 版本 | 打开方式 | 使用条件 |
| --- | --- | --- |
| 网页 | 打开生成的 `web/board.html` | 支持离线使用，`index.html` 是构建模板 |
| Windows | `desktop/start.cmd` | 自动解题需要已用 ChatGPT 登录的 Codex CLI，可用 `desktop/stop.cmd` 停止 |
| 平板远程版（实验性） | Windows 运行 `tablet/start.cmd`，平板扫码配对 | 同一私人 Tailscale 网络，电脑开机并联网。跨设备与 Apple Pencil 仍需实机验证 |

桌面服务只监听回环地址的 28763 端口，空闲约两小时后退出。实验版使用私网 TCP 28764，电脑本地配对页使用 28765。重启后重新配对。切勿将服务转发到公网。

## 隐私与贡献

网页本地识别在浏览器处理题图。桌面和远程版开启自动解题后会通过 Codex 把整张图或题干发送给在线模型，消耗账号额度。请在导入前遮挡个人信息。导出的课件可能包含原始题图和笔迹。只打开可信来源的互动 HTML。

[贡献指南](CONTRIBUTING.md) · [问题报告与安全说明](SECURITY.md) · [更新记录](CHANGELOG.md)

原创代码采用 [MIT 许可](LICENSE)。第三方组件保留各自许可，构建生成 `THIRD-PARTY.txt`。项目不提供模型账号或额度。
