import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Star, ArrowRight, ShieldCheck, Zap, BookOpen, Brain, Quote } from "lucide-react";
import { fetchProducts, money } from "@/lib/api";
import { ProductCard } from "@/components/ProductCard";
import { Newsletter } from "@/components/Newsletter";

const HERO_IMG = "https://images.unsplash.com/photo-1612367980327-7454a7276aa7?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200";
const FOUNDER_IMG = "https://customer-assets.emergentagent.com/job_success-social-work/artifacts/xmakm44f_IMG_7056.png";

const benefits = [
  { icon: Brain, title: "Science-backed", text: "Every worksheet is grounded in CBT, DBT, ACT and polyvagal frameworks, not guesswork." },
  { icon: Zap, title: "Instant download", text: "Pay once, download immediately. Print or share digitally with clients in seconds." },
  { icon: BookOpen, title: "Ready to use", text: "Clean, client-friendly design that needs zero editing. Open, print, and you're in session." },
  { icon: ShieldCheck, title: "Clinician-made", text: "Created by a licensed mental health professional with 10+ years of front-line experience." },
];

const testimonials = [
  { name: "Emily R., EMDR Therapist", text: "Brilliant and genuinely useful as a new EMDR therapist. The resourcing scripts saved me hours of prep." },
  { name: "Lisa M., LCSW", text: "A resource I'll use time and time again. My clients respond to how clear and calming the worksheets feel." },
  { name: "Ariana T., School Counsellor", text: "Well organised, helpful, and delivered immediately. The teen tools are exactly what my caseload needed." },
];

const social = ["35,800+ Downloads", "4.9/5 Average Rating", "Trusted by 10,000+ Therapists", "Instant Digital Delivery", "Clinician-Crafted"];

