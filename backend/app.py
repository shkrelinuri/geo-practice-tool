"""
Geo-Practice-Tool backend.

A self-practice companion for learning photo-geolocation techniques, in the
spirit of GeoGuessr: you upload photos YOU chose (your own travel photos,
or public-domain/stock images), the app surfaces whatever hard data it can
(EXIF GPS, a pasted Google Maps link), and gives you a visual-clues
checklist to reason through the rest yourself. Then you type in the real
answer and it scores your guess.

This is a training tool, not a "find anyone's location" service: it reads
only metadata already embedded in files you provide, plus free public
reverse-geocoding, and never trains against or searches someone else's
social media history.
"""
import io
import math
import re
from typing import Optional

import exifread
import requests
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from clue_guide import get_guide

app = FastAPI(title="Geo Practice Tool")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse"
USER_AGENT = "geo-practice-tool-educational/1.0"


# ---------- EXIF GPS extraction ----------

def _to_degrees(values):
    d, m, s = (float(v.num) / float(v.den) for v in values)
    return d + (m / 60.0) + (s / 3600.0)


def extract_gps(file_bytes: bytes) -> Optional[dict]:
    tags = exifread.process_file(io.BytesIO(file_bytes), details=False)
    if not tags:
        return None

    lat_tag = tags.get("GPS GPSLatitude")
    lat_ref = tags.get("GPS GPSLatitudeRef")
    lon_tag = tags.get("GPS GPSLongitude")
    lon_ref = tags.get("GPS GPSLongitudeRef")

    if not (lat_tag and lon_tag and lat_ref and lon_ref):
        return None

    lat = _to_degrees(lat_tag.values)
    if str(lat_ref) != "N":
        lat = -lat
    lon = _to_degrees(lon_tag.values)
    if str(lon_ref) != "E":
        lon = -lon

    timestamp = tags.get("EXIF DateTimeOriginal")
    camera = tags.get("Image Model")

    return {
        "lat": lat,
        "lon": lon,
        "timestamp": str(timestamp) if timestamp else None,
        "camera_model": str(camera) if camera else None,
    }


def reverse_geocode(lat: float, lon: float) -> Optional[str]:
    try:
        resp = requests.get(
            NOMINATIM_URL,
            params={"lat": lat, "lon": lon, "format": "json"},
            headers={"User-Agent": USER_AGENT},
            timeout=8,
        )
        resp.raise_for_status()
        data = resp.json()
        return data.get("display_name")
    except requests.RequestException:
        return None


# ---------- Google Maps link parsing ----------

MAPS_PATTERNS = [
    re.compile(r"@(-?\d+\.\d+),(-?\d+\.\d+)"),          # .../@40.7128,-74.0060,15z
    re.compile(r"[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)"),       # ...?q=40.7128,-74.0060
    re.compile(r"!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)"),         # place-page internal format
]


def parse_maps_link(url: str) -> Optional[dict]:
    """Extract coordinates from a Google Maps URL the user pasted themselves.
    Only parses coordinates already present in the literal URL string;
    does not fetch or follow shortened links automatically for privacy
    reasons (a shortened link could point anywhere, and silently resolving
    arbitrary third-party short links server-side is its own risk)."""
    for pattern in MAPS_PATTERNS:
        m = pattern.search(url)
        if m:
            lat, lon = float(m.group(1)), float(m.group(2))
            return {"lat": lat, "lon": lon}
    return None


# ---------- Scoring ----------

def haversine_km(lat1, lon1, lat2, lon2):
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def score_from_distance(km: float) -> int:
    """GeoGuessr-style exponential scoring, max 5000, decaying with distance."""
    if km < 0.05:
        return 5000
    score = 5000 * math.exp(-km / 2000.0)
    return max(0, round(score))


# ---------- API models ----------

class MapsLinkRequest(BaseModel):
    url: str


class ScoreRequest(BaseModel):
    guess_lat: float
    guess_lon: float
    actual_lat: float
    actual_lon: float


# ---------- Routes ----------

@app.post("/api/analyze-image")
async def analyze_image(file: UploadFile = File(...)):
    content = await file.read()
    if len(content) > 25 * 1024 * 1024:
        raise HTTPException(413, "File too large (25MB max)")

    gps = extract_gps(content)
    result = {
        "filename": file.filename,
        "has_gps": gps is not None,
        "gps": gps,
        "place_name": None,
        "notes": [],
    }

    if gps:
        result["place_name"] = reverse_geocode(gps["lat"], gps["lon"])
    else:
        result["notes"].append(
            "No embedded GPS data found. This is normal for screenshots, "
            "images downloaded from the web, or photos shared via apps that "
            "strip metadata on upload. Use the visual-clues checklist instead."
        )

    return result


@app.post("/api/parse-maps-link")
async def parse_maps(req: MapsLinkRequest):
    coords = parse_maps_link(req.url)
    if not coords:
        raise HTTPException(
            400,
            "Couldn't find coordinates in that link. Paste a full Google Maps "
            "URL that contains an @lat,lon or ?q=lat,lon segment (shortened "
            "links aren't auto-resolved).",
        )
    place_name = reverse_geocode(coords["lat"], coords["lon"])
    return {**coords, "place_name": place_name}


@app.get("/api/clues")
async def clues():
    return get_guide()


@app.post("/api/score")
async def score(req: ScoreRequest):
    km = haversine_km(req.guess_lat, req.guess_lon, req.actual_lat, req.actual_lon)
    return {
        "distance_km": round(km, 2),
        "score": score_from_distance(km),
    }


@app.get("/api/health")
async def health():
    return {"status": "ok"}
