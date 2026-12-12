// Minimal markdown -> kit HTML for the Guides pages: headings, paragraphs, bullet/numbered lists (wrapped lines allowed), fenced code, inline code/bold/links. Nothing else is supported on purpose.
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
  .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');

export const mdToHtml = (src) => {
  const out = [];
  let open = false;
  const close = () => { if (open) { out.push("</section>"); open = false; } };
  const lines = src.replace(/\r/g, "").split("\n");
  let list = null; // { tag, items: [] }
  let para = [];
  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para = []; } };
  const flushList = () => { if (list) { out.push(`<${list.tag} class="bv-list">${list.items.map((i) => `<li class="bv-list__item"><span class="bv-list__main">${inline(i.join(" "))}</span></li>`).join("")}</${list.tag}>`); list = null; } };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const head = /^(#{1,3})\s+(.*)$/.exec(l);
    const item = /^(?:(\d+)\.|[-*])\s+(.*)$/.exec(l);
    if (/^```/.test(l)) {
      flushPara(); flushList();
      const code = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++) code.push(lines[i]);
      out.push(`<pre tabindex="0"><code>${esc(code.join("\n"))}</code></pre>`);
    } else if (head) {
      flushPara(); flushList();
      if (head[1].length === 1) continue; // the page head carries the title
      close();
      const id = head[2].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      out.push(head[1].length === 2 ? `<section class="bv-stack" id="${id}">\n<h2 class="bv-section-title">${inline(head[2])}</h2>` : `<h3>${inline(head[2])}</h3>`);
      if (head[1].length === 2) open = true;
    } else if (item) {
      flushPara();
      const tag = item[1] ? "ol" : "ul";
      if (list && list.tag !== tag) flushList();
      list ??= { tag, items: [] };
      list.items.push([item[2]]);
    } else if (/^\s+\S/.test(l) && list) {
      list.items.at(-1).push(l.trim());
    } else if (!l.trim()) {
      flushPara(); flushList();
    } else {
      flushList(); para.push(l.trim());
    }
  }
  flushPara(); flushList(); close();
  return out.join("\n");
};
