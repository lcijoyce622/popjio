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

本機開發要先 `export NUXT_LISTINGS_SOURCE=sample`(用 `server/sample/` 的範例資料;沒設會去讀試算表,讀不到就打包失敗)。`npm run test:e2e` 會自動用範例資料。讀真試算表見 `docs/sheet.md`。

## 常用指令

- `npm run check`:型別檢查、lint、排版檢查
- `npm run test:unit`:單元測試
- `npm run test:e2e`:e2e 測試(會先打包再用 wrangler 起站;合併前的全套)
- `npm run test:e2e:dev`:e2e 接開發伺服器跑(port 3101、範例資料,不打包;上線版限定的測試顯示略過)。後面可以接測試檔,只跑那個檔
- `npm run format`:自動排版

## 分支

- `dev`:開發用。新功能從 `dev` 切分支(`feat/<單號>-<名稱>`),PR 合回 `dev`;合進 `dev` 會自動上測試站 https://popjio-dev.lcijoyce622.workers.dev(不給搜尋引擎收錄)。
- `main`:線上版本。要上版時開 `dev` → `main` 的 PR,合併後自動上正式站 https://popjio.lcijoyce622.workers.dev 。
- Dependabot 的升級 PR 開到 `dev`。

## 更新網站

GitHub → Actions → 更新網站 → Run workflow(手機 App 同路徑)。

另外每天台北時間 00:10 自動更新一次;`main` 有新的合併也會自動更新(每天自動更新只更新正式站;手動按鈕預設更新正式站,選 `dev` 分支則更新測試站)。

打包失敗的通知:GitHub 內建失敗信,寄給推程式或按更新網站的人;每天定時那次寄給最後改排程設定的人。

公開 repo 連續 60 天沒有新 commit,每天的自動更新會被 GitHub 停用,要到 Actions 頁重新啟用。
