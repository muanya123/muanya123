import { Link } from "react-router-dom";
import { Star, ArrowRight } from "lucide-react";
import { Newsletter } from "@/components/Newsletter";

const FOUNDER_IMG = "https://images.unsplash.com/photo-1580489944761-15a19d654956?crop=entropy&cs=srgb&fm=jpg&q=85&w=1000";

const stats = [
  { num: "20+", label: "Years in practice" },
  { num: "35,800+", label: "Resources downloaded" },
  { num: "4.9/5", label: "From 1,400+ reviews" },
  { num: "10,000+", label: "Helpers served" },
];

export default function About() {
  return (
    <main data-testid="about-page">
      <section className="max-w-7xl mx-auto px-6 lg:px-8 py-20 grid lg:grid-cols-2 gap-14 items-center">
        <div className="relative">
          <div className="absolute -inset-4 bg-brand-orange/10 rounded-[2rem] -rotate-2" />
          <img src={FOUNDER_IMG} alt="Mary Beth, founder" className="relative rounded-[2rem] shadow-xl w-full object-cover aspect-[4/5]" />
        </div>
        <div>
          <span className="text-xs tracking-[0.2em] uppercase text-brand-brown font-semibold">Meet the founder</span>
          <h1 className="font-heading text-5xl lg:text-6xl text-brand-ink mt-3 mb-6">Hi, I'm Mary Beth.</h1>
          <div className="space-y-4 text-brand-muted leading-relaxed">
            <p>For over two decades I've sat across from people in their most vulnerable moments — as a clinician, a supervisor, and a mentor to new social workers preparing for licensure.</p>
            <p>Along the way I noticed the same thing everywhere I worked: brilliant, exhausted helpers reinventing the wheel. Building worksheets from scratch. Searching for the right words. Prepping at midnight for tomorrow's session.</p>
            <p>So I started creating the resources I wished I'd had — evidence-based, beautifully clear, and ready to use. Today those tools have been downloaded over 35,800 times by therapists, counsellors, school staff and students around the world.</p>
            <p className="font-heading text-2xl text-brand-ink italic">"My mission is simple: make great clinical tools accessible to every helper, so they can spend their energy where it matters — with people."</p>
          </div>
          <Link to="/shop" className="inline-flex items-center gap-2 mt-8 bg-brand-orange text-brand-cream rounded-full px-8 py-4 font-medium hover:bg-brand-orangeHover active:scale-95 transition-all" data-testid="about-cta">
            Explore the resources <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      <section className="bg-brand-surface py-16">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {stats.map((s) => (
            <div key={s.label}>
              <div className="font-heading text-4xl lg:text-5xl text-brand-orange">{s.num}</div>
              <div className="text-sm text-brand-muted mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-6 py-20 text-center">
        <div className="flex justify-center mb-4">{[...Array(5)].map((_, i) => <Star key={i} className="w-5 h-5 text-brand-orange" fill="#D96C4A" />)}</div>
        <h2 className="font-heading text-3xl lg:text-4xl text-brand-ink mb-4">Every resource carries 20 years of practice.</h2>
        <p className="text-brand-muted">Designed in the real world, tested with real clients, and refined until they're genuinely useful. That's the promise behind everything in the shop.</p>
      </section>
      <Newsletter />
    </main>
  );
}
