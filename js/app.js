// ניתוב לפי כתובת: #/  ,  #/s/10  ,  #/s/10/4  ,  #/s/10/4/games  ,  #/search/<מילים>

const app = document.getElementById("app");
const searchInput = document.getElementById("search-input");
let MATERIALS = [];

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else if (value !== "" && value != null) node.setAttribute(key, value);
  }
  for (const child of children) {
    if (child == null) continue;
    node.append(child instanceof Node ? child : document.createTextNode(child));
  }
  return node;
}

function findSection(id) { return SECTIONS.find(s => s.id === id); }
function findLevel(section, id) { return section && section.levels.find(l => l.id === id); }

function countMaterials(sectionId, levelId) {
  // סופרים קבצים שונים, כך שקובץ שמופיע בשתי הקבצות נספר פעם אחת
  return new Set(MATERIALS.filter(m => m.grade === sectionId && (levelId === undefined || m.level === levelId)).map(m => m.file)).size;
}

function countLabel(n) {
  if (n === 0) return "אין עדיין חומרים";
  if (n === 1) return "חומר אחד";
  return `${n} חומרים`;
}

function breadcrumbs(...items) {
  const nav = el("nav", { class: "breadcrumbs" });
  items.forEach((item, i) => {
    if (i > 0) nav.append(el("span", { class: "sep" }, "‹"));
    nav.append(item.href ? el("a", { href: item.href }, item.label) : el("span", {}, item.label));
  });
  return nav;
}

function materialItem(m, withPlace, withTopic) {
  const isExternal = /^https?:/.test(m.file);
  const section = findSection(m.grade);
  const level = findLevel(section, m.level);
  const domain = DOMAINS.find(d => d.id === m.domain);
  return el("li", {},
    el("span", { class: `tag tag-${m.type}` }, TYPE_LABELS[m.type] || "חומר"),
    el("a", { href: m.file, target: "_blank", rel: isExternal ? "noopener noreferrer" : "" }, m.title),
    m.source === "external" ? el("span", { class: "tag tag-other-source" }, "ממקור אחר") : null,
    withPlace && section
      ? el("a", { class: "place", href: `#/s/${section.id}/${m.level}` }, [section.short, (m.levels || [m.level]).map(id => (findLevel(section, id) || {}).name).filter(Boolean).join(", "), domain && domain.name, m.topic].filter(Boolean).join(" · "))
      : withTopic && m.topic ? el("span", { class: "place" }, [domain && domain.name, m.topic].filter(Boolean).join(" · ")) : null
  );
}

function renderHome() {
  const grid = el("div", { class: "card-grid" });
  for (const section of SECTIONS) {
    grid.append(
      el("a", { class: "card", href: `#/s/${section.id}` },
        el("h2", {}, section.name),
        el("p", { class: "muted" }, section.levels.map(l => l.name).join(" · ")),
        el("p", { class: "muted small" }, countLabel(countMaterials(section.id)))
      )
    );
  }
  app.replaceChildren(
    el("section", { class: "hero" },
      el("h1", {}, "חומרי לימוד במתמטיקה"),
      el("p", {}, "סיכומים, דפי עבודה ומבחנים לכיתות ז׳–י״ב, לפי רמת לימוד, ולצידם פריסת תוכנית הלימודים של משרד החינוך.")
    ),
    grid,
    el("section", { class: "hero" },
      el("a", { class: "card", href: "prompts.html" },
        el("h2", {}, "פרומפטים מוכנים למורים"),
        el("p", { class: "muted" }, "בקשות מוכנות להעתקה ל-Claude ולכל בינה מלאכותית")
      )
    )
  );
}

