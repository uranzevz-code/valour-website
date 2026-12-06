# Valour — store website

A copy of the Valour store at https://valour-delta.vercel.app/ (copied 6 Dec 2026), turned into a
plain website with no server: HTML pages, one stylesheet and one script. It looks and behaves like
the original. The earlier Valour version (Gorpcore / Old Money / Street home) is saved on the
`our-version-2026-12-06` branch.

## What's in this folder

| File | What it is |
| --- | --- |
| `index.html` | Home page. |
| `products/index.html` | The store: category or collection → Men / Women → clothing type, plus size, colour, price and stock filters, sorting and pages. |
| `products/<name>.html` | One page per product (14 pages). |
| `search.html` | Search results. |
| `login.html`, `register.html`, `forgot-password.html` | Account pages (look only, see below). |
| `css/valour.css` | The original site's styles. `css/copy.css` is for our own additions. |
| `js/catalog.js` | **The product list**: names, prices, colours, photos, sizes and stock for every piece, plus the styles. |
| `js/site.js` | How the store behaves: header, menu, search, bag, filters, colours, sizes, quick add, FAQ. |
| `images/`, `fonts/` | Logo, product drawings, product photos and fonts. |

## What works and what doesn't

Works: menu, search, colour switching, quick add, the bag (kept on the visitor's device), the store
filters, sorting and pages, product pages (colours, sizes, add to bag, buy now), FAQ, recently viewed.

Needs a server, so it doesn't work in this copy: signing in and creating an account, the wishlist
(hearts send you to sign in, like on the original), promo codes and checkout.

## Home page

Top to bottom: the three category sections (Gorpcore, Old Money, Street) → Featured row →
a short welcome note in Mongolian → one swipe row per category with a View all tile → About → FAQ.

- Category photos: `images/home/gorpcore.jpg`, `old-money.jpg`, `street.jpg`. Replace a file with the
  same name to change it.
- Featured pieces: `window.VALOUR_FEATURED` at the bottom of `js/catalog.js` (product names as in
  the page address, in display order).
- Category rows fill themselves from each product's category.

## Store structure

```
VALOUR
├── Gorpcore / Old Money / Streetwear   → Men / Women → clothing types
├── New Arrivals    products with "isNew": true
├── Best Sellers    the list window.VALOUR_BEST_SELLERS
├── Shop all        everything
└── Sale            products whose "compareAtPriceMnt" is above the price
```

- The clothing types for each category and gender are in `window.VALOUR_TYPES` at the end of
  `js/catalog.js`, in the order they are shown. Rename, add or reorder them there.
- The menu works one step at a time: tap a category, pick Men or Women, then a type. Every type
  shows how many pieces it has; empty ones are greyed out but still open (they say new pieces are
  on the way). The Men / Women choice is remembered on the visitor's device.
- The store page shows the same steps as tabs, and the breadcrumb (Home / Store / Category / Men /
  Type) always leads back up. Store addresses look like
  `products/index.html?style=gorpcore&gender=women&type=jackets-outerwear` or
  `products/index.html?collection=sale`.

## Changing products

Edit `js/catalog.js`. The home rows, store, filters, search, bag and menu all read from it.
Each product's `style` puts it in a category (`gorpcore`, `old-money` or `street`) and its `type`
puts it in one of that category's clothing types, written exactly as in `VALOUR_TYPES`. A piece for
both men and women can have a different type for each, e.g.
`"type": { "men": "Shirts & Knitwear", "women": "Knitwear & Cardigans" }`.
Product pages are saved pages, so a new product also needs its own page in `products/`
(copy an existing one).

## Seeing it on your computer

Run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Putting it online

Hosted free on **GitHub Pages** from the `main` branch:
https://uranzevz-code.github.io/valour-website/

Every change pushed to `main` goes live about a minute later.
