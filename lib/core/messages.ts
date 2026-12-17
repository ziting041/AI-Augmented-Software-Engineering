// local 與 firebase 兩個實作共用的文字常數；只在這裡定義一次，避免兩邊各寫一份而不一致。

/** 沒有分類欄位的舊資料，讀出時顯示的分類 */
export const UNCATEGORIZED = "未分類"

/** 未登入、權限不足，或寫入被安全規則拒絕時給使用者看的訊息 */
export const PERMISSION_DENIED = "權限不足：請確認你已用管理員帳號登入"
