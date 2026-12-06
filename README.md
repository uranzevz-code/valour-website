# Valour — store website

A copy of the Valour store at https://valour-delta.vercel.app/ (copied 6 Dec 2026), turned into a
plain website with no server: HTML pages, one stylesheet and one script. It looks and behaves like
the original. The earlier Valour version (Gorpcore / Old Money / Street home) is saved on the
`our-version-2026-12-06` branch.

## What's in this folder

| File | What it is |
| --- | --- |
| `index.html` | Home page. |
| `products/index.html` | The store: every piece, with style, gender, size, colour, price and stock filters, sorting and pages. |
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

## Changing products

Edit `js/catalog.js`. The store grid, filters, search, bag and menu counts all read from it.
The product pages and the home page grid are saved pages, so a new product also needs its own page
in `products/` (copy an existing one).

## Seeing it on your computer

Run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Putting it online

Hosted free on **GitHub Pages** from the `main` branch:
https://uranzevz-code.github.io/valour-website/

Every change pushed to `main` goes live about a minute later.
