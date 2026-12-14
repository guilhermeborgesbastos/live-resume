import { BookFormat, BookPlacement, BookSettings, bookEdition, campaignUrl } from "./book-promo";

const BOOK: BookSettings = {
  en: { siteUrl: "https://book.example/", readUrl: "https://book.example/get/", listenUrl: "https://book.example/audiobook/", cover: "assets/book/en.webp" },
  pt: { siteUrl: "https://livro.example/", readUrl: "https://livro.example/baixar/", listenUrl: "https://livro.example/audiolivro/", cover: "assets/book/pt.webp" }
};

describe("book promotion", () => {

  it("picks the locale's edition and falls back to English", () => {
    expect(bookEdition("pt", BOOK)).toBe(BOOK["pt"]);
    expect(bookEdition("nl", BOOK)).toBe(BOOK["en"]);
  });

  it("has no edition when no book is set", () => {
    expect(bookEdition("en", null)).toBeUndefined();
  });

  it("tags a destination with the campaign and a content label per placement, format and locale", () => {
    const url = new URL(campaignUrl(BOOK["pt"].listenUrl, BookPlacement.Feature, BookFormat.Listen, "pt"));
    expect(`${url.origin}${url.pathname}`).toBe("https://livro.example/audiolivro/");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      utm_source: "live_resume",
      utm_medium: "referral",
      utm_campaign: "book_coauthor",
      utm_content: "feature_listen_pt"
    });
  });

  it("keeps a destination's own query parameters", () => {
    const url = new URL(campaignUrl("https://book.example/get/?lang=en", BookPlacement.Feature, BookFormat.Read, "en"));
    expect(url.searchParams.get("lang")).toBe("en");
    expect(url.searchParams.get("utm_content")).toBe("feature_read_en");
  });
});
