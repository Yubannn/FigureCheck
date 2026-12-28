# FigureCheck

**Will your figure still meet 300 PPI when it spans two columns?** Drop in your figures, enter the final print width, and get a pixel target for each export.

**[Open FigureCheck ↗](https://yubannn.github.io/FigureCheck/)** · [中文说明](#中文说明) · [Report an issue](https://github.com/Yubannn/FigureCheck/issues)

Try the built-in example with no files. Switch the width from **85 mm** to **180 mm**. The same 1,560-pixel plot drops from **466.2 PPI** to **220.1 PPI**. To reach 300 PPI at 180 mm, export at least **2,126 pixels** across from the source.

![FigureCheck showing one passing plot and one low-resolution plot](docs/preview.png)

## Check a batch

1. Choose up to 20 images, each up to 50 MB. Your files replace the example report.
2. Set the width of the entire figure and the target PPI. Enter custom values in the boxes on the right. The presets are examples. Check the instructions for your journal and figure type.
3. Expand a row to see print dimensions and the largest width that meets the target. Compare line styles in grayscale and two color vision simulations.
4. Export a UTF-8 CSV with filenames, dimensions and results. Check filenames before sharing the report.

| Format | Pixel dimensions and effective PPI | Color preview |
| --- | --- | --- |
| PNG, JPEG, WebP | Yes, using browser decoding | Original, grayscale, protanopia, deuteranopia |
| Classic TIFF | First image directory only | Unavailable |

**Privacy.** The browser processes images in memory. The app has no analytics, external fonts, upload endpoint or runtime dependencies. For offline use, download and extract the [repository ZIP](https://github.com/Yubannn/FigureCheck/archive/refs/heads/main.zip), then open `index.html`. Reload the page to discard the current report.

## How to interpret the result

- Effective PPI = pixel width × 25.4 / final width in millimetres.
- Minimum pixel width = round up (target PPI × final width in millimetres / 25.4). The pass check uses the pixel count before display rounding.
- The calculation assumes proportional scaling without cropping. Changing a DPI metadata tag alone leaves the result unchanged.
- A pass covers resolution only. Inspect label size, contrast, image quality and journal-specific requirements manually. TIFF inspection reads dimensions without validating the pixel data. BigTIFF, vector files, PDF and Office documents are outside this version.
- Color previews use scaled images and approximate full-severity simulations from [Machado, Oliveira & Fernandes (2009)](https://doi.org/10.1109/TVCG.2009.113) in linear RGB. Add distinct markers or line styles if curves are hard to distinguish.

## 中文说明

**[打开 FigureCheck](https://yubannn.github.io/FigureCheck/)**，点击右上角切换中英文。无需注册或安装，图片由浏览器在本地处理。

1. 拖入 PNG、JPEG、WebP 或经典 TIFF 图片。最多 20 张，每张最大 50 MB。TIFF 仅读取首幅图的尺寸。
2. 根据投稿要求填入整幅图片最终排版的宽度和目标 PPI。预设值仅供参考。
3. 展开结果，查看建议的最小像素宽度、最大排版宽度和色觉预览。分辨率不足时，建议从原始绘图文件重新导出。
4. 导出 CSV 报告。分享前请核对文件名是否包含未公开的信息。

例如，同一张宽 1560 像素的图片，排版宽度从 85 毫米改为 180 毫米，有效分辨率就会从 466.2 PPI 降至 220.1 PPI。要在 180 毫米宽度下达到 300 PPI，图片至少需要 2126 像素宽。仅修改 DPI 标签无法增加图像细节。

“达标”只表示像素数量满足当前设置。文字大小、图像清晰度、配色和期刊其他要求仍需人工核对。

## Development

Open `index.html` in a modern browser. No build or package installation is needed. Run the calculation, format and CSV tests with Node.js 20 or later.

```sh
node --test tests/core.test.cjs
```

For bug reports, include your browser version, image format, pixel dimensions and print settings. Use a synthetic example to protect unpublished research.
