import { Link } from "react-router-dom";
import { Heart } from "lucide-react";

export const Footer = () => (
  <footer className="bg-brand-ink text-brand-cream/80" data-testid="footer">
    <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
      <div className="md:col-span-2">
        <h3 className="font-heading text-3xl text-brand-cream mb-3">EllenaPurpose</h3>
        <p className="text-sm max-w-md leading-relaxed text-brand-cream/70">
          Evidence-based, ready-to-use therapy and wellbeing resources, curated by a practising mental health professional. Instant digital downloads for clinicians, educators and parents.
        </p>
        <div className="flex items-center gap-2 mt-6 text-sm text-brand-cream/60">
          <Heart className="w-4 h-4 text-brand-orange" fill="#D96C4A" /> 1500+ downloads &middot; 5.0 from 20 reviews
        </div>
      </div>
      <div>
        <h4 className="text-xs uppercase tracking-[0.2em] text-brand-orange font-semibold mb-4 font-body">Shop</h4>
        <ul className="space-y-3 text-sm">
          <li><Link to="/shop" className="hover:text-brand-orange transition-colors">All Resources</Link></li>
          <li><Link to="/bundles" className="hover:text-brand-orange transition-colors">Bundles</Link></li>
          <li><Link to="/shop?category=Cheat%20Sheets" className="hover:text-brand-orange transition-colors">Cheat Sheets</Link></li>
          <li><Link to="/shop?category=Exam%20Prep" className="hover:text-brand-orange transition-colors">Exam Prep</Link></li>
        </ul>
      </div>
      <div>
        <h4 className="text-xs uppercase tracking-[0.2em] text-brand-orange font-semibold mb-4 font-body">Company</h4>
        <ul className="space-y-3 text-sm">
          <li><Link to="/about" className="hover:text-brand-orange transition-colors">Our Story</Link></li>
          <li><Link to="/shop" className="hover:text-brand-orange transition-colors">How Downloads Work</Link></li>
        </ul>
      </div>
    </div>
    <div className="border-t border-brand-cream/10 py-6 text-center text-xs text-brand-cream/50">
      © {new Date().getFullYear()} EllenaPurpose. All resources are licensed for personal and professional use only and may not be resold or redistributed. · <Link to="/admin/login" className="hover:text-brand-orange transition-colors">Admin</Link>
    </div>
  </footer>
);
