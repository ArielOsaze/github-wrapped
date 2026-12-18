# GitLab sebagai sumber data kedua — desain

Tanggal: 2026-12-04 · Direvisi: 2026-12-18 · Status: menunggu review · Approver: Ariel

## 0. Catatan revisi

Versi pertama spec ini dibangun dari dokumentasi resmi GitLab. Sebelum implementasi, bentuk respons diuji langsung ke gitlab.com dengan panggilan tanpa login (2026-12-18). Hasilnya membalik beberapa asumsi §4 — bukan ke arah yang lebih sulit, kecuali satu: kuota anonim.

Yang berubah:

- Kartu "membuka MR / merge / review" **tidak gugur**. Feed events anonim sudah memuat aksi `opened MergeRequest`, `accepted MergeRequest`, `approved MergeRequest`, dan komentar diff.
- Plafon tangga pada kartu level **dihapus untuk GitLab**: bukti kolaborasi terbaca, jadi kartu level memakai model yang sama seperti GitHub.
- Avatar dan nama **tersedia anonim** lewat `GET /users?username=`. Yang tetap tidak tersedia anonim: tanggal akun dibuat, bio, jumlah follower.
- Statistik garis **tidak lagi satu panggilan per commit**: `GET /projects/:id/repository/commits?with_stats=true` sudah memuat `additions`/`deletions` di dalam list.
- Bahasa, project milik dia, project yang dibintangi, dan project yang ia kontribusikan **ternyata bisa dibaca anonim**.
- Kuota anonim **60 req/jam per IP**, lebih ketat daripada angka yang saya tulis sebelumnya. Ini yang membuat token jadi syarat produksi (§7).
- Perilaku anonim ini **tidak ada di dokumentasi** — dokumentasi justru menyebut endpoint events butuh token. Jalur GitLab karena itu dirancang best-effort: kalau suatu hari GitLab menutupnya, deck gagal dengan penjelasan, bukan dengan angka kosong.

Angka di §4 dan §5.3 berasal dari probe itu, bukan dari dokumen. Suite probe diulang saat implementasi (§10).

## 1. Tujuan

Deck "GitHub Wrapped" bisa membaca tahun seorang developer dari **gitlab.com**, bukan hanya GitHub, tanpa mengubah pengalaman memakainya: visitor tetap cuma mengetik username, tanpa login, tanpa token miliknya sendiri.

## 2. Non-tujuan

- Tidak menggabungkan aktivitas GitHub dan GitLab milik orang yang sama menjadi satu deck. Satu deck = satu host.
- Tidak mendukung instance GitLab sendiri (self-managed) pada fase ini. Client tetap menerima `baseUrl` sebagai parameter supaya pembukaan host baru tidak perlu bongkar.
- Tidak menambah alur OAuth per visitor.
- Tidak mengubah nama brand, domain, atau judul produksi. Produk tetap "GitHub Wrapped"; GitLab adalah kemampuan tambahan.
- Tidak menyimpan hasil panen lintas deployment. Cache fase ini cuma per proses (§7), bukan infrastruktur baru.

## 3. Keputusan yang sudah diambil dan alasannya

| Keputusan | Alasan |
|---|---|
| Jahit di lapis panen (bukan interface klien abstrak, bukan fork rute) | `WrappedStats` sudah menjadi kontrak yang dibaca 17 kartu. Yang bisa dipakai ulang adalah **turunan datanya**, bukan HTTP-nya. |
| Token di sisi server, visitor tetap tanpa login | Satu-satunya cara mempertahankan janji produk ("tinggal ketik username"). Token visitor lain tidak membuka data si empunya akun, jadi "opsi token" hanya berarti token operator. |
| Token operator = syarat produksi; anonim = jalur best-effort | Kuota anonim 60 req/jam per IP dan IP-nya dipakai bersama semua visitor, jadi tanpa token deck ini mati dalam beberapa pembacaan. Dengan token: 5.000/jam dan bisa diduga. |
| Kartu sosial GitLab ikut hidup, tanpa plafon level | Probe membuktikan jumlah MR dan review terbaca anonim. Menutup tangga atas untuk pembacaan yang buktinya ada akan menuduh orang kolaboratif sebagai mahasiswa. |
| `gitlab.com` saja | Mencegah visitor menyuruh server memanggil alamat sembarang, dan instance perusahaan sering mematikan endpoint events — deck akan kosong tanpa sebab yang bisa dijelaskan ke pembaca. |
| Kartu tanpa data dibuang, tidak diisi nol | Sudah menjadi aturan deck. Nol yang berarti "tidak terlihat" adalah kebohongan berseragam. |
| Nama produk tetap | Yang berubah hanya label per sumber, bukan brand. |

