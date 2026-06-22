# Webring template

A tiny, dependency-free template for running your own [webring](https://en.wikipedia.org/wiki/Webring) — a loop of websites that link to each other so visitors can hop from one member to the next.

The three core files:

- **`members.json`** — the ring itself: a name, a home URL, and the list of member sites.
- **`webring.js`** — a `<webring-widget>` custom element. Members drop it on their site; it finds the current site in the list (by hostname) and renders **prev / random / next** links to its neighbours.
- **`index.html`** — the ring's home page: a member directory, join instructions, a live widget preview, and an FAQ. [See a live preview](https://emiliawil.github.io/webring-template/).

There's no build step or framework, just host the folder anywhere static.

## Use this template

1. Click **Use this template** on GitHub or copy these files into a new repo.
2. Edit the files below to make the ring yours.
3. Deploy the folder to any static host (Netlify, GitHub Pages, Cloudflare Pages, etc).

### 1. `members.json`

This is the single source of truth for the ring. Set `name` and `home`, then list your members:

```json
{
  "name": "My Webring",
  "home": "https://my-webring.example",
  "members": [{ "url": "https://example.com", "name": "Example Member" }]
}
```

- `name` — shown as the ring's label in the widget.
- `home` — where the widget's label links to (usually your deployed `index.html`).
- `members` — one `{ "url", "name" }` per site, in ring order.

### 2. `index.html`

Search for `EDIT:` comments — each marks something to change:

- the page `<title>` and meta description
- the heading and tagline
- your repo URL (Join section, FAQ, footer)
- the deployed URL used in the copy-paste snippets
- the "Who can join?" FAQ answer

The live preview uses the example member so it renders out of the box; once you've added real members and deployed, point the demo widget's `site`/snippets at your own URL.

### 3. Deploy

Upload the folder to any static host. The included **`_headers`** file sets permissive CORS (`Access-Control-Allow-Origin: *`) on `webring.js` and `members.json` so members can load them cross-origin — this is a [Netlify](https://docs.netlify.com/routing/headers/) format. On other hosts, set the same headers their own way (e.g. GitHub Pages serves them open by default).

## How members add the widget

Once the ring is deployed, members add two lines to their site, pointing at your deployed URL:

```html
<script src="https://my-webring.example/webring.js" crossorigin></script>
<webring-widget src="https://my-webring.example/members.json"></webring-widget>
```

The widget matches a member's site by `location.hostname` (`www.` is ignored). To override — e.g. for staging — set the `site` attribute:

```html
<webring-widget site="yoursite.example"></webring-widget>
```

On `localhost` the widget enters a dev mode and inserts itself into the ring so members can preview it locally.

### Layouts

Pick one with the `variant` attribute — `bar` (default), `compact`, `minimal`, or `vertical`:

```html
<webring-widget variant="compact"></webring-widget>
```

### Theming

Style the widget with CSS custom properties on the element. Anything left unset inherits the host page's text colour, so it should blend in to the user's site by default:

`--wr-fg`, `--wr-accent`, `--wr-muted`, `--wr-border`, `--wr-radius`, `--wr-font`

```html
<webring-widget
  style="--wr-accent: #26a9f0; --wr-radius: 12px"
></webring-widget>
```
