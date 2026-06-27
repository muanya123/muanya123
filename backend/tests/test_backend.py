"""Backend tests for Success in Social Work storefront."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://success-social-work.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# ---------- Products ----------
class TestProducts:
    def test_list_returns_16(self, s):
        r = s.get(f"{API}/products", timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) == 16, f"Expected 16 products, got {len(data)}"
        # ensure no mongo _id present
        for p in data:
            assert "_id" not in p
            assert "slug" in p and "title" in p and "price" in p

    def test_filter_bundles(self, s):
        r = s.get(f"{API}/products", params={"category": "Bundles"}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert len(data) > 0
        for p in data:
            assert p["category"] == "Bundles"

    def test_featured_filter(self, s):
        r = s.get(f"{API}/products", params={"featured": "true"}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert len(data) > 0
        for p in data:
            assert p["featured"] is True

    def test_search_dbt(self, s):
        r = s.get(f"{API}/products", params={"search": "DBT"}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert len(data) >= 1
        assert any("dbt" in p["title"].lower() for p in data)

    def test_get_by_slug(self, s):
        r = s.get(f"{API}/products/dbt-skills-workbook", timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d["slug"] == "dbt-skills-workbook"
        assert d["title"]
        assert d["price"] > 0

    def test_invalid_slug_404(self, s):
        r = s.get(f"{API}/products/this-slug-does-not-exist-xyz", timeout=30)
        assert r.status_code == 404


# ---------- Categories ----------
class TestCategories:
    def test_returns_six(self, s):
        r = s.get(f"{API}/categories", timeout=30)
        assert r.status_code == 200
        cats = r.json()
        assert isinstance(cats, list)
        assert len(cats) == 6
        for expected in ["Bundles", "Cheat Sheets", "Workbooks", "Exam Prep", "Kids & Teens", "Trauma & EMDR"]:
            assert expected in cats


# ---------- Newsletter ----------
class TestNewsletter:
    def test_valid_email(self, s):
        r = s.post(f"{API}/newsletter", json={"email": "TEST_subscriber@example.com"}, timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d.get("success") is True

    def test_invalid_email_422(self, s):
        r = s.post(f"{API}/newsletter", json={"email": "not-an-email"}, timeout=30)
        assert r.status_code == 422


# ---------- Checkout ----------
class TestCheckout:
    session_id = None

    def test_create_session(self, s):
        payload = {
            "items": [
                {"slug": "dbt-skills-workbook", "quantity": 1},
                {"slug": "anxiety-coping-skills-cheat-sheet", "quantity": 2},
            ],
            "origin_url": BASE_URL,
            "email": "test@practice.com",
        }
        r = s.post(f"{API}/checkout/session", json=payload, timeout=60)
        assert r.status_code == 200, f"Body: {r.text}"
        d = r.json()
        assert "url" in d and d["url"].startswith("https://")
        assert "session_id" in d and d["session_id"]
        TestCheckout.session_id = d["session_id"]

    def test_checkout_status(self, s):
        assert TestCheckout.session_id, "needs session from previous test"
        r = s.get(f"{API}/checkout/status/{TestCheckout.session_id}", timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert "status" in d
        assert "payment_status" in d

    def test_invalid_slug_rejected(self, s):
        payload = {
            "items": [{"slug": "totally-fake-product", "quantity": 1}],
            "origin_url": BASE_URL,
            "email": "test@practice.com",
        }
        r = s.post(f"{API}/checkout/session", json=payload, timeout=30)
        assert r.status_code == 400

    def test_empty_cart_rejected(self, s):
        r = s.post(f"{API}/checkout/session", json={"items": [], "origin_url": BASE_URL}, timeout=30)
        assert r.status_code == 400