## 4. Batas yang API GitLab tarik (probe live tanpa token, 2026-12-18)

Yang **berhasil 200 tanpa login**:

- `GET /users?username=:username` — `id`, `username`, `name`, `public_email`, `avatar_url`, `web_url`. Tanpa `created_at`, tanpa bio, tanpa follower.
- `GET /users/:username/events` — tulang punggung deck. Satu akun teruji mengembalikan 992 event, mencakup `pushed to` dengan `push_data.commit_count`, `created/joined Project`, `opened`/`accepted MergeRequest`, `approved MergeRequest`, `commented on`/`DiffNote`.
- `GET /users/:id/projects`, `/users/:id/contributed_projects`, `/users/:id/starred_projects`.
- `GET /projects/:id/languages`.
- `GET /projects/:id/repository/commits?with_stats=true` — `additions`/`deletions` ikut di objek list.
- `GET /projects/:id/merge_requests?author_id=` dan `/merge_requests/:iid/approvals`.

Semua endpoint di atas **boleh** dipanggil tanpa login; yang membatasi jalur anonim adalah jumlahnya, bukan izinnya (§7).

Yang **gagal tanpa login** (401/403/null): `GET /users/:id` (per id), `/users/:id/followers`, endpoint catatan/komentar bebas, GraphQL, `/search?scope=commits` (butuh Premium), `/merge_requests` global.

Aturan main yang tetap berlaku:

- **`429` di GitLab bukan kuota habis** dalam arti GitHub. Ia berarti "tidak login / tidak berhak" atau "IP ini sudah melewati batas anonim". Dua-duanya: jangan tunggu-dan-ulang, degradasi.
- **Kuota anonim 60 req/jam per IP**; dengan token operator 5.000/jam (Free tier, rata berkelanjutan).
- **Events lama dari 3 tahun dihapus** — tidak ada angka commit kumulatif sebelum batas itu, dan itu celah, bukan nol.
- **Tidak ada angka commit kumulatif per user**; jumlah commit direkonstruksi dari `push_data` per event.
- Username → profil lengkap (`created_at`) butuh token; tanpa token hanya `avatar_url`/`name` yang bisa dijamin.

Risiko yang harus ditulis di tempat terbuka: daftar 200 di atas adalah perilaku produksi hari ini, bukan kontrak publik. GitLab bisa memindahkannya ke 401 dengan satu deploy, tanpa changelog.

## 5. Arsitektur

Lima unit baru, satu perubahan kontrak. Kartu, deck, scroll, audio, export PNG/reel, share sheet, dan route OG tidak berubah strukturnya.

### 5.1 `src/lib/wrapped/derive.ts` — turunan netral host

Satu-satunya tempat yang menghitung bentuk waktu. Menerima titik aktivitas dan tahun yang dibungkus, mengembalikan blok statistik yang hari ini dihasilkan di dalam `harvest.ts`.

```ts
type ActivityPoint = {
  repo: string;          // "group/project" atau "owner/name"
  at: string;            // ISO 8601
  weight?: number;       // jumlah commit titik ini; default 1
  lines?: { add: number; del: number } | null;
};
deriveActivity(points, year)  // -> commits, activeDays, dayHistogram,
                              //    hourHistogram, weekdayHistogram, monthHistogram,
                              //    longestStreak, streakStart, peakHour, peakWeekday,
                              //    busiestMonth, night, additions, deletions,
                              //    firstAt, lastAt, perRepo
```

Persyaratan: perilaku identik dengan hasil `harvest.ts` hari ini untuk masukan GitHub yang sama. Ini yang dibuktikan suite 1 (§9).

### 5.2 `src/lib/wrapped/collectGitHub.ts`

Kode HTTP yang ada sekarang dipindah, tidak ditulis ulang. Ia menyuplai `ActivityPoint[]` (satu titik per commit nyata, `lines` terisi) ke `derive.ts` dan menambahkan bahasa, repos, sinyal sosial, serta `history`.

### 5.3 `src/lib/wrapped/collectGitLab.ts`

Dijalankan berurutan dari yang paling murah dan paling pasti; tiap langkah berhenti begitu anggaran habis dan mencatat celahnya, bukan melempar.

