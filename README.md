# Valour — store website

The Valour fashion store website, built from the Valour design template.

## What's in this folder

| File | What it is |
| --- | --- |
| `index.html` | The page itself: every section of the store, top to bottom. |
| `css/style.css` | The look: fonts, colours, spacing, animations. |
| `js/products.js` | **The product list.** Names, prices, sizes, colours, photos. |
| `js/app.js` | How the store behaves: menu, filters, product panel, bag, category picker. |
| `images/` | Logo and product images. |

## Changing products

Open `js/products.js`. Each product is one block like this:

```js
{ id: 'g1', name: 'Alpine Shell Jacket', cat: 'gorp', gen: 'uni', type: 'jackets', price: 389000, ... }
```

Copy a block, change the values, save. The notes at the top of the file explain every field.
(An admin panel for adding products without touching code comes in a later step.)

## Seeing it on your computer

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Putting it online

The site is plain HTML, CSS and JavaScript, so any static host works. Recommended: **Vercel**
(free, keeps this repository private, and is ready for the QPay checkout later).

1. Go to vercel.com and sign in with GitHub.
2. Click **Add New → Project**, pick `valour-website`, click **Deploy**.
3. Every change pushed to this repository goes live automatically.

## Still to come

- Admin panel to add and edit products, sizes, stock and photos
- QPay checkout and order notifications
- Your own domain name
