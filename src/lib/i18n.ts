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
      langAria: "Language",
      cta: "See my year",
    },

    hero: {
      line1: "Press play",
      line2: "on your commit graph",
      sub: "GitHub Wrapped turns a year of public repositories into a deck of cards you actually want to share. Commits, languages, streaks, the hour you ship, who worked beside you, and one verdict.",
      primary: "See my coding year",
      secondary: "Watch an example first",
      note: "Give a username, and only what is already public gets read. No login, no token, nothing kept.",
    },

    picker: {
      kicker: "Who and when",
      title: "One handle, one year",
      sub: "Type the username or paste the profile link. Whichever account you name is the one that gets read.",
      handleLabel: "GitHub username",
      handlePh: "e.g. aryawp, or github.com/aryawp",
      handleBad: "That is not a GitHub username or a profile link.",
      label: "Year",
      confirm: "Build my year",
      demo: "Watch an example first",
      close: "Close",
      live: "running now",
      done: "closed",
      note: "GitHub only keeps commit history reachable from a default branch. Work still sitting unmerged on a side branch is not counted, and the app says so instead of inflating the number.",
      limit: "Anonymous reads are capped at sixty API calls an hour, so a large account can ask for a retry. That is GitHub being strict, not the year running out.",
    },

    faq: {
      kicker: "Questions",
      title: "Fair ones, answered straight",
      items: [
        {
          q: "Why did the login go away?",
          a: "A year of public repositories is public data, and GitHub answers questions about it without a token. Removing the sign-in also removes the thing worth stealing: this app now never holds a credential for your account.",
        },
        {
          q: "Can it see my private repositories?",
          a: "It could not even if it wanted to. There is no token in the request, so private data is unreachable rather than merely off limits. Every path the server may call sits on a fixed allowlist.",
        },
        {
          q: "It worked a minute ago and now it fails.",
          a: "Every visitor shares one pool of sixty unauthenticated requests an hour from this server, and a big account burns through a lot of it. Wait for the window to reset, or try a narrower year.",
        },
        {
          q: "Why does my number look low?",
          a: "Commits are counted per repository against the default branch and filtered to your author identity. Squashed merges, rebases and commits authored under a different email will read as someone else.",
        },
        {
          q: "What is the music?",
          a: "Generated in the browser by the Web Audio API from a short original pattern. There is no audio file to license, so nothing here can get your Story muted.",
        },
        {
          q: "Can I take the images with me?",
          a: "Any card exports to PNG at story resolution from your own browser session, and the whole deck can be filmed into one vertical video. The handle and year are drawn onto the card, so it stays attributed if it travels.",
        },
      ],
    },

    gallery: {
      kicker: "Example cards",
      title: "Three of the seventeen cards, rendered from real numbers",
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
        identity: "Finding the account",
        repos: "Collecting the repositories",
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
      partialRead: "{count} repos left unread — GitHub ran out of requests, so this year is shorter than it was",
      nextAria: "Next card",
      scrollHint: "Scroll for the next beat",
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
      home: {
        line: "You had a second address",
        first: "home base",
        second: "second home",
        sub: "{pct}% of the year went through this door.",
        detail: "{n} commits, second only to {first}.",
        noDesc: "No description. You already knew what it was for.",
        lang: "Written mostly in {lang}.",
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
        line: "Both hands, counted",
        net: "net {n}",
        sub: "Net {net} lines, across the repositories you pushed to.",
        unknown: "Diff volume is not available for your public repositories this year.",
        cleaner: "You deleted more than you wrote. That is a codebase getting lighter, not a year wasted.",
        equal: "You wrote and removed almost the same amount. That is rewriting, not resting.",
        ratioAdd: "lines in",
        ratioDel: "lines out",
      },
      night: {
        line: "{pct}% of your commits landed after 23:00",
        soft: "You mostly slept. {pct}% of the year came after 23:00.",
        arc: "after 23:00",
        late: "The latest one you can prove is at {hour}.",
        chipDeep: "past midnight",
        chipNights: "nights used",
        chipRun: "in a row",
        run: "The longest stretch was {run} nights running, from {date}.",
        solo: "Not one of those nights followed another.",
        note: "Counted from the commits whose timestamp GitHub still serves.",
        ticks: ["22:00", "05:00"],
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
      peers: {
        line: "Your year had witnesses",
        sub: "{n} people show up beside your name in the activity feed.",
        viaPr: "same pull request",
        viaIssue: "same issue",
        viaReview: "reviewed your code",
        viaRepo: "pushed to your repo",
        note: "GitHub keeps roughly ninety days of events, so this is a window rather than the whole year.",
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
        stage: "Coding-wise, {stage}.",
        sinceCommit: "Measured from your oldest public commit: {label}.",
        sinceRepo: "No commit older is public, so this starts at your first repository: {label}.",
        sinceAccount: "Nothing older is public, so this one starts at your signup: {label}.",
        ticksCommit: "Not the account's age — {n} days of commits that actually exist",
        ticksRepo: "{n} days since your oldest public repository existed",
        ticksAccount: "{n} days since the account opened, and no work older than that is public",
        quiet: "{quiet} of those years left no public trace",
        until: "counted to the last day of {year}",
        stages: {
          newbie: "a first-semester student who has just met the terminal",
          secondSemester: "a second-semester student",
          fourthSemester: "a fourth-semester student",
          sixthSemester: "a sixth-semester student",
          finalYear: "a final-year student mid-thesis",
          graduate: "a fresh graduate at their first job",
          junior: "a junior who has stopped asking constantly",
          mid: "a mid-level — the one the juniors ask",
          senior: "a senior whose code gets read",
          veteran: "a veteran who has outlived a few frameworks",
          contemporary: "as old as GitHub itself",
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
        reel: "Save all 17 cards as a video",
        reelUnsupported: "This browser has no video recorder, so the card exports as a PNG.",
        note: "A post that takes an image you never uploaded gets the card saved first. The sheet says which.",
        captionTail: "My GitHub year in seventeen cards, by GitHub Wrapped.",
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
        eyebrow: "The year, closed",
        title: "{name}, {year}",
        download: "Save card",
        copying: "Rendering",
        share: "Share",
        copied: "Link copied",
        copyLink: "Copy link",
        caption: "Made with GitHub Wrapped",
        headline: "commits, across {days} days you showed up",
        shape: "The shape of the year",
        closing: "From the first commit to the last, you were {persona}.",
        statRepos: "repos",
        statDays: "active days",
        statStreak: "day streak",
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
      noUser: "Type the GitHub username you want wrapped.",
      notFound: "GitHub has no user called {login}.",
      rateLimit: "GitHub throttled this run. Anonymous reads get sixty requests an hour, so wait a few minutes and try again.",
      empty: "No public commit activity found for {login} in {year}. Try another year.",
      network: "The request did not finish. Check your connection.",
      unknown: "Something went wrong while reading that year.",
      tryDemo: "Watch the example instead",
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
      langAria: "Bahasa",
      cta: "Lihat tahunku",
    },

    hero: {
      line1: "Kilas balik",
      line2: "setahun commit kamu",
      sub: "Setahun repo publik kamu, dirangkum jadi tumpukan kartu yang enak dibagikan. Ada commit, bahasa, streak, jam kamu paling produktif, siapa saja yang kerja bareng kamu, dan satu kesimpulan.",
      primary: "Lihat tahunku",
      secondary: "Lihat contoh dulu",
      note: "Cukup tulis username. Yang dibaca cuma yang sudah publik: tanpa login, tanpa token, tanpa apa pun yang kami simpan.",
    },

    picker: {
      kicker: "Siapa dan kapannya",
      title: "Satu username, satu tahun",
      sub: "Tulis username‑nya atau tempel tautan profilnya. Akun yang kamu sebut itu yang kami baca.",
      handleLabel: "Username GitHub",
      handlePh: "misal aryawp, atau github.com/aryawp",
      handleBad: "Itu bukan username atau tautan profil GitHub.",
      label: "Tahun",
      confirm: "Bikin kilas balikku",
      demo: "Lihat contohnya dulu",
      close: "Tutup",
      live: "masih jalan",
      done: "sudah tutup",
      note: "GitHub hanya menyimpan riwayat commit yang terjangkau dari default branch. Kerja yang masih menumpuk di branch lain tidak dihitung, dan angkanya tidak dibesar‑besarkan.",
      limit: "Baca tanpa login dibatasi enam puluh panggilan API per jam, jadi akun besar bisa minta ulangan. Itu GitHub yang pelit, bukan tahunmu yang habis.",
    },

    faq: {
      kicker: "Pertanyaan",
      title: "Yang sering ditanya",
      items: [
        {
          q: "Kenapa jadi tidak perlu login?",
          a: "Setahun repo publik itu datanya publik, dan GitHub memang menjawab pertanyaan tentang itu tanpa token. Menghapus login juga menghapus bagian yang paling berbahaya: aplikasi ini tidak lagi menyimpan kredensial apa pun milikmu.",
        },
        {
          q: "Bisa lihat repo privat saya?",
          a: "Tidak bisa, dan bukan karena tidak mau. Tanpa token, data privat memang tidak terjangkau. Server‑nya pun hanya boleh memanggil jalur yang sudah didaftarkan.",
        },
        {
          q: "Tadi jalan, sekarang gagal.",
          a: "Enam puluh permintaan per jam itu dibagi ke semua orang yang lewat server yang sama, dan akun besar menghabiskannya dengan cepat. Tunggu batasnya berputar, atau persempit tahunnya.",
        },
        {
          q: "Kok angka saya kecil?",
          a: "Commit dihitung per repository pada default branch dan disaring sesuai identitas penulisnya. Merge yang di‑squash, rebase, dan commit dengan email lain akan terbaca sebagai milik orang lain.",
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
          a: "Semua kartu bisa diekspor ke PNG resolusi Story langsung dari browser kamu, dan seluruh rangkaiannya bisa direkam jadi satu video vertikal. Username dan tahun ikut tercetak, jadi kreditnya tetap menempel kalau kartunya berkeliling.",
        },
      ],
    },

    gallery: {
      kicker: "Contoh kartu",
      title: "Tiga dari tujuh belas kartunya, semuanya dari angka asli",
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
        identity: "Mengenali akunnya",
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
      partialRead: "{count} repo belum sempat dibaca — jatah permintaan GitHub habis, jadi tahun ini terlihat lebih singkat",
      nextAria: "Kartu berikutnya",
      scrollHint: "Geser ke bawah untuk kartu berikutnya",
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
        perDay: "Rata‑rata {n} per hari saat kamu turun tangan",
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
        sub: "Dihitung dari repo yang kamu kerjakan sendiri.",
        only: "Tahun ini kamu cuma pakai satu bahasa.",
      },
      topRepo: {
        line: "Rumah utama",
        sub: "{n} commit di {repo}.",
        detail: "Lebih banyak dari repo mana pun yang kamu sentuh tahun ini.",
        fork: "Sebagian besar kerja kamu justru ada di dalam fork.",
        board: "Ke mana tahun kamu pergi",
        noLang: "belum ada bahasa",
      },
      home: {
        line: "Kamu punya rumah kedua",
        first: "rumah utama",
        second: "rumah kedua",
        sub: "{pct}% dari tahun kamu lewat pintu ini.",
        detail: "{n} commit, nomor dua setelah {first} di rumah utama.",
        noDesc: "Tanpa deskripsi. Kamu sendiri yang tahu ini buat apa.",
        lang: "Hampir seluruhnya {lang}.",
      },
      streak: {
        unit: "hari beruntun",
        month: "Bulan paling ramai: {month}",
        line: "{n} hari berturut‑turut",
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
        line: "Yang kamu tulis, yang kamu hapus",
        net: "selisih {n}",
        sub: "Selisih {net} baris, dari repo yang kamu kerjakan sendiri.",
        unknown: "Diff tidak tersedia untuk repo publikmu tahun ini.",
        cleaner: "Kamu menghapus lebih banyak daripada menulis. Itu codebase yang jadi lebih ringan, bukan tahun yang terbuang.",
        equal: "Yang ditulis dan yang dihapus hampir sama banyak. Itu menulis ulang, bukan berhenti.",
        ratioAdd: "baris masuk",
        ratioDel: "baris keluar",
      },

      night: {
        line: "{pct}% commit kamu keluar setelah jam 11 malam",
        soft: "Kamu masih manusia normal: {pct}% dari tahunnya keluar setelah jam 11 malam.",
        arc: "setelah 23.00",
        late: "Jam paling malam yang masih kebaca: {hour}.",
        chipDeep: "lewat tengah malam",
        chipNights: "malam terpakai",
        chipRun: "beruntun",
        run: "Rentang terpanjangnya {run} malam beruntun, mulai {date}.",
        solo: "Tidak ada dua malam yang berurutan di antaranya.",
        note: "Dihitung dari commit yang timestamp‑nya masih dikirim GitHub.",
        ticks: ["22.00", "05.00"],
      },
      shipping: {
        unit: "pull request",
        line: "Kamu membuka",
        sub: "{merged} di‑merge, {issues} issue dibuat, {reviews} review selesai.",
        quiet: "Tahun ini kamu lebih banyak kerja di luar pull request.",
        arc: "tingkat merge",
        chipMerged: "ke‑merge",
        chipIssues: "issue dibuat",
        chipReviews: "review selesai",
      },
      peers: {
        line: "Kamu tidak kerja sendiri",
        sub: "{n} orang muncul di feed aktivitas bareng nama kamu.",
        viaPr: "satu pull request",
        viaIssue: "satu issue",
        viaReview: "mereview kode kamu",
        viaRepo: "push ke repo kamu",
        note: "GitHub cuma menyimpan sekitar sembilan puluh hari aktivitas, jadi ini potongan, bukan setahun penuh.",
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
        line: "Umur ngoding kamu",
        stage: "Setara {stage}.",
        sinceCommit: "Diukur dari commit publik tertuamu: {label}.",
        sinceRepo: "Tidak ada commit yang lebih tua dan publik, jadi mulai dari repo pertama: {label}.",
        sinceAccount: "Tidak ada yang lebih tua dan publik, jadi hitungan ini pakai tanggal kamu daftar: {label}.",
        ticksCommit: "Bukan umur akun: {n} hari commit yang benar tercatat",
        ticksRepo: "{n} hari sejak repo publik tertuamu ada",
        ticksAccount: "{n} hari sejak akun ini dibuka, dan tidak ada kerja publik yang lebih tua",
        quiet: "{quiet} tahun di antaranya tidak meninggalkan jejak publik",
        until: "dihitung sampai akhir tahun {year}",
        stages: {
          newbie: "mahasiswa baru yang baru kenal terminal",
          secondSemester: "mahasiswa semester 2",
          fourthSemester: "mahasiswa semester 4",
          sixthSemester: "mahasiswa semester 6",
          finalYear: "mahasiswa tingkat akhir yang lagi skripsi",
          graduate: "lulusan baru di kantor pertama",
          junior: "junior yang nggak nanya terus",
          mid: "madya, tempat para junior nanya",
          senior: "senior yang kodenya dibaca orang",
          veteran: "veteran yang udah nguburin beberapa framework",
          contemporary: "setua GitHub itu sendiri",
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
          composer: "Composer‑nya terbuka dengan caption sudah terisi, dan kartunya ikut disimpan buat dilampirkan.",
        },
        reel: "Simpan 17 kartunya jadi video",
        reelUnsupported: "Browser ini tidak punya perekam video, jadi kartunya keluar sebagai PNG saja.",
        note: "Ada jaringan yang tidak mau menerima gambar langsung dari halaman. Untuk yang begitu, kartunya kami simpan lebih dulu.",
        captionTail: "Setahun ngoding di GitHub, jadi 17 kartu. Oleh GitHub Wrapped.",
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
        eyebrow: "Tutup tahun",
        title: "{name}, {year}",
        download: "Simpan kartu",
        copying: "Merender",
        share: "Bagikan",
        copied: "Tautan disalin",
        copyLink: "Salin tautan",
        caption: "Dibuat dengan GitHub Wrapped",
        headline: "commit, tersebar di {days} hari kamu muncul",
        shape: "Bentuk tahunmu",
        closing: "Dari commit pertama sampai terakhir, kamu {persona}.",
        statRepos: "repo",
        statDays: "hari aktif",
        statStreak: "hari beruntun",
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
        blurb: "Satu alat, satu codebase, digali dalam‑dalam alih‑alih melebar.",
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
      noUser: "Tulis dulu username GitHub yang mau dikilas balik.",
      notFound: "GitHub tidak punya user bernama {login}.",
      rateLimit: "GitHub menahan permintaan ini. Baca tanpa login cuma dapat enam puluh permintaan per jam, jadi tunggu beberapa menit lalu coba lagi.",
      empty: "Tidak ada aktivitas commit publik dari {login} di {year}. Coba tahun lain.",
      network: "Permintaannya tidak selesai. Cek koneksi kamu.",
      unknown: "Ada yang gagal waktu membaca tahun itu.",
      tryDemo: "Lihat contohnya saja",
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
    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen",
  ],
  id: [
    "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan",
    "sepuluh", "sebelas", "dua belas", "tiga belas", "empat belas", "lima belas", "enam belas", "tujuh belas",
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
