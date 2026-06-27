import { Link, useNavigate } from "react-router-dom";
import { ShoppingBag, Menu, X } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/context/CartContext";

const links = [
  { to: "/shop", label: "Shop All" },
  { to: "/bundles", label: "Bundles" },
  { to: "/shop?category=Exam%20Prep", label: "Exam Prep" },
  { to: "/about", label: "Our Story" },
];

export const Navbar = () => {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-50 bg-brand-cream/85 backdrop-blur-md border-b border-brand-brown/10" data-testid="navbar">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 flex items-center justify-between h-20">
        <Link to="/" className="flex flex-col leading-none" data-testid="logo-link">
          <span className="font-heading text-2xl font-semibold text-brand-ink tracking-tight">Success in Social Work</span>
          <span className="text-[10px] tracking-[0.3em] uppercase text-brand-brown font-body font-semibold">Clinician-crafted resources</span>
        </Link>

        <nav className="hidden md:flex items-center gap-9">
          {links.map((l) => (
            <Link key={l.label} to={l.to} className="text-sm font-medium text-brand-ink/80 hover:text-brand-orange transition-colors" data-testid={`nav-${l.label.replace(/\s/g, "-").toLowerCase()}`}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <button onClick={() => navigate("/cart")} className="relative p-2 text-brand-ink hover:text-brand-orange transition-colors" data-testid="cart-button" aria-label="Cart">
            <ShoppingBag strokeWidth={1.5} className="w-6 h-6" />
            {count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-brand-orange text-brand-cream text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center" data-testid="cart-count">
                {count}
              </span>
            )}
          </button>
          <button className="md:hidden p-2 text-brand-ink" onClick={() => setOpen(!open)} data-testid="mobile-menu-toggle" aria-label="Menu">
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-brand-brown/10 bg-brand-cream px-6 py-4 flex flex-col gap-4" data-testid="mobile-menu">
          {links.map((l) => (
            <Link key={l.label} to={l.to} onClick={() => setOpen(false)} className="text-base font-medium text-brand-ink">
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
};
