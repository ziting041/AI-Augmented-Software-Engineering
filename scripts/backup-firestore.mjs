#!/usr/bin/env node
// 重構前的 Firestore 唯讀備份與相容性檢查（不會寫入任何資料）。
//   1. 以管理員身分讀出 quizzes、submissions 全部文件，存到 backups/firestore-<時間>/；
//   2. 列出「重構後正規化規則一改就會受影響」的既有資料（見 docs/refactor-assessment.md 項目 2）。
//
// 用法：
//   npm run backup:firestore            # 讀 .env 的正式專案設定，互動輸入管理員帳密
//   BACKUP_ADMIN_EMAIL=... BACKUP_ADMIN_PASSWORD=... npm run backup:firestore
//   FIREBASE_EMULATORS=true ...         # 改連本機 Emulator（專案 ID 必須是 demo-*）
//
// 只用既有的 firebase client SDK，不需新增套件。管理員才能讀 submissions 與草稿，
// 所以帳號必須在 admins/{uid} 名單中。
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { createInterface } from "node:readline"
import { fileURLToPath } from "node:url"

import { deleteApp, initializeApp } from "firebase/app"
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth"
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  terminate,
  Timestamp,
} from "firebase/firestore"

const root = fileURLToPath(new URL("..", import.meta.url))

// 與 firestore.rules 的 isValidQuiz() 一致；多出的欄位會讓之後從後台儲存時被規則拒絕
const QUIZ_KEYS = [
  "title",
  "description",
  "category",
  "published",
  "results",
  "questions",
  "resultIds",
  "createdAt",
  "updatedAt",
]

function prompt(question, { hidden = false } = {}) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
  if (hidden) {
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s)
    }
  }
  return new Promise((resolve) =>
    rl.question(question, (answer) => {
      rl.close()
      if (hidden) process.stdout.write("\n")
      resolve(answer.trim())
    }),
  )
}

/** Timestamp 轉成可讀又可還原的 JSON */
function serialize(value) {
  if (value instanceof Timestamp) {
    return {
      __type: "timestamp",
      seconds: value.seconds,
      nanoseconds: value.nanoseconds,
      iso: value.toDate().toISOString(),
    }
  }
  if (Array.isArray(value)) return value.map(serialize)
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, serialize(v)]))
  }
  return value
}

const untrimmed = (v) => typeof v === "string" && v !== v.trim()

/** 依重構計畫（項目 2）找出行為會改變或目前已不一致的資料 */
export function analyze(quizzes, submissions) {
  const issues = []
  const add = (path, problem) => issues.push({ path, problem })
  const resultIdsByQuiz = new Map()

  for (const { id, data } of quizzes) {
    const path = `quizzes/${id}`
    const extra = Object.keys(data).filter((k) => !QUIZ_KEYS.includes(k))
    const missing = QUIZ_KEYS.filter((k) => !(k in data))
    if (extra.length) add(path, `含規則不允許的欄位 ${extra.join(", ")}：從後台儲存會被拒絕`)
    if (missing.length) add(path, `缺少欄位 ${missing.join(", ")}`)

    if (data.category === undefined) {
      add(path, "沒有 category：目前兩個 adapter 都讀成「未分類」")
    } else if (typeof data.category !== "string") {
      add(path, `category 不是字串（${JSON.stringify(data.category)}）：firebase 讀成 ""、local 讀成「未分類」，統一後顯示會改變`)
    } else if (data.category.trim() === "") {
      add(path, "category 是空字串：規則要求長度 > 0，從後台儲存會被拒絕")
    }
    for (const key of ["title", "description", "category"]) {
      if (untrimmed(data[key])) add(path, `${key} 前後有空白：統一正規化後下次儲存會被 trim`)
    }

    const resultIds = Array.isArray(data.results) ? data.results.map((r) => r?.id) : []
    resultIdsByQuiz.set(id, new Set(resultIds))
    const stored = Array.isArray(data.resultIds) ? data.resultIds : null
    if (!stored) {
      add(path, "沒有 resultIds：規則會拒絕這份測驗的所有作答紀錄")
    } else if (
      stored.length !== resultIds.length ||
      stored.some((rid) => !resultIds.includes(rid))
    ) {
      add(path, `resultIds ${JSON.stringify(stored)} 與 results[].id ${JSON.stringify(resultIds)} 不一致`)
    }
    if (!(data.createdAt instanceof Timestamp)) add(path, "createdAt 不是 Timestamp：讀出為 null")
    if (!(data.updatedAt instanceof Timestamp)) add(path, "updatedAt 不是 Timestamp：讀出為 null，排序會受影響")
  }

  const orphanCounts = new Map()
  for (const { id, data } of submissions) {
    const valid = resultIdsByQuiz.get(data.quizId)
    let reason = null
    if (!valid) reason = `quizId「${data.quizId}」的測驗已不存在`
    else if (!valid.has(data.resultId)) reason = `quizId「${data.quizId}」沒有結果「${data.resultId}」`
    if (reason) {
      const entry = orphanCounts.get(reason) ?? { count: 0, sample: id }
      entry.count += 1
      orphanCounts.set(reason, entry)
    }
  }
  for (const [reason, { count, sample }] of orphanCounts) {
    add(`submissions（${count} 筆，例：${sample}）`, `${reason}：統計頁不會計入`)
  }
  return issues
}

