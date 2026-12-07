OXFORD GROCERY DEALS

public/index.html is the complete static site. It includes a dated snapshot of the catalogue, searches all published products and displays 48 matches at a time. Store filters, column headings, the sort menu and page controls work locally. The × hides one product from one store on that browser. Expand Shop coverage to see which stores could be checked. Images load from retailers.

REFRESH THE CATALOGUE

Use Node.js 22.15 or newer and a current Edge or Chrome. Run node update.mjs --once to fetch public supermarket listings, refresh the embedded snapshot and leave it ready to publish. If your Node installation needs the operating system's trusted certificates, use node --use-system-ca update.mjs --once. Commit and push the refreshed public/index.html to main for the connected Cloudflare Worker to deploy. There is no scheduled refresh.

On Windows, Start.cmd starts the local updater at http://127.0.0.1:8765/. The local Refresh button fetches offers from shops. On the public website, Refresh reloads the latest published snapshot. Set DEALS_BROWSER if Edge or Chrome is installed in a nonstandard location.

SOURCES AND LIMITS

The collector follows public promotion category and pagination links from Waitrose, Ocado, Morrisons and Iceland. It also reads the Tesco and ASDA public offer pages in a browser, following scrolling and available next-page controls. There is no fixed product cap. Products are deduplicated by store and product identifier. Retailers may limit their public catalogues, require a delivery location or refuse access. Public listings are not a guarantee of local stock. The site reports partial and unavailable sources. When a shop cannot be refreshed, only previously collected offers with a known, unexpired end date can be retained. No login, checkout or access-control bypass is used.

DEAL TERMS AND NUTRITION

A struck-through price is a retailer-supplied comparison for the same quantity. For an identical-pack X-for-Y deal the site shows the qualifying total. Mixed baskets and other conditional offers retain the retailer's wording and individual shelf price when a qualifying total cannot be established. Percentage savings and protein per pound are omitted when the required inputs are unavailable. The protein figures use comparable labelled quantities. An unambiguous whole-pack or fractional-pack figure is preferred for cooked products. Prices exclude delivery.

TESTS

node test.mjs checks pricing, deduplication, feed data and nutrition calculations. node test-ui.mjs checks real browser layout at four widths plus search, pagination, sorting, store selection and hiding.

