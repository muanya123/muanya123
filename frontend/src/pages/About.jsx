import { Link } from "react-router-dom";
import { Star, ArrowRight } from "lucide-react";
import { Newsletter } from "@/components/Newsletter";
import { useContent } from "@/context/ContentContext";

const FOUNDER_IMG = "https://customer-assets.emergentagent.com/job_success-social-work/artifacts/xmakm44f_IMG_7056.png";

const stats = [
  { num: "189+", label: "Therapy resources" },
  { num: "10,000+", label: "Pages of content" },
  { num: "4.9/5", label: "Average rating" },
  { num: "Instant", label: "Digital delivery" },
];

export default function About() {
  const { content } = useContent();
  const c = content || {};
  return (
    <main data-testid="about-page">
      <section className="max-w-7xl mx-auto px-6 lg:px-8 py-20 grid lg:grid-cols-2 gap-14 items-center">
        <div className="relative">
          <div className="absolute -inset-4 bg-brand-orange/10 rounded-[2rem] -rotate-2" />
          <img src={c.founder_image || FOUNDER_IMG} alt="Ellena, founder" className="relative rounded-[2rem] shadow-xl w-full object-cover object-top aspect-[4/5]" />
        </div>
        <div>
          <span className="text-xs tracking-[0.2em] uppercase text-brand-brown font-semibold">Meet the founder</span>
          <h1 className="font-heading text-5xl lg:text-6xl text-brand-ink mt-3 mb-6" data-testid="about-title">{c.about_title || "Hi, I'm Ellena."}</h1>
          <div className="space-y-4 text-brand-muted leading-relaxed" data-testid="about-body">
            <p className="whitespace-pre-line">{c.about_intro || "I'm Ellena, a mental health professional who cares deeply about making everyday support feel calmer and more doable, for the people who give so much to others and for those quietly doing the work themselves."}</p>
            <p className="whitespace-pre-line">{c.about_help || "These resources are here to make your life easier. Whether you are guiding a client, supporting a student, or helping your own family, you'll find clear, ready-to-use tools you can download in seconds and put to work straight away. No prep, no guesswork, just practical support when you need it."}</p>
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
        <h2 className="font-heading text-3xl lg:text-4xl text-brand-ink mb-4">Resources you can trust.</h2>
        <p className="text-brand-muted">Carefully chosen and ready to use, so you can spend less time preparing and more time helping the people in front of you.</p>
      </section>
      <Newsletter />
    </main>
  );
}
