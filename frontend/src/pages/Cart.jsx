import { useState } from "react";
import { Link } from "react-router-dom";
import { Trash2, Minus, Plus, ShieldCheck, Download, ArrowLeft, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { createCheckout, money } from "@/lib/api";
import { useContent } from "@/context/ContentContext";
import { toast } from "sonner";

export default function Cart() {
  const { items, removeItem, updateQty, total, count } = useCart();
  const { content } = useContent();
  const c = content || {};
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const checkout = async () => {
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      toast.error("Please enter your email so we can send your downloads.");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        items: items.map((i) => ({ slug: i.slug, quantity: i.quantity })),
        origin_url: window.location.origin,
        email,
      };
      const { url } = await createCheckout(payload);
      if (url) window.location.href = url;
      else throw new Error();
    } catch {
      toast.error("Couldn't start checkout. Please try again.");
      setLoading(false);
    }
  };

  if (count === 0) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-32 text-center" data-testid="cart-empty">
        <ShoppingBag className="w-14 h-14 text-brand-brown/40 mx-auto mb-6" strokeWidth={1.5} />
        <h1 className="font-heading text-4xl text-brand-ink mb-3">Your cart is empty</h1>
        <p className="text-brand-muted mb-8">Find a resource your clients will love.</p>
        <Link to="/shop" className="bg-brand-orange text-brand-cream rounded-full px-8 py-4 font-medium inline-flex items-center gap-2 hover:bg-brand-orangeHover transition-all">Browse resources</Link>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-6 lg:px-8 py-12" data-testid="cart-page">
      <Link to="/shop" className="inline-flex items-center gap-2 text-sm text-brand-muted hover:text-brand-orange mb-6"><ArrowLeft className="w-4 h-4" /> Continue shopping</Link>
      <h1 className="font-heading text-5xl text-brand-ink mb-10">{c.cart_title || "Your cart"}</h1>

      <div className="grid lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div key={item.slug} className="flex gap-4 bg-brand-cream border border-brand-brown/15 rounded-2xl p-4" data-testid={`cart-item-${item.slug}`}>
              <img src={item.image} alt={item.title} className="w-24 h-24 rounded-xl object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <Link to={`/product/${item.slug}`} className="font-heading text-xl text-brand-ink hover:text-brand-orange">{item.title}</Link>
                <div className="text-sm text-brand-muted mb-2">{money(item.price)} each</div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-brand-brown/20 rounded-full">
                    <button onClick={() => updateQty(item.slug, item.quantity - 1)} className="p-2 text-brand-ink hover:text-brand-orange" data-testid={`decrease-${item.slug}`}><Minus className="w-4 h-4" /></button>
                    <span className="w-8 text-center text-sm font-medium" data-testid={`qty-${item.slug}`}>{item.quantity}</span>
                    <button onClick={() => updateQty(item.slug, item.quantity + 1)} className="p-2 text-brand-ink hover:text-brand-orange" data-testid={`increase-${item.slug}`}><Plus className="w-4 h-4" /></button>
                  </div>
                  <button onClick={() => removeItem(item.slug)} className="text-brand-muted hover:text-red-500 inline-flex items-center gap-1 text-sm" data-testid={`remove-${item.slug}`}><Trash2 className="w-4 h-4" /> Remove</button>
                </div>
              </div>
              <div className="font-semibold text-brand-ink">{money(item.price * item.quantity)}</div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-brand-surface rounded-2xl p-6 sticky top-28" data-testid="order-summary">
            <h2 className="font-heading text-2xl text-brand-ink mb-5">Order summary</h2>
            <div className="flex justify-between text-sm text-brand-muted mb-2"><span>Subtotal ({count} items)</span><span>{money(total)}</span></div>
            <div className="flex justify-between text-sm text-brand-muted mb-4"><span>Delivery</span><span className="text-brand-orange font-medium">Instant download</span></div>
            <div className="border-t border-brand-brown/15 pt-4 flex justify-between font-semibold text-lg text-brand-ink mb-5"><span>Total</span><span data-testid="cart-total">{money(total)}</span></div>

            <label className="text-sm font-medium text-brand-ink mb-1 block">Email for your downloads</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@practice.com"
              className="w-full bg-brand-cream border border-brand-brown/20 rounded-xl px-4 py-3 mb-4 focus:outline-none focus:ring-2 focus:ring-brand-orange/40" data-testid="checkout-email" />

            <button onClick={checkout} disabled={loading} className="w-full bg-brand-orange text-brand-cream rounded-full py-4 font-medium hover:bg-brand-orangeHover active:scale-95 transition-all disabled:opacity-60" data-testid="checkout-button">
              {loading ? "Redirecting…" : "Secure checkout"}
            </button>
            <div className="flex flex-col gap-2 mt-5 text-xs text-brand-muted">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-brown" /> Secured by Stripe</span>
              <span className="inline-flex items-center gap-2"><Download className="w-4 h-4 text-brand-brown" /> Files delivered instantly after payment</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
