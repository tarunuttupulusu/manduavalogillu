# Manduva Logillu: Plan to finish the online shop

This plan is based on your answers from 7 Dec 2026. It covers what still has to be built before the website can take real orders.

## Your decisions

| Topic | Decision |
|---|---|
| Payments | **Razorpay** for UPI, cards, net banking and wallets |
| Delivery charges | **Quoted after the order.** The customer pays for the products at checkout. You enter the freight in the CMS, and the CMS sends them a Razorpay payment link |
| Database | **MongoDB Atlas**, replacing `server/data/db.json` |
| Alerts | **Email to you**, **email to the customer**, **WhatsApp alerts** |
| Coupons | **Coupon manager in the CMS.** `HELLOMANDUVA` is set up as 10% off, first order only |
| GST | **GST invoices.** 18% is the default, with an override and HSN code on each product. Confirm the rates with your accountant |
| Checkout | **Guest checkout allowed.** Creating an account stays optional |
| Shopper features | **Track my order** page, **policy pages** editable in the CMS, **stock control** |
| CMS users | **Just you.** One admin account, plus a change-password screen |
| Hosting | **Not decided.** The site will run on any Node host, with deploy steps written later |

## Problems to fix first (security and correctness)

1. **The server trusts prices from the browser.** At the moment a shopper could edit a price and pay ₹1. The fix: the server recalculates every price, discount and GST from the database.
2. **Orders are marked "Paid" without any money taken.** The fix: an order becomes "Paid" only after Razorpay confirms the payment and the server checks Razorpay's signature.
3. **Demo password and default login secret.** The fix: a change-password screen in the CMS, plus `JWT_SECRET`, `ADMIN_EMAIL` and similar settings in `.env`. The seed file will no longer contain a working password in production.
4. **The admin password is hard-coded** in `initialData.js`. The fix: the first admin account is created from `.env` when the site first starts.

## Build phases

### Phase 1: Database and safe orders
- Move products, orders, users, visits, inquiries, reviews, website content and coupons to MongoDB with Mongoose. Add a one-time script that copies the current `db.json` into MongoDB.
- The server works out order totals itself from product prices.
- Stock control: a sold-out product can't be added to the cart or checked out. Stock goes down when an order is paid and comes back when an order is cancelled. The CMS dashboard shows low-stock alerts.
- CMS: a change-password screen, with admin login details set in `.env`.

### Phase 2: Razorpay payments
- Checkout creates a Razorpay order, the Razorpay popup opens, and the server confirms the payment's signature.
- A Razorpay webhook marks the order paid even if the customer closes the browser early.
- Freight: in the CMS order screen you enter the freight amount, click **Send payment link**, and Razorpay sends the customer a link. Once they pay, the order shows the freight as "Paid".
- Refunds can be started from the CMS order screen.
- Payment and freight statuses are shown on the order and in the tracking history.

### Phase 3: Coupons and GST invoices
- A **Coupons** screen in the CMS. Each coupon can have a percentage or fixed-rupee discount, a minimum order value, start and end dates, a usage limit and a first-order-only setting. Each one can be switched on or off.
- A coupon box at checkout. The server checks the code and works out the discount, and `HELLOMANDUVA` is created automatically.
- GST settings in the CMS: GSTIN, legal business name, address and default rate. Each product can have its own rate and HSN code.
- Every paid order gets a PDF tax invoice with its own invoice number. CGST + SGST are charged inside Telangana and IGST outside it. Customers download the invoice from Track Order, and you download it from the CMS.

### Phase 4: Alerts
- Email through an email-sending service (Resend, Brevo or Gmail SMTP):
  - **To you:** new orders, freight payments, showroom bookings and inquiries.
  - **To the customer:** order confirmation with the invoice, freight payment link, and a message for each status change (Dispatched with the tracking link, then Delivered).
- WhatsApp through the WhatsApp Business Cloud API (Meta):
  - **To you:** a message for each new order.
  - **To the customer:** order confirmed, freight payment link, and dispatched with the tracking link. These use Meta-approved message templates.
- The CMS can switch each alert on or off.

### Phase 5: Shopper pages
- **Track Order** page: the customer enters their order number and phone number to see the progress steps, courier and tracking link, and to pay outstanding freight or download the invoice.
- **Policy pages** for Shipping, Returns & Exchange, Refund, Terms and Privacy, all editable in the CMS. Razorpay requires these before it approves your account.
- Footer links point to the real pages instead of the Contact page.

### Phase 6: Getting ready to go live (once you pick a host)
- `npm run build` creates both the website and the CMS, and one Node server runs everything.
- Uploaded images go to cloud storage (Cloudinary), so they aren't lost when the site is redeployed.
- A `.env.example` file listing every setting, plus deploy steps for the host you choose.
- Basic SEO: a sitemap, product schema and a separate page title for each product.

## Accounts you need to create (I can't create these for you)

| Service | Used for | What to give me |
|---|---|---|
| Razorpay (KYC needed) | Payments | Test **Key ID / Secret** first (test mode), live keys later |
| MongoDB Atlas (free tier) | Database | The connection string, which you put in `.env` |
| An email-sending service (Resend or Brevo, free tier) | Emails | An API key, plus a sending address on your domain |
| Meta WhatsApp Business | WhatsApp alerts | Phone number ID, access token and approved message templates (setup can take a few days) |
| Cloudinary (free tier) | Image storage | Cloud name and API key |

Keep all of these in `.env` on your own machine or host, never in code or chat. Build and testing use **test mode** throughout.

## Order of work

Phase 1 comes first because everything else depends on the database and safe pricing. Phases 2 and 3 can go together, since payments need the final GST and discount totals. WhatsApp (Phase 4) depends on Meta approving your account, so email alerts will be built first.
