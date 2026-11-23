/*
 * AriadnevFeed "Depth v2" extra sample data, shared by every screen module.
 * EVERY figure, name, address, key and date in this file is SAMPLE DATA for a
 * design prototype. People are invented; emails use example.com / example.vn;
 * IP addresses use the documentation range 203.0.113.0/24; keys are masked
 * fakes. Nothing here describes a real person, account or service.
 * "Today" is 2026-11-23 in Asia/Saigon (UTC+7).
 *
 * Exposes one global: window.AVX
 *   users, sessionUsers, saved, collections, sources, moderation, apiKeys,
 *   aiProviders, consent, notifications, digests, ingestion, quota, audit,
 *   incomingNews, scopes, consentTerms (the one definition of consent purposes)
 * Localised content uses { vi, en } objects; user-typed content keeps the
 * language it was written in.
 */
(function () {
  "use strict";

  const rng = (window.AV && window.AV.rng) || function (seed) {
    let s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  };

  // ISO timestamp in UTC+7, `minutesAgo` before 2026-11-23 08:30 local time.
  const NOW = Date.parse("2026-11-23T08:30:00+07:00");
  function ago(minutes) {
    const d = new Date(NOW - minutes * 60000 + 7 * 3600000);
    return d.toISOString().replace(/\.\d{3}Z$/, "+07:00");
  }
  function day(dateStr) { return dateStr; }

  function series(n, seed, base, spread, drift) {
    const r = rng(seed);
    const out = [];
    let v = base;
    for (let i = 0; i < n; i++) {
      v = Math.max(0, v + (r() - 0.5) * spread + (drift || 0));
      out.push(Math.round(v * 100) / 100);
    }
    return out;
  }

  // ---------- Users (about 30) ----------
  const rawUsers = [
    ["Nguyễn Minh Anh", "minhanh", "member", "github", "2026-03-14", "active", 6],
    ["Trần Quốc Bảo", "quocbao", "admin", "google", "2025-12-02", "active", 1],
    ["Lê Thu Hà", "thuha", "admin", "email", "2025-12-05", "active", 40],
    ["Phạm Đức Huy", "duchuy", "member", "github", "2026-01-09", "active", 15],
    ["Võ Ngọc Lan", "ngoclan", "member", "google", "2026-01-21", "active", 180],
    ["Đặng Quốc Hưng", "quochung", "member", "github", "2026-02-02", "active", 55],
    ["Bùi Thanh Tâm", "thanhtam", "member", "email", "2026-02-11", "suspended", 9200],
    ["Hoàng Gia Khánh", "giakhanh", "member", "github", "2026-02-27", "active", 320],
    ["Ngô Bảo Châu Anh", "chauanh", "member", "google", "2026-03-03", "active", 75],
    ["Dương Văn Lực", "vanluc", "member", "github", "2026-03-19", "active", 1440],
    ["Huỳnh Mai Phương", "maiphuong", "member", "email", "2026-04-01", "active", 2880],
    ["Trịnh Công Sơn Tùng", "sontung", "member", "github", "2026-04-08", "active", 600],
    ["Lý Hải Yến", "haiyen", "member", "google", "2026-04-22", "active", 30],
    ["Mai Xuân Trường", "xuantruong", "member", "github", "2026-05-06", "suspended", 20160],
    ["Phan Thị Hồng Nhung", "hongnhung", "member", "email", "2026-05-18", "active", 4320],
    ["Vũ Hoàng Nam", "hoangnam", "member", "github", "2026-06-02", "active", 95],
    ["Đỗ Khánh Linh", "khanhlinh", "member", "google", "2026-06-15", "active", 260],
    ["Tạ Minh Quân", "minhquan", "member", "github", "2026-06-29", "active", 12],
    ["Châu Ngọc Diệp", "ngocdiep", "member", "email", "2026-07-10", "active", 7200],
    ["Kiều Anh Tuấn", "anhtuan", "member", "github", "2026-07-24", "active", 140],
    ["Lưu Thảo Vy", "thaovy", "member", "google", "2026-08-05", "active", 48],
    ["Tôn Thất Phong", "thatphong", "member", "github", "2026-08-19", "active", 3000],
    ["Quách Bích Ngọc", "bichngoc", "member", "email", "2026-09-01", "active", 22],
    ["Sarah Lindqvist", "slindqvist", "member", "github", "2026-09-12", "active", 400],
    ["Kenji Watanabe", "kwatanabe", "member", "google", "2026-09-26", "active", 1000],
    ["Priya Raman", "praman", "member", "github", "2026-10-04", "active", 66],
    ["Mateo Álvarez", "malvarez", "member", "email", "2026-10-15", "active", 5100],
    ["Amelia Brooks", "abrooks", "member", "google", "2026-10-28", "suspended", 14400],
    ["Lâm Chí Thiện", "chithien", "member", "github", "2026-11-09", "active", 8],
    ["Nghiêm Thu Trang", "thutrang", "member", "email", "2026-11-20", "active", 3]
  ];

  function initials(name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    // Vietnamese names put the given name last: use the last two words.
    return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  const users = rawUsers.map(function (u, i) {
    const vn = /[À-ỹĐđ]/.test(u[0]) || i < 23;
    return {
      id: "u-" + String(i + 1).padStart(2, "0"),
      name: u[0],
      handle: u[1],
      email: u[1] + (vn ? "@example.vn" : "@example.com"),
      role: u[2],
      provider: u[3],
      joined: day(u[4]),
      status: u[5],
      lastSeen: ago(u[6]),
      initials: initials(u[0]),
      color: (i % 5) + 1
    };
  });

  const sessionUsers = {
    member: Object.assign({}, users[0], { id: "u-01", color: 1 }),
    admin: Object.assign({}, users[1], { id: "u-02", color: 5 })
  };

  // ---------- Saved repositories and collections (member) ----------
  const saved = [
    { repoId: "ollama/ollama", savedAt: ago(60 * 24 * 41) },
    { repoId: "astral-sh/uv", savedAt: ago(60 * 24 * 33) },
    { repoId: "zed-industries/zed", savedAt: ago(60 * 24 * 20) },
    { repoId: "dotnet/aspire", savedAt: ago(60 * 24 * 12) },
    { repoId: "TanStack/router", savedAt: ago(60 * 24 * 6) },
    { repoId: "vietnamese-nlp/underthesea", savedAt: ago(60 * 24 * 2) },
    { repoId: "valkey-io/valkey", savedAt: ago(300) }
  ];

  const collections = [
    { id: "local-ai", name: "AI chạy cục bộ", description: "Mô hình và agent mình đang thử trên máy cá nhân.",
      repoIds: ["ollama/ollama", "browser-use/browser-use", "vietnamese-nlp/underthesea"], color: 5, visibility: "private", updatedAt: ago(180) },
    { id: "dotnet-stack", name: ".NET backend stack", description: "Building blocks for the feed backend.",
      repoIds: ["dotnet/aspire", "openiddict/openiddict-core", "rabbitmq/rabbitmq-server", "valkey-io/valkey"], color: 1, visibility: "private", updatedAt: ago(60 * 26) },
    { id: "fast-tooling", name: "Công cụ nhanh", description: "Thay thế nhanh hơn cho bộ công cụ quen thuộc.",
      repoIds: ["astral-sh/uv", "oven-sh/bun", "biomejs/biome", "zed-industries/zed"], color: 2, visibility: "public", updatedAt: ago(60 * 24 * 4) },
    { id: "frontend-watch", name: "Frontend watchlist", description: "",
      repoIds: ["TanStack/router", "shadcn-ui/ui"], color: 3, visibility: "private", updatedAt: ago(60 * 24 * 9) }
  ];

  // ---------- RSS sources (12, English and Vietnamese) ----------
  const sources = [
    { id: "src-viblo", name: "Viblo", url: "https://viblo.example.vn/rss", lang: "vi", status: "approved", topic: "dotnet", lastFetch: ago(12), itemsPerDay: 18.4, failures: 0, addedBy: "u-02" },
    { id: "src-tapchi", name: "Tạp chí Lập trình", url: "https://tapchi.example.vn/feed.xml", lang: "vi", status: "approved", topic: "frontend", lastFetch: ago(25), itemsPerDay: 6.2, failures: 0, addedBy: "u-03" },
    { id: "src-devopsvn", name: "DevOps VN", url: "https://devops.example.vn/rss", lang: "vi", status: "approved", topic: "infra", lastFetch: ago(31), itemsPerDay: 3.8, failures: 0, addedBy: "u-02" },
    { id: "src-gocdotnet", name: "Góc .NET", url: "https://gocdotnet.example.vn/atom.xml", lang: "vi", status: "failing", topic: "dotnet", lastFetch: ago(60 * 9), itemsPerDay: 2.1, failures: 14, lastError: "HTTP 503", addedBy: "u-03" },
    { id: "src-rustvn", name: "Cộng đồng Rust Việt", url: "https://rust.example.vn/feed", lang: "vi", status: "pending", topic: "tooling", lastFetch: null, itemsPerDay: 0, failures: 0, addedBy: "u-06" },
    { id: "src-frontendviet", name: "Frontend Việt", url: "https://frontendviet.example.vn/rss.xml", lang: "vi", status: "pending", topic: "frontend", lastFetch: null, itemsPerDay: 0, failures: 0, addedBy: "u-09" },
    { id: "src-systems", name: "Systems Weekly", url: "https://systems.example.com/rss", lang: "en", status: "approved", topic: "infra", lastFetch: ago(8), itemsPerDay: 4.6, failures: 0, addedBy: "u-02" },
    { id: "src-fenotes", name: "Frontend Notes", url: "https://fenotes.example.com/feed.xml", lang: "en", status: "approved", topic: "frontend", lastFetch: ago(19), itemsPerDay: 7.9, failures: 1, addedBy: "u-03" },
    { id: "src-cnj", name: "Cloud Native Journal", url: "https://cnj.example.com/index.xml", lang: "en", status: "approved", topic: "infra", lastFetch: ago(44), itemsPerDay: 5.3, failures: 0, addedBy: "u-02" },
    { id: "src-dataeng", name: "Data Engineering Digest", url: "https://dataeng.example.com/rss", lang: "en", status: "failing", topic: "database", lastFetch: ago(60 * 30), itemsPerDay: 3.1, failures: 31, lastError: "Feed XML could not be parsed", addedBy: "u-03" },
    { id: "src-secbulletin", name: "Security Bulletin", url: "https://secbulletin.example.com/feed", lang: "en", status: "approved", topic: "security", lastFetch: ago(5), itemsPerDay: 9.7, failures: 0, addedBy: "u-02" },
    { id: "src-airesearch", name: "AI Research Notes", url: "https://ainotes.example.com/rss.xml", lang: "en", status: "pending", topic: "ai", lastFetch: null, itemsPerDay: 0, failures: 0, addedBy: "u-24" }
  ];

  // ---------- Moderation queue (about 10) ----------
  const moderation = [
    { id: "mod-01", kind: "news", status: "flagged", reason: "duplicate", lang: "en", source: "hn", flaggedBy: "system", flaggedAt: ago(14),
      title: "Running a 70B model on one consumer GPU (2-bit quantisation, follow-up)", excerpt: "A second submission of the same benchmark write-up with a different URL." },
    { id: "mod-02", kind: "news", status: "flagged", reason: "paywalled", lang: "en", source: "rss", flaggedBy: "u-08", flaggedAt: ago(52),
      title: "Inside the new wave of database startups", excerpt: "The excerpt ends after one paragraph and the source requires a subscription." },
    { id: "mod-03", kind: "source", status: "pending", reason: "new-source", lang: "vi", source: "rss", flaggedBy: "u-06", flaggedAt: ago(95),
      title: "Cộng đồng Rust Việt", excerpt: "Đề xuất thêm nguồn RSS bài viết về Rust bằng tiếng Việt, khoảng 3 bài mỗi tuần." },
    { id: "mod-04", kind: "news", status: "flagged", reason: "off-topic", lang: "vi", source: "rss", flaggedBy: "system", flaggedAt: ago(130),
      title: "Khuyến mãi laptop cuối năm cho lập trình viên", excerpt: "Bài quảng cáo sản phẩm, không có nội dung kỹ thuật." },
    { id: "mod-05", kind: "news", status: "flagged", reason: "broken-link", lang: "en", source: "devto", flaggedBy: "system", flaggedAt: ago(170),
      title: "Ten lessons from migrating to UUID v7", excerpt: "The original link returns 404 since this morning." },
    { id: "mod-06", kind: "source", status: "pending", reason: "new-source", lang: "vi", source: "rss", flaggedBy: "u-09", flaggedAt: ago(240),
      title: "Frontend Việt", excerpt: "Nguồn tổng hợp bài viết frontend tiếng Việt, cập nhật hằng ngày." },
    { id: "mod-07", kind: "news", status: "flagged", reason: "spam", lang: "en", source: "devto", flaggedBy: "u-24", flaggedAt: ago(310),
      title: "Get 10,000 GitHub stars in a week with this one trick", excerpt: "Links to a paid star service." },
    { id: "mod-08", kind: "repo", status: "flagged", reason: "star-anomaly", lang: "en", source: "github", flaggedBy: "system", flaggedAt: ago(400),
      title: "quick-stars/awesome-boost", excerpt: "Gained 8,400 stars in 3 hours from accounts created this week." },
    { id: "mod-09", kind: "source", status: "pending", reason: "new-source", lang: "en", source: "rss", flaggedBy: "u-24", flaggedAt: ago(520),
      title: "AI Research Notes", excerpt: "Weekly summaries of new papers on inference efficiency." },
    { id: "mod-10", kind: "news", status: "flagged", reason: "duplicate", lang: "vi", source: "rss", flaggedBy: "system", flaggedAt: ago(25),
      title: "Outbox pattern trong .NET 10 (bản đăng lại)", excerpt: "Đăng lại bài đã có trong luồng tin, 17 phút sau bản gốc, từ một địa chỉ khác." }
  ];

  // ---------- API keys (member) and quota usage by key ----------
  const scopes = ["read:rankings", "read:repos", "read:news", "read:digests", "read:collections"];

  const apiKeys = [
    { id: "key-01", owner: "u-01", name: "Raycast extension", masked: "avf_3kQ9••••••••••••7Xa2", created: ago(60 * 24 * 70), lastUsed: ago(4),
      scopes: ["read:rankings", "read:repos"], status: "active", limitPerDay: 5000, used24h: 1284, usage30d: series(30, 101, 1100, 520, 6).map(Math.round) },
    { id: "key-02", owner: "u-01", name: "Morning digest script", masked: "avf_P0lm••••••••••••c81e", created: ago(60 * 24 * 38), lastUsed: ago(60 * 7),
      scopes: ["read:digests", "read:news"], status: "active", limitPerDay: 1000, used24h: 37, usage30d: series(30, 202, 40, 20, 0).map(Math.round) },
    { id: "key-03", owner: "u-01", name: "Homelab dashboard", masked: "avf_Zz4c••••••••••••0b9d", created: ago(60 * 24 * 12), lastUsed: ago(60 * 26),
      scopes: ["read:rankings", "read:collections"], status: "active", limitPerDay: 5000, used24h: 4620, usage30d: series(30, 303, 2600, 900, 60).map(Math.round) },
    { id: "key-04", owner: "u-01", name: "Old laptop", masked: "avf_9QaL••••••••••••e2f7", created: ago(60 * 24 * 160), lastUsed: ago(60 * 24 * 58),
      scopes: ["read:rankings"], status: "revoked", limitPerDay: 5000, used24h: 0, usage30d: new Array(30).fill(0) }
  ];

  const quota = {
    periodDays: 30,
    byKey: apiKeys.concat([
      { id: "key-11", owner: "u-04", name: "VS Code panel", masked: "avf_Hh21••••••••••••9e0a", status: "active", limitPerDay: 5000, used24h: 3890, usage30d: series(30, 404, 3000, 1100, 25).map(Math.round) },
      { id: "key-12", owner: "u-10", name: "Slack bot", masked: "avf_Lw8x••••••••••••47cd", status: "active", limitPerDay: 10000, used24h: 9410, usage30d: series(30, 505, 7000, 2400, 70).map(Math.round) },
      { id: "key-13", owner: "u-24", name: "Research notebook", masked: "avf_s0Rt••••••••••••a1b2", status: "active", limitPerDay: 1000, used24h: 212, usage30d: series(30, 606, 260, 160, -2).map(Math.round) }
    ]),
    topEndpoints: [
      { path: "/v1/rankings", calls24h: 11240 },
      { path: "/v1/repos/{owner}/{name}", calls24h: 6120 },
      { path: "/v1/news", calls24h: 3480 },
      { path: "/v1/digests/latest", calls24h: 960 },
      { path: "/v1/collections", calls24h: 410 }
    ]
  };

  // ---------- Bring-your-own-key AI providers (member) ----------
  const aiProviders = [
    { id: "anthropic", name: "Anthropic", configured: true, status: "verified", keyMasked: "sk-ant-••••••••••••••••Q2fA", model: "Claude Sonnet", lastVerified: ago(60 * 20), baseUrl: null, isDefault: true },
    { id: "openai", name: "OpenAI", configured: true, status: "invalid", keyMasked: "sk-••••••••••••••••Lk3p", model: "GPT-4.1 mini", lastVerified: ago(60 * 24 * 3), baseUrl: null, isDefault: false, lastError: "401 Unauthorized" },
    { id: "gemini", name: "Google Gemini", configured: false, status: "not-set", keyMasked: null, model: null, lastVerified: null, baseUrl: null, isDefault: false },
    { id: "openrouter", name: "OpenRouter", configured: false, status: "not-set", keyMasked: null, model: null, lastVerified: null, baseUrl: null, isDefault: false },
    { id: "openai-compatible", name: "OpenAI-compatible", configured: true, status: "verified", keyMasked: "••••••••••••a9c1", model: "llama3.1:8b", lastVerified: ago(60 * 3), baseUrl: "https://llm.homelab.example.com/v1", isDefault: false }
  ];

  // ---------- Personalisation consent terms: the ONE definition ----------
  // Every surface (landing privacy table, onboarding consent step, account
  // privacy page) renders purposes, data and unaffected areas from this object
  // so the versioned record a member agreed to reads the same everywhere.
  // Public rankings and the default feed order are never personalised.
  // Model: choices a member makes on purpose (topics, languages, sources, saved
  // repositories) are always stored and always applied, with or without
  // consent, and are never used to learn behaviour. Consent adds exactly one
  // thing: recording what the member opens, used only for the two purposes.
  const consentTerms = {
    version: "2026-09",
    purposes: [
      { id: "home-order",
        label: { vi: "Sắp xếp các ô trên trang chủ của bạn", en: "Order the tiles on your home" },
        detail: { vi: "Ô bạn mở nhiều được đưa lên trước. Chỉ áp dụng cho trang chủ của riêng bạn.", en: "Tiles you open most move up. Applies only to your own home." } },
      { id: "digest-selection",
        label: { vi: "Chọn tin cho bản tin hằng ngày của bạn", en: "Pick stories for your daily digest" },
        detail: { vi: "Bản tin gửi cho bạn ưu tiên chủ đề bạn hay đọc. Bản tin công khai không đổi.", en: "The digest sent to you favours topics you read. The public digest does not change." } }
    ],
    // Recorded ONLY while consent is granted; deleted on withdrawal.
    dataCollected: [
      { id: "opened-items", label: { vi: "Tin và repo bạn mở, kèm thời điểm mở", en: "Stories and repositories you open, with the time" } }
    ],
    // Stored because you chose them; applied whatever you decide; never used to learn behaviour.
    choicesKept: [
      { id: "topic-preferences", label: { vi: "Chủ đề, ngôn ngữ và nguồn bạn chọn", en: "Topics, languages and sources you choose" } },
      { id: "saved-repos", label: { vi: "Repo bạn lưu và bộ sưu tập", en: "Repositories you save and your collections" } }
    ],
    choicesNote: { vi: "Những lựa chọn này luôn được lưu và luôn có tác dụng, dù bạn đồng ý hay không. Chúng không bao giờ được dùng để học hành vi.", en: "These choices are always stored and always applied, whether or not you agree. They are never used to learn behaviour." },
    withoutConsent: { vi: "Không đồng ý: trang chủ và bản tin chỉ theo những gì bạn tự chọn. Không ghi lại bạn mở gì.", en: "Without consent: your home and digest follow only what you chose yourself. Nothing you open is recorded." },
    withConsent: { vi: "Đồng ý: ghi thêm tin và repo bạn mở để sắp xếp trang chủ và chọn tin cho bản tin của bạn.", en: "With consent: we also record the stories and repositories you open to order your home and pick your digest stories." },
    notAffected: [
      { id: "public-rankings", label: { vi: "Bảng xếp hạng công khai luôn theo điểm", en: "Public rankings are always ranked by score" } },
      { id: "default-feed", label: { vi: "Thứ tự mặc định của feed tin", en: "The default feed order" } },
      { id: "public-digest", label: { vi: "Bản tin công khai", en: "The public digest" } }
    ],
    withdraw: { vi: "Rút lại bất cứ lúc nào trong Tài khoản > Quyền riêng tư. Các lượt mở tin và repo đã ghi bị xoá ngay khi rút; lựa chọn của bạn vẫn giữ nguyên.", en: "Withdraw any time in Account > Privacy. The recorded opens of stories and repositories are deleted as soon as you withdraw; your own choices stay as they are." }
  };

  // ---------- Personalisation consent (member) ----------
  const consent = {
    personalisation: {
      granted: true,
      termsVersion: "2026-09",
      grantedAt: ago(60 * 24 * 66),
      withdrawable: true,
      purposes: consentTerms.purposes.map(function (p) { return p.id; }),
      dataCollected: consentTerms.dataCollected.map(function (d) { return d.id; })
    },
    history: [
      { action: "granted", termsVersion: "2026-04", at: ago(60 * 24 * 250) },
      { action: "withdrawn", termsVersion: "2026-04", at: ago(60 * 24 * 120) },
      { action: "granted", termsVersion: "2026-09", at: ago(60 * 24 * 66) }
    ],
    currentTermsVersion: "2026-09"
  };

  // ---------- Notifications (8) ----------
  const notifications = [
    { id: "nt-1", type: "rank", read: false, at: ago(9), route: "repo-ollama--ollama",
      title: { vi: "ollama/ollama vào top 3 tuần này", en: "ollama/ollama entered this week's top 3" },
      body: { vi: "+903 star trong 24 giờ qua.", en: "+903 stars in the last 24 hours." } },
    { id: "nt-2", type: "release", read: false, at: ago(65), route: "repo-astral-sh--uv",
      title: { vi: "astral-sh/uv phát hành 0.9.0", en: "astral-sh/uv released 0.9.0" },
      body: { vi: "Repo này nằm trong danh sách đã lưu của bạn.", en: "This repository is on your saved list." } },
    { id: "nt-3", type: "digest", read: false, at: ago(90), route: "digest",
      title: { vi: "Bản tin ngày 23/11 đã sẵn sàng", en: "Your 23 Nov digest is ready" },
      body: { vi: "12 tin, 5 repo nổi bật, 3 bản phát hành.", en: "12 stories, 5 standout repositories, 3 releases." } },
    { id: "nt-4", type: "key", read: false, at: ago(60 * 5), route: "account-keys",
      title: { vi: "Khoá “Homelab dashboard” dùng 92% hạn mức ngày", en: "Key “Homelab dashboard” used 92% of its daily quota" },
      body: { vi: "Hạn mức đặt lại lúc 07:00.", en: "The quota resets at 07:00." } },
    { id: "nt-5", type: "rank", read: true, at: ago(60 * 20), route: "repo-zed-industries--zed",
      title: { vi: "zed-industries/zed tăng 4 hạng", en: "zed-industries/zed climbed 4 places" },
      body: { vi: "Hiện đứng thứ 5 theo star trong tuần.", en: "Now 5th by weekly stars gained." } },
    { id: "nt-6", type: "security", read: true, at: ago(60 * 26), route: "account-ai",
      title: { vi: "Khoá OpenAI của bạn bị từ chối", en: "Your OpenAI key was rejected" },
      body: { vi: "Nhà cung cấp trả về 401. Hãy cập nhật khoá.", en: "The provider returned 401. Update the key." } },
    { id: "nt-7", type: "release", read: true, at: ago(60 * 30), route: "repo-dotnet--aspire",
      title: { vi: "dotnet/aspire phát hành 13.1.0", en: "dotnet/aspire released 13.1.0" },
      body: { vi: "Có tích hợp Valkey và dashboard Grafana.", en: "Adds Valkey integration and Grafana dashboards." } },
    { id: "nt-8", type: "system", read: true, at: ago(60 * 24 * 3), route: "account-privacy",
      title: { vi: "Điều khoản cá nhân hoá phiên bản 2026-09", en: "Personalisation terms version 2026-09" },
      body: { vi: "Bạn đã đồng ý phiên bản mới. Có thể rút lại bất cứ lúc nào.", en: "You accepted the new version. You can withdraw at any time." } }
  ];

  // ---------- Daily digests (7) ----------
  const digests = [
    { id: "2026-11-23", date: "2026-11-23", status: "published", stories: 12, repos: 5, releases: 3,
      topRepoIds: ["ollama/ollama", "browser-use/browser-use", "zed-industries/zed"],
      headline: { vi: "Mô hình 70B chạy trên một GPU phổ thông, uv 0.9 ra mắt", en: "A 70B model on one consumer GPU, and uv 0.9 ships" } },
    { id: "2026-11-22", date: "2026-11-22", status: "published", stories: 10, repos: 5, releases: 2,
      topRepoIds: ["browser-use/browser-use", "ollama/ollama", "astral-sh/uv"],
      headline: { vi: "Tấn công chuỗi cung ứng ẩn trong test fixture suốt tám tháng", en: "A supply-chain attack hid in a test fixture for eight months" } },
    { id: "2026-11-21", date: "2026-11-21", status: "published", stories: 11, repos: 5, releases: 4,
      topRepoIds: ["zed-industries/zed", "shadcn-ui/ui", "oven-sh/bun"],
      headline: { vi: "View Transitions có mặt ở mọi trình duyệt lớn", en: "View Transitions land in every major browser" } },
    { id: "2026-11-20", date: "2026-11-20", status: "published", stories: 9, repos: 5, releases: 1,
      topRepoIds: ["dotnet/aspire", "valkey-io/valkey", "ollama/ollama"],
      headline: { vi: "PostgreSQL 19 beta và UUID v7 làm khoá mặc định", en: "PostgreSQL 19 beta and UUID v7 as a default key" } },
    { id: "2026-11-19", date: "2026-11-19", status: "published", stories: 12, repos: 5, releases: 3,
      topRepoIds: ["browser-use/browser-use", "tauri-apps/tauri", "biomejs/biome"],
      headline: { vi: "Agent duyệt web vượt mốc 70 nghìn star", en: "Browser agents pass 70 thousand stars" } },
    { id: "2026-11-18", date: "2026-11-18", status: "published", stories: 8, repos: 5, releases: 2,
      topRepoIds: ["vietnamese-nlp/underthesea", "ollama/ollama", "astral-sh/uv"],
      headline: { vi: "Bộ công cụ NLP tiếng Việt tăng tốc mạnh nhất tuần", en: "A Vietnamese NLP toolkit is the week's fastest riser" } },
    { id: "2026-11-17", date: "2026-11-17", status: "published", stories: 11, repos: 5, releases: 5,
      topRepoIds: ["opentofu/opentofu", "grafana/grafana", "TanStack/router"],
      headline: { vi: "OpenTofu thêm khoá state gốc cho backend S3", en: "OpenTofu adds native state locking for S3 backends" } }
  ];

  // ---------- Ingestion health (last 24 hours, hourly) ----------
  const hours = [];
  for (let i = 23; i >= 0; i--) hours.push(ago(i * 60 + 30).slice(0, 13) + ":00:00+07:00");
  const outboxLag = series(24, 707, 2.4, 1.6, 0).map(function (v, i) { return i === 15 ? 38.5 : i === 16 ? 21.2 : Math.max(0.4, v); });
  const errorRate = series(24, 808, 0.35, 0.3, 0).map(function (v, i) { return i === 15 ? 4.8 : i === 16 ? 2.1 : Math.min(1.2, Math.max(0.05, v)); });
  const ingestion = {
    hours: hours,
    outboxLagSeconds: outboxLag,
    queueDepth: series(24, 909, 140, 90, 0).map(function (v, i) { return Math.round(i === 15 ? 2480 : i === 16 ? 1310 : Math.max(20, v)); }),
    consumerRate: series(24, 1001, 46, 14, 0).map(function (v, i) { return i === 15 ? 8.2 : Math.max(18, Math.round(v * 10) / 10); }),
    errorRatePercent: errorRate,
    incident: { hourIndex: 15, summary: { vi: "RabbitMQ khởi động lại lúc 23:30, hàng đợi dồn trong 40 phút.", en: "RabbitMQ restarted at 23:30 and the queue backed up for 40 minutes." } },
    current: { outboxLagSeconds: 1.8, queueDepth: 96, consumerRate: 51.4, errorRatePercent: 0.21, reposTracked: 38412, snapshotsToday: 38390 },
    jobs: [
      { id: "github-daily", name: { vi: "Ảnh chụp star hằng ngày", en: "Daily star snapshots" }, status: "ok", lastRun: ago(150), durationSec: 2710, processed: 38390 },
      { id: "github-hourly", name: { vi: "Ảnh chụp theo giờ cho repo nóng", en: "Hourly snapshots for hot repositories" }, status: "ok", lastRun: ago(30), durationSec: 184, processed: 612 },
      { id: "hn-poll", name: { vi: "Hacker News", en: "Hacker News" }, status: "ok", lastRun: ago(3), durationSec: 6, processed: 30 },
      { id: "rss-poll", name: { vi: "Nguồn RSS đã duyệt", en: "Approved RSS sources" }, status: "degraded", lastRun: ago(11), durationSec: 41, processed: 7 },
      { id: "releases", name: { vi: "GitHub Releases", en: "GitHub Releases" }, status: "ok", lastRun: ago(15), durationSec: 58, processed: 214 },
      { id: "devto", name: { vi: "dev.to", en: "dev.to" }, status: "ok", lastRun: ago(18), durationSec: 9, processed: 40 }
    ]
  };

  // ---------- Audit log (25) ----------
  const auditRaw = [
    [6, "u-02", "source.approve", "src-systems", "success"],
    [18, "u-03", "item.hide", "mod-07", "success"],
    [27, "u-02", "digest.publish", "2026-11-23", "success"],
    [41, "u-03", "source.retry", "src-gocdotnet", "success"],
    [58, "u-02", "user.suspend", "u-28", "success"],
    [75, "u-05", "admin.access", "admin-users", "denied"],
    [96, "u-02", "role.grant", "u-03", "success"],
    [130, "u-03", "item.restore", "mod-02", "success"],
    [175, "u-02", "key.revoke", "key-04", "success"],
    [220, "u-03", "source.reject", "src-spamfeed", "success"],
    [260, "u-02", "settings.update", "ranking.minStars", "success"],
    [320, "u-03", "digest.edit", "2026-11-23", "success"],
    [410, "u-02", "user.unsuspend", "u-11", "success"],
    [480, "u-12", "admin.access", "admin-sources", "denied"],
    [560, "u-03", "repo.flag", "quick-stars/awesome-boost", "success"],
    [640, "u-02", "source.approve", "src-secbulletin", "success"],
    [720, "u-03", "item.hide", "mod-04", "success"],
    [900, "u-02", "digest.publish", "2026-11-22", "success"],
    [1100, "u-03", "source.pause", "src-dataeng", "success"],
    [1300, "u-02", "user.suspend", "u-14", "success"],
    [1500, "u-02", "role.revoke", "u-16", "success"],
    [1700, "u-03", "settings.update", "feed.languages", "success"],
    [2000, "u-02", "key.revoke", "key-09", "success"],
    [2400, "u-03", "digest.publish", "2026-11-21", "success"],
    [2900, "u-02", "source.approve", "src-cnj", "success"]
  ];
  const audit = auditRaw.map(function (a, i) {
    return { id: "au-" + String(i + 1).padStart(3, "0"), at: ago(a[0]), actorId: a[1], action: a[2], target: a[3], result: a[4], ip: "203.0.113." + (10 + (i * 7) % 200) };
  });

  // ---------- Incoming news pool for the realtime mock ----------
  const incomingNews = [
    { id: "n101", source: "hn", lang: "en", topic: "database", minutesAgo: 0, score: 57, comments: 12,
      title: "SQLite adds a native vector index in its next release", excerpt: "The extension becomes part of the amalgamation and keeps the single-file promise.", domain: "sqlite.example.org" },
    { id: "n102", source: "rss", lang: "vi", topic: "ai", minutesAgo: 0, score: null, comments: null, feed: "Viblo",
      title: "Đánh giá mô hình nhỏ cho tiếng Việt: độ chính xác so với tốc độ", excerpt: "So sánh năm mô hình dưới 8B tham số trên bộ câu hỏi tiếng Việt tự xây dựng.", domain: "viblo.example.vn" },
    { id: "n103", source: "release", lang: "en", topic: "tooling", minutesAgo: 0, score: null, comments: null, repo: "biomejs/biome", version: "2.4.0",
      title: "biomejs/biome 2.4: plugin API reaches stable", excerpt: "GritQL plugins are stable and the formatter now handles embedded CSS.", domain: "github.com" },
    { id: "n104", source: "devto", lang: "en", topic: "frontend", minutesAgo: 0, score: 31, comments: 4,
      title: "Designing tables that survive a 360px screen", excerpt: "Priority columns, sticky first cells and when to switch to cards.", domain: "dev.to" },
    { id: "n105", source: "rss", lang: "vi", topic: "infra", minutesAgo: 0, score: null, comments: null, feed: "DevOps VN",
      title: "Giám sát outbox bằng OpenTelemetry: đo độ trễ từng sự kiện", excerpt: "Gắn span từ lúc ghi giao dịch tới khi consumer xác nhận.", domain: "devops.example.vn" }
  ];

  window.AVX = {
    now: NOW,
    users: users,
    sessionUsers: sessionUsers,
    saved: saved,
    collections: collections,
    sources: sources,
    moderation: moderation,
    scopes: scopes,
    apiKeys: apiKeys,
    quota: quota,
    aiProviders: aiProviders,
    consent: consent,
    consentTerms: consentTerms,
    // SAMPLE: the demo member's own choices (topics, languages, sources), seeded by core.js
    // at boot and on sign-in when the `prefs` store key is absent. One definition for every screen.
    samplePrefs: { topics: ["ai", "dotnet", "frontend"], languages: ["vi", "en"], sources: ["hn", "rss", "release"] },
    notifications: notifications,
    digests: digests,
    ingestion: ingestion,
    audit: audit,
    incomingNews: incomingNews,
    userById: function (id) {
      for (let i = 0; i < users.length; i++) if (users[i].id === id) return users[i];
      return null;
    }
  };
})();
