# GitLab sebagai sumber data kedua — rencana implementasi

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membuat deck membaca tahun seorang developer dari gitlab.com, bukan hanya GitHub, tanpa login dan tanpa token dari visitor.

**Architecture:** Jahitan di lapis panen. Semua kartu tetap membaca satu kontrak netral-host (`WrappedStats`); bentuk waktu dihitung di satu modul (`derive.ts`) yang disuplai titik aktivitas berbobot, tiap host punya kolektornya sendiri di belakang satu daftar provider, dan HTTP GitLab berjalan lewat proxy server-side yang memegang token operator serta menyimpan responsnya.

**Tech Stack:** Next.js 16.5.0 (App Router, Partial Prerendering), React 19.3.1, TypeScript 5 strict, Tailwind 4 via `@tailwindcss/turbopack`, vitest (devDependency baru, satu-satunya).

**Spec:** `docs/superpowers/specs/2026-12-04-gitlab-source-design.md` — dibaca bersama plan ini. §4 dan §5.3 berasal dari probe live tanpa token tanggal 2026-12-18, bukan dari dokumentasi GitLab.

## Deviasi dari spec (disengaja, beralasan)

1. **`Provider.terms`, `Provider.api`, `Provider.gaps` (spec §5.5) tidak dibuat.** Copy tetap tinggal di `src/lib/i18n.ts`, karena paritas dua bahasa dijaga tipe di sana (`i18n.ts:829`) dan menaruh kata "merge request" di `providers.ts` berarti menduplikasi kamus dengan satu salinan tanpa penjaga. Basis URL dimiliki proxy lewat `GITLAB_API` (`/api/gl`), jadi field `api` di descriptor hanya akan jadi data mati. `api` tetap berupa parameter, sesuai maksud spec — hanya tempatnya di route, bukan di descriptor. Descriptor berisi `id`, `host`, `label`, `collect`.
2. **Cache hasil panen (spec §7) dijahit di `/api/gl`, bukan di kolektor.** Panen dijalankan di browser (`src/components/App.tsx:82`), sehingga cache di sisi klien hanya menolong satu visitor. Cache per respons di proxy memotong panggilan upstream untuk **semua** visitor yang menyentuh endpoint yang sama — itu tujuan ayat spec, dan kolektor tidak perlu berubah tempat jalannya.
3. **`deriveActivity` memakai ulang `rollupActivity`, tidak menulis ulang matematikanya.** Spec §5.1 menuntut "perilaku identik dengan hasil `harvest.ts` hari ini". Fungsi itu sudah hidup di produksi (`src/lib/wrapped/activity.ts:80`), jadi cara paling aman untuk menjamin identitas adalah memperluas tiap titik sesuai bobotnya lalu memanggil fungsi yang ada.
4. **Pengayaan `/merge_requests/:iid/approvals` (spec §5.3 langkah 9) tidak dikerjakan di fase ini.** Spec sendiri menyebutnya opsional dan "jumlah review tidak menunggu langkah ini". Feed events sudah memberi approval; menambahkan dua panggilan per project hanya untuk memperkaya angka yang sudah terbaca adalah biaya kuota tanpa kartu yang berubah.

## Global Constraints

- Tidak ada dependency runtime baru. Satu devDependency baru: `vitest`.
- `/wrap` **harus tetap Partial Prerender** (`◐`). `generateMetadata` sudah `await connection()` (`src/app/wrap/page.tsx:23`) dan ada marker `<Suspense><Runtime/></Suspense>` (`page.tsx:77-88`); jangan hilangkan salah satu. Kalau `npm run build` menampilkan `λ /wrap`, itu kegagalan task.
- Visitor tidak pernah login dan tidak pernah mengirim token. Token hanya `process.env.GITLAB_TOKEN`; tidak pernah dibaca klien, tidak pernah ditulis ke respons, tidak pernah ikut header yang diteruskan balik.
- `gitlab.com` saja. `baseUrl` tetap parameter dengan nilai bawaan `https://gitlab.com/api/v4`, bukan konstanta global.
- Semua copy di `src/lib/i18n.ts`, kedua locale, kunci sama — `type _Parity` di `i18n.ts:829` yang membuktikan. Istilah yang dipakai developer Indonesia tetap Inggris (commit, repo, streak, star, pull request); lihat catatan di `i18n.ts:8-12`.
- Kartu tidak pernah mencetak angka untuk sinyal yang ada di `stats.gaps`, dan `collectGitLab` tidak pernah menulis gap yang sebenarnya merupakan fakta ("tahun ini tidak ada MR" bukan celah).
- Anggaran anonim: **maksimal 7 panggilan** upstream per jalan (1 profil + ≤3 halaman events + 3 daftar project). Bertoken: `HarvestOptions.budget` (bawaan 900, `harvest.ts:157`), dengan sub-cap 12 project untuk bahasa dan statistik garis.
- `deriveActivity` menerima titik dalam jam lokal browser seperti `rollupActivity` hari ini; karena itu semua uji dijalankan dengan `TZ=UTC` supaya assertion jam tidak bergantung mesin.
- Tiap task selesai hanya kalau empat ini hijau: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`.
- Satu commit per task, subjek imperatif, tanpa "fix"/"wip"/prefix konventional. Push dilakukan di Task 12 — **push ke `main` menerbitkan produksi** `https://githubwrapped.xinet.id` (terbukti 2026-12-18).
- Kerja langsung di `main`; repo ini tidak memakai branch task.

## Peta file

| File | Status | Tanggung jawab |
|---|---|---|
| `vitest.config.mts` | baru | `test/**/*.test.ts` di node, alias `@/` → `./src/`, `TZ=UTC` |
| `test/harness.ts` | baru | stub `fetch` untuk proxy, pembuat `Response`, log jalur upstream |
| `test/derive.test.ts` | baru | matematik waktu berbobot + ekuivalensi `rollupActivity` |
| `test/collectGitHub.test.ts` + `test/__golden__/github-deck.json` | baru | golden: hasil panen GitHub identik sebelum/sesudah pindah |
| `test/glProxy.test.ts` | baru | allowlist `/api/gl`, penolakan traversal, cache TTL, token tidak bocor |
| `test/gitlabClient.test.ts` | baru | paginasi `x-next-page`, `401/403/429 → denied`, `404 → not-found` |
| `test/collectGitLab.test.ts` | baru | akun sibuk / akun kosong / penolakan → `WrappedStats` + `gaps` |
| `test/gapRules.test.ts` | baru | `buildSlides` membuang kartu yang benar, persona menormalkan ulang |
| `src/lib/wrapped/derive.ts` | baru | `ActivityPoint`, `DerivedActivity`, `deriveActivity(points, year)` |
| `src/lib/wrapped/collectGitHub.ts` | dari `harvest.ts` | HTTP GitHub, menyuplai titik ke derive |
| `src/lib/wrapped/gitlab.ts` | baru | klien GitLab: `/api/gl`, `x-next-page`, `denied` |
| `src/lib/wrapped/collectGitLab.ts` | baru | events → titik → `WrappedStats`, anggaran, `gaps` |
| `src/lib/wrapped/providers.ts` | baru | descriptor `github` + `gitlab`, `resolveSource`, `termVars` |
| `src/lib/wrapped/types.ts` | diubah | `ProviderId`, `SignalGap`, `source`, `gaps` |
| `src/lib/wrapped/api.ts` | diubah | `parseHandle(input, host)` |
| `src/lib/wrapped/fail.ts` | diubah | `GitLabError` → kunci error |
| `src/lib/wrapped/persona.ts` | diubah | skor menormalkan ulang sumbu yang gapped |
| `src/lib/wrapped/demo.ts` | diubah | mengisi `source: "github"`, `gaps: []` |
| `src/app/api/gl/route.ts` | baru | proxy GET-only + cache per respons |
| `src/components/deck/slides.ts` | diubah | hormati `gaps`, sisip `{pr}`/`{prs}`, baris celah |
| `src/components/deck/StoryCard.tsx` | diubah | `c()` membawa terms, avatar cadangan, pil "sebagian" |
| `src/components/App.tsx` | diubah | `?src=`, panggil provider, label host |
| `src/components/Start.tsx` | diubah | pemilih sumber di sheet |
| `src/app/wrap/page.tsx` | diubah | judul/OG/canonical menyebut host, BASE dari request |
| `src/app/wrap/og/route.ts` | diubah | kicker menyebut host |
| `src/lib/i18n.ts` | diubah | kunci baru kedua locale |

---

### Task 1: Harness uji

**Files:**
- Create: `vitest.config.mts`, `test/derive.test.ts`
- Modify: `package.json` blok `"scripts"`

**Interfaces:**
- Consumes: `rollupActivity(stamps: string[], year: number): Activity` dari `src/lib/wrapped/activity.ts:80`
- Produces: `npm test` = `vitest run`; semua uji berjalan dengan `TZ=UTC`

- [ ] **Step 1: Pasang vitest**

```bash
npm i -D vitest@^4.1.12
```

Versi itu dipatok, bukan pilihan rasa: `npm i -D vitest` ambil v5, yang peer range-nya
`@types/node@"^22.0.0 || >=24.0.0"` — repo ini declare `@types/node: ^20`, jadi instalasinya mati
dengan `ERESOLVE`. v4 menerima `^20 || ^22 || >=24`. Alternatifnya (`--force`, `--legacy-peer-deps`,
atau menaikkan `@types/node`) semuanya melanggar "satu devDependency baru", jadi nama versi ini wajib
dipertahankan di todo task berikutnya.

- [ ] **Step 2: Tulis `vitest.config.mts`**

