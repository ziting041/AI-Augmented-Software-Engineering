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
        patterns: [
          {
            regex: "^@/(?!lib/core(?:/|$))",
            message: "ARCHITECTURE.md §6：lib/core/ 只能 import lib/core/ 自己，不可 import 其他專案目錄。",
          },
          {
            regex: "^\\.\\./",
            message: "ARCHITECTURE.md §6：lib/core/ 只能 import lib/core/ 自己，不可用相對路徑跳出目錄。",
          },
        ],
      }],
    },
  },
  {
    files: ["lib/player/**/*.ts", "lib/player/**/*.tsx"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          {
            regex: "^@/lib/admin(?:/|$)",
            message: "ARCHITECTURE.md §6：作答端不得 import 管理端 lib/admin/。",
          },
          {
            regex: "^(?:\\.\\./)+.*(?:admin|player)(?:/|$)",
            message: "ARCHITECTURE.md §6：作答端不得用多層相對路徑 import 管理端 lib/admin/。",
          },
        ],
      }],
    },
  },
  {
    files: ["lib/admin/**/*.ts", "lib/admin/**/*.tsx"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          {
            regex: "^@/lib/player(?:/|$)",
            message: "ARCHITECTURE.md §6：管理端不得 import 作答端 lib/player/。",
          },
          {
            regex: "^(?:\\.\\./)+.*(?:player|admin)(?:/|$)",
            message: "ARCHITECTURE.md §6：管理端不得用多層相對路徑 import 作答端 lib/player/。",
          },
        ],
      }],
    },
  },
  {
    files: ["lib/data/**/*.ts", "lib/data/**/*.tsx"],
    ignores: ["lib/data/firebase.ts", "lib/data/local.ts", "lib/data/**/*.test.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          {
            regex: "^@/components/",
            message: "ARCHITECTURE.md §6：lib/data/ 不可 import 元件。",
          },
          {
            regex: "^@/lib/(?!core(?:/|$)|data(?:/|$))",
            message: "ARCHITECTURE.md §6：一般 lib/data/ 檔案只能 import lib/core/；領域實作只能由 firebase.ts、local.ts 組合。",
          },
          {
            regex: "^(?:\\.\\./)+.*(?:admin|player)(?:/|$)",
            message: "ARCHITECTURE.md §6：一般 lib/data/ 檔案不得用多層相對路徑 import 領域程式。",
          },
        ],
      }],
    },
  },
  {
    files: ["lib/data/firebase.ts", "lib/data/local.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          {
            regex: "^@/components/",
            message: "ARCHITECTURE.md §6：lib/data/ 組裝點不可 import 元件。",
          },
          {
            regex: "^@/lib/(?!core(?:/|$)|data(?:/|$)|(?:admin|player)/data(?:/|$))",
            message: "ARCHITECTURE.md §6：firebase.ts、local.ts 只能組合 lib/core/、lib/data/ 與兩個領域的 */data/ 實作。",
          },
        ],
      }],
    },
  },
  {
    files: ["components/player/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          { regex: "^@/(?:lib/admin(?:/|$)|components/admin(?:/|$))", message: "ARCHITECTURE.md §6：作答端元件不得 import 管理端程式或元件。" },
          { regex: "^@/lib/(?:player|admin)/data(?:/|$)", message: "ARCHITECTURE.md §6：作答端元件不得 import 任何 */data/ 實作。" },
          { regex: "^@/lib/data/(?!index$|hooks$)", message: "ARCHITECTURE.md §6：作答端元件只能 import lib/data/index.ts 或 lib/data/hooks.ts，不可直接 import data 實作或工具。" },
          { regex: "^firebase(?:/|$)", message: "ARCHITECTURE.md §6：元件不得直接 import Firebase SDK；請透過 lib/data/index.ts 或 hooks 取得資料。" },
          { regex: "^(?:\\.\\./)+.*(?:admin|player/data|data)(?:/|$)", message: "ARCHITECTURE.md §6：作答端元件不得用多層相對路徑跳到管理端或直接 import data 實作。" },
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
          { regex: "^@/lib/(?:player|admin)/data(?:/|$)", message: "ARCHITECTURE.md §6：管理端元件不得 import 任何 */data/ 實作。" },
          { regex: "^@/lib/data/(?!index$|hooks$)", message: "ARCHITECTURE.md §6：管理端元件只能 import lib/data/index.ts 或 lib/data/hooks.ts，不可直接 import data 實作或工具。" },
          { regex: "^firebase(?:/|$)", message: "ARCHITECTURE.md §6：元件不得直接 import Firebase SDK；請透過 lib/data/index.ts 或 hooks 取得資料。" },
          { regex: "^(?:\\.\\./)+.*(?:player|admin/data|data)(?:/|$)", message: "ARCHITECTURE.md §6：管理端元件不得用多層相對路徑跳到作答端或直接 import data 實作。" },
        ],
      }],
    },
  },
  {
    files: ["components/shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          { regex: "^@/(?!lib/utils$|lib/core(?:/|$)|components/ui(?:/|$))", message: "ARCHITECTURE.md §6：共用元件只能 import lib/utils.ts、lib/core/ 或 components/ui/。" },
          { regex: "^firebase(?:/|$)", message: "ARCHITECTURE.md §6：共用元件不得直接 import Firebase SDK。" },
          { regex: "^(?:\\.\\./)+.*(?:player|admin|data)(?:/|$)", message: "ARCHITECTURE.md §6：共用元件不得用多層相對路徑 import 領域或 data 程式。" },
        ],
      }],
    },
  },
  {
    files: ["components/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [
          { regex: "^@/(?!lib/utils$|lib/core(?:/|$))", message: "ARCHITECTURE.md §6：components/ui/ 只能 import lib/utils.ts 或 lib/core/。" },
          { regex: "^firebase(?:/|$)", message: "ARCHITECTURE.md §6：UI 元件不得直接 import Firebase SDK。" },
          { regex: "^\\.\\./", message: "ARCHITECTURE.md §6：UI 元件不得用相對路徑跳出允許範圍。" },
        ],
      }],
    },
  },
  {
    files: ["lib/data/**/*.test.ts", "lib/data/**/*.test.tsx"],
    rules: {
      "no-restricted-imports": "off",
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
