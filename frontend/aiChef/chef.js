const BACKEND_URL = "https://sofrh-1.onrender.com";

const CHEF_IMG_MAIN = "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/chef-main.PNG";
const CHEF_IMG_THINKING = "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/chef-thinking.PNG";
const FALLBACK_ICON = "data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27%23F28C28%27><path d=%27M12 2a5 5 0 0 0-5 5v1H6a3 3 0 0 0-3 3v2a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-2a3 3 0 0 0-3-3h-1V7a5 5 0 0 0-5-5zm-3 16v2a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-2H9z%27/></svg>";

function getLoggedUserEmail() {
  const user = localStorage.getItem("safraUser");
  if (!user) return null;
  try {
    const parsed = JSON.parse(user);
    return parsed.email || null;
  } catch (e) {
    return null;
  }
}

(function injectChefStyles() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "../aiChef/chef.css";
  document.head.appendChild(link);
})();

document.addEventListener("DOMContentLoaded", () => {
  const userEmail = getLoggedUserEmail();
  const chefContainer = document.createElement("div");
  chefContainer.className = "chef-widget-container";

  if (!userEmail) {
    chefContainer.innerHTML = `
      <div class="chef-chat-box" id="chefChatBox" style="display: none;">
        <div class="chef-header">
          <div class="chef-info">
            <h4>شيف سُفرة 👨‍🍳</h4>
            <p>تنبيه</p>
          </div>
          <button class="chef-header-btn" id="closeChefBtn">&times;</button>
        </div>
        <div class="chef-messages" style="padding: 25px; text-align: center; color: #fff;">
          <p style="margin-bottom: 18px; font-size: 15px; line-height: 1.6;">
            أهلاً بك! لتتمكن من التحدث مع <b>شيف سُفرة</b>، يرجى تسجيل الدخول أولاً 🔒
          </p>
          <a href="/login" style="background: #F28C28; color: #fff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
            تسجيل الدخول / إنشاء حساب
          </a>
        </div>
      </div>
      <button class="chef-floating-btn" id="openChefBtn" title="تحدث مع شيف سُفرة">
        <img src="${CHEF_IMG_MAIN}" onerror="this.onerror=null; this.src='${FALLBACK_ICON}';" alt="شيف سُفرة" class="chef-btn-icon">
        <span class="pulse-ring"></span>
      </button>
    `;
  } else {
    chefContainer.innerHTML = `
      <div class="chef-chat-box" id="chefChatBox">
        <div class="chef-header">
          <div class="chef-info">
            <div class="chef-avatar-wrapper">
              <img src="${CHEF_IMG_MAIN}" onerror="this.onerror=null; this.src='${FALLBACK_ICON}';" alt="Chef Avatar">
              <span class="online-indicator"></span>
            </div>
            <div>
              <h4>شيف سُفرة 👨‍🍳</h4>
              <p>مساعدك الذكي للطبخ</p>
            </div>
          </div>
          <div class="chef-header-actions">
            <button class="chef-header-btn" id="expandChefBtn" title="تكبير / تصغير">⛶</button>
            <button class="chef-header-btn" id="closeChefBtn" title="إغلاق">&times;</button>
          </div>
        </div>

        <div class="chef-messages" id="chefMessages">
          <div class="msg-row bot-row">
            <img src="${CHEF_IMG_THINKING}" onerror="this.onerror=null; this.src='${FALLBACK_ICON}';" class="msg-avatar" alt="Chef">
            <div class="msg bot-msg">
              أهلاً وسهلاً بك! 👋 أنا شيف سُفرة، علمني وش المكونات اللي عندك أو وش ودك تطبخ وأنا معك خطوة بخطوة! 🍽️
            </div>
          </div>
        </div>

        <div class="chef-input-area">
          <input type="text" id="chefInput" maxlength="1000" placeholder="اكتب مكوناتك أو استفسارك هنا..." autocomplete="off">
          <button id="sendChefBtn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
      </div>

      <button class="chef-floating-btn" id="openChefBtn" title="تحدث مع شيف سُفرة">
        <img src="${CHEF_IMG_MAIN}" onerror="this.onerror=null; this.src='${FALLBACK_ICON}';" alt="شيف سُفرة" class="chef-btn-icon">
        <span class="pulse-ring"></span>
      </button>
    `;
  }

  document.body.appendChild(chefContainer);

  const openChefBtn = document.getElementById("openChefBtn");
  const closeChefBtn = document.getElementById("closeChefBtn");
  const chefChatBox = document.getElementById("chefChatBox");
  const expandChefBtn = document.getElementById("expandChefBtn");

  // حدث فتح وإغلاق الشات بالزر العائم
  openChefBtn.addEventListener("click", () => {
    chefChatBox.style.display = chefChatBox.style.display === "flex" ? "none" : "flex";
  });

  // حدث إغلاق الشات بزر الإكس
  closeChefBtn.addEventListener("click", () => {
    chefChatBox.style.display = "none";
  });

  // حدث زر التكبير والتصغير واستعادة الحجم
  if (expandChefBtn) {
    expandChefBtn.addEventListener("click", () => {
      const hasManualResize = chefChatBox.style.width || chefChatBox.style.height;

      if (hasManualResize) {
        chefChatBox.style.width = "";
        chefChatBox.style.height = "";
        chefChatBox.classList.remove("expanded");
      } else {
        chefChatBox.classList.toggle("expanded");
      }
    });
  }

  if (!userEmail) return;

  const sendChefBtn = document.getElementById("sendChefBtn");
  const chefInput = document.getElementById("chefInput");
  const chefMessages = document.getElementById("chefMessages");

  function buildCatalog() {
    return [...document.querySelectorAll(".foods-card")]
      .filter((c) => !c.dataset.countryHidden && c.id)
      .map((c) => ({
        ref: c.id,
        name: c.querySelector(".recipes-head span")?.textContent.trim() || "",
        meta: [c.dataset.country, c.querySelector(".country-badge")?.textContent.replace("📍", "").trim()].filter(Boolean)[0] || "",
      }))
      .filter((x) => x.name);
  }
  const PICK_ICON = "🍽️";
  function openPick(item) {
    const card = document.getElementById(item.ref);
    const btn = card && card.querySelector(".recipes-item");
    if (!btn) return;
    chatBoxEl().style.display = "none";
    card.style.display = "block";
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    btn.click();
  }

  // ===== المساعد يقترح من بطاقات الصفحة بس، ويتذكر آخر الرسائل =====
  const chatHistory = [];
  let catalogByRef = {};
  const chatBoxEl = () => chefMessages.closest(".chef-chat-box");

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
    const text = chefInput.value.trim();
    if (!text) return;

    appendMessage(text, "user");
    chefInput.value = "";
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
          agent_type: "chef",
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
      appendMessage("تعذر الاتصال بالشيف، تأكد من اتصال الإنترنت وحاول مجدداً.", "bot");
    }
  }

  sendChefBtn.addEventListener("click", sendMessage);
  chefInput.addEventListener("keypress", (e) => { if (e.key === "Enter") sendMessage(); });

  function appendMessage(text, sender, picks) {
    const row = document.createElement("div");
    row.className = `msg-row ${sender}-row`;
    if (sender === "bot") {
      row.innerHTML = `<img src="${CHEF_IMG_THINKING}" onerror="this.onerror=null; this.src='${FALLBACK_ICON}';" class="msg-avatar" alt="Chef"><div class="msg bot-msg"><div class="bot-text"></div></div>`;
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
    chefMessages.appendChild(row);
    chefMessages.scrollTop = chefMessages.scrollHeight;
  }

  function appendLoadingIndicator() {
    const id = "loading-" + Date.now();
    const row = document.createElement("div");
    row.className = "msg-row bot-row";
    row.id = id;
    row.innerHTML = `<img src="${CHEF_IMG_THINKING}" onerror="this.onerror=null; this.src='${FALLBACK_ICON}';" class="msg-avatar" style="animation: pulse-anim 1s infinite alternate;" alt="Chef"><div class="msg bot-msg" style="color: #F28C28;">كتابة .. 🍳</div>`;
    chefMessages.appendChild(row);
    chefMessages.scrollTop = chefMessages.scrollHeight;
    return id;
  }

  function removeLoadingIndicator(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }
});