Ekstensi `.mts` bukan hiasan: `package.json` tidak declare `"type": "module"`, jadi Vite memuat
`vitest.config.ts` sebagai CommonJS dan mencetak warning forward-compat di **setiap** `npm test`
("ESM syntax in a file loaded as CommonJS"). `tsconfig.json:31` sudah memasukkan `**/*.mts`, jadi
gerbang `tsc --noEmit` tetap mengawasi file ini, dan `vitest run` menemukannya tanpa konfigurasi lagi.
Menyembunyikannya dengan `VITE_CONFIG_NATIVE_IGNORE_WARNING` berarti menyimpan kerusakan yang sudah
dijadwalkan (Vite major berikutnya memindahkan loader ke native) daripada menghapusnya.

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
    // rollupActivity reads local hours (activity.ts:95); a deck about late nights
    // must be testable without the machine's clock zone disagreeing with the fixture
    env: { TZ: "UTC" },
  },
  resolve: {
    // tsconfig maps "@/*" to "./src/*" and vitest does not read tsconfig
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
```

- [ ] **Step 3: Tambah skrip `package.json`** — sesudah baris `"lint"`, yang hari ini baris terakhir di
  blok `"scripts"` (`package.json:9`), jadi baris penutupnya tidak boleh pakai koma:

```json
    "test": "vitest run",
    "test:watch": "vitest"
```

- [ ] **Step 4: Tulis uji pertama**

`test/derive.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { rollupActivity } from "@/lib/wrapped/activity";

const YEAR = 2026;

describe("rollupActivity", () => {
  it("counts one commit per stamp and keeps another year out", () => {
    const act = rollupActivity(
      [
        `${YEAR}-03-04T10:15:00`,
        `${YEAR}-03-05T10:15:00`,
        `${YEAR}-03-06T01:20:00`,
        `${YEAR - 1}-12-31T23:30:00`,
      ],
      YEAR,
    );
    expect(act.commits).toBe(3);
    expect(act.activeDays).toBe(3);
    // 01.20 belongs to the previous night, and it is past midnight proper
    expect(act.night.deep).toBe(1);
    expect(act.longestStreak).toBe(3);
  });
});
```

- [ ] **Step 5: Jalankan**

Run: `npm test`
Expected: 1 passed. Kalau gagal karena alias, periksa nama file (`vitest.config.mts` di root, bukan `vitest.config.mts.txt`).

- [ ] **Step 6: Gate + commit**

```bash
npx tsc --noEmit && npm run lint && npm test && npm run build
git add package.json package-lock.json vitest.config.mts test/derive.test.ts
git commit -m "Add a test harness for the deck's derived statistics"
```

---

### Task 2: `derive.ts` — bentuk waktu berbobot

**Files:**
- Create: `src/lib/wrapped/derive.ts`
- Test: `test/derive.test.ts` (ditambah)

**Interfaces:**
- Consumes: `rollupActivity`, `Activity` dari `./activity`
- Produces:
  - `ActivityPoint = { repo: string; at: string; weight?: number; lines?: { add: number; del: number } | null }`
  - `DerivedActivity = Activity & { perRepo: Map<string, number>; additions: number; deletions: number; linesKnown: boolean }`
  - `deriveActivity(points: ActivityPoint[], year: number): DerivedActivity`

- [ ] **Step 1: Tulis uji ekuivalensi dan uji bobot** — tambahkan ke `test/derive.test.ts`:

```ts
import { deriveActivity, type ActivityPoint } from "@/lib/wrapped/derive";

const stamps = [
  `${YEAR}-01-04T09:00:00`,
  `${YEAR}-01-05T23:30:00`,
  `${YEAR}-02-11T02:10:00`,
  `${YEAR}-02-12T02:10:00`,
  `${YEAR}-02-13T02:10:00`,
  `${YEAR}-07-01T14:00:00`,
];

const asPoints = (repo: string): ActivityPoint[] => stamps.map((at) => ({ repo, at }));

describe("deriveActivity", () => {
  it("agrees with rollupActivity when every point weighs one", () => {
    const derived = deriveActivity(asPoints("g/p"), YEAR);
    expect(derived).toMatchObject(rollupActivity(stamps, YEAR));
  });

  it("counts a push carrying several commits", () => {
    const act = deriveActivity(
      [{ repo: "g/p", at: `${YEAR}-05-05T18:00:00`, weight: 4 }],
      YEAR,
    );
    expect(act.commits).toBe(4);
    expect(act.activeDays).toBe(1);
    expect(act.perRepo.get("g/p")).toBe(4);
  });

  it("drops points outside the wrapped year instead of counting them", () => {
    const act = deriveActivity(
      [
        { repo: "g/p", at: `${YEAR}-05-05T18:00:00`, weight: 2 },
        { repo: "g/q", at: `${YEAR - 1}-05-05T18:00:00`, weight: 9 },
      ],
      YEAR,
    );
    expect(act.commits).toBe(2);
    expect(act.perRepo.size).toBe(1);
    expect(act.perRepo.has("g/q")).toBe(false);
    // paritas dengan rollupActivity: titik lintas tahun tetap menahan rentang,
    // dan bobotnya tidak boleh bocor ke satu pun bucket
    expect(act.firstCommitAt).toBe(`${YEAR - 1}-05-05T18:00:00`);
    expect(act.dayHistogram).toEqual({ [`${YEAR}-05-05`]: 2 });
  });

  it("ignores a point without a readable instant and never weighs a broken count", () => {
    const act = deriveActivity(
      [
        { repo: "g/p", at: "" },
        { repo: "g/p", at: "bukan tanggal" },
        { repo: "g/p", at: `${YEAR}-05-05T18:00:00`, weight: Number.NaN },
        { repo: "g/q", at: `${YEAR}-05-06T18:00:00`, weight: Number.POSITIVE_INFINITY },
      ],
      YEAR,
    );
    expect(act.commits).toBe(2);
    expect(act.perRepo).toEqual(new Map([["g/p", 1], ["g/q", 1]]));
  });

  it("keeps line totals only when some point carried them", () => {
    const withLines = deriveActivity(
      [{ repo: "g/p", at: `${YEAR}-05-05T18:00:00`, lines: { add: 30, del: 10 } }],
      YEAR,
    );
    expect(withLines).toMatchObject({ additions: 30, deletions: 10, linesKnown: true });
    expect(deriveActivity(asPoints("g/p"), YEAR)).toMatchObject({
      additions: 0,
      deletions: 0,
      linesKnown: false,
    });
  });

  it("normalizes the repo key so My/Proj and my/proj are one repo", () => {
    const act = deriveActivity(
      [
        { repo: "My/Proj", at: `${YEAR}-05-05T18:00:00` },
        { repo: "my/proj", at: `${YEAR}-05-06T18:00:00` },
      ],
      YEAR,
    );
    expect([...act.perRepo.values()]).toEqual([2]);
    // yang dijanjikan tipe adalah kunci yang dinormalisasi, bukan yang pertama terlihat
    expect([...act.perRepo.keys()]).toEqual(["my/proj"]);
  });
});
```

- [ ] **Step 2: Jalankan untuk memastikan gagal**

Run: `npx vitest run test/derive.test.ts`
Expected: FAIL — `Failed to load url @/lib/wrapped/derive`.

- [ ] **Step 3: Tulis `src/lib/wrapped/derive.ts`**

```ts
import { rollupActivity, type Activity } from "./activity";

/**
 * One place that turns "something happened at this instant" into the shapes every
 * card reads. Host collectors produce points; nothing downstream knows whether a
 * point came from a GitHub commit row or a GitLab push event.
 */
export interface ActivityPoint {
  /** "owner/name" or "group/project" */
  repo: string;
  /** ISO timestamp as the host reported it */
  at: string;
  /** commits this point stands for; one GitLab push carries several */
  weight?: number;
  lines?: { add: number; del: number } | null;
}

export interface DerivedActivity extends Activity {
  /** lower-cased "group/project" -> commits seen in the wrapped year */
  perRepo: Map<string, number>;
  additions: number;
  deletions: number;
  /** false when no point carried a line count, so no card may print zero for it */
  linesKnown: boolean;
}

const key = (repo: string) => repo.toLowerCase();

export function deriveActivity(points: ActivityPoint[], year: number): DerivedActivity {
  const perRepo = new Map<string, number>();
  let additions = 0;
  let deletions = 0;
  let linesKnown = false;
  /**
   * The time math already lives in rollupActivity and the live deck depends on it,
   * so a weighted point expands into that many stamps at the same instant instead
   * of starting a second implementation that can drift away from the first.
   */
  const stamps: string[] = [];

  for (const p of points) {
    if (!p.at) continue;
    const when = new Date(p.at);
    if (Number.isNaN(when.getTime())) continue;
    const w = p.weight ?? 1;
    const weight = Number.isFinite(w) ? Math.max(1, Math.round(w)) : 1;
    // Every valid point expands, in-year or not. rollupActivity owns the year filter
    // for its buckets and deliberately keeps the whole span for firstCommitAt/lastCommitAt,
    // so dropping an out-of-year point here would quietly move the record range to Jan 1.
    for (let i = 0; i < weight; i++) stamps.push(p.at);
    if (when.getFullYear() !== year) continue;
    const k = key(p.repo);
    perRepo.set(k, (perRepo.get(k) ?? 0) + weight);
    if (p.lines) {
      additions += p.lines.add;
      deletions += p.lines.del;
      linesKnown = true;
    }
  }

  return { ...rollupActivity(stamps, year), perRepo, additions, deletions, linesKnown };
}
```

- [ ] **Step 4: Jalankan uji**

Run: `npx vitest run test/derive.test.ts`
Expected: semua pass. Setelah Task 1 file ini berisi lima kasus, jadi tambahannya lima lagi menjadi 10 — angka persisnya mengikuti isi file, bukan angka di sini.

- [ ] **Step 5: Gate + commit**

```bash
npx tsc --noEmit && npm run lint && npm test && npm run build
git add src/lib/wrapped/derive.ts test/derive.test.ts
git commit -m "Weigh activity points before the deck's time rollup"
```

---

### Task 3: Kontrak bertambah — `source` dan `gaps`

**Files:**
- Modify: `src/lib/wrapped/types.ts:100-107`
- Modify: `src/lib/wrapped/harvest.ts` (blok return, sekitar `:632`)
- Modify: `src/lib/wrapped/demo.ts` (object yang dikembalikan `demoStats`, `demo.ts:43+`)

**Interfaces:**
- Consumes: —
- Produces: `ProviderId = "github" | "gitlab"`, `SignalGap` (union 10 id), `WrappedStats.source`, `WrappedStats.gaps`

- [ ] **Step 1: Tambah tipe di `types.ts`, tepat di atas `export interface WrappedStats`**

```ts
export type ProviderId = "github" | "gitlab";

/**
 * A signal this host could not be read for. The deck separates these from a zero on
 * purpose: "you got no reviews" is a claim about a person, "reviews were not
 * readable" is a claim about an API, and only the first one belongs in a card.
 */
export type SignalGap =
  | "reviews"
  | "mergeRequests"
  | "starsGiven"
  | "followers"
  | "avatar"
  | "accountCreatedAt"
  | "lines"
  | "languages"
  | "contributors"
  | "eventsOlderThanThreeYears";
```

Lalu di dalam `interface WrappedStats`, sesudah baris `identity: Identity;` (`types.ts:102`):

```ts
  /** which host the numbers came from; one deck is one host */
  source: ProviderId;
  /** signals that were unreadable, as opposed to read and empty */
  gaps: SignalGap[];
```

- [ ] **Step 2: Isi di kedua pembuat `WrappedStats`**

`harvest.ts:633` — dalam object return, sesudah baris `identity,`:

```ts
    source: "github",
    /* GitHub answers every endpoint the deck reads, so a quiet year is a quiet year
       and not a missing reading. The list exists for hosts that cannot prove a
       thing, and an empty array is the honest value here. */
    gaps: [],
```

`demo.ts:108` — `identity` di sana ditulis inline (`identity: { ... },`), jadi dua field ini masuk tepat sesudah blok itu ditutup:

```ts
    source: "github",
    gaps: [],
```

- [ ] **Step 3: Pastikan tidak ada situs konstruksi lain yang tertinggal**

Run: `npx tsc --noEmit`
Expected: hijau. Kalau ada error `missing properties 'source', 'gaps'`, itu pembuat `WrappedStats` lain — isi dengan `source: "github"` dan `gaps: []`. Jangan pakai `as WrappedStats` untuk membungkamnya.

- [ ] **Step 4: Gate + commit**

```bash
npx tsc --noEmit && npm run lint && npm test && npm run build
git add src/lib/wrapped/types.ts src/lib/wrapped/harvest.ts src/lib/wrapped/demo.ts
git commit -m "Name the deck's source host and its unreadable signals"
```

---

### Task 4: Golden snapshot GitHub, lalu panen pindah ke `collectGitHub.ts`

**Files:**
- Create: `test/harness.ts`, `test/collectGitHub.test.ts`, `test/__golden__/github-deck.json`
- Rename: `src/lib/wrapped/harvest.ts` → `src/lib/wrapped/collectGitHub.ts` (isi dipindah, tidak ditulis ulang)
- Modify: `src/components/App.tsx:10,82`, `src/components/deck/slides.ts:1`

**Interfaces:**
- Consumes: `GhClient` (`src/lib/wrapped/api.ts:22`), `deriveActivity` (Task 2)
- Produces: `collectGitHub(opts: HarvestOptions): Promise<WrappedStats>`; `HarvestOptions`, `yearBounds`, `languageColor` tetap tereksport dari file baru; `json()`, `stubProxy()`, `callsOf()` di `test/harness.ts`

- [ ] **Step 1: Tulis stub fetch untuk proxy GitHub**

`test/harness.ts`:

```ts
/** A canned upstream answer plus the headers the clients read. */
export function json(body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json", ...headers },
  });
}

export type Route = (path: string, params: URLSearchParams) => Response;

/**
 * Both harvesters call a same-origin proxy ("/api/gh?p=…" and "/api/gl?p=…"), so a
 * test answers on the upstream path alone and never has to know the proxy's host.
 */
export function stubProxy(route: Route) {
  const calls: { path: string; params: URLSearchParams }[] = [];
  const impl = (async (input: RequestInfo | URL) => {
    const url = new URL(String(input), "http://deck.test");
    const params = new URLSearchParams(url.search);
    const path = params.get("p") ?? "";
    params.delete("p");
    calls.push({ path, params });
    return route(path, params);
  }) as typeof fetch;
  return { impl, calls };
}
```

- [ ] **Step 2: Tulis fixture GitHub dan uji golden terhadap kode yang hidup sekarang**

`test/collectGitHub.test.ts` — impor masih `harvest` dari `harvest.ts`; golden direkam **sebelum** refactor supaya pemindahan bisa dibuktikan netral:

```ts
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GhClient } from "@/lib/wrapped/api";
import { harvest } from "@/lib/wrapped/harvest";
import { json, stubProxy, type Route } from "./harness";

const YEAR = 2026;
const GOLDEN = fileURLToPath(new URL("./__golden__/github-deck.json", import.meta.url));
const iso = (d: string) => `${d}T12:00:00Z`;

const repoRow = (full: string, pushed: string) => ({
  full_name: full,
  name: full.split("/")[1],
  owner: { login: full.split("/")[0] },
  description: null,
  html_url: `https://github.com/${full}`,
  language: "TypeScript",
  fork: false,
  created_at: iso(`${YEAR - 4}-01-01`),
  pushed_at: iso(pushed),
  stargazers_count: 7,
});

const commitRows = (n: number, day: string) =>
  Array.from({ length: n }, (_, i) => ({
    sha: `${day}${i}`,
    commit: { committer: { date: iso(day) }, author: { date: iso(day) } },
    author: { login: "Tester" },
  }));

const route: Route = (path, params) => {
  if (path === "/users/Tester") {
    return json({
      login: "Tester", name: "Test Er", avatar_url: "https://a/1.png",
      html_url: "https://github.com/Tester", followers: 4, public_repos: 2,
      created_at: iso(`${YEAR - 4}-01-01`),
    });
  }
  if (path === "/users/Tester/repos") {
    return json([repoRow("Tester/one", `${YEAR}-06-01`), repoRow("org/two", `${YEAR}-07-04`)]);
  }
  if (path === "/users/Tester/events/public") {
    return json([
      { type: "PushEvent", created_at: iso(`${YEAR}-07-04`), repo: { name: "org/two" },
        payload: { commits: [{ sha: "a1" }, { sha: "a2" }] } },
      { type: "PullRequestEvent", created_at: iso(`${YEAR}-06-02`), repo: { name: "org/two" },
        payload: { action: "closed", pull_request: { user: { login: "Colleague" }, merged_at: iso(`${YEAR}-06-02`) } } },
      { type: "WatchEvent", created_at: iso(`${YEAR}-06-03`), repo: { name: "org/two" },
        payload: { action: "started" } },
    ]);
  }
  if (path === "/repos/Tester/one/commits") return json(commitRows(3, `${YEAR}-06-01`));
  if (path === "/repos/org/two/commits") return json(commitRows(2, `${YEAR}-07-04`));
  if (path === "/repos/Tester/one/languages") return json({ TypeScript: 800, Shell: 200 });
  if (path === "/repos/org/two/languages") return json({ Go: 500 });
  if (path === "/repos/Tester/one/stats/contributors") {
    return json([{ author: { login: "Tester" },
      weeks: [{ w: Math.floor(Date.parse(`${YEAR}-06-01`) / 1000), c: 3, a: 120, d: 40 }] }]);
  }
  if (path === "/repos/org/two/stats/contributors") return json([]);
  if (path === "/repos/org/two") return json(repoRow("org/two", `${YEAR}-07-04`));
  if (path === "/search/issues") {
    const q = params.get("q") ?? "";
    const total = q.includes("is:merged") ? 1
      : q.includes("is:issue") ? 2
      : q.includes("reviewed-by") ? 5
      : 3;
    return json({ total_count: total, items: [] });
  }
  if (path === "/search/commits") return json({ total_count: 1, items: [{ commit: { committer: { date: iso(`${YEAR - 3}-02-01`) } } }] });
  if (path === "/search/repositories") {
    const q = params.get("q") ?? "";
    return json(q.includes("created:")
      ? { total_count: 2, items: [] }
      : { total_count: 2, items: [{ created_at: iso(`${YEAR - 4}-01-01`) }, { created_at: iso(`${YEAR - 2}-03-01`) }] });
  }
  if (path === "/users/Tester/starred") {
    return json([
      { starred_at: iso(`${YEAR}-08-01`), node: { full_name: "loud/repo", stargazers_count: 900 } },
      { starred_at: iso(`${YEAR}-08-02`), node: { full_name: "quiet/repo", stargazers_count: 12 } },
    ]);
  }
  return json([]);
};

const run = () => harvest({ client: new GhClient(), year: YEAR, login: "Tester", budget: 200 });

