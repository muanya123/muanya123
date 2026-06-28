import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { CartProvider } from "@/context/CartContext";
import { ContentProvider } from "@/context/ContentContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PictureBanner } from "@/components/PictureBanner";
import Home from "@/pages/Home";
import Shop from "@/pages/Shop";
import ProductDetail from "@/pages/ProductDetail";
import Bundles from "@/pages/Bundles";
import About from "@/pages/About";
import Cart from "@/pages/Cart";
import CheckoutReturn from "@/pages/CheckoutReturn";
import AdminLogin from "@/pages/AdminLogin";
import Admin from "@/pages/Admin";
import ContentAdmin from "@/pages/ContentAdmin";

function Shell() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");
  return (
    <>
      {!isAdmin && (
        <div className="bg-white text-brand-ink text-center text-sm font-medium py-2.5 px-4 border-b border-brand-brown/10" data-testid="welcome-banner">
          Welcome — Therapy &amp; Wellbeing Resources for Everyone
        </div>
      )}
      {!isAdmin && <Navbar />}
      {!isAdmin && <PictureBanner />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:slug" element={<ProductDetail />} />
        <Route path="/bundles" element={<Bundles />} />
        <Route path="/about" element={<About />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout/return" element={<CheckoutReturn />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/admin/content" element={<ContentAdmin />} />
      </Routes>
      {!isAdmin && <Footer />}
    </>
  );
}

function App() {
  return (
    <div className="App">
      <CartProvider>
        <ContentProvider>
          <BrowserRouter>
            <Toaster position="top-center" richColors />
            <Shell />
          </BrowserRouter>
        </ContentProvider>
      </CartProvider>
    </div>
  );
}

export default App;
