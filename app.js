const $ = (id) => document.getElementById(id);
let language = "en";
let imageDataUrl = "";
let cameraStream = null;
let outbreakMap = null;

// Show the screen named in the URL hash
function showScreen() {
  const screenName = location.hash.slice(1) || "home";
  document.querySelectorAll("section").forEach((section) =>
    section.classList.toggle("active", section.id === screenName));
  if (screenName !== "scan") stopCamera();
  if (screenName === "map") drawMap();
}

function drawMap() {
  if (outbreakMap) return outbreakMap.invalidateSize();
  outbreakMap = L.map("mapCanvas").setView([10.9, 78.4], 7);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(outbreakMap);
  // Sample points only
  [[10.79, 79.14, "Rice blast (sample)"], [11.02, 76.96, "Tomato early blight (sample)"]]
    .forEach(([latitude, longitude, label]) => L.marker([latitude, longitude]).addTo(outbreakMap).bindPopup(label));
}

function stopCamera() {
  cameraStream?.getTracks().forEach((track) => track.stop());
  cameraStream = null;
  $("camera").hidden = $("captureButton").hidden = true;
}

// Resize to keep uploads small, then show a preview
function useImage(source, width, height) {
  const scale = Math.min(1, 1024 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
  imageDataUrl = canvas.toDataURL("image/jpeg", 0.85);
  $("preview").src = imageDataUrl;
  $("preview").hidden = false;
  $("diagnoseButton").disabled = false;
}

$("cameraButton").onclick = async () => {
  try {
    stopCamera();
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    $("camera").srcObject = cameraStream;
    $("camera").hidden = $("captureButton").hidden = false;
  } catch {
    alert("Camera unavailable. Choose a photo instead.");
  }
};

$("captureButton").onclick = () => {
  const video = $("camera");
  if (!video.videoWidth) return;
  useImage(video, video.videoWidth, video.videoHeight);
  stopCamera();
};

$("fileInput").onchange = (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const image = new Image();
  image.onload = () => useImage(image, image.width, image.height);
  image.src = URL.createObjectURL(file);
};

async function askServer(payload) {
  const response = await fetch("/api/claude", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, language }),
  });
  if (!response.ok) throw new Error("Request failed");
  return (await response.json()).text;
}

$("diagnoseButton").onclick = async () => {
  location.hash = "result";
  $("resultText").textContent = "Checking the leaf…";
  try {
    $("resultText").textContent = await askServer({ image: imageDataUrl.split(",")[1] });
  } catch {
    $("resultText").textContent = "Could not diagnose. Check your connection and try again.";
  }
};

$("speakButton").onclick = () => {
  const speech = new SpeechSynthesisUtterance($("resultText").textContent);
  speech.lang = language === "ta" ? "ta-IN" : "en-IN";
  speechSynthesis.cancel();
  speechSynthesis.speak(speech);
};

function addMessage(text) {
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  $("chatLog").append(paragraph);
  return paragraph;
}

$("chatForm").onsubmit = async (event) => {
  event.preventDefault();
  const question = $("chatInput").value;
  $("chatInput").value = "";
  addMessage(question);
  const reply = addMessage("…");
  try {
    reply.textContent = await askServer({ question });
  } catch {
    reply.textContent = "Could not get an answer. Try again.";
  }
};

// Swap static labels between English and Tamil
$("languageButton").onclick = () => {
  language = language === "en" ? "ta" : "en";
  document.documentElement.lang = language;
  $("languageButton").textContent = language === "en" ? "தமிழ்" : "English";
  document.querySelectorAll("[data-ta]").forEach((element) => {
    element.dataset.en ??= element.textContent;
    element.textContent = element.dataset[language];
  });
};

const treatments = [
  ["Tomato early blight", "Remove affected leaves, avoid wetting foliage, rotate crops."],
  ["Rice blast", "Avoid excess nitrogen, use resistant varieties, consult your agriculture officer."],
  ["Banana Sigatoka", "Cut infected leaves, improve drainage and spacing."],
];
treatments.forEach(([disease, advice]) => {
  const card = document.createElement("p");
  card.className = "card";
  card.textContent = `${disease}\n${advice}`;
  $("treatmentList").append(card);
});

window.addEventListener("hashchange", showScreen);
showScreen();
