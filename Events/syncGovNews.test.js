const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getNewsCutoff: getFreshnessCutoff,
  isNewsCurrent,
} = require("../server/services/newsFreshness");
const {
  extractHartiVideos,
  extractPageData,
  getNewsCutoff,
  isAllowedGovUrl,
  isUnavailableProductPage,
  isRecentNews,
  parseAnalysisResponse,
} = require("./syncGovNews");

test("detects explicit stock status on course detail pages", () => {
  assert.equal(
    isUnavailableProductPage(
      '<p class="stock out-of-stock">Out of stock</p><p class="stock out-of-stock">Out of stock</p>',
    ),
    true,
  );
  assert.equal(
    isUnavailableProductPage(
      '<p class="stock in-stock">In stock</p><p>Workshop overview</p>',
    ),
    false,
  );
  assert.equal(isUnavailableProductPage("<p>Course information</p>"), false);
});

test("news feed hides test, expired, unavailable, and out-of-window notices", () => {
  const article = {
    title: "Current agriculture training",
    source_url: "https://agency.gov.lk/training",
    published_date: "2026-12-01",
    ai_summaries: {
      EN: "Register for training.",
      highlights: [
        {
          type: "deadline",
          EN: { value: "2026-12-15" },
        },
      ],
    },
  };
  assert.equal(getFreshnessCutoff("2026-12-10"), "2026-09-10");
  assert.equal(getFreshnessCutoff("2026-05-31"), "2026-02-28");
  assert.equal(isNewsCurrent(article, "2026-12-10"), true);
  assert.equal(
    isNewsCurrent(
      { ...article, source_url: "https://fixtures.goviroute.example/news" },
      "2026-12-10",
    ),
    false,
  );
  assert.equal(
    isNewsCurrent(
      {
        ...article,
        ai_summaries: {
          ...article.ai_summaries,
          highlights: [{ type: "event_date", EN: { value: "2026/12/09" } }],
        },
      },
      "2026-12-10",
    ),
    false,
  );
  assert.equal(
    isNewsCurrent(
      {
        ...article,
        ai_summaries: { ...article.ai_summaries, EN: "This course is sold out." },
      },
      "2026-12-10",
    ),
    false,
  );
  assert.equal(
    isNewsCurrent(
      {
        ...article,
        ai_summaries: { ...article.ai_summaries, unavailable: true },
      },
      "2026-12-10",
    ),
    false,
  );
  assert.equal(
    isNewsCurrent(
      { ...article, title: "Food preservation of cooked foods" },
      "2026-12-10",
    ),
    false,
  );
  assert.equal(
    isNewsCurrent({ ...article, published_date: "2026-09-09" }, "2026-12-10"),
    false,
  );
  assert.equal(
    isNewsCurrent(
      {
        ...article,
        ai_summaries: { ...article.ai_summaries, evergreen: true },
        checked_date: "2026-12-09",
      },
      "2026-12-10",
    ),
    true,
  );
  assert.equal(
    isNewsCurrent(
      {
        ...article,
        ai_summaries: { ...article.ai_summaries, evergreen: true },
        checked_date: "2026-09-09",
      },
      "2026-12-10",
    ),
    false,
  );
});

test("allows only HTTPS government pages on the configured site's domain", () => {
  const source = "https://cda.gov.lk/news";
  assert.equal(isAllowedGovUrl(source, source), true);
  assert.equal(isAllowedGovUrl("https://media.cda.gov.lk/poster.png", source), true);
  assert.equal(
    isAllowedGovUrl("https://dea.gov.lk/announcement/", "https://dea.gov.lk/"),
    true,
  );
  assert.equal(
    isAllowedGovUrl(
      "https://nldb.gov.lk/news",
      "https://www.nldb.gov.lk/resentNews%20-si.html",
    ),
    true,
  );
  assert.equal(isAllowedGovUrl("https://example.com/news", source), false);
  assert.equal(isAllowedGovUrl("http://cda.gov.lk/news", source), false);
});

test("extracts page content and same-site links without custom selectors", () => {
  const page = extractPageData(
    '<html><head><title>News</title></head><body><nav>Menu</nav><main><h1>Training notice</h1><p>Registration closes on 20 May.</p><a href="/news/1">Training notice details</a></main></body></html>',
    "https://cda.gov.lk/news",
  );
  assert.equal(page.pageTitle, "Training notice");
  assert.match(page.text, /Registration closes/);
  assert.equal(page.links[0].url, "https://cda.gov.lk/news/1");
  assert.doesNotMatch(page.text, /Menu/);
});

test("extracts the latest three HARTI YouTube event cards", () => {
  const html =
    '<a class="event-card" href="https://www.youtube.com/watch?v=one"><div>Microgreens</div></a>' +
    '<a class="event-card" href="https://www.youtube.com/watch?v=two"><div>Mushrooms</div></a>' +
    '<a class="event-card" href="https://www.youtube.com/watch?v=three"><div>Seeds</div></a>' +
    '<a class="event-card" href="https://www.youtube.com/watch?v=four"><div>Older video</div></a>';
  const videos = extractHartiVideos(
    html,
    "https://www.harti.gov.lk/events.php",
  );
  assert.equal(videos.length, 3);
  assert.deepEqual(
    videos.map((video) => video.sourceUrl),
    [
      "https://www.youtube.com/watch?v=one",
      "https://www.youtube.com/watch?v=two",
      "https://www.youtube.com/watch?v=three",
    ],
  );
});

test("uses the department name from the document title when metadata is a domain", () => {
  const page = extractPageData(
    '<html><head><title>Announcement – Dept. of Export Agriculture</title><meta property="og:site_name" content="dea.gov.lk"></head><body><main><p>Notice</p></main></body></html>',
    "https://dea.gov.lk/announcement/",
  );
  assert.equal(page.sourceName, "Department of Export Agriculture");
});

