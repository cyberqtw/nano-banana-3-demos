# Nano Banana 3 與 demolab Skill 實測

線上展示：<https://cyberqtw.github.io/nano-banana-3-demos/>

2026 年 12 月 8 日 Google 推出圖像模型 Nano Banana 3（API 模型 `gemini-nano-banana-3`），同時在 [google-gemini/demolab](https://github.com/google-gemini/demolab) 開源三個 Skill。這個 repo 放的是我們用 Google Antigravity CLI（agy）實際跑這三個 Skill 的成品，主題是虛構的台灣高山茶品牌「霧階茶室」。

> 品牌、茶師、地址、價格皆為虛構。網站上的表單只在瀏覽器內產生模擬結果，不會送出或扣款。圖片全部由 AI 生成。

## 內容

| 路徑 | Skill | 說明 |
| --- | --- | --- |
| [`parallax/`](parallax/) | nano-banana-parallax | 5 幕 2.5D 視差捲動網站，20 個 3840×2160 WebP 圖層，約 11 MB |
| [`frontend/`](frontend/) | gemini-frontend-design | 單頁品牌官網，7 張圖由 agy 內建生圖工具產生 |
| [`research/report.md`](research/report.md) | deep-research | 高山茶研究報告，兩個網站的文案依據 |
| [`notes/gen-log.txt`](notes/gen-log.txt) | | Parallax 生圖呼叫紀錄（19 次） |
| [`notes/qa-summary.md`](notes/qa-summary.md) | | Parallax 的 Playwright 與 WCAG 對比 QA 摘要（agy 撰寫） |

網站與報告都是 agy 的原始產出，我們只移除了本機路徑，沒有修改內容。

## 測試條件（2026-12-09）

- demolab commit `482f4ef`（外掛版本 1.2.0），以 `agy plugin install` 安裝
- agy 1.5.27，主模型 Gemini 4 Neon (High)，在 Docker 容器內以 headless 模式執行
- Parallax 生圖：`gemini-nano-banana-3`，4K、16:9，背景圖不透明、前景圖原生透明

## 數字摘要

| 項目 | Deep Research | Frontend Design | Parallax |
| --- | --- | --- | --- |
| 執行時間 | 12 分 17 秒 | 17 分 14 秒 | 34 分 54 秒 |
| 生圖 | 無 | 7 張（約 1344×756） | 19 次呼叫、20 個 4K 圖層，0 次失敗 |
| 其他 | 3 個子代理、共 38 次搜尋、48 個不重複來源 | 自行截圖檢查並修正 3 處版面 | QA 4 輪，對比檢查由 6/16 通過到 16/16 |

Parallax 每張 4K 圖生成時間中位數 56 秒，最初兩張分別花了 337 秒與 289 秒。依官方 4K 每張 0.113 美元計算，19 次生圖約 2.15 美元，另有少量參考圖輸入與思考 token 費用。

## 研究報告勘誤

我們抽查了報告中 8 則有具體數字的引用，5 則與原文完全相符，3 則部分相符：

- 農業部 115 年 1 至 2 月乾旱現金救助公告（農糧字第1151006055號）的發布日期是 115 年 3 月 27 日，報告寫成 3 月 30 日（那是網頁的更新日期）。
- 茶改場精準滴灌新聞稿中找不到「11 項環境指標」這個數字，其餘數字相符。
- 臺中市和平區梨山茶產地證明標章的頁面沒有寫出核准年份，「2016 年」為推論。

## 授權

`parallax/`、`frontend/` 由 Google 的 demolab Skill（Apache-2.0）引導 agy 產生；本 repo 僅供示範與教學參考。

---

## English

Demo output from running the three open-source skills in [google-gemini/demolab](https://github.com/google-gemini/demolab) (`nano-banana-parallax`, `gemini-frontend-design`, `deep-research`) with Google Antigravity CLI on 2026-12-09. The subject is a fictional Taiwanese high-mountain tea house, "Wujie Tea House". Brand, people, address and prices are fictional; forms only simulate results in the browser. All images are AI-generated.

- `parallax/`: 5-scene 2.5D scroll site, 20 layers at 3840×2160 from `gemini-nano-banana-3` (19 generate calls, 0 failures, median 56 s per 4K image, about US$2.15 at the published 4K price).
- `frontend/`: single-page brand site with 7 images from agy's built-in image tool.
- `research/report.md`: report written by the deep-research skill (3 subagents, 38 searches). A spot check of 8 cited figures found 5 exact matches and 3 partial matches (see the Chinese section above).