describe("collectGitHub", () => {
  let real: typeof fetch;
  beforeEach(() => {
    real = globalThis.fetch;
    globalThis.fetch = stubProxy(route).impl;
  });
  afterEach(() => {
    globalThis.fetch = real;
  });

  it("harvests a deterministic year through the proxy", async () => {
    const stats = await run();
    expect(stats.identity.login).toBe("Tester");
    expect(stats.commits).toBeGreaterThan(0);
  });

  it("matches the recorded deck for this fixture", async () => {
    const stats = await run();
    if (!existsSync(GOLDEN)) {
      mkdirSync(fileURLToPath(new URL("./__golden__", import.meta.url)), { recursive: true });
      writeFileSync(GOLDEN, JSON.stringify(stats, null, 2));
      throw new Error(`golden recorded; run the test again`);
    }
    expect(stats).toEqual(JSON.parse(readFileSync(GOLDEN, "utf8")));
  });
});
```

- [ ] **Step 3: Rekam golden sebelum menyentuh kode produksi**

Run: `npx vitest run test/collectGitHub.test.ts`
Expected: uji pertama PASS, uji kedua melempar `golden recorded; run the test again`, dan `test/__golden__/github-deck.json` terbentuk.

Run lagi: `npx vitest run test/collectGitHub.test.ts`
Expected: dua uji PASS. Kalau fixture belum meng-cover jalur yang benar (mis. `stats.commits` = 0 atau `languages` kosong), baca `calls` dari stub dan tambahkan jalur yang diminta harvest.ts — golden wajib memuat commit, bahasa, garis, angka sosial, dan history, karena itu yang harus tetap identik setelah pindah.

- [ ] **Step 4: Pindahkan filenya**

```bash
git mv src/lib/wrapped/harvest.ts src/lib/wrapped/collectGitHub.ts
```

Lalu tiga sunting mekanis di file itu:
- `export async function harvest(` → `export async function collectGitHub(`
- `yearBounds` diberi `export` (Task 7 butuh batas tahun yang sama): `function yearBounds(` → `export function yearBounds(`
- impor `rollupActivity` diganti `import { deriveActivity, type ActivityPoint } from "./derive";`

- [ ] **Step 5: Ganti rollup-nya dengan derive berbobot**

Di dalam `collectGitHub`, blok rollup tahun (`harvest.ts:598-599` memanggil `rollupActivity(allStamps, year)`) menjadi:

```ts
  /* every downloaded commit is one point; the weights stay at 1 because GitHub hands
     out commit rows rather than push batches */
  const points: ActivityPoint[] = [];
  for (const hit of ranked) {
    for (const at of stamps.get(hit.full.toLowerCase()) ?? []) {
      points.push({ repo: hit.full, at });
    }
  }
  const act = deriveActivity(points, year);
```

Ganti nama variabel sesuai yang dipakai di tempat itu (`stamps`/`ranked`/`act`), pertahankan baris `coverage.sampled = act.commits < commits * 0.9` apa adanya, dan pertahankan sumber `additions`/`deletions` dari `/stats/contributors` — **jangan** mengambilnya dari `act`, karena jalur GitHub belum menaruh `lines` di titik aktivitasnya.

- [ ] **Step 6: Perbaiki dua situs impor**

- `src/components/App.tsx:10` → `import { collectGitHub } from "@/lib/wrapped/collectGitHub";` dan `App.tsx:82` → `await collectGitHub({`
- `src/components/deck/slides.ts:1` → `import { languageColor } from "@/lib/wrapped/collectGitHub";`
- `test/collectGitHub.test.ts` → `import { collectGitHub } from "@/lib/wrapped/collectGitHub";` dan `run` memakai `collectGitHub({...})`

- [ ] **Step 7: Bukti refactor**

Run: `npm test`
Expected: semua suite PASS, termasuk uji golden **tanpa menulis ulang golden** — kalau `toEqual` berbeda satu angka pun, itu perubahan perilaku; cari penyebabnya di diff Step 5, jangan di test-nya.

- [ ] **Step 8: Gate + commit**

```bash
npx tsc --noEmit && npm run lint && npm test && npm run build
git add -A
git commit -m "Give each host its own collector behind the deck's contract"
```

---

### Task 5: Proxy `/api/gl` dengan token operator dan cache per respons

**Files:**
- Create: `src/app/api/gl/route.ts`
- Test: `test/glProxy.test.ts`

**Interfaces:**
- Consumes: —
- Produces: `GET /api/gl?p=<path>&…` → respons GitLab apa adanya + header yang diteruskan; `export const GET`; `export function __clearGlCache()` untuk uji

- [ ] **Step 1: Tulis uji allowlist dan cache**

`test/glProxy.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, __clearGlCache } from "@/app/api/gl/route";
import { stubProxy } from "./harness";

const req = (p: string, extra = "") =>
  new Request(`http://deck.test/api/gl?p=${encodeURIComponent(p)}${extra}`, { method: "GET" });

describe("/api/gl", () => {
  let upstream: ReturnType<typeof stubProxy>;
  const ok = () =>
    new Response(JSON.stringify([{ id: 1 }]), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "x-next-page": "2",
        "x-ratelimit-remaining": "59",
        authorization: "Bearer leak-check",
      },
    });

  beforeEach(() => {
    __clearGlCache();
    upstream = stubProxy(() => ok());
    vi.stubGlobal("fetch", upstream.impl);
    vi.stubEnv("GITLAB_TOKEN", "secret-token-never-returned");
  });

  it("refuses shapes that are not on the list", async () => {
    expect((await GET(req("/users/1/followers"))).status).toBe(403);
    expect((await GET(req("/projects/1/repository/files/x/raw"))).status).toBe(403);
    expect((await GET(req("/graphql"))).status).toBe(403);
    expect(upstream.calls.length).toBe(0);
  });

  it("refuses a path that is not a path", async () => {
    expect((await GET(req("https://evil.example/users"))).status).toBe(400);
    expect((await GET(req("//evil.example/users"))).status).toBe(400);
    expect((await GET(req("/users/..%2Fsession"))).status).toBe(400);
    expect((await GET(new Request("http://deck.test/api/gl"))).status).toBe(400);
    expect(upstream.calls.length).toBe(0);
  });

  it("answers an allowed events page and forwards pagination headers", async () => {
    const res = await GET(req("/users/Tester/events", "&per_page=100&page=1"));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-next-page")).toBe("2");
    expect(res.headers.get("x-ratelimit-remaining")).toBe("59");
    // whatever upstream or the request carried, the token must not come back
    expect(await res.headers.get("authorization")).toBeNull();
  });

  it("serves the same read from cache instead of spending the anonymous ceiling", async () => {
    await GET(req("/users/Tester/events", "&per_page=100"));
    await GET(req("/users/Tester/events", "&per_page=100"));
    expect(upstream.calls.length).toBe(1);
  });

  it("does not cache a refusal", async () => {
    let first = true;
    upstream = stubProxy(() => {
      if (first) {
        first = false;
        return new Response(JSON.stringify({ message: "403 Forbidden" }), { status: 403 });
      }
      return ok();
    });
    vi.stubGlobal("fetch", upstream.impl);
    await GET(req("/users/Tester/events"));
    await GET(req("/users/Tester/events"));
    expect(upstream.calls.length).toBe(2);
  });
});
```

- [ ] **Step 2: Jalankan untuk memastikan gagal**

Run: `npx vitest run test/glProxy.test.ts`
Expected: FAIL — `Failed to load url @/app/api/gl/route`.

- [ ] **Step 3: Tulis route-nya**

`src/app/api/gl/route.ts`:

```ts
import { NextResponse } from "next/server";

const API = process.env.GITLAB_API ?? "https://gitlab.com/api/v4";

/**
 * Same shape as /api/gh: one upstream, GET only, and only these endpoint shapes, so a
 * leaked route cannot turn this box into an open proxy for whatever address a visitor
 * types. A GitLab project is addressed by numeric id or by url-encoded path, which is
 * why the project slot is [^/]+ and every segment is checked again below.
 */
const ALLOW: RegExp[] = [
  /^\/users$/,
  /^\/users\/[^/]+\/events$/,
  /^\/users\/\d+\/projects$/,
  /^\/users\/\d+\/starred_projects$/,
  /^\/users\/\d+\/contributed_projects$/,
  /^\/projects\/[^/]+\/languages$/,
  /^\/projects\/[^/]+\/repository\/commits$/,
  /^\/projects\/[^/]+\/merge_requests$/,
  /^\/projects\/[^/]+\/merge_requests\/\d+\/approvals$/,
];

const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._%-]{0,199}$/;
const USERNAME = /^[A-Za-z0-9._-]{1,64}$/;
const DIGITS = /^\d{1,20}$/;

const FORWARDED = [
  "x-page",
  "x-next-page",
  "x-prev-page",
  "x-total",
  "x-total-pages",
  "x-ratelimit-limit",
  "x-ratelimit-remaining",
  "x-ratelimit-reset",
  "x-ratelimit-unused-reset-seconds",
  "retry-after",
];

/**
 * Anonymous GitLab gives sixty requests an hour to the whole server, which is a
 * handful of decks. Answering an identical upstream call from memory is the only way
 * a second visitor does not burn the first one's ceiling. A page of somebody else's
 * public feed does not change inside a day, and an older year does not change at all.
 */
const TTL_FRESH = 24 * 3600_000;
const TTL_PAST = 30 * TTL_FRESH;
const MAX_ENTRIES = 400;

interface Entry {
  at: number;
  ttl: number;
  status: number;
  body: ArrayBuffer;
  headers: [string, string][];
}

const cache = new Map<string, Entry>();

export function __clearGlCache() {
  cache.clear();
}

function ttlFor(path: string): number {
  return path.endsWith("/events") ? TTL_PAST : TTL_FRESH;
}

/** the deck only ever needs a username, and this keeps that true of the proxy too */
function shapeIsSafe(path: string): boolean {
  const seg = path.split("/").filter(Boolean);
  if (!seg.every((s) => SEGMENT.test(s))) return false;
  if (seg[0] !== "users" && seg[0] !== "projects") return false;
  if (seg[0] === "users" && seg.length > 1 && !DIGITS.test(seg[1]) && !USERNAME.test(seg[1])) return false;
  return true;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const path = url.searchParams.get("p");
  if (!path) return NextResponse.json({ error: "missing p" }, { status: 400 });
  if (!path.startsWith("/") || path.includes("//") || path.includes("://")) {
    return NextResponse.json({ error: "bad path" }, { status: 400 });
  }
  if (!ALLOW.some((re) => re.test(path)) || !shapeIsSafe(path)) {
    return NextResponse.json({ error: "path not allowed" }, { status: 403 });
  }

  const params = new URLSearchParams(url.searchParams);
  params.delete("p");
  const key = `${path}?${[...params.entries()].sort().map(([k, v]) => `${k}=${v}`).join("&")}`;

  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < hit.ttl) {
    return new NextResponse(hit.body.slice(0), { status: hit.status, headers: hit.headers });
  }

  const upstream = new URL(API + path);
  for (const [k, v] of params) upstream.searchParams.set(k, v);

  const token = process.env.GITLAB_TOKEN ?? "";
  const res = await fetch(upstream, {
    headers: {
      ...(token ? { "PRIVATE-TOKEN": token } : {}),
      Accept: "application/json",
      "User-Agent": "github-wrapped",
    },
    cache: "no-store",
  });

  const body = await res.arrayBuffer();
  const headers: [string, string][] = [];
  for (const h of FORWARDED) {
    const v = res.headers.get(h);
    if (v) headers.push([h, v]);
  }
  headers.push(["content-type", res.headers.get("content-type") ?? "application/json"]);
  headers.push(["cache-control", "no-store"]);

  // a refusal is not a fact about the account; caching one would freeze a hiccup
  if (res.ok) {
    if (cache.size >= MAX_ENTRIES) cache.clear();
    cache.set(key, { at: Date.now(), ttl: ttlFor(path), status: res.status, body, headers });
  }

  return new NextResponse(body, { status: res.status, headers });
}
```

- [ ] **Step 4: Jalankan uji**

Run: `npx vitest run test/glProxy.test.ts`
Expected: 5 PASS.

- [ ] **Step 5: Gate + commit**

```bash
npx tsc --noEmit && npm run lint && npm test && npm run build
git add src/app/api/gl/route.ts test/glProxy.test.ts
git commit -m "Proxy GitLab reads through the server with a bounded cache"
```

---

### Task 6: Klien GitLab dan penamaan penolakannya

**Files:**
- Create: `src/lib/wrapped/gitlab.ts`
- Modify: `src/lib/wrapped/api.ts:107-120`
- Modify: `src/lib/wrapped/fail.ts`
- Modify: `src/lib/i18n.ts:398-406` (`en.errors`) dan `:806-815` (`id.errors`)
- Test: `test/gitlabClient.test.ts`

**Interfaces:**
- Consumes: `/api/gl` (Task 5)
- Produces: `GitLabError(message, status, kind: "denied" | "not-found" | "upstream")`, `GitLabClient`, `GlResponse<T>`, `parseHandle(input, host?)`, kunci `errors.denied` + `errors.gitlabClosed`

- [ ] **Step 1: Tulis uji klien**

`test/gitlabClient.test.ts`:

```ts
import { afterEach, describe, expect, it } from "vitest";
import { GitLabClient, GitLabError } from "@/lib/wrapped/gitlab";
import { json, stubProxy, type Route } from "./harness";

const real = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = real;
});

const withRoute = (route: Route) => {
  const stub = stubProxy(route);
  globalThis.fetch = stub.impl;
  return stub;
};

describe("GitLabClient", () => {
  it("reads the next page out of x-next-page, not a Link header", async () => {
    withRoute(() => json([], { "x-next-page": "3" }));
    const res = await new GitLabClient().get("/users/x/events");
    expect(res.nextPage).toBe(3);
    expect(res.status).toBe(200);
  });

  it("treats a blank x-next-page as the last page", async () => {
    withRoute(() => json([], { "x-next-page": "" }));
    expect((await new GitLabClient().get("/users/x/events")).nextPage).toBeNull();
  });

  it("collects pages until x-next-page runs out or the cap is hit", async () => {
    const stub = withRoute((_, params) =>
      json([{ n: params.get("page") }], { "x-next-page": String(Number(params.get("page")) + 1) }),
    );
    const rows = await new GitLabClient().collectPages("/users/x/events", {}, 3);
    expect(rows).toHaveLength(3);
    expect(stub.calls.length).toBe(3);
  });

  it("counts every request it makes so a budget can be enforced", async () => {
    const stub = withRoute(() => json([]));
    const c = new GitLabClient();
    await c.get("/users");
    await c.get("/users/1/projects");
    expect(c.requests).toBe(2);
    expect(stub.calls[0].path).toBe("/users");
  });

  it("treats 401, 403 and 429 as denied, never as something to wait out", async () => {
    for (const status of [401, 403, 429]) {
      withRoute(() => new Response(JSON.stringify({ message: "denied" }), { status }));
      const err = await new GitLabClient().get("/users/x/events").catch((e) => e);
      expect(err).toBeInstanceOf(GitLabError);
      expect(err).toMatchObject({ kind: "denied", status });
    }
  });

  it("keeps 404 as not-found so the caller can say the account is absent", async () => {
    withRoute(() => new Response(JSON.stringify({ message: "404 User Not Found" }), { status: 404 }));
    const err = await new GitLabClient().get("/users/nobody/events").catch((e) => e);
    expect(err).toBeInstanceOf(GitLabError);
    expect(err.kind).toBe("not-found");
    expect(err.message).toContain("404");
  });
});
```

- [ ] **Step 2: Jalankan untuk memastikan gagal**

Run: `npx vitest run test/gitlabClient.test.ts`
Expected: FAIL — modul `@/lib/wrapped/gitlab` belum ada.

- [ ] **Step 3: Tulis `src/lib/wrapped/gitlab.ts`**

```ts
export class GitLabError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly kind: "denied" | "not-found" | "upstream",
  ) {
    super(message);
    this.name = "GitLabError";
  }
}

export interface GlResponse<T> {
  data: T;
  status: number;
  /** GitLab paginates with x-next-page; blank means this was the last page */
  nextPage: number | null;
  rateRemaining: number | null;
}

/**
 * A sibling of GhClient, not a subclass. GitHub hands out a Link header and keeps 403
 * for permission; GitLab hands out x-next-page and answers 401, 403 and 429 for "you
 * may not see this", including when an IP has spent its anonymous allowance. Folding
 * those into one client would make the deck wait out a refusal that no amount of
 * waiting changes, so each host gets its own error type and its own retry rules.
 */
export class GitLabClient {
  requests = 0;
  rateRemaining: number | null = null;

  constructor(private readonly concurrency = 4) {}

  private queue = 0;
  private waiters: (() => void)[] = [];

  private async slot(): Promise<void> {
    if (this.queue < this.concurrency) {
      this.queue++;
      return;
    }
    await new Promise<void>((res) => this.waiters.push(res));
    this.queue++;
  }

  private release(): void {
    this.queue--;
    this.waiters.shift()?.();
  }

