import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import type { Quiz } from "@/lib/core/types"
import { selectFeatured } from "@/lib/player/featured"

/** 首頁精選區；quizzes 為目錄已載入的測驗，沒有精選時不顯示 */
export function FeaturedQuizzes({ quizzes }: { quizzes: readonly Quiz[] }) {
  const featured = selectFeatured(quizzes)
  if (featured.length === 0) return null

  return (
    <section aria-labelledby="featured-heading" className="mx-auto w-full max-w-6xl px-4 pt-16 sm:px-6 md:pt-24">
      <h2 id="featured-heading" className="flex items-baseline gap-3">
        <span className="font-serif text-4xl font-black sm:text-5xl">精選測驗</span>
        <span className="font-display text-2xl italic text-ink-soft font-wonk sm:text-3xl">Featured</span>
      </h2>
      <ul className="mt-8 grid gap-4 md:grid-cols-3">
        {featured.map((quiz) => (
          <li key={quiz.id}>
            <Link
              href={`/quiz/${encodeURIComponent(quiz.id)}`}
              aria-label={`開始「${quiz.title}」`}
              className="flex h-full flex-col gap-3 rounded-2xl bg-ink p-5 text-paper transition-colors hover:bg-coral hover:text-ink sm:p-6"
            >
              <span className="font-serif text-2xl leading-tight font-black wrap-anywhere text-balance-cjk">
                {quiz.title}
              </span>
              {quiz.description && (
                <span className="line-clamp-2 text-sm wrap-anywhere">{quiz.description}</span>
              )}
              <span className="mt-auto flex items-center justify-between gap-3 text-sm">
                <span className="wrap-anywhere">
                  {quiz.questions.length} 題・{quiz.category}
                </span>
                <ArrowUpRight className="size-5 shrink-0" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
