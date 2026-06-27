"""Tests for file_type field + teen-life-skills-workbook product (iteration 5)."""
import os
import requests
import pytest

BASE_URL = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
API = f"{BASE_URL}/api"
ADMIN_EMAIL = "ellena@ellenapurpose.com"
ADMIN_PASSWORD = "EllenaAdmin2026!"


@pytest.fixture(scope="module")
def auth_headers():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=30)
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['token']}"}


def test_teen_life_skills_workbook_exists():
    r = requests.get(f"{API}/products/teen-life-skills-workbook", timeout=30)
    assert r.status_code == 200
    d = r.json()
    assert d["file_type"] == "1 PDF"
    assert d["pages"] == 78
    assert "Who is this for?" in d["description"]
    assert any("Communication" in i for i in d["inside"])


def test_existing_product_has_default_file_type():
    """Existing seeded products should default to '1 PDF'."""
    r = requests.get(f"{API}/products/dbt-skills-workbook", timeout=30)
    assert r.status_code == 200
    d = r.json()
    assert d.get("file_type") == "1 PDF"


def test_create_product_with_file_type_and_description(auth_headers):
    payload = {
        "title": "TEST FileType Product",
        "subtitle": "ft test",
        "description": "Line one of description.\n\nWho is this for?\nClinicians and teachers.",
        "category": "Workbooks",
        "price": 5.0,
        "original_price": 10.0,
        "file_type": "2 PDFs",
        "pages": 12,
        "inside": ["item one", "item two"],
        "tags": ["test"],
    }
    r = requests.post(f"{API}/admin/products", json=payload, headers=auth_headers, timeout=30)
    assert r.status_code == 200, r.text
    d = r.json()
    slug = d["slug"]
    assert d["file_type"] == "2 PDFs"
    assert "Who is this for?" in d["description"]

    # GET verifies persistence
    g = requests.get(f"{API}/products/{slug}", timeout=30)
    assert g.status_code == 200
    gd = g.json()
    assert gd["file_type"] == "2 PDFs"
    assert gd["description"] == payload["description"]
    assert gd["inside"] == ["item one", "item two"]

    # UPDATE file_type + description
    upd = dict(payload)
    upd["file_type"] = "3 PDFs + 1 ZIP"
    upd["description"] = "Updated desc\n\nWho is this for?\nUpdated audience."
    u = requests.put(f"{API}/admin/products/{slug}", json=upd, headers=auth_headers, timeout=30)
    assert u.status_code == 200
    ud = u.json()
    assert ud["file_type"] == "3 PDFs + 1 ZIP"

    g2 = requests.get(f"{API}/products/{slug}", timeout=30)
    assert g2.json()["file_type"] == "3 PDFs + 1 ZIP"
    assert "Updated audience" in g2.json()["description"]

    # cleanup
    d2 = requests.delete(f"{API}/admin/products/{slug}", headers=auth_headers, timeout=30)
    assert d2.status_code == 200
