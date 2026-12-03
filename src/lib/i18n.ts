export type Locale = "en" | "id";

export const LOCALES: { id: Locale; label: string }[] = [
  { id: "en", label: "English" },
  { id: "id", label: "Bahasa Indonesia" },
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
      beats: "What you get",
      how: "How it works",
      privacy: "Privacy",
      faq: "Questions",
      signIn: "Sign in with GitHub",
      signedIn: "Continue as {login}",
      cta: "See my year",
      signOut: "Sign out",
    },

    hero: {
      badge: "Read-only. Public repos. Nothing stored.",
      line1: "Press play",
      line2: "on your commit graph",
      sub: "githubWrap turns a year of public repositories into thirteen cards you actually want to share. Commits, languages, streaks, the hour you ship, and one verdict on what kind of engineer the numbers say you are.",
      primary: "See my coding year",
      secondary: "Watch an example first",
      note: "You pick the account, we only read what is already public.",
      scroll: "Scroll",
      demoRibbon: "Example wrap",
    },

    marquee: {
      items: [
        "commits",
        "pull requests",
        "night pushes",
        "language mix",
        "streaks",
        "stars given",
        "repos born",
        "lines deleted",
        "reviews",
        "busiest month",
      ],
    },

    beats: {
      kicker: "The thirteen cards",
      title: "A year in code has an arc. This follows it.",
      sub: "Every card is computed from your own event stream. Nothing is templated flattery, and a card with no data behind it gets skipped instead of padded.",
      items: [
        { n: "01", title: "Total commits", body: "How much you actually shipped, counted per repository rather than guessed from a green grid." },
        { n: "02", title: "Your language", body: "The one that carried most of your year, and the full mix underneath it." },
        { n: "03", title: "Home base", body: "The repository you returned to more than any other." },
        { n: "04", title: "Your rhythm", body: "Busiest month, your day of the week, and the longest unbroken run you managed." },
        { n: "05", title: "Your hour", body: "The clock face you write most code at, in your own timezone." },
        { n: "06", title: "Lines in, lines out", body: "Volume added and deleted, because rewriting is also progress." },
        { n: "07", title: "Shipping", body: "Pull requests opened, merged, issues filed, reviews given." },
        { n: "08", title: "Taste", body: "What you starred, and how many stars your own work collected back." },
        { n: "09", title: "The verdict", body: "One archetype out of eight, decided by measured behaviour rather than a quiz." },
      ],
    },

    how: {
      kicker: "Four steps",
      title: "From authorise to shareable in about half a minute",
      steps: [
        {
          n: "01",
          title: "Allow the public read",
          body: "GitHub asks for no repository scope. The consent screen shows exactly that: nothing private is available to us.",
        },
        {
          n: "02",
          title: "We walk your year",
          body: "Every public repository you touched in the year gets counted, then the busiest ones get read in detail for timestamps and lines.",
        },
        {
          n: "03",
          title: "Cards get built",
          body: "Totals, histograms, streaks and the archetype are computed in your browser from the data we fetched. Progress is live, not a spinner.",
        },
        {
          n: "04",
          title: "Share the one you like",
          body: "Export any card as a clean image sized for Stories, or save the summary card with your handle on it.",
        },
      ],
    },

    privacy: {
      kicker: "What we touch",
      title: "The permission list is genuinely short",
      points: [
        "No repository scope. Public data only, which is what an unauthenticated visitor can already see.",
        "Your token is encrypted into an httpOnly cookie. Page scripts never receive it.",
        "We do not write to GitHub. The API calls this app can make are read-only by construction.",
        "Nothing is persisted. No database of user statistics, no analytics on your repositories.",
        "One button revokes the whole thing at github.com/settings/connections.",
      ],
      footnote: "Rate limits mean a very busy account takes longer than a quiet one. Nothing gets skipped silently, the card tells you when coverage was partial.",
    },

    picker: {
      kicker: "Pick a year",
      title: "The wrap runs per year",
      sub: "Pick the window before authorising so the counters line up with the year you mean.",
      label: "Wrap year",
      confirm: "Build my wrap",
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
      kicker: "Example wrap",
      title: "Three of the thirteen cards, rendered from real numbers",
      sub: "These are live components fed by the demo dataset, not screenshots.",
    },

    langs: {
      kicker: "GitHub colours",
      title: "Languages come from your repositories, not a guess",
      sub: "Chip and bar colours follow the language GitHub reports for each repository, so the stack card matches your repository sidebar.",
    },

    archetypes: {
      kicker: "Eight of them",
      title: "The verdict is a label you can argue with",
      sub: "Every archetype is scored from measured behaviour, and the card shows the numbers that decided it.",
    },

    final: {
      title: "Your year is already on GitHub",
      sub: "It just has never been played back to you before.",
      primary: "See my coding year",
      secondary: "Watch an example",
      fine: "Takes about thirty seconds. Public repositories only.",
    },

    footer: {
      tag: "A year in review for people who push code instead of playlists.",
      mark: "githubWrap",
      meaning:
        "The mark is a commit graph curled into a reel: three branches, one loop, the whole year played back.",
      legal: "Not affiliated with GitHub or Spotify. GitHub is a trademark of its owners.",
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
      closeAria: "Close the wrap",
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
        eyebrow: "Card one",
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
        eyebrow: "Card two",
        line: "You lived in",
        value: "{lang}",
        sub: "{pct}% of everything you pushed this year.",
        none: "No language signal on your public work this year.",
        arc: "of your year",
        second: "Runner-up: {lang} at {pct}%.",
      },
      stack: {
        eyebrow: "Card three",
        line: "Your stack",
        sub: "Weighted by the repositories you actually pushed to.",
        only: "You worked in one language this year.",
      },
      topRepo: {
        eyebrow: "Card four",
        line: "Home base",
        sub: "{n} commits in {repo}.",
        detail: "More than anywhere else you touched this year.",
        fork: "You did most of your work inside a fork.",
        board: "Where the year actually went",
        noLang: "no language set",
      },
      streak: {
        eyebrow: "Card five",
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
        eyebrow: "Card six",
        dial: "peak hour",
        ticks: ["12a", "6a", "12p", "6p"],
        line: "You code at {hour}",
        sub: "Your busiest hour, in your own timezone. {weekday} is your day.",
        note: "Local time on this device, not UTC.",
        week: "Rhythm by weekday",
      },
      lines: {
        eyebrow: "Card seven",
        line: "{add} added",
        second: "{del} deleted",
        sub: "Net {net} lines across your busiest repositories.",
        unknown: "Diff volume is not available for your public repositories this year.",
        cleaner: "You deleted more than you wrote. That is maintenance, not regression.",
        ratioAdd: "lines added",
        ratioDel: "lines deleted",
      },
      shipping: {
        eyebrow: "Card eight",
        unit: "pull requests",
        line: "{opened} pull requests",
        sub: "{merged} of them merged, {issues} issues opened, {reviews} reviews given.",
        quiet: "You worked mostly outside pull requests this year.",
        arc: "merge rate",
        chipMerged: "merged",
        chipIssues: "issues opened",
        chipReviews: "reviews given",
      },
      taste: {
        eyebrow: "Card nine",
        line: "You handed out",
        value: "{n}",
        unit: "stars",
        sub: "Your own public work collected {earned} back.",
        loud: "Loudest thing you starred: {repo}.",
        none: "No starring activity this year.",
      },
      born: {
        eyebrow: "Card ten",
        unit: "new repositories",
        line: "{n} new repositories",
        sub: "Started in {year}. {kept} of them got real work after the first commit.",
        none: "You did not start anything new this year. Everything went into existing work.",
        ratioKept: "still active",
        ratioRest: "stopped at the start",
      },
      persona: {
        eyebrow: "Card eleven",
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
        note: "Instagram and Threads save the card first: their web composer has no file picker. X, Facebook and Telegram open with the caption already typed.",
        captionTail: "My GitHub year, wrapped by githubWrap.",
        targets: {
          whatsapp: "WhatsApp",
          instagram: "Instagram",
          x: "X",
          threads: "Threads",
          facebook: "Facebook",
          telegram: "Telegram",
        },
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
        caption: "Made with githubWrap",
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
      notConnected: "Connect your GitHub account to build the wrap.",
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
      beats: "Isi wrap-nya",
      how: "Cara kerjanya",
      privacy: "Privasi",
      faq: "Pertanyaan",
      signIn: "Masuk lewat GitHub",
      signedIn: "Lanjut sebagai {login}",
      cta: "Lihat tahunku",
      signOut: "Keluar",
    },

    hero: {
      badge: "Baca saja. Repo publik. Tidak nyimpan apa-apa.",
      line1: "Putar",
      line2: "commit graph kamu",
      sub: "githubWrap mengubah setahun repo publik jadi tiga belas kartu yang enak dibagikan. Commit, bahasa, streak, jam kamu paling produktif, sampai satu kesimpulan soal gaya nulis kode kamu.",
      primary: "Lihat kilas balik coding-mu",
      secondary: "Lihat contoh dulu",
      note: "Kamu yang izinkan, kami cuma baca yang memang sudah publik.",
      scroll: "Geser",
      demoRibbon: "Contoh wrap",
    },

    marquee: {
      items: [
        "commit",
        "pull request",
        "push tengah malam",
        "campuran bahasa",
        "streak",
        "star yang dikasih",
        "repo baru",
        "baris dihapus",
        "review",
        "bulan paling ramai",
      ],
    },

    beats: {
      kicker: "Tiga belas kartu",
      title: "Setahun coding punya alur. Ini ikut alurnya.",
      sub: "Setiap kartu dihitung dari data kamu sendiri. Tidak ada pujian template, dan kartu yang datanya kosong dilewati, bukan diisi karangan.",
      items: [
        { n: "01", title: "Total commit", body: "Seberapa banyak yang benar-benar kamu kirim, dihitung per repo, bukan ditebak dari kotak hijau." },
        { n: "02", title: "Bahasa utama", body: "Bahasa yang paling banyak menemani kerja kamu setahun, plus campuran lengkap di bawahnya." },
        { n: "03", title: "Markas", body: "Repo yang paling sering kamu buka dan paling sering kamu kirim." },
        { n: "04", title: "Ritme", body: "Bulan paling ramai, hari andalan, dan runtutan terpanjang yang berhasil kamu jaga." },
        { n: "05", title: "Jam kerja", body: "Jam berapa kamu paling banyak mengirim kode, pakai zona waktu perangkatmu sendiri." },
        { n: "06", title: "Baris masuk, baris keluar", body: "Total tambahan dan penghapusan, karena menulis ulang juga bagian dari progres." },
        { n: "07", title: "Pengiriman", body: "Pull request yang dibuka, yang tembus merge, issue yang dibuat, review yang kamu kerjakan." },
        { n: "08", title: "Selera", body: "Repo yang kamu star, dan berapa star yang kerja kamu sendiri dapatkan balik." },
        { n: "09", title: "Kesimpulan", body: "Satu arketipe dari delapan, ditentukan oleh perilaku yang terukur, bukan kuis." },
      ],
    },

    how: {
      kicker: "Empat langkah",
      title: "Dari izin sampai bisa dibagikan, sekitar setengah menit",
      steps: [
        {
          n: "01",
          title: "Bolehkan akses publik",
          body: "Aplikasi ini tidak meminta scope repository. Layar izin GitHub menunjukkan itu dengan jelas: yang privat tidak bisa kami baca.",
        },
        {
          n: "02",
          title: "Kami telusuri setahunmu",
          body: "Semua repo publik yang kamu sentuh tahun itu dihitung lebih dulu, lalu yang paling ramai dibaca detailnya buat timestamp dan jumlah baris.",
        },
        {
          n: "03",
          title: "Kartunya disusun",
          body: "Total, histogram, streak, dan arketipe dihitung di browser kamu dari data yang baru diambil. Kemajuannya nyata, bukan spinner kosong.",
        },
        {
          n: "04",
          title: "Bagikan yang kamu suka",
          body: "Unduh kartu mana pun jadi gambar berukuran Story, atau simpan kartu ringkasan yang sudah ada username kamu di situ.",
        },
      ],
    },

    privacy: {
      kicker: "Yang bisa disentuh",
      title: "Daftar izinnya memang pendek",
      points: [
        "Tanpa scope repository. Hanya data publik, persis yang sudah bisa dilihat siapa pun tanpa login.",
        "Token kamu disalin terenkripsi ke cookie httpOnly. Script di halaman tidak pernah menerimanya.",
        "Aplikasi ini tidak menulis apa pun ke GitHub. Semua endpoint yang bisa dipanggil bersifat baca-saja.",
        "Tidak ada yang disimpan permanen. Tidak ada database statistik pengguna, tidak ada analitik tentang repo kamu.",
        "Satu tombol di github.com/settings/connections mencabut semuanya kapan pun.",
      ],
      footnote: "Akun yang sangat sibuk butuh waktu lebih lama daripada yang sepi. Tidak ada yang disembunyikan: kalau cakupannya sebagian, kartunya bilang begitu.",
    },

    picker: {
      kicker: "Pilih tahunnya",
      title: "Wrap ini jalan per tahun",
      sub: "Tentukan periodenya sebelum izin, supaya angkanya cocok dengan tahun yang kamu maksud.",
      label: "Tahun",
      confirm: "Bikin wrap-ku",
      demo: "Lihat contohnya dulu",
      close: "Tutup",
      live: "masih jalan",
      done: "sudah tutup",
      note: "GitHub hanya menyimpan riwayat commit yang terjangkau dari default branch. Kerja yang masih mengendap di branch lain tidak dihitung, dan aplikasinya bilang terus terang, bukan menggelembungkan angka.",
    },

    faq: {
      kicker: "Pertanyaan",
      title: "Yang sering ditanya, dijawab lurus",
      items: [
        {
          q: "Kenapa harus login segala?",
          a: "GitHub membatasi permintaan tanpa login sampai enam puluh per jam. Itu jauh dari cukup untuk membaca setahun repository. Dengan token, batasnya naik dan commit bisa dihitung per repo, bukan ditaksir.",
        },
        {
          q: "Bisa lihat repo privat saya?",
          a: "Tidak. Aplikasi ini tidak meminta scope repository, jadi token yang diterima memang tidak mampu membaca data privat walaupun dicoba. Semua jalur yang bisa dipanggil server ada di daftar tetap.",
        },
        {
          q: "Kok angka saya kecil?",
          a: "Commit dihitung per repository pada default branch dan disaring sesuai identitas penulisnya. Merge yang di-squash, rebase, dan commit dengan email lain akan terbaca sebagai milik orang lain.",
        },
        {
          q: "Musiknya dari mana?",
          a: "Dibangkitkan langsung di browser lewat Web Audio API dari pola orisinal yang pendek. Tidak ada file audio yang perlu dilisensikan, jadi Story kamu tidak akan kena bisu.",
        },
        {
          q: "Tahun depan masih bisa?",
          a: "Bisa, tahunnya cuma parameter. Tidak ada bagian dari model datanya yang khusus 2026.",
        },
        {
          q: "Gambar kartunya boleh dibawa?",
          a: "Kartu mana pun bisa diekspor ke PNG resolusi Story langsung dari browser kamu. Username dan tahun ikut digambar di kartunya, jadi tetap ada atribusinya kalau berkeliling.",
        },
      ],
    },

    gallery: {
      kicker: "Contoh wrap",
      title: "Tiga dari tiga belas kartu, dirender dari angka sungguhan",
      sub: "Ketiganya komponen asli yang diisi data contoh, bukan tangkapan layar.",
    },

    langs: {
      kicker: "Warna GitHub",
      title: "Bahasa diambil dari repository-mu, bukan dari tebakan",
      sub: "Warna chip dan batangnya mengikuti bahasa yang GitHub laporkan untuk tiap repository, jadi kartu stack-nya cocok dengan sidebar repository-mu.",
    },

    archetypes: {
      kicker: "Ada delapan",
      title: "Hasil penilaiannya boleh kamu bantah",
      sub: "Setiap arketipe diskor dari perilaku yang terukur, dan kartunya memperlihatkan angka yang memutuskannya.",
    },

    final: {
      title: "Setahun kamu sudah ada di GitHub",
      sub: "Cuma belum pernah diputar balik ke kamu.",
      primary: "Lihat kilas balik coding-mu",
      secondary: "Lihat contoh",
      fine: "Sekitar tiga puluh detik. Hanya repo publik.",
    },

    footer: {
      tag: "Kilas balik setahun untuk orang yang mengirim kode, bukan playlist.",
      mark: "githubWrap",
      meaning:
        "Tandanya graph commit yang digulung jadi rol film: tiga branch, satu loop, setahun yang diputar ulang.",
      legal: "Tidak berafiliasi dengan GitHub maupun Spotify. GitHub merek dagang milik pemiliknya.",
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
        detail: "Mengambil timestamp dan baris",
        social: "Star, pull request, review",
        done: "Menyusun kartunya",
        error: "Ada yang gagal",
      },
      tips: [
        "Batas GitHub dihitung per jam, bukan per sesi.",
        "Akun besar memang lebih lama. Itu wajar.",
        "Semua angka di layar berikutnya berasal dari respons API yang nyata.",
      ],
      calls: "panggilan API",
      cancel: "Hentikan",
      retry: "Coba lagi",
    },

    deck: {
      progressAria: "Kartu {current} dari {total}",
      nextAria: "Kartu berikutnya",
      prevAria: "Kartu sebelumnya",
      closeAria: "Tutup wrap",
      muteOn: "Suara menyala",
      muteOff: "Bisukan",
      restart: "Putar ulang",
      partial: "Dari {n} commit yang berhasil dibaca",

      intro: {
        eyebrow: "Edisi {year}",
        title: "{name}, ini tahun kamu dalam bentuk kode",
        titleNoName: "Ini tahun kamu dalam bentuk kode",
        sub: "{repos} repository. {days} hari aktif. Satu rangkaian kartu.",
        cta: "Mulai",
      },
      commits: {
        eyebrow: "Kartu satu",
        line: "Kamu mengirim",
        value: "{n}",
        unit: "commit",
        sub: "di {repos} repository sepanjang {year}.",
        up: "Naik {pct}% dari tahun lalu",
        down: "{pct}% lebih sepi dari tahun lalu",
        flat: "Volume hampir sama dengan tahun lalu",
        unknown: "Tahun lalu belum bisa dibandingkan",
        perDay: "Itu {n} tiap hari kamu benar-benar muncul",
      },
      topLanguage: {
        eyebrow: "Kartu dua",
        line: "Kamu paling sering di",
        value: "{lang}",
        sub: "{pct}% dari semua yang kamu kirim tahun ini.",
        none: "Tidak ada sinyal bahasa dari kerja publikmu tahun ini.",
        arc: "dari kodemu",
        second: "Peringkat dua: {lang} di {pct}%.",
      },
      stack: {
        eyebrow: "Kartu tiga",
        line: "Stack kamu",
        sub: "Dihitung dari repo yang benar-benar kamu kirimi.",
        only: "Tahun ini kamu cuma pakai satu bahasa.",
      },
      topRepo: {
        eyebrow: "Kartu empat",
        line: "Markas",
        sub: "{n} commit di {repo}.",
        detail: "Lebih banyak daripada repo mana pun yang kamu sentuh tahun ini.",
        fork: "Sebagian besar kerja kamu justru berada di dalam fork.",
        board: "Ke mana tahun kamu pergi",
        noLang: "belum ada bahasa",
      },
      streak: {
        eyebrow: "Kartu lima",
        unit: "hari beruntun",
        month: "Bulan paling ramai: {month}",
        line: "{n} hari berturut-turut",
        sub: "Runtutan terpanjangmu, mulai {date}.",
        short: "Kamu mengirim kode pada {days} hari berbeda tahun ini.",
        none: "Tidak ada riwayat commit yang terjangkau untuk tahun ini.",
        legendLess: "sepi",
        legendMore: "ramai",
      },
      hours: {
        eyebrow: "Kartu enam",
        dial: "jam puncak",
        ticks: ["00", "06", "12", "18"],
        line: "Jam coding kamu {hour}",
        sub: "Jam paling ramai, memakai zona waktu perangkatmu. Hari {weekday} paling padat.",
        note: "Waktu lokal perangkat, bukan UTC.",
        week: "Irama per hari",
      },
      lines: {
        eyebrow: "Kartu tujuh",
        line: "{add} ditambah",
        second: "{del} dihapus",
        sub: "Selisih {net} baris dari repository paling sibukmu.",
        unknown: "Volume diff tidak tersedia untuk repo publikmu tahun ini.",
        cleaner: "Lebih banyak yang kamu hapus daripada tulis. Itu perapian, bukan mundur.",
        ratioAdd: "baris masuk",
        ratioDel: "baris keluar",
      },
      shipping: {
        eyebrow: "Kartu delapan",
        unit: "pull request",
        line: "{opened} pull request",
        sub: "{merged} tembus merge, {issues} issue dibuat, {reviews} review dikerjakan.",
        quiet: "Tahun ini kamu lebih banyak kerja di luar pull request.",
        arc: "tingkat merge",
        chipMerged: "ke-merge",
        chipIssues: "issue dibuat",
        chipReviews: "review dikerjakan",
      },
      taste: {
        eyebrow: "Kartu sembilan",
        line: "Kamu memberi",
        value: "{n}",
        unit: "star",
        sub: "Kerja publikmu sendiri mengumpulkan {earned} star.",
        loud: "Yang paling besar di antara yang kamu star: {repo}.",
        none: "Tidak ada aktivitas star tahun ini.",
      },
      born: {
        eyebrow: "Kartu sepuluh",
        unit: "repository baru",
        line: "{n} repository baru",
        sub: "Dimulai di {year}. {kept} di antaranya lanjut dikerjakan setelah commit pertama.",
        none: "Tidak ada yang baru dimulai tahun ini. Semua masuk ke kerja yang sudah ada.",
        ratioKept: "masih jalan",
        ratioRest: "langsung berhenti",
      },
      persona: {
        eyebrow: "Kartu sebelas",
        line: "Kamu ini",
        value: "{persona}",
        runnerUp: "Peringkat dua: {persona}",
      },
      share: {
        title: "Bagikan kartu ini",
        sub: "Hasilnya keluar 1080px, siap buat Story maupun feed.",
        close: "Tutup",
        backdrop: "Tutup panel berbagi",
        captionLabel: "Caption",
        native: "Bagikan lewat aplikasi",
        working: "Merender",
        download: "Unduh PNG",
        copy: "Salin caption",
        copied: "Caption sudah disalin",
        note: "Instagram dan Threads menyimpan kartunya lebih dulu, karena composer web mereka tidak punya pemilih berkas. X, Facebook, dan Telegram terbuka dengan caption yang sudah terisi.",
        captionTail: "Setahun ngoding di GitHub, dirangkum githubWrap.",
        targets: {
          whatsapp: "WhatsApp",
          instagram: "Instagram",
          x: "X",
          threads: "Threads",
          facebook: "Facebook",
          telegram: "Telegram",
        },
      },
      summary: {
        eyebrow: "Kartunya",
        title: "{name}, {year}",
        sub: "Disimpan jadi satu gambar, lengkap dengan username.",
        download: "Simpan kartu",
        copying: "Merender",
        share: "Bagikan",
        copied: "Tautan disalin",
        copyLink: "Salin tautan",
        caption: "Dibuat dengan githubWrap",
        statCommits: "commit",
        statRepos: "repo",
        statDays: "hari aktif",
        statStreak: "hari beruntun",
        statLang: "bahasa utama",
        statPersona: "arketipe",
      },
    },

    persona: {
      "fullstack": {
        name: "Si Fullstack",
        blurb: "Pindah dari depan ke belakang tanpa ragu.",
        why: "{languages} bahasa kamu pakai setahun, dan tidak ada satu pun yang menguasai lebih dari {topShare}%.",
      },
      "night-owl": {
        name: "Kaum Lembur",
        blurb: "Commit terbaiknya keluar setelah yang lain tutup laptop.",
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
        name: "Juru Rawat Kode",
        blurb: "Codebase ditinggalkan dalam keadaan lebih rapi daripada saat ditemukan.",
        why: "{reviews} review kamu kerjakan; {added} baris ditulis, {deleted} dihapus.",
      },
      "explorer": {
        name: "Si Penjelajah",
        blurb: "Kamu mengikuti idenya, bukan repo tempat idenya lahir.",
        why: "{repos} repository dan {languages} bahasa dalam dua belas bulan.",
      },
      "grinder": {
        name: "Si Ulet",
        blurb: "Konsistensinya memang bakat utamanya.",
        why: "{streak} hari aktif beruntun, {days} hari kerja dalam setahun.",
      },
      "collector": {
        name: "Pemburu Star",
        blurb: "Kamu membaca lebih banyak kode daripada yang kamu tulis, dan selera itu kelihatan.",
        why: "{stars} repository kamu beri star, {commits} commit kamu kirim.",
      },
    },

    errors: {
      notConnected: "Sambungkan akun GitHub dulu untuk membuat wrap-nya.",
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
