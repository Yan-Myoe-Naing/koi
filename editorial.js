const $ = (sel) => document.querySelector(sel);
const esc = (text) => String(text ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

function projectHref(project, user) {
  if (project.page) return { href: project.page, external: false };
  if (project.link_label === "View case study" && project.link) return { href: project.link, external: false };
  if (project.link) return { href: project.link, external: /^https?:/i.test(project.link) };
  if (project.repo) return { href: `https://github.com/${user}/${project.repo}`, external: true };
  return { href: `https://github.com/${user}`, external: true };
}

let projects = [];
let active = "";

function renderFind(categories) {
  const tags = ["All", ...categories];
  const box = $("#find");
  box.innerHTML = tags.map((tag, index) => `
    <button type="button" data-tag="${esc(index ? tag : "")}" class="${index ? "" : "is-on"}" aria-pressed="${index ? "false" : "true"}">
      <b>${index + 1}</b>
      <span aria-hidden="true"></span>
      <em>${esc(tag)}.</em>
    </button>`).join("");
  box.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    active = button.dataset.tag || "";
    box.querySelectorAll("button").forEach((item) => {
      const on = item === button;
      item.classList.toggle("is-on", on);
      item.setAttribute("aria-pressed", on ? "true" : "false");
    });
    renderWork();
    document.getElementById("work")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function renderWork() {
  const shown = active
    ? projects.filter((project) => (project.categories || []).includes(active) || (project.tags || []).includes(active))
    : projects;
  const count = $("#workCount");
  if (count) count.textContent = shown.length === projects.length ? `${projects.length} projects` : `${shown.length} of ${projects.length}`;
  const list = $("#workList");
  list.innerHTML = shown.length
    ? shown.map((project, index) => {
        const link = projectHref(project, project._user);
        const external = link.external ? ' target="_blank" rel="noopener"' : "";
        const meta = [project.year, (project.categories || [])[0]].filter(Boolean).join(" · ");
        return `<li id="project-${esc(project.slug || "")}">
          <a href="${esc(link.href)}"${external}>
            <span class="index__num">${String(index + 1).padStart(2, "0")}</span>
            <span class="index__title">${esc(project.title)}</span>
            <span class="index__meta">${esc(meta)}</span>
          </a>
        </li>`;
      }).join("")
    : `<li class="empty">No projects in this category yet.</li>`;
}

function revealHash() {
  const id = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (!id) return;
  const target = document.getElementById(id)
    || document.getElementById(id.replace(/^work-/, "project-"));
  if (target) target.scrollIntoView({ block: "start" });
}

function stampDate() {
  const label = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, " ");
  const pretty = label.replace(/^(\d{2}) (\w{3}) (\d{4})$/, "$1 $2, $3");
  const cover = $("#coverDate");
  if (cover) cover.textContent = pretty;
  document.querySelectorAll(".today").forEach((node) => { node.textContent = pretty; });
  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
}

async function init() {
  stampDate();
  let config = { profile: { github_user: "Yan-Myoe-Naing" }, settings: {}, projects: [] };
  try {
    const response = await fetch("projects.json", { cache: "no-cache" });
    if (response.ok) config = await response.json();
  } catch (err) {
    console.warn("Could not load projects.json", err);
  }
  const user = config.profile?.github_user || "Yan-Myoe-Naing";
  projects = (config.projects || []).map((project) => ({
    ...project,
    _user: user
  }));
  const categories = (config.settings?.filter_categories || []).filter((category) =>
    projects.some((project) => (project.categories || []).includes(category))
  );
  renderFind(categories);
  renderWork();
  revealHash();
  window.addEventListener("hashchange", revealHash);
}

init();
