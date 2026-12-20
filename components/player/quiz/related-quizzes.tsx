"use client"

import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import { LoadingState } from "@/components/shared/status-message"
import type { Quiz } from "@/lib/core/types"
import { useRepositoryData } from "@/lib/data/hooks"
import { getRelatedView } from "@/lib/player/related"
import { SectionLabel } from "./section-label"

export function RelatedQuizzes({ quiz }: { quiz: Quiz }) {
  const state = useRepositoryData("published-quizzes", (repos) => repos.quizzes.listPublished())
  const view = getRelatedView(state, quiz)

  return (
    <section className="border-t border-ink/15">
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        {view.kind === "loading" && <LoadingState />}
        {view.kind === "browse-all" && (
          <div className="flex justify-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-ink px-5 py-2.5 transition-colors hover:bg-ink hover:text-paper"
            >
              看看所有測驗
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
        )}
        {view.kind === "list" && (
          <>
            <SectionLabel en="Read next" zh="同類型的測驗" />
            <ul className="mt-6 grid gap-4 md:grid-cols-3">
              {view.quizzes.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/quiz/${encodeURIComponent(item.id)}`}
                    aria-label={`開始「${item.title}」`}
                    className="flex h-full flex-col gap-3 rounded-2xl border border-ink p-5 transition-colors hover:bg-haze/30 sm:p-6"
                  >
                    <span className="font-serif text-xl leading-tight font-black wrap-anywhere text-balance-cjk">
                      {item.title}
                    </span>
                    {item.description && (
                      <span className="line-clamp-2 text-sm wrap-anywhere text-ink-soft">{item.description}</span>
                    )}
                    <span className="mt-auto flex items-center justify-between text-sm text-ink-soft">
                      {item.questions.length} 題
                      <ArrowUpRight className="size-5" aria-hidden />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
