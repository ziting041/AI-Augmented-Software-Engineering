import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["lib/core/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          regex: "^@/",
          message: "ARCHITECTURE.md §6：lib/core/ 只能 import lib/core/ 自己，不可 import 其他專案目錄。",
        }],
      }],
    },
  },
  {
    files: ["lib/player/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          regex: "^@/lib/admin(?:/|$)",
          message: "ARCHITECTURE.md §6：作答端不得 import 管理端 lib/admin/。",
        }],
      }],
    },
  },
  {
    files: ["lib/admin/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          regex: "^@/lib/player(?:/|$)",
          message: "ARCHITECTURE.md §6：管理端不得 import 作答端 lib/player/。",
        }],
      }],
    },
  },
  {
    files: ["lib/data/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          regex: "^@/components/",
          message: "ARCHITECTURE.md §6：lib/data/ 是組裝層，不可被元件或直接反向依賴；請從元件透過 lib/data/index.ts 或 hooks 存取資料。",
        }],
      }],
    },
  },
  {
    files: ["components/player/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          { regex: "^@/(?:lib/admin(?:/|$)|components/admin(?:/|$))", message: "ARCHITECTURE.md §6：作答端元件不得 import 管理端程式或元件。" },
          { regex: "^@/(?:lib/player/data(?:/|$)|lib/admin/data(?:/|$)|lib/data/(?:local|firebase)(?:/|$)|lib/data/firebase-client(?:/|$))", message: "ARCHITECTURE.md §6：作答端元件不得直接 import data 實作或 Firebase；請透過 lib/data/index.ts、hooks 或既有介面取得資料。" },
          { regex: "^firebase(?:/|$)", message: "ARCHITECTURE.md §6：元件不得直接 import Firebase SDK；請透過 lib/data/index.ts 或 hooks 取得資料。" },
        ],
      }],
    },
  },
  {
    files: ["components/admin/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          { regex: "^@/(?:lib/player(?:/|$)|components/player(?:/|$))", message: "ARCHITECTURE.md §6：管理端元件不得 import 作答端程式或元件。" },
          { regex: "^@/(?:lib/admin/data(?:/|$)|lib/player/data(?:/|$)|lib/data/(?:local|firebase)(?:/|$)|lib/data/firebase-client(?:/|$))", message: "ARCHITECTURE.md §6：管理端元件不得直接 import data 實作或 Firebase；請透過 lib/data/index.ts、hooks 或既有介面取得資料。" },
          { regex: "^firebase(?:/|$)", message: "ARCHITECTURE.md §6：元件不得直接 import Firebase SDK；請透過 lib/data/index.ts 或 hooks 取得資料。" },
        ],
      }],
    },
  },
  {
    files: ["components/shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          { regex: "^@/lib/(?:player|admin)(?:/|$)", message: "ARCHITECTURE.md §6：共用元件不得 import 作答端或管理端程式。" },
          { regex: "^@/lib/(?:player|admin)/data(?:/|$)", message: "ARCHITECTURE.md §6：共用元件不得 import 領域 data 實作。" },
        ],
      }],
    },
  },
  {
    files: ["components/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          { regex: "^@/components/shared(?:/|$)", message: "ARCHITECTURE.md §6：components/ui/ 不可反向 import components/shared/；共用元件可使用 UI 元件。" },
          { regex: "^@/lib/(?:player|admin)(?:/|$)", message: "ARCHITECTURE.md §6：UI 元件不得 import 作答端或管理端程式。" },
        ],
      }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
