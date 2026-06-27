import { Link } from "react-router-dom";
import { Star, ArrowRight } from "lucide-react";
import { Newsletter } from "@/components/Newsletter";

const FOUNDER_IMG = "https://static.prod-images.emergentagent.com/jobs/a60d81ad-c0da-457a-a33f-7ec0130789c3/images/1c260c28b94ad54fa256c9c8b781af8a2af8eaea72c54cc70a8c35f0b56fdfc7.png";

const stats = [
  { num: "189+", label: "Therapy resources" },
  { num: "10,000+", label: "Pages of content" },
  { num: "4.9/5", label: "Average rating" },
  { num: "Instant", label: "Digital delivery" },
];

export default function About() {
  return (
    <main data-testid="about-page">
      <section className="max-w-7xl mx-auto px-6 lg:px-8 py-20 grid lg:grid-cols-2 gap-14 items-center">
        <div className="relative">
          <div className="absolute -inset-4 bg-brand-orange/10 rounded-[2rem] -rotate-2" />
          <img src={FOUNDER_IMG} alt="Ellena, founder" className="relative rounded-[2rem] shadow-xl w-full object-cover aspect-[4/5]" />
        </div>
        <div>
          <span className="text-xs tracking-[0.2em] uppercase text-brand-brown font-semibold">Meet the founder</span>
          <h1 className="font-heading text-5xl lg:text-6xl text-brand-ink mt-3 mb-6">Hi, I'm Ellena.</h1>
          <div className="space-y-4 text-brand-muted leading-relaxed">
            <p>I'm a mental health professional, and I spend my days helping people navigate their hardest seasons — alongside the therapists, counsellors, teachers and parents who support them.</p>
            <p>Everywhere I worked I saw the same thing: caring, exhausted people reinventing the wheel. Building worksheets from scratch. Searching for the right words. Prepping at midnight for tomorrow's session — or tomorrow's hard conversation at home.</p>
            <p>So I brought together the resources I wished everyone had — evidence-based, beautifully clear, and ready to use in everyday practice. Whether you're in a therapy room, a classroom or a kitchen, these tools meet you where you are.</p>
            <p className="font-heading text-2xl text-brand-ink italic">"My mission is simple: make great mental-health tools accessible to every helper and every parent, so they can spend their energy where it matters — with people."</p>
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
        <h2 className="font-heading text-3xl lg:text-4xl text-brand-ink mb-4">Every resource is grounded in real practice.</h2>
        <p className="text-brand-muted">Designed in the real world, used with real people, and refined until they're genuinely useful — for clinicians and parents alike. That's the promise behind everything in the shop.</p>
      </section>
      <Newsletter />
    </main>
  );
}
