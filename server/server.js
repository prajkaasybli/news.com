const express = require("express");
const cors = require("cors");
require("dotenv").config();
const fetch = (...args) => import("node-fetch").then(({ default: fetch }) => fetch(...args));

const app = express();
const PORT = process.env.PORT || 5001;

// API key (isi dari .env)
const NEWS_API_KEY = process.env.NEWS_API_KEY;
const GUARDIAN_API_KEY = process.env.GUARDIAN_API_KEY || "test";
const NYT_API_KEY = process.env.NYT_API_KEY;

app.use(cors());

// fungsi bantu biar data tiap API lebih rapi
function formatData(source, data, fn) {
  if (!Array.isArray(data)) return [];
  return data.map(fn).filter(x => x.title && x.url);
}

app.get("/api/news", async (req, res) => {
  let q = req.query.q || "indonesia";
  let page = req.query.page || 1;

  try {
    // bikin url untuk 3 API
    const urlNewsApi = `https://newsapi.org/v2/top-headlines?country=id&q=${encodeURIComponent(q)}&page=${page}&apiKey=${NEWS_API_KEY}`;
    const urlGuardian = `https://content.guardianapis.com/search?q=${encodeURIComponent(q)}&page=${page}&api-key=${GUARDIAN_API_KEY}&show-fields=thumbnail,headline,short-url`;
    const urlNYT = `https://api.nytimes.com/svc/search/v2/articlesearch.json?q=${encodeURIComponent(q)}&page=${page}&api-key=${NYT_API_KEY}`;

    // fetch bareng2
    const [r1, r2, r3] = await Promise.all([
      fetch(urlNewsApi),
      fetch(urlGuardian),
      fetch(urlNYT)
    ]);

    const [d1, d2, d3] = await Promise.all([r1.json(), r2.json(), r3.json()]);

    let hasil = [];

    // NewsAPI
    hasil = hasil.concat(formatData("NewsAPI", d1.articles, it => ({
      source: it.source?.name || "NewsAPI",
      title: it.title,
      url: it.url,
      publishedAt: it.publishedAt,
      image: it.urlToImage || `https://picsum.photos/seed/${encodeURIComponent(it.title)}/600/400`
    })));

    // Guardian
    hasil = hasil.concat(formatData("The Guardian", d2.response?.results, it => ({
      source: "The Guardian",
      title: it.webTitle,
      url: it.webUrl,
      publishedAt: it.webPublicationDate,
      image: it.fields?.thumbnail || `https://picsum.photos/seed/${encodeURIComponent(it.webTitle)}/600/400`
    })));

    // NYTimes
    hasil = hasil.concat(formatData("NYTimes", d3.response?.docs, it => ({
      source: "NYTimes",
      title: it.headline?.main,
      url: it.web_url,
      publishedAt: it.pub_date,
      image: (it.multimedia && it.multimedia.length > 0)
        ? "https://www.nytimes.com/" + it.multimedia[0].url
        : `https://picsum.photos/seed/${encodeURIComponent(it.headline?.main)}/600/400`
    })));

    // urutkan by tanggal (terbaru dulu)
    hasil.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

    res.json({ total: hasil.length, items: hasil });
  } catch (err) {
    console.error("Backend ERROR:", err.message);
    res.status(500).json({ error: "Gagal ambil berita: " + err.message });
  }
});

app.listen(PORT, () => {
  console.log("Server jalan di http://localhost:" + PORT);
});
