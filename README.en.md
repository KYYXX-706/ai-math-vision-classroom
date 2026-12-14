# AI Math Vision Classroom

[中文](README.md) · [Try the board](https://kyyxx-706.github.io/ai-math-vision-classroom/) · [Offline downloads](https://github.com/KYYXX-706/ai-math-vision-classroom/releases/latest) · [Report a problem](https://github.com/KYYXX-706/ai-math-vision-classroom/issues/new/choose)

A teaching board for Chinese-language math problems. Teachers can import a screenshot, edit a diagram, drag constrained points and present a lesson in five steps. The interface and built-in lessons are in Simplified Chinese.

## Try a lesson

Open [similar triangles](https://kyyxx-706.github.io/ai-math-vision-classroom/#similarity). Drag the blue point P to the right. Which Q reaches C first? Select **移到临界点** to show the boundary, then **下一步** to reveal the interval. Move P a little farther to see one solution disappear.

[![At the critical position, Q₂ coincides with C](docs/boundary.png)](https://kyyxx-706.github.io/ai-math-vision-classroom/#similarity)

Other examples include [a quadratic on a closed interval](https://kyyxx-706.github.io/ai-math-vision-classroom/#quadratic), [a point moving on a circle](https://kyyxx-706.github.io/ai-math-vision-classroom/#circle) and [a multi-step construction](https://kyyxx-706.github.io/ai-math-vision-classroom/#construction).

## Run locally

With Node.js 22 or newer, run `npm ci`, `npm test` and `npm run build`. Open `web/board.html`. The HTML contains the OCR engine and Chinese language data. For integration tests install Chrome and run `npm run test:browser`.

- **Browser** processes images locally with Tesseract.js and rule-based parsers. It supports selected geometry constructions and linear or quadratic functions. For unsupported problems, annotate the original image or manually exchange a construction with ChatGPT.
- **Windows** runs via `desktop/start.cmd`. Optional automatic solving requires Codex CLI signed in with ChatGPT. Stop it with `desktop/stop.cmd`.
- **Experimental remote tablet mode** uses `tablet/start.cmd` on an awake Windows host and a private Tailscale network. Physical iPad testing remains open.

Online solving sends the full problem image or text to the model and uses the account's allowance. Redact private information before importing. Saved lessons can contain images and handwriting. Verify outputs before teaching. Keep local services off the public internet.

See [contributing](CONTRIBUTING.md), [security](SECURITY.md), [changes](CHANGELOG.md) and the [MIT license](LICENSE). Dependencies retain their licenses. Build output includes `THIRD-PARTY.txt`.