1. `GET /users?username=` (1 panggilan) — `id`, nama, avatar. Kalau ini 401, mode anonim sudah ditutup: keluar sebagai kegagalan dengan kunci error sendiri (§7), bukan deck kosong.
2. `GET /users/:username/events?per_page=100&page=n` — paginasi `x-next-page`, dibatasi jumlah halaman (§7). Dari sini: commit per project per tanggal (`push_data`), project dibuat/diikuti, **MR dibuka dan di-merge, review dan approval, komentar diff**. Angka sosial deck GitLab berasal dari sini, bukan dari endpoint khusus.
3. Delta tahun sebelumnya (`commits` vs `commitsPrev`) dihitung dari halaman events yang sama selama tahun itu masih terjangkau; kalau tidak, kartu delta memakai string "belum bisa dibandingkan" yang sudah ada — bukan 0%.
4. `GET /users/:id/projects` — daftar project milik dia: `star_count` untuk bintang yang didapat, `created_at` untuk jejak paling tua, dan dasar pemilihan project teratas.
5. `GET /users/:id/starred_projects` — bintang yang diberi.
6. `GET /users/:id/contributed_projects` — rekan dan "dia bekerja di project orang lain", tanpa panggilan per project.
7. `GET /projects/:id/repository/commits?with_stats=true&author=` — **hanya dengan token, dan hanya untuk project teratas menurut aktivitas**, untuk statistik garis dan konfirmasi author. Satu project = satu panggilan, bukan satu commit = satu panggilan.
8. `GET /projects/:id/languages` — digabung berbobot commit, sama seperti cara GitHub menimbang; **hanya dengan token**, dan jumlah project dibatasi anggaran.
9. `GET /projects/:id/merge_requests/:iid/approvals` — pengayaan opsional, hanya dengan token, dan hanya sampel. Jumlah review tidak menunggu langkah ini.
10. Tidak ada pencarian commit lintas project (`scope=commits` butuh Premium): commit di project yang tidak muncul di events maupun daftar project dicatat sebagai celah, bukan nol.

### 5.4 `src/lib/wrapped/gitlab.ts` — klien

Klien terpisah, bukan turunan `GhClient`. Ia membaca `x-next-page` untuk paginasi (bukan header `Link` seperti GitHub), mengenali `401`/`403`/`429` sebagai `denied` (bukan `rateLimit`), dan tidak pernah menerima token dari pemanggil.

### 5.5 `src/lib/wrapped/providers.ts` — daftar sumber

```ts
type ProviderId = "github" | "gitlab";
type Provider = {
  id: ProviderId;
  host: string;              // "github.com" | "gitlab.com"
  api: string;               // basis API, parameter, bukan konstanta global
  terms: { repo: string; pr: string; star: string; review: string };
  gaps: SignalGap[];         // apa yang memang tidak bisa dibuktikan host ini
  collect: (opts) => Promise<WrappedStats>;
};
```

### 5.6 Kontrak data

`WrappedStats` bertambah dua field:

- `source: ProviderId`
- `gaps: SignalGap[]` — enumerasi sinyal yang tidak terbaca (`"reviews" | "mergeRequests" | "starsGiven" | "followers" | "avatar" | "accountCreatedAt" | "lines" | "languages" | "contributors" | "eventsOlderThanThreeYears"`), diisi dari yang benar-benar gagal, habis anggaran, atau tidak tersedia — bukan dari perkiraan.

`coverage.linesKnown` dan `coverage.sampled` yang sudah ada dipakai kembali untuk mode sampel GitLab; tidak ada field baru untuk itu.

## 6. Alur

```
input (username + tahun + sumber)
  -> query ?user=&year=&src=
  -> provider = providers[src]        // default github, src diabaikan untuk demo
  -> cache hit? -> WrappedStats tersimpan      // §7
  -> provider.collect() -> WrappedStats (source, gaps, angka)
  -> deriveActivity() di dalamnya
  -> buildSlides(stats, locale)       // 17 kartu, kartu tanpa data dibuang
  -> Deck / export / share / OG       // tidak tahu apa pun soal host
```

Perutean metadata: `/wrap` sudah menulis judul dari query. Judul dan `og:image` ikut menyebut host ketika `src=gitlab` ("…'s 2026 on GitLab, in seventeen cards" → jumlah kartu ikut aturan §8).

## 7. Anggaran, token, cache, dan kegagalan

