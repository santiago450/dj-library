const seedTracks = [
  { title: "California Soul", artist: "Marlena Shaw", bpm: 116, key: "9A", energy: 82, duration: "4:12", status: "Ready", color: ["#30283c", "#9a5a74"], format: "FLAC", bars: 32 },
  { title: "I Feel Love", artist: "Donna Summer", bpm: 128, key: "10B", energy: 91, duration: "5:54", status: "Ready", color: ["#201f29", "#c75d87"], format: "WAV", bars: 32 },
  { title: "Dança da Pipoca", artist: "Melody", bpm: 138, key: "6A", energy: 96, duration: "2:48", status: "Review", color: ["#162c2c", "#4b9b75"], format: "MP3", bars: 16 },
  { title: "Midnight Rider", artist: "Greg Allman", bpm: 98, key: "3A", energy: 64, duration: "3:37", status: "Ready", color: ["#33251d", "#a27642"], format: "AIFF", bars: 32 },
  { title: "Disco Inferno", artist: "The Trammps", bpm: 112, key: "8B", energy: 88, duration: "6:11", status: "Ready", color: ["#312d1f", "#9b7342"], format: "WAV", bars: 32 }
];

let tracks = JSON.parse(localStorage.getItem("djLibraryTracks") || "null") || seedTracks;
let selected = new Set([0, 1, 2]);
let activeTrack = 0;
let isPlaying = false;
let playProgress = 38;
let playTimer = null;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function renderTracks(query = "") {
  const body = $("#trackTable");
  const filtered = tracks.filter((track) => `${track.title} ${track.artist}`.toLowerCase().includes(query.toLowerCase()));
  body.innerHTML = filtered.map((track) => {
    const realIndex = tracks.indexOf(track);
    const bars = Array.from({ length: 7 }, (_, i) => `<i style="height:${6 + ((track.energy + i * 7) % 9)}px"></i>`).join("");
    return `<tr class="${selected.has(realIndex) ? "selected" : ""}" data-index="${realIndex}">
      <td class="check-col"><input type="checkbox" ${selected.has(realIndex) ? "checked" : ""} /></td>
      <td><div class="track-cell"><div class="track-art" style="background:linear-gradient(135deg,${track.color[0]},${track.color[1]})">${track.format}</div><div class="track-meta"><b>${track.title}</b><small>${track.artist}</small></div></div></td>
      <td class="mono">${track.bpm}</td><td class="mono">${track.key}</td><td><div class="energy">${bars}</div></td><td class="mono">${track.duration}</td>
      <td><span class="status-pill ${track.status.toLowerCase()}"><span>•</span>${track.status}</span></td><td><button class="row-menu">•••</button></td>
    </tr>`;
  }).join("");
  $("#trackCount").textContent = tracks.length;
  updateSelection();
  body.querySelectorAll("tr").forEach((row) => {
    row.addEventListener("click", (event) => {
      if (event.target.classList.contains("row-menu")) return;
      const index = Number(row.dataset.index);
      activeTrack = index;
      if (event.target.type !== "checkbox") selectTrack(index);
    });
  });
  body.querySelectorAll("input[type=checkbox]").forEach((checkbox, position) => {
    checkbox.addEventListener("change", () => toggleTrack(Number(filtered[position] ? tracks.indexOf(filtered[position]) : -1)));
  });
}

function toggleTrack(index) {
  if (index < 0) return;
  selected.has(index) ? selected.delete(index) : selected.add(index);
  renderTracks($("#searchInput").value);
  updatePrepare();
  updateExport();
}

function selectTrack(index) {
  activeTrack = index;
  if (!selected.has(index)) {
    selected.add(index);
  }
  renderTracks($("#searchInput").value);
  updatePrepare();
  switchView("prepare");
}

function updateSelection() {
  const count = selected.size;
  $("#renderCount").textContent = count || 1;
  $("#exportTrackCount").textContent = count || 0;
  $("#emptySelection").classList.toggle("visible", count === 0);
  $$("#trackTable tr").forEach((row) => row.classList.toggle("selected", selected.has(Number(row.dataset.index))));
}

function updatePrepare() {
  const track = tracks[activeTrack] || tracks[0];
  $("#prepareIndex").textContent = String(activeTrack + 1).padStart(2, "0");
  $("#prepareArtist").textContent = track.artist.toUpperCase();
  $("#prepareTitle").textContent = track.title;
  $("#detailTitle").value = track.title;
  $("#detailArtist").value = track.artist;
  $("#detailBpm").value = track.bpm;
  $("#detailKey").value = track.key;
  $("#durationTime").textContent = track.duration;
  drawWaveform(track);
}

