/*
 * Webring widget
 * --------------
 * It reads the member list, finds the current site (by hostname, or the
 * `site` attribute), and renders prev / random / next links pointing directly
 * at the neighbouring sites.
 *
 * Pick a layout with the `variant` attribute:
 *   bar (default) · compact · minimal · vertical
 * The ring label and link come from `name` / `home` in members.json; the
 * `home` attribute on the element overrides the link if you need to.
 *
 * Can be themed with CSS custom properties on the element:
 *   --wr-fg, --wr-accent, --wr-muted, --wr-border, --wr-radius, --wr-font
 * Leaving them unset inherits the host page's text colour.
 */
class WebringNav extends HTMLElement {
  // Allow injecting the list directly (tests/SSR); otherwise it fetches `src`.
  set members(list) {
    this._members = list;
    this._render();
  }
  get members() {
    return this._members;
  }

  static get observedAttributes() {
    return ["site", "variant"];
  }

  attributeChangedCallback() {
    if (this._members) this._render();
  }

  async connectedCallback() {
    if (!this.shadowRoot) this._build();
    if (this._members) return this._render();

    const src = this.getAttribute("src");
    if (!src) return this._state("not configured");
    try {
      const res = await fetch(src, { cache: "default" });
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      this._members = data.members;
      this._ring = { name: data.name, home: data.home };
      this._render();
    } catch {
      this._state("ring offline"); // never throws into the host page
    }
  }

  _build() {
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>
        :host {
          display: block;
          --_fg: var(--wr-fg, currentColor);
          --_accent: var(--wr-accent, var(--_fg));
          --_muted: var(--wr-muted, #888);
          --_border: var(--wr-border, color-mix(in srgb, currentColor 22%, transparent));
        }
        nav {
          display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
          font: 500 13px/1.4 var(--wr-font, ui-monospace, "SFMono-Regular", Menlo, monospace);
          color: var(--_fg);
          border: 1px solid var(--_border);
          border-radius: var(--wr-radius, 10px);
          padding: 8px 12px;
        }
        .name { color: var(--_muted); letter-spacing: .04em; white-space: nowrap; }
        .links { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
        .sep { color: var(--_muted); }
        a {
          color: var(--_fg); text-decoration: none;
          padding: 3px 7px; border-radius: 6px; white-space: nowrap;
          transition: background .12s, color .12s;
        }
        a:hover, a:focus-visible { background: var(--_accent); color: #fff; outline: none; }
        a:focus-visible { box-shadow: 0 0 0 2px var(--_accent); }
        .arrow { color: var(--_accent); }
        .msg { color: var(--_muted); font-size: 12px; }

        /* variants */
        nav.bar { justify-content: space-between; }
        nav.compact { display: inline-flex; gap: 6px; padding: 6px 10px; }
        nav.minimal {
          display: inline-flex; border: none; border-radius: 0;
          padding: 0; gap: 8px;
        }
        nav.vertical {
          flex-direction: column; align-items: center;
          gap: 8px; text-align: center;
        }
        nav.vertical .links { flex-direction: row; align-items: center; }
      </style>
      <nav part="nav"></nav>`;
    this._nav = root.querySelector("nav");
  }

  _isDev() {
    const h = location.hostname;
    return (
      h === "localhost" ||
      h === "127.0.0.1" ||
      h === "[::1]" ||
      h.endsWith(".localhost")
    );
  }

  _state(msg) {
    if (this._nav) {
      this._nav.className = "";
      this._nav.innerHTML = `<span class="msg">webring · ${msg}</span>`;
    }
  }

  _render() {
    if (!this._nav || !Array.isArray(this._members)) return;

    const host = (s) => {
      try {
        return new URL(s.startsWith("http") ? s : "https://" + s).hostname
          .replace(/^www\./, "")
          .toLowerCase();
      } catch {
        return s.replace(/^www\./, "").toLowerCase();
      }
    };

    const me = host(this.getAttribute("site") || location.hostname);
    let list = this._members;
    let i = list.findIndex((m) => host(m.url) === me);

    // Dev mode
    if (i === -1 && this._isDev()) {
      list = [...list, { url: location.origin, name: "localhost (dev)" }];
      i = list.length - 1;
    }
    if (i === -1) return this._state("this site isn’t in the ring yet");

    const n = list.length;
    const prev = list[(i - 1 + n) % n];
    const next = list[(i + 1) % n];
    let rnd = list[Math.floor(Math.random() * n)];
    if (n > 1)
      while (host(rnd.url) === me) rnd = list[Math.floor(Math.random() * n)];

    const esc = (s) =>
      String(s).replace(
        /[&<>"]/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
      );
    const link = (m, label) =>
      `<a href="${esc(m.url)}" rel="external" title="${esc(m.name || host(m.url))}">${label}</a>`;

    const ringName = (this._ring && this._ring.name) || "webring";
    const home = esc(
      this.getAttribute("home") ||
        (this._ring && this._ring.home) ||
        location.origin,
    );
    const name = `<a class="name" href="${home}" rel="external" title="${esc(ringName)}">${esc(ringName)}</a>`;
    const sep = `<span class="sep">·</span>`;
    const group = (...links) => `<span class="links">${links.join("")}</span>`;
    const layouts = {
      bar: () =>
        name +
        group(
          link(prev, `<span class="arrow">←</span> prev`),
          link(rnd, `random`),
          link(next, `next <span class="arrow">→</span>`),
        ),
      compact: () =>
        link(prev, `<span class="arrow">←</span>`) +
        link(rnd, `↻`) +
        link(next, `<span class="arrow">→</span>`),
      minimal: () =>
        link(prev, `prev`) +
        sep +
        link(rnd, `random`) +
        sep +
        link(next, `next`),
      vertical: () =>
        name +
        group(
          link(prev, `<span class="arrow">←</span> prev`),
          link(rnd, `↻ random`),
          link(next, `next <span class="arrow">→</span>`),
        ),
    };

    const variant = this.getAttribute("variant") || "bar";
    const build = layouts[variant] || layouts.bar;
    this._nav.className = layouts[variant] ? variant : "bar";
    this._nav.innerHTML = build();
  }
}

customElements.define("webring-widget", WebringNav);