- **Proxy server-side baru** `/api/gl` dengan daftar putih GET-only, bentuk endpoint terdaftar persis seperti pola `/api/gh` yang sudah ada. Host tidak pernah dibentuk dari masukan visitor.
- **Token hanya dari variabel lingkungan** (`GITLAB_TOKEN`). Token tidak pernah diterima dari klien, tidak pernah dikirim ke klien, dan tidak pernah ikut di header yang diteruskan balik.
- **Header yang diteruskan:** `x-page`, `x-next-page`, `x-total-pages`, `x-ratelimit-*`, `retry-after`.
- **Anggaran per jalan.** Dengan token: total dari `HarvestOptions.budget`, dengan batas khusus 12 project teratas untuk bahasa/commits dan 40 commit untuk sampel garis. Tanpa token: **hard cap 7 panggilan**, dialokasikan tetap — 1 profil, ≤3 halaman events, lalu 3 pengayaan (`projects`, `starred_projects`, `contributed_projects`). Bahasa dan statistik garis **tidak** kebagian di jalur ini; keduanya baru hidup dengan token. Di atas cap, kolektor berhenti dan tandai sebagian; kartu memakai pil "sebagian data" yang sudah ada.
- **Halaman events adalah pengorbanan yang disadari.** Tiga halaman = 300 event terbaru; akun yang lebih sibuk dari itu tidak ter-cover seluruh tahunnya, jadi angka commit GitLab di mode anonim adalah batas bawah dan `coverage.sampled` ikut terisi. Mode bertoken menaikkan halaman sampai anggaran habis.
- **Cache hasil panen** per `(source, username, year)` di memori proses: 24 jam untuk tahun berjalan, 30 hari untuk tahun lampau (tahun lampau hanya berubah kalau GitLab menghapus event). Tujuan tunggalnya: visitor kedua tidak membakar kuota yang sama. Di deployment serverless ini best-effort per instance — itu diterima, dan itu sebabnya token tetap syarat produksi.
- **Tanpa token = satu jalur kode.** Permintaan yang terkunci gagal, kolektor mencatat celahnya, deck menjadi lebih pendek. Tidak ada cabang "mode anonim" terpisah.
- **Kegagalan baru:** `denied` (401/403/429 di GitLab) dipetakan ke kunci error sendiri agar tidak memicu tunggu-dan-ulang; `errors.unknown` dan `errors.network` tetap dipakai bersama. Kalau langkah 1 dan 2 sama-sama `denied`, deck tidak dibuat: kuncinya `errors.gitlabClosed`, berbunyi bahwa GitLab sedang tidak mengizinkan pembacaan anonim — ini jalur yang hidup kalau perilaku tak terdokumentasi itu ditutup. Kedua kunci baru (`errors.denied`, `errors.gitlabClosed`) wajib ada di EN dan ID; paritas kunci sudah dijaga tipe oleh `i18n.ts`.

## 8. Aturan kartu

| Kartu | GitHub | GitLab anonim | GitLab + token |
|---|---|---|---|
| intro | ✔ | ✔ (avatar + nama dari `/users?username=`) | ✔ |
| commits setahun + delta | ✔ | ✔ sebagai batas bawah — 300 event terakhir, pil "sebagian" | ✔ penuh sampai anggaran habis |
| bahasa utama / top 5 | ✔ | gugur (tidak kebagian cap) | ✔ (project milik dia dan yang ia kontribusikan) |
| repo tersibuk / paling sering didorong | ✔ | ✔ | ✔ |
| streak / jam / lewat tengah | ✔ | ✔ (waktu UTC server, sebatas halaman yang terjangkau) | ✔ |
| garis bertambah-berkurang | ✔ | gugur | ✔ sampel (`with_stats`, ≤40 commit) |
| membuka MR / merge / review | ✔ | ✔ dari feed events, batas bawah untuk akun sibuk | ✔ + approval detail |
| rekan | ✔ | ✔ (`contributed_projects`) | ✔ |
| bintang diberi / didapat | ✔ | ✔ | ✔ |
| lahirnya akun | ✔ | gugur (`created_at` tidak dibalas) | ✔ |
| setara apa ngodingmu | ✔ | ✔ penuh | ✔ penuh |
| persona | ✔ | ✔ | ✔ |
| penutup | ✔ | ✔ + satu baris celah | ✔ + satu baris celah |

Empat aturan turunannya, sesuai keputusan:

