const BACKEND_URL = "https://sofrh-1.onrender.com";

const GUIDE_IMG_MAIN = "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/guide-main.PNG";
const GUIDE_IMG_THINKING = "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/guide-thinking.PNG";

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

(function injectGuideStyles() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "../aiChef/chef.css";
  document.head.appendChild(link);
})();

document.addEventListener("DOMContentLoaded", () => {
  const userEmail = getLoggedUserEmail();
  const guideContainer = document.createElement("div");
  guideContainer.className = "chef-widget-container";

  if (!userEmail) {
    guideContainer.innerHTML = `
      <div class="chef-chat-box" id="guideChatBox" style="display: none;">
        <div class="chef-header">
          <div class="chef-info">
            <h4>مرشد سُفرة 🎟️</h4>
            <p>تنبيه</p>
          </div>
          <button class="chef-header-btn" id="closeGuideBtn">&times;</button>
        </div>
        <div class="chef-messages" style="padding: 25px; text-align: center; color: #fff;">
          <p style="margin-bottom: 18px; font-size: 15px; line-height: 1.6;">
            أهلاً بك! لتتمكن من التحدث مع <b>مرشد سُفرة</b>، يرجى تسجيل الدخول أولاً 🔒
          </p>
          <a href="/login" style="background: #F28C28; color: #fff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
            تسجيل الدخول / إنشاء حساب
          </a>
        </div>
      </div>
      <button class="chef-floating-btn" id="openGuideBtn" title="تحدث مع مرشد سُفرة">
        <img src="${GUIDE_IMG_MAIN}" alt="مرشد سُفرة" class="chef-btn-icon">
        <span class="pulse-ring"></span>
      </button>
    `;
  } else {
    guideContainer.innerHTML = `
      <div class="chef-chat-box" id="guideChatBox">
        <div class="chef-header">
          <div class="chef-info">
            <div class="chef-avatar-wrapper">
              <img src="${GUIDE_IMG_MAIN}" alt="Guide Avatar">
              <span class="online-indicator"></span>
            </div>
            <div>
              <h4>مرشد سُفرة 🎟️</h4>
              <p>دليلك للفعاليات والمناسبات</p>
            </div>
          </div>
          <div class="chef-header-actions">
            <button class="chef-header-btn" id="expandGuideBtn" title="تكبير / تصغير">⛶</button>
            <button class="chef-header-btn" id="closeGuideBtn" title="إغلاق">&times;</button>
          </div>
        </div>

        <div class="chef-messages" id="guideMessages">
          <div class="msg-row bot-row">
            <img src="${GUIDE_IMG_THINKING}" class="msg-avatar" alt="Guide">
            <div class="msg bot-msg">
              أهلاً بك! 👋 أنا مرشد سُفرة.. علمني وش نوع الفعاليات اللي تدور عليها أو ميزانيتك ومكانك وأنا أضبطك! 🎉
            </div>
          </div>
        </div>

        <div class="chef-input-area">
          <input type="text" id="guideInput" maxlength="1000" placeholder="اسأل عن الفعاليات، التذاكر، والمواعيد..." autocomplete="off">
          <button id="sendGuideBtn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
      </div>

      <button class="chef-floating-btn" id="openGuideBtn" title="تحدث مع مرشد سُفرة">
        <img src="${GUIDE_IMG_MAIN}" alt="مرشد سُفرة" class="chef-btn-icon">
        <span class="pulse-ring"></span>
      </button>
    `;
  }

  document.body.appendChild(guideContainer);

  const openGuideBtn = document.getElementById("openGuideBtn");
  const closeGuideBtn = document.getElementById("closeGuideBtn");
  const guideChatBox = document.getElementById("guideChatBox");
  const expandGuideBtn = document.getElementById("expandGuideBtn");

  openGuideBtn.addEventListener("click", () => {
    guideChatBox.style.display = guideChatBox.style.display === "flex" ? "none" : "flex";
    if (userEmail && guideChatBox.style.display === "flex") {
      document.getElementById("guideInput").focus();
    }
  });

  closeGuideBtn.addEventListener("click", () => {
    guideChatBox.style.display = "none";
  });

  if (expandGuideBtn) {
    expandGuideBtn.addEventListener("click", () => {
      // التحقق هل تم سحب وتغيير الحجم يدوياً
      const hasManualResize = guideChatBox.style.width || guideChatBox.style.height;

      if (hasManualResize) {
        guideChatBox.style.width = "";
        guideChatBox.style.height = "";
        guideChatBox.classList.remove("expanded");
      } else {
        guideChatBox.classList.toggle("expanded");
      }
    });
  }

  if (!userEmail) return;

  const sendGuideBtn = document.getElementById("sendGuideBtn");
  const guideInput = document.getElementById("guideInput");
  const guideMessages = document.getElementById("guideMessages");

  function buildCatalog() {
    return [...document.querySelectorAll(".event-card")]
      .filter((c) => !c.dataset.countryHidden && c.id)
      .map((c) => ({
        ref: c.id,
        name: c.querySelector(".event-name")?.textContent.trim() || "",
        meta: [...c.querySelectorAll(".event-tag")].map((t) => t.textContent.trim()).join(" · "),
      }))
      .filter((x) => x.name);
  }
  const PICK_ICON = "🎟️";
  function openPick(item) {
    const card = document.getElementById(item.ref);
    const btn = card && card.querySelector(".event-item");
    if (!btn) return;
    chatBoxEl().style.display = "none";
    card.style.display = "";
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    btn.click();
  }

  // ===== المساعد يقترح من بطاقات الصفحة بس، ويتذكر آخر الرسائل =====
  const chatHistory = [];
  let catalogByRef = {};
  const chatBoxEl = () => guideMessages.closest(".chef-chat-box");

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

  async function sendMessage() {
    const text = guideInput.value.trim();
    if (!text) return;

    appendMessage(text, "user");
    guideInput.value = "";
    const loadingId = appendLoadingIndicator();

    const catalog = buildCatalog();
    catalogByRef = Object.fromEntries(catalog.map((x) => [x.ref, x]));
    const history = chatHistory.slice(-8);
    chatHistory.push({ role: "user", text });

    try {
      const response = await fetch(`${BACKEND_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          agent_type: "guide",
          user_email: userEmail,
          catalog: catalog.map(({ ref, name, meta }) => ({ ref, name, meta })),
          history,
        }),
      });
      const data = await response.json();
      removeLoadingIndicator(loadingId);

      if (!response.ok && data.detail) {
        appendMessage(String(data.detail), "bot");
      } else if (data.status === "success") {
        const picks = (data.picks || []).filter((p) => catalogByRef[p.ref]);
        appendMessage(data.reply, "bot", picks);
        chatHistory.push({ role: "bot", text: data.reply, picks: picks.map((p) => p.ref) });
      } else {
        appendMessage(data.reply || "حصل خطأ بسيط في تحضير الرد!", "bot");
      }
    } catch (err) {
      removeLoadingIndicator(loadingId);
      appendMessage("تعذر الاتصال بالمرشد، تأكد من اتصال الإنترنت وحاول مجدداً.", "bot");
    }
  }

  sendGuideBtn.addEventListener("click", sendMessage);
  guideInput.addEventListener("keypress", (e) => { if (e.key === "Enter") sendMessage(); });

  function appendMessage(text, sender, picks) {
    const row = document.createElement("div");
    row.className = `msg-row ${sender}-row`;
    if (sender === "bot") {
      row.innerHTML = `<img src="${GUIDE_IMG_THINKING}" class="msg-avatar" alt="Guide"><div class="msg bot-msg"><div class="bot-text"></div></div>`;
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
    guideMessages.appendChild(row);
    guideMessages.scrollTop = guideMessages.scrollHeight;
  }

  function appendLoadingIndicator() {
    const id = "loading-" + Date.now();
    const row = document.createElement("div");
    row.className = "msg-row bot-row";
    row.id = id;
    row.innerHTML = `<img src="${GUIDE_IMG_THINKING}" class="msg-avatar" style="animation: pulse-anim 1s infinite alternate;" alt="Guide"><div class="msg bot-msg" style="color: #F28C28;">كتابة .. 🎟️</div>`;
    guideMessages.appendChild(row);
    guideMessages.scrollTop = guideMessages.scrollHeight;
    return id;
  }

  function removeLoadingIndicator(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }
});