  async get<T>(
    path: string,
    params: Record<string, string | number | undefined> = {},
  ): Promise<GlResponse<T>> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined) qs.set(k, String(v));
    const url = `/api/gl?p=${encodeURIComponent(path)}${qs.size ? `&${qs}` : ""}`;

    await this.slot();
    let res: Response;
    try {
      res = await fetch(url, { cache: "no-store" });
    } finally {
      this.release();
    }
    this.requests++;

    const remaining = res.headers.get("x-ratelimit-remaining");
    if (remaining !== null && remaining !== "") this.rateRemaining = Number(remaining);

    if (res.status === 401 || res.status === 403 || res.status === 429) {
      throw new GitLabError(`gitlab refused ${path}`, res.status, "denied");
    }

    const raw = res.headers.get("x-next-page");
    const nextPage = raw && raw.trim() !== "" ? Number(raw) : null;

    const data = (await res.json().catch(() => null)) as T | null;
    if (res.status === 204) {
      return { data: null as T, status: res.status, nextPage: null, rateRemaining: this.rateRemaining };
    }
    if (res.status >= 400) {
      throw new GitLabError(
        (data as { message?: string } | null)?.message ?? `gitlab ${res.status}`,
        res.status,
        res.status === 404 ? "not-found" : "upstream",
      );
    }
    return { data: (data ?? null) as T, status: res.status, nextPage, rateRemaining: this.rateRemaining };
  }

  /** walks x-next-page until the host says stop or the ceiling arrives */
  async collectPages<T>(
    path: string,
    params: Record<string, string | number> = {},
    maxPages = 3,
  ): Promise<T[]> {
    const rows: T[] = [];
    let page: number | null = 1;
    while (page !== null && page <= maxPages) {
      const res = await this.get<T[]>(path, { ...params, per_page: 100, page });
      rows.push(...(res.data ?? []));
      page = res.nextPage;
    }
    return rows;
  }
}
```

- [ ] **Step 4: `parseHandle` boleh diminta untuk host lain**

GitLab mengizinkan `.` dan `_` di username; GitHub tidak. Di `api.ts:107-120` ganti tanda tangan dan dua baris yang menyebut github:

```ts
export function parseHandle(input: string, host: "github" | "gitlab" = "github"): string | null {
  let s = input.trim();
  if (!s) return null;
  if (/^(?:https?:\/\/)?(?:www\.)?github\.com\//i.test(s) || /^(?:https?:\/\/)?(?:www\.)?gitlab\.com\//i.test(s)) {
    const href = /^(?:github|gitlab)\.com\//i.test(s) ? `https://${s}` : s;
    try {
      s = new URL(href).pathname.split("/").filter(Boolean)[0] ?? "";
    } catch {
      return null;
    }
  }
  s = s.replace(/^@/, "").replace(/[/?#].*$/, "");
  if (host === "gitlab") {
    return /^[A-Za-z0-9](?:[A-Za-z0-9._-]{0,31}[A-Za-z0-9])?$/.test(s) ? s : null;
  }
  return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38}[A-Za-z0-9])?$/.test(s) ? s : null;
}
```

Perbarui komentar di atas fungsi: baris "GitHub caps a login at 39 characters" tetap benar untuk GitHub, tambahkan satu baris bahwa GitLab mengizinkan `.` dan `_` dan memotong di 32.

Pemanggil yang ada (`App.tsx:60`, `App.tsx:194`, `src/components/Start.tsx:45`, `wrap/page.tsx:26`, `wrap/og/route.ts:14`) tidak berubah sampai Task 8 mengirim sumbernya.

- [ ] **Step 5: Tulis `src/lib/wrapped/fail.ts` seluruhnya**

```ts
import { GhError } from "./api";
import { GitLabError } from "./gitlab";

/** map anything a harvester threw onto a dictionary key */
export function errorKey(err: unknown): string {
  if (err instanceof GitLabError) {
    // GitLab spends its anonymous allowance with the same status it uses for
    // "private", and neither improves with waiting — so this is one message about
    // the door, not a retry cue and not an empty year
    if (err.kind === "denied") return "errors.gitlabClosed";
    if (err.kind === "not-found") return "errors.noUser";
    return "errors.unknown";
  }
  if (err instanceof GhError) {
    if (err.kind === "not-connected") return "errors.noUser";
    if (err.kind === "rate-limit") return "errors.rateLimit";
    if (err.kind === "not-found") return "errors.empty";
    return "errors.unknown";
  }
  // fetch rejects with TypeError when the network or DNS fails
  if (err instanceof TypeError) return "errors.network";
  return "errors.unknown";
}
```

`errors.denied` ditambahkan sebagai kunci yang tersedia (spec §7 memintanya) dan dipakai Task 7 untuk akun yang memang tidak bisa dibaca; `errorKey` di atas memetakannya lewat jalur `not-found` → `errors.noUser`, dan `errors.denied` dipakai `App.tsx` untuk kasus "username benar tapi profilnya privat" (Task 7 Step 6).

- [ ] **Step 6: Kunci baru di kedua locale**

`en.errors` (`i18n.ts:398-406`) — tambahkan sesudah baris `rateLimit`:

```ts
      denied: "{login} cannot be read from GitLab right now. The account may be private, or this server has used up its anonymous allowance.",
      gitlabClosed: "GitLab is not answering anonymous reads at the moment. That is a limit on their side, not an empty year — try again later.",
```

`id.errors` (`i18n.ts:806-815`) — posisi yang sama:

```ts
      denied: "{login} belum bisa dibaca dari GitLab sekarang. Akunnya mungkin privat, atau jatah anonim server ini sudah habis.",
      gitlabClosed: "GitLab sedang tidak menjawab pembacaan anonim. Ini batas di sisi mereka, bukan tahun yang kosong — coba lagi nanti.",
```

- [ ] **Step 7: Jalankan uji + gate**

```bash
npx vitest run test/gitlabClient.test.ts
npx tsc --noEmit && npm run lint && npm test && npm run build
```

Expected: 6 PASS, semua gate hijau (`_Parity` lolos karena kedua locale dapat kunci yang sama).

- [ ] **Step 8: Commit**

```bash
git add src/lib/wrapped/gitlab.ts src/lib/wrapped/api.ts src/lib/wrapped/fail.ts src/lib/i18n.ts test/gitlabClient.test.ts
git commit -m "Add a GitLab client that reads refusal as refusal"
```

---

### Task 7: `collectGitLab.ts`

**Files:**
- Create: `src/lib/wrapped/collectGitLab.ts`
- Test: `test/collectGitLab.test.ts`

**Interfaces:**
- Consumes: `GitLabClient`, `GitLabError` (Task 6), `deriveActivity` (Task 2), `yearBounds` (Task 4), `parseHandle`/`progress`/`HarvestProgress` (`./api`), `WrappedStats` (Task 3)
- Produces: `GitLabCollectOptions = { client: GitLabClient; year: number; login: string; onProgress?: (p: HarvestProgress) => void; budget?: number }`, `collectGitLab(opts): Promise<WrappedStats>`, bentuk mentah `GlProfile`/`GlEvent`/`GlProject`/`GlCommit`/`GlLanguageRow`

- [ ] **Step 1: Tulis uji dengan tiga fixture**

`test/collectGitLab.test.ts`:

```ts
import { afterEach, describe, expect, it } from "vitest";
import { GitLabClient } from "@/lib/wrapped/gitlab";
import { collectGitLab } from "@/lib/wrapped/collectGitLab";
import { json, stubProxy, type Route } from "./harness";

const YEAR = 2026;
const at = (d: string, h = "10:00") => `${YEAR}-${d}T${h}:00Z`;

const PROFILE = {
  id: 42, username: "Busy", name: "Busy Body", avatar_url: "https://g/a.png",
  web_url: "https://gitlab.com/Busy",
};

const BUSY_EVENTS = [
  { action: "pushed to", target_type: "Project", created_at: at("06-01", "23:40"), push_data: { commit_count: 3, action: "pushed" }, project_id: 7 },
  { action: "pushed to", target_type: "Project", created_at: at("06-02"), push_data: { commit_count: 2, action: "pushed" }, project_id: 7 },
  { action: "pushed to", target_type: "Project", created_at: at("01-09"), push_data: { commit_count: 1, action: "pushed" }, project_id: 8 },
  { action: "opened", target_type: "MergeRequest", created_at: at("06-03"), project_id: 8 },
  { action: "accepted", target_type: "MergeRequest", created_at: at("06-04"), project_id: 8 },
  { action: "approved", target_type: "MergeRequest", created_at: at("06-05"), project_id: 9 },
  { action: "commented on", target_type: "DiffNote", created_at: at("06-05", "11:00"), project_id: 9 },
  { action: "created", target_type: "Project", created_at: at("02-02"), project_id: 8 },
  { action: "opened", target_type: "Issue", created_at: at("06-06"), project_id: 7 },
];

const OWNED = [
  { id: 7, name: "alpha", path: "alpha", path_with_namespace: "group/alpha", star_count: 12, created_at: `${YEAR - 3}-04-01T00:00:00Z`, last_activity_at: at("06-02") },
  { id: 8, name: "beta", path: "beta", path_with_namespace: "Busy/beta", star_count: 3, created_at: at("02-02"), last_activity_at: at("06-04") },
];

const busy: Route = (path, params) => {
  if (path === "/users") return json(params.get("username") === "Busy" ? [PROFILE] : []);
  if (path === "/users/Busy/events") return json(BUSY_EVENTS, { "x-next-page": "" });
  if (path === "/users/42/projects") return json(OWNED, { "x-next-page": "" });
  if (path === "/users/42/starred_projects") return json([{ id: 99, path_with_namespace: "loud/repo", star_count: 900 }]);
  if (path === "/users/42/contributed_projects") return json([{ id: 9, path_with_namespace: "team/gamma" }]);
  return json([]);
};

const collect = async (route: Route, budget?: number) => {
  const stub = stubProxy(route);
  const prev = globalThis.fetch;
  globalThis.fetch = stub.impl;
  try {
    const stats = await collectGitLab({
      client: new GitLabClient(),
      year: YEAR,
      login: "Busy",
      ...(budget === undefined ? {} : { budget }),
    });
    return { stats, calls: stub.calls.map((c) => c.path) };
  } finally {
    globalThis.fetch = prev;
  }
};

/** the same harness, for the runs that are supposed to throw */
const failsWith = (route: Route) =>
  collect(route).then(() => null, (err: unknown) => {
    throw err;
  });

describe("collectGitLab", () => {
  it("turns pushes into weighted commits and names the busiest project", async () => {
    const { stats } = await collect(busy);
    expect(stats.source).toBe("gitlab");
    expect(stats.commits).toBe(6);
    expect(stats.repos[0].full).toBe("group/alpha");
    expect(stats.repos[0].commits).toBe(5);
    expect(stats.peakHour).toBe(23);
    expect(stats.night.commits).toBe(1);
  });

  it("counts merge requests and review actions from the feed alone", async () => {
    const { stats } = await collect(busy);
    expect(stats).toMatchObject({ prsOpened: 1, prsMerged: 1, issuesOpened: 1, reviewsGiven: 1 });
    expect(stats.gaps).not.toContain("mergeRequests");
    expect(stats.gaps).not.toContain("reviews");
  });

  it("reports what it could not read instead of zeroing it", async () => {
    const { stats } = await collect(busy);
    expect(stats.gaps).toEqual(
      expect.arrayContaining([
        "accountCreatedAt",
        "languages",
        "lines",
        "followers",
        "eventsOlderThanThreeYears",
      ]),
    );
    expect(stats.additions).toBeNull();
    expect(stats.identity.createdAt).toBeNull();
    expect(stats.history.oldestRepoAt).toBe(`${YEAR - 3}-04-01T00:00:00Z`);
  });

  it("keeps anonymous runs at seven upstream calls or fewer", async () => {
    const { calls } = await collect(busy);
    expect(calls.length).toBeLessThanOrEqual(7);
    expect(calls.filter((c) => c.endsWith("/events")).length).toBeLessThanOrEqual(3);
  });

  it("marks a feed that ran out of pages as a lower bound, not a census", async () => {
    const endless: Route = (path, params) => {
      if (path === "/users") return json([PROFILE]);
      if (path === "/users/Busy/events") {
        const page = Number(params.get("page") ?? 1);
        return json(
          page === 1 ? BUSY_EVENTS : BUSY_EVENTS.slice(0, 3),
          { "x-next-page": String(page + 1) },
        );
      }
      return busy(path, params);
    };
    const { stats, calls } = await collect(endless);
    expect(calls.filter((c) => c.endsWith("/events")).length).toBe(3);
    expect(stats.coverage.sampled).toBe(true);
    expect(stats.commits).toBeGreaterThan(0);
  });

  it("reads a lonely account as a short deck, not a failure", async () => {
    const solo: Route = (path) => {
      if (path === "/users") return json([PROFILE]);
      if (path.endsWith("/events")) return json([{ action: "pushed to", target_type: "Project", created_at: at("03-03"), push_data: { commit_count: 1 }, project_id: 7 }]);
      if (path.endsWith("/projects")) return json([OWNED[0]]);
      return json([]);
    };
    const { stats } = await collect(solo);
    expect(stats.commits).toBe(1);
    expect(stats.coworkers).toEqual([]);
    expect(stats.gaps).not.toContain("mergeRequests");
  });

  it("says the door is closed when the anonymous allowance is refused", async () => {
    const denied: Route = (path) =>
      path === "/users"
        ? json([PROFILE])
        : new Response(JSON.stringify({ message: "403 Forbidden" }), { status: 403 });
    await expect(failsWith(denied)).rejects.toMatchObject({ kind: "denied" });
  });

  it("reports an absent account as a 404, not an empty year", async () => {
    await expect(failsWith(() => json([]))).rejects.toMatchObject({ kind: "not-found" });
  });

  it("spends the token budget on languages and line stats", async () => {
    const rich: Route = (path, params) => {
      if (path === "/projects/group%2Falpha/languages") return json({ Go: 700, Shell: 300 });
      if (path === "/projects/Busy%2Fbeta/languages") return json({ Rust: 400 });
      if (path === "/projects/group%2Falpha/repository/commits") {
        return json([{ id: "a", authored_date: at("06-01"), stats: { additions: 40, deletions: 15 } }]);
      }
      if (path === "/projects/Busy%2Fbeta/repository/commits") {
        return json([{ id: "b", authored_date: at("01-09"), stats: { additions: 6, deletions: 1 } }]);
      }
      return busy(path, params);
    };
    const { stats, calls } = await collect(rich, 120);
    expect(stats.topLanguage?.name).toBe("Go");
    expect(stats.additions).toBe(46);
    expect(stats.deletions).toBe(16);
    expect(stats.gaps).not.toContain("lines");
    expect(stats.gaps).not.toContain("languages");
    // a token run buys the detail calls the anonymous run cannot afford
    expect(calls.length).toBeGreaterThan(7);
  });
});
```

- [ ] **Step 2: Jalankan untuk memastikan gagal**

Run: `npx vitest run test/collectGitLab.test.ts`
Expected: FAIL — modul `@/lib/wrapped/collectGitLab` belum ada.

- [ ] **Step 3: Tulis bagian pertama `src/lib/wrapped/collectGitLab.ts`**

```ts
import { parseHandle, progress, type HarvestProgress } from "./api";
import { yearBounds } from "./collectGitHub";
import { deriveActivity, type ActivityPoint } from "./derive";
import { GitLabClient, GitLabError } from "./gitlab";
import type {
  Collaborator,
  Identity,
  LanguageSlice,
  RepoHit,
  SignalGap,
  WrappedStats,
} from "./types";

interface GlProfile {
  id: number;
  username: string;
  name: string | null;
  avatar_url: string;
  web_url: string;
  created_at?: string;
  followers?: number;
}

interface GlEvent {
  action?: string;
  target_type?: string;
  created_at: string;
  push_data?: { commit_count?: number; action?: string };
  project_id?: number;
}

interface GlProject {
  id: number;
  name?: string;
  path?: string;
  path_with_namespace?: string;
  star_count?: number;
  created_at?: string;
  last_activity_at?: string;
}

