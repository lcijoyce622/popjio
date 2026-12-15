# tools/ops/

營運指令,用 `npx tsx tools/ops/<檔名>` 執行(GitHub Actions 會帶好 `SHEET_ID`、`GOOGLE_SA_JSON`)。只引用 `shared/`,不引用 `app/`、`server/`(`docs/architecture.md`)。

- `import-muse.ts`:把 Muse 匯出的 CSV 轉換後寫進總表(GitHub Actions「匯入 Muse CSV」;`docs/sheet.md` 第 10 段)。
- `review-writeback.ts`:正式站部署成功後,照打包時算好的寫回清單寫待審清單的「狀態」、把處理完的列搬到「已處理」(GitHub Actions「更新網站」的「寫回審核狀態」步驟;`docs/operations.md` 第 9 段)。`--plan <路徑>` 必填,`--dry-run` 只印要做的事。
- `sheets-api.ts`:共用的試算表 API 小工具,對外給 `createSheetsClient`(`call`、`readTab`、`meta`)、`SHEETS_SCOPES`、`readKey`;錯誤訊息不帶金鑰。
