import { describe, expect, it } from "vitest"

import { createSampleQuiz } from "@/lib/core/sample"
import { validateQuiz } from "@/lib/core/validation"
import { toDraft, updateQuizFields } from "./editor"
import { FEATURED_UNPUBLISHED_HINT, featuredHint, isFeatured } from "./featured"

describe("精選開關", () => {
  it("[AC-7.1] 開啟精選後，重新載入編輯頁時精選維持開啟", () => {
    const draft = updateQuizFields(createSampleQuiz(), { featured: true })
    expect(isFeatured(draft)).toBe(true)
    expect(isFeatured(toDraft(draft))).toBe(true)
    expect(isFeatured(toDraft(updateQuizFields(draft, { featured: false })))).toBe(false)
  })

  it("[AC-7.2] 未發布的測驗開啟精選時顯示提示，且仍可儲存", () => {
    const draft = updateQuizFields(createSampleQuiz(), { published: false, featured: true })
    expect(featuredHint(draft)).toBe("發布後才會出現在首頁精選")
    expect(FEATURED_UNPUBLISHED_HINT).toBe("發布後才會出現在首頁精選")
    expect(validateQuiz(draft)).toEqual([])
  })

  it("[AC-7.2] 已發布的測驗不顯示提示", () => {
    const draft = updateQuizFields(createSampleQuiz(), { published: true, featured: true })
    expect(featuredHint(draft)).toBeNull()
  })

  it("[AC-7.2] 未開啟精選時不顯示提示", () => {
    const draft = updateQuizFields(createSampleQuiz(), { published: false, featured: false })
    expect(featuredHint(draft)).toBeNull()
    expect(featuredHint({ ...createSampleQuiz(), published: false })).toBeNull()
  })

  it("[AC-7.7] 沒有精選欄位或欄位不是 boolean 時視為未精選", () => {
    const legacy = createSampleQuiz()
    expect(legacy).not.toHaveProperty("featured")
    expect(isFeatured(legacy)).toBe(false)
    expect(isFeatured(toDraft(legacy))).toBe(false)
    expect(isFeatured({ ...legacy, featured: "yes" })).toBe(false)
  })
})
