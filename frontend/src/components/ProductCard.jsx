import { Link } from "react-router-dom";
import { Star, Download, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { useCart } from "@/context/CartContext";
import { money } from "@/lib/api";
import { toast } from "sonner";

export const ProductCard = ({ product, index = 0 }) => {
  const { addItem } = useCart();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: (index % 4) * 0.06 }}
      className="group bg-brand-cream border border-brand-brown/15 rounded-2xl shadow-[0_4px_20px_rgba(138,90,68,0.05)] hover:shadow-[0_8px_30px_rgba(138,90,68,0.12)] hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col"
      data-testid="product-card"
    >
      <Link to={`/product/${product.slug}`} className="block relative overflow-hidden aspect-[4/3]">
        <img src={product.image} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-cream/90 text-brand-brown text-[10px] font-bold uppercase tracking-wider">
          <Download className="w-3 h-3" /> Digital
        </span>
        {product.is_bundle && (
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-brand-orange text-brand-cream text-[10px] font-bold uppercase tracking-wider">Bundle</span>
        )}
      </Link>
      <div className="p-5 flex flex-col flex-1">
        <span className="text-[10px] uppercase tracking-[0.18em] text-brand-brown font-semibold mb-1">{product.category}</span>
        <Link to={`/product/${product.slug}`}>
          <h3 className="font-heading text-xl text-brand-ink leading-snug mb-1 hover:text-brand-orange transition-colors">{product.title}</h3>
        </Link>
        <p className="text-sm text-brand-muted mb-3 line-clamp-2">{product.subtitle}</p>
        <div className="flex items-center gap-1 mb-4 text-xs text-brand-muted">
          <Star className="w-3.5 h-3.5 text-brand-orange" fill="#D96C4A" />
          <span className="font-semibold text-brand-ink">{product.rating}</span>
          <span>({product.reviews})</span>
        </div>
        <div className="mt-auto flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-lg text-brand-ink">{money(product.price)}</span>
            {product.original_price > product.price && (
              <span className="text-sm text-brand-muted line-through">{money(product.original_price)}</span>
            )}
          </div>
          <button
            onClick={() => { addItem(product); toast.success(`${product.title} added to cart`); }}
            className="w-10 h-10 rounded-full bg-brand-ink text-brand-cream flex items-center justify-center hover:bg-brand-orange active:scale-95 transition-all"
            data-testid={`add-to-cart-${product.slug}`}
            aria-label="Add to cart"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};
