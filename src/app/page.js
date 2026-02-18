"use client";

import { useEffect, useRef, useState } from "react";

// SET THIS to your deployed Worker URL
const API_BASE = "https://dr0ne-api.1-d9f.workers.dev";

// ---------- Fade Image Component ----------
function FadeImage({ src }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <img
      src={src}
      onLoad={() => setLoaded(true)}
      style={{
        width: "50%",
        height: "100%",
        objectFit: "cover",
        opacity: loaded ? 1 : 0,
        transition: "opacity 0.4s ease",
      }}
    />
  );
}

export default function Home() {
  const [file, setFile] = useState(null);

  const [items, setItems] = useState([]);
  const [imageUrls, setImageUrls] = useState([]);
  const [pairs, setPairs] = useState([]);

  const containerRef = useRef(null);
  const lockRef = useRef(false);

  // Text raster
  const raster = [20, 35, 50, 65, 80];
  const rasterStep = 15;
  const stepRef = useRef(2);

  function preload(urls) {
    urls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }

  function randomPair(pool) {
    if (pool.length < 2) return [];
    const s = [...pool].sort(() => 0.5 - Math.random());
    return [s[0], s[1]];
  }

  async function loadImages() {
    const res = await fetch(`${API_BASE}/images`, { method: "GET" });
    if (!res.ok) throw new Error(`Failed /images: ${res.status}`);
    const data = await res.json();

    const list = Array.isArray(data.items) ? data.items : [];
    setItems(list);

    const urls = list
      .map((x) => x?.r2_key)
      .filter(Boolean)
      .map((key) => `${API_BASE}/files/${encodeURIComponent(key)}`);

    setImageUrls(urls);
  }

  async function uploadImage() {
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    // optional metadata
    formData.append("title", "");
    formData.append("creator", "");
    formData.append("date", "");
    formData.append("description", "");

    const res = await fetch(`${API_BASE}/upload`, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`Upload failed: ${res.status} ${txt}`);
    }

    await loadImages();
    setFile(null);
  }

  // Initial load
  useEffect(() => {
    loadImages().catch(console.error);
  }, []);

  // Init pairs when we have images
  useEffect(() => {
    if (imageUrls.length >= 2 && pairs.length === 0) {
      const a = randomPair(imageUrls);
      const b = randomPair(imageUrls);
      preload(a);
      preload(b);
      setPairs([a, b]);
    }
  }, [imageUrls]);

  function handleScroll() {
    const el = containerRef.current;
    if (!el) return;

    const progress = Math.min(el.scrollTop / window.innerHeight, 1);
    const visual = raster[stepRef.current] + progress * rasterStep;

    const title = document.getElementById("drone-title");
    const info = document.getElementById("drone-info");

    if (title) title.style.top = `${visual}vh`;
    if (info) info.style.top = `${visual - rasterStep * 3}vh`;

    if (el.scrollTop >= window.innerHeight && !lockRef.current) {
      lockRef.current = true;

      const newPair = randomPair(imageUrls);
      preload(newPair);
      setPairs((p) => [p[1], newPair]);

      stepRef.current = (stepRef.current + 1) % raster.length;
      el.scrollTop = 0;

      setTimeout(() => (lockRef.current = false), 80);
    }
  }

  return (
    <main
      ref={containerRef}
      onScroll={handleScroll}
      style={{
        height: "100vh",
        overflowY: "scroll",
        scrollSnapType: "y mandatory",
        background: "black",
      }}
    >
      {/* INFO */}
      <div
        id="drone-info"
        style={{
          position: "fixed",
          top: "5vh",
          left: "50%",
          transform: "translate(-47.5%, -50%)",
          fontSize: "0.8rem",
          color: "white",
          textAlign: "center",
          lineHeight: "1.4",
          zIndex: 10,
          pointerEvents: "none",
        }}
      >
        <div>Philipp Burwinkel, MSc Arch ETH Zürich</div>
        <div>Kian Matine, Cand. MA Arch TU München</div>
        <div>1@dr0ne.world</div>
        <div>@dr0ne.world</div>
      </div>

      {/* DR0NE */}
      <div
        id="drone-title"
        style={{
          position: "fixed",
          top: "50vh",
          left: "50%",
          transform: "translate(-47.5%, -50%)",
          fontSize: "6rem",
          letterSpacing: "0.4em",
          color: "white",
          zIndex: 10,
          pointerEvents: "none",
        }}
      >
        DR0NE
      </div>

      {/* IMAGES */}
      {pairs.length === 2 && (
        <>
          <section style={{ height: "100vh", display: "flex", scrollSnapAlign: "start" }}>
            <FadeImage src={pairs[0][0]} />
            <FadeImage src={pairs[0][1]} />
          </section>

          <section style={{ height: "100vh", display: "flex", scrollSnapAlign: "start" }}>
            <FadeImage src={pairs[1][0]} />
            <FadeImage src={pairs[1][1]} />
          </section>
        </>
      )}

      {/* UPLOAD */}
      <div style={{ position: "fixed", bottom: 20, left: 20, zIndex: 20 }}>
        <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <button onClick={() => uploadImage().catch(console.error)} disabled={!file}>
          Upload
        </button>
      </div>
    </main>
  );
}