1. **Sinyal yang tidak terlihat tidak boleh dianggap nol.** Setiap pembacaan yang membedakan "nol" dan "tidak ada" memakai `gaps`, bukan angka kosong.
2. **Kartu level:** `levelOf()` berjalan dengan model yang sama untuk kedua host — tidak ada plafon khusus GitLab, karena MR dan review benar-benar terbaca. Kalau suatu waktu feed events berhenti memuat aksi MergeRequest (GitLab menutup perilaku itu), `gaps` akan memuat `reviews`/`mergeRequests`, dan plafon kolaborasi yang sudah ada di `levelOf()` berlaku dengan sendirinya. Aturan plafon tidak dihapus; yang dihapus hanya pengecualian khusus host.
3. **Persona:** sumbu yang termuat di `gaps` dikeluarkan dari perhitungan dan pembaginya disesuaikan, supaya profil tanpa data sosial tidak otomatis jatuh ke sudut "grinder malam".
4. **Angka dari events disebut kira-kira di labelnya**, bukan di kaki kartu: `push_data.commit_count` menghitung commit yang masuk lewat satu push, jadi deck GitLab memakai kata "terdorong" dan tidak mengklaim "commit unik".

## 9. Pengujian

Satu devDependency: `vitest`. Tiga suite, tanpa satu pun panggilan jaringan asli.

1. **Bagian turunan.** Titik aktivitas tetap → histogram jam/hari/bulan, streak, jam puncak, malam, total. **Dan** perbandingan golden: fixture GitHub yang sama menghasilkan `WrappedStats` identik sebelum dan sesudah pemindahan kode — ini bukti refactor tidak mengubah deck yang sudah hidup.
2. **Pemetaan GitLab.** Tiga fixture respons yang direkam dari probe 2026-12-18 (akun sibuk dengan MR/review, akun kosong, `401` pada `/users?username=`) → `WrappedStats`, lengkap dengan `gaps` yang diharapkan. Fixture ketiga membuktikan jalur `errors.gitlabClosed`, bukan hanya jalur sukses.
3. **Aturan celah → kartu.** `buildSlides` dengan berbagai isi `gaps` membuang kartu yang benar, membatasi kartu level **hanya** saat bukti kolaborasi memang tidak terbaca, dan tidak pernah menulis nol untuk sinyal yang tidak terbaca.

Smoke manual sekali jalan terhadap gitlab.com dengan akun nyata (anonim + token) untuk memastikan asumsi bentuk payload di §4 dan §5.3, **dan** menghitung ulang biaya panggilan terhadap cap §7.

## 10. Yang masih harus dipastikan saat implementasi

Bukan pertanyaan terbuka untuk desain — ini hal yang diverifikasi pertama kali, dan kalau hasilnya berbeda dari asumsi, spec ini yang diperbarui:

1. Bentuk persis `push_data` pada events GitLab (jumlah commit, action) dan apakah waktu event adalah waktu aksi dalam UTC. Kartu jam dan "lewat tengah" untuk GitLab karenanya menyatakan basis waktunya; jalur GitHub dicek ulang supaya labelnya konsisten.
2. Apakah `created_at` ikut dibalas pada item `GET /users/:id/projects` anonim. Kalau ya, kartu "lahirnya aktivitas" bisa diisi dari project tertua dan `gaps` hanya menyebut tanggal akun; kalau tidak, jejak paling tua dinyatakan sebagai batas bawah.
3. Apakah aksi `approved MergeRequest` muncul untuk reviewer yang bukan author, atau hanya untuk yang menyetujui di project miliknya sendiri. Ini menentukan apakah kartu review menghitung orang yang benar.
4. Biaya nyata satu deck untuk akun tersibuk, dibanding cap 7 panggilan anonim dan budget bertoken; halaman events disetel dari angka itu supaya tidak ada kartu yang terpotong diam-diam.
5. Apakah `starred_projects` anonim membalas daftar penuh atau dibatasi — bintang diberi bisa jadi sampel, dan itu harus dinyatakan.

## 11. Selesai kalau

- `npm run build` hijau, `/wrap` tetap Partial Prerender, `tsc --noEmit` dan lint bersih, `npm test` hijau.
- Deck GitHub menghasilkan kartu yang sama persis seperti sebelum perubahan (suite 1).
- `?src=gitlab` menghasilkan deck yang isinya sesuai tabel §8 untuk akun nyata, dengan dan tanpa token, dan tidak ada kartu yang menyebut angka dari sinyal yang tidak terbaca.
- Satu deck tanpa token tidak melewati 7 panggilan; dua visitor berurutan untuk username yang sama tidak memanggil GitLab dua kali (cache terbukti di log).
- Kalau akses anonim ditutup GitLab, visitor mendapat pesan yang menjelaskan, bukan deck dengan angka kosong.
- Link yang dibagikan, preview sosial, dan judul ikut menyebut host yang benar.
- Copy dua bahasa lengkap dan paritas kuncinya tetap dijaga tipe.
