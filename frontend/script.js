const API_BASE = window.GEO_API_BASE || "http://localhost:8000";

let map, guessMarker, actualMarker, gpsMarker;

function initMap() {
  map = L.map("map").setView([20, 0], 2);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 18,
  }).addTo(map);

  map.on("click", (e) => {
    if (guessMarker) map.removeLayer(guessMarker);
    guessMarker = L.marker(e.latlng, { title: "Your guess" }).addTo(map);
    guessMarker.bindPopup("Your guess").openPopup();
  });
}

function placeGpsMarker(lat, lon, label) {
  if (gpsMarker) map.removeLayer(gpsMarker);
  gpsMarker = L.marker([lat, lon], {
    icon: L.icon({
      iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
      iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
      shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
      iconSize: [25, 41],
      iconAnchor: [12, 41],
    }),
  }).addTo(map);
  gpsMarker.bindPopup(label).openPopup();
  map.setView([lat, lon], 11);
}

function showResult(el, html, warn = false) {
  el.innerHTML = html;
  el.hidden = false;
  el.classList.toggle("warn", warn);
}

async function analyzeFile(file) {
  const resultBox = document.getElementById("analysisResult");
  const form = new FormData();
  form.append("file", file);

  try {
    const resp = await fetch(`${API_BASE}/api/analyze-image`, { method: "POST", body: form });
    const data = await resp.json();

    if (data.has_gps) {
      const { lat, lon, timestamp, camera_model } = data.gps;
      placeGpsMarker(lat, lon, "Embedded GPS location");
      showResult(
        resultBox,
        `<strong>Found embedded GPS data.</strong><br/>
         Lat/Lon: ${lat.toFixed(5)}, ${lon.toFixed(5)}<br/>
         ${data.place_name ? `Place: ${data.place_name}<br/>` : ""}
         ${timestamp ? `Taken: ${timestamp}<br/>` : ""}
         ${camera_model ? `Camera: ${camera_model}` : ""}`
      );
    } else {
      showResult(
        resultBox,
        `<strong>No embedded GPS data.</strong><br/>${data.notes.join(" ")}`,
        true
      );
    }
  } catch (err) {
    showResult(resultBox, `Couldn't reach the backend: ${err}`, true);
  }
}

async function parseMapsLink() {
  const url = document.getElementById("mapsLink").value.trim();
  const resultBox = document.getElementById("analysisResult");
  if (!url) return;

  try {
    const resp = await fetch(`${API_BASE}/api/parse-maps-link`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    if (!resp.ok) {
      const err = await resp.json();
      showResult(resultBox, err.detail, true);
      return;
    }
    const data = await resp.json();
    placeGpsMarker(data.lat, data.lon, "From Maps link");
    showResult(
      resultBox,
      `<strong>Parsed coordinates.</strong><br/>
       Lat/Lon: ${data.lat.toFixed(5)}, ${data.lon.toFixed(5)}<br/>
       ${data.place_name ? `Place: ${data.place_name}` : ""}`
    );
  } catch (err) {
    showResult(resultBox, `Couldn't reach the backend: ${err}`, true);
  }
}

async function loadClues() {
  const container = document.getElementById("cluesList");
  try {
    const resp = await fetch(`${API_BASE}/api/clues`);
    const data = await resp.json();
    container.innerHTML = data.categories
      .map(
        (cat) => `
      <div class="clue-category">
        <h3>${cat.title}</h3>
        <ul>${cat.prompts.map((p) => `<li>${p}</li>`).join("")}</ul>
      </div>`
      )
      .join("");
  } catch (err) {
    container.innerHTML = `<p class="hint">Couldn't load the checklist: ${err}</p>`;
  }
}

async function scoreGuess() {
  const resultBox = document.getElementById("scoreResult");
  const actualLat = parseFloat(document.getElementById("actualLat").value);
  const actualLon = parseFloat(document.getElementById("actualLon").value);

  if (!guessMarker) {
    showResult(resultBox, "Click the map first to drop your guess pin.", true);
    return;
  }
  if (Number.isNaN(actualLat) || Number.isNaN(actualLon)) {
    showResult(resultBox, "Enter the real latitude and longitude.", true);
    return;
  }

  const { lat, lng } = guessMarker.getLatLng();
  try {
    const resp = await fetch(`${API_BASE}/api/score`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guess_lat: lat,
        guess_lon: lng,
        actual_lat: actualLat,
        actual_lon: actualLon,
      }),
    });
    const data = await resp.json();

    if (actualMarker) map.removeLayer(actualMarker);
    actualMarker = L.marker([actualLat, actualLon], { title: "Actual location" }).addTo(map);
    actualMarker.bindPopup("Actual location").openPopup();

    showResult(
      resultBox,
      `<strong>${data.score} / 5000</strong><br/>You were ${data.distance_km} km away.`
    );
  } catch (err) {
    showResult(resultBox, `Couldn't reach the backend: ${err}`, true);
  }
}

function setupDropzone() {
  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("fileInput");
  const preview = document.getElementById("preview");
  const label = document.getElementById("dropzoneLabel");

  function handleFile(file) {
    if (!file) return;
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
    label.textContent = file.name;
    analyzeFile(file);
  }

  dropzone.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", (e) => handleFile(e.target.files[0]));

  ["dragenter", "dragover"].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    })
  );
  ["dragleave", "drop"].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
    })
  );
  dropzone.addEventListener("drop", (e) => handleFile(e.dataTransfer.files[0]));
}

document.addEventListener("DOMContentLoaded", () => {
  initMap();
  setupDropzone();
  loadClues();
  document.getElementById("parseLinkBtn").addEventListener("click", parseMapsLink);
  document.getElementById("scoreBtn").addEventListener("click", scoreGuess);
});