interface GlCommit {
  id?: string;
  authored_date?: string;
  stats?: { additions?: number; deletions?: number };
}

interface GlLanguageRow {
  language?: string;
  share?: number;
}

export interface GitLabCollectOptions {
  client: GitLabClient;
  year: number;
  login: string;
  onProgress?: (p: HarvestProgress) => void;
  /** absent means anonymous, and anonymous gets its own far smaller ceiling */
  budget?: number;
}

/** 1 profile + 3 event pages + 3 project lists, which is the whole anonymous deck */
const ANON_CALLS = 7;
/** a public feed only reaches three years back; the years before that are a gap */
const ALWAYS_GAPS: SignalGap[] = ["eventsOlderThanThreeYears"];
const TOP_FOR_DETAIL = 12;
```

- [ ] **Step 4: Tulis badan fungsi — identitas dan feed**

```ts
export async function collectGitLab(opts: GitLabCollectOptions): Promise<WrappedStats> {
  const { client, year, onProgress } = opts;
  const authenticated = opts.budget !== undefined;
  const cap = authenticated ? (opts.budget as number) : ANON_CALLS;
  const gaps = new Set<SignalGap>(ALWAYS_GAPS);
  const b = yearBounds(year);
  const emit = (p: HarvestProgress) => onProgress?.({ ...p, requestsUsed: client.requests });
  /* Stop before the meter runs out. A refusal that starts the run costs the whole
     deck, so the feed is read first and everything after it is allowed to fail. */
  const room = () => client.requests < cap;

  const asked = parseHandle(opts.login, "gitlab");
  if (!asked) throw new GitLabError(`"${opts.login}" is not a GitLab username`, 422, "not-found");

  emit(progress({ phase: "identity" }));
  /* 1. Who is this. The username search is the only anonymous way to reach a profile:
        GET /users/:id answers 401 without a token, GET /users?username= does not. It
        gives an avatar and a display name, and no created_at. */
  const found = await client.get<GlProfile[]>("/users", { username: asked });
  const profile = found.data?.[0];
  if (!profile) throw new GitLabError(`gitlab has no user called ${asked}`, 404, "not-found");

  const identity: Identity = {
    login: profile.username,
    name: profile.name ?? null,
    avatarUrl: profile.avatar_url ?? "",
    htmlUrl: profile.web_url ?? `https://gitlab.com/${profile.username}`,
    followers: profile.followers ?? 0,
    publicRepos: 0,
    createdAt: profile.created_at ?? null,
  };
  if (!profile.avatar_url) gaps.add("avatar");
  if (!profile.created_at) gaps.add("accountCreatedAt");
  if (!profile.followers) gaps.add("followers");

  /* 2. The feed. Every claim this deck makes about a GitLab year — pushes, merge
        requests opened and merged, approvals, diff comments, projects born — arrives
        here, and one page of it costs one request. Nothing else is asked for. */
  emit(progress({ phase: "repos", done: 1, total: 6 }));
  const feed: GlEvent[] = [];
  let feedTruncated = false;
  let page: number | null = 1;
  const maxPages = authenticated ? 12 : 3;
  while (page !== null && page <= maxPages && (page === 1 || room())) {
    const res = await client.get<GlEvent[]>(`/users/${identity.login}/events`, { page });
    feed.push(...(res.data ?? []));
    feedTruncated = res.nextPage !== null;
    page = res.nextPage;
  }
```

- [ ] **Step 5: Jalan feed → titik, angka sosial, dan nama project**

```ts
  const points: ActivityPoint[] = [];
  const titles = new Map<number, string>();
  const commitsPerProject = new Map<number, number>();
  const peers = new Map<string, Collaborator>();
  const self = identity.login.toLowerCase();
  let reposCreated = 0;
  let prsOpened = 0;
  let prsMerged = 0;
  let issuesOpened = 0;
  let reviewsGiven = 0;
  let sawMergeRequest = false;

  for (const ev of feed) {
    if (!ev.created_at) continue;
    if (!oldestSeen || ev.created_at < oldestSeen) oldestSeen = ev.created_at;
    const when = new Date(ev.created_at);
    if (when.getFullYear() !== year) continue;
    const action = (ev.action ?? "").toLowerCase();
    const target = (ev.target_type ?? "").toLowerCase();
    const project = ev.project_id;

    if (target === "project" && action.startsWith("push") && project) {
      /* one event, several commits: push_data counts what the push carried */
      const weight = Math.max(1, ev.push_data?.commit_count ?? 1);
      points.push({ repo: String(project), at: ev.created_at, weight });
      commitsPerProject.set(project, (commitsPerProject.get(project) ?? 0) + weight);
    } else if (target === "project" && action === "created") {
      reposCreated++;
    } else if (target === "mergerequest") {
      sawMergeRequest = true;
      if (action === "opened") prsOpened++;
      else if (action === "accepted" || action === "merged") prsMerged++;
      else if (action === "approved") reviewsGiven++;
    } else if (target === "issue" && action === "opened") {
      issuesOpened++;
    } else if (target === "diffnote") {
      sawMergeRequest = true;
      reviewsGiven++;
    }
  }

  /* The feed being cut off is a gap about the collaboration half of the year: the
     pushes we did not see may have carried merge requests with them. A feed read to
     the end that contained no MergeRequest activity is not a gap — that person simply
     did not review anybody, and the level card is allowed to say so. */
  if (!sawMergeRequest && feedTruncated) {
    gaps.add("mergeRequests");
    gaps.add("reviews");
  }

  /* 3. The feed only hands out numeric ids. This one call returns the names for the
        pushes, the stars the account collected, and the birth dates of its projects —
        which is how far back the public trail goes without a token. */
  emit(progress({ phase: "commits", done: 3, total: 6 }));
  let owned: GlProject[] = [];
  if (room()) {
    try {
      owned = (await client.get<GlProject[]>(`/users/${profile.id}/projects`, { per_page: 100 })).data ?? [];
    } catch {
      /* a locked listing costs names and stars, not the year */
    }
  }
  for (const p of owned) if (p.id && p.path_with_namespace) titles.set(p.id, p.path_with_namespace);

  let starred: GlProject[] = [];
  if (room()) {
    try {
      starred = (await client.get<GlProject[]>(`/users/${profile.id}/starred_projects`, { per_page: 100 })).data ?? [];
    } catch {
      gaps.add("starsGiven");
    }
  } else {
    gaps.add("starsGiven");
  }

  let contributed: GlProject[] = [];
  if (room()) {
    try {
      contributed = (await client.get<GlProject[]>(`/users/${profile.id}/contributed_projects`, { per_page: 100 })).data ?? [];
    } catch {
      gaps.add("contributors");
    }
  } else {
    gaps.add("contributors");
  }
  for (const p of contributed) {
    const owner = (p.path_with_namespace ?? "").split("/")[0];
    if (!owner || owner.toLowerCase() === self) continue;
    const hit = peers.get(owner.toLowerCase());
    if (hit) hit.hits++;
    else peers.set(owner.toLowerCase(), { login: owner, hits: 1, via: "repo" });
  }
```

- [ ] **Step 6: Rollup, angka tahun lalu, dan pengayaan bertoken**

```ts
  const act = deriveActivity(points, year);

  /* Last year is comparable only while the same pages still reach it. The anonymous
     window rarely does, and the delta card already knows how to say "not comparable"
     instead of printing 0%. */
  const prevYear = year - 1;
  let prevCommits = 0;
  let sawPrevYear = false;
  for (const ev of feed) {
    if (!ev.created_at) continue;
    if (new Date(ev.created_at).getFullYear() !== prevYear) continue;
    const action = (ev.action ?? "").toLowerCase();
    if ((ev.target_type ?? "").toLowerCase() !== "project" || !action.startsWith("push")) continue;
    prevCommits += Math.max(1, ev.push_data?.commit_count ?? 1);
    sawPrevYear = true;
  }
  const commitsDeltaPct =
    sawPrevYear && prevCommits > 0
      ? Math.round(((act.commits - prevCommits) / prevCommits) * 100)
      : null;

  const ranked: RepoHit[] = [...commitsPerProject.entries()]
    .sort((x, y) => y[1] - x[1])
    .map(([id, commits]) => {
      const full = titles.get(id) ?? `project-${id}`;
      const row = owned.find((p) => p.id === id);
      return {
        full,
        name: row?.path ?? full.split("/").pop() ?? full,
        owner: full.split("/")[0],
        description: null,
        url: `https://gitlab.com/${full}`,
        language: null,
        commits,
        sampledCommits: 0,
        additions: null,
        deletions: null,
        firstPushAt: null,
        lastPushAt: row?.last_activity_at ?? null,
        isFork: false,
        createdAt: row?.created_at ?? null,
        stars: row?.star_count ?? null,
      };
    });

  /* 4 and 5. The language mix and the line counts cost requests the anonymous run
        does not have, so they are token-only. One call per project either way —
        with_stats=true carries additions and deletions inside the list. */
  let languages: LanguageSlice[] = [];
  let additions = 0;
  let deletions = 0;
  let linesKnown = false;

  if (authenticated) {
    emit(progress({ phase: "detail", done: 4, total: 6 }));
    const bytes = new Map<string, number>();
    for (const hit of ranked.slice(0, TOP_FOR_DETAIL)) {
      if (!room()) break;
      try {
        const rows =
          (await client.get<GlLanguageRow[]>(`/projects/${encodeURIComponent(hit.full)}/languages`)).data ?? [];
        for (const r of rows) {
          if (!r.language) continue;
          bytes.set(r.language, (bytes.get(r.language) ?? 0) + Math.max(1, hit.commits) * (r.share ?? 0.2) * 1000);
        }
        const top = [...rows].sort((m, n) => (n.share ?? 0) - (m.share ?? 0))[0];
        if (top?.language && !hit.language) hit.language = top.language;
      } catch {
        /* a project nobody has detected an answer for says [] */
      }
    }
    const total = [...bytes.values()].reduce((s, n) => s + n, 0);
    if (total > 0) {
      languages = [...bytes.entries()]
        .sort((m, n) => n[1] - m[1])
        .slice(0, 8)
        .map(([name, weight]) => ({ name, weight, share: weight / total }));
    }

    for (const hit of ranked.slice(0, TOP_FOR_DETAIL)) {
      if (!room()) break;
      try {
        const rows =
          (await client.get<GlCommit[]>(`/projects/${encodeURIComponent(hit.full)}/repository/commits`, {
            author: identity.login,
            since: b.start,
            until: b.end,
            per_page: 100,
            with_stats: "true",
          })).data ?? [];
        for (const c of rows) {
          if (!c.stats) continue;
          additions += c.stats.additions ?? 0;
          deletions += c.stats.deletions ?? 0;
          linesKnown = true;
        }
        hit.sampledCommits = rows.length;
        if (rows.length) {
          hit.additions = rows.reduce((s, c) => s + (c.stats?.additions ?? 0), 0);
          hit.deletions = rows.reduce((s, c) => s + (c.stats?.deletions ?? 0), 0);
        }
      } catch {
        /* protected, or too large for GitLab to diff */
      }
    }
  }
  if (!languages.length) gaps.add("languages");
  if (!linesKnown) gaps.add("lines");

  emit(progress({ phase: "social", done: 5, total: 6 }));
  const starsOnOwned = ranked.reduce((s, r) => s + (r.stars ?? 0), 0);
  const repoDates = owned.map((p) => p.created_at ?? "").filter(Boolean).sort();
  const repoYears = [...new Set(repoDates.map((d) => new Date(d).getUTCFullYear()))]
    .filter(Boolean)
    .sort((m, n) => m - n);

  emit(progress({ phase: "done", done: 6, total: 6 }));
```

- [ ] **Step 7: Tulis object return**

```ts
  return {
    year,
    source: "gitlab",
    gaps: [...gaps],
    identity,
    commits: act.commits,
    commitsDeltaPct,
    additions: linesKnown ? additions : null,
    deletions: linesKnown ? deletions : null,
    prsOpened,
    prsMerged,
    issuesOpened,
    reviewsGiven,
    repos: ranked,
    reposTouched: ranked.length,
    reposCreated,
    starsOnOwned,
    topStarred: starred.length
      ? { full: starred[0].path_with_namespace ?? "", stars: starred[0].star_count ?? 0 }
      : null,
    // the anonymous listing does not say when a star was given, so the count is of
    // the projects starred now and the card is labelled partial, not a census
    starsGiven: starred.length,
    languages,
    topLanguage: languages[0] ?? null,
    history: {
      // no cross-year commit search: /search?scope=commits is Premium, so the oldest
      // commit GitLab lets an anonymous run see is unknown rather than absent, and the
      // age card falls back to oldestRepoAt, which is not window-limited
      oldestCommitAt: null,
      oldestRepoAt: repoDates[0] ?? null,
      repoYears,
      repoYearsComplete: owned.length < 100,
    },
    coworkers: [...peers.values()]
      .sort((x, y) => y.hits - x.hits || x.login.localeCompare(y.login))
      .slice(0, 6),
    hourHistogram: act.hourHistogram,
    weekdayHistogram: act.weekdayHistogram,
    dayHistogram: act.dayHistogram,
    peakHour: act.peakHour,
    peakWeekday: act.peakWeekday,
    longestStreak: act.longestStreak,
    streakStart: act.streakStart,
    activeDays: act.activeDays,
    busiestMonth: act.busiestMonth,
    firstCommitAt: act.firstCommitAt,
    lastCommitAt: act.lastCommitAt,
    monthHistogram: act.monthHistogram,
    night: act.night,
    signals: {
      commits: act.commits,
      activeDays: act.activeDays,
      reposTouched: ranked.length,
      languages: languages.length,
      topLanguageShare: languages[0]?.share ?? 0,
      prsOpened,
      prsMerged,
      issuesOpened,
      reviewsGiven,
      starsGiven: starred.length,
      additions,
      deletions,
      peakHour: act.peakHour,
      longestStreak: act.longestStreak,
      createdThisYear: reposCreated,
      // only a token gives created_at; the field feeds no persona axis today
      accountAgeDays: identity.createdAt
        ? Math.round((Date.now() - new Date(identity.createdAt).getTime()) / 86_400_000)
        : 0,
    },
    coverage: {
      reposScanned: ranked.length,
      reposSkipped: unnamed,
      requestsUsed: client.requests,
      sampled: feedTruncated || act.commits < [...commitsPerProject.values()].reduce((s, n) => s + n, 0),
      linesKnown,
      rateLimitRemaining: client.rateRemaining,
    },
  };
}
```

Dua catatan untuk bagian yang baru saja ditulis:

- `coverage.reposSkipped` memakai hitungan project yang dorongannya terlihat di feed tapi namanya tidak pernah dibalas daftar project — tulis tepat sesudah `const ranked: RepoHit[] = …`:

```ts
  /* a push in a project the listing never named still counts in the total, but it
     cannot be shown as a repo card, so it is reported as not covered */
  const unnamed = [...commitsPerProject.keys()].filter((id) => !titles.has(id)).length;
