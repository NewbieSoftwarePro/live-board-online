const loginView = document.getElementById("login-view");
const noteView = document.getElementById("note-view");

const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const loginBtn = document.getElementById("login-btn");
const loginError = document.getElementById("login-error");

const noteTitle = document.getElementById("note-title");
const noteBody = document.getElementById("note-body");
const noteGroup = document.getElementById("note-group");
const saveBtn = document.getElementById("save-btn");
const saveStatus = document.getElementById("save-status");
const logoutBtn = document.getElementById("logout-btn");

function showLogin() {
  loginView.classList.remove("hidden");
  noteView.classList.add("hidden");
}

function showNotes() {
  loginView.classList.add("hidden");
  noteView.classList.remove("hidden");
}

// Pre-fill the note with the current tab's title + URL (the "capture" feature)
async function prefillFromTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) {
    noteTitle.value = tab.title || "";
    noteBody.value = tab.url || "";
  }
}

async function init() {
  const { session } = await chrome.storage.local.get("session");
  if (session && session.access_token) {
    showNotes();
    prefillFromTab();
  } else {
    showLogin();
  }
}

loginBtn.addEventListener("click", async () => {
  loginError.textContent = "";
  loginBtn.disabled = true;
  loginBtn.textContent = "Logging in...";

  try {
    const res = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          email: loginEmail.value,
          password: loginPassword.value,
        }),
      }
    );
    const data = await res.json();

    if (!res.ok) {
      loginError.textContent = data.error_description || data.msg || "Login failed";
      return;
    }

    await chrome.storage.local.set({
      session: {
        access_token: data.access_token,
        user_id: data.user.id,
      },
    });

    showNotes();
    prefillFromTab();
  } catch (err) {
    loginError.textContent = "Could not reach Supabase. Check config.js.";
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "Log in";
  }
});

logoutBtn.addEventListener("click", async () => {
  await chrome.storage.local.remove("session");
  showLogin();
});

saveBtn.addEventListener("click", async () => {
  const { session } = await chrome.storage.local.get("session");
  if (!session) {
    showLogin();
    return;
  }

  if (!noteTitle.value.trim()) {
    saveStatus.textContent = "Add a title first.";
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = "Pinning...";
  saveStatus.textContent = "";

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/notes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${session.access_token}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        user_id: session.user_id,
        title: noteTitle.value,
        body: noteBody.value,
        group_name: noteGroup.value.trim() || "General",
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      saveStatus.textContent = err.message || "Failed to save note.";
      return;
    }

    saveStatus.textContent = "Pinned to your board!";
    setTimeout(() => window.close(), 900);
  } catch (err) {
    saveStatus.textContent = "Network error — try again.";
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Pin to board";
  }
});

init();
