// Repository contract：與實作無關的行為案例。
// local 與 firebase 兩個實作都應該通過同一組案例；目前在 Vitest 中對本機版執行
// （Firebase 這一側由 tests/firestore.rules.ts 與 tests/e2e-firebase/ 把關）。
import { beforeEach, describe, expect, it } from "vitest"

import { createSampleQuiz } from "@/lib/core/sample"
import { PERMISSION_DENIED, UNCATEGORIZED } from "@/lib/core/messages"
import type { Repositories } from "@/lib/core/contracts"

export interface ContractHarness {
  repos: Repositories
  /** 以管理員身分登入 */
  signInAdmin(): Promise<void>
  /** 繞過 repository，直接把原始資料寫進儲存層（模擬舊資料或用 Console 寫入的資料） */
  seedRawQuiz(id: string, raw: Record<string, unknown>): Promise<void>
}

export function runRepositoryContract(name: string, setup: () => Promise<ContractHarness>): void {
  describe(`repository contract：${name}`, () => {
    let h: ContractHarness

    beforeEach(async () => {
      h = await setup()
    })

    async function createPublishedQuiz() {
      await h.signInAdmin()
      const draft = { ...createSampleQuiz(), published: true }
      const id = await h.repos.quizzes.create(draft)
      return { id, resultIds: draft.results.map((r) => r.id) }
    }

    it("[AC-1.1] 建立與更新測驗時去掉標題、說明、分類前後的空白", async () => {
      await h.signInAdmin()
      const draft = createSampleQuiz()
      const id = await h.repos.quizzes.create({
        ...draft,
        title: "  前後有空白  ",
        description: " 說明 ",
        category: " 分類 ",
      })
      let quiz = await h.repos.quizzes.get(id)
      expect(quiz).toMatchObject({ title: "前後有空白", description: "說明", category: "分類" })

      await h.repos.quizzes.update(id, { ...draft, title: "\t更新後 \n" })
      quiz = await h.repos.quizzes.get(id)
      expect(quiz?.title).toBe("更新後")
    })

    it("[AC-1.1] 讀出時的分類：缺少為「未分類」，非字串為空字串且不出現在目錄", async () => {
      const { category: _omit, ...withoutCategory } = { ...createSampleQuiz(), published: true }
      await h.seedRawQuiz("no-category", withoutCategory)
      await h.seedRawQuiz("bad-category", { ...createSampleQuiz(), published: true, category: 42 })

      const listed = await h.repos.quizzes.listPublished()
      expect(listed.find((q) => q.id === "no-category")?.category).toBe(UNCATEGORIZED)
      expect(listed.map((q) => q.id)).not.toContain("bad-category")
      expect((await h.repos.quizzes.get("bad-category"))?.category).toBe("")
    })

    it("[AC-4.7] 已發布測驗中存在的結果可以記錄，並計入統計", async () => {
      const { id, resultIds } = await createPublishedQuiz()
      await h.repos.submissions.submit(id, resultIds[0])
      const counts = await h.repos.submissions.countByResult(id, resultIds)
      expect(counts[resultIds[0]]).toBe(1)
    })

    it("[AC-1.1] 未發布測驗的作答紀錄被拒，且不計入統計", async () => {
      await h.signInAdmin()
      const draft = { ...createSampleQuiz(), published: false }
      const id = await h.repos.quizzes.create(draft)
      const resultIds = draft.results.map((r) => r.id)

      await expect(h.repos.submissions.submit(id, resultIds[0])).rejects.toThrow(PERMISSION_DENIED)
      const counts = await h.repos.submissions.countByResult(id, resultIds)
      expect(Object.values(counts).every((n) => n === 0)).toBe(true)
    })

    it("[AC-5.3] 不存在的測驗或結果類型的作答紀錄被拒，且不計入統計", async () => {
      const { id, resultIds } = await createPublishedQuiz()
      await expect(h.repos.submissions.submit(id, "no-such-result")).rejects.toThrow(PERMISSION_DENIED)
      await expect(h.repos.submissions.submit("no-such-quiz", resultIds[0])).rejects.toThrow(
        PERMISSION_DENIED,
      )
      const counts = await h.repos.submissions.countByResult(id, [...resultIds, "no-such-result"])
      expect(Object.values(counts).every((n) => n === 0)).toBe(true)
    })
  })
}
