# Geo Practice Tool

A self-practice companion for learning photo-geolocation skills — the same
genre of skill GeoGuessr rewards, but aimed at teaching *you* to read the
clues rather than at unmasking someone else's location from a photo they
shared. Use it on your own travel photos, or public-domain / stock images
you've deliberately chosen.

## What it does

1. **EXIF extraction** — if a photo still has embedded GPS data, the app
   reads it directly and reverse-geocodes it to a place name.
2. **Google Maps link parsing** — paste a full Maps URL (one with an
   `@lat,lon` or `?q=lat,lon` segment) and it'll pull the coordinates out
   and drop a pin.
3. **Visual-clues checklist** — when there's no metadata (the normal case
   for screenshots and anything downloaded from social media), the app
   walks you through the categories experienced players actually use:
   road infrastructure, signage/language, architecture, vegetation/climate,
   vehicles/plates, and sun position — plus a "provenance" category that
   reminds you to check whether you're even looking at the original scene
   (screenshot? photo-of-a-screen? watermark?).
4. **Scoring** — enter the real coordinates once you know them, and it
   scores your map-guess against the truth (Haversine distance + a
   GeoGuessr-style exponential score out of 5000).

## What it deliberately does *not* do

- No bundled "find anyone's location" pipeline, reverse face/person search,
  or automatic resolution of shortened links (a shortened URL could point
  anywhere; the backend only parses coordinates already visible in a URL
  you pasted).
- No scraping of GeoGuessr or other sites — the clues checklist is a
  written-out reference of generally known geographic indicators, not
  fetched from anyone's proprietary training data.
- No bundled landmark-recognition model (see "Extending it" below for how
  to wire one in with your own API key, if you want to add that yourself).

Use it only on images you have the right to analyze.

## Running it

### Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate   # or venv\Scripts\activate on Windows
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```

### Frontend
Just open `frontend/index.html` in a browser (it talks to
`http://localhost:8000` by default — change `API_BASE` at the top of
`script.js` if you serve the backend elsewhere). Or serve it statically:
```bash
cd frontend
python -m http.server 5500
```

## Extending it (good next steps for learning)

- **Landmark detection**: wire in Google Cloud Vision's Landmark Detection
  API (or a similar service) behind a new `/api/detect-landmark` route,
  gated on a key you provide — good exercise in handling third-party API
  auth and quotas.
- **"Which region does this look like" classifier**: train a small image
  classifier (even a simple CNN or a fine-tuned CLIP linear probe) on a
  public geotagged dataset, such as the academic **Im2GPS** dataset, to
  predict a broad region/continent. This is the closest real analogue to
  "GeoGuessr AI" techniques, and it's a legitimate, well-scoped ML project
  — note that even published research models only achieve country/region-
  level accuracy on hard images, not exact coordinates, so set expectations
  accordingly.
- **Your own reference-image matcher**: embed a folder of *your own*
  geotagged photos with CLIP and do nearest-neighbor search to match a new
  photo against places you've already catalogued — useful for a personal
  travel-photo organizer, and a nice intro to vector similarity search.

## Stack

- Backend: FastAPI + Pillow/exifread + requests (reverse geocoding via the
  free OpenStreetMap Nominatim API — please respect its usage policy/rate
  limits if you deploy this beyond local testing)
- Frontend: plain HTML/CSS/JS + Leaflet for the map
