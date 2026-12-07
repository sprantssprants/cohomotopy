OXFORD GROCERY DEALS

Open public/index.html for the saved page. It contains a starter selection from all six stores. Pictures load over the internet. Click a metric heading to sort. Click it again to reverse. The red × remembers that product for that store in this browser. No sign-in.

LIVE REFRESH ON WINDOWS
Extract the whole ZIP first. Install Node.js 22 or newer and have Microsoft Edge or Google Chrome installed. Double-click Start.cmd. If the tab opens before the server is ready, reload it. Keep the console open while using Refresh. No npm install or account is needed.

On another machine, run node update.mjs and open http://127.0.0.1:8765/. Set DEALS_BROWSER if Chrome or Chromium is installed in a nonstandard location.

PUT IT ON YOUR WEBSITE
Run node update.mjs --once on a machine with Node and a browser. Commit the resulting public/index.html and push main to GitHub. Once Cloudflare is connected it will publish the public directory. Repeat when you want new offers. Refresh on the static website fetches the latest published page. Refresh in the local app checks the shops themselves.

COVERAGE
The updater reads the public offers pages at Waitrose, Ocado, Tesco, Morrisons, Iceland and ASDA. It samples up to 30 recognised offers per shop from the initial listing and its lazy-loaded cards. It does not log in, check out, select a delivery address or guarantee local stock. A retailer changing its page or restricting automated access can leave that shop unavailable. On a partial refresh only newly collected rows appear. If every shop fails the previous page is kept. No price history is stored.

HOW PRICES WORK
Protein per pound is pack protein multiplied by packs bought, divided by the qualifying checkout price in pounds. Protein per 100 kcal uses the protein and energy on the same label basis. Discount compares the offer total with the ordinary price for that many packs. A loyalty label means the comparison assumes you have the card.

For example, 4 for 3 on identical £3.75 packs costs £11.25 for four. The product name starts with 4x. Both displayed prices cover all four packs. A half-price offer applies to one pack. Buy one get one free requires two. The app skips ambiguous offers, mixed-selection cash bundles and meal deals. Missing nutrition is blank in the calculation and shown as a dash. Protein figures for cooked products use a stated pack fraction when available. Prices exclude delivery and small-basket charges.

TESTS
Run node test.mjs for the pricing and interface checks.

