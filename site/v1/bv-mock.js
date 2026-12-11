/* bv-mock.js: deterministic demo data for the Bona Vulpes UI page templates. Not part of the kit core; vendor it only while you prototype.
 * The same seed gives the same data on every load (and in CI). Every dataset is plain JSON, so swapping to real data is one line:
 *   const people = await bvMock.get("people");           // demo
 *   const people = await (await fetch("/api/people")).json();   // real: same shape
 * Datasets: people, transactions, series, tasks, recipes, history. Text: bvMock.t(key), bvMock.apply(root) fills [data-i18n]. Languages: en, pt (?lang=pt or <html lang>). */
(() => {
  const NOW = "2026-12-11T12:00:00Z"; // fixed "today" so renders never drift
  const DAY = 864e5;
  const rng = (seed) => { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const r = rng(20261211);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const ago = (days, hours = 0) => new Date(Date.parse(NOW) - days * DAY - hours * 36e5).toISOString();
  const fold = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

  const NAMES = ["Rita Oliveira", "João Mendes", "Ana Silva", "Marta Costa", "Rui Costa", "Inês Pereira", "Tiago Santos", "Beatriz Almeida", "Miguel Ferreira", "Carolina Ramos", "Duarte Lopes", "Sofia Marques", "Emma Clarke", "Oliver Hughes", "Grace Patel", "Jack Turner", "Lily Evans", "Harry Walker"];
  const ROLES = ["owner", "admin", "member", "member", "member", "viewer"];
  const people = NAMES.map((name, i) => ({
    id: `u${i + 1}`, name, initials: name.split(" ").map((w) => w[0]).join(""), email: `${fold(name).replace(/ /g, ".")}@example.com`,
    role: i === 0 ? "owner" : i === 1 ? "admin" : pick(ROLES), joined: ago(20 + Math.floor(r() * 600)), score: Math.floor(r() * 900) + 50,
  }));

  const LABELS = ["Subscription", "Top-up", "Order", "Gift card", "Season pass", "Donation", "Workshop"];
  const STATUS = ["paid", "paid", "paid", "paid", "pending", "pending", "failed", "refunded"];
  const transactions = Array.from({ length: 32 }, (_, i) => ({
    id: `t${1000 + i}`, date: ago(Math.floor(i * 0.9), Math.floor(r() * 12)), person: pick(people).id, label: pick(LABELS),
    amount: Math.round((r() * 140 + 4) * 100) / 100, status: pick(STATUS),
  })).sort((a, b) => b.date.localeCompare(a.date));

  // 12 weekly points per series: a base, a drift, a little noise (integers, so data-values stay short)
  const line = (base, drift, noise) => Array.from({ length: 12 }, (_, i) => Math.max(0, Math.round(base + drift * i + (r() - 0.5) * noise)));
  const series = { revenue: line(30, 2.4, 6), orders: line(120, 3, 18), errors: line(4, -0.2, 2), players: line(900, 14, 90) };

  const TASKS = ["Fix lobby timeout", "Translate onboarding", "New avatar set", "Rate limit the API", "Dark mode review", "Export to CSV", "Sound for win screen", "Speed up the first load", "Weekly digest email", "Fix the pager on phones", "Ask Rita for photos", "Archive old rooms"];
  const LANES = ["todo", "doing", "review", "done"];
  const tasks = TASKS.map((title, i) => ({ id: `k${i + 1}`, title, status: LANES[[0, 0, 1, 1, 1, 2, 2, 3, 3, 0, 1, 3][i]], person: pick(people).id, tag: pick(["bug", "feature", "chore"]), due: ago(-1 - Math.floor(r() * 12)) }));

  const RECIPES = [["Caldo verde", "soups", 40, 4], ["Arroz doce", "sweets", 55, 8], ["Bacalhau à Brás", "mains", 45, 4], ["Pão de ló", "sweets", 50, 10], ["Sopa de legumes", "soups", 30, 6], ["Francesinha", "mains", 60, 2]];
  const recipes = RECIPES.map(([title, course, minutes, serves], i) => ({ id: `r${i + 1}`, title, course, minutes, serves, owner: people[i].id, status: ["published", "published", "review", "draft", "published", "draft"][i], updated: ago(i * 3 + 1) }));

  const VERBS = ["created", "edited", "commented", "published"];
  const history = recipes.map((rec) => ({ record: rec.id, events: Array.from({ length: 5 }, (_, i) => ({ id: `${rec.id}e${i}`, person: pick(people).id, what: i === 4 ? "created" : pick(VERBS.slice(1)), at: ago(i * 2 + 1 + (rec.id === "r1" ? 0 : 1), Math.floor(r() * 8)) })) }));

  const STR = {
    en: {
      app: "Foxbook", nav_dashboard: "Dashboard", nav_table: "People", nav_board: "Board", nav_form: "New recipe", nav_detail: "Recipe", nav_states: "States", theme: "Theme", menu: "Main", demo: "Demo",
      new_payment: "New payment", live: "Live",
      role_owner: "Owner", role_admin: "Admin", role_member: "Member", role_viewer: "Viewer",
      st_paid: "Paid", st_pending: "Pending", st_failed: "Failed", st_refunded: "Refunded",
      lane_todo: "To do", lane_doing: "Doing", lane_review: "In review", lane_done: "Done", tag_bug: "Bug", tag_feature: "Feature", tag_chore: "Chore", due: "Due",
      course_soups: "Soups", course_sweets: "Sweets", course_mains: "Mains", rs_published: "Published", rs_draft: "Draft", rs_review: "In review",
      headline_down: "Revenue is down {pct}% on last week, and {n} payments need attention.", same: "Same as last week", selected: "selected", none: "No matching rows", prev: "Previous", next: "Next", clear: "Clear",
      headline: "Revenue is up {pct}% on last week, and {n} payments need attention.", attention: "Needs attention", none_attention: "Nothing needs attention.",
      k_revenue: "Revenue", k_orders: "Orders", k_errors: "Error rate", k_players: "Players online", k_week: "last 12 weeks", more: "{pct}% more than last week", fewer: "{pct}% fewer than last week", retry: "Retry", review: "Review",
      col_name: "Name", col_role: "Role", col_joined: "Joined", col_score: "Score", col_email: "Email", filter: "Filter people", export: "Export", remove: "Remove", add_person: "Add person", n_selected: "{n} selected", of_total: "{n} people",
      board_title: "Board", add_task: "Add task", empty_lane: "Nothing here yet.",
      d_title: "Recipe", facts: "Facts", fact_course: "Course", fact_time: "Time", fact_serves: "Serves", fact_owner: "Owner", fact_updated: "Updated", min: "{n} min",
      tab_overview: "Overview", tab_history: "History", tab_notes: "Notes", edit: "Edit recipe", back: "Back", method: "Simmer the potatoes, blend, add shredded kale and slices of chouriço. Finish with olive oil.", notes: "Great with corn bread. Keeps three days in the fridge.",
      ev_created: "created this recipe", ev_edited: "edited the recipe", ev_commented: "commented", ev_published: "published the recipe",
      f_title: "New recipe", f_name: "Title", f_email: "Contact email", f_serves: "Servings", f_terms: "I agree to the terms", f_save: "Save recipe", f_saved: "Saved.", f_saved_problems: "Saved with {n} problems.", f_problem: "There is a problem", f_continue: "Continue with {n} problems?", f_name_missing: "Give the recipe a title.", f_email_bad: "Enter a full email, like rita@example.com.", f_terms_missing: "Accept the terms to continue.",
      s_title: "States", s_loading: "Loading", s_empty: "Empty", s_error: "Error", s_noaccess: "No access", s_readonly: "Read-only",
      s_content: "Four states", s_buttons: "Buttons", s_status: "Status words", s_fields: "Fields", s_feedback: "Feedback", s_cues: "Honest-data cues",
    },
    pt: {
      app: "Foxbook", nav_dashboard: "Painel", nav_table: "Pessoas", nav_board: "Quadro", nav_form: "Nova receita", nav_detail: "Receita", nav_states: "Estados", theme: "Tema", menu: "Principal", demo: "Demo",
      new_payment: "Novo pagamento", live: "Em direto",
      role_owner: "Dono", role_admin: "Admin", role_member: "Membro", role_viewer: "Leitor",
      st_paid: "Pago", st_pending: "Pendente", st_failed: "Falhou", st_refunded: "Reembolsado",
      lane_todo: "Por fazer", lane_doing: "A fazer", lane_review: "Em revisão", lane_done: "Feito", tag_bug: "Erro", tag_feature: "Funcionalidade", tag_chore: "Tarefa", due: "Prazo",
      course_soups: "Sopas", course_sweets: "Doces", course_mains: "Pratos", rs_published: "Publicada", rs_draft: "Rascunho", rs_review: "Em revisão",
      headline_down: "A receita desceu {pct}% face à semana passada, e {n} pagamentos precisam de atenção.", same: "Igual à semana passada", selected: "selecionadas", none: "Nenhuma linha corresponde", prev: "Anterior", next: "Seguinte", clear: "Limpar",
      headline: "A receita subiu {pct}% face à semana passada, e {n} pagamentos precisam de atenção.", attention: "Precisa de atenção", none_attention: "Nada precisa de atenção.",
      k_revenue: "Receita", k_orders: "Encomendas", k_errors: "Taxa de erros", k_players: "Jogadores online", k_week: "últimas 12 semanas", more: "{pct}% mais do que na semana passada", fewer: "{pct}% menos do que na semana passada", retry: "Tentar de novo", review: "Ver",
      col_name: "Nome", col_role: "Função", col_joined: "Entrada", col_score: "Pontos", col_email: "Email", filter: "Filtrar pessoas", export: "Exportar", remove: "Remover", add_person: "Adicionar pessoa", n_selected: "{n} selecionadas", of_total: "{n} pessoas",
      board_title: "Quadro", add_task: "Adicionar tarefa", empty_lane: "Ainda nada aqui.",
      d_title: "Receita", facts: "Dados", fact_course: "Tipo", fact_time: "Tempo", fact_serves: "Doses", fact_owner: "Autor", fact_updated: "Atualizada", min: "{n} min",
      tab_overview: "Resumo", tab_history: "Histórico", tab_notes: "Notas", edit: "Editar receita", back: "Voltar", method: "Coza as batatas, triture, junte a couve às tiras e rodelas de chouriço. Termine com azeite.", notes: "Fica ótimo com broa. Dura três dias no frigorífico.",
      ev_created: "criou esta receita", ev_edited: "editou a receita", ev_commented: "comentou", ev_published: "publicou a receita",
      f_title: "Nova receita", f_name: "Título", f_email: "Email de contacto", f_serves: "Doses", f_terms: "Aceito os termos", f_save: "Guardar receita", f_saved: "Guardado.", f_saved_problems: "Guardado com {n} problemas.", f_problem: "Há um problema", f_continue: "Continuar com {n} problemas?", f_name_missing: "Dê um título à receita.", f_email_bad: "Escreva um email completo, como rita@exemplo.pt.", f_terms_missing: "Aceite os termos para continuar.",
      s_title: "Estados", s_loading: "A carregar", s_empty: "Vazio", s_error: "Erro", s_noaccess: "Sem acesso", s_readonly: "Só de leitura",
      s_content: "Quatro estados", s_buttons: "Botões", s_status: "Estados em palavras", s_fields: "Campos", s_feedback: "Avisos", s_cues: "Sinais de dados",
    },
  };

  const lang = () => { const q = new URLSearchParams(location.search).get("lang"); const l = (q || document.documentElement.lang || "en").slice(0, 2); return STR[l] ? l : "en"; };
  const t = (key, vars = {}) => (STR[lang()][key] ?? STR.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  const apply = (root = document) => {
    for (const el of root.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
    for (const el of root.querySelectorAll("[data-i18n-aria]")) el.setAttribute("aria-label", t(el.dataset.i18nAria));
    document.documentElement.lang = lang();
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const DATA = { people, transactions, series, tasks, recipes, history };
  // get(name): a promise of a fresh copy, like fetch().then(r => r.json()) would give
  const get = (name) => Promise.resolve(structuredClone(DATA[name]));
  window.bvMock = { now: NOW, get, t, apply, esc, lang, person: (id) => people.find((p) => p.id === id) };
})();
