// Printable GST tax invoice (HTML). Customers open it from the order page and use
// "Download PDF" (the browser's Save as PDF), which keeps the ₹ symbol and Indian fonts intact.
const store = require('../data/store');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function twoDigits(n) {
  return n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`;
}
function threeDigits(n) {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${ONES[h]} Hundred` : '', r ? twoDigits(r) : ''].filter(Boolean).join(' ');
}
// Indian numbering: crore, lakh, thousand
function rupeesInWords(amount) {
  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  if (!rupees && !paise) return 'Zero Rupees Only';
  const parts = [];
  let n = rupees;
  const crore = Math.floor(n / 1e7); n %= 1e7;
  const lakh = Math.floor(n / 1e5); n %= 1e5;
  const thousand = Math.floor(n / 1e3); n %= 1e3;
  if (crore) parts.push(`${threeDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (n) parts.push(threeDigits(n));
  let words = parts.length ? `${parts.join(' ')} Rupees` : '';
  if (paise) words += `${words ? ' and ' : ''}${twoDigits(paise)} Paise`;
  return `${words} Only`;
}

function renderInvoice(order) {
  const { business } = store.getSettings();
  const c = order.customer || {};
  const inter = order.gst && order.gst.type === 'IGST';
  const lines = [...order.items];

  // Delivery charge, once paid, is added to the invoice as a service line (GST inclusive, default rate).
  const f = order.freight || {};
  if (f.status === 'Paid' && Number(f.amount) > 0) {
    const rate = Number(store.getSettings().tax.defaultGstRate) || 0;
    const taxable = round2(f.amount / (1 + rate / 100));
    lines.push({ name: 'Delivery & handling charges', hsnCode: '996511', quantity: 1, price: f.amount, discount: 0, gstRate: rate, taxableValue: taxable, gstAmount: round2(f.amount - taxable), netAmount: Number(f.amount) });
  }

  const totalTaxable = round2(lines.reduce((s, l) => s + (l.taxableValue || 0), 0));
  const totalGst = round2(lines.reduce((s, l) => s + (l.gstAmount || 0), 0));
  const grand = round2(lines.reduce((s, l) => s + (l.netAmount || 0), 0));

  const rows = lines.map((l, i) => {
    const half = round2((l.gstAmount || 0) / 2);
    const taxCells = inter
      ? `<td>${l.gstRate}%</td><td class="r">${money(l.gstAmount)}</td>`
      : `<td>${l.gstRate / 2}%</td><td class="r">${money(half)}</td><td>${l.gstRate / 2}%</td><td class="r">${money(round2(l.gstAmount - half))}</td>`;
    return `<tr><td>${i + 1}</td><td>${esc(l.name)}${l.sku ? `<div class="m">SKU ${esc(l.sku)}</div>` : ''}</td><td>${esc(l.hsnCode || '—')}</td>
      <td class="r">${l.quantity}</td><td class="r">${money(l.price * l.quantity)}</td><td class="r">${l.discount ? money(l.discount) : '—'}</td>
      <td class="r">${money(l.taxableValue)}</td>${taxCells}<td class="r">${money(l.netAmount)}</td></tr>`;
  }).join('');

  const taxHead = inter ? '<th>IGST</th><th class="r">Amount</th>' : '<th>CGST</th><th class="r">Amount</th><th>SGST</th><th class="r">Amount</th>';
  const paid = order.paymentStatus === 'Paid' ? 'Paid online' : order.paymentStatus === 'Refunded' ? 'Refunded' : `Payment: ${esc(order.paymentStatus)} (${esc(order.paymentMethod)})`;

  return `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${esc(order.invoiceNumber)}</title>
<style>
  body{font-family:Arial,Helvetica,sans-serif;color:#222;margin:0;background:#f4f1ec}
  .page{max-width:900px;margin:24px auto;background:#fff;padding:36px;box-shadow:0 2px 12px rgba(0,0,0,.08)}
  h1{font-size:20px;margin:0;letter-spacing:.06em}
  .top{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #241b14;padding-bottom:14px;margin-bottom:16px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:16px;font-size:13px}
  .box{border:1px solid #ddd;padding:10px 12px;border-radius:4px}
  .label{font-size:11px;text-transform:uppercase;color:#777;letter-spacing:.05em;margin-bottom:4px}
  table{width:100%;border-collapse:collapse;font-size:12px}
  th,td{border:1px solid #ddd;padding:6px;text-align:left;vertical-align:top}
  th{background:#f6f3ee}
  .r{text-align:right}.m{color:#777;font-size:11px}
  .totals{margin-left:auto;width:340px;margin-top:12px;font-size:13px}
  .totals div{display:flex;justify-content:space-between;padding:4px 0}
  .grand{border-top:2px solid #222;font-weight:bold;font-size:15px}
  .foot{margin-top:28px;display:flex;justify-content:space-between;font-size:12px;color:#555}
  .actions{max-width:900px;margin:16px auto 0;text-align:right}
  .actions button{background:#8f6c4a;color:#fff;border:0;padding:10px 18px;border-radius:6px;font-weight:bold;cursor:pointer}
  @media print{body{background:#fff}.page{box-shadow:none;margin:0;padding:0}.actions{display:none}}
</style></head><body>
<div class="actions"><button onclick="window.print()">Download PDF / Print</button></div>
<div class="page">
  <div class="top">
    <div><h1>${esc(business.legalName)}</h1><div style="font-size:13px;margin-top:6px">${esc(business.address)}<br>${esc(business.phone)} · ${esc(business.email)}<br>
      ${business.gstin ? `<b>GSTIN:</b> ${esc(business.gstin)}` : '<span style="color:#b94a48">GSTIN not set (add it in CMS › Settings)</span>'} · State: ${esc(business.state)} (${esc(business.stateCode)})</div></div>
    <div style="text-align:right"><h1>TAX INVOICE</h1><div style="font-size:13px;margin-top:6px">
      <b>Invoice no:</b> ${esc(order.invoiceNumber)}<br><b>Date:</b> ${new Date(order.invoiceDate || order.createdAt).toLocaleDateString('en-IN')}<br>
      <b>Order:</b> ${esc(order.id)}<br>${paid}</div></div>
  </div>
  <div class="grid">
    <div class="box"><div class="label">Billed / shipped to</div><b>${esc(c.name)}</b><br>${esc(c.address)}<br>${esc([c.city, c.state, c.postalCode].filter(Boolean).join(', '))}<br>${esc(c.phone)}${c.email ? ' · ' + esc(c.email) : ''}${c.gstin ? `<br><b>GSTIN:</b> ${esc(c.gstin)}` : ''}</div>
    <div class="box"><div class="label">Place of supply</div>${esc(c.state || business.state)}<br><span class="m">${inter ? 'Inter-state supply — IGST' : 'Intra-state supply — CGST + SGST'}</span>${order.coupon ? `<div class="label" style="margin-top:8px">Coupon</div>${esc(order.coupon.code)}` : ''}</div>
  </div>
  <table>
    <thead><tr><th>#</th><th>Description</th><th>HSN/SAC</th><th class="r">Qty</th><th class="r">Amount</th><th class="r">Discount</th><th class="r">Taxable value</th>${taxHead}<th class="r">Total</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="totals">
    <div><span>Taxable value</span><span>₹${money(totalTaxable)}</span></div>
    ${inter ? `<div><span>IGST</span><span>₹${money(totalGst)}</span></div>` : `<div><span>CGST</span><span>₹${money(round2(totalGst / 2))}</span></div><div><span>SGST</span><span>₹${money(round2(totalGst - round2(totalGst / 2)))}</span></div>`}
    <div class="grand"><span>Invoice total</span><span>₹${money(grand)}</span></div>
  </div>
  <p style="font-size:12px;margin-top:10px"><b>Amount in words:</b> ${rupeesInWords(grand)}</p>
  <div class="foot"><div>Prices are inclusive of GST.<br>This is a computer-generated invoice.</div><div style="text-align:right">For ${esc(business.legalName)}<br><br><br>Authorised signatory</div></div>
</div></body></html>`;
}

module.exports = { renderInvoice, rupeesInWords };
