import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, ArrowRight } from "lucide-react";
import { adminLogin } from "@/lib/api";
import { toast } from "sonner";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { token } = await adminLogin(email, password);
      localStorage.setItem("siw_admin_token", token);
      toast.success("Welcome back, Ellena!");
      navigate("/admin");
    } catch (err) {
      const detail = err?.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[80vh] flex items-center justify-center px-6 py-20 bg-brand-cream" data-testid="admin-login-page">
      <div className="w-full max-w-md bg-white border border-brand-brown/15 rounded-3xl shadow-xl p-10">
        <div className="w-14 h-14 rounded-2xl bg-brand-orange/10 flex items-center justify-center mb-6">
          <Lock className="w-7 h-7 text-brand-orange" strokeWidth={1.5} />
        </div>
        <h1 className="font-heading text-4xl text-brand-ink mb-2">Admin sign in</h1>
        <p className="text-brand-muted mb-8 text-sm">Manage your products and store catalogue.</p>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-brand-ink mb-1 block">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-brand-cream border border-brand-brown/20 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-orange/40" data-testid="admin-email-input" />
          </div>
          <div>
            <label className="text-sm font-medium text-brand-ink mb-1 block">Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-brand-cream border border-brand-brown/20 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-orange/40" data-testid="admin-password-input" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full bg-brand-orange text-brand-cream rounded-full py-4 font-medium inline-flex items-center justify-center gap-2 hover:bg-brand-orangeHover active:scale-95 transition-all disabled:opacity-60" data-testid="admin-login-button">
            {loading ? "Signing in…" : "Sign in"} <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </main>
  );
}
