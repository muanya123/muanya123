import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, ArrowRight } from "lucide-react";
import { fetchProducts, money } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { Newsletter } from "@/components/Newsletter";
import { useContent } from "@/context/ContentContext";
import { toast } from "sonner";

export default function Bundles() {
  const [bundles, setBundles] = useState([]);
  const { addItem } = useCart();
  const { content } = useContent();
  const c = content || {};

  useEffect(() => {
    fetchProducts({ category: "Bundles" }).then(setBundles).catch(() => {});
  }, []);

  return (
    <main data-testid="bundles-page">
      <section className="bg-brand-ink py-20">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 text-center">
          <span className="text-xs tracking-[0.2em] uppercase text-brand-orange font-semibold">Best value</span>
          <h1 className="font-heading text-5xl lg:text-6xl text-brand-cream mt-3 mb-4">{c.bundles_title || "Save big with bundles"}</h1>
          <p className="text-brand-cream/70 max-w-xl mx-auto">{c.bundles_subtitle || "Stock your whole practice in one download. Each bundle is curated by modality and population, at up to 70% off individual prices."}</p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 lg:px-8 py-16 space-y-8">
        {bundles.map((b, i) => (
          <motion.div key={b.slug} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
            className="grid md:grid-cols-12 gap-8 items-center bg-brand-cream border border-brand-brown/15 rounded-3xl overflow-hidden shadow-sm" data-testid={`bundle-${b.slug}`}>
            <div className="md:col-span-5 h-64 md:h-full">
              <img src={b.image} alt={b.title} className="w-full h-full object-cover" />
            </div>
            <div className="md:col-span-7 p-8 md:p-10">
              <div className="flex flex-wrap gap-2 mb-4">
                {b.tags.map((t) => <span key={t} className="px-3 py-1 rounded-full bg-brand-orange/10 text-brand-brown text-xs font-bold uppercase tracking-wider">{t}</span>)}
              </div>
              <h2 className="font-heading text-3xl lg:text-4xl text-brand-ink mb-2">{b.title}</h2>
              <p className="text-brand-muted mb-5">{b.description}</p>
              <ul className="grid sm:grid-cols-2 gap-2 mb-6">
                {b.inside.map((item, j) => <li key={j} className="flex items-start gap-2 text-sm text-brand-ink/90"><Check className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" /> {item}</li>)}
              </ul>
              <div className="flex flex-wrap items-center gap-5">
                <div className="flex items-baseline gap-2">
                  <span className="font-heading text-3xl text-brand-ink">{money(b.price)}</span>
                  <span className="text-brand-muted line-through">{money(b.original_price)}</span>
                  <span className="text-sm font-bold text-brand-orange">Save {money(b.original_price - b.price)}</span>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => { addItem(b); toast.success("Added to cart"); }} className="bg-brand-orange text-brand-cream rounded-full px-7 py-3 font-medium hover:bg-brand-orangeHover active:scale-95 transition-all" data-testid={`bundle-add-${b.slug}`}>Add to cart</button>
                  <Link to={`/product/${b.slug}`} className="border-2 border-brand-brown text-brand-brown rounded-full px-7 py-3 font-medium inline-flex items-center gap-2 hover:bg-brand-brown hover:text-brand-cream transition-all">Details <ArrowRight className="w-4 h-4" /></Link>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </section>
      <Newsletter />
    </main>
  );
}
