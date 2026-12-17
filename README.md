# Aero 合併產品平台

依據講義第 19、20 頁建立的 Jack（產品展示）與 Merry（客戶詢價 + 共用後台）合併平台。
此版本刻意 **尚未使用 SPA**，也 **未使用美化 Skill**，並保留兩個明顯的 BUG 與非 SPA 缺點作為後續重構與除錯示範。

## 技術架構

* **Frontend**: 原生 HTML / CSS / JavaScript（多頁式 MPA：`index.html`、`inquiry.html`、`admin.html`，無 Build Step）
* **Backend**: Python / FastAPI（`Router -> Service -> Repository` 分層）
* **Database**: PostgreSQL（使用 `psycopg` 讀取 `.env` 中的 `DATABASE\_URL`，可接本機 PostgreSQL 或雲端 Neon）

## 啟動方式

```powershell
cd "d:\\My Files\\NCNU\\115-1\\SE\\vibe coding\\aero-platform-mpa\\backend"
uvicorn app.main:app --reload --port 8000
```

啟動後開啟瀏覽器前往：`http://127.0.0.1:8000/index.html`

預設共用帳號：

* `jack` / `aero123`（admin）
* `merry` / `aero123`（admin）
* `guest` / `guest123`（customer）
* 
* \## SPA 重構與 Bug 修復紀錄
* 
* 1\. \*\*SPA 單頁式架構重構（App Shell）\*\*：
* &#x20;  - 將原本風格割裂的 `index.html`、`inquiry.html`、`admin.html` 整合成單一入口 `frontend/index.html` 與 `frontend/js/app.js`，共用統一的深藍色系頂部導覽列（`.app-header`），切換「產品展示 / 客戶詢價 / 後台管理」不需重新載入整頁。
* 2\. \*\*Bug 修復紀錄\*\*：
* &#x20;  - \*\*Bug #1（管理員登入 422 錯誤與金額計算確保）\*\*：修正 `common.js` 中登入 API 誤傳 `{ account }` 欄位導致後端驗證失敗（422）的問題，改為正確傳送 `{ username, password }`；同時在前端試算邏輯中全面以 `Number()` 強制轉型單價與數量，杜絕字串串接錯誤。
* &#x20;  - \*\*Bug #2（下架商品即時隱藏）\*\*：確保後台切換商品為「下架」狀態並寫入資料庫後，前台產品展示網格與客戶詢價單的商品下拉選單皆嚴格過濾 `active\_only=true` 與 `is\_active === true`，下架商品不再顯示於前台與詢價選單。
* 

