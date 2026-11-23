/*
 * AriadnevFeed prototype data and message catalogue.
 * Every figure here is SAMPLE DATA for design comparison only. Star counts,
 * scores and deltas are invented; repository names are used as realistic
 * placeholders and the numbers do not describe those projects.
 * Exposes one global: window.AV
 */
(function () {
  "use strict";

  // Deterministic pseudo-random generator so every direction renders identical data.
  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // 90 daily cumulative star counts ending at `stars`, shaped by `trend`.
  function history(stars, monthGain, seed, trend) {
    const r = rng(seed);
    const days = 90;
    const start = Math.max(0, stars - monthGain * 3.2);
    const pts = [];
    for (let i = 0; i < days; i++) {
      const t = i / (days - 1);
      let shape;
      if (trend === "spike") shape = 1 / (1 + Math.exp(-14 * (t - 0.72)));
      else if (trend === "steady") shape = t;
      else shape = Math.pow(t, 2.1); // accelerating
      const noise = (r() - 0.5) * monthGain * 0.04;
      pts.push(Math.round(start + (stars - start) * shape + noise));
    }
    pts[days - 1] = stars;
    for (let i = 1; i < days; i++) if (pts[i] < pts[i - 1]) pts[i] = pts[i - 1];
    return pts;
  }

  const rawRepos = [
    ["astral-sh", "uv", "Rust", 81240, 412, 2930, 9120, "steady", ["python", "tooling"],
      "An extremely fast Python package and project manager.",
      "Trình quản lý gói và dự án Python cực nhanh."],
    ["tauri-apps", "tauri", "Rust", 97410, 188, 1544, 5210, "steady", ["desktop", "rust"],
      "Build smaller, faster and more secure desktop and mobile apps with a web frontend.",
      "Dựng ứng dụng desktop và di động nhỏ, nhanh, an toàn hơn với giao diện web."],
    ["oven-sh", "bun", "Zig", 79880, 266, 1902, 6340, "steady", ["javascript", "runtime"],
      "Incredibly fast JavaScript runtime, bundler, test runner and package manager.",
      "Runtime JavaScript, bundler, test runner và trình quản lý gói rất nhanh."],
    ["ollama", "ollama", "Go", 148320, 903, 6120, 18400, "accelerating", ["ai", "llm"],
      "Get up and running with large language models locally.",
      "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn."],
    ["zed-industries", "zed", "Rust", 63150, 518, 3870, 11020, "accelerating", ["editor", "rust"],
      "Code at the speed of thought: a high-performance multiplayer code editor.",
      "Trình soạn code hiệu năng cao, nhiều người cùng sửa."],
    ["dotnet", "aspire", "C#", 5840, 142, 820, 2410, "spike", ["dotnet", "cloud"],
      "Tools, templates and packages for building observable, production-ready distributed apps.",
      "Công cụ, mẫu và gói để dựng ứng dụng phân tán quan sát được, sẵn sàng production."],
    ["TanStack", "router", "TypeScript", 11240, 96, 640, 1980, "steady", ["react", "typescript"],
      "Fully type-safe router with built-in data fetching, caching and URL state.",
      "Router type-safe hoàn toàn, có sẵn tải dữ liệu, cache và state trên URL."],
    ["valkey-io", "valkey", "C", 21730, 210, 1380, 3960, "spike", ["database", "cache"],
      "A flexible distributed key-value datastore optimised for caching.",
      "Kho key-value phân tán linh hoạt, tối ưu cho cache."],
    ["biomejs", "biome", "Rust", 19960, 131, 910, 2780, "steady", ["javascript", "tooling"],
      "A toolchain for web projects: format, lint and more in a fraction of a second.",
      "Bộ công cụ cho dự án web: format, lint và hơn thế trong tích tắc."],
    ["opentofu", "opentofu", "Go", 25410, 74, 520, 1610, "steady", ["infra", "iac"],
      "Declaratively manage your cloud infrastructure, open source and community-driven.",
      "Quản lý hạ tầng cloud theo kiểu khai báo, mã nguồn mở do cộng đồng dẫn dắt."],
    ["grafana", "grafana", "TypeScript", 69820, 88, 610, 1880, "steady", ["observability"],
      "The open and composable observability and data visualisation platform.",
      "Nền tảng quan sát và trực quan hoá dữ liệu mở, ghép nối được."],
    ["openiddict", "openiddict-core", "C#", 4920, 38, 296, 840, "accelerating", ["dotnet", "auth"],
      "Flexible and versatile OAuth 2.0 and OpenID Connect stack for .NET.",
      "Bộ OAuth 2.0 và OpenID Connect linh hoạt cho .NET."],
    ["shadcn-ui", "ui", "TypeScript", 89300, 344, 2310, 7020, "steady", ["react", "design"],
      "Beautifully designed components you can copy into your apps.",
      "Component đẹp sẵn, chép thẳng vào ứng dụng của bạn."],
    ["browser-use", "browser-use", "Python", 71880, 1240, 7480, 21500, "spike", ["ai", "agents"],
      "Make websites accessible for AI agents.",
      "Giúp AI agent dùng được các trang web."],
    ["vietnamese-nlp", "underthesea", "Python", 1720, 64, 402, 1130, "spike", ["nlp", "vietnamese"],
      "Vietnamese natural language processing toolkit.",
      "Bộ công cụ xử lý ngôn ngữ tự nhiên tiếng Việt."],
    ["rabbitmq", "rabbitmq-server", "Erlang", 12870, 22, 150, 470, "steady", ["messaging"],
      "Open source multi-protocol messaging broker.",
      "Message broker mã nguồn mở hỗ trợ nhiều giao thức."]
  ];

  const repos = rawRepos.map(function (r, i) {
    return {
      id: r[0] + "/" + r[1],
      owner: r[0],
      name: r[1],
      language: r[2],
      stars: r[3],
      delta: { day: r[4], week: r[5], month: r[6] },
      trend: r[7],
      topics: r[8],
      description: { en: r[9], vi: r[10] },
      history: history(r[3], r[6], 7 + i * 31, r[7])
    };
  });

  // Growth rate in percent over a period, used to rank.
  repos.forEach(function (repo) {
    repo.growth = {
      day: +(repo.delta.day / (repo.stars - repo.delta.day) * 100).toFixed(2),
      week: +(repo.delta.week / (repo.stars - repo.delta.week) * 100).toFixed(2),
      month: +(repo.delta.month / (repo.stars - repo.delta.month) * 100).toFixed(2)
    };
  });

  const languageColors = {
    Rust: "#dea584", Go: "#00add8", Zig: "#ec915c", "C#": "#9b6fe0", TypeScript: "#3178c6",
    C: "#8a8f98", Python: "#3572a5", Erlang: "#b83998"
  };

  // News items. lang is the item's original language and is never translated.
  const news = [
    { id: "n1", source: "hn", lang: "en", topic: "ai", minutesAgo: 18, score: 642, comments: 311,
      title: "Running a 70B model on a single consumer GPU with 2-bit quantisation",
      excerpt: "We benchmarked accuracy loss across five tasks and found the drop smaller than expected below 3 bits.",
      domain: "research.example.org" },
    { id: "n2", source: "rss", lang: "vi", topic: "dotnet", minutesAgo: 42, score: null, comments: null,
      title: "Outbox pattern trong .NET 10: tránh mất sự kiện khi RabbitMQ chập chờn",
      excerpt: "Bài viết đi qua cách lưu sự kiện cùng giao dịch, worker gửi lại và cách đảm bảo idempotent ở phía nhận.",
      domain: "blog.example.vn", feed: "Viblo" },
    { id: "n3", source: "release", lang: "en", topic: "tooling", minutesAgo: 65, score: null, comments: null,
      title: "astral-sh/uv 0.9: workspace lockfile sharing and faster resolver",
      excerpt: "Adds cross-platform lock sharing, a 2.3x faster resolver on cold caches and new `uv tool upgrade --all`.",
      domain: "github.com", repo: "astral-sh/uv", version: "0.9.0" },
    { id: "n4", source: "devto", lang: "en", topic: "frontend", minutesAgo: 96, score: 184, comments: 27,
      title: "Server functions as a BFF: keeping tokens out of the browser",
      excerpt: "A walk-through of moving OAuth token handling behind server functions in a TanStack Start app.",
      domain: "dev.to" },
    { id: "n5", source: "hn", lang: "en", topic: "database", minutesAgo: 130, score: 418, comments: 156,
      title: "PostgreSQL 19 beta: what UUID v7 as a default means for index locality",
      excerpt: "Time-ordered identifiers cut page splits on our write-heavy tables by 38 percent.",
      domain: "pg.example.com" },
    { id: "n6", source: "rss", lang: "vi", topic: "frontend", minutesAgo: 175, score: null, comments: null,
      title: "Thiết kế chữ cho giao diện tiếng Việt: dấu thanh, chiều cao dòng và font fallback",
      excerpt: "Dấu chồng như “ệ”, “ổ” cần khoảng trống phía trên; chọn line-height ít nhất 1,5 cho đoạn văn.",
      domain: "tapchi.example.vn", feed: "Tạp chí Lập trình" },
    { id: "n7", source: "release", lang: "en", topic: "dotnet", minutesAgo: 220, score: null, comments: null,
      title: "dotnet/aspire 13.1: Grafana dashboards and Valkey integration",
      excerpt: "New hosting integrations, OTLP over HTTP/protobuf by default and dashboard deep links.",
      domain: "github.com", repo: "dotnet/aspire", version: "13.1.0" },
    { id: "n8", source: "hn", lang: "en", topic: "security", minutesAgo: 260, score: 731, comments: 402,
      title: "A supply-chain attack hid in a test fixture for eight months",
      excerpt: "The payload lived in a binary fixture that only unpacked during release builds.",
      domain: "sec.example.net" },
    { id: "n9", source: "devto", lang: "en", topic: "ai", minutesAgo: 310, score: 96, comments: 14,
      title: "Bring your own key: designing AI features users actually pay for themselves",
      excerpt: "Encrypt at rest, never log, and block private-network endpoints before you call them.",
      domain: "dev.to" },
    { id: "n10", source: "rss", lang: "vi", topic: "infra", minutesAgo: 380, score: null, comments: null,
      title: "OpenTofu với state trên R2: cấu hình khoá và sao lưu",
      excerpt: "Hướng dẫn dùng backend S3-compatible của Cloudflare R2, bật versioning và chặn apply song song.",
      domain: "devops.example.vn", feed: "DevOps VN" },
    { id: "n11", source: "hn", lang: "en", topic: "frontend", minutesAgo: 455, score: 289, comments: 98,
      title: "The View Transitions API is now in every major browser",
      excerpt: "Cross-document transitions shipped in the last holdout, so MPAs can animate between pages.",
      domain: "web.example.dev" },
    { id: "n12", source: "release", lang: "en", topic: "frontend", minutesAgo: 520, score: null, comments: null,
      title: "TanStack/router 1.140: typed search param middleware",
      excerpt: "Search middleware is now fully typed end to end and works with server functions.",
      domain: "github.com", repo: "TanStack/router", version: "1.140.0" }
  ];

  const topics = ["ai", "dotnet", "frontend", "database", "tooling", "infra", "security"];
  const sources = ["hn", "rss", "release", "devto"];

  // Widget catalogue for the bento home. w/h are grid spans on a 12-column grid.
  const widgets = [
    { id: "pulse", w: 4, h: 2, minW: 3, minH: 2 },
    { id: "top-repos", w: 8, h: 4, minW: 4, minH: 3 },
    { id: "rising", w: 4, h: 2, minW: 3, minH: 2 },
    { id: "latest-news", w: 6, h: 4, minW: 4, minH: 3 },
    { id: "releases", w: 6, h: 2, minW: 3, minH: 2 },
    { id: "languages", w: 4, h: 2, minW: 3, minH: 2 },
    { id: "digest", w: 4, h: 2, minW: 3, minH: 2 },
    { id: "vietnamese", w: 4, h: 2, minW: 3, minH: 2 }
  ];

  const messages = {
    vi: {
      "brand.tagline": "Nhịp đập của thế giới lập trình, mỗi ngày",
      "nav.home": "Trang chủ", "nav.rankings": "Xếp hạng", "nav.feed": "Tin", "nav.system": "Design system",
      "nav.repo": "Repo",
      "action.edit": "Sửa bố cục", "action.done": "Xong", "action.reset": "Khôi phục mặc định",
      "action.add": "Thêm ô", "action.remove": "Gỡ ô", "action.open": "Mở", "action.save": "Lưu",
      "action.saved": "Đã lưu", "action.back": "Quay lại", "action.read": "Đọc bài gốc",
      "theme.dark": "Tối", "theme.light": "Sáng", "theme.toggle": "Đổi giao diện sáng/tối",
      "locale.toggle": "Đổi ngôn ngữ", "sample": "Dữ liệu mẫu",
      "layout.saved": "Đã lưu bố cục", "layout.reset": "Đã khôi phục bố cục mặc định",
      "w.pulse": "Nhịp hôm nay", "w.top-repos": "Repo tăng nhanh nhất", "w.rising": "Đang lên",
      "w.latest-news": "Tin mới", "w.releases": "Bản phát hành", "w.languages": "Theo ngôn ngữ",
      "w.digest": "Bản tin hằng ngày", "w.vietnamese": "Nguồn tiếng Việt",
      "pulse.items": "tin mới", "pulse.repos": "repo được theo dõi", "pulse.stars": "star hôm nay",
      "period.day": "Ngày", "period.week": "Tuần", "period.month": "Tháng",
      "rank.title": "Xếp hạng tăng trưởng", "rank.subtitle": "Theo số star tăng thêm, từ ảnh chụp hằng ngày",
      "rank.col.rank": "Hạng", "rank.col.repo": "Repo", "rank.col.lang": "Ngôn ngữ",
      "rank.col.stars": "Star", "rank.col.gain": "Tăng", "rank.col.growth": "Tốc độ", "rank.col.trend": "90 ngày",
      "rank.filter.lang": "Ngôn ngữ", "rank.filter.all": "Tất cả", "rank.live": "Cập nhật trực tiếp",
      "repo.history": "Lịch sử star", "repo.range.30": "30 ngày", "repo.range.90": "90 ngày",
      "repo.topics": "Chủ đề", "repo.saveRepo": "Lưu repo", "repo.gainDay": "Hôm nay",
      "repo.gainWeek": "7 ngày", "repo.gainMonth": "30 ngày", "repo.rank": "Hạng tuần",
      "feed.title": "Tin công nghệ", "feed.subtitle": "Giữ ngôn ngữ gốc, luôn dẫn về bài gốc",
      "feed.filter.topic": "Chủ đề", "feed.filter.source": "Nguồn", "feed.filter.lang": "Ngôn ngữ bài",
      "feed.all": "Tất cả", "feed.points": "điểm", "feed.comments": "bình luận", "feed.new": "tin mới",
      "feed.showNew": "Hiện tin mới", "feed.empty": "Không có tin khớp bộ lọc. Bỏ bớt một bộ lọc để xem thêm.",
      "src.hn": "Hacker News", "src.rss": "RSS", "src.release": "GitHub Releases", "src.devto": "dev.to",
      "lang.vi": "Tiếng Việt", "lang.en": "Tiếng Anh",
      "topic.ai": "AI", "topic.dotnet": ".NET", "topic.frontend": "Frontend", "topic.database": "Cơ sở dữ liệu",
      "topic.tooling": "Công cụ", "topic.infra": "Hạ tầng", "topic.security": "Bảo mật",
      "time.min": "phút trước", "time.hour": "giờ trước", "time.justNow": "vừa xong",
      "digest.cta": "Đọc bản tin ngày", "digest.summary": "12 tin, 5 repo nổi bật, 3 bản phát hành",
      "sys.title": "Design system", "sys.colors": "Màu", "sys.type": "Kiểu chữ", "sys.motion": "Chuyển động",
      "sys.components": "Thành phần", "sys.spacing": "Khoảng cách và bo góc",
      "sys.specimen": "Ông Đặng Quốc Hưng ở Đà Nẵng nghiên cứu thuật toán xếp hạng repo tăng trưởng nhanh.",
      "sys.reduced": "Chế độ giảm chuyển động", "sys.replay": "Chạy lại",
      "empty.widgets": "Mọi ô đều đang hiển thị."
    },
    en: {
      "brand.tagline": "The daily pulse of the developer world",
      "nav.home": "Home", "nav.rankings": "Rankings", "nav.feed": "Feed", "nav.system": "Design system",
      "nav.repo": "Repository",
      "action.edit": "Edit layout", "action.done": "Done", "action.reset": "Reset to default",
      "action.add": "Add tile", "action.remove": "Remove tile", "action.open": "Open", "action.save": "Save",
      "action.saved": "Saved", "action.back": "Back", "action.read": "Read original",
      "theme.dark": "Dark", "theme.light": "Light", "theme.toggle": "Switch light or dark",
      "locale.toggle": "Switch language", "sample": "Sample data",
      "layout.saved": "Layout saved", "layout.reset": "Layout reset to default",
      "w.pulse": "Today's pulse", "w.top-repos": "Fastest-growing repositories", "w.rising": "Rising",
      "w.latest-news": "Latest news", "w.releases": "Releases", "w.languages": "By language",
      "w.digest": "Daily digest", "w.vietnamese": "Vietnamese sources",
      "pulse.items": "new items", "pulse.repos": "tracked repositories", "pulse.stars": "stars today",
      "period.day": "Day", "period.week": "Week", "period.month": "Month",
      "rank.title": "Growth rankings", "rank.subtitle": "By stars gained, from daily snapshots",
      "rank.col.rank": "Rank", "rank.col.repo": "Repository", "rank.col.lang": "Language",
      "rank.col.stars": "Stars", "rank.col.gain": "Gained", "rank.col.growth": "Growth", "rank.col.trend": "90 days",
      "rank.filter.lang": "Language", "rank.filter.all": "All", "rank.live": "Live updates",
      "repo.history": "Star history", "repo.range.30": "30 days", "repo.range.90": "90 days",
      "repo.topics": "Topics", "repo.saveRepo": "Save repository", "repo.gainDay": "Today",
      "repo.gainWeek": "7 days", "repo.gainMonth": "30 days", "repo.rank": "Weekly rank",
      "feed.title": "Tech news", "feed.subtitle": "Kept in its original language, always linked to the source",
      "feed.filter.topic": "Topic", "feed.filter.source": "Source", "feed.filter.lang": "Article language",
      "feed.all": "All", "feed.points": "points", "feed.comments": "comments", "feed.new": "new items",
      "feed.showNew": "Show new items", "feed.empty": "No items match these filters. Clear one to see more.",
      "src.hn": "Hacker News", "src.rss": "RSS", "src.release": "GitHub Releases", "src.devto": "dev.to",
      "lang.vi": "Vietnamese", "lang.en": "English",
      "topic.ai": "AI", "topic.dotnet": ".NET", "topic.frontend": "Frontend", "topic.database": "Databases",
      "topic.tooling": "Tooling", "topic.infra": "Infrastructure", "topic.security": "Security",
      "time.min": "min ago", "time.hour": "h ago", "time.justNow": "just now",
      "digest.cta": "Read today's digest", "digest.summary": "12 stories, 5 standout repositories, 3 releases",
      "sys.title": "Design system", "sys.colors": "Colour", "sys.type": "Typography", "sys.motion": "Motion",
      "sys.components": "Components", "sys.spacing": "Spacing and radius",
      "sys.specimen": "Ông Đặng Quốc Hưng in Da Nang studies algorithms that rank fast-growing repositories.",
      "sys.reduced": "Reduced motion", "sys.replay": "Replay",
      "empty.widgets": "Every tile is already on the board."
    }
  };

  function fmtNumber(n, locale) {
    return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(n);
  }

  function fmtCompact(n, locale) {
    return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", {
      notation: "compact", maximumFractionDigits: 1
    }).format(n);
  }

  function fmtAgo(minutes, locale) {
    const m = messages[locale];
    if (minutes < 2) return m["time.justNow"];
    if (minutes < 60) return minutes + " " + m["time.min"];
    const h = Math.round(minutes / 60);
    return locale === "vi" ? h + " " + m["time.hour"] : h + m["time.hour"];
  }

  // Returns an SVG path "d" for a series scaled into width x height.
  function sparkPath(series, width, height, pad) {
    pad = pad || 2;
    const min = Math.min.apply(null, series);
    const max = Math.max.apply(null, series);
    const span = max - min || 1;
    return series.map(function (v, i) {
      const x = pad + (i / (series.length - 1)) * (width - pad * 2);
      const y = height - pad - ((v - min) / span) * (height - pad * 2);
      return (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }).join(" ");
  }

  function ranked(period, language) {
    return repos
      .filter(function (r) { return !language || r.language === language; })
      .slice()
      .sort(function (a, b) { return b.delta[period] - a.delta[period]; });
  }

  function repoOf(x) {
    if (x && typeof x === "object") return x;
    return repos.find(function (r) { return r.id === x; }) || null;
  }

  // Daily net gains (one per history point) shaped by the snapshot history and scaled
  // so today equals delta.day, the last 7 days sum to delta.week and the last 30 to
  // delta.month exactly. The live mock raises the deltas, so the cache is keyed on them.
  const gainCache = {};
  function dailyGains(x) {
    const r = repoOf(x);
    if (!r) return [];
    const key = r.stars + ":" + r.delta.day + ":" + r.delta.week + ":" + r.delta.month;
    if (gainCache[r.id] && gainCache[r.id].key === key) return gainCache[r.id].g;
    const hs = frozenHistory(r), n = hs.length;
    const d = hs.map(function (v, i) { return Math.max(1, i ? v - hs[i - 1] : hs[1] - hs[0]); });
    const sum = function (a, b) { let s = 0; for (let i = a; i < b; i++) s += d[i]; return s || 1; };
    const g = new Array(n);
    // Scales d[from..to) to add up to `total`; cumulative rounding keeps the sum exact.
    function spread(from, to, total, k) {
      let acc = 0, prev = 0;
      for (let i = from; i < to; i++) { acc += d[i] * k; const r2 = Math.round(acc); g[i] = r2 - prev; prev = r2; }
    }
    const kM = Math.max(0, r.delta.month - r.delta.week) / sum(n - 30, n - 7);
    for (let i = 0; i < n - 30; i++) g[i] = Math.round(d[i] * kM);
    spread(n - 30, n - 7, Math.max(0, r.delta.month - r.delta.week), kM);
    spread(n - 7, n - 1, Math.max(0, r.delta.week - r.delta.day), Math.max(0, r.delta.week - r.delta.day) / sum(n - 7, n - 1));
    g[n - 1] = Math.max(0, r.delta.day);
    gainCache[r.id] = { key: key, g: g };
    return g;
  }

  // The live mock rewrites history[last] on every tick; shapes and unstars must read
  // the history as loaded, or today's unstars creep up with each live update.
  const frozen = {};
  function frozenHistory(r) {
    if (!frozen[r.id]) frozen[r.id] = r.history.slice();
    return frozen[r.id];
  }
  repos.forEach(function (r) { frozenHistory(r); });

  function seedOf(str) { let x = 7; for (let i = 0; i < str.length; i++) x = (x * 31 + str.charCodeAt(i)) >>> 0; return x % 100000; }

  // SAMPLE: snapshots record only the net change. This is the one split of each day's
  // net gain into new stars and unstars that every screen shows. The unstars are
  // invented, deterministic per repository and day (they read the fixed history, not
  // the live deltas), so a day keeps its unstars while today's net ticks up.
  // Returns the last `days` days, oldest first: { date, added, removed, net },
  // with net = added - removed = dailyGains(repo)[day].
  function starSplit(repoId, days) {
    const r = repoOf(repoId);
    if (!r) return [];
    const g = dailyGains(r), hs = frozenHistory(r), n = g.length;
    const count = Math.max(1, Math.min(n, Math.round(days || 30)));
    const seed = seedOf(r.id);
    const app = window.AVApp;
    const nowMs = app && app.now ? app.now().getTime() : ((window.AVX && window.AVX.now) || Date.parse("2026-11-23T08:30:00+07:00"));
    const out = [];
    for (let i = n - count; i < n; i++) {
      const base = i ? Math.max(0, hs[i] - hs[i - 1]) : 0;
      const removed = Math.max(1, Math.round(base * 0.035 + rng(seed + i * 17)() * 9));
      out.push({ date: new Date(nowMs - (n - 1 - i) * 86400000), added: g[i] + removed, removed: removed, net: g[i] });
    }
    return out;
  }

  window.AV = {
    repos: repos,
    news: news,
    topics: topics,
    sources: sources,
    widgets: widgets,
    languageColors: languageColors,
    messages: messages,
    t: function (locale, key) { return (messages[locale] && messages[locale][key]) || key; },
    fmtNumber: fmtNumber,
    fmtCompact: fmtCompact,
    fmtAgo: fmtAgo,
    sparkPath: sparkPath,
    ranked: ranked,
    rng: rng,
    dailyGains: dailyGains,
    starSplit: starSplit
  };
})();
