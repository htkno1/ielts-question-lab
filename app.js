const state = { data: null, answerLimit: 120 };

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

async function load() {
  const res = await fetch("data/dataset.json");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  state.data = await res.json();
  render();
}

function unique(values) {
  return [...new Set(values.filter((v) => v !== null && v !== undefined && v !== ""))]
    .sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
}

function fillSelect(el, values, allLabel) {
  el.innerHTML = `<option value="">${esc(allLabel)}</option>` +
    values.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join("");
}

function chart(el, counts, total) {
  const max = Math.max(1, ...Object.values(counts));
  el.innerHTML = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => `
      <div class="bar-row">
        <div class="bar-label" title="${esc(label)}">${esc(label)}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${(value / max) * 100}%"></div></div>
        <div class="bar-value">${value}</div>
      </div>`).join("");
}

function renderOverview() {
  const { summary, groups, books } = state.data;
  const coverage = summary.answerCount / (summary.testCount * 80);
  $("#generatedBadge").textContent = "Cập nhật: " + new Date(summary.generatedAt || state.data.generatedAt).toLocaleDateString("vi-VN");
  $("#kpis").innerHTML = [
    [summary.bookCount, "cuốn IELTS"],
    [summary.testCount, "test được tách"],
    [summary.groupCount, "nhóm câu hỏi"],
    [summary.answerCount, "đáp án trích xuất"],
    [(coverage * 100).toFixed(0) + "%", "độ phủ đáp án (ước tính)"],
  ].map(([value, label]) => `<div class="kpi"><b>${esc(value)}</b><span>${esc(label)}</span></div>`).join("");

  const byBook = {};
  for (const b of books) byBook[`Cuốn ${b.book}`] = groups.filter((g) => g.book === b.book).length;
  chart($("#chartBooks"), byBook);
  chart($("#chartSkills"), summary.groupsBySkill);
  chart($("#chartTypes"), summary.groupsByType);
}

function setupFilters() {
  const { groups, answers } = state.data;
  fillSelect($("#qBook"), unique(groups.map((g) => g.book)), "Tất cả cuốn");
  fillSelect($("#qTest"), unique(groups.map((g) => g.test)), "Tất cả test");
  fillSelect($("#qSkill"), unique(groups.map((g) => g.skill)), "Tất cả kỹ năng");
  fillSelect($("#qType"), unique(groups.map((g) => g.type)), "Tất cả dạng");
  fillSelect($("#aBook"), unique(answers.map((a) => a.book)), "Tất cả cuốn");
  fillSelect($("#aTest"), unique(answers.map((a) => a.test)), "Tất cả test");
  fillSelect($("#aSkill"), unique(answers.map((a) => a.skill)), "Tất cả kỹ năng");
}

function filteredQuestions() {
  const book = $("#qBook").value, test = $("#qTest").value;
  const skill = $("#qSkill").value, type = $("#qType").value;
  const term = $("#qSearch").value.trim().toLowerCase();
  return state.data.groups.filter((g) =>
    (!book || g.book == book) && (!test || g.test == test) &&
    (!skill || g.skill === skill) && (!type || g.type === type) &&
    (!term || (g.text + " " + g.instruction).toLowerCase().includes(term))
  );
}

function renderQuestions() {
  const rows = filteredQuestions();
  $("#qCount").textContent = `${rows.length} nhóm câu hỏi / ${state.data.groups.length} tổng`;
  $("#qRows").innerHTML = rows.slice(0, 300).map((g, i) => {
    const found = (g.answers || []).length;
    const range = g.numberStart ? `${g.numberStart}–${g.numberEnd || g.numberStart}` : "—";
    return `<tr data-index="${state.data.groups.indexOf(g)}">
      <td>${g.book}</td><td>${g.test}</td>
      <td><span class="pill skill-${g.skill}">${esc(g.skill)}</span></td>
      <td>${esc(g.type)}</td><td>${range}</td>
      <td><span class="pill ${found ? "ok" : "zero"}">${found}</span></td>
      <td>${g.page}</td>
      <td class="link-cell">Xem →</td>
    </tr>`;
  }).join("") || `<tr><td colspan="8">Không có kết quả.</td></tr>`;
  $("#qRows").querySelectorAll("tr[data-index]").forEach((tr) => {
    tr.addEventListener("click", () => openQuestion(Number(tr.dataset.index)));
  });
}