export default function Home() {
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    fetchProducts({ featured: true }).then(setFeatured).catch(() => {});
  }, []);

  return (
    <main data-testid="home-page">
      {/* HERO */}
      <section className="relative overflow-hidden bg-brand-cream">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-20 lg:py-28 grid lg:grid-cols-2 gap-14 items-center">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="flex items-center gap-2 mb-6">
              <div className="flex">{[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 text-brand-orange" fill="#D96C4A" />)}</div>
              <span className="text-sm text-brand-muted font-medium">4.9 from 1,400+ reviews</span>
            </div>
            <h1 className="font-heading text-5xl lg:text-6xl xl:text-7xl text-brand-ink leading-[1.02] tracking-tight mb-6">
              Therapy resources that feel as good as they work.
            </h1>
            <p className="text-lg text-brand-muted max-w-lg mb-9 leading-relaxed">
              Evidence-based worksheets, workbooks and flashcards for parents, coaches, therapists, counsellors, social workers and teachers. Download instantly and put them to work in everyday practice.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/shop" className="bg-brand-orange text-brand-cream rounded-full px-8 py-4 font-medium inline-flex items-center justify-center gap-2 hover:bg-brand-orangeHover active:scale-95 transition-all" data-testid="hero-cta">
                Browse all resources <ArrowRight className="w-5 h-5" />
              </Link>
              <Link to="/bundles" className="border-2 border-brand-brown text-brand-brown rounded-full px-8 py-4 font-medium inline-flex items-center justify-center hover:bg-brand-brown hover:text-brand-cream transition-all" data-testid="hero-secondary-cta">
                See the bundles
              </Link>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.15 }} className="relative">
            <div className="absolute -inset-4 bg-brand-surface rounded-[2rem] -rotate-2" />
            <img src={HERO_IMG} alt="Therapy worksheets" className="relative rounded-[2rem] shadow-2xl w-full object-cover aspect-[4/5]" />
            <div className="absolute -bottom-6 -left-6 bg-brand-ink text-brand-cream rounded-2xl px-6 py-4 shadow-xl">
              <div className="font-heading text-3xl">8,000+</div>
              <div className="text-xs uppercase tracking-wider text-brand-cream/70">pages of resources</div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SOCIAL PROOF MARQUEE */}
      <section className="bg-brand-surface py-5 border-y border-brand-brown/10 overflow-hidden" data-testid="social-proof-bar">
        <div className="flex whitespace-nowrap marquee">
          {[...social, ...social, ...social].map((s, i) => (
            <span key={i} className="mx-8 text-sm font-semibold uppercase tracking-[0.15em] text-brand-brown flex items-center gap-8">
              {s} <span className="text-brand-orange">✦</span>
            </span>
          ))}
        </div>
      </section>

      {/* MADE FOR */}
      <section className="max-w-7xl mx-auto px-6 lg:px-8 pt-16 lg:pt-24 text-center" data-testid="audience-section">
        <span className="text-xs tracking-[0.2em] uppercase text-brand-brown font-semibold">Made for</span>
        <h2 className="font-heading text-3xl lg:text-4xl text-brand-ink mt-3 mb-4">The people who help people</h2>
        <p className="text-brand-muted max-w-2xl mx-auto mb-8">Made for parents of children diagnosed with Autism and ADHD, and the coaches, therapists, counsellors, social workers and teachers who support them every day.</p>
        <div className="flex flex-wrap justify-center gap-3">
          {audiences.map((a, i) => (
            <motion.span key={a} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-surface border border-brand-brown/15 text-brand-ink font-medium" data-testid={`audience-${a.replace(/\s/g, "-").toLowerCase()}`}>
              <Check className="w-4 h-4 text-brand-orange" /> {a}
            </motion.span>
          ))}
        </div>
      </section>

      {/* BENEFITS */}
      <section className="max-w-7xl mx-auto px-6 lg:px-8 py-20 lg:py-28" data-testid="benefits-section">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs tracking-[0.2em] uppercase text-brand-brown font-semibold">Why clinicians choose us</span>
          <h2 className="font-heading text-4xl lg:text-5xl text-brand-ink mt-3">Built for real practice. Clinician-made.</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {benefits.map((b, i) => (
            <motion.div key={b.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
              className="bg-brand-cream border border-brand-brown/15 rounded-2xl p-8 hover:-translate-y-1 hover:shadow-lg transition-all">
              <div className="w-12 h-12 rounded-xl bg-brand-orange/10 flex items-center justify-center mb-5">
                <b.icon className="w-6 h-6 text-brand-orange" strokeWidth={1.5} />
              </div>
              <h3 className="font-heading text-2xl text-brand-ink mb-2">{b.title}</h3>
              <p className="text-sm text-brand-muted leading-relaxed">{b.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FEATURED */}
      <section className="bg-brand-surface py-20 lg:py-28" data-testid="featured-section">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex items-end justify-between mb-12">
            <div>
              <span className="text-xs tracking-[0.2em] uppercase text-brand-brown font-semibold">Bestsellers</span>
              <h2 className="font-heading text-4xl lg:text-5xl text-brand-ink mt-3">Therapist favourites</h2>
            </div>
            <Link to="/shop" className="hidden sm:inline-flex items-center gap-2 text-brand-orange font-medium hover:gap-3 transition-all">View all <ArrowRight className="w-4 h-4" /></Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {featured.slice(0, 4).map((p, i) => <ProductCard key={p.slug} product={p} index={i} />)}
          </div>
        </div>
      </section>

      {/* FOUNDER STORY */}
      <section className="max-w-7xl mx-auto px-6 lg:px-8 py-20 lg:py-28 grid lg:grid-cols-2 gap-14 items-center" data-testid="founder-section">
        <div className="relative order-2 lg:order-1">
          <div className="absolute -inset-4 bg-brand-orange/10 rounded-[2rem] rotate-2" />
          <img src={FOUNDER_IMG} alt="Ellena, founder" className="relative rounded-[2rem] shadow-xl w-full object-cover aspect-[4/5]" />
        </div>
        <div className="order-1 lg:order-2">
          <span className="text-xs tracking-[0.2em] uppercase text-brand-brown font-semibold">Our story</span>
          <h2 className="font-heading text-4xl lg:text-5xl text-brand-ink mt-3 mb-6">Made by a mental health professional who truly gets it.</h2>
          <div className="space-y-4 text-brand-muted leading-relaxed">
            <p>I'm Ellena, a mental health professional who spends my days supporting people through their hardest moments. I curated this library because I was tired of cobbling resources together late at night between sessions and school runs.</p>
            <p>Every tool here is something I'd actually hand a client, a student or my own family: clear, compassionate, and grounded in the science. No fluff, no jargon, just resources that make supporting others lighter and progress faster.</p>
            <p className="font-heading text-2xl text-brand-ink italic">"Good tools shouldn't be a luxury. They belong on every helper's and parent's desk."</p>
          </div>
          <Link to="/about" className="inline-flex items-center gap-2 mt-8 text-brand-orange font-medium hover:gap-3 transition-all" data-testid="founder-cta">
            Read the full story <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="bg-brand-ink py-20 lg:py-28" data-testid="testimonials-section">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="text-xs tracking-[0.2em] uppercase text-brand-orange font-semibold">Loved by helpers everywhere</span>
            <h2 className="font-heading text-4xl lg:text-5xl text-brand-cream mt-3">What people are saying</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className="bg-brand-cream/5 border border-brand-cream/10 rounded-2xl p-8">
                <Quote className="w-8 h-8 text-brand-orange mb-4" />
                <p className="text-brand-cream/90 leading-relaxed mb-6">{t.text}</p>
                <div className="flex items-center gap-1 mb-2">{[...Array(5)].map((_, j) => <Star key={j} className="w-4 h-4 text-brand-orange" fill="#D96C4A" />)}</div>
                <div className="text-sm font-semibold text-brand-cream">{t.name}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Newsletter />
    </main>
  );
}
