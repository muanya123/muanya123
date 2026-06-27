import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Star, Check, Download, ShieldCheck, ArrowLeft, ShoppingBag, Sparkles, FileText, BookOpen } from "lucide-react";
import { fetchProduct, money } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { toast } from "sonner";

export default function ProductDetail() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const { addItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
    fetchProduct(slug).then(setProduct).catch(() => setProduct(false));
  }, [slug]);

  if (product === false) return <div className="max-w-7xl mx-auto px-6 py-32 text-center text-brand-muted">Product not found.</div>;
  if (!product) return <div className="max-w-7xl mx-auto px-6 py-32 text-center text-brand-muted">Loading…</div>;

  const buyNow = () => { addItem(product); navigate("/cart"); };

  return (
    <main data-testid="product-page" className="bg-brand-cream">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-10">
        <Link to="/shop" className="inline-flex items-center gap-2 text-sm text-brand-muted hover:text-brand-orange mb-8"><ArrowLeft className="w-4 h-4" /> Back to shop</Link>
        <div className="grid lg:grid-cols-2 gap-12">
          <div className="lg:sticky lg:top-28 self-start">
            <div className="relative rounded-2xl overflow-hidden shadow-xl">
              <img src={product.image} alt={product.title} className="w-full object-cover aspect-[4/5]" />
              {product.is_bundle && <span className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-brand-orange text-brand-cream text-xs font-bold uppercase tracking-wider">Bundle</span>}
            </div>
          </div>

          <div>
            <span className="text-xs tracking-[0.2em] uppercase text-brand-brown font-semibold">{product.category}</span>
            <h1 className="font-heading text-4xl lg:text-5xl text-brand-ink mt-2 mb-3 leading-tight">{product.title}</h1>
            <p className="text-lg text-brand-muted mb-4">{product.subtitle}</p>
            <div className="flex items-center gap-2 mb-6">
              <div className="flex">{[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 text-brand-orange" fill="#D96C4A" />)}</div>
              <span className="text-sm text-brand-muted">{product.rating} · {product.reviews} reviews</span>
            </div>

            <div className="flex items-baseline gap-3 mb-6">
              <span className="font-heading text-4xl text-brand-ink">{money(product.price)}</span>
              {product.original_price > product.price && <span className="text-lg text-brand-muted line-through">{money(product.original_price)}</span>}
              {product.original_price > product.price && (
                <span className="px-2.5 py-1 rounded-full bg-brand-orange/10 text-brand-brown text-xs font-bold">Save {Math.round((1 - product.price / product.original_price) * 100)}%</span>
              )}
            </div>

            <div className="bg-white border border-brand-brown/15 rounded-2xl p-5 mb-6" data-testid="product-highlights">
              <h3 className="text-xs uppercase tracking-[0.18em] text-brand-brown font-semibold mb-3">Highlights</h3>
              <div className="space-y-2 text-sm text-brand-ink/90">
                <div className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-brand-orange" /> Designed by EllenaPurpose</div>
                <div className="flex items-center gap-2"><Download className="w-4 h-4 text-brand-orange" /> Digital download</div>
                <div className="flex items-center gap-2"><FileText className="w-4 h-4 text-brand-orange" /> Digital file type(s): {product.file_type || "1 PDF"}</div>
                {product.pages > 0 && <div className="flex items-center gap-2"><BookOpen className="w-4 h-4 text-brand-orange" /> {product.pages.toLocaleString()} pages</div>}
              </div>
            </div>

            <div className="text-brand-muted leading-relaxed mb-8 whitespace-pre-line" data-testid="product-description">{product.description}</div>

            {product.inside && product.inside.length > 0 && (
              <div className="bg-brand-surface rounded-2xl p-6 mb-8">
                <h3 className="font-heading text-2xl text-brand-ink mb-4">What's inside</h3>
                <ul className="space-y-3">
                  {product.inside.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-brand-ink/90">
                      <Check className="w-5 h-5 text-brand-orange shrink-0 mt-0.5" /> <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <button onClick={() => { addItem(product); toast.success("Added to cart"); }} className="flex-1 border-2 border-brand-ink text-brand-ink rounded-full px-8 py-4 font-medium inline-flex items-center justify-center gap-2 hover:bg-brand-ink hover:text-brand-cream active:scale-95 transition-all" data-testid="add-to-cart-button">
                <ShoppingBag className="w-5 h-5" /> Add to cart
              </button>
              <button onClick={buyNow} className="flex-1 bg-brand-orange text-brand-cream rounded-full px-8 py-4 font-medium hover:bg-brand-orangeHover active:scale-95 transition-all" data-testid="buy-now-button">
                Buy now
              </button>
            </div>

            <div className="flex flex-wrap gap-5 text-sm text-brand-muted mb-6">
              <span className="inline-flex items-center gap-2"><Download className="w-4 h-4 text-brand-brown" /> Instant download</span>
              <span className="inline-flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-brown" /> Secure Stripe checkout</span>
            </div>

            <div className="bg-brand-cream border border-brand-brown/15 rounded-xl p-4 text-xs text-brand-muted leading-relaxed" data-testid="product-legal-note">
              <strong className="text-brand-ink">Please note:</strong> This is a digital product, no physical item will be shipped. All sales are final. These resources are licensed for your personal and professional use only and may not be resold, shared or redistributed.
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