function switchView(view) {
  $$(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  $$(".view").forEach((section) => section.classList.remove("active"));
  $(`#${view}View`).classList.add("active");
  const labels = { library: ["LIBRARY / NIGHT SHIFT", "Night Shift"], prepare: ["PREPARE / EXTENDER", "Prepare tracks"], export: ["EXPORT / NIGHT SHIFT", "Ready to export"] };
  $("#pageEyebrow").textContent = labels[view][0];
  $("#pageTitle").textContent = labels[view][1];
  if (view === "prepare") updatePrepare();
  if (view === "export") updateExport();
}

function updateExport() {
  const items = [...selected].map((index) => tracks[index]).filter(Boolean);
  $("#exportTrackCount").textContent = items.length;
  $("#exportFiles").innerHTML = items.map((track) => {
    const cleanName = `${track.artist} - ${track.title} (Extended)`;
    return `<div class="export-file"><span class="file-check">✓</span><div><b>${cleanName}.${track.format === "MP3" ? "mp3" : "wav"}</b><small>${track.format} · ${track.duration}</small></div><span class="path-preview">Night Shift / Extended /</span><button class="row-menu">•••</button></div>`;
  }).join("") || `<div class="export-file"><span class="file-check">!</span><div><b>No tracks selected</b><small>Return to Library to select tracks.</small></div></div>`;
  $("#exportSize").textContent = `${Math.max(12, items.length * 162)} MB`;
}

function drawWaveform(track) {
  const canvas = $("#waveform");
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#dfe0dc";
  const seed = track.title.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  for (let x = 0; x < width; x += 4) {
    const value = Math.abs(Math.sin((x + seed) * 0.037) * Math.cos((x + seed) * 0.013));
    const envelope = 0.35 + 0.65 * Math.sin((x / width) * Math.PI);
    const bar = 8 + value * 116 * envelope;
    ctx.fillRect(x, (height - bar) / 2, 2, bar);
  }
  ctx.fillStyle = "rgba(124,99,255,.12)";
  ctx.fillRect(width * .38, 0, 1, height);
}

function formatTime(percent) {
  const durationParts = ($("#durationTime").textContent || "04:12").split(":").map(Number);
  const seconds = (durationParts[0] * 60 + durationParts[1]) * percent / 100;
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

function setPlaying(value) {
  isPlaying = value;
  $("#playIcon").textContent = isPlaying ? "Ⅱ" : "▶";
  clearInterval(playTimer);
  if (isPlaying) {
    playTimer = setInterval(() => {
      playProgress = playProgress >= 100 ? 0 : playProgress + .15;
      $("#playhead").style.left = `${playProgress}%`;
      $("#currentTime").textContent = formatTime(playProgress);
    }, 100);
  }
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("visible"), 2300);
}

function openBatch() {
  const drawer = $("#batchDrawer");
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  const items = [...selected].map((index) => tracks[index]).filter(Boolean);
  $("#batchList").innerHTML = items.map((track, i) => `<div class="batch-item"><span class="batch-status-icon ${i < 2 ? "done" : ""}">${i < 2 ? "✓" : "·"}</span><div><b>${track.title}</b><small>${i < 2 ? "Rendered · 32 bars" : "Waiting for render"}</small></div><button class="row-menu">•••</button></div>`).join("");
  $("#batchStatus").textContent = "Rendering tracks";
  $("#batchSubstatus").textContent = `${Math.min(2, items.length)} of ${items.length} complete`;
}

$$(".nav-item").forEach((button) => button.addEventListener("click", () => switchView(button.dataset.view)));
$("#importButton").addEventListener("click", () => $("#fileInput").click());
$("#fileInput").addEventListener("change", (event) => addImportedFiles([...event.target.files]));

function addImportedFiles(files) {
  if (!files.length) return;
  const imported = files.filter((file) => file.type.startsWith("audio") || /\.(wav|mp3|flac|m4a|aac|aiff|ogg|opus)$/i.test(file.name)).map((file, i) => ({
    title: file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
    artist: "Imported track",
    bpm: 120,
    key: ["8A", "9A", "10B", "11A"][i % 4],
    energy: 70 + i % 20,
    duration: "3:42",
    status: "Review",
    color: ["#28323a", "#7791a1"],
    format: (file.name.split(".").pop() || "AUDIO").toUpperCase(),
    bars: 32
  }));
  tracks = [...imported, ...tracks];
  imported.forEach((_, i) => selected.add(i));
  localStorage.setItem("djLibraryTracks", JSON.stringify(tracks));
  renderTracks($("#searchInput").value);
  showToast(`${imported.length} track${imported.length === 1 ? "" : "s"} imported`);
  updatePrepare();
  updateExport();
}

const dropZone = $("#dropZone");
window.addEventListener("dragover", (event) => { event.preventDefault(); dropZone.classList.add("visible", "dragging"); });
window.addEventListener("dragleave", (event) => { if (event.target === document.documentElement) dropZone.classList.remove("dragging"); });
window.addEventListener("drop", (event) => { event.preventDefault(); dropZone.classList.remove("dragging"); addImportedFiles([...event.dataTransfer.files]); });

$("#searchInput").addEventListener("input", (event) => renderTracks(event.target.value));
$("#selectAll").addEventListener("change", (event) => {
  selected = event.target.checked ? new Set(tracks.map((_, i) => i)) : new Set();
  renderTracks($("#searchInput").value);
  updateExport();
});

$$(".audition-toggle button").forEach((button) => button.addEventListener("click", () => {
  $$(".audition-toggle button").forEach((item) => item.classList.remove("active"));
  button.classList.add("active");
  showToast(`${button.dataset.audio === "edited" ? "Edited" : "Original"} audio selected`);
}));

$$(".panel-tabs button").forEach((button) => button.addEventListener("click", () => {
  $$(".panel-tabs button").forEach((item) => item.classList.remove("active"));
  $$(".tab-content").forEach((item) => item.classList.remove("active"));
  button.classList.add("active");
  $(`#${button.dataset.tab}Tab`).classList.add("active");
}));

$$(".segmented button").forEach((button) => button.addEventListener("click", () => {
  $$(".segmented button").forEach((item) => item.classList.remove("active"));
  button.classList.add("active");
}));

$$(".length-options button").forEach((button) => button.addEventListener("click", () => {
  $$(".length-options button").forEach((item) => item.classList.remove("active"));
  button.classList.add("active");
  const bars = Number(button.textContent);
  $("#timeAdded").textContent = bars >= 32 ? "+1:12" : `+0:${String(bars * 2).padStart(2, "0")}`;
  $("#loopSource").textContent = `${bars} bars`;
  $("#introMarker small").textContent = `${bars} bars`;
  $("#outroMarker small").textContent = `${bars} bars`;
}));

$("#playButton").addEventListener("click", () => setPlaying(!isPlaying));
$("#rewindButton").addEventListener("click", () => { playProgress = Math.max(0, playProgress - 5); $("#playhead").style.left = `${playProgress}%`; $("#currentTime").textContent = formatTime(playProgress); });
$("#forwardButton").addEventListener("click", () => { playProgress = Math.min(100, playProgress + 5); $("#playhead").style.left = `${playProgress}%`; $("#currentTime").textContent = formatTime(playProgress); });
$("#renderButton").addEventListener("click", openBatch);
$("#quickExportButton").addEventListener("click", () => switchView("export"));
$("#linkFolderButton").addEventListener("click", () => { dropZone.classList.toggle("visible"); showToast("Folder linking is ready"); });
$("#saveProjectButton").addEventListener("click", () => { localStorage.setItem("djLibraryTracks", JSON.stringify(tracks)); showToast("Project saved locally"); });
$("#closeDrawer").addEventListener("click", () => $("#batchDrawer").classList.remove("open"));
$("#cancelBatch").addEventListener("click", () => { $("#batchDrawer").classList.remove("open"); showToast("Batch cancelled safely"); });
$("#startExportButton").addEventListener("click", () => { openBatch(); setTimeout(() => { $("#batchStatus").textContent = "Export complete"; $("#batchSubstatus").textContent = `${selected.size} track${selected.size === 1 ? "" : "s"} ready`; }, 900); });
$("#resolveButton").addEventListener("click", () => { $("#exportWarning").innerHTML = '<span>✓</span><div><b>Filename conflicts resolved</b><small>Modified files were renamed safely.</small></div>'; showToast("Export conflicts resolved"); });
$("#filterButton").addEventListener("click", () => { $("#filterCount").textContent = $("#filterCount").textContent === "0" ? "1" : "0"; showToast($("#filterCount").textContent === "1" ? "Showing all ready tracks" : "Filters cleared"); });
$("#favoriteButton").addEventListener("click", () => { $("#favoriteButton").textContent = $("#favoriteButton").textContent === "♡" ? "♥" : "♡"; });
$("#settingsButton").addEventListener("click", () => showToast("Settings: local audio processing"));

window.addEventListener("resize", () => drawWaveform(tracks[activeTrack] || tracks[0]));
renderTracks();
updatePrepare();
updateExport();
