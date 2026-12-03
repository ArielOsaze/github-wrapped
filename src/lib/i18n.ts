export type Locale = "en" | "id";

export const LOCALES: { id: Locale; label: string; name: string }[] = [
  { id: "en", label: "EN", name: "English" },
  { id: "id", label: "ID", name: "Bahasa Indonesia" },
];

/**
 * Both dictionaries are written in their own language, not translated from the
 * other one. Technical terms that Indonesian developers say in English (commit,
 * repo, pull request, streak, star) stay English on purpose.
 */
export const dict = {
  en: {
    meta: { locale: "en", langName: "English" },

    nav: {
      cards: "Example cards",
      privacy: "Privacy",
      faq: "Questions",
      signIn: "Sign in with GitHub",
      signedIn: "Continue as {login}",
      cta: "See my year",
      signOut: "Sign out",
    },

    hero: {
      line1: "Press play",
      line2: "on your commit graph",
      sub: "GitHub Wrapped turns a year of public repositories into a deck of cards you actually want to share. Commits, languages, streaks, the hour you ship, and one verdict.",
      primary: "See my coding year",
      secondary: "Watch an example first",
      note: "You pick the account, we only read what is already public.",
    },

    picker: {
      kicker: "Pick a year",
      title: "It runs one year at a time",
      sub: "Pick the window before authorising so the counters line up with the year you mean.",
      label: "Year",
      confirm: "Build my year",
      demo: "Watch an example first",
      close: "Close",
      live: "running now",
      done: "closed",
      note: "GitHub only keeps commit history reachable from a default branch. Work still sitting unmerged on a side branch is not counted, and the app says so instead of inflating the number.",
    },

    faq: {
      kicker: "Questions",
      title: "Fair ones, answered straight",
      items: [
        {
          q: "Why does it need me to sign in at all?",
          a: "GitHub limits unauthenticated requests to sixty per hour, which is not even close to enough to read a year of repositories. A token raises that ceiling and lets us count your commits per repo instead of estimating.",
        },
        {
          q: "Can it see my private repositories?",
          a: "No. The app requests no repository scope, so the token it receives cannot read private data even if it tried. Every path the server can call is on a fixed allowlist.",
        },
        {
          q: "Where did my number go, mine looks low?",
          a: "Commits are counted per repository against the default branch and filtered to your author identity. Squashed merges, rebases and commits authored under a different email will read as someone else.",
        },
        {
          q: "What is the music?",
          a: "Generated in the browser by the Web Audio API from a short original pattern. There is no audio file to license, so nothing here can get your Story muted.",
        },
        {
          q: "Will it work again next year?",
          a: "Yes, the year is a parameter. Nothing about the data model is specific to 2026.",
        },
        {
          q: "Can I take the images with me?",
          a: "Any card exports to PNG at story resolution from your own browser session. The handle and year are drawn onto the card, so it stays attributed if it travels.",
        },
      ],
    },

    gallery: {
      kicker: "Example cards",
      title: "Three of the fourteen cards, rendered from real numbers",
    },

    final: {
      title: "Your year is already on GitHub",
      sub: "It just has never been played back to you before.",
      primary: "See my coding year",
      secondary: "Watch an example",
      fine: "Takes about thirty seconds. Public repositories only.",
    },

    footer: {
      tag: "A year in review for people who push code.",
      legal: "Not affiliated with GitHub. GitHub is a trademark of its owners.",
      powered: "Powered by Xinet Group",
      open: "Open source",
      privacy: "Privacy",
      terms: "Terms",
    },

    loading: {
      title: "Reading your year",
      phases: {
        identity: "Checking who you are",
        repos: "Collecting your repositories",
        commits: "Counting commits per repo",
        detail: "Pulling timestamps and lines",
        social: "Stars, pull requests, reviews",
        done: "Assembling the cards",
        error: "Something broke",
      },
      tips: [
        "Rate limits are per hour, not per session.",
        "Big accounts take longer. It is normal.",
        "Every number on the next screen came from a real API response.",
      ],
      calls: "API calls",
      cancel: "Stop",
      retry: "Try again",
    },

    deck: {
      progressAria: "Card {current} of {total}",
      nextAria: "Next card",
      prevAria: "Previous card",
      closeAria: "Close the deck",
      muteOn: "Sound on",
      muteOff: "Mute",
      restart: "Play again",
      partial: "From {n} commits we could read",

      intro: {
        eyebrow: "{year} edition",
        title: "{name}, this is your year in code",
        titleNoName: "This is your year in code",
        sub: "{repos} repositories. {days} active days. One deck.",
        cta: "Start",
      },
      commits: {
        line: "You shipped",
        value: "{n}",
        unit: "commits",
        sub: "across {repos} repositories in {year}.",
        up: "Up {pct}% on last year",
        down: "{pct}% quieter than last year",
        flat: "About the same volume as last year",
        unknown: "Last year is not comparable yet",
        perDay: "That is {n} on each day you showed up",
      },
      topLanguage: {
        line: "You lived in",
        value: "{lang}",
        sub: "{pct}% of everything you pushed this year.",
        none: "No language signal on your public work this year.",
        arc: "of your year",
        second: "Runner-up: {lang} at {pct}%.",
      },
      stack: {
        line: "Your stack",
        sub: "Weighted by the repositories you actually pushed to.",
        only: "You worked in one language this year.",
      },
      topRepo: {
        line: "Home base",
        sub: "{n} commits in {repo}.",
        detail: "More than anywhere else you touched this year.",
        fork: "You did most of your work inside a fork.",
        board: "Where the year actually went",
        noLang: "no language set",
      },
      streak: {
        unit: "days in a row",
        month: "Busiest stretch: {month}",
        line: "{n} days straight",
        sub: "Your longest unbroken run, starting {date}.",
        short: "You pushed on {days} separate days this year.",
        none: "No commit history was reachable for this year.",
        legendLess: "quiet",
        legendMore: "loud",
      },
      hours: {
        dial: "peak hour",
        ticks: ["12a", "6a", "12p", "6p"],
        line: "You code at {hour}",
        sub: "Your busiest hour, in your own timezone. {weekday} is your day.",
        note: "Local time on this device, not UTC.",
        week: "Rhythm by weekday",
      },
      lines: {
        line: "{add} added",
        second: "{del} deleted",
        sub: "Net {net} lines across your busiest repositories.",
        unknown: "Diff volume is not available for your public repositories this year.",
        cleaner: "You deleted more than you wrote. That is maintenance, not regression.",
        ratioAdd: "lines added",
        ratioDel: "lines deleted",
      },
      shipping: {
        unit: "pull requests",
        line: "You opened",
        sub: "{merged} of them merged, {issues} issues opened, {reviews} reviews given.",
        quiet: "You worked mostly outside pull requests this year.",
        arc: "merge rate",
        chipMerged: "merged",
        chipIssues: "issues opened",
        chipReviews: "reviews given",
      },
      taste: {
        line: "You handed out",
        value: "{n}",
        unit: "stars",
        sub: "Your own public work collected {earned} back.",
        loud: "Loudest thing you starred: {repo}.",
        none: "No starring activity this year.",
      },
      born: {
        unit: "new repositories",
        line: "You started",
        sub: "Started in {year}. {kept} of them got real work after the first commit.",
        none: "You did not start anything new this year. Everything went into existing work.",
        ratioKept: "still active",
        ratioRest: "stopped at the start",
      },
      age: {
        unit: "years",
        line: "Your coding age",
        stage: "The same age as {stage}.",
        sinceAccount: "You joined GitHub in {label}.",
        sincePush: "Your oldest recorded push is from {label}.",
        ticks: "{n} days, counted to the last day of {year}",
        stages: {
          baby: "a newborn",
          toddler: "a toddler",
          preschool: "a kindergartner",
          primary: "an early primary-schooler",
          upperPrimary: "a kid in the last years of primary school",
          middleSchool: "a middle-schooler",
          highSchool: "a high-schooler",
          freshman: "a college freshman",
          student: "a university student",
          graduate: "a fresh graduate",
          youngPro: "a young professional",
          thirties: "someone in their thirties",
          veteran: "a proper veteran",
        },
      },
      persona: {
        line: "You are",
        value: "{persona}",
        runnerUp: "Close second: {persona}",
      },
      share: {
        title: "Share this card",
        sub: "It leaves at 1080px, ready for Stories and feeds.",
        close: "Close",
        backdrop: "Close the share sheet",
        captionLabel: "Caption",
        native: "Share with an app",
        working: "Rendering",
        download: "Download PNG",
        copy: "Copy caption",
        copied: "Caption copied",
        pick: "Where should it land?",
        open: "Open {target}",
        formatLabel: "Post it as",
        formats: {
          story: "Story",
          reel: "Reel",
          feed: "Feed",
          chat: "Chat",
          status: "Status",
        },
        hints: {
          instagram:
            "Instagram will not let a page open its create screen, so the card lands in your downloads first: tap Create, then {format}.",
          whatsappStatus:
            "Status has no web composer, so the card is saved: add it from Updates in WhatsApp.",
          composer: "The composer opens with your caption typed, and the card is saved for attaching.",
        },
        reel: "Save all 14 cards as a video",
        reelUnsupported: "This browser has no video recorder, so the card exports as a PNG.",
        note: "A post that takes an image you never uploaded gets the card saved first. The sheet says which.",
        captionTail: "My GitHub year in fourteen cards, by GitHub Wrapped.",
        targets: {
          whatsapp: "WhatsApp",
          instagram: "Instagram",
          x: "X",
          threads: "Threads",
          facebook: "Facebook",
          telegram: "Telegram",
          bluesky: "Bluesky",
        },
      },
      reel: {
        title: "Filming your year",
        render: "Card {current} of {total}",
        film: "Filming the reel, about half a minute",
        cancel: "Cancel",
      },
      summary: {
        eyebrow: "The card",
        title: "{name}, {year}",
        sub: "Saved as one image, handle included.",
        download: "Save card",
        copying: "Rendering",
        share: "Share",
        copied: "Link copied",
        copyLink: "Copy link",
        caption: "Made with GitHub Wrapped",
        statCommits: "commits",
        statRepos: "repos",
        statDays: "active days",
        statStreak: "day streak",
        statLang: "top language",
        statPersona: "archetype",
      },
    },

    persona: {
      "fullstack": {
        name: "The Fullstack",
        blurb: "You move across the whole stack without blinking.",
        why: "{languages} carried your year and no single one owned more than {topShare}% of it.",
      },
      "night-owl": {
        name: "The Night Owl",
        blurb: "The good commits come after everyone else logs off.",
        why: "Your loudest hour was {peakHour}, and {nightShare}% of readable commits landed between 22:00 and 05:00.",
      },
      "shipper": {
        name: "The Shipper",
        blurb: "You finish things. That is rarer than starting them.",
        why: "{merged} of {opened} pull requests reached a merge, a {mergeRate}% close rate.",
      },
      "architect": {
        name: "The Architect",
        blurb: "One tool, one codebase, driven deep instead of wide.",
        why: "{topShare}% of your year was {language}, spent on {repos} repositories.",
      },
      "maintainer": {
        name: "The Maintainer",
        blurb: "You leave codebases cleaner than you found them.",
        why: "{reviews} reviews, {deleted} lines deleted against {added} written.",
      },
      "explorer": {
        name: "The Explorer",
        blurb: "You follow the idea, not the repository it started in.",
        why: "{repos} repositories and {languages} languages in twelve months.",
      },
      "grinder": {
        name: "The Grinder",
        blurb: "Consistency is the whole talent.",
        why: "{streak} consecutive active days, {days} days of work in the year.",
      },
      "collector": {
        name: "The Collector",
        blurb: "You read more code than you write, and it shows in your taste.",
        why: "{stars} repositories starred against {commits} commits pushed.",
      },
    },

    errors: {
      notConnected: "Connect your GitHub account to build your year.",
      rateLimit: "GitHub throttled this run. Wait a few minutes and try again.",
      empty: "No public commit activity found for {year}. Try another year.",
      network: "The request did not finish. Check your connection.",
      unknown: "Something went wrong while reading your year.",
      authFailed: "GitHub cancelled or rejected that sign-in. Nothing was stored.",
      authCancelled: "You closed the permission screen before it finished.",
      tryDemo: "Watch the example instead",
      connect: "Connect GitHub",
    },

    units: {
      commits: "{n} commits",
      repos: "{n} repos",
      days: "{n} days",
      lines: "{n} lines",
      stars: "{n} stars",
    },
  },

  id: {
    meta: { locale: "id", langName: "Bahasa Indonesia" },

    nav: {
      cards: "Contoh kartu",
      privacy: "Privasi",
      faq: "Pertanyaan",
      signIn: "Masuk lewat GitHub",
      signedIn: "Lanjut sebagai {login}",
      cta: "Lihat tahunku",
      signOut: "Keluar",
    },

    hero: {
      line1: "Kilas balik",
      line2: "setahun commit kamu",
      sub: "Setahun repo publik kamu, dirangkum jadi setumpuk kartu yang siap dibagikan. Ada commit, bahasa, streak, jam kamu paling produktif, dan satu kesimpulan.",
      primary: "Lihat tahunku",
      secondary: "Lihat contoh dulu",
      note: "Kamu yang kasih akses, kami cuma membaca yang sudah publik.",
    },

    picker: {
      kicker: "Pilih tahunnya",
      title: "Kilas baliknya jalan per tahun",
      sub: "Tentukan tahunnya sebelum memberi izin, biar angkanya cocok dengan tahun yang kamu maksud.",
      label: "Tahun",
      confirm: "Bikin kilas balikku",
      demo: "Lihat contohnya dulu",
      close: "Tutup",
      live: "masih jalan",
      done: "sudah tutup",
      note: "GitHub hanya menyimpan riwayat commit yang terjangkau dari default branch. Kerja yang masih menumpuk di branch lain tidak dihitung, dan angkanya tidak dibesar-besarkan.",
    },

    faq: {
      kicker: "Pertanyaan",
      title: "Yang sering ditanya",
      items: [
        {
          q: "Kenapa harus login segala?",
          a: "GitHub membatasi permintaan tanpa login sampai enam puluh per jam, jauh dari cukup untuk membaca setahun repository. Dengan token, batasnya naik dan commit bisa dihitung per repo, bukan ditaksir.",
        },
        {
          q: "Bisa lihat repo privat saya?",
          a: "Tidak. Aplikasi ini tidak meminta scope repository, jadi token yang diterima memang tidak bisa membaca data privat. Server juga hanya boleh memanggil jalur yang sudah didaftar.",
        },
        {
          q: "Kok angka saya kecil?",
          a: "Commit dihitung per repository pada default branch dan disaring sesuai identitas penulisnya. Merge yang di-squash, rebase, dan commit dengan email lain akan terbaca sebagai milik orang lain.",
        },
        {
          q: "Musiknya dari mana?",
          a: "Dibangkitkan langsung di browser lewat Web Audio API dari pola orisinal yang pendek. Tidak ada file audio yang perlu dilisensikan, jadi kartunya aman buat Story.",
        },
        {
          q: "Tahun depan masih bisa?",
          a: "Bisa, tahunnya cuma parameter. Tidak ada bagian dari model datanya yang khusus 2026.",
        },
        {
          q: "Gambar kartunya boleh dibawa?",
          a: "Semua kartu bisa diekspor ke PNG resolusi Story langsung dari browser kamu. Username dan tahun ikut tercetak di kartunya, jadi kreditnya tetap menempel kalau kartunya berkeliling.",
        },
      ],
    },

    gallery: {
      kicker: "Contoh kartu",
      title: "Tiga dari empat belas kartunya, semuanya dari angka asli",
    },

    final: {
      title: "Setahun kamu sudah ada di GitHub",
      sub: "Cuma belum pernah diputar balik ke kamu.",
      primary: "Lihat tahunku",
      secondary: "Lihat contoh",
      fine: "Sekitar tiga puluh detik. Hanya repo publik.",
    },

    footer: {
      tag: "Kilas balik setahun buat kamu yang sibuk push kode.",
      legal: "Tidak berafiliasi dengan GitHub. GitHub adalah merek dagang milik pemiliknya.",
      powered: "Powered by Xinet Group",
      open: "Sumber terbuka",
      privacy: "Privasi",
      terms: "Ketentuan",
    },

    loading: {
      title: "Membaca tahun kamu",
      phases: {
        identity: "Mengenali akunmu",
        repos: "Mengumpulkan repository",
        commits: "Menghitung commit per repo",
        detail: "Mengambil jam dan diff",
        social: "Star, pull request, review",
        done: "Menyusun kartunya",
        error: "Ada yang gagal",
      },
      tips: [
        "Batas GitHub dihitung per jam, bukan per sesi.",
        "Akun besar memang lebih lama. Itu wajar.",
        "Semua angka di layar berikutnya datang dari respons API yang nyata.",
      ],
      calls: "panggilan API",
      cancel: "Hentikan",
      retry: "Coba lagi",
    },

    deck: {
      progressAria: "Kartu {current} dari {total}",
      nextAria: "Kartu berikutnya",
      prevAria: "Kartu sebelumnya",
      closeAria: "Tutup kilas balik",
      muteOn: "Suara aktif",
      muteOff: "Bisukan",
      restart: "Putar ulang",
      partial: "Dari {n} commit yang berhasil dibaca",

      intro: {
        eyebrow: "Edisi {year}",
        title: "{name}, setahun kamu dalam bentuk kode",
        titleNoName: "Setahun kamu dalam bentuk kode",
        sub: "{repos} repository. {days} hari aktif. Satu rangkaian kartu.",
        cta: "Mulai",
      },
      commits: {
        line: "Kamu mengirim",
        value: "{n}",
        unit: "commit",
        sub: "di {repos} repository sepanjang {year}.",
        up: "Naik {pct}% dari tahun lalu",
        down: "{pct}% lebih sepi dari tahun lalu",
        flat: "Volume hampir sama dengan tahun lalu",
        unknown: "Tahun lalu belum bisa dibandingkan",
        perDay: "Rata-rata {n} per hari saat kamu benar-benar muncul",
      },
      topLanguage: {
        line: "Bahasa yang paling sering muncul",
        value: "{lang}",
        sub: "{pct}% dari semua yang kamu kirim tahun ini.",
        none: "Belum ada sinyal bahasa dari kerja publikmu tahun ini.",
        arc: "dari kodemu",
        second: "Peringkat dua: {lang} di {pct}%.",
      },
      stack: {
        line: "Stack kamu",
        sub: "Dihitung dari repo yang benar-benar kamu kerjakan.",
        only: "Tahun ini kamu cuma pakai satu bahasa.",
      },
      topRepo: {
        line: "Markas",
        sub: "{n} commit di {repo}.",
        detail: "Lebih banyak dari repo mana pun yang kamu sentuh tahun ini.",
        fork: "Sebagian besar kerja kamu justru ada di dalam fork.",
        board: "Ke mana tahun kamu pergi",
        noLang: "belum ada bahasa",
      },
      streak: {
        unit: "hari beruntun",
        month: "Bulan paling ramai: {month}",
        line: "{n} hari berturut-turut",
        sub: "Streak terpanjangmu, mulai {date}.",
        short: "Tahun ini kamu mengirim kode di {days} hari berbeda.",
        none: "Riwayat commit untuk tahun ini tidak terbaca.",
        legendLess: "sepi",
        legendMore: "ramai",
      },
      hours: {
        dial: "jam puncak",
        ticks: ["00", "06", "12", "18"],
        line: "Kamu paling sibuk jam {hour}",
        sub: "Ini jam lokal perangkatmu. Hari {weekday} paling padat.",
        note: "Waktu lokal perangkat, bukan UTC.",
        week: "Irama per hari",
      },
      lines: {
        line: "{add} ditambah",
        second: "{del} dihapus",
        sub: "Selisih {net} baris, dari repo paling sibukmu.",
        unknown: "Diff tidak tersedia untuk repo publikmu tahun ini.",
        cleaner: "Kamu lebih banyak menghapus daripada menulis. Itu beres-beres, bukan mundur.",
        ratioAdd: "baris masuk",
        ratioDel: "baris keluar",
      },
      shipping: {
        unit: "pull request",
        line: "Kamu membuka",
        sub: "{merged} di-merge, {issues} issue dibuat, {reviews} review selesai.",
        quiet: "Tahun ini kamu lebih banyak kerja di luar pull request.",
        arc: "tingkat merge",
        chipMerged: "ke-merge",
        chipIssues: "issue dibuat",
        chipReviews: "review selesai",
      },
      taste: {
        line: "Kamu kasih",
        value: "{n}",
        unit: "star",
        sub: "Kerja publikmu sendiri mengumpulkan {earned} star.",
        loud: "Yang paling besar di antara yang kamu star: {repo}.",
        none: "Tidak ada star yang kamu kasih tahun ini.",
      },
      born: {
        unit: "repository baru",
        line: "Kamu memulai",
        sub: "Mulai {year}. {kept} di antaranya masih kamu kerjakan sampai sekarang.",
        none: "Tidak ada yang baru dimulai tahun ini. Semua masuk ke kerja yang sudah ada.",
        ratioKept: "masih jalan",
        ratioRest: "langsung berhenti",
      },
      age: {
        unit: "tahun",
        line: "Usia coding kamu",
        stage: "Setara umur {stage}.",
        sinceAccount: "Kamu gabung GitHub pada {label}.",
        sincePush: "Push tertua yang tercatat dari {label}.",
        ticks: "{n} hari, dihitung sampai akhir tahun {year}",
        stages: {
          baby: "bayi",
          toddler: "anak balita",
          preschool: "anak TK",
          primary: "anak SD kelas awal",
          upperPrimary: "anak SD kelas akhir",
          middleSchool: "anak SMP",
          highSchool: "anak SMA",
          freshman: "mahasiswa baru",
          student: "mahasiswa",
          graduate: "lulusan baru",
          youngPro: "profesional muda",
          thirties: "orang di usia 30-an",
          veteran: "senior sejati",
        },
      },
      persona: {
        line: "Kamu ini",
        value: "{persona}",
        runnerUp: "Peringkat dua: {persona}",
      },
      share: {
        title: "Bagikan kartu ini",
        sub: "Hasilnya 1080 x 1920, siap buat Story atau feed.",
        close: "Tutup",
        backdrop: "Tutup panel berbagi",
        captionLabel: "Caption",
        native: "Bagikan lewat aplikasi",
        working: "Merender",
        download: "Unduh PNG",
        copy: "Salin caption",
        copied: "Caption sudah disalin",
        pick: "Mau dikirim ke mana?",
        open: "Buka {target}",
        formatLabel: "Pasang sebagai",
        formats: {
          story: "Story",
          reel: "Reel",
          feed: "Feed",
          chat: "Chat",
          status: "Status",
        },
        hints: {
          instagram:
            "Instagram tidak mau membuka layar buatnya lewat tautan, jadi kartunya mendarat di folder unduhan dulu. Tap Buat, lalu {format}.",
          whatsappStatus:
            "Status tidak punya composer web, jadi kartunya kami simpan. Tinggal tambah dari tab Pembaruan.",
          composer: "Composer-nya terbuka dengan caption sudah terisi, dan kartunya ikut disimpan buat dilampirkan.",
        },
        reel: "Simpan 14 kartunya jadi video",
        reelUnsupported: "Browser ini tidak punya perekam video, jadi kartunya keluar sebagai PNG saja.",
        note: "Ada jaringan yang tidak mau menerima gambar langsung dari halaman. Untuk yang begitu, kartunya kami simpan lebih dulu.",
        captionTail: "Setahun ngoding di GitHub, jadi 14 kartu. Oleh GitHub Wrapped.",
        targets: {
          whatsapp: "WhatsApp",
          instagram: "Instagram",
          x: "X",
          threads: "Threads",
          facebook: "Facebook",
          telegram: "Telegram",
          bluesky: "Bluesky",
        },
      },
      reel: {
        title: "Lagi merekam tahunmu",
        render: "Kartu {current} dari {total}",
        film: "Merekam reel, sekitar setengah menit",
        cancel: "Batal",
      },
      summary: {
        eyebrow: "Simpan kartunya",
        title: "{name}, {year}",
        sub: "Satu gambar, lengkap dengan username dan tahunnya.",
        download: "Simpan kartu",
        copying: "Merender",
        share: "Bagikan",
        copied: "Tautan disalin",
        copyLink: "Salin tautan",
        caption: "Dibuat dengan GitHub Wrapped",
        statCommits: "commit",
        statRepos: "repo",
        statDays: "hari aktif",
        statStreak: "hari beruntun",
        statLang: "bahasa utama",
        statPersona: "tipe kamu",
      },
    },

    persona: {
      "fullstack": {
        name: "Si Fullstack",
        blurb: "Pindah dari depan ke belakang tanpa ragu.",
        why: "{languages} bahasa kamu pakai setahun, dan tidak ada satu pun yang menguasai lebih dari {topShare}%.",
      },
      "night-owl": {
        name: "Anak Lembur",
        blurb: "Commit terbaiknya keluar setelah yang lain menutup laptop.",
        why: "Jam paling ramainya {peakHour}, dan {nightShare}% commit yang terbaca masuk antara 22.00 dan 05.00.",
      },
      "shipper": {
        name: "Si Gaspol",
        blurb: "Kamu menyelesaikan perkara. Itu lebih langka daripada memulainya.",
        why: "{merged} dari {opened} pull request tembus merge, tingkat penyelesaiannya {mergeRate}%.",
      },
      "architect": {
        name: "Si Pendalam",
        blurb: "Satu alat, satu codebase, digali dalam-dalam alih-alih melebar.",
        why: "{topShare}% tahun kamu habis di {language}, dan cuma di {repos} repository.",
      },
      "maintainer": {
        name: "Si Perawat Kode",
        blurb: "Kamu meninggalkan codebase lebih rapi daripada saat menemukannya.",
        why: "{reviews} review kamu kerjakan; {added} baris ditulis, {deleted} dihapus.",
      },
      "explorer": {
        name: "Si Penjelajah",
        blurb: "Kamu mengikuti idenya, bukan repo tempat idenya lahir.",
        why: "{repos} repository dan {languages} bahasa dalam dua belas bulan.",
      },
      "grinder": {
        name: "Si Ulet",
        blurb: "Konsisten itu memang bakat utamanya.",
        why: "{streak} hari aktif beruntun, {days} hari kerja dalam setahun.",
      },
      "collector": {
        name: "Pemburu Star",
        blurb: "Kamu membaca lebih banyak kode daripada yang kamu tulis, dan selera itu kelihatan.",
        why: "{stars} repository kamu star, {commits} commit kamu kirim.",
      },
    },

    errors: {
      notConnected: "Sambungkan akun GitHub dulu untuk membuat kilas baliknya.",
      rateLimit: "GitHub menahan permintaan ini. Tunggu beberapa menit lalu coba lagi.",
      empty: "Tidak ada aktivitas commit publik untuk {year}. Coba tahun lain.",
      network: "Permintaannya tidak selesai. Cek koneksi kamu.",
      unknown: "Ada yang gagal waktu membaca tahun kamu.",
      authFailed: "GitHub membatalkan atau menolak masuk tadi. Tidak ada yang tersimpan.",
      authCancelled: "Layar izinnya ditutup sebelum selesai.",
      tryDemo: "Lihat contohnya saja",
      connect: "Sambungkan GitHub",
    },

    units: {
      commits: "{n} commit",
      repos: "{n} repo",
      days: "{n} hari",
      lines: "{n} baris",
      stars: "{n} star",
    },
  },
};

