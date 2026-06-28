import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchProducts, fetchCategories } from "@/lib/api";
import { ProductCard } from "@/components/ProductCard";
import { Newsletter } from "@/components/Newsletter";
import { useContent } from "@/context/ContentContext";

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const active = params.get("category") || "All";
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const { content } = useContent();
  const c = content || {};

  useEffect(() => {
    fetchCategories().then((c) => setCategories(["All", ...c])).catch(() => {});
  }, []);

  useEffect(() => {
    const p = {};
    if (active !== "All") p.category = active;
    if (search) p.search = search;
    fetchProducts(p).then(setProducts).catch(() => {});
  }, [active, search]);

  const setCategory = (cat) => {
    if (cat === "All") setParams({});
    else setParams({ category: cat });
  };

  return (
    <main data-testid="shop-page">
      <section className="bg-brand-surface py-16 border-b border-brand-brown/10">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <span className="text-xs tracking-[0.2em] uppercase text-brand-brown font-semibold">The collection</span>
          <h1 className="font-heading text-5xl lg:text-6xl text-brand-ink mt-3 mb-4">{c.shop_title || "Shop all resources"}</h1>
          <p className="text-brand-muted max-w-xl">{c.shop_subtitle || "Clinician-crafted, instantly downloadable tools for every modality and population you support."}</p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 lg:px-8 py-12">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-10">
          <div className="flex flex-wrap gap-2" data-testid="category-filters">
            {categories.map((cat) => (
              <button key={cat} onClick={() => setCategory(cat)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${active === cat ? "bg-brand-ink text-brand-cream" : "bg-brand-surface text-brand-ink hover:bg-brand-brown/15"}`}
                data-testid={`category-${cat.replace(/[\s&]+/g, "-").toLowerCase()}`}>
                {cat}
              </button>
            ))}
          </div>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search resources..."
            className="bg-brand-surface border border-brand-brown/20 rounded-full px-5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/40 w-full lg:w-64"
            data-testid="shop-search" />
        </div>

        {products.length === 0 ? (
          <p className="text-center text-brand-muted py-20" data-testid="no-results">No resources found. Try another category.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map((p, i) => <ProductCard key={p.slug} product={p} index={i} />)}
          </div>
        )}
      </section>
      <Newsletter />
    </main>
  );
}
