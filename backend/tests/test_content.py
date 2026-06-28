"""Backend tests for site CONTENT (banner, hero, about) endpoints."""
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://success-social-work.preview.emergentagent.com').rstrip('/')
ADMIN_EMAIL = "ellena@ellenapurpose.com"
ADMIN_PASSWORD = "EllenaAdmin2026!"

CONTENT_KEYS = [
    "banner_enabled", "banner_image", "banner_text",
    "hero_title", "hero_subtitle", "hero_image",
    "about_title", "about_intro", "about_help", "founder_image",
]


@pytest.fixture(scope="module")
def admin_token():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=20)
    assert r.status_code == 200, r.text
    return r.json()["token"]


@pytest.fixture(scope="module")
def original_content():
    r = requests.get(f"{BASE_URL}/api/content", timeout=20)
    assert r.status_code == 200
    return r.json()


def test_content_get_public():
    r = requests.get(f"{BASE_URL}/api/content", timeout=20)
    assert r.status_code == 200
    doc = r.json()
    for k in CONTENT_KEYS:
        assert k in doc, f"missing {k}"
    # no Mongo ObjectId leak
    assert "_id" not in doc
    assert isinstance(doc["banner_enabled"], bool)
    assert isinstance(doc["banner_text"], str) and len(doc["banner_text"]) > 0


def test_content_put_requires_auth():
    r = requests.put(f"{BASE_URL}/api/admin/content", json={"banner_text": "hack"}, timeout=20)
    assert r.status_code == 401


def test_content_put_bad_token():
    r = requests.put(f"{BASE_URL}/api/admin/content", json={"banner_text": "hack"},
                     headers={"Authorization": "Bearer not-a-real-token"}, timeout=20)
    assert r.status_code == 401


def test_content_update_and_persist(admin_token, original_content):
    new_text = "TEST_BANNER iteration 6"
    new_hero = "TEST_HERO iteration 6"
    new_about = "TEST_ABOUT iteration 6"
    headers = {"Authorization": f"Bearer {admin_token}"}

    r = requests.put(f"{BASE_URL}/api/admin/content", headers=headers, json={
        "banner_text": new_text,
        "hero_title": new_hero,
        "about_title": new_about,
    }, timeout=20)
    assert r.status_code == 200, r.text
    updated = r.json()
    assert updated["banner_text"] == new_text
    assert updated["hero_title"] == new_hero
    assert updated["about_title"] == new_about

    # GET (public) must reflect saved state
    r2 = requests.get(f"{BASE_URL}/api/content", timeout=20)
    assert r2.status_code == 200
    doc = r2.json()
    assert doc["banner_text"] == new_text
    assert doc["hero_title"] == new_hero
    assert doc["about_title"] == new_about

    # restore
    restore_payload = {k: original_content.get(k) for k in ("banner_text", "hero_title", "about_title")}
    r3 = requests.put(f"{BASE_URL}/api/admin/content", headers=headers, json=restore_payload, timeout=20)
    assert r3.status_code == 200
    restored = r3.json()
    assert restored["banner_text"] == original_content["banner_text"]
    assert restored["hero_title"] == original_content["hero_title"]
    assert restored["about_title"] == original_content["about_title"]


def test_content_partial_update_does_not_overwrite_others(admin_token, original_content):
    headers = {"Authorization": f"Bearer {admin_token}"}
    r = requests.put(f"{BASE_URL}/api/admin/content", headers=headers,
                     json={"banner_enabled": True}, timeout=20)
    assert r.status_code == 200
    doc = r.json()
    # other fields should remain identical to original
    for k in ("banner_text", "hero_title", "about_title", "about_intro", "about_help", "founder_image", "hero_image", "banner_image"):
        assert doc.get(k) == original_content.get(k), f"field {k} unexpectedly changed"
