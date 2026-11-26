(() => {
  const SUGGESTED_QUESTIONS = [
    "What can candidates do?",
    "How do I apply for a job?",
    "What can recruiters do?",
    "What can administrators do?"
  ];

  const root = document.createElement("section");
  root.className = "ss-chat";
  root.innerHTML = `
    <section class="ss-chat-panel" aria-label="SkillSphere AI help" aria-hidden="true">
      <header class="ss-chat-header">
        <span class="ss-chat-avatar" aria-hidden="true">✦</span>
        <div><strong>SkillSphere help</strong><small>AI assistant · Usually replies in seconds</small></div>
        <button class="ss-chat-close" type="button" aria-label="Close chat">×</button>
      </header>
      <div class="ss-chat-messages" role="log" aria-live="polite" aria-relevant="additions text"></div>
      <div class="ss-chat-suggestions" aria-label="Suggested questions">
        <span class="ss-chat-suggestions-label">Suggested questions:</span>
        <div class="ss-chat-chips">
          ${SUGGESTED_QUESTIONS.map(q => `<button type="button" class="ss-chat-chip" data-question="${q}">${q}</button>`).join("")}
        </div>
      </div>
      <div class="ss-chat-status" role="status" aria-live="polite"></div>
      <form class="ss-chat-form">
        <label class="ss-chat-sr-only" for="ss-chat-input">Message the SkillSphere assistant</label>
        <textarea id="ss-chat-input" name="message" rows="1" maxlength="2000" placeholder="Ask about using SkillSphere…" required></textarea>
        <button type="submit" aria-label="Send message" title="Send message">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 3-7.2 18-3.7-7.1L3 10.2 21 3Zm-10.9 10.9L21 3"/></svg>
        </button>
      </form>
      <p class="ss-chat-note">Don’t share passwords or private information.</p>
    </section>
    <button class="ss-chat-toggle" type="button" aria-expanded="false" aria-label="Open SkillSphere AI help">
      <svg class="ss-chat-open-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.5-3.5A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8.5 11.5h.01m3.49 0h.01m3.49 0h.01"/></svg>
      <svg class="ss-chat-x-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
      <span>Ask us</span>
    </button>`;
  document.body.append(root);

  const panel = root.querySelector(".ss-chat-panel");
  const toggle = root.querySelector(".ss-chat-toggle");
  const close = root.querySelector(".ss-chat-close");
  const form = root.querySelector(".ss-chat-form");
  const input = root.querySelector("#ss-chat-input");
  const messagesEl = root.querySelector(".ss-chat-messages");
  const suggestionsEl = root.querySelector(".ss-chat-suggestions");
  const chips = root.querySelectorAll(".ss-chat-chip");
  const status = root.querySelector(".ss-chat-status");
  const send = root.querySelector(".ss-chat-form button");
  const messages = [];
  let pending = false;

  function addMessage(role, content) {
    messages.push({ role, content });
    if (messages.length > 12) messages.splice(0, messages.length - 12);
    const bubble = document.createElement("div");
    bubble.className = `ss-chat-message ${role === "user" ? "ss-chat-user" : "ss-chat-assistant"}`;
    bubble.textContent = content;
    messagesEl.append(bubble);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  addMessage("assistant", "Hi! I can help you understand how to use SkillSphere. What would you like to know?");

  function setOpen(open) {
    root.classList.toggle("ss-chat-open", open);
    panel.setAttribute("aria-hidden", String(!open));
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close SkillSphere AI help" : "Open SkillSphere AI help");
    if (open) {
      setTimeout(() => input.focus(), 50);
    } else {
      toggle.focus();
    }
  }

  function readCsrfCookie() {
    const cookie = document.cookie.match(/(?:^|; )skillsphere_csrf=([^;]*)/);
    return cookie ? decodeURIComponent(cookie[1]) : "";
  }

  async function sendQuery(text) {
    const content = (text || "").trim();
    if (!content || pending) return;

    addMessage("user", content);
    input.value = "";
    input.style.height = "auto";
    pending = true;
    input.disabled = true;
    send.disabled = true;
    chips.forEach(chip => (chip.disabled = true));
    status.textContent = "SkillSphere is typing…";

    try {
      const headers = { "Content-Type": "application/json" };
      const csrf = readCsrfCookie();
      if (csrf) headers["X-CSRF-Token"] = csrf;
      const response = await fetch("/api/chatbot", {
        method: "POST",
        credentials: "same-origin",
        headers,
        body: JSON.stringify({ messages })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errorDetail = payload.detail || "The assistant is unavailable right now. Please try again shortly.";
        addMessage("assistant", errorDetail);
      } else {
        addMessage("assistant", payload.reply);
      }
      status.textContent = "";
    } catch {
      status.textContent = "";
      addMessage("assistant", "The assistant is unavailable right now. Please try again shortly.");
    } finally {
      pending = false;
      input.disabled = false;
      send.disabled = false;
      chips.forEach(chip => (chip.disabled = false));
      input.focus();
    }
  }

  toggle.addEventListener("click", () => setOpen(!root.classList.contains("ss-chat-open")));
  close.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && root.classList.contains("ss-chat-open")) {
      setOpen(false);
    }
  });

  chips.forEach(chip => {
    chip.addEventListener("click", () => {
      const q = chip.getAttribute("data-question");
      if (q) sendQuery(q);
    });
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    sendQuery(input.value);
  });

  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
  });
})();