function renderSection(section) {
  const grid = el("div", { class: "card-grid" });
  for (const level of section.levels) {
    grid.append(
      el("a", { class: `card level-${level.id}`, href: `#/s/${section.id}/${level.id}` },
        el("h2", {}, level.name),
        el("p", { class: "muted" }, countLabel(countMaterials(section.id, level.id)))
      )
    );
  }
  const paced = section.levels.filter(l => PACING[`${section.id}/${l.id}`]);
  let overview = null;
  if (paced.length) {
    const start = today();
    overview = el("section", { class: "pace" },
      el("h2", {}, "התוכנית לשבועיים הקרובים", el("span", { class: "muted" }, ` · ${dateRange(start, new Date(start.getTime() + 13 * DAY))}`)),
      el("div", { class: "pace-levels" }, ...paced.map(l =>
        el("div", { class: `pace-level level-${l.id}` },
          el("h3", {}, el("a", { href: `#/s/${section.id}/${l.id}` }, l.name)),
          nextTwoWeeks(`${section.id}/${l.id}`, true)
        )
      ))
    );
  }
  // עבודות קיץ של כל הכיתה, כל קובץ פעם אחת
  const seen = new Set();
  const summer = MATERIALS.filter(m => m.grade === section.id && m.type === "summer" && !seen.has(m.file) && seen.add(m.file))
    .map(m => ({ ...m, levels: MATERIALS.filter(o => o.file === m.file && o.grade === m.grade).map(o => o.level) }));
  app.replaceChildren(
    breadcrumbs({ label: "ראשי", href: "#/" }, { label: section.name }),
    el("h1", {}, section.name),
    el("p", {}, "בחרו:"),
    grid,
    overview || "",
    el("section", { class: "topic rubric rubric-summer summer-grade" },
      el("h2", {}, "עבודות קיץ"),
      summer.length
        ? el("ul", { class: "material-list" }, ...summer.map(m => materialItem(m, true)))
        : el("p", { class: "muted" }, "עדיין אין עבודות קיץ.")
    )
  );
}

const MONTH_NAMES = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const DAY = 24 * 60 * 60 * 1000;

