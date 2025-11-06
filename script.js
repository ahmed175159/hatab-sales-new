/* script.js — ALSHROUK SALES */
const tbody = document.querySelector("#invoiceTable tbody");
const addRowBtn = document.getElementById("addRow");
const clearAllBtn = document.getElementById("clearAll");
const saveLocalBtn = document.getElementById("saveLocal");
const loadInvoiceBtn = document.getElementById("loadInvoice"); // زر تعديل الفاتورة
const downloadPDFBtn = document.getElementById("downloadPDF");
const downloadCSVBtn = document.getElementById("downloadCSV");
const downloadJSONBtn = document.getElementById("downloadJSON");
const shareBtn = document.getElementById("shareBtn");

const totalEl = document.getElementById("total");
const dateEl = document.getElementById("invoiceDate");
const ownerNameEl = document.getElementById("ownerName");
const receivedAmountEl = document.getElementById("receivedAmount");
const receivedDisplay = document.getElementById("receivedDisplay");
const remainingEl = document.getElementById("remaining");
const paymentsTbody = document.querySelector("#paymentsTable tbody");
const addPaymentBtn = document.getElementById("addPaymentBtn");
const notesEl = document.getElementById("notes");
const toast = document.getElementById("toast");

/* ---------- Toast ---------- */
function showToast(text, time = 2200) {
  toast.textContent = text;
  toast.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.add("hidden"), time);
}

/* ---------- Helpers ---------- */
function parseNum(v) {
  return parseFloat(v) || 0;
}
function animateNumber(el, from, to, dur = 500) {
  const start = performance.now();
  const diff = to - from;
  function step(now) {
    const t = Math.min(1, (now - start) / dur);
    el.textContent = (from + diff * t).toFixed(2);
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ---------- Rows ---------- */
function createRow(data = {}) {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td class="index">0</td>
    <td><input type="date" value="${data.date || dateEl.value || ""}"></td>
    <td><input type="text" value="${(data.name || "").replace(
      /"/g,
      ""
    )}" /></td>
    <td><input type="number" min="0" step="0.01" value="${
      data.qty || ""
    }" /></td>
    <td>
      <select>
        <option value="كجم" ${
          data.unit === "كجم" ? "selected" : ""
        }>كجم</option>
        <option value="لتر" ${
          data.unit === "لتر" ? "selected" : ""
        }>لتر</option>
        <option value="قطعة" ${
          data.unit === "قطعة" ? "selected" : ""
        }>قطعة</option>
      </select>
    </td>
    <td><input type="number" min="0" step="0.01" value="${
      data.price || ""
    }" /></td>
    <td><input type="number" min="0" step="0.01" value="${
      data.discount || ""
    }" /></td>
    <td class="line">0.00</td>
    <td class="no-print"><button class="del">❌</button></td>
  `;
  tbody.appendChild(tr);
  bindRow(tr);
  updateLine(tr);
  updateIndexes();
  return tr;
}

function bindRow(tr) {
  const inputs = tr.querySelectorAll("input, select");
  inputs.forEach((inp, idx) => {
    inp.addEventListener("input", () => updateLine(tr));
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const all = Array.from(tr.querySelectorAll("input,select"));
        if (all[idx + 1]) all[idx + 1].focus();
        else {
          createRow();
          setTimeout(
            () =>
              tbody.lastElementChild
                .querySelectorAll("input,select")[0]
                .focus(),
            30
          );
        }
      }
    });
  });
  tr.querySelector(".del").addEventListener("click", () => {
    tr.remove();
    updateIndexes();
    updateTotal();
  });
}

function updateLine(tr) {
  const inputs = tr.querySelectorAll("input,select");
  const qty = parseNum(inputs[2].value);
  const price = parseNum(inputs[4].value);
  const discount = parseNum(inputs[5].value);
  tr.querySelector(".line").textContent = (qty * price - discount).toFixed(2);
  updateTotal();
}

function updateIndexes() {
  tbody
    .querySelectorAll("tr")
    .forEach((tr, i) => (tr.querySelector(".index").textContent = i + 1));
}

/* ---------- Totals ---------- */
function updateTotal() {
  let total = 0;
  tbody
    .querySelectorAll(".line")
    .forEach((td) => (total += parseNum(td.textContent)));
  animateNumber(totalEl, parseNum(totalEl.textContent || 0), total);

  let paymentsSum = 0;
  paymentsTbody.querySelectorAll("tr").forEach((tr) => {
    paymentsSum += parseNum(tr.querySelector("input[type=number]").value);
  });
  const manual = parseNum(receivedAmountEl.value);
  const received = manual + paymentsSum;
  animateNumber(
    receivedDisplay,
    parseNum(receivedDisplay.textContent || 0),
    received
  );
  animateNumber(
    remainingEl,
    parseNum(remainingEl.textContent || 0),
    Math.max(total - received, 0)
  );
}

/* ---------- Payments ---------- */
function addPayment(date = "", amount = "") {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="date" value="${date}"></td>
    <td><input type="number" min="0" step="0.01" value="${amount}"></td>
    <td class="no-print"><button class="delPayment">❌</button></td>
  `;
  paymentsTbody.appendChild(tr);
  tr.querySelectorAll("input").forEach((i) =>
    i.addEventListener("input", updateTotal)
  );
  tr.querySelector(".delPayment").addEventListener("click", () => {
    tr.remove();
    updateTotal();
  });
  updateTotal();
}