function filteredAnswers() {
  const book = $("#aBook").value, test = $("#aTest").value, skill = $("#aSkill").value;
  const term = $("#aSearch").value.trim().toLowerCase();
  return state.data.answers.filter((a) =>
    (!book || a.book == book) && (!test || a.test == test) &&
    (!skill || a.skill === skill) && (!term || a.answer.toLowerCase().includes(term))
  );
}

function renderAnswers() {
  const rows = filteredAnswers();
  $("#aCount").textContent = `${rows.length} đáp án / ${state.data.answers.length} tổng`;
  $("#aRows").innerHTML = rows.slice(0, state.answerLimit).map((a) => `
    <tr><td>${a.book}</td><td>${a.test}</td>
      <td><span class="pill skill-${a.skill}">${esc(a.skill)}</span></td>
      <td>${esc(a.section || "—")}</td><td>${a.number}</td><td>${esc(a.answer)}</td></tr>
  `).join("") || `<tr><td colspan="6">Không có kết quả.</td></tr>`;
  $("#aMore").hidden = rows.length <= state.answerLimit;
  $("#aMore").textContent = `Xem thêm (${rows.length - state.answerLimit} còn lại)`;
}

function renderWriting() {
  const samples = state.data.writingSamples;
  $("#wCount").textContent = `${samples.length} bài Writing mẫu`;
  $("#wCards").innerHTML = samples.map((s) => `
    <div class="writing-card">
      <h3>Cuốn ${s.book} • Test ${s.test} • Task ${s.task}</h3>
      <p>${esc(s.text.slice(0, 3000))}${s.text.length > 3000 ? "\n…" : ""}</p>
    </div>`).join("") || "<p>Không có dữ liệu.</p>";
}

function openQuestion(index) {
  const g = state.data.groups[index];
  const answers = g.answers || [];
  $("#modalContent").innerHTML = `
    <h2>${esc(g.type)}</h2>
    <div class="modal-meta">Cuốn ${g.book} • Test ${g.test} • ${esc(g.skill)}${g.section ? " • " + esc(g.section) : ""} • Trang PDF ${g.page}</div>
    <div class="modal-text">${esc(g.text)}</div>
    <div class="answer-list">
      ${answers.length
        ? answers.map((a) => `<span class="answer-chip"><b>${a.number}</b>${esc(a.answer)}</span>`).join("")
        : `<span class="answer-chip">Chưa trích xuất được đáp án cho nhóm này</span>`}
    </div>`;
  $("#modal").hidden = false;
}

function render() {
  renderOverview();
  setupFilters();
  renderQuestions();
  renderAnswers();
  renderWriting();
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    $("#" + tab.dataset.tab).classList.add("active");
  });
});

["#qBook", "#qTest", "#qSkill", "#qType", "#qSearch"].forEach((sel) =>
  $(sel).addEventListener("input", renderQuestions));
["#aBook", "#aTest", "#aSkill", "#aSearch"].forEach((sel) =>
  $(sel).addEventListener("input", () => { state.answerLimit = 120; renderAnswers(); }));

$("#qReset").addEventListener("click", () => {
  ["#qBook", "#qTest", "#qSkill", "#qType", "#qSearch"].forEach((s) => { $(s).value = ""; });
  renderQuestions();
});
$("#aReset").addEventListener("click", () => {
  ["#aBook", "#aTest", "#aSkill", "#aSearch"].forEach((s) => { $(s).value = ""; });
  state.answerLimit = 120;
  renderAnswers();
});
$("#aMore").addEventListener("click", () => { state.answerLimit += 120; renderAnswers(); });
document.querySelectorAll("[data-close]").forEach((el) =>
  el.addEventListener("click", () => { $("#modal").hidden = true; }));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") $("#modal").hidden = true;
});

load().catch((err) => {
  $("#generatedBadge").textContent = "Lỗi tải dữ liệu";
  console.error(err);
});