// לבדיקה אפשר לקבוע תאריך בכתובת: ?date=2026-11-25
function today() {
  const forced = new URLSearchParams(location.search).get("date");
  const d = forced ? new Date(forced + "T00:00:00") : new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDate(d) { return `${d.getDate()}.${d.getMonth() + 1}`; }
function parseDate(s) { return new Date(s + "T00:00:00"); }
function dateRange(a, b) { return `${formatDate(a)} עד ${formatDate(b)}`; }

// החודשים (בשנת הלימודים) שנוגעים בחלון של השבועיים הקרובים
function upcomingMonths(start, end) {
  const result = [];
  for (let d = new Date(start.getFullYear(), start.getMonth(), 1); d <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const from = d < start ? start : d;
    const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    result.push({ month: d.getMonth() + 1, from, to: monthEnd > end ? end : monthEnd });
  }
  return result;
}

// הטקסטים של הפריסה (כולל תוספת עמ"ט) בשבועיים הקרובים
function currentPacingTexts(key) {
  const p = PACING[key];
  if (!p) return [];
  const start = today();
  const end = new Date(start.getTime() + 13 * DAY);
  const texts = [];
  for (const m of upcomingMonths(start, end)) {
    const data = p.months[m.month];
    if (data) data.items.forEach(([, topics]) => texts.push(topics));
    if (p.extra && p.extra[m.month]) texts.push(p.extra[m.month]);
  }
  return texts;
}

function topicKeywords(topic) {
  if (TOPIC_KEYWORDS[topic]) return TOPIC_KEYWORDS[topic];
  return topic.split(/[,:;]/).map(t => t.trim().replace(/^ו/, "")).filter(t => t.length > 2);
}

function currentMaterials(key, all) {
  const text = currentPacingTexts(key).join(" ") + " ";
  if (!text.trim()) return null;
  // עבודות קיץ לא מוצגות לפי הפריסה
  return all.filter(m => m.type !== "summer" && m.topic && topicKeywords(m.topic).some(k => text.includes(k)));
}

function currentMaterialsBlock(key, all) {
  const list = currentMaterials(key, all);
  if (list === null) return null;
  const byTopic = new Map();
  for (const m of list) {
    if (!byTopic.has(m.topic)) byTopic.set(m.topic, []);
    byTopic.get(m.topic).push(m);
  }
  return el("section", { class: "now-materials" },
    el("h2", {}, "חומרים לפי הפריסה הנוכחית"),
    list.length === 0
      ? el("p", { class: "muted" }, "עדיין אין חומרים בנושאים של השבועיים הקרובים.")
      : el("div", {}, ...[...byTopic].map(([topic, items]) =>
          el("div", { class: "now-topic" },
            el("h3", {}, topic),
            el("ul", { class: "material-list" }, ...items.map(m => materialItem(m, false)))
          )
        ))
  );
}

// חטיבה עליונה: הנושאים של החודש הנוכחי לפי סדר המשרד, מחולקים שווה בין ספטמבר למאי
const HS_MONTHS = [9, 10, 11, 12, 1, 2, 3, 4, 5];

function hsTopicsForMonth(list, month) {
  const i = HS_MONTHS.indexOf(month);
  if (i < 0) return [];
  const n = list.length;
  return list.filter((_, k) => {
    const from = Math.floor(k * HS_MONTHS.length / n);
    const to = Math.max(from, Math.floor((k + 1) * HS_MONTHS.length / n) - 1);
    return i >= from && i <= to;
  });
}

function hsMonthBlock(section, level) {
  const seq = HS_SEQUENCE[`${section.id}/${level.id}`];
  if (!seq) return null;
  const month = today().getMonth() + 1;
  const source = HS_SOURCE[level.id];
  let body;
  if (month === 6) {
    body = [el("p", {}, "יוני: חזרות והשלמות לקראת סוף השנה והבגרות.")];
  } else if (month === 7 || month === 8) {
    body = [el("p", { class: "muted" }, "חופשת הקיץ.")];
  } else {
    body = [el("div", { class: "hs-columns" }, ...DOMAINS.map(d =>
      el("div", {},
        el("h3", {}, d.name),
        el("ul", {}, ...hsTopicsForMonth(seq[d.id], month).map(t => el("li", {}, t)))
      )
    ))];
  }
  return el("section", { class: "pace" },
    el("h2", {}, `הפריסה של חודש ${MONTH_NAMES[month - 1]}`),
    ...body,
    el("p", { class: "sources" },
      "משרד החינוך לא פרסם לתשפ״ז פריסה חודשית לחטיבה העליונה. הנושאים כאן לפי הסדר המומלץ ב",
      el("a", { href: source.url, target: "_blank", rel: "noopener noreferrer" }, source.label),
      ", והחלוקה לחודשים היא הערכה."
    )
  );
}

// "12-15" → "12-15 ש׳"; ערך שכבר כולל יחידה (למשל "2 ש״ש") מוצג כמו שהוא
function hoursLabel(hours) {
  return /ש/.test(String(hours)) ? String(hours) : `${hours} ש׳`;
}

function nextTwoWeeks(key, compact) {
  const p = PACING[key];
  if (!p) return null;
  const start = today();
  const end = new Date(start.getTime() + 13 * DAY);
  const months = upcomingMonths(start, end).filter(m => p.months[m.month]);

  const body = [];
  if (months.length === 0) {
    body.push(el("p", { class: "muted" }, "חופשת הקיץ. הפריסה של שנת הלימודים הבאה תתפרסם לקראת ספטמבר."));
  }
  for (const m of months) {
    const data = p.months[m.month];
    const block = el("div", { class: "pace-month" },
      months.length > 1 || !compact
        ? el("h4", {}, `${MONTH_NAMES[m.month - 1]} (${dateRange(m.from, m.to)})`, data.hours ? el("span", { class: "muted" }, ` · ${data.hours} שעות בחודש`) : null)
        : null,
      el("ul", {}, ...data.items.map(([domain, topics, hours]) =>
        el("li", {}, el("b", {}, domain + ": "), topics, hours ? el("span", { class: "muted" }, ` (${hoursLabel(hours)})`) : null)
      ))
    );
    if (p.extra && p.extra[m.month]) {
      block.querySelector("ul").append(el("li", { class: "extra" }, el("b", {}, "תוספת עמ״ט: "), p.extra[m.month]));
    }
    body.push(block);
  }

  const due = (p.assessments || []).filter(a => parseDate(a.from) <= end && parseDate(a.to) >= start);
  for (const a of due) {
    body.push(el("p", { class: "assessment" },
      el("b", {}, `📝 ${a.name}: `), `${dateRange(parseDate(a.from), parseDate(a.to))}`,
      a.details ? el("span", {}, ` · ${a.details}`) : null
    ));
  }

  if (p.source && !compact) body.push(el("p", { class: "sources" }, p.source));

  return el("section", { class: compact ? "pace pace-compact" : "pace" },
    el(compact ? "h3" : "h2", {}, compact ? "" : "התוכנית לשבועיים הקרובים", compact ? "" : el("span", { class: "muted" }, ` · ${dateRange(start, end)}`)),
    ...body
  );
}

function pacingTable(key) {
  const p = PACING[key];
  if (!p) return null;
  const order = [9, 10, 11, 12, 1, 2, 3, 4, 5, 6];
  const current = today().getMonth() + 1;
  const rows = order.filter(m => p.months[m]).map(m => {
    const data = p.months[m];
    return el("tr", { class: m === current ? "current" : "" },
      el("th", {}, MONTH_NAMES[m - 1], data.hours ? el("div", { class: "muted small" }, `${data.hours} ש׳`) : null),
      el("td", {},
        ...data.items.map(([domain, topics, hours]) => el("div", {}, el("b", {}, domain + ": "), topics, hours ? el("span", { class: "muted" }, ` (${hoursLabel(hours)})`) : null)),
        p.extra && p.extra[m] ? el("div", { class: "extra" }, el("b", {}, "תוספת עמ״ט: "), p.extra[m]) : null
      )
    );
  });
  const assess = (p.assessments || []).map(a =>
    el("li", {}, el("b", {}, a.name + ": "), `${dateRange(parseDate(a.from), parseDate(a.to))}`, a.details ? ` · ${a.details}` : "")
  );
  return el("details", { class: "curriculum" },
    el("summary", {}, "הפריסה החודשית לכל השנה"),
    el("table", { class: "pace-table" }, el("tbody", {}, ...rows)),
    assess.length ? el("div", {}, el("h3", {}, "משימות הערכה ומבחנים"), el("ul", {}, ...assess)) : null
  );
}

function curriculumBlock(key) {
  const c = CURRICULUM[key];
  if (!c) return null;
  const units = el("div", { class: "units" });
  for (const unit of c.units) {
    units.append(el("div", { class: "unit" },
      el("h3", {}, unit.name),
      el("ol", {}, ...unit.topics.map(t => el("li", {}, t)))
    ));
  }
  const sources = el("p", { class: "sources" }, "מקור: ");
  c.sources.forEach((s, i) => {
    if (i > 0) sources.append(" · ");
    sources.append(el("a", { href: s.url, target: "_blank", rel: "noopener noreferrer" }, s.label));
  });
  return el("details", { class: "curriculum" },
    el("summary", {}, "תוכנית הלימודים – משרד החינוך, תשפ״ז"),
    c.note ? el("p", { class: "note" }, c.note) : null,
    units,
    sources
  );
}

function topicSections(items, headingTag) {
  const byTopic = new Map();
  for (const m of items) {
    const topic = m.topic || "כללי";
    if (!byTopic.has(topic)) byTopic.set(topic, []);
    byTopic.get(topic).push(m);
  }
  return [...byTopic].map(([topic, list]) =>
    el("section", { class: "topic" },
      el(headingTag, {}, topic),
      el("ul", { class: "material-list" }, ...list.map(m => materialItem(m, false)))
    )
  );
}

const ASSESSMENT_TYPES = [
  { type: "quiz", title: "בחנים" },
  { type: "exam", title: "מבחנים" },
  { type: "summer", title: "עבודות קיץ" },
];

function assessmentRubrics(all) {
  return el("div", { class: "rubrics" }, ...ASSESSMENT_TYPES.map(({ type, title }) => {
    const list = all.filter(m => m.type === type);
    return el("section", { class: `topic rubric rubric-${type}` },
      el("h2", {}, title),
      list.length
        ? el("ul", { class: "material-list" }, ...list.map(m => materialItem(m, false, true)))
        : el("p", { class: "muted" }, `עדיין אין ${title}.`)
    );
  }));
}

// לשוניות בדף של כל כיתה/רמה: חומרי לימוד, מצגות, משחקים, מבחנים ובחנים
// חומרים ממקורות אחרים (source: "external") מוצגים רק בלשונית נפרדת משלהם
const own = m => m.source !== "external";
// הם מוסתרים מהמבקרים. בכתובת עם ?all (לפני ה-#) רואים גם אותם.
const SHOW_ALL = new URLSearchParams(location.search).has("all");
const LEVEL_TABS = [
  { id: "", title: "חומרי לימוד", icon: "📚", test: m => own(m) && !["presentation", "game", "quiz", "exam", "summer"].includes(m.type) },
  { id: "presentations", title: "מצגות", icon: "🖥️", test: m => own(m) && m.type === "presentation" },
  { id: "games", title: "משחקים", icon: "🎲", test: m => own(m) && m.type === "game" },
  { id: "tests", title: "מבחנים ובחנים", icon: "📝", test: m => own(m) && ["quiz", "exam", "summer"].includes(m.type) },
  ...(SHOW_ALL ? [{ id: "other", title: "ממקורות אחרים", icon: "📂", test: m => !own(m) }] : []),
];

function groupedContent(level, items, emptyText) {
  const content = [];
  if (items.length === 0) {
    content.push(el("p", { class: "empty" }, emptyText));
  } else if (level.domains) {
    // חלוקה לפי תחום (אלגברה / גיאומטריה), ובכל תחום לפי נושא
    const groups = level.domains.map(id => DOMAINS.find(d => d.id === id));
    const other = items.filter(m => !level.domains.includes(m.domain));
    if (other.length) groups.push({ id: null, name: "נוספים" });
    for (const domain of groups) {
      const list = domain.id ? items.filter(m => m.domain === domain.id) : other;
      if (!list.length) continue;
      content.push(el("div", { class: "domain" },
        el("h2", { class: "domain-title" }, domain.name),
        ...topicSections(list, "h3")
      ));
    }
  } else {
    content.push(...topicSections(items, "h2"));
  }
  return content;
}

function renderLevel(section, level, tabId = "") {
  const key = `${section.id}/${level.id}`;
  const all = MATERIALS.filter(m => m.grade === section.id && m.level === level.id);
  const tab = LEVEL_TABS.find(t => t.id === tabId) || LEVEL_TABS[0];
  const base = `#/s/${section.id}/${level.id}`;

  const tabs = el("nav", { class: "level-tabs" }, ...LEVEL_TABS.map(t => {
    const n = new Set(all.filter(t.test).map(m => m.file)).size;
    return el("a", { href: t.id ? `${base}/${t.id}` : base, class: t === tab ? "active" : "" },
      `${t.icon} ${t.title}`, el("span", { class: "count" }, String(n)));
  }));

  const list = all.filter(tab.test);
  let content;
  if (tab.id === "tests") content = [assessmentRubrics(all.filter(own))];
  else if (tab.id === "other") content = [
    el("p", { class: "other-source-note" }, "החומרים בלשונית הזו נאספו ממקורות אחרים ואינם פרי עבודתי. כל הזכויות שמורות לבעליהם."),
    ...groupedContent(level, list, "אין חומרים ממקורות אחרים ברמה הזו."),
  ];
  else if (tab.id === "presentations") content = groupedContent(level, list, "עדיין אין מצגות. בקרוב!");
  else if (tab.id === "games") content = groupedContent(level, list, "עדיין אין משחקים. בקרוב!");
  else content = groupedContent(level, list, "עדיין אין חומרים לרמה הזו. בקרוב!");

  app.replaceChildren(
    breadcrumbs(
      { label: "ראשי", href: "#/" },
      { label: section.name, href: `#/s/${section.id}` },
      tab.id ? { label: level.name, href: base } : { label: level.name },
      ...(tab.id ? [{ label: tab.title }] : [])
    ),
    el("h1", {}, `${section.name} · ${level.name}`),
    ...(tab.id ? [] : [
      nextTwoWeeks(key, false) || hsMonthBlock(section, level) || "",
      currentMaterialsBlock(key, all) || "",
      pacingTable(key) || "",
      curriculumBlock(key) || "",
    ]),
    tabs,
    ...content
  );
}

function normalize(text) {
  return (text || "").toLowerCase().replace(/["'׳״]/g, "");
}

function renderSearch(query) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const results = MATERIALS.filter(m => {
    const section = findSection(m.grade);
    const level = findLevel(section, m.level);
    const domain = DOMAINS.find(d => d.id === m.domain);
    const haystack = normalize([m.title, m.topic, TYPE_LABELS[m.type], section && section.name, section && section.short, level && level.name, domain && domain.name].join(" "));
    return words.every(w => haystack.includes(w));
  });

  // קובץ שמשויך לכמה רמות (למשל הקבצה א וגם ב) מוצג פעם אחת
  const byFile = new Map();
  for (const m of results) {
    if (byFile.has(m.file)) byFile.get(m.file).levels.push(m.level);
    else byFile.set(m.file, { ...m, levels: [m.level] });
  }
  const unique = [...byFile.values()];

  app.replaceChildren(
    breadcrumbs({ label: "ראשי", href: "#/" }, { label: "חיפוש" }),
    el("h1", {}, `תוצאות חיפוש: ${query}`),
    unique.length === 0
      ? el("p", { class: "empty" }, "לא נמצאו חומרים. נסו מילה אחרת, למשל שם נושא או כיתה.")
      : el("section", { class: "topic" },
          el("p", { class: "muted" }, countLabel(unique.length)),
          el("ul", { class: "material-list" }, ...unique.map(m => materialItem(m, true)))
        )
  );
}

function renderNav(activeId) {
  const nav = document.getElementById("grade-nav");
  nav.replaceChildren(
    ...SECTIONS.map(s => el("a", { href: `#/s/${s.id}`, class: s.id === activeId ? "active" : "" }, s.short))
  );
}

function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);

  if (parts[0] === "search") {
    const query = parts.slice(1).join("/");
    searchInput.value = query;
    renderNav(null);
    renderSearch(query);
  } else {
    const section = parts[0] === "s" ? findSection(parts[1]) : null;
    const level = findLevel(section, parts[2]);
    renderNav(section ? section.id : null);
    if (section && level) renderLevel(section, level, parts[3] || "");
    else if (section) renderSection(section);
    else renderHome();
  }
  window.scrollTo(0, 0);
}

document.getElementById("search-form").addEventListener("submit", e => {
  e.preventDefault();
  const q = searchInput.value.trim();
  if (q) location.hash = `#/search/${encodeURIComponent(q)}`;
});

window.addEventListener("hashchange", route);

fetch("data/materials.json", { cache: "no-cache" })
  .then(r => r.json())
  .then(data => { MATERIALS = SHOW_ALL ? data : data.filter(own); })
  .catch(() => { MATERIALS = []; })
  .finally(route);
