/* Studio 65 Videos - chat bubble for the AI sales agent.
   Add to a page with:  <script src="chat-widget.js" defer></script>
   The only setting: paste your Cloudflare Worker address below. */
(function () {
  // ===== SETTING: your Cloudflare Worker address (ends in .workers.dev) =====
  var WORKER_URL = "";
  // ==========================================================================

  // Until the worker is set up, keep the chat bubble hidden.
  if (!WORKER_URL) return;

  // Leads are emailed to you through the same Formspree form as your orders.
  var FORMSPREE_ID = "mjywqbjo";

  var GREETING = "Hi! I'm Sam, the Studio 65 Videos AI assistant. What kind of business is the video for?";
  var STORE_KEY = "s65_chat";
  var history = [];
  var busy = false;

  try { history = JSON.parse(sessionStorage.getItem(STORE_KEY) || "[]"); } catch (e) { history = []; }
  function save() { try { sessionStorage.setItem(STORE_KEY, JSON.stringify(history.slice(-30))); } catch (e) {} }

  var css = "" +
    "#s65-btn{position:fixed;right:20px;bottom:20px;z-index:9999;background:#e4572e;color:#fff;border:0;border-radius:999px;padding:14px 20px;font:700 16px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;box-shadow:0 8px 24px rgba(20,22,26,.25);cursor:pointer}" +
    "#s65-btn:hover{background:#c2441f}" +
    "#s65-box{position:fixed;right:20px;bottom:20px;z-index:10000;width:360px;max-width:calc(100vw - 24px);height:520px;max-height:calc(100vh - 40px);background:#fff;border-radius:16px;box-shadow:0 16px 48px rgba(20,22,26,.3);display:none;flex-direction:column;overflow:hidden;font:15px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#14161a}" +
    "#s65-box.open{display:flex}" +
    "#s65-head{background:#14161a;color:#fff;padding:14px 16px;display:flex;align-items:center;justify-content:space-between}" +
    "#s65-head b{font-size:16px}#s65-head small{display:block;color:#c5c9d1;font-size:12px}" +
    "#s65-close{background:none;border:0;color:#fff;font-size:24px;line-height:1;cursor:pointer;padding:0 4px}" +
    "#s65-log{flex:1;overflow-y:auto;padding:16px;background:#f4f5f7}" +
    ".s65-m{max-width:85%;padding:10px 14px;border-radius:14px;margin:0 0 10px;white-space:pre-wrap;word-wrap:break-word}" +
    ".s65-a{background:#fff;border:1px solid #e3e5ea;border-bottom-left-radius:4px}" +
    ".s65-u{background:#e4572e;color:#fff;margin-left:auto;border-bottom-right-radius:4px}" +
    ".s65-a a{color:#c2441f;font-weight:700}" +
    ".s65-typing{color:#5b6270;font-style:italic}" +
    "#s65-form{display:flex;gap:8px;padding:12px;border-top:1px solid #e3e5ea;background:#fff}" +
    "#s65-in{flex:1;font:inherit;font-size:16px;padding:10px 12px;border:1.5px solid #e3e5ea;border-radius:10px}" +
    "#s65-in:focus{outline:none;border-color:#e4572e}" +
    "#s65-send{background:#e4572e;color:#fff;border:0;border-radius:10px;padding:0 16px;font-weight:700;cursor:pointer}" +
    "#s65-send[disabled]{opacity:.6;cursor:wait}" +
    "#s65-note{font-size:11px;color:#5b6270;text-align:center;padding:0 12px 8px;background:#fff}" +
    "@media (max-width:480px){#s65-box{right:0;bottom:0;width:100vw;max-width:100vw;height:100vh;max-height:100vh;border-radius:0}}";

  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var btn = document.createElement("button");
  btn.id = "s65-btn";
  btn.type = "button";
  btn.textContent = "Questions? Chat with us";

  var box = document.createElement("div");
  box.id = "s65-box";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Chat with Studio 65 Videos");
  box.innerHTML =
    '<div id="s65-head"><div><b>Studio 65 Videos</b><small>AI assistant &middot; usually replies instantly</small></div>' +
    '<button id="s65-close" type="button" aria-label="Close chat">&times;</button></div>' +
    '<div id="s65-log" aria-live="polite"></div>' +
    '<form id="s65-form"><input id="s65-in" type="text" autocomplete="off" placeholder="Type your question..." maxlength="1000" aria-label="Your message">' +
    '<button id="s65-send" type="submit">Send</button></form>' +
    '<div id="s65-note">AI assistant. Please don\'t share card numbers in chat.</div>';

  document.body.appendChild(btn);
  document.body.appendChild(box);

  var log = box.querySelector("#s65-log");
  var form = box.querySelector("#s65-form");
  var input = box.querySelector("#s65-in");
  var send = box.querySelector("#s65-send");

  // Email a chat lead to you (once per phone number per visit).
  function sendLead(lead) {
    var sentKey = "s65_lead_" + lead.phone.replace(/\D/g, "");
    try { if (sessionStorage.getItem(sentKey)) return; } catch (e) {}
    var transcript = history.map(function (m) {
      return (m.role === "user" ? "Visitor: " : "Sam: ") + m.content;
    }).join("\n\n");
    var data = new FormData();
    data.append("_subject", "New chat lead: " + lead.name + (lead.business ? " (" + lead.business + ")" : ""));
    data.append("lead_source", "Website chat (Sam)");
    data.append("name", lead.name);
    data.append("phone", lead.phone);
    data.append("email", lead.email || "Not given");
    data.append("business", lead.business || "Not given");
    data.append("notes", lead.notes || "");
    data.append("page", window.location.href);
    data.append("chat_transcript", transcript);
    if (lead.email) data.append("_replyto", lead.email);
    fetch("https://formspree.io/f/" + FORMSPREE_ID, {
      method: "POST", body: data, headers: { "Accept": "application/json" }
    }).then(function (r) {
      if (r.ok) { try { sessionStorage.setItem(sentKey, "1"); } catch (e) {} }
    }).catch(function () {});
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Turn links, emails and our phone number into clickable links (after escaping).
  function linkify(text) {
    var safe = escapeHtml(text);
    safe = safe.replace(/https:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g, function (url) {
      var same = url.indexOf("https://studio65videos.com") === 0;
      return '<a href="' + url + '"' + (same ? "" : ' target="_blank" rel="noopener"') + ">" +
        (same ? url.replace("https://studio65videos.com", "studio65videos.com") : url) + "</a>";
    });
    safe = safe.replace(/[\w.+-]+@[\w-]+\.[\w.]+[a-z]/gi, function (m) { return '<a href="mailto:' + m + '">' + m + "</a>"; });
    safe = safe.replace(/\(713\) 882-7196/g, '<a href="tel:+17138827196">(713) 882-7196</a>');
    return safe;
  }

  function addBubble(role, text) {
    var div = document.createElement("div");
    div.className = "s65-m " + (role === "user" ? "s65-u" : "s65-a");
    if (role === "user") div.textContent = text; else div.innerHTML = linkify(text);
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  function render() {
    log.innerHTML = "";
    addBubble("assistant", GREETING);
    history.forEach(function (m) { addBubble(m.role, m.content); });
  }

  function open() {
    box.classList.add("open");
    btn.style.display = "none";
    render();
    setTimeout(function () { input.focus(); }, 50);
  }
  function close() {
    box.classList.remove("open");
    btn.style.display = "";
  }

  btn.addEventListener("click", open);
  box.querySelector("#s65-close").addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && box.classList.contains("open")) close(); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text || busy) return;
    input.value = "";
    busy = true;
    send.disabled = true;

    history.push({ role: "user", content: text });
    save();
    addBubble("user", text);
    var typing = addBubble("assistant", "Typing...");
    typing.classList.add("s65-typing");

    fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history })
    }).then(function (r) {
      return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || "error"); return d; });
    }).then(function (d) {
      typing.remove();
      history.push({ role: "assistant", content: d.reply });
      save();
      addBubble("assistant", d.reply);
      if (d.lead && d.lead.name && d.lead.phone) sendLead(d.lead);
    }).catch(function () {
      typing.remove();
      history.pop(); // let them try the same question again
      save();
      addBubble("assistant", "Sorry, I'm having trouble connecting. Please try again, or call (713) 882-7196.");
    }).then(function () {
      busy = false;
      send.disabled = false;
      input.focus();
    });
  });
})();
