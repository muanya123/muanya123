import { useState } from "react";
import { ArrowRight, Gift } from "lucide-react";
import { subscribeNewsletter } from "@/lib/api";
import { toast } from "sonner";

export const Newsletter = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      const res = await subscribeNewsletter(email);
      toast.success(res.message);
      setEmail("");
    } catch {
      toast.error("Please enter a valid email address.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-brand-orange relative overflow-hidden" data-testid="newsletter-section">
      <div className="absolute inset-0 grain opacity-10" />
      <div className="max-w-4xl mx-auto px-6 lg:px-8 py-20 lg:py-28 text-center relative">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-cream/20 text-brand-cream text-xs font-bold uppercase tracking-wider mb-6">
          <Gift className="w-4 h-4" /> Free resource
        </span>
        <h2 className="font-heading text-4xl lg:text-5xl text-brand-cream mb-4">Get a free Coping Skills Cheat Sheet</h2>
        <p className="text-brand-cream/90 text-base max-w-xl mx-auto mb-8">
          Join thousands of therapists, counsellors, teachers and parents. Drop your email and we'll send a free, clinician-reviewed worksheet plus first access to new tools and member-only discounts.
        </p>
        <form onSubmit={submit} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto" data-testid="newsletter-form">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@practice.com"
            className="flex-1 bg-brand-cream/95 rounded-full px-6 py-4 text-brand-ink placeholder:text-brand-muted/70 focus:outline-none focus:ring-2 focus:ring-brand-ink/30"
            data-testid="newsletter-email-input"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-brand-ink text-brand-cream rounded-full px-7 py-4 font-medium inline-flex items-center justify-center gap-2 hover:bg-brand-brown active:scale-95 transition-all disabled:opacity-60"
            data-testid="newsletter-submit"
          >
            {loading ? "Sending..." : "Send it to me"} <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </section>
  );
};
