"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BarChart3, Copy, Eye, Pencil, Plus, Trash2, Wand2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getRepositories } from "@/lib/data"
import { toUserMessage } from "@/lib/core/contracts"
import { useRepositoryData } from "@/lib/data/hooks"
import { createQuizCopier } from "@/lib/admin/copy"
import { missingSeedQuizzes } from "@/lib/admin/seeds"
import type { Quiz } from "@/lib/core/types"
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/status-message"

export function AdminDashboard() {
  const state = useRepositoryData("admin-quizzes", (repos) => repos.quizzes.listAll())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [copyingId, setCopyingId] = useState<string | null>(null)
  const router = useRouter()
  const copier = useMemo(
    () =>
      createQuizCopier({
        get: async (id) => (await getRepositories()).quizzes.get(id),
        create: async (draft) => (await getRepositories()).quizzes.create(draft),
      }),
    [],
  )
  const locked = busy || copyingId !== null

  async function run(action: () => Promise<unknown>, fallback: string) {
    setBusy(true)
    setError(null)
    try {
      await action()
      state.reload()
    } catch (err) {
      setError(toUserMessage(err, fallback))
    } finally {
      setBusy(false)
    }
  }

  /** 只匯入尚未存在的範例測驗（倒序建立，讓第一份排在最上面） */
  function importSamples() {
    setNotice(null)
    return run(async () => {
      const repos = await getRepositories()
      const missing = missingSeedQuizzes(await repos.quizzes.listAll())
      for (const quiz of [...missing].reverse()) {
        await repos.quizzes.create(quiz)
      }
      setNotice(
        missing.length === 0
          ? "範例測驗都已經在清單中了"
          : `已匯入 ${missing.length} 份範例測驗`,
      )
    }, "無法匯入範例測驗")
  }

  /** 複製成功後進入新測驗的編輯頁；進行中再按會被忽略 */
  async function copy(quiz: Quiz) {
    if (copier.busy) return
    setError(null)
    setNotice(null)
    setCopyingId(quiz.id)
    try {
      const newId = await copier.copy(quiz.id)
      if (newId) {
        router.push(`/admin/quizzes/${newId}`)
        return
      }
    } catch (err) {
      setError(toUserMessage(err, "無法複製測驗，請稍後再試"))
    }
    setCopyingId(null)
  }

  function remove(quiz: Quiz) {
    if (!window.confirm(`確定要刪除「${quiz.title}」嗎？此動作無法復原。`)) return
    return run(
      async () => (await getRepositories()).quizzes.remove(quiz.id),
      "無法刪除測驗",
    )
  }

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-serif text-3xl font-black">測驗管理</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={importSamples} disabled={locked}>
            <Wand2 data-icon="inline-start" aria-hidden />
            匯入範例測驗
          </Button>
          <Link href="/admin/quizzes/new" className={buttonVariants()}>
            <Plus data-icon="inline-start" aria-hidden />
            新增測驗
          </Link>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" className="rounded-lg border border-ink/20 bg-haze/25 px-4 py-2 text-sm">
          {notice}
        </p>
      )}

      {state.status === "loading" && <LoadingState />}
      {state.status === "error" && (
        <ErrorState message={state.message} onRetry={state.reload} />
      )}
      {state.status === "success" && state.data.length === 0 && (
        <EmptyState title="還沒有任何測驗">
          <p className="text-sm text-muted-foreground">
            點選「新增測驗」開始出題，或先匯入範例測驗看看效果。
          </p>
        </EmptyState>
      )}
      {state.status === "success" && state.data.length > 0 && (
        <ul className="grid gap-3">
          {state.data.map((quiz) => (
            <li key={quiz.id}>
              <Card size="sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {quiz.title}
                    <Badge variant={quiz.published ? "default" : "outline"}>
                      {quiz.published ? "已發布" : "草稿"}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    {quiz.questions.length} 題・{quiz.results.length} 種結果
                    {quiz.updatedAt &&
                      `・更新於 ${new Date(quiz.updatedAt).toLocaleString("zh-TW")}`}
                  </CardDescription>
                  <CardAction className="flex gap-1">
                    <Link
                      href={`/quiz/${quiz.id}`}
                      className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                      aria-label={`預覽「${quiz.title}」`}
                      title="預覽"
                    >
                      <Eye aria-hidden />
                    </Link>
                    <Link
                      href={`/admin/quizzes/${quiz.id}/stats`}
                      className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                      aria-label={`「${quiz.title}」的統計`}
                      title="統計"
                    >
                      <BarChart3 aria-hidden />
                    </Link>
                    <Link
                      href={`/admin/quizzes/${quiz.id}`}
                      className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                      aria-label={`編輯「${quiz.title}」`}
                      title="編輯"
                    >
                      <Pencil aria-hidden />
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={locked}
                      onClick={() => copy(quiz)}
                      aria-label={
                        copyingId === quiz.id ? `正在複製「${quiz.title}」` : `複製「${quiz.title}」`
                      }
                      title={copyingId === quiz.id ? "複製中…" : "複製"}
                    >
                      <Copy aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={locked}
                      onClick={() => remove(quiz)}
                      aria-label={`刪除「${quiz.title}」`}
                      title="刪除"
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </CardAction>
                </CardHeader>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
