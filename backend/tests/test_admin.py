"""Admin auth, product CRUD, and image upload tests."""
import os
import io
import pytest
import requests

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "ellena@ellenapurpose.com"
ADMIN_PASSWORD = "EllenaAdmin2026!"

TEST_PRODUCT = {
    "title": "TEST Success Social Work",
    "subtitle": "TEST temp product",
    "description": "Created by backend tests",
    "category": "Workbooks",
    "price": 9.99,
    "original_price": 19.99,
    "is_bundle": False,
    "featured": False,
    "pages": 10,
    "tags": ["test", "qa"],
    "inside": ["Sample item"],
}


@pytest.fixture(scope="module")
def token():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=30)
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    data = r.json()
    assert "token" in data and data["email"].lower() == ADMIN_EMAIL.lower()
    return data["token"]


@pytest.fixture(scope="module")
def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


class TestAuth:
    def test_login_wrong_password_401(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong-pw"}, timeout=30)
        assert r.status_code == 401

    def test_login_unknown_user_401(self):
        r = requests.post(f"{API}/auth/login", json={"email": "noone@example.com", "password": "x"}, timeout=30)
        assert r.status_code == 401

    def test_me_without_token_401(self):
        r = requests.get(f"{API}/auth/me", timeout=30)
        assert r.status_code == 401

    def test_me_invalid_token_401(self):
        r = requests.get(f"{API}/auth/me", headers={"Authorization": "Bearer not-a-jwt"}, timeout=30)
        assert r.status_code == 401

    def test_me_valid_token(self, auth_headers):
        r = requests.get(f"{API}/auth/me", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        assert r.json()["email"].lower() == ADMIN_EMAIL.lower()

    def test_bcrypt_hash_format(self):
        # Indirect: a successful login proves a bcrypt-compatible verify; we cannot read hash via API.
        # Still validate login returns a typical JWT (three dot-separated segments).
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=30)
        assert r.status_code == 200
        token = r.json()["token"]
        assert token.count(".") == 2


class TestAdminProductsAuthGuard:
    def test_create_without_token_401(self):
        r = requests.post(f"{API}/admin/products", json=TEST_PRODUCT, timeout=30)
        assert r.status_code == 401

    def test_update_without_token_401(self):
        r = requests.put(f"{API}/admin/products/anything", json=TEST_PRODUCT, timeout=30)
        assert r.status_code == 401

    def test_delete_without_token_401(self):
        r = requests.delete(f"{API}/admin/products/anything", timeout=30)
        assert r.status_code == 401

    def test_upload_without_token_401(self):
        r = requests.post(f"{API}/admin/upload", files={"file": ("x.png", b"x", "image/png")}, timeout=30)
        assert r.status_code == 401


class TestAdminProductCRUD:
    slug = None

    def test_create_product(self, auth_headers):
        # Use a unique title to avoid collisions
        payload = dict(TEST_PRODUCT)
        payload["title"] = "TEST Success Social Work"
        r = requests.post(f"{API}/admin/products", json=payload, headers=auth_headers, timeout=30)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["title"] == payload["title"]
        assert d["category"] == payload["category"]
        assert d["price"] == payload["price"]
        assert d["rating"] == 5.0
        assert d["reviews"] == 20
        assert d["slug"]  # auto-generated
        TestAdminProductCRUD.slug = d["slug"]

    def test_created_visible_in_public_list(self):
        assert TestAdminProductCRUD.slug
        r = requests.get(f"{API}/products/{TestAdminProductCRUD.slug}", timeout=30)
        assert r.status_code == 200
        assert r.json()["slug"] == TestAdminProductCRUD.slug

    def test_update_product(self, auth_headers):
        slug = TestAdminProductCRUD.slug
        upd = dict(TEST_PRODUCT)
        upd["title"] = "TEST Updated Title"
        upd["price"] = 12.34
        r = requests.put(f"{API}/admin/products/{slug}", json=upd, headers=auth_headers, timeout=30)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["title"] == "TEST Updated Title"
        assert d["price"] == 12.34
        # Verify persisted via GET
        g = requests.get(f"{API}/products/{slug}", timeout=30)
        assert g.status_code == 200
        assert g.json()["title"] == "TEST Updated Title"

    def test_delete_product(self, auth_headers):
        slug = TestAdminProductCRUD.slug
        r = requests.delete(f"{API}/admin/products/{slug}", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        # Verify gone
        g = requests.get(f"{API}/products/{slug}", timeout=30)
        assert g.status_code == 404

    def test_delete_unknown_404(self, auth_headers):
        r = requests.delete(f"{API}/admin/products/nonexistent-test-xyz", headers=auth_headers, timeout=30)
        assert r.status_code == 404


class TestImageUpload:
    def test_upload_and_fetch(self, auth_headers):
        # 1x1 PNG
        png_bytes = bytes.fromhex(
            "89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C489"
            "0000000D49444154789C636000000000050001A5F645400000000049454E44AE426082"
        )
        files = {"file": ("test_pixel.png", io.BytesIO(png_bytes), "image/png")}
        r = requests.post(f"{API}/admin/upload", files=files, headers=auth_headers, timeout=60)
        assert r.status_code == 200, r.text
        d = r.json()
        assert "url" in d
        url = d["url"]
        # Should now be a relative URL like /api/files/...
        assert url.startswith("/api/files/"), f"expected relative /api/files/... got: {url}"

        # Public access (no auth) via REACT_APP_BACKEND_URL
        full_url = f"{BASE_URL}{url}"
        g = requests.get(full_url, timeout=60)
        assert g.status_code == 200, f"got {g.status_code}: {g.text[:200]}"
        assert g.headers.get("content-type", "").startswith("image/")
        assert len(g.content) > 0
