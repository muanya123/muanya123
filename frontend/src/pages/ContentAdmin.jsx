import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Upload, Loader2, Save } from "lucide-react";
import { getContent, adminMe, adminUpdateContent, adminUploadImage } from "@/lib/api";
import { useContent } from "@/context/ContentContext";
import { toast } from "sonner";

const FIELDS = [
  { section: "Top picture banner (all pages)" },
  { key: "banner_text", label: "Banner heading", type: "text" },
  { key: "banner_image", label: "Banner image", type: "image" },
  { key: "banner_enabled", label: "Show banner", type: "toggle" },
  { section: "Homepage hero" },
  { key: "hero_title", label: "Hero title", type: "text" },
  { key: "hero_subtitle", label: "Hero subtitle", type: "textarea" },
  { key: "hero_image", label: "Hero image", type: "image" },
  { section: "About page" },
  { key: "about_title", label: "About heading", type: "text" },
  { key: "about_intro", label: "About me", type: "textarea" },
  { key: "about_help", label: "How these resources help", type: "textarea" },
  { key: "founder_image", label: "Your photo", type: "image" },
  { section: "Shop page" },
  { key: "shop_title", label: "Shop heading", type: "text" },
  { key: "shop_subtitle", label: "Shop subtitle", type: "textarea" },
  { section: "Bundles page" },
  { key: "bundles_title", label: "Bundles heading", type: "text" },
  { key: "bundles_subtitle", label: "Bundles subtitle", type: "textarea" },
  { section: "Cart page" },
  { key: "cart_title", label: "Cart heading", type: "text" },
];

export default function ContentAdmin() {
  const navigate = useNavigate();
  const { refresh } = useContent();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState(null);

  useEffect(() => {
    if (!localStorage.getItem("siw_admin_token")) { navigate("/admin/login"); return; }
    adminMe().then(() => getContent().then(setForm)).catch(() => {
      localStorage.removeItem("siw_admin_token");
      navigate("/admin/login");
    });
  }, [navigate]);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onUpload = async (key, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey(key);
    try {
      const { url } = await adminUploadImage(file);
      setField(key, url);
      toast.success("Image uploaded");
    } catch { toast.error("Upload failed"); }
    finally { setUploadingKey(null); }
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        banner_text: form.banner_text, banner_image: form.banner_image, banner_enabled: !!form.banner_enabled,
        hero_title: form.hero_title, hero_subtitle: form.hero_subtitle, hero_image: form.hero_image,
        about_title: form.about_title, about_intro: form.about_intro, about_help: form.about_help, founder_image: form.founder_image,
        shop_title: form.shop_title, shop_subtitle: form.shop_subtitle,
        bundles_title: form.bundles_title, bundles_subtitle: form.bundles_subtitle,
        cart_title: form.cart_title,
      };
      await adminUpdateContent(payload);
      refresh();
      toast.success("Site content saved");
    } catch { toast.error("Save failed"); }
    finally { setSaving(false); }
  };

  if (!form) return <div className="py-32 text-center text-brand-muted">Loading…</div>;

  return (
    <main className="max-w-3xl mx-auto px-6 lg:px-8 py-12" data-testid="content-admin-page">
      <Link to="/admin" className="inline-flex items-center gap-2 text-sm text-brand-muted hover:text-brand-orange mb-6"><ArrowLeft className="w-4 h-4" /> Back to products</Link>
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-xs tracking-[0.2em] uppercase text-brand-brown font-semibold">Dashboard</span>
          <h1 className="font-heading text-5xl text-brand-ink mt-2">Edit site content</h1>
          <p className="text-brand-muted mt-1">Update text and images across your pages.</p>
        </div>
        <button onClick={save} disabled={saving} className="bg-brand-orange text-brand-cream rounded-full px-6 py-3 font-medium inline-flex items-center gap-2 hover:bg-brand-orangeHover transition-all disabled:opacity-60" data-testid="content-save-button">
          <Save className="w-4 h-4" /> {saving ? "Saving…" : "Save changes"}
        </button>
      </div>

      <div className="space-y-5">
        {FIELDS.map((f, i) => {
          if (f.section) return <h2 key={i} className="font-heading text-2xl text-brand-ink pt-6 border-t border-brand-brown/10">{f.section}</h2>;
          if (f.type === "toggle") return (
            <label key={f.key} className="flex items-center gap-2 text-sm text-brand-ink cursor-pointer">
              <input type="checkbox" checked={!!form[f.key]} onChange={(e) => setField(f.key, e.target.checked)} data-testid={`content-${f.key}`} /> {f.label}
            </label>
          );
          if (f.type === "image") return (
            <div key={f.key}>
              <label className="text-sm font-medium text-brand-ink mb-1 block">{f.label}</label>
              {form[f.key] && <img src={form[f.key]} alt="" className="w-40 h-28 object-cover rounded-xl mb-3 border border-brand-brown/15" data-testid={`content-${f.key}-preview`} />}
              <label className="inline-flex items-center gap-2 cursor-pointer bg-white border border-brand-brown/20 rounded-xl px-4 py-2.5 text-sm hover:bg-brand-surface">
                {uploadingKey === f.key ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} {uploadingKey === f.key ? "Uploading…" : "Upload image"}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => onUpload(f.key, e)} data-testid={`content-${f.key}-input`} />
              </label>
            </div>
          );
          return (
            <div key={f.key}>
              <label className="text-sm font-medium text-brand-ink mb-1 block">{f.label}</label>
              {f.type === "textarea"
                ? <textarea rows={4} value={form[f.key] || ""} onChange={(e) => setField(f.key, e.target.value)} className="inp resize-none" data-testid={`content-${f.key}`} />
                : <input value={form[f.key] || ""} onChange={(e) => setField(f.key, e.target.value)} className="inp" data-testid={`content-${f.key}`} />}
            </div>
          );
        })}
      </div>
    </main>
  );
}
