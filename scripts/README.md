# scripts/

架構文件「打包腳本」層(`docs/architecture.md`),不引用其他層。

## 檔案

- `csp-hash.mjs`:打包後讀 `.output/public` 的 `.html`,算內嵌程式的雜湊值,取代 `.output/public/_headers` 裡的 `__INLINE_SCRIPT_HASHES__`。

## 改的時候要注意

- `npm run generate` 一定要接著跑這支(已寫在 script 裡),否則 CSP 會擋掉頁面的內嵌程式。
- 找不到 `_headers`、佔位字或任何雜湊時會以結束碼 1 失敗,這是刻意的。
- 只用 Node 內建模組;不能引用 `app/`、`server/`、`tools/`。
- 改完跑 `npm run generate` 與 `npm run test:e2e`(`tests/e2e/headers.spec.ts`)。
