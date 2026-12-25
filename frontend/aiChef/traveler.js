// ===== رحّال سفرة: يساعد في الدول (صفحة /countries) =====
// الكود تحت نفسه في الملفات الثلاثة (chef.js و guide.js و traveler.js)، والمختلف بس تعريف AGENT هذا
const AGENT = {
  type: "traveler",
  name: "رحّال سفرة",
  short: "الرحّال",
  role: "يدلك على وجهتك الجاية",
  open: "اسأل الرحّال",
  hello: "وين ودك تروح؟",
  intro: "قل لي ميزانيتك والجو اللي تحبه، وأرشح لك دول من سفرة.",
  guest: "تقول له ميزانيتك والجو اللي تحبه، ويرشح لك دول تناسبك.",
  ask: "أبي دولة جوها بارد…",
  busy: "الرحّال يشوف الخريطة",
  starters: ["أبي جو بارد وطبيعة خضراء", "وجهة حلوة لشهر العسل", "دولة أكلها يستاهل السفر", "أول سفرة لي مع العائلة، وين؟"],
  more: ["عطني غيرها", "أبي دولة أقرب"],
  // مسار رحلة بين محطات
  scene: '<svg viewBox="0 0 408 88" preserveAspectRatio="xMinYMid slice"><path stroke-dasharray="1 9" stroke-width="3.5" d="M22 66C70 0 120 92 176 38S262 16 290 40"/><circle cx="22" cy="66" r="7"/><circle cx="176" cy="38" r="7"/><path d="M96 34l16 8-16 8 4-8z"/></svg>',
  catalog: () => [...document.querySelectorAll(".country-card")]
    .filter((c) => !c.classList.contains("coming-soon") && !c.classList.contains("in-development"))
    .map((c) => {
      const href = c.querySelector("a.Section-btn")?.getAttribute("href") || "";
      return {
        ref: href.split("/").filter(Boolean).pop() || "",
        name: c.querySelector("h1")?.textContent.trim() || "",
        meta: c.querySelector("h2")?.textContent.trim() || "",
        img: c.querySelector("img")?.src || "",
        href,
      };
    })
    .filter((x) => x.ref && x.name && x.href.startsWith("/countries/")),
  openPick(item) { window.open(item.href, "_blank", "noopener"); },
};

(function () {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "/aiChef/chef.css";
  document.head.appendChild(link);
})();

