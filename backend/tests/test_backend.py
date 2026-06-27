"""Backend tests for EllenaPurpose storefront (expanded catalog: 41 products / 16 categories)."""
import os
import pytest
import requests

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
API = f"{BASE_URL}/api"

EXPECTED_PRODUCTS = 41
EXPECTED_BUNDLES = 11
EXPECTED_CATEGORIES = 16

NEW_CATEGORIES = [
    "Addiction & Sobriety",
    "Grief & Loss",
    "Somatic Tools",
    "Flash Cards",
    "Couples & Relationships",
    "ADHD & Neurodiversity",
]

NEW_SLUGS = [
    "cptsd-trauma-workbook",
    "ifs-parts-work-bundle",
    "addiction-recovery-toolkit",
    "somatic-therapy-tools",
]


@pytest.fixture(scope="session")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# ---------- Products ----------
class TestProducts:
    def test_list_returns_expected_count(self, s):
        r = s.get(f"{API}/products", timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) == EXPECTED_PRODUCTS, f"Expected {EXPECTED_PRODUCTS} products, got {len(data)}"
        for p in data:
            assert "_id" not in p
            assert "slug" in p and "title" in p and "price" in p

    def test_bundles_count(self, s):
        r = s.get(f"{API}/products", timeout=30)
        assert r.status_code == 200
        data = r.json()
        bundles = [p for p in data if p.get("is_bundle")]
        assert len(bundles) == EXPECTED_BUNDLES, f"Expected {EXPECTED_BUNDLES} bundles, got {len(bundles)}"

    def test_filter_bundles(self, s):
        r = s.get(f"{API}/products", params={"category": "Bundles"}, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert len(data) > 0
        for p in data:
            assert p["category"] == "Bundles"

    @pytest.mark.parametrize("category", NEW_CATEGORIES)
    def test_filter_new_category(self, s, category):
        r = s.get(f"{API}/products", params={"category": category}, timeout=30)
        assert r.status_code == 200, f"{category}: {r.text}"
        data = r.json()
        assert len(data) >= 1, f"No products for category {category}"
        for p in data:
            assert p["category"] == category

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

    @pytest.mark.parametrize("slug", NEW_SLUGS)
    def test_get_new_slug(self, s, slug):
        r = s.get(f"{API}/products/{slug}", timeout=30)
        assert r.status_code == 200, f"{slug}: {r.text}"
        d = r.json()
        assert d["slug"] == slug
        assert d["title"]
        assert d["price"] > 0

    def test_invalid_slug_404(self, s):
        r = s.get(f"{API}/products/this-slug-does-not-exist-xyz", timeout=30)
        assert r.status_code == 404


# ---------- Categories ----------
class TestCategories:
    def test_returns_sixteen(self, s):
        r = s.get(f"{API}/categories", timeout=30)
        assert r.status_code == 200
        cats = r.json()
        assert isinstance(cats, list)
        assert len(cats) == EXPECTED_CATEGORIES, f"Expected {EXPECTED_CATEGORIES} categories, got {len(cats)}"
        for expected in NEW_CATEGORIES + ["Bundles", "Cheat Sheets", "Workbooks", "Exam Prep", "Kids & Teens", "Trauma & EMDR"]:
            assert expected in cats, f"Missing category: {expected}"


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

    def test_create_session_with_new_slugs(self, s):
        payload = {
            "items": [
                {"slug": "cptsd-trauma-workbook", "quantity": 1},
                {"slug": "ifs-parts-work-bundle", "quantity": 1},
                {"slug": "somatic-therapy-tools", "quantity": 2},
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

    def test_amount_computed_server_side(self, s):
        # Compute expected amount from /api/products responses
        slugs = ["cptsd-trauma-workbook", "somatic-therapy-tools"]
        expected = 0.0
        for slug in slugs:
            r = s.get(f"{API}/products/{slug}", timeout=30)
            assert r.status_code == 200
            expected += float(r.json()["price"])
        payload = {
            "items": [{"slug": s_, "quantity": 1} for s_ in slugs],
            "origin_url": BASE_URL,
            "email": "test@practice.com",
        }
        r = s.post(f"{API}/checkout/session", json=payload, timeout=60)
        assert r.status_code == 200
        session_id = r.json()["session_id"]
        # Read back via status to confirm session created with real amount
        status_r = s.get(f"{API}/checkout/status/{session_id}", timeout=30)
        assert status_r.status_code == 200
        amount_total = status_r.json().get("amount_total")
        # Stripe returns cents
        if amount_total is not None:
            assert round(amount_total / 100.0, 2) == round(expected, 2)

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