export type Dictionary = typeof dict.en;

/** structural parity guard: adding a key to one locale forces the other */
type _Parity = [Dictionary, typeof dict.id] extends [typeof dict.id, Dictionary] ? true : false;
export const __parity: _Parity = true;

function lookup(key: string, locale: Locale): unknown {
  let node: unknown = dict[locale] as unknown;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null || !(part in node)) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return node;
}

export function t(key: string, locale: Locale, vars?: Record<string, string | number>): string {
  const node = lookup(key, locale);
  if (typeof node !== "string") return key;
  if (!vars) return node;
  return node.replace(/\{(\w+)\}/g, (m, name: string) =>
    name in vars ? String(vars[name]) : m,
  );
}

/** for the list-shaped copy (card grids, faq, privacy bullets) */
export function list<T>(key: string, locale: Locale): T[] {
  const node = lookup(key, locale);
  return Array.isArray(node) ? (node as T[]) : [];
}

/** pick the browser language once, defaulting to English */
export function detectLocale(): Locale {
  if (typeof navigator === "undefined") return "en";
  const stored = (() => {
    try {
      return localStorage.getItem("gw_locale");
    } catch {
      return null;
    }
  })();
  if (stored === "en" || stored === "id") return stored;
  const tag = (navigator.languages?.[0] ?? navigator.language ?? "en").toLowerCase();
  return tag.startsWith("id") || tag.startsWith("ms") ? "id" : "en";
}

export function persistLocale(locale: Locale) {
  try {
    localStorage.setItem("gw_locale", locale);
    document.documentElement.lang = locale;
  } catch {
    /* private mode */
  }
}

export function nf(locale: Locale): Intl.NumberFormat {
  return new Intl.NumberFormat(locale === "id" ? "id-ID" : "en-US");
}

/**
 * The deck numbers its cards in words. Spelled out here rather than stored per
 * beat, because a hardcoded "Card eight" drifts the moment a beat moves.
 */
const CARD_WORDS: Record<Locale, string[]> = {
  en: [
    "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
    "ten", "eleven", "twelve", "thirteen", "fourteen",
  ],
  id: [
    "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan",
    "sepuluh", "sebelas", "dua belas", "tiga belas", "empat belas",
  ],
};

export function cardWord(n: number, locale: Locale): string {
  return CARD_WORDS[locale][n - 1] ?? String(n);
}

/** Indonesian reads better with dot-thousands inline, so compact is explicit */
export function compact(n: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "id" ? "id-ID" : "en-US", {
    notation: n >= 10_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(n);
}

export function formatDay(date: string | null, locale: Locale): string {
  if (!date) return "";
  const d = new Date(`${date}T00:00:00`);
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "long",
  }).format(d);
}