document.addEventListener("DOMContentLoaded", () => {
  const API = "https://sofrh-1.onrender.com";
  const face = (mood) => `https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto,w_320/${AGENT.type}-${mood}.PNG`;
  const icon = (d, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
    grow: icon('<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>', 18),
    fresh: icon('<path d="M12 5v14M5 12h14"/>'),
    send: icon('<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/>'),
    go: icon('<path d="M14 6l-6 6 6 6"/>', 18),
  };
  let email = null;
  try { email = JSON.parse(localStorage.getItem("safraUser") || "null")?.email || null; } catch (_) {}

  const root = document.createElement("div");
  root.className = "chef-widget-container";
  root.innerHTML = `
    <section class="chef-chat-box" role="dialog" aria-label="${AGENT.name}" hidden>
      <header class="chef-header">
        <span class="chef-scene" aria-hidden="true">${AGENT.scene}</span>
        <span class="chef-face" aria-hidden="true"><img class="calm" src="${face("main")}" alt=""><img class="think" src="${face("thinking")}" alt=""></span>
        <div class="chef-info"><h4>${AGENT.name}</h4><p>${AGENT.role}</p></div>
        <div class="chef-header-actions">
          <button type="button" class="chef-header-btn" data-do="fresh" aria-label="محادثة جديدة" title="محادثة جديدة" hidden>${ICON.fresh}</button>
          <button type="button" class="chef-header-btn grow" data-do="grow" aria-label="تكبير أو تصغير النافذة" title="تكبير / تصغير">${ICON.grow}</button>
          <button type="button" class="chef-header-btn" data-do="close" aria-label="إغلاق" title="إغلاق">${ICON.close}</button>
        </div>
      </header>
      <div class="chef-messages" role="log" aria-live="polite"></div>
      ${email ? `<form class="chef-input-area">
        <textarea rows="1" maxlength="1000" placeholder="${AGENT.ask}" aria-label="اكتب رسالتك" enterkeyhint="send"></textarea>
        <button type="submit" aria-label="إرسال" disabled>${ICON.send}</button>
      </form>` : ""}
    </section>
    <button type="button" class="chef-floating-btn" aria-label="${AGENT.open}" aria-expanded="false">
      <span class="lbl">${AGENT.open}</span><span class="pic"><img src="${face("main")}" alt=""></span>
    </button>`;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const box = $(".chef-chat-box"), list = $(".chef-messages"), launcher = $(".chef-floating-btn");
  const form = $(".chef-input-area"), input = $("textarea"), sendBtn = form && form.querySelector("button"), freshBtn = $('[data-do="fresh"]');

  // ---------- فتح وإغلاق ----------
  function toggle(show) {
    box.hidden = !show;
    root.classList.toggle("open", show);
    launcher.setAttribute("aria-expanded", show);
    if (show) {
      if (input && matchMedia("(hover: hover)").matches) input.focus();
      list.scrollTop = chatHistory.length ? list.scrollHeight : 0;
    } else if (root.contains(document.activeElement) || document.activeElement === document.body) launcher.focus({ preventScroll: true });
  }
  launcher.addEventListener("click", () => toggle(true));
  box.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); toggle(false); } });
  root.querySelector(".chef-header-actions").addEventListener("click", (e) => {
    const act = e.target.closest("[data-do]")?.dataset.do;
    if (act === "close") toggle(false);
    if (act === "grow") box.classList.toggle("expanded");
    if (act === "fresh") fresh();
  });
  // اسم المساعد يطلع جنب صورته بالبداية، ويختفي أول ما يبدأ ينزل بالصفحة
  addEventListener("scroll", () => launcher.classList.add("small"), { once: true, passive: true });

  // ---------- المحادثة ----------
  let chatHistory = [], catalogByRef = {}, busy = false, session = 0;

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
  const node = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
  const down = () => list.scrollTo({ top: list.scrollHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  function chips(items, cls) {
    const w = node("div", "chef-chips " + (cls || ""));
    items.forEach((t) => {
      const b = node("button", "chef-chip", t);
      b.type = "button";
      b.addEventListener("click", () => send(t));
      w.appendChild(b);
    });
    return w;
  }

  function fresh() {
    session++;   // أي رد جاي من المحادثة القديمة ينترك
    chatHistory = [];
    setBusy(false);
    list.innerHTML = "";
    freshBtn.hidden = true;
    const hello = node("div", "chef-hello");
    hello.append(node("h5", "", email ? AGENT.hello : `سجّل دخولك وابدأ مع ${AGENT.short}`), node("p", "", email ? AGENT.intro : AGENT.guest));
    if (email) hello.appendChild(chips(AGENT.starters, "start"));
    else {
      const a = node("a", "chef-login", "تسجيل الدخول");
      a.href = "/login";
      hello.appendChild(a);
    }
    list.appendChild(hello);
    if (input && !box.hidden && matchMedia("(hover: hover)").matches) input.focus();
  }

  function setBusy(on) {
    busy = on;
    box.classList.toggle("thinking", on);   // الشخصية تفكر معه
    if (sendBtn) sendBtn.disabled = on || !input.value.trim();
  }

  // اقتراح: صورة حقيقية من نفس كرت الصفحة
  function pickCard(item) {
    const b = node("button", "chat-pick");
    b.type = "button";
    const [ar, en] = item.name.split(/\s+[–-]\s+/);
    const pic = node("span", "pic");
    if (item.img) {
      const im = new Image();
      im.alt = "";
      im.src = item.img.replace(/\/image\/upload\/(?:[a-z]+_[^/]*\/)?/, "/image/upload/f_webp,q_auto,w_200,h_200,c_fill/");
      im.onerror = () => im.remove();
      pic.appendChild(im);
    }
    const meta = item.meta.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F]/gu, "").replace(/\s+/g, " ").trim();
    const tx = node("span", "tx");
    tx.append(node("b", "", ar), node("small", "", meta || en || ""));
    const go = node("span", "go");
    go.innerHTML = ICON.go;
    b.append(pic, tx, go);
    b.addEventListener("click", () => AGENT.openPick(item, () => toggle(false)));
    return b;
  }

  function say(text, who, picks) {
    const row = node("div", `msg-row ${who}-row`);
    row.appendChild(node("div", `msg ${who}-msg`, who === "bot" ? cleanReply(text) : text));   // نص فقط، مو HTML
    if (picks && picks.length) {
      const w = node("div", "chat-picks");
      picks.forEach((p, i) => { const c = pickCard(catalogByRef[p.ref]); c.style.setProperty("--i", i); w.appendChild(c); });
      row.appendChild(w);
      row.appendChild(chips(AGENT.more, "more"));
    }
    list.appendChild(row);
    down();
    return row;
  }

  function send(raw) {
    const text = String(raw || "").trim();
    if (!text || busy || !email) return;
    list.querySelectorAll(".chef-hello, .chef-chips.more, .sf-retry").forEach((n) => n.remove());   // سؤال جديد، الأزرار القديمة ما لها داعي
    freshBtn.hidden = false;
    say(text, "user");
    input.value = "";
    fit();
    const history = chatHistory.slice(-8);
    chatHistory.push({ role: "user", text });
    ask(text, history, 1);
  }

  // يرسل السؤال، ولو علق يطلع زر «حاول مرة ثانية» يعيد نفس السؤال بدون ما ينكتب من جديد
  async function ask(text, history, tries) {
    const mine = session;
    setBusy(true);
    const wait = node("div", "msg-row bot-row");
    wait.innerHTML = `<div class="msg bot-msg chef-typing"><i></i><i></i><i></i><span>${AGENT.busy}</span></div>`;
    list.appendChild(wait);
    down();
    const catalog = AGENT.catalog();
    catalogByRef = { ...catalogByRef, ...Object.fromEntries(catalog.map((x) => [x.ref, x])) };
    let error = "", secs = 0, data = null;

    for (let n = 1; ; n++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 75000);
      try {
        const response = await fetch(`${API}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ctrl.signal,
          body: JSON.stringify({
            message: text,
            agent_type: AGENT.type,
            user_email: email,
            catalog: catalog.map(({ ref, name, meta }) => ({ ref, name, meta })),
            history,
          }),
        });
        const out = await response.json().catch(() => ({}));
        if (response.ok && (out.status === "success" || out.status === "unauthorized")) { data = out; break; }
        error = String(out.detail || out.reply || "صار خطأ وما وصل الرد");
        secs = sfRetry.after(response.ok ? 503 : response.status, out.detail);   // 200 مع busy = ضغط على Gemini
      } catch (_) {
        error = "ما قدرنا نوصل للسيرفر، تأكد من اتصالك";
        secs = 0;
      } finally {
        clearTimeout(timer);
      }
      if (mine !== session) return;
      if (secs !== 0 || n >= tries) break;
      wait.querySelector("span").textContent = "لسه فيه ضغط، أحاول مرة ثانية";
      await sfRetry.pause(n);
      if (mine !== session) return;
    }
    if (mine !== session) return;
    wait.remove();
    setBusy(false);

    if (!data) {
      const row = say(error, "bot");
      row.classList.add("fail");
      if (secs !== null) {
        row.appendChild(sfRetry.button(() => {
          row.remove();   // رسالة الخطأ تروح، وسؤاله يبقى مكانه
          ask(text, history, sfRetry.TRIES);
        }, secs));
        down();
      }
    } else if (data.status === "success") {
      const picks = (data.picks || []).filter((p) => catalogByRef[p.ref]);
      say(data.reply, "bot", picks);
      chatHistory.push({ role: "bot", text: data.reply, picks: picks.map((p) => p.ref) });
    } else say(data.reply || "سجّل دخولك أول", "bot");
  }

  // ---------- خانة الكتابة ----------
  function fit() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 132) + "px";
    sendBtn.disabled = busy || !input.value.trim();
  }
  if (form) {
    form.addEventListener("submit", (e) => { e.preventDefault(); send(input.value); });
    form.addEventListener("click", (e) => { if (e.target === form) input.focus(); });
    input.addEventListener("input", fit);
    input.addEventListener("keydown", (e) => {   // إنتر يرسل، وشفت + إنتر سطر جديد
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); }
    });
  }
  fresh();
});
