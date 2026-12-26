# 语芽视觉素材

海边书店插画使用内置 ImageGen 生成，转为 WebP 后用于[扩展试读页](../static/harbor.webp)和[项目主页](../docs/harbor.webp)。标志和弹窗小鸟使用本地 SVG 绘制。

## 生成提示词

Use case: illustration-story. Make an ultra-wide, 3:1 aspect ratio full-bleed panoramic editorial gouache illustration for a Chinese reading app, no text. View from an outdoor seaside bookshop table looking toward a sunlit little coastal town in early summer. On the far left foreground, a crooked green pine tree frames the view, a warm wooden table with two well-loved closed books in deep forest green and coral ochre and a small cream coffee cup. A tiny charming olive green songbird with white belly perched on the books, looking out at the water. Beyond, luminous turquoise water with scattered painterly flecks of reflected morning light, a single small white sailing boat left of center, a few flying white gulls. On the right third: elegant cream lighthouse with a strong vermilion stripe and small dark green lantern roof on a rocky verdant headland flanked by a handful of white houses with terracotta tile roofs, distant layered blue mountains, pale yellow rays of early sun, a few airy white clouds. Composition should feel harmonious, confident and spacious, clear strong silhouettes, exquisite irregular brushwork and subtle visible paper screenprint texture. Travel illustration for a high end Japanese independent literary magazine, timeless and uplifting. Restrained pine greens, aqua blue, soft warm cream, balanced with persimmon red and golden highlights. Keep book, bird and lighthouse within the middle 70% of the image height for a wide horizontal banner crop. Landscape orientation as wide as possible. No words, letters, people, graphic overlay, border, frame, signatures, watermarks.

## 项目演示

运行 `npm run e2e` 后，使用 `node scripts/press.mjs` 可在 Chromium 里截取推广图片和等级演示。后者使用 FFmpeg 的 libwebp_anim 编码器。演示依次展示 A1、B1、点击 seagull 后的词卡和 C1。
