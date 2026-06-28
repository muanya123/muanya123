import { useContent } from "@/context/ContentContext";

export const PictureBanner = () => {
  const { content } = useContent();
  if (!content || content.banner_enabled === false || !content.banner_image) return null;
  return (
    <section className="relative w-full h-40 sm:h-52 lg:h-64 overflow-hidden" data-testid="picture-banner">
      <img src={content.banner_image} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-brand-ink/65 via-brand-ink/40 to-brand-ink/20" />
      <div className="relative h-full max-w-7xl mx-auto px-6 lg:px-8 flex flex-col items-start justify-center">
        <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl text-brand-cream max-w-2xl leading-tight" data-testid="picture-banner-text">
          {content.banner_text}
        </h2>
      </div>
    </section>
  );
};
