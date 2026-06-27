import { useEffect, useState, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2, XCircle, Download } from "lucide-react";
import { getCheckoutStatus, money } from "@/lib/api";
import { useCart } from "@/context/CartContext";

export default function CheckoutReturn() {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const [state, setState] = useState("checking"); // checking | success | failed | timeout
  const [amount, setAmount] = useState(0);
  const { clearCart } = useCart();
  const attempts = useRef(0);
  const cleared = useRef(false);

  useEffect(() => {
    if (!sessionId) { setState("failed"); return; }

    const poll = async () => {
      if (attempts.current >= 6) { setState("timeout"); return; }
      attempts.current += 1;
      try {
        const data = await getCheckoutStatus(sessionId);
        if (data.payment_status === "paid") {
          setAmount((data.amount_total || 0) / 100);
          if (!cleared.current) { clearCart(); cleared.current = true; }
          setState("success");
          return;
        }
        if (data.status === "expired") { setState("failed"); return; }
        setTimeout(poll, 2000);
      } catch {
        setTimeout(poll, 2000);
      }
    };
    poll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  return (
    <main className="max-w-2xl mx-auto px-6 py-32 text-center" data-testid="checkout-return-page">
      {state === "checking" && (
        <div data-testid="checkout-checking">
          <Loader2 className="w-14 h-14 text-brand-orange mx-auto mb-6 animate-spin" />
          <h1 className="font-heading text-4xl text-brand-ink mb-3">Confirming your payment…</h1>
          <p className="text-brand-muted">One moment while we verify everything with Stripe.</p>
        </div>
      )}
      {state === "success" && (
        <div data-testid="checkout-success">
          <CheckCircle2 className="w-16 h-16 text-brand-orange mx-auto mb-6" />
          <h1 className="font-heading text-5xl text-brand-ink mb-3">Thank you!</h1>
          <p className="text-brand-muted mb-2">Your payment of {money(amount)} was successful.</p>
          <p className="text-brand-muted mb-8 inline-flex items-center gap-2"><Download className="w-4 h-4 text-brand-brown" /> Your download links are on their way to your inbox.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/shop" className="bg-brand-orange text-brand-cream rounded-full px-8 py-4 font-medium hover:bg-brand-orangeHover transition-all">Keep shopping</Link>
            <Link to="/" className="border-2 border-brand-brown text-brand-brown rounded-full px-8 py-4 font-medium hover:bg-brand-brown hover:text-brand-cream transition-all">Back home</Link>
          </div>
        </div>
      )}
      {(state === "failed" || state === "timeout") && (
        <div data-testid="checkout-failed">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-6" />
          <h1 className="font-heading text-4xl text-brand-ink mb-3">{state === "timeout" ? "Still processing" : "Payment not completed"}</h1>
          <p className="text-brand-muted mb-8">{state === "timeout" ? "Your payment is taking a little longer. Check your email shortly, or contact us." : "Your payment wasn't completed. Your cart is still saved."}</p>
          <Link to="/cart" className="bg-brand-orange text-brand-cream rounded-full px-8 py-4 font-medium hover:bg-brand-orangeHover transition-all">Return to cart</Link>
        </div>
      )}
    </main>
  );
}
