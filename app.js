"use strict";

const JITSI_DOMAIN = "appointments-basic-catalogue-semester.trycloudflare.com";
const JITSI_API_URL = "https://" + JITSI_DOMAIN + "/external_api.js";

const homeView = document.getElementById("homeView");
const callView = document.getElementById("callView");
const meetContainer = document.getElementById("meet");
const callError = document.getElementById("callError");
const roomLabel = document.getElementById("roomLabel");
const displayNameInput = document.getElementById("displayName");
const joinInput = document.getElementById("joinInput");
const joinError = document.getElementById("joinError");
const copyStatus = document.getElementById("copyStatus");

let api = null;
let currentRoom = null;
let jitsiScriptPromise = null;

/* ---------- Room helpers ---------- */

function sanitizeRoom(raw) {
  if (!raw) return "";
  let value = String(raw).trim();
  // Accept a pasted full link: take ?room=… if present, else last path segment.
  try {
    const url = new URL(value, location.href);
    const param = url.searchParams.get("room");
    if (param) value = param;
    else if (/^https?:\/\//i.test(value)) {
      const parts = url.pathname.split("/").filter(Boolean);
      value = parts.pop() || value;
    }
  } catch (_) { /* plain code — keep as-is */ }
  // Strip a leading "#/" or "/" some links use, then keep URL-safe chars.
  value = value.replace(/^#?\/?/, "").split(/[?#]/)[0];
  value = value.replace(/[^A-Za-z0-9_-]/g, "-").replace(/-{2,}/g, "-").replace(/^-|-$/g, "");
  return value.slice(0, 100);
}

function roomFromLocation() {
  const param = new URLSearchParams(location.search).get("room");
  if (param) return sanitizeRoom(param);
  if (location.hash) return sanitizeRoom(decodeURIComponent(location.hash));
  return "";
}

function randomChunk(length) {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789"; // unambiguous chars only
  const bytes = new Uint8Array(length);
  const cryptoObj = (window.crypto || window.msCrypto || globalThis.crypto);
  cryptoObj.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

function generateRoom() {
  return "oss-" + randomChunk(4) + "-" + randomChunk(4) + "-" + randomChunk(4);
}

function inviteLink(room) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("room", room);
  return url.toString();
}

/* ---------- Jitsi ---------- */

function loadJitsiScript() {
  if (window.JitsiMeetExternalAPI) return Promise.resolve();
  if (!jitsiScriptPromise) {
    jitsiScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = JITSI_API_URL;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => { jitsiScriptPromise = null; reject(new Error("script load failed")); };
      document.head.appendChild(script);
    });
  }
  return jitsiScriptPromise;
}

function showCallError() {
  callError.hidden = false;
  document.getElementById("directLink").href =
    "https://" + JITSI_DOMAIN + "/" + encodeURIComponent(currentRoom || "");
  document.getElementById("directLink").textContent =
    "Open meeting on " + JITSI_DOMAIN;
}

async function startCall(room) {
  currentRoom = room;
  joinError.hidden = true;
  homeView.hidden = true;
  callView.hidden = false;
  callError.hidden = true;
  roomLabel.textContent = room;
  meetContainer.innerHTML = "";
  history.replaceState(null, "", inviteLink(room));
  document.title = "OSSMeet — " + room;

  try {
    await loadJitsiScript();
  } catch (_) {
    showCallError();
    return;
  }

  const displayName = displayNameInput.value.trim();
  api = new window.JitsiMeetExternalAPI(JITSI_DOMAIN, {
    roomName: room,
    width: "100%",
    height: "100%",
    parentNode: meetContainer,
    configOverwrite: {
      prejoinPageEnabled: true,
      disableDeepLinking: true
    },
    interfaceConfigOverwrite: {
      SHOW_JITSI_WATERMARK: false,
      SHOW_WATERMARK_FOR_GUESTS: false,
      SHOW_CHROME_EXTENSION_BANNER: false
    },
    userInfo: displayName ? { displayName: displayName } : undefined,
    onload: () => {
      // Loading worked; keep any error panel hidden.
      callError.hidden = true;
    }
  });
  api.addEventListener("videoConferenceLeft", () => leaveCall());
  // Note: do not treat errorOccurred as fatal — this Jitsi build fires it for
  // recoverable media issues (e.g. camera denied), which its prejoin handles.
  // The error panel only shows if the iframe script itself failed to load.
}

function leaveCall() {
  if (api) {
    try { api.dispose(); } catch (_) { /* already gone */ }
    api = null;
  }
  currentRoom = null;
  meetContainer.innerHTML = "";
  callError.hidden = true;
  copyStatus.textContent = "";
  callView.hidden = true;
  homeView.hidden = false;
  history.replaceState(null, "", location.pathname);
  document.title = "OSSMeet — Open source video meetings";
}

/* ---------- UI wiring ---------- */

document.getElementById("createBtn").addEventListener("click", () => {
  startCall(generateRoom());
});

document.getElementById("joinForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const room = sanitizeRoom(joinInput.value);
  if (!room) {
    joinError.textContent = "Enter a meeting code or paste an invite link.";
    joinError.hidden = false;
    joinInput.focus();
    return;
  }
  startCall(room);
});

document.getElementById("leaveBtn").addEventListener("click", leaveCall);
document.getElementById("retryBtn").addEventListener("click", () => {
  if (currentRoom) startCall(currentRoom);
});

document.getElementById("copyBtn").addEventListener("click", async () => {
  if (!currentRoom) return;
  const link = inviteLink(currentRoom);
  try {
    await navigator.clipboard.writeText(link);
    copyStatus.textContent = "Invite link copied — share it with your friends.";
  } catch (_) {
    // Clipboard can be blocked on non-secure contexts; fall back to a prompt.
    window.prompt("Copy this invite link:", link);
  }
});

// Deep link: ?room=… (or #room) opens straight into the call.
const initialRoom = roomFromLocation();
if (initialRoom) startCall(initialRoom);
