# 揪學 Popjio

揪學 Popjio:找人學、找模特、找空間的公開資訊網站(Nuxt 4 靜態網站,部署在 Cloudflare)。

## 開始

需要 Node 24:

```sh
nvm use
npm ci
npm run setup   # 產生型別與 lint 設定、安裝 commit 前檢查
npm run dev   # http://localhost:3000
```

## 常用指令

- `npm run check`:型別檢查、lint、排版檢查
- `npm run test:unit`:單元測試
- `npm run test:e2e`:e2e 測試(會先打包再用 wrangler 起站)
- `npm run format`:自動排版

## 更新網站

GitHub → Actions → 更新網站 → Run workflow(手機 App 同路徑)。

另外每天台北時間 00:10 自動更新一次;推到 `main` 也會自動更新。

打包失敗的通知:GitHub 內建失敗信,寄給推程式或按更新網站的人;每天定時那次寄給最後改排程設定的人。

公開 repo 連續 60 天沒有新 commit,每天的自動更新會被 GitHub 停用,要到 Actions 頁重新啟用。
