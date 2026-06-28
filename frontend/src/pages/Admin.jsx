import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, LogOut, X, Upload, Loader2, Package, Sliders } from "lucide-react";
import { fetchProducts, fetchCategories, adminMe, adminCreateProduct, adminUpdateProduct, adminDeleteProduct, adminUploadImage, money } from "@/lib/api";
import { toast } from "sonner";

const EMPTY = {
  title: "", subtitle: "", description: "", category: "Workbooks", price: "", original_price: "",
  image: "", is_bundle: false, featured: false, pages: 0, file_type: "1 PDF", tagsText: "", insideText: "",
};

export default function Admin() {
  const navigate = useNavigate();
  const [authed, setAuthed] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(null);
  const [editingSlug, setEditingSlug] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(() => {
    fetchProducts().then(setProducts).catch(() => {});
    fetchCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("siw_admin_token")) { navigate("/admin/login"); return; }
    adminMe().then(() => { setAuthed(true); load(); }).catch(() => {
      localStorage.removeItem("siw_admin_token");
      navigate("/admin/login");
    });
  }, [navigate, load]);

  const logout = () => { localStorage.removeItem("siw_admin_token"); navigate("/admin/login"); };

  const openNew = () => { setEditingSlug(null); setForm({ ...EMPTY }); };
  const openEdit = (p) => {
    setEditingSlug(p.slug);
    setForm({ ...p, price: String(p.price), original_price: String(p.original_price), tagsText: (p.tags || []).join(", "), insideText: (p.inside || []).join("\n") });
  };
  const closeForm = () => setForm(null);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await adminUploadImage(file);
      setField("image", url);
      toast.success("Image uploaded");
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!form.title || !form.price) { toast.error("Title and price are required"); return; }
    setSaving(true);
    const payload = {
      title: form.title, subtitle: form.subtitle, description: form.description, category: form.category,
      price: parseFloat(form.price), original_price: parseFloat(form.original_price) || 0,
      image: form.image, is_bundle: !!form.is_bundle, featured: !!form.featured, pages: parseInt(form.pages) || 0,
      file_type: form.file_type || "1 PDF",
      tags: form.tagsText.split(",").map((t) => t.trim()).filter(Boolean),
      inside: form.insideText.split("\n").map((t) => t.trim()).filter(Boolean),
    };
    try {
      if (editingSlug) { await adminUpdateProduct(editingSlug, payload); toast.success("Product updated"); }
      else { await adminCreateProduct(payload); toast.success("Product created"); }
      closeForm();
      load();
    } catch (err) {
      const d = err?.response?.data?.detail;
      toast.error(typeof d === "string" ? d : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (slug) => {
    if (!window.confirm("Delete this product? This cannot be undone.")) return;
    try { await adminDeleteProduct(slug); toast.success("Product deleted"); load(); }
    catch { toast.error("Delete failed"); }
  };

  if (authed === null) return <div className="py-32 text-center text-brand-muted">Loading…</div>;

  return (
    <main className="max-w-7xl mx-auto px-6 lg:px-8 py-12" data-testid="admin-page">
      <div className="flex items-center justify-between mb-10">
        <div>
          <span className="text-xs tracking-[0.2em] uppercase text-brand-brown font-semibold">Dashboard</span>
          <h1 className="font-heading text-5xl text-brand-ink mt-2">Manage products</h1>
          <p className="text-brand-muted mt-1">{products.length} products in your store</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => navigate("/admin/content")} className="border border-brand-brown/30 text-brand-ink rounded-full px-5 py-3 font-medium inline-flex items-center gap-2 hover:bg-brand-surface transition-all" data-testid="admin-content-button">
            <Sliders className="w-4 h-4" /> Edit site content
          </button>
          <button onClick={openNew} className="bg-brand-orange text-brand-cream rounded-full px-6 py-3 font-medium inline-flex items-center gap-2 hover:bg-brand-orangeHover transition-all" data-testid="admin-new-product-button">
            <Plus className="w-5 h-5" /> New product
          </button>
          <button onClick={logout} className="border border-brand-brown/30 text-brand-ink rounded-full px-5 py-3 font-medium inline-flex items-center gap-2 hover:bg-brand-surface transition-all" data-testid="admin-logout-button">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </div>

      <div className="bg-white border border-brand-brown/15 rounded-2xl overflow-hidden" data-testid="admin-product-list">
        {products.map((p) => (
          <div key={p.slug} className="flex items-center gap-4 p-4 border-b border-brand-brown/10 last:border-0 hover:bg-brand-cream/50" data-testid={`admin-row-${p.slug}`}>
            <img src={p.image} alt={p.title} className="w-14 h-14 rounded-lg object-cover shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="font-medium text-brand-ink truncate">{p.title} {p.is_bundle && <span className="text-[10px] uppercase bg-brand-orange/10 text-brand-brown px-2 py-0.5 rounded-full ml-1">Bundle</span>}</div>
              <div className="text-sm text-brand-muted">{p.category} · {money(p.price)}</div>
            </div>
            <button onClick={() => openEdit(p)} className="p-2 text-brand-ink hover:text-brand-orange" data-testid={`admin-edit-${p.slug}`}><Pencil className="w-4 h-4" /></button>
            <button onClick={() => remove(p.slug)} className="p-2 text-brand-muted hover:text-red-500" data-testid={`admin-delete-${p.slug}`}><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        {products.length === 0 && <div className="p-12 text-center text-brand-muted"><Package className="w-10 h-10 mx-auto mb-3 opacity-40" />No products yet.</div>}
      </div>

      {form && (
        <div className="fixed inset-0 z-[60] flex justify-end bg-brand-ink/40" onClick={closeForm} data-testid="admin-form-overlay">
          <div className="w-full max-w-xl bg-brand-cream h-full overflow-y-auto p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-heading text-3xl text-brand-ink">{editingSlug ? "Edit product" : "New product"}</h2>
              <button onClick={closeForm} className="p-2 text-brand-muted hover:text-brand-ink"><X className="w-6 h-6" /></button>
            </div>

            <div className="space-y-4">
              <Field label="Title"><input value={form.title} onChange={(e) => setField("title", e.target.value)} className="inp" data-testid="form-title" /></Field>
              <Field label="Subtitle"><input value={form.subtitle} onChange={(e) => setField("subtitle", e.target.value)} className="inp" data-testid="form-subtitle" /></Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Price ($)"><input type="number" step="0.01" value={form.price} onChange={(e) => setField("price", e.target.value)} className="inp" data-testid="form-price" /></Field>
                <Field label="Original price ($)"><input type="number" step="0.01" value={form.original_price} onChange={(e) => setField("original_price", e.target.value)} className="inp" data-testid="form-original-price" /></Field>
              </div>
              <Field label="Category">
                <select value={form.category} onChange={(e) => setField("category", e.target.value)} className="inp" data-testid="form-category">
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Description"><textarea rows={4} value={form.description} onChange={(e) => setField("description", e.target.value)} className="inp resize-none" data-testid="form-description" /></Field>
              <Field label="What's inside (one per line)"><textarea rows={4} value={form.insideText} onChange={(e) => setField("insideText", e.target.value)} className="inp resize-none" data-testid="form-inside" /></Field>
              <Field label="Tags (comma separated)"><input value={form.tagsText} onChange={(e) => setField("tagsText", e.target.value)} className="inp" data-testid="form-tags" /></Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Pages"><input type="number" value={form.pages} onChange={(e) => setField("pages", e.target.value)} className="inp" data-testid="form-pages" /></Field>
                <Field label="Digital file type(s)"><input value={form.file_type} onChange={(e) => setField("file_type", e.target.value)} className="inp" data-testid="form-file-type" placeholder="1 PDF" /></Field>
              </div>

              <Field label="Product image">
                {form.image && <img src={form.image} alt="preview" className="w-32 h-32 object-cover rounded-xl mb-3 border border-brand-brown/15" data-testid="form-image-preview" />}
                <label className="inline-flex items-center gap-2 cursor-pointer bg-white border border-brand-brown/20 rounded-xl px-4 py-2.5 text-sm hover:bg-brand-surface" data-testid="form-image-upload-label">
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} {uploading ? "Uploading…" : "Upload image"}
                  <input type="file" accept="image/*" className="hidden" onChange={onUpload} data-testid="form-image-input" />
                </label>
              </Field>

              <div className="flex gap-6 pt-2">
                <label className="flex items-center gap-2 text-sm text-brand-ink cursor-pointer">
                  <input type="checkbox" checked={form.is_bundle} onChange={(e) => setField("is_bundle", e.target.checked)} data-testid="form-is-bundle" /> Bundle
                </label>
                <label className="flex items-center gap-2 text-sm text-brand-ink cursor-pointer">
                  <input type="checkbox" checked={form.featured} onChange={(e) => setField("featured", e.target.checked)} data-testid="form-featured" /> Featured on home
                </label>
              </div>

              <button onClick={save} disabled={saving} className="w-full bg-brand-orange text-brand-cream rounded-full py-4 font-medium hover:bg-brand-orangeHover active:scale-95 transition-all disabled:opacity-60 mt-4" data-testid="admin-save-product">
                {saving ? "Saving…" : editingSlug ? "Update product" : "Create product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

const Field = ({ label, children }) => (
  <div>
    <label className="text-sm font-medium text-brand-ink mb-1 block">{label}</label>
    {children}
  </div>
);