test("extracts all entries and the organization from multi-article listing pages", () => {
  const page = extractPageData(
    '<html><head><title>National Livestock Development Board - Resent Posts</title></head><body><nav>Menu</nav><article><h2>Livestock update</h2></article><article><h2>Coconut farming update</h2></article></body></html>',
    "https://www.nldb.gov.lk/resentNews%20-si.html",
  );
  assert.equal(page.sourceName, "National Livestock Development Board");
  assert.match(page.text, /Livestock update/);
  assert.match(page.text, /Coconut farming update/);
  assert.doesNotMatch(page.text, /Menu/);
});

test("parses recent news and translated highlights", () => {
  const page = {
    pageUrl: "https://cda.gov.lk/news",
    links: [{ url: "https://cda.gov.lk/news/1" }],
    images: [{ url: "https://cda.gov.lk/poster.png" }],
  };
  const { items, skippedOutOfWindow } = parseAnalysisResponse(
    JSON.stringify({
      items: [
        {
          title: "Cinnamon training",
          agriculture_related: true,
          source_url: "https://cda.gov.lk/news/1",
          source_image_url: "https://cda.gov.lk/poster.png",
          published_date: "2026-12-01",
          evergreen: false,
          raw_text: "Official training notice.",
          ai_summaries: {
            EN: "Training details.",
            SI: "පුහුණු තොරතුරු.",
            TA: "பயிற்சி விவரங்கள்.",
          },
          highlights: [
            {
              type: "deadline",
              EN: { label: "Deadline", value: "20 May" },
              SI: { label: "අවසන් දිනය", value: "මැයි 20" },
              TA: { label: "இறுதித் திகதி", value: "மே 20" },
            },
          ],
        },
      ],
    }),
    page,
    "2026-12-09",
  );
  assert.equal(items[0].sourceUrl, page.links[0].url);
  assert.equal(items[0].imageUrl, page.images[0].url);
  assert.equal(items[0].publishedDate, "2026-12-01");
  assert.equal(items[0].hideDate, false);
  assert.equal(items[0].highlights[0].type, "deadline");
  assert.equal(items[0].highlights[0].SI.value, "මැයි 20");
  assert.equal(skippedOutOfWindow, 0);
});

test("falls back to the configured source when analysis returns an unknown URL", () => {
  const page = {
    pageUrl: "https://cda.gov.lk/news",
    links: [],
    images: [],
  };
  const { items } = parseAnalysisResponse(
    JSON.stringify({
      items: [
        {
          title: "Official notice",
          agriculture_related: true,
          source_url: "https://example.com/fake",
          published_date: "2026-12-01",
          evergreen: false,
          raw_text: "Official notice text.",
          ai_summaries: {
            EN: "Notice.",
            SI: "දැන්වීම.",
            TA: "அறிவிப்பு.",
          },
          highlights: [],
        },
      ],
    }),
    page,
    "2026-12-09",
  );
  assert.equal(items[0].sourceUrl, page.pageUrl);
  assert.equal(items[0].hideDate, false);
});

test("accepts only dated news within three months and keeps evergreen programs", () => {
  const page = { pageUrl: "https://cda.gov.lk/news", links: [], images: [] };
  const makeItem = (title, published_date, evergreen = false) => ({
    title,
    agriculture_related: true,
    published_date,
    evergreen,
    raw_text: "Official information.",
    ai_summaries: {
      EN: "Summary.",
      SI: "සාරාංශය.",
      TA: "சுருக்கம்.",
    },
    highlights: [],
  });
  const { items, skippedOutOfWindow } = parseAnalysisResponse(
    JSON.stringify({
      items: [
        makeItem("At cutoff", "2026-09-09"),
        makeItem("Recent publication after deadline", "2026-10-08"),
        makeItem("Too old", "2026-09-08"),
        makeItem("Undated news", null),
        makeItem("Ongoing program", null, true),
      ],
    }),
    page,
    "2026-12-09",
  );
  assert.equal(getNewsCutoff("2026-12-09"), "2026-09-09");
  assert.equal(getNewsCutoff("2026-05-31"), "2026-02-28");
  assert.equal(isRecentNews("2026-09-09", "2026-12-09"), true);
  assert.equal(isRecentNews("2026-09-08", "2026-12-09"), false);
  assert.deepEqual(items.map((item) => item.title), [
    "At cutoff",
    "Recent publication after deadline",
    "Ongoing program",
  ]);
  assert.equal(items[2].hideDate, true);
  assert.equal(skippedOutOfWindow, 2);
});

test("imports only items explicitly marked as agriculture-related", () => {
  const page = { pageUrl: "https://idb.gov.lk/training/shop/", links: [], images: [] };
  const makeItem = (title, agriculture_related) => ({
    title,
    agriculture_related,
    published_date: "2026-12-01",
    evergreen: false,
    raw_text: "Official training notice.",
    ai_summaries: {
      EN: "Summary.",
      SI: "සාරාංශය.",
      TA: "சுருக்கம்.",
    },
    highlights: [],
  });
  const { items, skippedNotAgricultureRelated } = parseAnalysisResponse(
    JSON.stringify({
      items: [
        makeItem("Cassava value-added products", true),
        makeItem("General digital marketing", false),
        makeItem("Unclassified course", undefined),
      ],
    }),
    page,
    "2026-12-09",
  );
  assert.deepEqual(items.map((item) => item.title), ["Cassava value-added products"]);
  assert.equal(skippedNotAgricultureRelated, 2);
});