/* ---------- Buttons ---------- */
addRowBtn.addEventListener("click", () => createRow());
addPaymentBtn.addEventListener("click", () => addPayment());

clearAllBtn.addEventListener("click", () => {
  if (!confirm("هل تريد مسح كل الصفوف والدفعات؟")) return;
  tbody.innerHTML = "";
  paymentsTbody.innerHTML = "";
  createRow();
  updateTotal();
  showToast("تم المسح");
});

/* Save locally */
saveLocalBtn.addEventListener("click", () => {
  const owner = ownerNameEl.value.trim();
  if (!owner) return alert("من فضلك ادخل اسم صاحب الفاتورة أولاً");
  const key = `invoice_${owner}`;
  const invoice = collectInvoice();
  if (localStorage.getItem(key) && !confirm("يوجد فاتورة بنفس الاسم. استبدال؟"))
    return;
  localStorage.setItem(key, JSON.stringify(invoice));
  showToast("تم الحفظ محلياً");
});

/* Load invoice */
loadInvoiceBtn.addEventListener("click", () => {
  const owner = prompt("ادخل اسم صاحب الفاتورة المراد تعديلها:", "");
  if (!owner) return;
  const key = `invoice_${owner}`;
  const data = localStorage.getItem(key);
  if (!data) {
    alert("لا توجد فاتورة بهذا الاسم");
    return;
  }
  const invoice = JSON.parse(data);
  tbody.innerHTML = "";
  paymentsTbody.innerHTML = "";
  invoice.rows.forEach((r) => createRow(r));
  invoice.payments.forEach((p) => addPayment(p.date, p.amount));
  ownerNameEl.value = invoice.owner || "";
  dateEl.value = invoice.date || "";
  receivedAmountEl.value = invoice.received || "";
  notesEl.value = invoice.notes || "";
  updateTotal();
  showToast("تم تحميل الفاتورة للتعديل");
});

/* Download PDF */
downloadPDFBtn.addEventListener("click", () => {
  const owner = ownerNameEl.value.trim();
  if (!owner) {
    alert("يجب إدخال اسم صاحب الفاتورة قبل تنزيل PDF");
    return;
  }
  const element = document.getElementById("invoiceArea");
  const opt = {
    margin: 0.5,
    filename: `${owner.replace(/\s+/g, "_")}.pdf`,
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: "in", format: "a4", orientation: "portrait" },
  };
  if (typeof html2pdf !== "undefined") html2pdf().set(opt).from(element).save();
  else window.print();
});

/* Download CSV */
downloadCSVBtn.addEventListener("click", () => {
  const owner = ownerNameEl.value.trim() || "invoice";
  const rows = Array.from(tbody.querySelectorAll("tr")).map((tr, i) => {
    const inputs = tr.querySelectorAll("input,select");
    return [
      i + 1,
      inputs[0].value,
      inputs[1].value,
      inputs[2].value,
      inputs[3].value,
      inputs[4].value,
      inputs[5].value,
      tr.querySelector(".line").textContent,
    ];
  });
  let csv = "رقم,تاريخ,اسم الصنف,الكمية,الوحدة,سعر الوحدة,الخصم,الإجمالي\n";
  rows.forEach((r) => (csv += r.map((v) => `"${v || ""}"`).join(",") + "\n"));
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `فاتورة_${owner}.csv`;
  link.click();
  showToast("تم تنزيل CSV");
});