```

dan di object `coverage`: `reposSkipped: unnamed,`.

- `history.oldestCommitAt` dibiarkan `null`: pencarian commit lintas tahun (`/search?scope=commits`) butuh Premium, jadi "commit tertua" bagi GitLab adalah **tidak diketahui**, bukan tidak ada. Kartu `age` karena itu jatuh ke `oldestRepoAt` (tanggal `created_at` project tertua, yang tidak dipotong jendela feed), dan `eventsOlderThanThreeYears` sudah ada di `gaps` untuk menjelaskan batasnya.

- [ ] **Step 8: Jalankan uji**

Run: `npx vitest run test/collectGitLab.test.ts`
Expected: 9 PASS. Kalau `peakHour` bukan 23, `TZ=UTC` dari Task 1 tidak terpakai — periksa `test.env` di `vitest.config.mts`. Kalau `stats.repos[0].commits` bukan 5, bobot `push_data.commit_count` tidak dipakai.

- [ ] **Step 9: Gate + commit**

```bash
npx tsc --noEmit && npm run lint && npm test && npm run build
git add src/lib/wrapped/collectGitLab.ts test/collectGitLab.test.ts
git commit -m "Read a GitLab year through its public activity feed"
```

---

### Task 8: Provider, `?src=`, dan pemilih sumber

**Files:**
- Create: `src/lib/wrapped/providers.ts`
- Modify: `src/components/App.tsx:10,42,55-60,65-135,194-205`
- Modify: `src/components/Start.tsx:7,38-51,113-149`
- Modify: `src/lib/i18n.ts:34-50` (`en.picker`) dan `:437-453` (`id.picker`)

**Interfaces:**
- Consumes: `collectGitHub` + `HarvestOptions` (Task 4), `collectGitLab` (Task 7), `GhClient`, `GitLabClient`, `parseHandle(input, host)` (Task 6)
- Produces: `Provider`, `PROVIDERS: Record<ProviderId, Provider>`, `resolveSource(raw): ProviderId`, `termVars(source: ProviderId): Record<string, string>`

- [ ] **Step 1: Tulis `src/lib/wrapped/providers.ts`**

```ts
import { GhClient } from "./api";
import { collectGitHub, type HarvestOptions } from "./collectGitHub";
import { collectGitLab } from "./collectGitLab";
import { GitLabClient } from "./gitlab";
import type { ProviderId, WrappedStats } from "./types";

export interface Provider {
  id: ProviderId;
  /** the word a page title uses, and the word a card uses when it has to blame somebody */
  host: string;
  /** what the deck prints on the picker and in a title: "GitHub", "GitLab" */
  label: string;
  collect: (opts: {
    year: number;
    login: string;
    onProgress?: HarvestOptions["onProgress"];
  }) => Promise<WrappedStats>;
}

/**
 * Each host owns its client because they fail differently: GitHub needs a concurrency
 * queue and a wait-out for rate limits, GitLab needs a request ceiling and a refusal
 * that stops the run. The deck above them sees one WrappedStats either way.
 */
export const PROVIDERS: Record<ProviderId, Provider> = {
  github: {
    id: "github",
    host: "github.com",
    label: "GitHub",
    collect: (o) => collectGitHub({ ...o, client: new GhClient() }),
  },
  gitlab: {
    id: "gitlab",
    host: "gitlab.com",
    label: "GitLab",
    collect: (o) => collectGitLab({ ...o, client: new GitLabClient() }),
  },
};

/** the query is user input: anything unknown is GitHub, which is what shipped */
export function resolveSource(raw: string | null | undefined): ProviderId {
  return raw === "gitlab" ? "gitlab" : "github";
}

/**
 * A merged thread is a pull request on one host and a merge request on the other.
 * Living here rather than in a card means the deck, the loader and the page title
 * cannot disagree on the spelling of the same thing.
 */
export function termVars(source: ProviderId): Record<string, string> {
  const one = source === "gitlab" ? "merge request" : "pull request";
  return { pr: one, prs: source === "gitlab" ? "merge requests" : "pull requests" };
}
```

- [ ] **Step 2: `App.tsx` membaca sumber dari query**

Impor (`App.tsx:10`) menjadi:

```ts
import { PROVIDERS, resolveSource } from "@/lib/wrapped/providers";
import type { ProviderId } from "@/lib/wrapped/types";
```

`Phase` membawa sumbernya, supaya layar error dan tombol retry tidak diam-diam kembali ke GitHub setelah orang memilih GitLab:

```ts
type Phase =
  | { s: "loading"; year: number; source: ProviderId }
  | { s: "ask"; year: number; source: ProviderId }
  | { s: "ready"; stats: WrappedStats }
  | { s: "error"; key: string; year: number; login: string | null; source: ProviderId };
```

di badan `App`, sejajar `const demo = …` (`App.tsx:55`):

```ts
  const source = resolveSource(p.get("src"));
```

`login` (`App.tsx:60`) memakai aturan nama host yang benar:

```ts
  const login = parseHandle(p.get("user") ?? "", source) ?? (p.get("user") ?? "").trim();
