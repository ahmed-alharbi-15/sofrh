const BACKEND_URL = "https://sofrh-1.onrender.com";

const TRAVELER_IMG_MAIN = "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/traveler-main.PNG";
const TRAVELER_IMG_THINKING = "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/traveler-thinking.PNG";

function getLoggedUserEmail() {
  const user = localStorage.getItem("safraUser");
  if (!user) return null;
  try {
    const parsed = JSON.parse(user);
    return parsed.email;
  } catch (e) {
    return null;
  }
}

(function injectTravelerStyles() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "../aiChef/chef.css";
  document.head.appendChild(link);
})();

document.addEventListener("DOMContentLoaded", () => {
  const userEmail = getLoggedUserEmail();
  const travelerContainer = document.createElement("div");
  travelerContainer.className = "chef-widget-container";

  if (!userEmail) {
    travelerContainer.innerHTML = `
      <div class="chef-chat-box" id="travelerChatBox" style="display: none;">
        <div class="chef-header">
          <div class="chef-info">
            <h4>رحّال سُفرة 🧭</h4>
            <p>تنبيه</p>
          </div>
          <button class="chef-header-btn" id="closeTravelerBtn">&times;</button>
        </div>
        <div class="chef-messages" style="padding: 25px; text-align: center; color: #fff;">
          <p style="margin-bottom: 18px; font-size: 15px; line-height: 1.6;">
            أهلاً بك! لتتمكن من التحدث مع <b>رحّال سُفرة</b>، يرجى تسجيل الدخول أولاً 🔒
          </p>
          <a href="/login" style="background: #F28C28; color: #fff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
            تسجيل الدخول / إنشاء حساب
          </a>
        </div>
      </div>
      <button class="chef-floating-btn" id="openTravelerBtn" title="تحدث مع رحّال سُفرة">
        <img src="${TRAVELER_IMG_MAIN}" alt="رحّال سُفرة" class="chef-btn-icon">
        <span class="pulse-ring"></span>
      </button>
    `;
  } else {
    travelerContainer.innerHTML = `
      <div class="chef-chat-box" id="travelerChatBox">
        <div class="chef-header">
          <div class="chef-info">
            <div class="chef-avatar-wrapper">
              <img src="${TRAVELER_IMG_MAIN}" alt="Traveler Avatar">
              <span class="online-indicator"></span>
            </div>
            <div>
              <h4>رحّال سُفرة 🧭</h4>
              <p>دليلك لاستكشاف دول وثقافات العالم</p>
            </div>
          </div>
          <div class="chef-header-actions">
            <button class="chef-header-btn" id="expandTravelerBtn" title="تكبير / تصغير">⛶</button>
            <button class="chef-header-btn" id="closeTravelerBtn" title="إغلاق">&times;</button>
          </div>
        </div>

        <div class="chef-messages" id="travelerMessages">
          <div class="msg-row bot-row">
            <img src="${TRAVELER_IMG_THINKING}" class="msg-avatar" alt="Traveler">
            <div class="msg bot-msg">
              يا هلا بالمستكشف! 🌍 أنا رحّال سُفرة.. ودك تسافر وين أو تتعرف على ثقافة وأكل أي دولة بالعالم؟ اسألني وجاهز آخذك في جولة! 🧭✨
            </div>
          </div>
        </div>

        <div class="chef-input-area">
          <input type="text" id="travelerInput" maxlength="1000" placeholder="اسأل عن أي دولة، ثقافة، أو تجربة..." autocomplete="off">
          <button id="sendTravelerBtn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
      </div>

      <button class="chef-floating-btn" id="openTravelerBtn" title="تحدث مع رحّال سُفرة">
        <img src="${TRAVELER_IMG_MAIN}" alt="رحّال سُفرة" class="chef-btn-icon">
        <span class="pulse-ring"></span>
      </button>
    `;
  }

  document.body.appendChild(travelerContainer);

  const openTravelerBtn = document.getElementById("openTravelerBtn");
  const closeTravelerBtn = document.getElementById("closeTravelerBtn");
  const travelerChatBox = document.getElementById("travelerChatBox");
  const expandTravelerBtn = document.getElementById("expandTravelerBtn");

  openTravelerBtn.addEventListener("click", () => {
    travelerChatBox.style.display = travelerChatBox.style.display === "flex" ? "none" : "flex";
    if (userEmail && travelerChatBox.style.display === "flex") {
      document.getElementById("travelerInput").focus();
    }
  });

  closeTravelerBtn.addEventListener("click", () => {
    travelerChatBox.style.display = "none";
  });

  if (expandTravelerBtn) {
    expandTravelerBtn.addEventListener("click", () => {
      // التحقق هل تم سحب وتغيير الحجم يدوياً
      const hasManualResize = travelerChatBox.style.width || travelerChatBox.style.height;

      if (hasManualResize) {
        travelerChatBox.style.width = "";
        travelerChatBox.style.height = "";
        travelerChatBox.classList.remove("expanded");
      } else {
        travelerChatBox.classList.toggle("expanded");
      }
    });
  }

  if (!userEmail) return;

  const sendTravelerBtn = document.getElementById("sendTravelerBtn");
  const travelerInput = document.getElementById("travelerInput");
  const travelerMessages = document.getElementById("travelerMessages");

  function buildCatalog() {
    return [...document.querySelectorAll(".country-card")]
      .filter((c) => !c.classList.contains("coming-soon") && !c.classList.contains("in-development"))
      .map((c) => {
        const href = c.querySelector("a.Section-btn")?.getAttribute("href") || "";
        return {
          ref: href.split("/").filter(Boolean).pop() || "",
          name: c.querySelector("h1")?.textContent.trim() || "",
          meta: c.querySelector("h2")?.textContent.trim() || "",
          href,
        };
      })
      .filter((x) => x.ref && x.name && x.href.startsWith("/countries/"));
  }
  const PICK_ICON = "🌍";
  function openPick(item) {
    window.open(item.href, "_blank", "noopener");
  }

  // ===== المساعد يقترح من بطاقات الصفحة بس، ويتذكر آخر الرسائل =====
  const chatHistory = [];
  let catalogByRef = {};
  const chatBoxEl = () => travelerMessages.closest(".chef-chat-box");

  // لو Gemini كتب تنسيق (** أو # أو شرطات) نشيله عشان يطلع النص نظيف
  function cleanReply(t) {
    return String(t || "")
      .replace(/\*\*|__|`/g, "")
      .replace(/^\s*#+\s*/gm, "")
      .replace(/^\s*[-*•]\s+/gm, "")
      .replace(/^\s*-{3,}\s*$/gm, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function sendMessage() {
    const text = travelerInput.value.trim();
    if (!text) return;
    travelerMessages.querySelectorAll(".sf-retry").forEach((b) => b.remove()); // سؤال جديد، زر الإعادة القديم ما له داعي

    appendMessage(text, "user");
    travelerInput.value = "";
    const history = chatHistory.slice(-8);
    chatHistory.push({ role: "user", text });
    askAgent(text, history, 1);
  }

  // يرسل السؤال، ولو علق يطلع زر «حاول مرة ثانية» يعيد نفس السؤال بدون ما ينكتب من جديد
  async function askAgent(text, history, tries) {
    const loadingId = appendLoadingIndicator();
    const catalog = buildCatalog();
    catalogByRef = Object.fromEntries(catalog.map((x) => [x.ref, x]));
    let error = "", wait = 0, data = null;

    for (let n = 1; ; n++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 75000);
      try {
        const response = await fetch(`${BACKEND_URL}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ctrl.signal,
          body: JSON.stringify({
            message: text,
            agent_type: "traveler",
            user_email: userEmail,
            catalog: catalog.map(({ ref, name, meta }) => ({ ref, name, meta })),
            history,
          }),
        });
        const out = await response.json().catch(() => ({}));
        if (response.ok && (out.status === "success" || out.status === "unauthorized")) { data = out; break; }
        error = String(out.detail || out.reply || "حصل خطأ بسيط في تحضير الرد!");
        wait = sfRetry.after(response.ok ? 503 : response.status, out.detail); // 200 مع busy = ضغط على Gemini
      } catch (err) {
        error = "تعذر الاتصال بالرحال، تأكد من اتصال الإنترنت وحاول مجدداً.";
        wait = 0;
      } finally {
        clearTimeout(timer);
      }
      if (wait !== 0 || n >= tries) break;
      const row = document.getElementById(loadingId);
      if (row) row.lastElementChild.textContent = "لسه فيه ضغط، أحاول مرة ثانية…";
      await sfRetry.pause(n);
    }
    removeLoadingIndicator(loadingId);

    if (!data) {
      const row = appendMessage(error, "bot");
      if (wait !== null) {
        row.querySelector(".bot-msg").appendChild(sfRetry.button(() => {
          row.remove(); // رسالة الخطأ تروح، وسؤاله يبقى مكانه
          askAgent(text, history, sfRetry.TRIES);
        }, wait));
        travelerMessages.scrollTop = travelerMessages.scrollHeight;
      }
    } else if (data.status === "success") {
      const picks = (data.picks || []).filter((p) => catalogByRef[p.ref]);
      appendMessage(data.reply, "bot", picks);
      chatHistory.push({ role: "bot", text: data.reply, picks: picks.map((p) => p.ref) });
    } else {
      appendMessage(data.reply || "سجّل دخولك أول", "bot");
    }
  }

  sendTravelerBtn.addEventListener("click", sendMessage);
  travelerInput.addEventListener("keypress", (e) => { if (e.key === "Enter") sendMessage(); });

  function appendMessage(text, sender, picks) {
    const row = document.createElement("div");
    row.className = `msg-row ${sender}-row`;
    if (sender === "bot") {
      row.innerHTML = `<img src="${TRAVELER_IMG_THINKING}" class="msg-avatar" alt="Traveler"><div class="msg bot-msg"><div class="bot-text"></div></div>`;
      row.querySelector(".bot-text").textContent = cleanReply(text); // نص فقط، مو HTML
      if (picks && picks.length) {
        const list = document.createElement("div");
        list.className = "chat-picks";
        picks.forEach((p) => {
          const item = catalogByRef[p.ref];
          const b = document.createElement("button");
          b.type = "button";
          b.className = "chat-pick";
          const icon = document.createElement("span");
          icon.className = "chat-pick-icon";
          icon.textContent = PICK_ICON;
          const body = document.createElement("span");
          body.className = "chat-pick-body";
          const nm = document.createElement("span");
          nm.className = "chat-pick-name";
          nm.textContent = item.name;
          body.appendChild(nm);
          if (item.meta) {
            const mt = document.createElement("span");
            mt.className = "chat-pick-meta";
            mt.textContent = item.meta;
            body.appendChild(mt);
          }
          const arrow = document.createElement("span");
          arrow.className = "chat-pick-arrow";
          arrow.textContent = "←";
          b.append(icon, body, arrow);
          b.addEventListener("click", () => openPick(item));
          list.appendChild(b);
        });
        row.querySelector(".bot-msg").appendChild(list);
      }
    } else {
      row.innerHTML = `<div class="msg user-msg"></div>`;
      row.firstElementChild.textContent = text;
    }
    travelerMessages.appendChild(row);
    travelerMessages.scrollTop = travelerMessages.scrollHeight;
    return row;
  }

  function appendLoadingIndicator() {
    const id = "loading-" + Date.now();
    const row = document.createElement("div");
    row.className = "msg-row bot-row";
    row.id = id;
    row.innerHTML = `<img src="${TRAVELER_IMG_THINKING}" class="msg-avatar" style="animation: pulse-anim 1s infinite alternate;" alt="Traveler"><div class="msg bot-msg" style="color: #F28C28;">كتابة .. 🧭🌍</div>`;
    travelerMessages.appendChild(row);
    travelerMessages.scrollTop = travelerMessages.scrollHeight;
    return id;
  }

  function removeLoadingIndicator(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }
});