/* Download JSON */
downloadJSONBtn.addEventListener("click", () => {
  const owner = ownerNameEl.value.trim() || "invoice";
  const invoice = collectInvoice();
  const blob = new Blob([JSON.stringify(invoice, null, 2)], {
    type: "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `فاتورة_${owner}.json`;
  link.click();
  showToast("تم تنزيل JSON");
});

/* Share (Web Share API) */
shareBtn.addEventListener("click", async () => {
  const invoice = collectInvoice();
  const owner = invoice.owner || "فاتورة";
  const filename = `فاتورة_${owner}.json`;
  const jsonBlob = new Blob([JSON.stringify(invoice, null, 2)], {
    type: "application/json",
  });
  try {
    if (
      navigator.canShare &&
      navigator.canShare({ files: [new File([jsonBlob], filename)] })
    ) {
      await navigator.share({
        files: [new File([jsonBlob], filename)],
        title: filename,
        text: "فاتورة من ALSHROUK SALES",
      });
      showToast("تمت المشاركة");
      return;
    }
  } catch (e) {
    console.warn("share files failed", e);
  }
  const summary = makeSummaryText(invoice);
  try {
    if (navigator.share) {
      await navigator.share({ title: filename, text: summary });
      showToast("تمت المشاركة");
      return;
    }
  } catch (e) {
    console.warn("share text failed", e);
  }
  const previewHtml = generatePreviewHtml(invoice);
  const blob = new Blob([previewHtml], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank");
  try {
    await navigator.clipboard.writeText(
      summary + "\n\n(افتح نافذة المعاينة للحفظ)"
    );
    showToast("تم نسخ ملخص الفاتورة");
  } catch (e) {
    showToast("تم فتح نافذة المعاينة - انسخ الملخص يدوياً");
  }
});

/* Helpers: Summary and Preview */
function makeSummaryText(inv) {
  let txt = `فاتورة: ${inv.owner || ""}\nالتاريخ: ${
    inv.date || ""
  }\nالمجموع: ${inv.total.toFixed(2)}\nالتحصيل: ${
    inv.received || 0
  }\nالباقي: ${(inv.total - inv.received).toFixed(2)}\n\nتفاصيل:\n`;
  inv.rows.forEach(
    (r, i) =>
      (txt += `${i + 1}. ${r.name || ""} — ${r.qty || 0} ${r.unit || ""} — ${
        r.line
      }\n`)
  );
  return txt;
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function generatePreviewHtml(inv) {
  const rowsHtml = (inv.rows || [])
    .map(
      (r, i) =>
        `<tr><td style="padding:6px;border-bottom:1px solid #eee">${
          i + 1
        }</td><td style="padding:6px;border-bottom:1px solid #eee">${
          r.date || ""
        }</td><td style="padding:6px;border-bottom:1px solid #eee">${escapeHtml(
          r.name || ""
        )}</td><td style="padding:6px;border-bottom:1px solid #eee">${
          r.qty || 0
        }</td><td style="padding:6px;border-bottom:1px solid #eee">${
          r.unit || ""
        }</td><td style="padding:6px;border-bottom:1px solid #eee">${
          r.price || ""
        }</td><td style="padding:6px;border-bottom:1px solid #eee">${
          r.discount || ""
        }</td><td style="padding:6px;border-bottom:1px solid #eee">${
          r.line || ""
        }</td></tr>`
    )
    .join("\n");
  const paymentsHtml = (inv.payments || [])
    .map(
      (p) =>
        `<tr><td style="padding:6px;border-bottom:1px solid #eee">${
          p.date || ""
        }</td><td style="padding:6px;border-bottom:1px solid #eee">${
          p.amount || 0
        }</td></tr>`
    )
    .join("\n");
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>معاينة فاتورة</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:Arial,Helvetica,sans-serif;padding:18px;color:#2f1f13}table{width:100%;border-collapse:collapse;table-layout:fixed;word-break:break-word}th,td{text-align:right} .no-print{display:none;}</style></head><body><h2>فاتورة: ${escapeHtml(
    inv.owner || ""
  )}</h2><p>التاريخ: ${escapeHtml(
    inv.date || ""
  )}</p><table><thead><tr><th>#</th><th>تاريخ</th><th>اسم الصنف</th><th>كمية</th><th>الوحدة</th><th>سعر</th><th>خصم</th><th>الإجمالي</th></tr></thead><tbody>${rowsHtml}</tbody></table><h3>المجموع: ${
    inv.total
  }</h3><h3>التحصيل: ${inv.received}</h3><h3>الباقي: ${(
    inv.total - inv.received
  ).toFixed(2)}</h3><h4>دفعات</h4><table>${paymentsHtml}</table></body></html>`;
}

/* Collect Invoice */
function collectInvoice() {
  const rows = Array.from(tbody.querySelectorAll("tr")).map((tr) => {
    const inputs = tr.querySelectorAll("input,select");
    return {
      date: inputs[0].value,
      name: inputs[1].value,
      qty: inputs[2].value,
      unit: inputs[3].value,
      price: inputs[4].value,
      discount: inputs[5].value,
      line: tr.querySelector(".line").textContent,
    };
  });
  const payments = Array.from(paymentsTbody.querySelectorAll("tr")).map(
    (tr) => ({
      date: tr.querySelector("input[type=date]").value,
      amount: parseNum(tr.querySelector("input[type=number]").value),
    })
  );
  return {
    date: dateEl.value,
    owner: ownerNameEl.value,
    rows,
    payments,
    total: parseNum(totalEl.textContent),
    received: parseNum(receivedAmountEl.value),
    notes: notesEl.value,
  };
}

/* Init */
createRow();
updateTotal();
receivedAmountEl.addEventListener("input", updateTotal);

window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    e.preventDefault();
    saveLocalBtn.click();
  }
});