```

`run` menerima sumbernya (ganti tanda tangan `App.tsx:65-69` menjadi `(target: number, asDemo: boolean, handle: string, src: ProviderId, token: number)`), dan badan `try`:

```ts
      setPhase({ s: "loading", year: target, source: src });
      setProgress(null);

      if (asDemo) {
        setPhase({ s: "ready", stats: demoStats(target) });
        return;
      }
      if (!handle) {
        setPhase({ s: "ask", year: target, source: src });
        return;
      }

      try {
        const stats = await PROVIDERS[src].collect({
          year: target,
          login: handle,
          onProgress: (q) => {
            if (alive()) setProgress(q);
          },
        });
```

Setiap `setPhase` yang lain di dalam `run` (cabang repos kosong `App.tsx:91-105` dan `catch` `App.tsx:106-110`) ikut membawa `source: src`. Cabang repos kosong untuk GitLab memakai kunci yang lebih tepat:

```ts
          // an account whose feed returned nothing is either empty or unreachable,
          // and only the profile call can tell us which; say the softer thing
          key: src === "gitlab" ? "errors.denied" : "errors.empty",
          params: { login: handle },
```

(teruskan `params` seperti yang sudah dilakukan pemanggil `errors.noUser` hari ini; kalau `Phase` belum punya `params`, render error sudah menerima `login` — pakai variabel itu, jangan tambahkan field baru.)

`useEffect` yang memanggil `run` (`App.tsx:122`) mengirim `source` dan menambahkannya ke dependency array; `start` (`App.tsx:130-135`) menerima `src: ProviderId = source`.

- [ ] **Step 3: `HandleForm` dan sheet `Start.tsx`**

`goToWrap` (`App.tsx:42`) dan `HandleForm.submit` (`App.tsx:199`) mengirim sumbernya:

```ts
goToWrap(`user=${encodeURIComponent(handle)}&year=${year}${src === "gitlab" ? "&src=gitlab" : ""}`);
```

`HandleForm` dapat prop `source: ProviderId` (`App.tsx:194`), memakai `parseHandle(raw, source)` dan `t(source === "gitlab" ? "picker.handleBadGl" : "picker.handleBad")`, plus label/placeholder GitLab (`App.tsx:205`).

Di `Start.tsx`: `const [source, setSource] = useState<ProviderId>("github")`, `submit` memakai `parseHandle(handle, source)` dan `go(...)` dengan `&src=gitlab`, lalu satu fieldset radio sebelum blok tahun:

```tsx
            <fieldset className="mt-5">
              <legend className="sr-only">{t("picker.srcLabel")}</legend>
              <div className="grid grid-cols-2 gap-2.5">
                {(["github", "gitlab"] as const).map((id) => (
                  <label
                    key={id}
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-[0.9rem] transition-colors ${
                      id === source
                        ? "border-white bg-white text-[var(--wrap-ink)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] hover:border-white/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="src"
                      value={id}
                      checked={id === source}
                      onChange={() => setSource(id)}
                      className="sr-only"
                    />
                    {PROVIDERS[id].label}
                  </label>
                ))}
              </div>
              <p className="mt-2 text-[0.78125rem] leading-relaxed text-[var(--muted)]">
                {t("picker.srcNote")}
              </p>
            </fieldset>
```

Impor `PROVIDERS` dan `ProviderId` ditambahkan ke `Start.tsx:7`, dan `YearPicker` menerima `source`/`setSource` sebagai prop bila sheet itu dipakai dari `App.tsx`.

- [ ] **Step 4: Kunci picker, kedua locale**

`en.picker` (`i18n.ts:34-50`) — tambahkan di akhir blok:

```ts
      srcLabel: "Where should I read from?",
      srcNote: "One deck reads one host. A GitLab year is built from the public activity feed, so for a very busy account the numbers are a floor.",
      handleLabelGl: "GitLab username",
      handlePhGl: "e.g. gitlab.com/arielosaze",
      handleBadGl: "That is not a GitLab username or a profile link.",
```

`id.picker` (`i18n.ts:437-453`) — posisi yang sama:

```ts
      srcLabel: "Baca dari mana?",
      srcNote: "Satu deck satu host. Tahun GitLab disusun dari feed aktivitas publik, jadi untuk akun yang sangat sibuk angkanya adalah batas bawah.",
      handleLabelGl: "Username GitLab",
      handlePhGl: "misal gitlab.com/arielosaze",
      handleBadGl: "Itu bukan username GitLab atau tautan profil.",
```

- [ ] **Step 5: Gate**

```bash
npx tsc --noEmit && npm run lint && npm test && npm run build
```

Expected: hijau, `/wrap` tetap `◐`.

- [ ] **Step 6: Cek satu jalan nyata**

```bash
npm run dev
```

Buka `http://localhost:3000/wrap?user=arielosaze&src=gitlab&year=2026` dan `http://localhost:3000/wrap?user=torvalds&year=2026`. Di network tab: `/api/gl` hanya muncul ≤7 kali, tidak ada respons yang memuat `authorization`, dan `/api/gh` tidak tersentuh saat `src=gitlab`. Deck GitHub harus tetap persis seperti sebelumnya.

- [ ] **Step 7: Commit**

```bash
git add src/lib/wrapped/providers.ts src/components/App.tsx src/components/Start.tsx src/lib/i18n.ts
git commit -m "Let a deck pick which host it reads"
```

---

### Task 9: Kartu mematuhi celah, dan menyebut merge request

**Files:**
- Modify: `src/components/deck/slides.ts:13,195,343-390,475-495` dan varian `Frame` (`:34-39`)
- Modify: `src/components/deck/StoryCard.tsx:98-99` (fungsi `c`), sisip baris celah sesudah `:864`
- Modify: `src/components/Loader.tsx:73` dan props `Loader` (`:19-25`)
- Modify: `src/components/App.tsx:138` (kirim `source` ke `Loader`)
- Modify: `src/lib/wrapped/persona.ts:101-172`
- Modify: `src/lib/i18n.ts:111,227,230,239,266,369` (en) dan `518,635,638,647,674,777` (id), `deck.summary`, blok `deck.gaps` baru
- Test: `test/gapRules.test.ts`

**Interfaces:**
- Consumes: `stats.source`, `stats.gaps`, `termVars(source)` (Task 8)
- Produces: `Frame.terms: Record<string, string>`, beat `summary` dengan `gapLine: string`

- [ ] **Step 1: Tulis uji aturan celah**

`test/gapRules.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildSlides } from "@/components/deck/slides";
import { demoStats } from "@/lib/wrapped/demo";
import type { SignalGap, WrappedStats } from "@/lib/wrapped/types";

const kinds = (s: WrappedStats) => buildSlides(s, "en").map((x) => x.kind);
const withGaps = (gaps: SignalGap[]): WrappedStats => ({ ...demoStats(2026), gaps });

describe("gaps decide cards", () => {
  it("keeps every beat when nothing is missing", () => {
    expect(kinds(withGaps([]))).toEqual(kinds(demoStats(2026)));
  });

  it("drops shipping when neither merge requests nor reviews were readable", () => {
    expect(kinds(withGaps(["mergeRequests", "reviews"]))).not.toContain("shipping");
  });

  it("keeps shipping when only reviews were unreadable", () => {
    expect(kinds(withGaps(["reviews"]))).toContain("shipping");
  });

  it("drops the lines beat instead of printing zero for it", () => {
    expect(kinds(withGaps(["lines"]))).not.toContain("lines");
  });

  it("drops the taste beat when stars were not readable", () => {
    expect(kinds(withGaps(["starsGiven"]))).not.toContain("taste");
  });

  it("drops the peer beat when contributors were not readable", () => {
    expect(kinds(withGaps(["contributors"]))).not.toContain("peers");
  });

  it("names the missing signals on the closing beat", () => {
    const slides = buildSlides(withGaps(["lines", "accountCreatedAt"]), "en");
    const last = slides[slides.length - 1];
    expect(last.kind).toBe("summary");
    if (last.kind !== "summary") return;
    expect(last.gapLine).toMatch(/lines/i);
    expect(last.gapLine).toMatch(/account/i);
  });

  it("leaves the closing line empty for a host that read everything", () => {
    const slides = buildSlides(demoStats(2026), "en");
    const last = slides[slides.length - 1];
    expect(last.kind === "summary" ? last.gapLine : "x").toBe("");
  });

  it("does not cap the ladder a second time because a signal is a gap", () => {
    /* spec §8 rule 2: the ceiling already lives in levelOf as 0.5 + shared. A gap
       branch there would push a GitLab year down twice — once for the missing
       evidence, once for the label — which is how a collaborative person ends up
       called a student. So gaps move the cards, numbers move the ladder. */
    const age = (s: WrappedStats) => {
      const card = buildSlides(s, "en").find((x) => x.kind === "age");
      return card && card.kind === "age" ? [card.levelAge, card.stage] : null;
    };
    const full = withGaps([]);
    expect(age(withGaps(["mergeRequests", "reviews"]))).toEqual(age(full));
    /* and the same deck with the evidence actually absent scores no higher */
    const solo = { ...full, reviewsGiven: 0, prsMerged: 0, coworkers: [] };
    expect(age(solo)![0]).toBeLessThanOrEqual(age(full)![0]);
  });
});

describe("the word follows the host", () => {
  it("says merge request on a GitLab deck and pull request on a GitHub one", () => {
    const gl = buildSlides({ ...demoStats(2026), source: "gitlab" }, "en");
    const gh = buildSlides(demoStats(2026), "en");
    const shipGl = gl.find((s) => s.kind === "shipping");
    const shipGh = gh.find((s) => s.kind === "shipping");
    expect(shipGl?.terms.prs).toBe("merge requests");
    expect(shipGh?.terms.prs).toBe("pull requests");
  });
});
```

- [ ] **Step 2: Jalankan untuk memastikan gagal**

Run: `npx vitest run test/gapRules.test.ts`
Expected: FAIL — `gapLine` dan `terms` belum ada; `shipping`/`lines` masih didorong tanpa syarat.

- [ ] **Step 3: Terms di setiap frame**

`slides.ts:34-39` — `Frame` menjadi:

```ts
interface Frame {
  kind: Beat;
  /** gradient stops, read straight into --s-a / --s-b */
  a: string;
  b: string;
  /** the host's word for a merged thread, for copy that mentions one */
  terms: Record<string, string>;
}
```

di atas `buildSlides`, tambahkan satu impor baru sesudah `slides.ts:13` (`import type { WrappedStats } from "@/lib/wrapped/types";`). `ProviderId` tidak perlu diimpor di sini — `termVars` sudah mengetahuinya:

```ts
import { termVars } from "@/lib/wrapped/providers";
```

`termVars()` didefinisikan di Task 8 (`providers.ts`) dan tidak ditulis ulang di sini; `slides.ts` tidak boleh punya salinannya sendiri, karena judul halaman (`page.tsx`) dan loader butuh fungsi yang sama.

Lalu tambahkan `terms,` ke **setiap** `out.push({ kind: … })` di `buildSlides`. Sudah terverifikasi ada 17 dorongan dan semuanya berada di dalam `buildSlides`: `slides.ts:203, 213, 227, 241, 254, 276, 290, 303, 328, 343, 355, 370, 381, 395, 427, 464, 475` (yang di `:569` bukan slide — itu `yearTicks` mendorong angka tahun). Deklarasikan sekali di awal fungsi, sesudah `const out: Slide[] = [];` (`slides.ts:198`):

```ts
  const terms = termVars(stats.source);
```

Tidak ada beat yang dibentuk lewat helper perantara, jadi daftar 17 itu whole truth-nya; TypeScript yang menangkap kalau ada satu yang tertinggal, karena `terms` wajib di `Frame`. (Variabel `home` di `slides.ts:199` adalah repo teratas, bukan nama beat — jangan tertukar.)

`StoryCard.tsx:98-99` menjadi:

```ts
  const c = (field: string, vars?: Record<string, string | number>) =>
    t(`deck.${COPY[slide.kind]}.${field}`, { ...slide.terms, ...vars });
```

- [ ] **Step 4: Gerbang kartu**

Di `buildSlides`, sesudah `const terms = termVars(stats.source);`:

```ts
  const gap = (g: SignalGap) => stats.gaps.includes(g);
  /* A gap is not a zero. Printing 0 for something that was never readable tells a
     person they did not do the thing, and that is a claim about their life rather
     than about an API. */
  const socialKnown = !gap("mergeRequests") || !gap("reviews");
```

`slides.ts:13` menjadi `import type { SignalGap, WrappedStats } from "@/lib/wrapped/types";` — hanya `SignalGap` yang bertambah, karena `ProviderId` tidak dipakai langsung di file ini.

Ganti dua dorongan tanpa syarat (`slides.ts:343-364`) dengan:

```ts
  if (!gap("lines")) {
    out.push({
      terms,
      kind: "lines",
      a: "#7c3aed",
      b: "#e935c1",
      add: stats.additions,
      del: stats.deletions,
      cleaner:
        stats.additions !== null &&
        stats.deletions !== null &&
        stats.deletions > stats.additions,
    });
  }

  if (socialKnown) {
    out.push({
      terms,
      kind: "shipping",
      a: "#22d3ee",
      b: "#2040c8",
      opened: stats.prsOpened,
      merged: stats.prsMerged,
      issues: stats.issuesOpened,
      reviews: stats.reviewsGiven,
      mergeRate: stats.prsOpened ? Math.round((stats.prsMerged / stats.prsOpened) * 100) : 0,
    });
  }
```

dan dua gerbang berikutnya (`slides.ts:369` dan `:380`):

```ts
  if (stats.coworkers.length && !gap("contributors")) {
```
```ts
  if ((stats.starsGiven > 0 || stats.starsOnOwned > 0) && !gap("starsGiven")) {
```

`peers` dan `taste` juga mengirim `terms` (sudah tercakup Step 3).

**Yang sengaja tidak disentuh:** `levelOf()` (`slides.ts:610-623`) tidak dapat cabang `source` maupun cabang `gaps`. Sudah terverifikasi hari ini fungsinya hanya membaca `stats.commits`, `reposTouched`, `activeDays`, `reviewsGiven`, `prsMerged`, `coworkers.length` — tidak ada pengecualian per host yang perlu dihapus, jadi spec §8 aturan 2 sudah terpenuhi oleh keadaan sekarang. Plafon `Math.min(1, 0.5 + shared)` di `slides.ts:619` yang membuat tahun tanpa bukti kolaborasi mentok di separuh bawah tangga; untuk GitLab ia berlaku dari angka yang memang terbaca (feed events), dan kalau feed suatu hari berhenti memuat aksi MergeRequest, `gaps` menyalakannya lewat jalur yang sama.

**Bahaya penamaan yang harus dijaga:** beat `age` sudah punya field bernama `source` (`slides.ts:440`, isinya `"commit" | "repo"` dari `codingStart`, dipakai `AGE_SPAN[slide.source]` di `StoryCard.tsx:588`). Itu bukan penyedia data. Jangan pernah membaca `slide.source` untuk tahu host — pakai `stats.source`, dan jangan menambahkan field `source` baru di varian slide mana pun.

- [ ] **Step 5: Baris celah di kartu penutup**

Varian `summary` (`slides.ts:171-188`) bertambah:

```ts
      /** one line about what the host could not show; "" when it showed everything */
      gapLine: string;
```

di push penutup (`slides.ts:475-495`, `t` lokal buildSlides sudah ada di `slides.ts:195-196`):

```ts
      gapLine: stats.gaps.length
        ? t("deck.summary.gaps", { list: stats.gaps.map((g) => t(`deck.gaps.${g}`)).join(", ") })
        : "",
```

Blok `deck.summary` di kedua locale dapat kunci baru (`en` di blok `deck.summary`, `id` di blok `deck.summary` paruh id):

```ts
      // en
      gaps: "Not shown here because it could not be read: {list}.",
      // id
      gaps: "Tidak muncul karena tidak bisa dibaca: {list}.",
```

Di `StoryCard.tsx`, sisipkan sebagai `<Layer>` baru **di antara** layer chips (menutup di `:864`) dan layer penutup `closing` (`:866`), supaya ia ikut antrean muncul dan tidak menumpuk di bawah caption `Logo`:

```tsx
      {slide.gapLine ? (
        <Layer d={16} className="mt-5">
          <p className="max-w-[42ch] text-[0.72rem] leading-relaxed opacity-55">
            {slide.gapLine}
          </p>
        </Layer>
      ) : null}
```

- [ ] **Step 6: Blok `deck.gaps` baru, kedua locale**

Tambahkan sebagai sub-blok di dalam `deck` (`deck` adalah tempat kartu mengambil copy, dan `lookup()` menelusuri path bertitik — karena itu kuncinya `deck.gaps.lines`, dipakai Step 5 sebagai `t(\`deck.gaps.${g}\`)`).

Sudah terverifikasi: blok `deck` paruh en menutup `units` di `i18n.ts:408-414` lalu `deck` di `:415`; paruh id `units` di `:816-822` lalu `deck` di `:823`. Selipkan `gaps` **setelah** kurung tutup `units` di masing-masing paruh, jadi jadi entri terakhir `deck`.

`en`, sesudah `i18n.ts:414`:

```ts
      gaps: {
        reviews: "reviews",
        mergeRequests: "merge requests",
        starsGiven: "stars",
        followers: "followers",
        avatar: "avatar",
        accountCreatedAt: "the account's birthday",
        lines: "added and removed lines",
        languages: "languages",
        contributors: "collaborators",
        eventsOlderThanThreeYears: "anything older than three years",
      },
```

`id`, sesudah `i18n.ts:822` (masih di dalam blok `deck` paruh id):

```ts
      gaps: {
        reviews: "review",
        mergeRequests: "merge request",
        starsGiven: "star",
        followers: "follower",
        avatar: "avatar",
        accountCreatedAt: "tanggal lahir akun",
        lines: "baris tambah dan hapus",
        languages: "bahasa",
        contributors: "rekan",
        eventsOlderThanThreeYears: "apa pun yang lebih tua dari tiga tahun",
      },
```

- [ ] **Step 7: Enam string yang menyebut pull request memakai placeholder**

Ganti nilai string (bukan kuncinya), en:

| # | kunci | baru |
|---|---|---|
| 111 | `loading.phases.social` | `"Stars, {prs}, reviews"` |
| 227 | `deck.shipping.unit` | `"{prs}"` |
| 230 | `deck.shipping.quiet` | `"You worked mostly outside {prs} this year."` |
| 239 | `deck.peers.viaPr` | `"same {pr}"` |
| 266 | `deck.age.noteExtra` | `", with {reviews} reviews and {merged} merged {prs}"` |
| 369 | `deck.persona.why` | `"{merged} of {opened} {prs} reached a merge, a {mergeRate}% close rate."` |

id, posisi yang sama. Bahasa Indonesia tidak menandakan jamak, jadi paruh id memakai `{pr}` (bentuk tunggal), bukan `{prs}` — kalau tidak, "merge requests" masuk ke kalimat Indonesia dan bunyinya jadi terjemahan mesin:

| # | kunci | baru |
|---|---|---|
| 518 | `loading.phases.social` | `"Star, {pr}, review"` |
| 635 | `deck.shipping.unit` | `"{pr}"` |
| 638 | `deck.shipping.quiet` | `"Tahun ini kamu lebih banyak kerja di luar {pr}."` |
| 647 | `deck.peers.viaPr` | `"satu {pr}"` |
| 674 | `deck.age.noteExtra` | `", dengan {reviews} review dan {merged} {pr} ke-merge"` |
| 777 | `deck.persona.why` | `"{merged} dari {opened} {pr} tembus merge, tingkat penyelesaiannya {mergeRate}%."` |

`deck.age.noteExtra` tidak butuh gerbang `gaps` tambahan: `StoryCard.tsx:579-582` sudah mengisi `extra` hanya kalau `slide.reviews > 0 || slide.merged > 0`, jadi tahun yang review-nya tidak terbaca tetap tidak mencetak nol. Yang berubah di string itu hanya katanya.

Loader tidak memanggil kunci itu secara langsung: `Loader.tsx:73` merender `t(\`loading.phases.${step}\`)` di dalam `STEPS.map` (`Loader.tsx:10-17`, `:50`). Karena stringnya kini memuat `{pr}`/`{prs}`, satu-satunya perubahan yang dibutuhkan adalah mengirim terms sebagai vars pada panggilan dinamis itu — `t()` mengabaikan placeholder yang tidak ada di string, jadi baris lain tidak terpengaruh:

```tsx
{t(`loading.phases.${step}`, termVars(source))}
```

`source` menjadi prop baru `Loader` (`source: ProviderId`, impor `termVars` dari `@/lib/wrapped/providers`), dan satu-satunya tempat `Loader` dirender (`App.tsx:138`) mengirim `source={phase.source}` — `phase` sudah membawanya dari Task 8, jadi tidak ada state baru. Urutan file: Task 8 sudah mengisi `source` di tiap `Phase` sebelum langkah ini berjalan.

Tidak ada blok `deck.terms` baru di kamus: `termVars()` di Task 8 adalah satu-satunya tempat kata itu hidup, sehingga kartu, loader, dan judul tidak bisa berbeda ejaan.

- [ ] **Step 8: Persona menormalkan ulang sumbu yang celah**

Ganti isi `raw` di `persona.ts:101-172` dengan versi `mix()` — bobot tiap persona tetap berjumlah 1, sehingga hasil GitHub tidak bergeser saat `gaps` kosong:

```ts
  const gaps = stats.gaps;
  const raw: Record<PersonaId, { score: number; evidence: ScoredPersona["evidence"] }> = {
    fullstack: {
      score: hasFront && hasBack ? 0.55 + spread * 0.45 : spread * 0.2,
      evidence: [
        { key: "languages", value: names.slice(0, 3).join(", ") || "—" },
        { key: "topShare", value: Math.round(s.topLanguageShare * 100) },
      ],
    },
    "night-owl": {
      score: clamp01((nightShare - 0.18) * 3) * (NIGHT_HOURS.has(s.peakHour) ? 1 : 0.55),
      evidence: [
        { key: "peakHour", value: s.peakHour },
        { key: "nightShare", value: Math.round(nightShare * 100) },
      ],
    },
    shipper: {
      score: mix(
        [
          { w: 0.6, v: clamp01(mergeRate), gap: "mergeRequests" },
          { w: 0.25, v: clamp01(s.prsMerged / 40), gap: "mergeRequests" },
          { w: 0.15, v: clamp01(s.prsMerged / 60), gap: "mergeRequests" },
        ],
        gaps,
      ),
      evidence: [
        { key: "merged", value: s.prsMerged },
        { key: "mergeRate", value: Math.round(mergeRate * 100) },
      ],
    },
    architect: {
      score: mix(
        [
          { w: 0.6, v: clamp01((s.topLanguageShare - 0.45) * 2.4), gap: "languages" },
          { w: 0.4, v: clamp01((4 - s.reposTouched) / 4), gap: null },
        ],
        gaps,
      ),
      evidence: [
        { key: "topShare", value: Math.round(s.topLanguageShare * 100) },
        { key: "repos", value: s.reposTouched },
      ],
    },
    maintainer: {
      score: mix(
        [
          { w: 0.55, v: clamp01(reviewRatio * 4), gap: "reviews" },
          { w: 0.3, v: clamp01((cleanupRatio - 0.35) * 3), gap: "lines" },
          { w: 0.15, v: clamp01(s.issuesOpened / 30), gap: null },
        ],
        gaps,
      ),
      evidence: [
        { key: "reviews", value: s.reviewsGiven },
        { key: "deletions", value: s.deletions },
      ],
    },
    explorer: {
      score: mix(
        [
          { w: 0.5, v: clamp01(s.reposTouched / 25), gap: null },
          { w: 0.3, v: clamp01(names.length / 7), gap: "languages" },
          { w: 0.2, v: clamp01(s.createdThisYear / 10), gap: null },
        ],
        gaps,
      ),
      evidence: [
        { key: "repos", value: s.reposTouched },
        { key: "created", value: s.createdThisYear },
      ],
    },
    grinder: {
      score:
        clamp01(s.longestStreak / 45) * 0.55 +
        clamp01(s.activeDays / 200) * 0.3 +
        clamp01(commitsPerDay / 8) * 0.15,
      evidence: [
        { key: "streak", value: s.longestStreak },
        { key: "activeDays", value: s.activeDays },
      ],
    },
    collector: {
      score: mix(
        [
          { w: 0.7, v: clamp01((starRatio - 0.15) * 2), gap: "starsGiven" },
          { w: 0.3, v: clamp01(s.starsGiven / 120), gap: "starsGiven" },
        ],
        gaps,
      ),
      evidence: [
        { key: "stars", value: s.starsGiven },
        { key: "commits", value: s.commits },
      ],
    },
  };
```

dan helper di atasnya (`stats` sudah merupakan parameter `scorePersonas`):

```ts
interface Part {
  w: number;
  v: number;
  /**
   * When the host could not read this signal the part leaves the mix and the rest is
   * divided by what is left, so a person whose social graph was never visible is not
   * pushed into "grinder" for the want of the other evidence.
   */
  gap: SignalGap | null;
}

function mix(parts: Part[], gaps: SignalGap[]): number {
  const kept = parts.filter((p) => p.gap === null || !gaps.includes(p.gap));
  const total = kept.reduce((s, p) => s + p.w, 0);
  if (!total) return 0;
  return kept.reduce((s, p) => s + p.w * p.v, 0) / total;
}
```

`fullstack` dan `night-owl` dibiarkan apa adanya: `fullstack` sudah nol ketika bahasa tidak terbaca (`names` kosong → `hasFront`/`hasBack` false, `spread` 0), dan `night-owl` hanya membaca jam yang pasti terbaca.

- [ ] **Step 9: Jalankan semua uji**

Run: `npm test`
Expected: hijau, termasuk golden `collectGitHub` — `gaps: []` membuat `mix()` identik dengan penjumlahan lama, jadi angka GitHub tidak boleh berubah.

- [ ] **Step 10: Gate + commit**

```bash
npx tsc --noEmit && npm run lint && npm test && npm run build
git add src/components/deck/slides.ts src/components/deck/StoryCard.tsx src/lib/wrapped/persona.ts src/lib/i18n.ts src/components/Loader.tsx src/components/App.tsx test/gapRules.test.ts
git commit -m "Let an unreadable signal take its card with it"
```

---

### Task 10: Judul, tautan, dan preview menyebut host yang benar

**Files:**
- Modify: `src/app/wrap/page.tsx:8,23-60`
- Modify: `src/app/wrap/og/route.ts:12-25`

**Interfaces:**
- Consumes: `PROVIDERS`, `resolveSource` (Task 8)
- Produces: metadata `/wrap` host-aware; origin dari request, bukan konstanta yang menunjuk deployment lain

- [ ] **Step 1: Buang konstanta host yang salah**

`page.tsx:8` adalah `const BASE = "https://githubwrap.vercel.app"` — situs itu menjalankan aplikasi yang lebih tua dan berbeda, jadi `canonical`, `og:image` dan `og:url` produksi hari ini menunjuk deployment yang tidak punya `/wrap/og`. Hapus konstanta itu, tambah di atas `generateMetadata`:

```ts
/** the domain that served this request, so a preview never points at another app */
async function origin(): Promise<string> {
  const { headers } = await import("next/headers");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return host ? `https://${host}` : "";
}
```

di dalam `generateMetadata`, sesudah `const params = await searchParams;` (`page.tsx:24`):

```ts
  const base = await origin();
```

dan ganti keempat pemakaian `${BASE}` (baris 36, 40, 50, 55) dengan `${base}`.

- [ ] **Step 2: Host masuk ke judul, deskripsi, dan OG**

Sesudah `login` berhasil diparsing (`page.tsx:26-35`):

```ts
  const source = resolveSource(Array.isArray(params.src) ? params.src[0] : params.src);
  const label = PROVIDERS[source].label;
  const suffix = source === "gitlab" ? "&src=gitlab" : "";
  const image = `${base}/wrap/og?user=${encodeURIComponent(login)}&year=${shown}${suffix}`;
```

Ganti judul dan deskripsi yang sekarang menyebut GitHub secara hardcoded:

```ts
    title: `${login}'s ${shown} on ${label}, in seventeen cards`,
    description: `Commits, languages, the streak, the late nights and the verdict — read from ${login}'s public ${label} year.`,
```

dan URL sharing:

```ts
      url: `${base}/wrap?user=${encodeURIComponent(login)}&year=${shown}${suffix}`,
```

`/wrap/og` (`og/route.ts:12-25`) menerima `src` dan memakainya untuk kicker:

```ts
  const label = req.nextUrl.searchParams.get("src") === "gitlab" ? "GitLab" : "GitHub";
```

```ts
  const image = ogImage({
    kicker: `${shown} on ${label}`,
```

- [ ] **Step 3: Pastikan `/wrap` tetap prerender**

```bash
npm run build 2>&1 | grep "/wrap"
```

Expected: `◐ /wrap` dan `ƒ /wrap/og`. Kalau `/wrap` menjadi `λ`, `await origin()` membaca header di luar Suspense — pindahkan pemanggilan hanya ke dalam `generateMetadata` (bukan ke badan page) dan biarkan marker `<Suspense><Runtime/></Suspense>` (`page.tsx:77-88`) apa adanya.

- [ ] **Step 4: Gate + commit**

```bash
npx tsc --noEmit && npm run lint && npm test && npm run build
git add src/app/wrap/page.tsx src/app/wrap/og/route.ts
git commit -m "Point the shared link and its preview at the host it read"
```

---

### Task 11: Deck GitLab terbaca jujur di layar

**Files:**
- Modify: `src/components/deck/slides.ts:43-50,171-176,213-222,475-490`
- Modify: `src/components/deck/StoryCard.tsx:173-179` (kartu commits), `:810-816` (avatar kartu penutup)
- Modify: `src/lib/i18n.ts` (blok `deck.commits`, kedua locale)

**Interfaces:**
- Consumes: `stats.coverage.sampled`, `stats.identity.avatarUrl`, `stats.source`, `PROVIDERS[…].label`
- Produces: beat `commits` dengan `partial: boolean` dan `host: string`; beat `summary` dengan `initial: string`

- [ ] **Step 1: Beat commits membawa flag batas bawah**

Varian `commits` (`slides.ts:43-50`) bertambah:

```ts
      /** true when the host could only show a window of the year */
      partial: boolean;
      host: string;
```

di push beat `commits` (`slides.ts:213-222`):

```ts
    partial: stats.coverage.sampled,
    host: PROVIDERS[stats.source].label,
```

(`slides.ts` perlu `import { PROVIDERS } from "@/lib/wrapped/providers";`.)

- [ ] **Step 2: Kartu commits menuliskannya**

Kartu commits dirender lewat `<BigNumber>` (`StoryCard.tsx:156-181`), bukan blok `case`. Slot `after` sudah memuat satu paragraf (`perDay`) di dalam `<Layer d={6}>` (`StoryCard.tsx:173-179`) — taruh kalimat batas bawah di paragraf kedua layer yang sama supaya animasinya ikut:

```tsx
            after={
              <Layer d={6}>
                <p className="mt-5 max-w-[36ch] text-[0.85rem] leading-relaxed opacity-70">
                  {c("perDay", { n: num(slide.perDay) })}
                </p>
                {slide.partial ? (
                  <p className="mt-2 max-w-[36ch] text-[0.78rem] leading-relaxed opacity-55">
                    {c("partial", { host: slide.host })}
                  </p>
                ) : null}
              </Layer>
            }
```

Ganti seluruh prop `after` yang ada dengan blok di atas; `num` dan `c` sudah di scope.

`en.deck.commits`:

```ts
      partial: "{host} hands back its most recent activity, so on a busy account this is a floor, not the total.",
```

`id.deck.commits`:

```ts
      partial: "{host} cuma mengembalikan aktivitas terbaru, jadi untuk akun yang sibuk angka ini batas bawah, bukan total.",
```

- [ ] **Step 3: Avatar cadangan di kartu penutup**

Yang memakai avatar bukan kartu intro — kartu **penutup**. Beat `summary` mengirim `avatar: stats.identity.avatarUrl` (`slides.ts:483`) dan `StoryCard.tsx:810-816` merendernya sebagai `<img>` polos (sengaja, `next/image` merusak src untuk html-to-image). `Identity.avatarUrl` bertipe `string` (`types.ts:6`) dan kolektor GitLab boleh mengisi `""` kalau `avatar_url` tidak dibalas, jadi `<img>` tanpa src itulah yang muncul: bulat kosong ber-ring, persis kegagalan yang dilarang spec §8 aturan 1.

`slides.ts:175` — varian `summary` menjadi:

```ts
      avatar: string;
      /** uppercase initial, for the host that does not hand back a picture */
      initial: string;
```

di push beat `summary` (`slides.ts:475-483`), sesudah `avatar,`:

```ts
    initial: (stats.identity.name ?? stats.identity.login).trim().charAt(0).toUpperCase() || "?",
```

dan `StoryCard.tsx:810-816` menjadi:

```tsx
          {slide.avatar ? (
            /* plain img on purpose: next/image rewrites the src, which html-to-image cannot re-fetch cross-origin */
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={slide.avatar}
              alt=""
              width={52}
              height={52}
              className="h-13 w-13 shrink-0 rounded-full bg-white/20 object-cover ring-2 ring-white/60"
            />
          ) : (
            <span className="display grid h-13 w-13 shrink-0 place-items-center rounded-full bg-white/20 text-[1.35rem] ring-2 ring-white/60">
              {slide.initial}
            </span>
          )}
```

Kartu intro (`slides.ts:204-211`) tidak mengubah apa pun: ia tidak pernah menampilkan avatar, jadi klaim spec §8 bahwa intro GitLab hidup dari "avatar + nama" dibuktikan di kartu penutup, dan intro GitLab tetap terisi dari `name ?? ""` yang sudah ada. Kalau nanti avatar pindah ke intro, `initial` sudah tersedia di sana dengan cara yang sama.

- [ ] **Step 4: Bukti di layar, bukan di HTML server**

Deck tidak bisa dibuktikan dari HTML server-side — kartu datang dari hydrate. Jalankan `npm run dev` dan buka panel Browser pada percakapan ini, lalu:

- `http://localhost:3000/wrap?demo=1` — scroll sampai kartu commits, lines, shipping, penutup. Expected: tidak ada perubahan apa pun dibanding hari ini (tidak ada pil partial, tidak ada baris gaps).
- `http://localhost:3000/wrap?user=<akun gitlab nyata>&src=gitlab&year=2026` — expected: kartu bahasa dan garis **tidak ada**, kartu MR/review ada dan angkanya bukan nol, penutup menyebut bahasa/garis/umur akun di baris gaps, kartu commits membawa teks "batas bawah".
- `?user=<akun yang tidak ada>&src=gitlab` — expected: layar `errors.noUser`.

Catat setiap ketidaksesuaian di report task; jangan tambahkan kartu baru untuk menutupinya.

- [ ] **Step 5: Gate + commit**

```bash
npx tsc --noEmit && npm run lint && npm test && npm run build
git add src/components/deck/slides.ts src/components/deck/StoryCard.tsx src/lib/i18n.ts
git commit -m "Tell the reader when the host could only see part of the year"
```

---

### Task 12: Probe ulang, verifikasi, terbitkan

**Files:**
- Create: `docs/superpowers/plans/2026-12-18-gitlab-probe.md`
- Modify: `docs/superpowers/specs/2026-12-04-gitlab-source-design.md` (§4/§8/§10 disesuaikan kalau hasil probe berbeda dari asumsi)

- [ ] **Step 1: Jalankan probe dan tulis hasilnya**

```bash
mkdir -p docs/superpowers/plans
curl -s -H "Accept: application/json" "https://gitlab.com/api/v4/users?username=arielosaze" > /tmp/gp-profile.json
curl -s -D /tmp/gp-head.txt "https://gitlab.com/api/v4/users/arielosaze/events?per_page=100&page=1" > /tmp/gp-events.json
grep -i "x-next-page\|x-ratelimit\|x-total-pages" /tmp/gp-head.txt
node -e 'const a=JSON.parse(require("fs").readFileSync("/tmp/gp-events.json","utf8"));const m=new Map();for(const e of a){const k=(e.action||"")+"|"+(e.target_type||"");m.set(k,(m.get(k)||0)+1)}console.log([...m.entries()].map(([k,n])=>k+" "+n).join("\n"));console.log("events",a.length);const p=a.find(e=>e.push_data);console.log("push_data",JSON.stringify(p&&p.push_data));'
curl -s -H "Accept: application/json" "https://gitlab.com/api/v4/users/1/projects?per_page=3" | head -c 600
```

Tulis ke `docs/superpowers/plans/2026-12-18-gitlab-probe.md`, satu bagian per pertanyaan spec §10:

1. daftar `action|target_type` yang benar-benar muncul (membandingkan dengan pencocokan string di Task 7 Step 5)
2. apakah `push_data.commit_count` terisi, dan apakah waktu event adalah waktu aksi dalam UTC
3. apakah item `GET /users/:id/projects` memuat `created_at` anonim
4. apakah `approved MergeRequest` muncul untuk reviewer yang bukan author (cek project milik orang lain)
5. berapa halaman yang dibutuhkan akun tersibuk, dan apakah `starred_projects` membalas daftar penuh

- [ ] **Step 2: Sesuaikan kode pada temuan, bukan sebaliknya**

Untuk tiap jawaban yang berbeda dari asumsi: perbaiki pencocokan string di `collectGitLab.ts`, tambah satu fixture uji dengan bentuk payload asli, dan perbarui spec §4/§8 pada commit yang sama. Kalau `created_at` project ternyata ada di mode anonim, `history.oldestRepoAt` sudah terisi (Task 7 Step 7) dan tidak ada yang perlu diubah; kalau tidak ada, `gaps` harus ikut memuat `accountCreatedAt` — sudah begitu hari ini.

- [ ] **Step 3: Ukur biaya satu jalan anonim**

```bash
npm run dev
```

Buka `http://localhost:3000/wrap?user=arielosaze&src=gitlab&year=2026`, buka network tab, hitung permintaan `/api/gl`. Expected: **≤ 7** dan tidak ada `/api/gh`. Kalau lebih dari 7, kecilkan `maxPages` anonim di Task 7 Step 4 sampai masuk, dan tulis angkanya di laporan probe.

- [ ] **Step 4: Uji jalur bertoken sekali, tanpa menyimpan token di mana pun**

Minta Ariel menaruh `GITLAB_TOKEN` di `.env.local` (file itu sudah di-gitignore; jangan pernah menuliskannya ke log, commit, komentar, atau variabel REPL). Lalu:

```bash
npm run dev
```

Buka deck GitLab yang sama. Expected: `x-ratelimit-remaining` pada respons `/api/gl` di ribuan, kartu bahasa dan garis ikut muncul, `gaps` tidak memuat `lines`/`languages`, dan permintaan kedua untuk username yang sama dilayan dari cache (tidak ada panggilan upstream baru di network log server).

- [ ] **Step 5: Gate penuh**

```bash
npx tsc --noEmit && npm run lint && npm test && npm run build
git status --short
```

Expected: hijau, tree bersih, `◐ /wrap`.

- [ ] **Step 6: Terbitkan dan buktikan**

```bash
git push origin main
git ls-remote origin refs/heads/main
```

Setelah build Vercel selesai (menit):

```bash
curl -s "https://githubwrapped.xinet.id/wrap?user=arielosaze&year=2026&src=gitlab" | grep -o -m1 "<title>[^<]*"
curl -s "https://githubwrapped.xinet.id/wrap?user=torvalds&year=2026" | grep -o -m1 "<title>[^<]*"
curl -sI "https://githubwrapped.xinet.id/wrap/og?user=arielosaze&year=2026&src=gitlab" | head -3
```

Expected: judul pertama memuat "on GitLab", judul kedua tetap "on GitHub", OG membalas `200` dengan `content-type: image/*`. Push ke `main` menerbitkan produksi, jadi langkah ini adalah tindakan yang terlihat publik — konfirmasi Ariel sudah diberikan lewat "gas aja sesuain deploy".

- [ ] **Step 7: Commit dokumen**

```bash
git add docs/superpowers/plans/2026-12-18-gitlab-probe.md docs/superpowers/specs/2026-12-04-gitlab-source-design.md
git commit -m "Record what GitLab actually answers without a token"
git push origin main
```

---

## Verifikasi selesai (spec §11)

- [ ] `npm run build` hijau, `/wrap` tetap `◐`, `tsc --noEmit` dan lint bersih, `npm test` hijau.
- [ ] Deck GitHub menghasilkan kartu yang sama persis (`test/__golden__/github-deck.json` tidak berubah).
- [ ] `?src=gitlab` menghasilkan kartu sesuai tabel §8, dengan dan tanpa token, tanpa angka untuk sinyal yang gapped.
- [ ] Satu jalan anonim ≤ 7 panggilan (`test/collectGitLab.test.ts`), dan dua visitor berurutan untuk endpoint yang sama tidak memanggil GitLab dua kali (`test/glProxy.test.ts` + Step 4 Task 12).
- [ ] Akses anonim ditutup → `errors.gitlabClosed` dengan penjelasan, bukan deck kosong atau angka nol.
- [ ] Judul, tautan, `og:image` menyebut host yang benar dan BASE tidak lagi menunjuk deployment lain.
- [ ] Copy dua bahasa lengkap, `_Parity` hijau.