async function main() {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  }
  if (!config.projectId || !config.apiKey) {
    throw new Error("找不到 Firebase 設定：請確認 .env 有 NEXT_PUBLIC_FIREBASE_* 變數")
  }
  const useEmulators = process.env.FIREBASE_EMULATORS === "true"
  if (useEmulators && !config.projectId.startsWith("demo-")) {
    throw new Error("連 Emulator 時專案 ID 必須是 demo-*")
  }

  const email = process.env.BACKUP_ADMIN_EMAIL || (await prompt("管理員 Email："))
  const password =
    process.env.BACKUP_ADMIN_PASSWORD || (await prompt("管理員密碼：", { hidden: true }))

  const app = initializeApp(config, "backup")
  const auth = getAuth(app)
  const db = getFirestore(app)
  if (useEmulators) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true })
    connectFirestoreEmulator(db, "127.0.0.1", 8080)
  }

  try {
    const { user } = await signInWithEmailAndPassword(auth, email, password)
    const adminDoc = await getDoc(doc(db, "admins", user.uid))
    if (!adminDoc.exists()) throw new Error(`${email} 不在 admins 名單中，無法讀取完整資料`)

    const [quizSnap, submissionSnap] = await Promise.all([
      getDocs(collection(db, "quizzes")),
      getDocs(collection(db, "submissions")),
    ])
    const quizzes = quizSnap.docs.map((d) => ({ id: d.id, data: d.data() }))
    const submissions = submissionSnap.docs.map((d) => ({ id: d.id, data: d.data() }))

    const stamp = new Date().toISOString().replace(/[:.]/g, "-")
    const dir = join(root, "backups", `firestore-${stamp}`)
    mkdirSync(dir, { recursive: true })
    const meta = {
      projectId: config.projectId,
      emulator: useEmulators,
      exportedAt: new Date().toISOString(),
      exportedBy: user.uid,
      gitCommit: process.env.GIT_COMMIT ?? null,
      counts: { quizzes: quizzes.length, submissions: submissions.length },
    }
    const dump = (docs) => docs.map(({ id, data }) => ({ id, data: serialize(data) }))
    writeFileSync(join(dir, "meta.json"), JSON.stringify(meta, null, 2))
    writeFileSync(join(dir, "quizzes.json"), JSON.stringify(dump(quizzes), null, 2))
    writeFileSync(join(dir, "submissions.json"), JSON.stringify(dump(submissions), null, 2))

    const issues = analyze(quizzes, submissions)
    const report = [
      `# Firestore 重構前檢查（${meta.projectId}，${meta.exportedAt}）`,
      "",
      `- quizzes：${quizzes.length} 筆`,
      `- submissions：${submissions.length} 筆`,
      "",
      issues.length
        ? "| 文件 | 問題 |\n| --- | --- |\n" +
          issues.map((i) => `| ${i.path} | ${i.problem.replace(/\|/g, "\\|")} |`).join("\n")
        : "沒有發現會受重構影響的資料。",
      "",
    ].join("\n")
    writeFileSync(join(dir, "report.md"), report)

    console.log(`\n已備份到 ${dir}`)
    console.log(`quizzes ${quizzes.length} 筆、submissions ${submissions.length} 筆`)
    console.log(issues.length ? `發現 ${issues.length} 項需注意，詳見 report.md` : "沒有發現會受重構影響的資料")
  } finally {
    await signOut(auth).catch(() => {})
    await terminate(db).catch(() => {})
    await deleteApp(app).catch(() => {})
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`備份失敗：${error.message}`)
    process.exit(1)
  })
}
