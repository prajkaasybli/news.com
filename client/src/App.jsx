import { useState, useEffect, useRef } from "react";
import "./index.css";

function App() {
  const [query, setQuery] = useState("");
  const [news, setNews] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const loader = useRef(null);

  // ambil berita
  const getNews = async (keyword = "", halaman = 1, loadMore = false) => {
    setLoading(true);
    try {
      const r = await fetch(`/api/news?q=${encodeURIComponent(keyword)}&page=${halaman}`);
      const hasil = await r.json();

      if (loadMore) {
        setNews(prev => [...prev, ...(hasil.items || [])]);
      } else {
        setNews(hasil.items || []);
      }

      if (!hasil.items || hasil.items.length === 0) {
        setHasMore(false);
      }
    } catch (err) {
      console.error("fetch error:", err);
      setNews([]);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  };

  // load pertama
  useEffect(() => {
    setPage(1);
    setHasMore(true);
    getNews(query, 1, false);
  }, [query]);

  // observer buat infinite scroll
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          setPage(p => p + 1);
        }
      },
      { threshold: 1 }
    );

    if (loader.current) obs.observe(loader.current);

    return () => {
      if (loader.current) obs.unobserve(loader.current);
    };
  }, [hasMore, loading]);

  // kalau page berubah > 1 > ambil lagi
  useEffect(() => {
    if (page > 1) {
      getNews(query, page, true);
    }
  }, [page]);

  const utama = news.length > 0 ? news[0] : null;
  const lainnya = news.slice(1);

  return (
    <div className="container">
      {/* Header */}
      <header className="header">
        <h1>news.com</h1>
        <input
          type="text"
          className="search"
          placeholder="Cari berita..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </header>

      {/* Berita utama */}
      {utama && (
        <section className="headline">
          <a href={utama.url} target="_blank" rel="noreferrer">
            <img src={utama.image} alt={utama.title} />
            <div className="headline-text">
              <h2>{utama.title}</h2>
              <p>{utama.source} • {new Date(utama.publishedAt).toLocaleString("id-ID")}</p>
            </div>
          </a>
        </section>
      )}

      <h2 className="section-title">Berita Terbaru</h2>
      <main className="grid">
        {lainnya.map((n, i) => (
          <article key={i} className="card">
            <a href={n.url} target="_blank" rel="noreferrer">
              <img src={n.image} alt={n.title} className="thumb" />
              <h3 className="title">{n.title}</h3>
            </a>
            <div className="meta">
              <span className="badge">{n.source}</span>
              <time>{new Date(n.publishedAt).toLocaleString("id-ID")}</time>
            </div>
          </article>
        ))}
      </main>

      {/* Loader */}
      <div ref={loader} className="loader">
        {loading && <p>Loading...</p>}
        {!hasMore && <p className="muted">Tidak ada berita lagi.</p>}
      </div>

      <footer className="footer">
        <small>news.com © 2025</small>
      </footer>
    </div>
  );
}

export default App;
