import { describe, expect, it } from "vitest"

import { getRelatedView, selectRelated } from "./related"
import { createSampleQuiz } from "@/lib/core/sample"
import type { Quiz } from "@/lib/core/types"

function quiz(id: string, overrides: Partial<Quiz> = {}): Quiz {
  return { ...createSampleQuiz(), id, createdAt: 1, updatedAt: 1, ...overrides }
}

const ids = (quizzes: readonly Quiz[]) => quizzes.map((q) => q.id)
const current = quiz("current")

describe("selectRelated", () => {
  it("[AC-9.1] 只推薦同分類的其他測驗，不含本測驗", () => {
    const quizzes = [current, quiz("same"), quiz("other", { category: "生活風格" })]
    expect(ids(selectRelated(quizzes, current))).toEqual(["same"])
  })

  it("[AC-9.1] 分類比較時忽略前後空白", () => {
    expect(ids(selectRelated([quiz("same", { category: " 個性探索 " })], current))).toEqual(["same"])
  })

  it("[AC-9.1] 排除未發布或內容無法作答的測驗", () => {
    const quizzes = [quiz("draft", { published: false }), quiz("broken", { questions: [] }), quiz("ok")]
    expect(ids(selectRelated(quizzes, current))).toEqual(["ok"])
  })

  it("[AC-9.2] 超過 3 份時只取更新時間最新的 3 份，且不改動傳入的清單", () => {
    const quizzes = [1, 4, 2, 3].map((n) => quiz(`q${n}`, { updatedAt: n }))
    expect(ids(selectRelated(quizzes, current))).toEqual(["q4", "q3", "q2"])
    expect(ids(quizzes)).toEqual(["q1", "q4", "q2", "q3"])
  })

  it("[AC-9.2] 尚無更新時間（剛建立）的測驗視為最新", () => {
    const quizzes = [quiz("old", { updatedAt: 5 }), quiz("new", { updatedAt: null })]
    expect(ids(selectRelated(quizzes, current))).toEqual(["new", "old"])
  })
})

describe("getRelatedView", () => {
  it("[AC-9.1] 載入成功且有推薦時顯示清單", () => {
    const same = quiz("same")
    expect(getRelatedView({ status: "success", data: [current, same] }, current)).toEqual({
      kind: "list",
      quizzes: [same],
    })
  })

  it("[AC-9.1] 載入中時不提前顯示替代連結", () => {
    expect(getRelatedView({ status: "loading" }, current)).toEqual({ kind: "loading" })
  })

  it("[AC-9.3] 沒有其他同分類的測驗時改顯示所有測驗連結", () => {
    const data = [current, quiz("other", { category: "生活風格" })]
    expect(getRelatedView({ status: "success", data }, current)).toEqual({ kind: "browse-all" })
  })

  it("[AC-9.4] 載入失敗時改顯示所有測驗連結，不帶出錯誤訊息", () => {
    expect(getRelatedView({ status: "error", message: "連線失敗" }, current)).toEqual({
      kind: "browse-all",
    })
  })
})
