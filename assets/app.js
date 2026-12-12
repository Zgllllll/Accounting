(function () {
  "use strict";

  const DATA = window.COURSE_DATA;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const STORE_KEY = "chukuang-progress-v1";
  const THEME_KEY = "chukuang-theme";
  const LETTERS = "ABCDEFGH";

  /* ---------- Normalize data ---------- */
  const subjects = [DATA.subjects.practice, DATA.subjects.law];
  subjects.forEach(sub => {
    sub.chapters.sort((a, b) => Number(a.num) - Number(b.num));
    sub.chapters.forEach((ch, idx) => {
      ch.subject = sub;
      ch.subjectId = sub.id;
      ch.order = idx;
      ch.quiz.forEach((q, qi) => {
        q.id = `${ch.id}-q${qi + 1}`;
        q.chapter = ch;
        q.subject = sub;
        q.qi = qi;
      });
    });
  });

  const allChapters = subjects.flatMap(s => s.chapters);
  const chapterMap = new Map(allChapters.map(ch => [ch.id, ch]));
  const questionMap = new Map();
  allChapters.forEach(ch => ch.quiz.forEach(q => questionMap.set(q.id, q)));
  const TOTAL = questionMap.size;

  /* ---------- Progress state ---------- */
  let state = loadState();
  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          answers: parsed && typeof parsed.answers === "object" && parsed.answers ? parsed.answers : {},
          read: parsed && typeof parsed.read === "object" && parsed.read ? parsed.read : {}
        };
      }
    } catch (e) { /* ignore corrupt storage */ }
    return { answers: {}, read: {} };
  }
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage may be unavailable */ }
  }

  const hasAttempt = q => Boolean(q && state.answers[q.id]);
  const chapterAttempted = ch => ch.quiz.filter(hasAttempt).length;
  const chapterCorrect = ch => ch.quiz.filter(q => state.answers[q.id] && state.answers[q.id].correct === true).length;
  const chapterDone = ch => Boolean(state.read[ch.id]) || ch.quiz.every(hasAttempt);
  const wrongQuestions = () => Array.from(questionMap.values()).filter(q => state.answers[q.id] && state.answers[q.id].correct === false);

  /* ---------- Small helpers ---------- */
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function pct(n, d) { return d ? Math.round(n / d * 100) : 0; }
  function stars(n) {
    const k = Math.max(1, Math.min(5, Number(n) || 1));
    return "★".repeat(k) + "☆".repeat(5 - k);
  }
  function typeLabel(type) {
    return ({ single: "单选题", multiple: "多选题", judge: "判断题", manual: "计算/分录题" })[type] || "题目";
  }
  function typeClass(type) {
    return ["single", "multiple", "judge", "manual"].includes(type) ? type : "single";
  }
  function correctIndexes(q) {
    if (q.type === "judge") return [q.answer ? 0 : 1];
    return Array.isArray(q.answer) ? q.answer : [q.answer];
  }
  function answerLabel(q) {
    if (q.type === "manual") return "参考答案";
    if (q.type === "judge") return q.answer ? "正确" : "错误";
    return correctIndexes(q).map(i => LETTERS[i]).join("、");
  }
  function grade(q, selected) {
    if (q.type === "judge") return (selected[0] === 0) === q.answer;
    const right = correctIndexes(q).slice().sort((a, b) => a - b);
    const got = selected.slice().sort((a, b) => a - b);
    return right.length === got.length && right.every((v, i) => v === got[i]);
  }
  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }
  function go(hash, opts = {}) {
    if (location.hash === hash) renderRoute(opts);
    else location.hash = hash;
  }

  /* ---------- Theme ---------- */
  function initTheme() {
    let theme = "light";
    try { theme = localStorage.getItem(THEME_KEY) || "light"; } catch (e) { /* ignore */ }
    applyTheme(theme);
  }
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const label = $("#themeLabel");
    const btn = $("#themeBtn");
    if (label) label.textContent = theme === "dark" ? "日间模式" : "夜间模式";
    if (btn) btn.setAttribute("aria-label", theme === "dark" ? "切换到日间模式" : "切换到夜间模式");
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* ignore */ }
  }
  function toggleTheme() {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  }

  /* ---------- Navigation ---------- */
  function buildNav() {
    const linkFor = (ch) => `<a href="#/${ch.subjectId}/${ch.id}" data-chapter="${ch.id}" data-search="${esc([ch.title, ch.subtitle, ch.tags.join(" "), ch.keywords].join(" ").toLowerCase())}"><span class="n">${ch.num}</span><span class="t">${esc(ch.title)}</span><span class="mark">✓</span></a>`;
    $("#navPractice").innerHTML = DATA.subjects.practice.chapters.map(linkFor).join("");
    $("#navLaw").innerHTML = DATA.subjects.law.chapters.map(linkFor).join("");
  }

  function filterNav() {
    const input = $("#navSearch");
    const q = input ? input.value.trim().toLowerCase() : "";
    const clear = $("#clearSearch");
    if (clear) clear.hidden = !q;
    const groups = $$(".nav-group");
    let visible = 0;
    groups.forEach(group => {
      let groupVisible = 0;
      $$(".nav-chapters a", group).forEach(a => {
        const hit = !q || (a.dataset.search || "").includes(q);
        a.hidden = !hit;
        if (hit) groupVisible++;
      });
      group.hidden = Boolean(q) && groupVisible === 0;
      visible += groupVisible;
    });
    const empty = $("#navEmpty");
    if (empty) empty.hidden = !(q && visible === 0);
  }

  function clearNavSearch() {
    const input = $("#navSearch");
    if (input) input.value = "";
    filterNav();
  }

  function setActiveNav(route) {
    $$(".nav-chapters a").forEach(a => a.classList.toggle("active", route.view === "chapter" && a.dataset.chapter === route.chapter.id));
    $$(".nav-subject").forEach(a => a.classList.remove("current"));
    $$(".nav-link").forEach(a => a.classList.remove("active"));
    if (route.view === "home") $(".nav-home")?.classList.add("active");
    if (route.view === "wrong") $(".nav-wrong")?.classList.add("active");
    if (route.view === "subject" || route.view === "chapter") {
      const subId = route.subject.id;
      $(`.nav-group[data-subject="${subId}"] .nav-subject`)?.classList.add("current");
    }
    updateGlobalProgress();
  }

  function crumbsFor(route) {
    if (route.view === "home") return `<span>备考总览</span>`;
    if (route.view === "wrong") return `<a href="#/home">备考总览</a><span class="sep">/</span><b>错题本</b>`;
    if (route.view === "subject") return `<a href="#/home">备考总览</a><span class="sep">/</span><b>${esc(route.subject.name)}</b>`;
    return `<a href="#/home">备考总览</a><span class="sep">/</span><a href="#/${route.subject.id}">${esc(route.subject.name)}</a><span class="sep">/</span><b>第${route.chapter.num}章 ${esc(route.chapter.title)}</b>`;
  }

  function setCrumbs(route) {
    const el = $("#crumbs");
    if (el) el.innerHTML = crumbsFor(route);
    document.title = route.view === "home" ? "初会通关 · 双科复习站"
      : route.view === "wrong" ? "错题本 · 初会通关"
      : route.view === "subject" ? `${route.subject.name} · 初会通关`
      : `${route.chapter.num} ${route.chapter.title} · 初会通关`;
  }

  /* ---------- Progress chrome ---------- */
  function globalStats() {
    let answered = 0, correct = 0, objectiveAnswered = 0, objectiveCorrect = 0;
    allChapters.forEach(ch => ch.quiz.forEach(q => {
      const a = state.answers[q.id];
      if (a) {
        answered++;
        if (q.type !== "manual") {
          objectiveAnswered++;
          if (a.correct === true) { correct++; objectiveCorrect++; }
        } else if (a.correct === true) correct++;
      }
    }));
    return {
      answered, correct, objectiveAnswered, objectiveCorrect,
      accuracy: objectiveAnswered ? Math.round(objectiveCorrect / objectiveAnswered * 100) : 0,
      read: Object.keys(state.read).filter(id => state.read[id]).length,
      wrong: wrongQuestions().length
    };
  }

  function updateGlobalProgress() {
    const s = globalStats();
    const percentage = pct(s.answered, TOTAL);
    const bar = $("#sidebarProgressBar");
    const text = $("#sidebarProgressText");
    const note = $("#sidebarProgressNote");
    const ring = $("#topRing");
    const topPercent = $("#topPercent");
    const wrong = $("#wrongCount");

    if (bar) bar.style.width = percentage + "%";
    if (text) text.textContent = percentage + "%";
    if (note) note.textContent = s.answered ? `已练 ${s.answered}/${TOTAL} 道 · 客观题正确率 ${s.accuracy}%` : "从任意一章开始";
    if (ring) ring.style.strokeDashoffset = String(94.25 * (1 - percentage / 100));
    if (topPercent) topPercent.textContent = percentage + "%";
    if (wrong) {
      wrong.textContent = String(s.wrong);
      wrong.classList.toggle("has", s.wrong > 0);
    }
    $$(".nav-chapters a").forEach(a => {
      const ch = chapterMap.get(a.dataset.chapter);
      a.classList.toggle("is-done", ch ? chapterDone(ch) : false);
    });
    $$(".chapter-card[data-chapter]").forEach(a => {
      const ch = chapterMap.get(a.dataset.chapter);
      if (!ch) return;
      const barEl = $(".pbar i", a);
      if (barEl) barEl.style.width = pct(chapterAttempted(ch), ch.quiz.length) + "%";
      const foot = $(".cc-foot .prog", a);
      if (foot) foot.textContent = `已练 ${chapterAttempted(ch)}/${ch.quiz.length}`;
    });
    updateChapterInline();
    updateQuizSummary();
  }

  function updateChapterInline() {
    const route = parseRoute();
    if (route.view !== "chapter") return;
    const ch = route.chapter;
    const b = $(".chapter-progress-inline b");
    const span = $(".chapter-progress-inline span");
    if (b) b.textContent = `${chapterAttempted(ch)}/${ch.quiz.length}`;
    if (span) span.textContent = chapterDone(ch) ? "已完成" : "练习进度";
    const complete = $(".complete-btn");
    if (complete) {
      const done = Boolean(state.read[ch.id]);
      complete.classList.toggle("done", done);
      complete.textContent = done ? "✓ 本章已标记" : "标记本章已学完";
    }
  }

  function updateQuizSummary() {
    const route = parseRoute();
    if (route.view !== "chapter") return;
    const ch = route.chapter;
    const done = chapterAttempted(ch);
    const correct = chapterCorrect(ch);
    const doneEl = $("#quizDone");
    const correctEl = $("#quizCorrect");
    if (doneEl) doneEl.textContent = `${done}/${ch.quiz.length}`;
    if (correctEl) correctEl.textContent = String(correct);
  }

  /* ---------- Routing ---------- */
  function parseRoute() {
    const hash = location.hash.replace(/^#\/?/, "");
    if (!hash || hash === "home") return { view: "home", key: "home" };
    const parts = hash.split("/").filter(Boolean);
    if (parts[0] === "practice" || parts[0] === "law") {
      const subject = DATA.subjects[parts[0]];
      if (parts[1]) {
        const chapter = chapterMap.get(parts[1]);
        if (chapter && chapter.subjectId === subject.id) return { view: "chapter", subject, chapter, key: "chapter:" + chapter.id };
      }
      return { view: "subject", subject, key: "subject:" + subject.id };
    }
    if (parts[0] === "wrong") return { view: "wrong", key: "wrong" };
    return { view: "home", key: "home" };
  }

  function renderRoute(opts = {}) {
    const route = parseRoute();
    const view = $("#view");
    if (!view) return;
    if (tipEl) tipEl.classList.remove("show");
    if (route.view === "home") view.innerHTML = renderHome();
    else if (route.view === "subject") view.innerHTML = renderSubject(route.subject);
    else if (route.view === "chapter") view.innerHTML = renderChapter(route.chapter);
    else view.innerHTML = renderWrong();
    setCrumbs(route);
    setActiveNav(route);
    attachChartTips(view);
    closeMobileNav();
    if (opts.scroll !== false) window.scrollTo({ top: 0, behavior: "auto" });
    updateReadProgress();
  }

  window.addEventListener("hashchange", () => renderRoute());

  /* ---------- Home ---------- */
  function renderHome() {
    const s = globalStats();
    const practice = DATA.subjects.practice;
    const law = DATA.subjects.law;
    return `
<div class="home">
  <section class="hero">
    <div class="hero-main">
      <p class="eyebrow">依据 2026 大纲 · 复盘 2021—2026 考情</p>
      <h1 class="display">把两本书，<br><em>读成一张通关地图。</em></h1>
      <p class="hero-lead">不是把教材再抄一遍。这里用“考点—易混—分录—练习”把 18 章重新组织：先看真题怎么考，再练怎么答，最后用错题本把漏洞补上。</p>
      <div class="hero-actions">
        <a class="btn primary" href="#/practice">开始复习实务 <span class="arr">→</span></a>
        <a class="btn" href="#/law">进入经济法 <span class="arr">→</span></a>
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><b>2</b><span>考试科目</span></div>
        <div class="hero-stat"><b>18</b><span>知识章节</span></div>
        <div class="hero-stat"><b>${TOTAL}</b><span>配套练习</span></div>
        <div class="hero-stat"><b>${s.answered}</b><span>你已练习</span></div>
      </div>
    </div>
    <aside class="hero-side">
      <div class="hero-score-card">
        <div class="score-seal"><b>60</b><small>及格线</small></div>
        <div class="hero-score-txt">
          <h3>双科均须 ≥ 60 分</h3>
          <p>单科成绩不滚动，两科连续机考。别把希望押在“下一科补回来”，两科要同步推进。</p>
        </div>
      </div>
      <div class="hero-profit">
        <div><b>105<small> 分钟</small></b><span>实务时长</span></div>
        <div><b>75<small> 分钟</small></b><span>经济法时长</span></div>
        <div><b>55<small> 题</small></b><span>每科题量</span></div>
      </div>
      <p class="hero-note"><b>使用提醒：</b>站内题目为“真题风格·原创变式”，不收录受版权保护的真题原文；分值图取自 2026 年第三批次考生回忆统计，用于判断优先级，不代表每批固定分值。</p>
    </aside>
  </section>

  <div class="exam-overview">
    <div class="exam-strip">
      ${DATA.home.examStrip.map(item => `<div><span>${item.k}</span><b>${item.v}</b></div>`).join("")}
    </div>
    <div class="rule-strip">
      <div><b>单选题</b><span>错选、不选均不得分</span></div>
      <div><b>多选题 / 不定项</b><span>全部选对得满分；少选得相应分值；多选、错选、不选不得分</span></div>
      <div><b>判断题</b><span>答对得1分，答错不扣分</span></div>
    </div>
  </div>

  <section>
    <div class="section-head">
      <div><div class="section-kicker">Score Radar</div><h2>先看命题雷达</h2></div>
      <p>同一批次里，实务的第七章、经济法的第四/五章拿走大量分值。先把“大头”吃透，再补零碎。</p>
    </div>
    <div class="radar-grid">
      ${radarCard(practice)}
      ${radarCard(law)}
    </div>
  </section>

  <section>
    <div class="section-head">
      <div><div class="section-kicker">Chapter Map</div><h2>18 章通关地图</h2></div>
      <p>按章节顺序排列；分值标签用于提示优先级，不代表其他批次完全一致。点击任意章节开始。</p>
    </div>
    <div class="map-grid">
      ${subjectMap(practice)}
      ${subjectMap(law)}
    </div>
  </section>

  <section>
    <div class="section-head">
      <div><div class="section-kicker">Exam Intelligence</div><h2>近五年真题告诉我们什么</h2></div>
      <p>不是押原题。真正有用的是命题结构：哪些章反复考、题型怎么拼、哪些新增点当年必露面。</p>
    </div>
    <div class="insight-grid">
      ${DATA.home.insights.map((it, i) => `<article class="card insight" data-char="${esc(it.char)}"><div class="num">0${i + 1}</div><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></article>`).join("")}
    </div>
  </section>

  <section>
    <div class="section-head">
      <div><div class="section-kicker">Study Route</div><h2>8 周，按这个顺序走</h2></div>
      <p>不建议从第一页顺着读到最后一页。先建底层框架，再攻高权重章节，最后用套卷和错题收口。</p>
    </div>
    <div class="plan-wrap">
      <div class="plan">
        ${DATA.home.plan.map(item => `<div class="plan-item"><div class="plan-week">${esc(item.week)}</div><h3>${esc(item.title)}</h3><p>${esc(item.text)}</p></div>`).join("")}
      </div>
      <aside class="plan-strategy">
        <h3>每天怎么学，才不白学</h3>
        <h4>01 · 先回忆，再看书</h4>
        <p>合上书，用 3 分钟写出本章的分录链或税法六要素，再翻开补漏。直接重读最容易“看懂了但不会做”。</p>
        <h4>02 · 分录必须手写</h4>
        <p>看懂 ≠ 会写。每章至少默写 3 组核心分录，写完后自己检查借贷方向、金额和明细科目。</p>
        <h4>03 · 错题只记“触发词”</h4>
        <p>错题本里不要抄整道题，只写：我为什么错 + 下次看到哪个词要警觉。比如“预收 → 合同负债”“当月增加 → 下月提折旧”。</p>
        <div class="tip-mini" style="margin-top:15px"><b>进度提示：</b>本页会自动记录你的选择和已读章节，进度保存在当前浏览器，不上传。</div>
      </aside>
    </div>
  </section>

  <section class="sources">
    <h3>资料来源与使用说明</h3>
    <p>本页依据 2026 年度初级会计考试大纲、财政部会计财务评价中心教材解读，以及 2021—2026 年公开考情复盘整理。近年真题无官方统一公开全文，网络版本多为考生回忆；本页只提炼考点与命题方式，不逐题收录原文，题目均为重写变式。</p>
    <ul class="source-list">
      ${DATA.home.sources.map(src => `<li><a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(src.label)}</a></li>`).join("")}
    </ul>
    <span class="source-note">最后核对：2026 年 12 月 · ${esc(DATA.examNote)}</span>
  </section>
</div>`;
  }

  function radarCard(subject) {
    const top = [...subject.chapters].sort((a, b) => b.score - a.score).slice(0, 5);
    const maxScore = 30;
    return `<article class="card radar-card">
      <div class="radar-head"><h3>${esc(subject.name)}</h3><span class="pill gold">2026 第三批次</span></div>
      <p class="radar-sub">按考生回忆统计的单套卷分值 · 取分值最高的 5 章</p>
      <div class="bar-list">
        ${top.map(ch => `<div class="bar-row" data-tip="${esc(ch.title)}：约 ${ch.score} 分 · ${esc(ch.scoreNote)}">
          <span class="bl"><i>${ch.num}</i>${esc(ch.title)}</span>
          <span class="bar-track"><i class="bar-fill" style="width:${Math.max(4, ch.score / maxScore * 100)}%"></i></span>
          <span class="bv">${ch.score}<small> 分</small></span>
        </div>`).join("")}
      </div>
      <div class="radar-foot"><b>最高：</b>第 ${top[0].num} 章 ${esc(top[0].title)} · ${top[0].score} 分</div>
    </article>`;
  }

  function subjectMap(subject) {
    const isLaw = subject.id === "law";
    return `<article class="card map-subject ${isLaw ? "law" : ""}">
      <div class="map-subject-head">
        <div><h3>${esc(subject.name)}</h3><p>${esc(subject.phrase)}</p></div>
        <div class="subject-badge">${subject.chapters.length}<br>章</div>
      </div>
      <div class="chapter-list">
        ${subject.chapters.map(ch => `<a class="chapter-row" href="#/${subject.id}/${ch.id}">
          <span class="cn">${ch.num}</span><span class="ct">${esc(ch.title)}</span><span class="cs">${ch.score}分</span><span class="ca">↗</span>
        </a>`).join("")}
      </div>
      <div class="map-subject-foot"><span>合计 100 分 · 每章 ${chFirstCount(subject)} 道练习</span><a href="#/${subject.id}">查看全科地图 →</a></div>
    </article>`;
  }
  function chFirstCount(subject) { return subject.chapters[0] ? subject.chapters[0].quiz.length : 0; }

  /* ---------- Subject ---------- */
  function renderSubject(subject) {
    const isLaw = subject.id === "law";
    const sorted = [...subject.chapters].sort((a, b) => b.score - a.score);
    const answered = subject.chapters.reduce((sum, ch) => sum + chapterAttempted(ch), 0);
    const totalQ = subject.chapters.reduce((sum, ch) => sum + ch.quiz.length, 0);
    const top = sorted[0];
    return `<div class="subject-page ${isLaw ? "law" : ""}">
      <section class="subject-hero" data-mark="${esc(subject.mark)}">
        <div class="subject-hero-top">
          <div>
            <p class="eyebrow">${esc(subject.english)}</p>
            <h1>${esc(subject.name)}</h1>
            <p>${esc(subject.description)}</p>
          </div>
          <div class="subject-actions">
            <a class="btn primary" href="#/${subject.id}/${subject.chapters[0].id}">从第 01 章开始 <span class="arr">→</span></a>
            <a class="btn" href="#/wrong">打开错题本 <span class="arr">↗</span></a>
          </div>
        </div>
        <div class="subject-stats">
          <div class="subject-stat"><b>${subject.chapters.length}</b><span>章节</span></div>
          <div class="subject-stat"><b>100</b><span>卷面满分</span></div>
          <div class="subject-stat"><b>${totalQ}</b><span>配套练习</span></div>
          <div class="subject-stat"><b>${answered}/${totalQ}</b><span>当前进度</span></div>
          <div class="subject-stat"><b>${subject.duration}</b><span>考试时长</span></div>
        </div>
      </section>

      <div class="subject-body">
        <div>
          <div class="card subject-chart">
            <h2>分值分布：先攻哪里</h2>
            <p class="chart-sub">2026 年第三批次 · 考生回忆版 · 单套卷 100 分</p>
            ${sorted.map(ch => `<div class="dist-row" data-tip="${esc(ch.title)}：约 ${ch.score} 分 · ${esc(ch.scoreNote)}">
              <span class="dl">${ch.num} · ${esc(ch.title)}</span>
              <span class="dt"><i class="df" style="width:${Math.max(3, ch.score / 30 * 100)}%"></i></span>
              <span class="dv">${ch.score}<small> 分</small></span>
            </div>`).join("")}
            <div class="chart-caption"><b>读图：</b>最高分为第 ${top.num} 章「${esc(top.title)}」约 ${top.score} 分。批次不同会轮动，但“资产 + 收入 + 报表”与“增值税 + 所得税 + 劳动合同”的主干不变。</div>
          </div>

          <div class="chapter-grid">
            ${subject.chapters.map(ch => `<a class="chapter-card" data-chapter="${ch.id}" href="#/${subject.id}/${ch.id}">
              <div class="cc-num">${ch.num}</div>
              <div class="cc-body">
                <h3>${esc(ch.title)}</h3>
                <p>${esc(ch.subtitle)}</p>
                <div class="cc-tags">${ch.tags.slice(0, 3).map(t => `<span>${esc(t)}</span>`).join("")}</div>
                <div class="cc-foot"><span class="score">约 ${ch.score} 分</span><span>·</span><span class="prog">已练 ${chapterAttempted(ch)}/${ch.quiz.length}</span><span class="pbar"><i></i></span></div>
              </div>
              <span class="cc-arrow">↗</span>
            </a>`).join("")}
          </div>
        </div>

        <aside>
          <div class="card subject-side-card">
            <h3>推荐复习顺序</h3>
            <ol>${(isLaw ? [
              "先第 4 章增值税/消费税，再第 5 章所得税，拿下约一半卷面",
              "接着第 3 章支付结算、第 8 章劳动合同，这两章最适合案例化拿分",
              "第 6 章小税种按“谁交、按什么、何时交”做表；第 1/2/7 章考前补细节"
            ] : [
              "零基础先第 1—2 章，建立要素、借贷、凭证账簿的底层框架",
              "主攻第 3、4、7 章：流动资产、非流动资产、收入费用利润",
              "第 5、6 章穿插；第 8 章在学完资产和收入后集中突破；第 9、10 章最后收口"
            ]).map(x => `<li>${esc(x)}</li>`).join("")}</ol>
          </div>
          <div class="card subject-side-card">
            <h3>这一科怎么拿分</h3>
            <div class="tip-mini"><b>${isLaw ? "税法先算再说" : "分录先写再算"}</b><br>${isLaw ? "看到案例先判断纳税主体和税种，再套计税依据。不要一上来背税率，先确定“谁、对什么、按多少”。" : "看到业务先找科目和借贷方向，再算金额。分录写对，计算题的一半已经拿下。"}</div>
          </div>
          <div class="card subject-side-card">
            <h3>进度会自动保存</h3>
            <p class="muted" style="font-size:10.5px;line-height:1.8;color:var(--muted)">练习与“已学完”标记保存在浏览器 localStorage。换浏览器或清缓存会丢失，重要进度建议自己另记。</p>
          </div>
        </aside>
      </div>
    </div>`;
  }

  /* ---------- Chapter ---------- */
  function sectionList(ch) {
    const doc = new DOMParser().parseFromString(`<div>${ch.content}</div>`, "text/html");
    const list = [{ id: "chapter-trend", title: "考情" }];
    Array.from(doc.querySelectorAll(".content-section")).forEach(sec => {
      const h2 = sec.querySelector("h2");
      let title = h2 ? h2.textContent.replace(/^\s*[0-9０-９]{1,2}\s*/, "").trim() : "考点";
      list.push({ id: sec.id, title });
    });
    list.push({ id: "quiz", title: "自测" });
    return list;
  }

  function renderChapter(ch) {
    const sub = ch.subject;
    const attempted = chapterAttempted(ch);
    const sections = sectionList(ch);
    const idx = sub.chapters.findIndex(x => x.id === ch.id);
    const prev = sub.chapters[idx - 1];
    const next = sub.chapters[idx + 1];
    const trend = `<section class="content-section" id="chapter-trend">
      <h2><span class="sec-no">考</span>近五年怎么考</h2>
      <p>${ch.trend}</p>
      <div class="two-col">
        <div class="mini-card"><h4>本章分值</h4><p><b>约 ${ch.score} 分</b> · ${esc(ch.scoreNote)}</p><p style="margin-top:3px">重要度：<span class="hot-star">${stars(ch.stars)}</span> ${esc(ch.importance)}</p></div>
        <div class="mini-card"><h4>建议投入</h4><p><b>${ch.minutes} 分钟</b> 精读 + 练习；若时间紧，优先看“易混辨析”和“必会分录/计算”。</p></div>
      </div>
      <h3>学完本章，你应当会</h3>
      <ul>${ch.objectives.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
      ${sub.id === "practice" ? `<p class="muted" style="margin-top:14px">分录说明：正文中未标金额的分录为通用模板，做题时按题干金额代入；标有金额的为示例。借方/贷方方向以科目性质为准。</p>` : ""}
    </section>`;
    return `<div class="chapter-page ${sub.id}">
      <header class="chapter-head">
        <div class="chapter-head-top">
          <div class="chapter-index">${ch.num}</div>
          <div class="chapter-title-wrap">
            <div class="chapter-kicker">${esc(sub.name)} · 第 ${Number(ch.num)} 章 · ${esc(ch.importance)}</div>
            <h1>${esc(ch.title)}</h1>
            <p class="chapter-sub">${esc(ch.subtitle)}</p>
            <div class="chapter-meta">
              <span class="pill green">约 ${ch.score} 分</span>
              <span class="pill gold"><span class="hot-star">${stars(ch.stars)}</span> ${esc(ch.importance)}</span>
              <span class="pill">建议 ${ch.minutes} 分钟</span>
              ${ch.tags.slice(0, 4).map(t => `<span class="pill">${esc(t)}</span>`).join("")}
            </div>
          </div>
          <div class="chapter-progress-inline"><b>${attempted}/${ch.quiz.length}</b><span>${chapterDone(ch) ? "已完成" : "练习进度"}</span></div>
        </div>
      </header>
      <nav class="chapter-subnav" aria-label="本章导航">
        ${sections.map((s, i) => `<a href="#${esc(s.id)}" data-scroll="${esc(s.id)}" class="${i === 0 ? "subnav-active" : ""}">${esc(s.title)}</a>`).join("")}
      </nav>
      <div class="chapter-body">
        ${trend}
        ${ch.content}
      </div>
      ${renderQuiz(ch)}
      <div class="chapter-end">
        <p>完成标准：读懂本章 + 做完 ${ch.quiz.length} 道练习。标记“已学完”后，侧边栏会打勾；练习和标记都自动保存在本机。</p>
        <div class="actions">
          <button type="button" class="btn complete-btn ${state.read[ch.id] ? "done" : ""}" data-action="complete-chapter">${state.read[ch.id] ? "✓ 本章已标记" : "标记本章已学完"}</button>
          <a class="btn" href="#quiz" data-scroll="quiz">去做练习 <span class="arr">↓</span></a>
        </div>
      </div>
      <div class="chapter-pager">
        ${prev ? `<a class="pager-link" href="#/${sub.id}/${prev.id}"><span>上一篇</span><b>${prev.num} ${esc(prev.title)}</b></a>` : `<a class="pager-link" href="#/${sub.id}"><span>返回</span><b>${esc(sub.name)}总览</b></a>`}
        ${next ? `<a class="pager-link next" href="#/${sub.id}/${next.id}"><span>下一篇</span><b>${next.num} ${esc(next.title)}</b></a>` : `<a class="pager-link next" href="#/${sub.id}"><span>完成</span><b>返回${esc(sub.name)}总览</b></a>`}
      </div>
    </div>`;
  }

  /* ---------- Quiz ---------- */
  function renderQuiz(ch) {
    const done = chapterAttempted(ch);
    const correct = chapterCorrect(ch);
    return `<section class="quiz-section" id="quiz">
      <div class="quiz-head">
        <div><h2>本章自测</h2><p>${ch.quiz.length} 道题 · 先自己选，再展开绿色答案区。本页客观题按全对判定，考试多选少选有部分分；计算/分录题建议先写在纸上。</p></div>
        <div class="quiz-score"><b id="quizDone">${done}/${ch.quiz.length}</b><span>已练 · 答对 <em id="quizCorrect">${correct}</em> · 答案在绿色区</span></div>
      </div>
      <div id="quizRoot">${ch.quiz.map((q, i) => renderQuestion(q, i, ch)).join("")}</div>
    </section>`;
  }

  function renderQuestion(q, idx, ch) {
    const a = state.answers[q.id];
    const isManual = q.type === "manual";
    const selected = a && Array.isArray(a.selected) ? a.selected : [];
    const opts = q.type === "judge" ? ["正确", "错误"] : (q.options || []);
    const stateText = !a ? "未作答" : isManual ? "已看答案" : a.correct ? "已答对" : "已答错";
    const stateClass = !a ? "" : isManual ? "" : a.correct ? "correct" : "wrong";
    const optsHTML = opts.map((opt, i) => {
      let cls = "q-option";
      if (!a && selected.includes(i)) cls += " selected";
      if (a) {
        if (correctIndexes(q).includes(i)) cls += " correct";
        else if (selected.includes(i)) cls += " wrong";
        cls += " is-disabled";
      }
      return `<button type="button" class="${cls}" data-opt="${i}" aria-pressed="${selected.includes(i) ? "true" : "false"}" ${a ? "disabled" : ""}><span class="letter">${LETTERS[i]}</span><span>${esc(opt)}</span></button>`;
    }).join("");

    let actions = "";
    if (isManual) {
      actions = a
        ? `<button type="button" class="q-reset" data-action="reset-question">重做本题</button><span class="q-hint">已记录为“已看答案”</span>`
        : `<button type="button" class="q-reveal" data-action="reveal-manual">展开参考答案</button><span class="q-hint">建议先写出分录或计算过程</span>`;
    } else {
      actions = a
        ? `<button type="button" class="q-reset" data-action="reset-question">重做本题</button><span class="q-hint">答案已记录，正确率按客观题统计</span>`
        : `<button type="button" class="q-submit" data-action="submit-answer">提交答案</button><span class="q-hint">${q.type === "multiple" ? "多选：全部选对得满分，少选得相应分值，错选不得分" : "选择后提交，立刻看解析"}</span>`;
    }

    const answerBody = isManual
      ? `<div class="manual-answer"><span class="lab">参考答案</span>${q.answerText || ""}</div><p style="margin-top:10px"><span class="lab">解析</span>${q.explain || ""}</p>${q.trap ? `<div class="trap"><b>易错</b>${q.trap}</div>` : ""}`
      : `<p><span class="lab">解析</span>${q.explain || ""}</p>${q.trap ? `<div class="trap"><b>易错</b>${q.trap}</div>` : ""}`;

    return `<article class="q-card ${a ? "answered" : ""}" id="qcard-${q.id}" data-qid="${q.id}">
      <div class="q-head">
        <span class="q-no">第 ${idx + 1} 题</span>
        <span class="q-type ${typeClass(q.type)}">${typeLabel(q.type)}</span>
        <span class="q-state ${stateClass}">${stateText}</span>
      </div>
      <p class="q-stem">${q.stem}<span class="q-mark"></span></p>
      ${isManual ? "" : `<div class="q-options" role="group" aria-label="第 ${idx + 1} 题选项">${optsHTML}</div>`}
      <div class="q-actions">${actions}</div>
      <div class="answer" id="ans-${q.id}" ${a ? "" : "hidden"}>
        <div class="answer-head"><span class="dot"></span>答案与解析 <b>${isManual ? "参考答案" : "正确答案：" + answerLabel(q)}</b></div>
        <div class="answer-body">${answerBody}</div>
      </div>
    </article>`;
  }

  function replaceQuestionCard(card, q) {
    const top = card.getBoundingClientRect().top;
    card.outerHTML = renderQuestion(q, q.qi, q.chapter);
    const fresh = document.getElementById("qcard-" + q.id);
    if (fresh) {
      const delta = fresh.getBoundingClientRect().top - top;
      if (Math.abs(delta) > 2) window.scrollBy({ top: delta, behavior: "auto" });
    }
    updateGlobalProgress();
  }

  function selectedFromCard(card) {
    return $$(".q-option.selected", card).map(o => Number(o.dataset.opt));
  }

  /* ---------- Wrongbook ---------- */
  function renderWrong() {
    const wrong = wrongQuestions().sort((a, b) => {
      const ca = allChapters.indexOf(a.chapter), cb = allChapters.indexOf(b.chapter);
      return ca - cb || a.qi - b.qi;
    });
    const s = globalStats();
    return `<div class="simple-page">
      <div class="simple-head">
        <p class="eyebrow">Error Notebook</p>
        <h1>错题本</h1>
        <p>这里只收“最近一次作答为错”的客观题。点开答案看解析，或移出错题本后重做。错题不是收藏品，订正一道就少一道。</p>
      </div>
      <div class="wrong-summary">
        <div class="ws-card"><b>${s.wrong}</b><span>待订正错题</span></div>
        <div class="ws-card"><b>${s.answered}</b><span>累计已练</span></div>
        <div class="ws-card"><b>${s.accuracy}%</b><span>客观题正确率</span></div>
        <div class="ws-card"><b>${s.read}</b><span>已标记学完</span></div>
      </div>
      ${wrong.length ? `<div class="wrong-list">${wrong.map(q => {
        const ch = q.chapter;
        return `<article class="wrong-item">
          <div class="wrong-meta"><a href="#/${ch.subjectId}/${ch.id}">${esc(ch.subject.short)} · 第${ch.num}章 ${esc(ch.title)}</a><span class="q-type ${typeClass(q.type)}">${typeLabel(q.type)}</span><span>原第 ${q.qi + 1} 题</span></div>
          <p class="wrong-stem">${q.stem}</p>
          <details class="wrong-answer">
            <summary>查看答案与解析</summary>
            <div class="answer">
              <div class="answer-head"><span class="dot"></span>答案与解析 <b>正确答案：${answerLabel(q)}</b></div>
              <div class="answer-body"><p><span class="lab">解析</span>${q.explain || ""}</p>${q.trap ? `<div class="trap"><b>易错</b>${q.trap}</div>` : ""}</div>
            </div>
          </details>
          <div class="wrong-actions">
            <a href="#/${ch.subjectId}/${ch.id}">回到本章</a>
            <button type="button" data-action="remove-wrong" data-qid="${q.id}">移出错题本</button>
          </div>
        </article>`;
      }).join("")}</div>` : `<div class="empty-state"><div class="big">✓</div><h3>暂时没有待订正错题</h3><p>去做几道练习吧；做错的题会自动出现在这里。</p><div class="wrong-empty-actions"><a class="btn primary" href="#/practice">练习实务</a><a class="btn" href="#/law">练习经济法</a></div></div>`}
      <div style="display:flex;justify-content:flex-end;margin-top:22px"><button type="button" class="q-reset" data-action="clear-progress">清空全部练习记录</button></div>
    </div>`;
  }

  /* ---------- Chart tooltip ---------- */
  let tipEl = null;
  function ensureTip() {
    if (tipEl) return tipEl;
    tipEl = document.createElement("div");
    tipEl.className = "radar-tip";
    tipEl.style.position = "fixed";
    document.body.appendChild(tipEl);
    return tipEl;
  }
  function attachChartTips(root) {
    const tip = ensureTip();
    $$("[data-tip]", root).forEach(el => {
      el.addEventListener("mouseenter", () => {
        const r = el.getBoundingClientRect();
        tip.textContent = el.dataset.tip || "";
        tip.style.left = (r.left + r.width / 2) + "px";
        tip.style.top = r.top + "px";
        tip.classList.add("show");
      });
      el.addEventListener("mouseleave", () => tip.classList.remove("show"));
    });
  }

  /* ---------- Scroll / mobile ---------- */
  function updateReadProgress() {
    const bar = $("#readProgress i");
    const route = parseRoute();
    const back = $("#backTop");
    if (back) back.hidden = window.scrollY < 420;
    if (!bar) return;
    if (route.view !== "chapter") { bar.style.width = "0%"; return; }
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? Math.min(100, Math.max(0, window.scrollY / max * 100)) : 0) + "%";
  }
  function closeMobileNav() {
    const sidebar = $("#sidebar");
    const scrim = $("#sidebarScrim");
    const btn = $("#menuBtn");
    if (!sidebar) return;
    sidebar.classList.remove("open");
    if (scrim) scrim.hidden = true;
    document.body.classList.remove("nav-open");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }
  function openMobileNav() {
    const sidebar = $("#sidebar");
    const scrim = $("#sidebarScrim");
    const btn = $("#menuBtn");
    if (!sidebar) return;
    sidebar.classList.add("open");
    if (scrim) scrim.hidden = false;
    document.body.classList.add("nav-open");
    if (btn) btn.setAttribute("aria-expanded", "true");
  }

  /* ---------- Events ---------- */
  document.addEventListener("click", (e) => {
    const opt = e.target.closest(".q-option");
    if (opt && !opt.disabled) {
      const card = opt.closest(".q-card");
      const q = questionMap.get(card.dataset.qid);
      if (!q) return;
      const multiple = q.type === "multiple";
      if (multiple) {
        opt.classList.toggle("selected");
        opt.setAttribute("aria-pressed", opt.classList.contains("selected") ? "true" : "false");
      } else {
        $$(".q-option", card).forEach(o => { o.classList.remove("selected"); o.setAttribute("aria-pressed", "false"); });
        opt.classList.add("selected");
        opt.setAttribute("aria-pressed", "true");
      }
      return;
    }

    const actionEl = e.target.closest("[data-action]");
    if (actionEl) {
      const action = actionEl.dataset.action;
      if (action === "submit-answer") {
        const card = actionEl.closest(".q-card");
        const q = questionMap.get(card.dataset.qid);
        const selected = selectedFromCard(card);
        if (!selected.length) { toast("请先选择答案"); return; }
        const correct = grade(q, selected);
        state.answers[q.id] = { selected, correct, at: Date.now() };
        saveState();
        replaceQuestionCard(card, q);
        toast(correct ? "答对了。" : "已记入错题本，看看解析里的易错点。");
        return;
      }
      if (action === "reveal-manual") {
        const card = actionEl.closest(".q-card");
        const q = questionMap.get(card.dataset.qid);
        state.answers[q.id] = { selected: [], correct: null, viewed: true, at: Date.now() };
        saveState();
        replaceQuestionCard(card, q);
        return;
      }
      if (action === "reset-question") {
        const card = actionEl.closest(".q-card");
        const q = questionMap.get(card.dataset.qid);
        delete state.answers[q.id];
        saveState();
        replaceQuestionCard(card, q);
        toast("已重置本题，可以重做。");
        return;
      }
      if (action === "complete-chapter") {
        const route = parseRoute();
        if (route.view !== "chapter") return;
        state.read[route.chapter.id] = !state.read[route.chapter.id];
        saveState();
        updateGlobalProgress();
        toast(state.read[route.chapter.id] ? "本章已标记为学完。" : "已取消“学完”标记。");
        return;
      }
      if (action === "remove-wrong") {
        const qid = actionEl.dataset.qid;
        if (state.answers[qid]) {
          delete state.answers[qid];
          saveState();
          renderRoute({ scroll: false });
          toast("已移出错题本，可回到本章重做。");
        }
        return;
      }
      if (action === "clear-progress") {
        if (window.confirm("确定清空全部练习记录和已学标记吗？此操作不可撤销。")) {
          state = { answers: {}, read: {} };
          saveState();
          renderRoute({ scroll: false });
          toast("练习记录已清空。");
        }
        return;
      }
    }

    const scrollEl = e.target.closest("[data-scroll]");
    if (scrollEl) {
      e.preventDefault();
      const target = document.getElementById(scrollEl.dataset.scroll);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (e.target.closest("#themeBtn")) { toggleTheme(); return; }
    if (e.target.closest("#printBtn")) { window.print(); return; }
    if (e.target.closest("#menuBtn")) { openMobileNav(); return; }
    if (e.target.closest("#sidebarScrim")) { closeMobileNav(); return; }
    if (e.target.closest("#backTop")) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (e.target.closest("#clearSearch")) { clearNavSearch(); return; }
    if (e.target.closest(".nav-chapters a")) { clearNavSearch(); return; }
    if (e.target.closest(".nav-subject, .nav-home, .nav-wrong")) { closeMobileNav(); return; }
  });

  document.addEventListener("input", (e) => {
    if (e.target && e.target.id === "navSearch") filterNav();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!$("#sidebarScrim")?.hidden) closeMobileNav();
      const input = $("#navSearch");
      if (input && document.activeElement === input) clearNavSearch();
    }
  });
  window.addEventListener("scroll", () => {
    const back = $("#backTop");
    if (back) back.hidden = window.scrollY < 420;
    updateReadProgress();
  }, { passive: true });
  window.addEventListener("resize", updateReadProgress);

  initTheme();
  buildNav();
  if (!location.hash) {
    // Don't force a hash; render home directly.
    renderRoute();
  } else {
    renderRoute();
  }
  updateGlobalProgress();
})();
