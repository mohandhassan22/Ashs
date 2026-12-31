
import { useState, useEffect, useCallback, useMemo } from "react";
import ProductMovementToggle from "./src/components/ProductMovementToggle.jsx";
import CustomerSpecialPrices from "./src/components/CustomerSpecialPrices.jsx";
import DashboardWasteSummary from "./src/components/DashboardWasteSummary.jsx";

// ==================== SUPABASE CLIENT ====================
import { supabase } from "./src/lib/supabaseClient.js";

// ==================== EXCEL EXPORT HELPER ====================
const exportToExcel = (rows, filename) => {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csvRows = [headers.join(","), ...rows.map(r =>
    headers.map(h => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(",")
  )];
  const blob = new Blob(["\uFEFF" + csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
};

// ==================== INITIAL MOCK DATA ====================
const INITIAL_PRODUCTS = [
  { id: 1, name: "شامبو أش بيور للشعر الجاف", sku: "AP-SH-001", barcode: "6001234567890", category: "شامبو", qty: 45, buyPrice: 85, sellPrice: 150, traderPrice: 120, specialistPrice: 130, clientPrice: 150, supplier: "مورد الأساس", expiry: "2026-06-01", image: null, minQty: 10 },
  { id: 2, name: "كريم أش بيور للترطيب العميق", sku: "AP-CR-001", barcode: "6001234567891", category: "كريمات", qty: 8, buyPrice: 120, sellPrice: 220, traderPrice: 175, specialistPrice: 195, clientPrice: 220, supplier: "مورد الأساس", expiry: "2025-12-01", image: null, minQty: 10 },
  { id: 3, name: "سيروم أش بيور لتقوية الشعر", sku: "AP-SR-001", barcode: "6001234567892", category: "سيروم", qty: 30, buyPrice: 200, sellPrice: 380, traderPrice: 300, specialistPrice: 340, clientPrice: 380, supplier: "مورد النخبة", expiry: "2026-03-15", image: null, minQty: 5 },
  { id: 4, name: "بلسم أش بيور للشعر التالف", sku: "AP-BL-001", barcode: "6001234567893", category: "بلسم", qty: 3, buyPrice: 95, sellPrice: 175, traderPrice: 140, specialistPrice: 158, clientPrice: 175, supplier: "مورد الأساس", expiry: "2026-01-20", image: null, minQty: 10 },
  { id: 5, name: "زيت أش بيور للعناية الليلية", sku: "AP-OL-001", barcode: "6001234567894", category: "زيوت", qty: 22, buyPrice: 150, sellPrice: 290, traderPrice: 230, specialistPrice: 260, clientPrice: 290, supplier: "مورد النخبة", expiry: "2026-08-10", image: null, minQty: 5 },
  { id: 6, name: "ماسك أش بيور الأسبوعي", sku: "AP-MK-001", barcode: "6001234567895", category: "ماسك", qty: 18, buyPrice: 110, sellPrice: 200, traderPrice: 160, specialistPrice: 180, clientPrice: 200, supplier: "مورد الأساس", expiry: "2025-11-30", image: null, minQty: 8 },
];

const INITIAL_CUSTOMERS = [
  { id: 1, name: "صالون لمسة جمال", phone: "01012345678", address: "القاهرة - مدينة نصر", type: "specialist", balance: 0, totalPurchases: 4200, notes: "" },
  { id: 2, name: "محمود التاجر", phone: "01098765432", address: "الجيزة - الهرم", type: "trader", balance: 1500, totalPurchases: 18500, notes: "عميل VIP" },
  { id: 3, name: "سارة أحمد", phone: "01155566677", address: "الإسكندرية", type: "client", balance: 0, totalPurchases: 950, notes: "" },
  { id: 4, name: "بيوتي هاوس", phone: "01234567890", address: "القاهرة - المعادي", type: "specialist", balance: 2800, totalPurchases: 12000, notes: "تأخير في السداد" },
];

const INITIAL_INVOICES = [
  { id: "INV-001", customerId: 1, customerName: "صالون لمسة جمال", customerType: "specialist", items: [{ productId: 1, name: "شامبو أش بيور للشعر الجاف", qty: 5, price: 130, total: 650, type: "sale" }, { productId: 3, name: "سيروم أش بيور لتقوية الشعر", qty: 2, price: 340, total: 680, type: "sale" }], subtotal: 1330, discount: 0, tax: 0, total: 1330, paid: 1330, remaining: 0, paymentMethod: "cash", date: "2025-05-10", status: "paid" },
  { id: "INV-002", customerId: 2, customerName: "محمود التاجر", customerType: "trader", items: [{ productId: 1, name: "شامبو أش بيور للشعر الجاف", qty: 20, price: 120, total: 2400, type: "sale" }, { productId: 5, name: "زيت أش بيور للعناية الليلية", qty: 10, price: 230, total: 2300, type: "sale" }], subtotal: 4700, discount: 200, tax: 0, total: 4500, paid: 3000, remaining: 1500, paymentMethod: "deferred", date: "2025-05-12", dueDate: "2025-06-12", status: "partial" },
  { id: "INV-003", customerId: 3, customerName: "سارة أحمد", customerType: "client", items: [{ productId: 6, name: "ماسك أش بيور الأسبوعي", qty: 2, price: 200, total: 400, type: "sale" }, { productId: 2, name: "كريم أش بيور للترطيب العميق", qty: 1, price: 220, total: 220, type: "sale" }], subtotal: 620, discount: 0, tax: 0, total: 620, paid: 620, remaining: 0, paymentMethod: "vodafone", date: "2025-05-15", status: "paid" },
];

const INITIAL_WASTE_LOGS = [
  { id: "WST-001", productId: 1, name: "شامبو أش بيور للشعر الجاف", qty: 3, type: "waste", cost: 255, createdBy: "admin@ashpure.com", createdAt: "2026-05-10", notes: "عبوة تالفة عند الاستلام" },
  { id: "WST-002", productId: 2, name: "كريم أش بيور للترطيب العميق", qty: 2, type: "gift", cost: 240, createdBy: "sales@ashpure.com", createdAt: "2026-05-12", notes: "هدية دعائية لصالون لمسة جمال" },
  { id: "WST-003", productId: 4, name: "بلسم أش بيور للشعر التالف", qty: 1, type: "waste", cost: 95, createdBy: "admin@ashpure.com", createdAt: "2026-05-18", notes: "منتهية الصلاحية" }
];

const INITIAL_SPECIAL_PRICES = [
  { id: 1, customerId: 2, productId: 1, specialPrice: 100, minQty: 1, createdAt: "2026-05-20", updatedAt: "2026-05-20" },
  { id: 2, customerId: 1, productId: 2, specialPrice: 180, minQty: 1, createdAt: "2026-05-20", updatedAt: "2026-05-20" }
];

const CATEGORIES = ["بروتين", "اسبري", "اسبراي تساقط", "مجموعه", "أخرى"];
const PAYMENT_METHODS = [
  { id: "cash", label: "كاش", icon: "💵" },
  { id: "deferred", label: "آجل", icon: "📋" },
  { id: "bank", label: "تحويل بنكي", icon: "🏦" },
  { id: "vodafone", label: "فودافون كاش", icon: "📱" },
  { id: "instapay", label: "إنستا باي", icon: "⚡" },
];
const CUSTOMER_TYPES = [
  { id: "client", label: "عميل عادي", priceKey: "clientPrice" },
  { id: "specialist", label: "متخصصة", priceKey: "specialistPrice" },
  { id: "trader", label: "تاجر", priceKey: "traderPrice" },
];

// ==================== UTILITIES ====================
const formatCurrency = (n) => `${(n || 0).toLocaleString("ar-EG")} ج.م`;
const formatDate = (d) => d ? new Date(d).toLocaleDateString("ar-EG") : "-";
const generateId = (prefix) => `${prefix}-${Date.now().toString().slice(-6)}`;

const formatStock = (stockVal, saleUnit = 'weight') => {
  if (stockVal === undefined || stockVal === null) return saleUnit === 'weight' ? "0 كيلو" : "0 قطعة";
  const num = Number(stockVal);
  if (isNaN(num)) return saleUnit === 'weight' ? "0 كيلو" : "0 قطعة";
  if (saleUnit !== 'weight') {
    return `${num} قطعة`;
  }
  const kg = Math.floor(num);
  const grams = Math.round((num - kg) * 1000);
  if (kg > 0 && grams > 0) {
    return `${kg} كيلو و ${grams} جرام`;
  } else if (kg > 0) {
    return `${kg} كيلو`;
  } else if (grams > 0) {
    return `${grams} جرام`;
  } else {
    return `0 كيلو`;
  }
};

const formatQty = (qty, saleUnit = 'weight') => {
  const num = Number(qty);
  if (saleUnit !== 'weight') {
    return `${num} قطعة`;
  }
  if (num < 1) {
    return `${num * 1000} جرام`;
  }
  return `${num} كيلو`;
};

const getProductIcon = (p) => {
  const name = p.name || "";
  const cat = p.category || "";
  const style = { color: "var(--gold)", opacity: 0.9 };
  
  if (name.includes("شامبو") || name.includes("بلسم") || cat.includes("شامبو") || cat.includes("بلسم") || name.includes("اسبري") || name.includes("اسبراي")) {
    return (
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={style}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 6V3h6v3M8 6h8v13a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V6zm2 4h4m-4 4h4" />
      </svg>
    );
  }
  if (name.includes("زيت") || name.includes("سيروم") || cat.includes("زيوت") || cat.includes("سيروم")) {
    return (
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={style}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v3m-3-3h6M10 9h4v10a2 2 0 0 1-2 2 2 2 0 0 1-2-2V9zm-2 4h8m-8 4h8" />
      </svg>
    );
  }
  if (name.includes("كريم") || name.includes("ماسك") || cat.includes("كريمات") || cat.includes("ماسك")) {
    return (
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={style}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 9h12v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9zm-1-4h14v4H5V5zm4-2h6" />
      </svg>
    );
  }
  if (name.includes("صابون") || cat.includes("صابون")) {
    return (
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={style}>
        <rect x="4" y="6" width="16" height="12" rx="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M7 10h4M7 14h6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={style}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  );
};

// Dynamic script loader utility for browser-side libraries
const loadScript = (src) => {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject();
    document.body.appendChild(script);
  });
};

const downloadInvoicePDF = async (invoice, isSharing = false, products = []) => {
  // 1. Dynamic CDN Loading for PDF dependencies
  await loadScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
  await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");

  // 2. Create elegant Invoice element for PDF generation
  const container = document.createElement("div");
  container.style.position = "absolute";
  container.style.top = "-9999px";
  container.style.left = "-9999px";
  container.style.width = "210mm"; // A4 dimensions
  container.style.padding = "20mm";
  container.style.background = "#ffffff";
  container.style.color = "#111111";
  container.style.fontFamily = "'Tajawal', sans-serif";
  container.style.direction = "rtl";

  const itemsRows = (invoice.items || []).map((item) => {
    const prod = products.find(p => p.id === item.productId);
    const saleUnit = prod ? prod.sale_unit : 'weight';
    return `
      <tr style="border-bottom: 1px solid #eeeeee;">
        <td style="padding: 12px; text-align: right; font-size: 14px; font-weight: 500; color: #111111;">${item.name}</td>
        <td style="padding: 12px; text-align: center; font-size: 14px; color: #111111;">${formatQty(item.qty, saleUnit)}</td>
        <td style="padding: 12px; text-align: left; font-size: 14px; color: #111111;">${formatCurrency(item.price)}</td>
        <td style="padding: 12px; text-align: left; font-size: 14px; font-weight: bold; color: #8B7355;">${formatCurrency(item.total)}</td>
      </tr>
    `;
  }).join("");

  const subtotal = invoice.subtotal || invoice.items.reduce((s, i) => s + i.total, 0);
  // discount is now a fixed amount in EGP
  const discountAmt = invoice.discount || 0;
  const discountPct = subtotal > 0 ? ((discountAmt / subtotal) * 100).toFixed(1) : 0;
  const taxAmt = ((subtotal - discountAmt) * (invoice.tax || 0)) / 100;
  const total = invoice.total;

  container.innerHTML = `
    <!-- Header -->
    <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #8B7355; padding-bottom: 20px; margin-bottom: 30px;">
      <div style="display: flex; flex-direction: column; align-items: right; gap: 8px;">
        <img
          src="${window.location.origin}/logo.jpg"
          alt="Ash Pure Logo"
          style="height: 70px; width: auto; object-fit: contain; border-radius: 8px;"
          onerror="this.style.display='none'; this.nextElementSibling.style.display='block';"
        />
        <div>
          <h1 style="margin: 0; font-size: 24px; font-weight: 900; color: #8B7355; letter-spacing: 1px;">ASH PURE</h1>
          <p style="margin: 2px 0 0; font-size: 13px; color: #666666;">العناية الفائقة بالشعر</p>
        </div>
      </div>

      <div style="text-align: left;">
        <h2 style="margin: 0; font-size: 20px; font-weight: bold; color: #111111;">فاتورة مبيعات</h2>
        <p style="margin: 5px 0 0; font-size: 14px; font-weight: 600; color: #8B7355;">رقم الفاتورة: ${invoice.id}</p>
        <p style="margin: 2px 0 0; font-size: 12px; color: #666666;">التاريخ: ${formatDate(invoice.date)}</p>
      </div>
    </div>

    <!-- Details Grid -->
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px;">
      <div style="background: #fafafa; border: 1px solid #eeeeee; padding: 15px; border-radius: 8px;">
        <h3 style="margin: 0 0 10px; font-size: 14px; font-weight: bold; color: #8B7355;">بيانات العميل</h3>
        <p style="margin: 0; font-size: 15px; font-weight: bold; color: #111111;">الاسم: ${invoice.customerName || "عميل نقدي"}</p>
        <p style="margin: 5px 0 0; font-size: 13px; color: #555555;">النوع: ${invoice.customerType === "trader" ? "تاجر" : invoice.customerType === "specialist" ? "متخصصة" : invoice.customerType === "client" ? "عميل عادي" : invoice.customerType}</p>
      </div>
      <div style="background: #fafafa; border: 1px solid #eeeeee; padding: 15px; border-radius: 8px; text-align: left; direction: ltr;">
        <h3 style="margin: 0 0 10px; font-size: 14px; font-weight: bold; color: #8B7355; text-align: right; direction: rtl;">معلومات الدفع</h3>
        <p style="margin: 0; font-size: 14px; color: #111111; text-align: right; direction: rtl;">طريقة الدفع: ${
          invoice.paymentMethod === "cash" ? "💵 كاش" : 
          invoice.paymentMethod === "deferred" ? "📋 آجل" : 
          invoice.paymentMethod === "bank" ? "🏦 تحويل بنكي" : 
          invoice.paymentMethod === "vodafone" ? "📱 فودافون كاش" : 
          invoice.paymentMethod === "instapay" ? "⚡ إنستا باي" : invoice.paymentMethod
        }</p>
        <p style="margin: 5px 0 0; font-size: 14px; color: #111111; text-align: right; direction: rtl;">حالة الفاتورة: ${
          invoice.status === "paid" ? "✅ مدفوعة بالكامل" : 
          invoice.status === "partial" ? "⚠️ مدفوعة جزئياً" : "📋 آجل"
        }</p>
      </div>
    </div>

    <!-- Items Table -->
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
      <thead>
        <tr style="background: #8B7355; color: #ffffff;">
          <th style="padding: 12px; text-align: right; font-size: 14px; border-radius: 0 8px 8px 0;">المنتج</th>
          <th style="padding: 12px; text-align: center; font-size: 14px;">الكمية</th>
          <th style="padding: 12px; text-align: left; font-size: 14px;">سعر الوحدة</th>
          <th style="padding: 12px; text-align: left; font-size: 14px; border-radius: 8px 0 0 8px;">الإجمالي</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
      </tbody>
    </table>

    <!-- Totals Area -->
    <div style="display: flex; justify-content: flex-end; margin-top: 20px;">
      <div style="width: 300px; background: #fafafa; border: 1px solid #eeeeee; padding: 15px; border-radius: 8px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px;">
          <span style="color: #666666;">المجموع الفرعي:</span>
          <span style="font-weight: 600;">${formatCurrency(subtotal)}</span>
        </div>
        ${discountAmt > 0 ? `
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px; color: #4CAF85;">
          <span>خصم:</span>
          <span>- ${formatCurrency(discountAmt)}</span>
        </div>` : ""}
        ${invoice.tax > 0 ? `
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px;">
          <span style="color: #666666;">ضريبة (${invoice.tax}%):</span>
          <span>+ ${formatCurrency(taxAmt)}</span>
        </div>` : ""}
        <div style="display: flex; justify-content: space-between; padding-top: 10px; border-top: 1px solid #dddddd; margin-top: 10px; font-size: 18px; font-weight: bold; color: #8B7355;">
          <span>الإجمالي:</span>
          <span>${formatCurrency(total)}</span>
        </div>
        ${invoice.remaining > 0 ? `
        <div style="display: flex; justify-content: space-between; margin-top: 8px; font-size: 14px; color: #E05A5A; font-weight: bold;">
          <span>المتبقي (دين):</span>
          <span>${formatCurrency(invoice.remaining)}</span>
        </div>` : ""}
      </div>
    </div>

    <!-- Footer message -->
    <div style="margin-top: 60px; text-align: center; border-top: 1px solid #eeeeee; padding-top: 20px; font-size: 12px; color: #888888;">
      <p style="margin: 0;">شكراً لتعاملكم معنا!</p>
      <p style="margin: 4px 0 0;">أنتم سر تميزنا - Ash Pure</p>
    </div>
  `;

  document.body.appendChild(container);

  try {
    const canvas = await window.html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff"
    });

    const imgData = canvas.toDataURL("image/jpeg", 0.95);
    const { jsPDF } = window.jspdf;
    
    const pdf = new jsPDF("p", "mm", "a4");
    const imgWidth = 210;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    
    pdf.addImage(imgData, "JPEG", 0, 0, imgWidth, imgHeight);
    
    document.body.removeChild(container);

    if (isSharing) {
      const pdfBlob = pdf.output("blob");
      return pdfBlob;
    } else {
      pdf.save(`invoice-${invoice.id}.pdf`);
      return true;
    }
  } catch (error) {
    console.error("PDF generation failed:", error);
    document.body.removeChild(container);
    throw error;
  }
};

// ==================== ICONS ====================
const Icon = ({ name, size = 20, className = "" }) => {
  const icons = {
    dashboard: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
    products: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>,
    pos: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>,
    customers: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
    invoices: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
    reports: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
    settings: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93l-1.41 1.41M4.93 4.93l1.41 1.41M4.93 19.07l1.41-1.41M19.07 19.07l-1.41-1.41M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>,
    plus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    edit: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
    trash: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
    search: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
    close: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    warning: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
    print: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>,
    download: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
    logout: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
    menu: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
    cart: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>,
    check: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><polyline points="20 6 9 17 4 12"/></svg>,
    bell: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
    barcode: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M3 5v14M7 5v14M11 5v14M15 5v14M19 5v14M21 5v14"/></svg>,
    trend_up: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
    users: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
    package: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><line x1="16.5" y1="9.4" x2="7.5" y2="4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
    dollar: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
    eye: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
    filter: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
    refresh: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>,
    image: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>,
  };
  return icons[name] || <span>{name}</span>;
};

// ==================== SIMPLE CHART ====================
const SimpleBarChart = ({ data, height = 160 }) => {
  if (!data || data.length === 0) return null;
  const max = Math.max(...data.map(d => d.value), 1);
  const dense = data.length > 6;
  return (
    <div style={{ display: "flex", alignItems: "stretch", gap: dense ? 4 : 8, height, padding: "0 4px" }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, minWidth: 0, height: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          {/* bar area has a definite height so the % height below actually works */}
          <div style={{ flex: 1, minHeight: 0, width: "100%", display: "flex", alignItems: "flex-end" }}>
            <div style={{
              width: "100%", background: `linear-gradient(180deg, #D4AF37, #8B7355)`,
              borderRadius: "6px 6px 0 0", height: `${(d.value / max) * 100}%`,
              minHeight: 4, transition: "height 0.5s ease", opacity: d.value > 0 ? 0.9 : 0.25
            }} title={`${d.fullLabel || d.label}: ${formatCurrency(d.value)}`} />
          </div>
          <span style={{ fontSize: dense ? 8 : 10, color: "#888", textAlign: "center", whiteSpace: "nowrap", flexShrink: 0 }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
};

// ==================== STYLES ====================
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700;800;900&display=swap');
  
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
  
  :root {
    --gold: #D4AF37;
    --gold-light: #F0D060;
    --gold-dark: #8B7355;
    --bg: #0A0A0F;
    --bg2: #111118;
    --bg3: #1A1A24;
    --card: #14141E;
    --card2: #1E1E2E;
    --border: #2A2A3A;
    --text: #F0EDE0;
    --text2: #A09880;
    --text3: #6B6455;
    --red: #E05A5A;
    --green: #4CAF85;
    --blue: #5A9BE0;
    --purple: #9B7FE0;
    --sidebar-w: clamp(240px, 20vw, 280px);
    --header-h: clamp(56px, 6vh, 72px);
    --radius: clamp(10px, 1.5vw, 16px);
    --radius-sm: clamp(6px, 1vw, 10px);
    --shadow: 0 4px 24px rgba(0,0,0,0.4);
    --shadow-gold: 0 4px 20px rgba(212,175,55,0.2);
    --p-main: clamp(16px, 3vw, 32px);
  }

  body { font-family: 'Tajawal', sans-serif; direction: rtl; background: var(--bg); color: var(--text); overflow-x: hidden; overscroll-behavior: none; }
  
  .app { display: flex; height: 100vh; overflow: hidden; width: 100%; position: relative; }
  
  /* Sidebar & Mobile Drawer */
  .sidebar {
    width: var(--sidebar-w); background: var(--bg2); border-left: 1px solid var(--border);
    display: flex; flex-direction: column; transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1); z-index: 3000;
    flex-shrink: 0; height: 100%;
  }
  .sidebar-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,0.6); z-index: 2999;
    opacity: 0; pointer-events: none; transition: opacity 0.3s ease; backdrop-filter: blur(2px);
  }
  
  .logo-area { padding: clamp(16px, 2vh, 24px) clamp(16px, 2vw, 20px); border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; }
  .logo-brand { font-size: clamp(18px, 2vw, 22px); font-weight: 900; background: linear-gradient(135deg, var(--gold-light), var(--gold), var(--gold-dark)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; letter-spacing: 2px; }
  .logo-sub { font-size: 11px; color: var(--text3); letter-spacing: 1px; margin-top: 2px; }
  .close-sidebar-btn { display: none; background: none; border: none; color: var(--text); font-size: 24px; cursor: pointer; }
  
  .nav { flex: 1; padding: 16px 12px; overflow-y: auto; -webkit-overflow-scrolling: touch; }
  .nav-item { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: var(--radius-sm); cursor: pointer; margin-bottom: 4px; color: var(--text2); font-size: clamp(13px, 1.5vw, 15px); font-weight: 500; transition: all 0.2s; border: 1px solid transparent; min-height: 44px; touch-action: manipulation; }
  .nav-item:hover { background: var(--card); color: var(--text); }
  .nav-item.active { background: linear-gradient(135deg, rgba(212,175,55,0.15), rgba(139,115,85,0.1)); border-color: rgba(212,175,55,0.3); color: var(--gold); }
  .nav-section { font-size: 11px; color: var(--text3); letter-spacing: 2px; padding: 12px 14px 6px; text-transform: uppercase; }
  
  .sidebar-footer { padding: 16px; border-top: 1px solid var(--border); }
  .user-info { display: flex; align-items: center; gap: 10px; }
  .user-avatar { width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(135deg, var(--gold), var(--gold-dark)); display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; color: #000; flex-shrink: 0; }
  .user-name { font-size: 13px; font-weight: 600; }
  .user-role { font-size: 11px; color: var(--gold); }
  
  .main { flex: 1; display: flex; flex-direction: column; overflow: hidden; width: 100%; }
  
  /* Header */
  .header { height: var(--header-h); background: rgba(17, 17, 24, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; padding: 0 var(--p-main); gap: 16px; flex-shrink: 0; position: sticky; top: 0; z-index: 100; }
  .header-left { display: flex; align-items: center; gap: 12px; }
  .menu-toggle { display: none; background: none; border: none; color: var(--gold); font-size: 24px; cursor: pointer; padding: 8px; margin-right: -8px; }
  .header-title { font-size: clamp(16px, 2vw, 20px); font-weight: 700; }
  .header-actions { display: flex; align-items: center; gap: 8px; }
  
  .search-bar { display: flex; align-items: center; gap: 8px; background: var(--card); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 0 14px; min-width: 200px; height: 40px; transition: width 0.3s; }
  .search-bar input { background: none; border: none; outline: none; color: var(--text); font-family: 'Tajawal', sans-serif; font-size: 14px; flex: 1; height: 100%; width: 100%; }
  .search-bar input::placeholder { color: var(--text3); }
  
  .content { flex: 1; overflow-y: auto; overflow-x: hidden; padding: var(--p-main); -webkit-overflow-scrolling: touch; }
  
  /* Buttons */
  .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 16px; height: 44px; border-radius: var(--radius-sm); font-family: 'Tajawal', sans-serif; font-size: clamp(13px, 1.5vw, 14px); font-weight: 600; cursor: pointer; border: none; transition: all 0.2s; white-space: nowrap; touch-action: manipulation; }
  .btn-primary { background: linear-gradient(135deg, var(--gold), var(--gold-dark)); color: #000; box-shadow: var(--shadow-gold); }
  .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 6px 24px rgba(212,175,55,0.35); }
  .btn-secondary { background: var(--card2); color: var(--text); border: 1px solid var(--border); }
  .btn-secondary:hover { border-color: var(--gold); color: var(--gold); }
  .btn-danger { background: rgba(224,90,90,0.15); color: var(--red); border: 1px solid rgba(224,90,90,0.3); }
  .btn-ghost { background: transparent; color: var(--text2); }
  .btn-ghost:hover { color: var(--text); background: var(--card); }
  .btn-sm { height: 36px; padding: 0 12px; font-size: 12px; }
  .btn-icon { width: 44px; height: 44px; border-radius: var(--radius-sm); background: var(--card); border: 1px solid var(--border); color: var(--text2); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; touch-action: manipulation; }
  .btn-icon:hover { border-color: var(--gold); color: var(--gold); }
  
  /* Cards & Stats */
  .card { background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); padding: clamp(16px, 2vw, 24px); width: 100%; }
  .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; flex-wrap: wrap; gap: 12px; }
  .card-title { font-size: clamp(14px, 1.5vw, 16px); font-weight: 700; }
  
  .stat-card { background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; transition: transform 0.3s, border-color 0.3s; cursor: default; }
  .stat-card:hover { border-color: rgba(212,175,55,0.4); transform: translateY(-2px); box-shadow: var(--shadow-gold); }
  .stat-value { font-size: clamp(20px, 3vw, 28px); font-weight: 800; color: var(--gold); margin: 6px 0; }
  .stat-label { font-size: 13px; color: var(--text2); }
  
  .grid { display: grid; gap: clamp(12px, 2vw, 20px); }
  .grid-2 { grid-template-columns: repeat(2, 1fr); }
  .grid-3 { grid-template-columns: repeat(3, 1fr); }
  .grid-4 { grid-template-columns: repeat(4, 1fr); }
  
  /* Tables to Cards */
  .table-wrap { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; min-width: 600px; }
  th { padding: 14px 16px; text-align: right; color: var(--text2); font-weight: 600; font-size: 12px; border-bottom: 1px solid var(--border); white-space: nowrap; }
  td { padding: 14px 16px; border-bottom: 1px solid rgba(42,42,58,0.5); color: var(--text); }
  tr:hover td { background: rgba(212,175,55,0.04); }
  
  /* Modals */
  .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.8); z-index: 4000; display: flex; align-items: center; justify-content: center; padding: clamp(0px, 2vw, 24px); backdrop-filter: blur(4px); animation: fadeIn 0.2s; }
  .modal { background: var(--bg3); border: 1px solid var(--border); border-radius: var(--radius); width: 100%; max-width: 680px; max-height: 90vh; overflow: hidden; display: flex; flex-direction: column; animation: slideUp 0.2s; box-shadow: 0 20px 40px rgba(0,0,0,0.6); }
  .modal-lg { max-width: 900px; }
  .modal-header { padding: 16px 24px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; background: var(--bg3); flex-shrink: 0; }
  .modal-title { font-size: 18px; font-weight: 700; }
  .modal-body { padding: 24px; overflow-y: auto; flex: 1; -webkit-overflow-scrolling: touch; }
  .modal-footer { padding: 16px 24px; border-top: 1px solid var(--border); display: flex; gap: 12px; justify-content: flex-end; background: var(--bg2); flex-shrink: 0; }
  
  /* Forms */
  .form-group { margin-bottom: 20px; width: 100%; }
  .form-label { display: block; font-size: 13px; color: var(--text2); margin-bottom: 8px; font-weight: 600; }
  .form-control { width: 100%; background: var(--card); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 0 16px; height: 48px; color: var(--text); font-family: 'Tajawal', sans-serif; font-size: 15px; outline: none; transition: border 0.2s; -webkit-appearance: none; }
  .form-control:focus { border-color: var(--gold); box-shadow: 0 0 0 2px rgba(212,175,55,0.2); }
  .form-control::placeholder { color: var(--text3); }
  select.form-control { cursor: pointer; background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23A09880' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e"); background-repeat: no-repeat; background-position: left 1rem center; background-size: 1em; padding-left: 2.5rem; }
  textarea.form-control { resize: vertical; min-height: 100px; padding: 12px 16px; }
  
  /* POS Layout */
  .pos-layout { display: grid; grid-template-columns: 1fr 420px; gap: 16px; height: calc(100vh - var(--header-h) - (var(--p-main) * 2)); min-height: 0; }
  .pos-products { display: flex; flex-direction: column; gap: 10px; overflow: hidden; min-height: 0; }
  .pos-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 14px; overflow-y: auto; overflow-x: hidden; padding: 4px 2px; padding-bottom: 90px; flex: 1; min-height: 0; grid-auto-rows: max-content; align-content: start; -webkit-overflow-scrolling: touch; }
  .pos-grid::-webkit-scrollbar { width: 4px; }
  .pos-grid::-webkit-scrollbar-track { background: transparent; }
  .pos-grid::-webkit-scrollbar-thumb { background: rgba(212,175,55,0.25); border-radius: 4px; }
  .pos-product-card { background: rgba(20, 20, 30, 0.4); border: 1px solid var(--border); border-radius: var(--radius); padding: 14px 12px; cursor: pointer; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); text-align: center; touch-action: manipulation; display: flex; flex-direction: column; justify-content: flex-start; gap: 4px; min-height: 0; height: auto; min-width: 0; overflow: hidden; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
  .pos-product-card:hover { border-color: var(--gold); box-shadow: var(--shadow-gold); transform: translateY(-3px); }
  .pos-product-card:active { transform: scale(0.96); }
  .pos-product-img { width: 100%; height: 90px; flex-shrink: 0; aspect-ratio: auto; border-radius: var(--radius-sm); background: linear-gradient(135deg, rgba(20, 20, 30, 0.8), rgba(212, 175, 55, 0.08)); border: 1px solid rgba(212, 175, 55, 0.1); display: flex; align-items: center; justify-content: center; margin: 0 auto 6px; transition: all 0.3s ease; }
  .pos-product-card > * { flex-shrink: 0; }
  .pos-product-card:hover .pos-product-img { transform: scale(1.05); border-color: rgba(212, 175, 55, 0.3); }
  .pos-product-name { font-size: 13px; font-weight: 700; margin-bottom: 4px; line-height: 1.4; min-height: 2.8em; word-break: break-word; display: block; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; color: var(--text); }
  .pos-product-price { font-size: 15px; font-weight: 900; color: var(--gold); }
  .pos-product-qty { font-size: 11px; margin-top: 4px; }
  
  .cart { background: rgba(20, 20, 30, 0.75); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid rgba(212, 175, 55, 0.15); border-radius: var(--radius); display: flex; flex-direction: column; overflow: hidden; transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1); min-height: 0; height: 100%; }
  .cart-header { padding: 14px 16px; border-bottom: 1px solid var(--border); flex-shrink: 0; }
  .cart-toggle-btn { display: none; background: none; border: none; color: var(--text); font-size: 24px; padding: 8px; margin: -8px; }
  .cart-items { flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 8px; min-height: 0; }
  .cart-items::-webkit-scrollbar { width: 4px; }
  .cart-items::-webkit-scrollbar-track { background: transparent; }
  .cart-items::-webkit-scrollbar-thumb { background: rgba(212,175,55,0.2); border-radius: 4px; }
  .cart-footer { padding: 10px 14px; border-top: 1px solid var(--border); flex-shrink: 0; background: rgba(15,15,22,0.6); }
  .cart-item { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border-radius: var(--radius); border: 1px solid rgba(212,175,55,0.12); background: rgba(20,20,30,0.45); backdrop-filter: blur(8px); transition: all 0.2s ease; position: relative; }
  .cart-item:hover { border-color: rgba(212,175,55,0.3); box-shadow: 0 4px 12px rgba(0,0,0,0.2); }
  .cart-item-name { font-size: 13px; font-weight: 700; line-height: 1.4; }
  .cart-item-qty { display: flex; align-items: center; gap: 6px; }
  .qty-btn { width: 26px; height: 26px; border-radius: 6px; background: transparent; border: 1px solid var(--gold); color: var(--gold); cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700; transition: all 0.15s ease; touch-action: manipulation; }
  .qty-btn:hover { background: rgba(212,175,55,0.15); }
  .qty-btn:active { background: rgba(212,175,55,0.25); }
  
  .total-row { display: flex; justify-content: space-between; align-items: center; padding: 5px 0; font-size: 13px; color: var(--text2); }
  .total-final { font-size: 22px; font-weight: 900; color: var(--gold); }
  
  /* Badges & Utility */
  .badge { display: inline-flex; align-items: center; justify-content: center; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 700; white-space: nowrap; }
  .badge-gold { background: rgba(212,175,55,0.15); color: var(--gold); }
  .badge-green { background: rgba(76,175,133,0.15); color: var(--green); }
  .badge-red { background: rgba(224,90,90,0.15); color: var(--red); }
  
  /* Media Queries for Responsive Design */
  @media (max-width: 1440px) {
    .grid-4 { grid-template-columns: repeat(3, 1fr); }
    .pos-layout { grid-template-columns: 1fr 400px; }
  }
  @media (max-width: 1280px) {
    .pos-layout { grid-template-columns: 1fr 360px; }
    .pos-grid { grid-template-columns: repeat(auto-fill, minmax(145px, 1fr)); }
  }
  @media (max-width: 1024px) {
    .pos-layout { grid-template-columns: 1fr 310px; gap: 12px; }
    .pos-grid { grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 10px; }
    .grid-4 { grid-template-columns: repeat(2, 1fr); }
    .grid-3 { grid-template-columns: repeat(2, 1fr); }
  }
  @media (max-width: 768px) {
    /* Layout & Sidebar */
    .sidebar { position: fixed; right: 0; transform: translateX(100%); }
    .sidebar.open { transform: translateX(0); }
    .sidebar.open + .sidebar-overlay { opacity: 1; pointer-events: auto; }
    .menu-toggle { display: block; }
    .close-sidebar-btn { display: block; }
    
    /* POS Mobile Bottom Sheet */
    .pos-layout { grid-template-columns: 1fr; position: relative; height: calc(100vh - var(--header-h) - var(--p-main)); height: calc(100dvh - var(--header-h) - var(--p-main)); }
    /* Cart bottom sheet: fixed to the visible viewport so the checkout button is never cut off */
    .cart { position: fixed; top: auto; left: 0; right: 0; bottom: 0; height: auto; max-height: 90vh; max-height: 90dvh; transform: translateY(105%); visibility: hidden; pointer-events: none; z-index: 2000; border-radius: 20px 20px 0 0; border-bottom: none; background: rgba(17, 17, 24, 0.97); box-shadow: none; transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), visibility 0s linear 0.3s; }
    .cart.open { transform: translateY(0); visibility: visible; pointer-events: auto; box-shadow: 0 -10px 40px rgba(0,0,0,0.6); transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), visibility 0s; }
    .cart-header { position: relative; padding: 18px 14px 10px; }
    .cart-header::before { content: ""; position: absolute; top: 7px; left: 50%; transform: translateX(-50%); width: 40px; height: 4px; border-radius: 2px; background: rgba(255,255,255,0.18); }
    .cart-toggle-btn { display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; margin: 0; padding: 0; border-radius: 50%; background: rgba(255,255,255,0.06); }
    .cart-items { flex: 1 1 auto; min-height: 90px; padding: 8px 10px; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
    .cart-items .empty { margin: auto; text-align: center; padding: 16px 0; color: var(--text3); display: flex; flex-direction: column; align-items: center; }
    .cart-items .empty-icon { margin-bottom: 6px; opacity: 0.85; }
    .cart-footer { padding: 10px 14px max(14px, env(safe-area-inset-bottom)); }
    .cart-footer .total-final { font-size: 20px; }
    .cart-footer .btn-primary { min-height: 50px; font-size: 15px; border-radius: 14px; }
    
    /* Mobile General */
    .grid-2, .grid-3, .grid-4 { grid-template-columns: 1fr; }
    .header { padding: 0 16px; }
    .search-bar { min-width: 120px; }
    .search-bar input { width: 100%; }
    
    /* Mobile Modals */
    .modal { max-width: 100vw; height: 100vh; max-height: 100vh; border-radius: 0; border: none; }
    .modal-overlay { padding: 0; }
    .modal-footer { padding-bottom: max(16px, env(safe-area-inset-bottom)); } /* For iOS notch/bar */
    
    /* Mobile Tables (Cards View) */
    .table-wrap table { min-width: 100%; }
    .table-wrap thead { display: none; }
    .table-wrap tr { display: flex; flex-direction: column; background: var(--card); border: 1px solid var(--border); border-radius: var(--radius-sm); margin-bottom: 12px; padding: 12px; }
    .table-wrap td { display: flex; justify-content: space-between; align-items: center; border: none; padding: 8px 0; border-bottom: 1px solid rgba(42,42,58,0.3); }
    .table-wrap td:last-child { border-bottom: none; }
    .table-wrap td::before { content: attr(data-label); color: var(--text2); font-weight: 600; font-size: 12px; margin-left: 16px; }
  }
  @media (max-width: 480px) {
    .pos-grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
    .card { padding: 16px; }
    .header .search-bar { display: none; } /* Hide search bar in header on very small screens to save header space */
  }

  /* Tabs Navigation */
  .tabs { display: flex; gap: 8px; border-bottom: 1px solid var(--border); margin-bottom: 20px; overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .tab { padding: 10px 16px; cursor: pointer; color: var(--text2); font-weight: 600; border-bottom: 2px solid transparent; transition: all 0.2s; white-space: nowrap; font-size: 14px; }
  .tab:hover { color: var(--text); }
  .tab.active { color: var(--gold); border-bottom-color: var(--gold); }

  /* Print Styles */
  @media print {
    body { background: white; color: black; font-size: 12px; direction: rtl; }
    .sidebar, .header, .btn, .modal-footer, .cart-toggle-btn { display: none !important; }
    .main, .content, .modal, .modal-body { overflow: visible !important; height: auto !important; padding: 0 !important; background: transparent !important; box-shadow: none !important; }
    .card, .stat-card { border: 1px solid #ddd !important; break-inside: avoid; }
    * { color: black !important; text-shadow: none !important; }
    .badge { border: 1px solid #aaa; background: transparent !important; color: black !important; }
  }
`;

// ==================== LOGIN PAGE ====================
function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("admin@ashpure.com");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) { setError(err.message); setLoading(false); return; }
      // Fetch profile for role and name
      const { data: profile, error: profErr } = await supabase
        .from("profiles").select("name, role").eq("id", data.user.id).single();
      if (profErr || !profile) { 
        // Fallback to default role if profile is missing (for safety)
        onLogin({ ...data.user, role: 'sales', name: data.user.email.split('@')[0] });
      } else {
        onLogin({ ...data.user, role: profile.role, name: profile.name });
      }
    } catch (ex) {
      setError("حدث خطأ غير متوقع. تأكد من اتصال الإنترنت.");
    }
    setLoading(false);
  };

  const roleLabels = { admin: "مدير النظام", sales: "مندوب مبيعات", warehouse: "مدير المخزن" };

  return (
    <div className="login-bg">
      <div className="login-card">
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div className="logo-brand" style={{ fontSize: 32, marginBottom: 4 }}>ASH PURE</div>
          <div style={{ fontSize: 13, color: "var(--text3)" }}>نظام إدارة المبيعات والمخزون</div>
          <div style={{ width: 60, height: 2, background: "linear-gradient(90deg, var(--gold), transparent)", margin: "16px auto 0" }} />
        </div>
        <form onSubmit={handleLogin}>
          {error && <div className="alert alert-danger">{error}</div>}
          <div className="form-group">
            <label className="form-label">البريد الإلكتروني</label>
            <input className="form-control" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@ashpure.com" />
          </div>
          <div className="form-group">
            <label className="form-label">كلمة المرور</label>
            <input className="form-control" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: "100%", justifyContent: "center", padding: "13px", marginTop: 8 }} disabled={loading}>
            {loading ? "جاري تسجيل الدخول..." : "تسجيل الدخول"}
          </button>
        </form>
        <div style={{ marginTop: 24, padding: "16px", background: "var(--bg3)", borderRadius: "var(--radius-sm)", fontSize: 12, color: "var(--text3)" }}>
          <div style={{ marginBottom: 4, fontWeight: 600, color: "var(--text2)" }}>ادخل بريدك الإلكتروني وكلمة المرور من Supabase Auth.</div>
          <div style={{ marginTop: 2 }}>الأدوار المتاحة: <strong style={{color:"var(--gold)"}}>admin</strong> · <strong style={{color:"var(--green)"}}>sales</strong> · <strong style={{color:"var(--blue)"}}>warehouse</strong></div>
        </div>
      </div>
    </div>
  );
}

// ==================== DASHBOARD ====================
function Dashboard({ products, customers, invoices, wasteLogs = [] }) {
  const activeInvoices = invoices.filter(inv => inv.status !== 'refunded');
  const totalSales = activeInvoices.reduce((s, inv) => s + inv.total, 0);
  const totalProfit = activeInvoices.reduce((s, inv) => {
    const cost = inv.items.reduce((c, item) => {
      const p = products.find(pr => pr.id === item.productId);
      return c + (p ? p.buyPrice * item.qty : 0);
    }, 0);
    return s + (inv.total - cost);
  }, 0);
  const lowStockProducts = products.filter(p => p.qty <= p.minQty);
  const totalDebt = customers.reduce((s, c) => s + (c.balance || 0), 0);

  const giftsCount = (wasteLogs || []).filter(w => w.type === 'gift').reduce((s, w) => s + (w.qty || 0), 0);
  const wasteCount = (wasteLogs || []).filter(w => w.type === 'waste').reduce((s, w) => s + (w.qty || 0), 0);
  const lossValue = (wasteLogs || []).reduce((s, w) => s + (w.cost || 0), 0);

  const recentInvoices = [...invoices].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  const topProducts = products.map(p => ({
    ...p,
    soldQty: activeInvoices.reduce((s, inv) => s + inv.items.filter(i => i.productId === p.id).reduce((q, i) => q + i.qty, 0), 0)
  })).sort((a, b) => b.soldQty - a.soldQty).slice(0, 5);

  // Monthly sales computed from real (non-refunded) invoices for the selected year
  const currentYear = new Date().getFullYear();
  const [salesYear, setSalesYear] = useState(currentYear);
  const yearOf = (d) => parseInt(String(d || "").slice(0, 4), 10);
  const monthOf = (d) => parseInt(String(d || "").slice(5, 7), 10);
  const availableYears = useMemo(() => {
    const set = new Set([currentYear]);
    activeInvoices.forEach(inv => { const y = yearOf(inv.date); if (y) set.add(y); });
    return [...set].sort((x, y) => y - x);
  }, [invoices]);
  const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const MONTHS_SHORT = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"].map(m => m.length > 5 ? m.slice(0, 4) : m);
  const monthlyData = MONTHS_AR.map((name, idx) => ({
    label: MONTHS_SHORT[idx],
    fullLabel: name,
    value: activeInvoices
      .filter(inv => yearOf(inv.date) === salesYear && monthOf(inv.date) === idx + 1)
      .reduce((sum, inv) => sum + (inv.total || 0), 0),
  }));
  const yearTotal = monthlyData.reduce((sum, m) => sum + m.value, 0);
  const yearIdx = availableYears.indexOf(salesYear);

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>لوحة التحكم</h1>
        <p style={{ color: "var(--text2)", fontSize: 13 }}>مرحباً بك في نظام Ash Pure — {new Date().toLocaleDateString("ar-EG", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
      </div>

      {lowStockProducts.length > 0 && (
        <div className="alert alert-warning" style={{ marginBottom: 20 }}>
          <Icon name="warning" size={16} />
          <span><strong>{lowStockProducts.length} منتجات</strong> تحتاج إعادة تخزين: {lowStockProducts.map(p => p.name).join("، ")}</span>
        </div>
      )}

      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        {[
          { label: "إجمالي المبيعات", value: formatCurrency(totalSales), icon: "dollar", color: "#D4AF37", bg: "rgba(212,175,55,0.1)", change: "+12.5% هذا الشهر" },
          { label: "إجمالي الأرباح", value: formatCurrency(totalProfit), icon: "trend_up", color: "#4CAF85", bg: "rgba(76,175,133,0.1)", change: "+8.3% هذا الشهر" },
          { label: "عدد العملاء", value: customers.length, icon: "users", color: "#5A9BE0", bg: "rgba(90,155,224,0.1)", change: "+2 هذا الشهر" },
          { label: "المديونيات", value: formatCurrency(totalDebt), icon: "warning", color: "#E05A5A", bg: "rgba(224,90,90,0.1)", change: `${customers.filter(c => c.balance > 0).length} عميل لديه دين` },
        ].map((stat, i) => (
          <div className="stat-card" key={i}>
            <div className="stat-icon" style={{ background: stat.bg }}>
              <Icon name={stat.icon} size={18} style={{ color: stat.color }} />
            </div>
            <div className="stat-label">{stat.label}</div>
            <div className="stat-value" style={{ color: stat.color }}>{stat.value}</div>
            <div className="stat-change" style={{ color: stat.color, opacity: 0.7 }}>{stat.change}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">المبيعات الشهرية</span>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button className="btn-icon" style={{ width: 28, height: 28, opacity: yearIdx < availableYears.length - 1 ? 1 : 0.3 }} disabled={yearIdx >= availableYears.length - 1} onClick={() => setSalesYear(availableYears[yearIdx + 1])} title="السنة السابقة">›</button>
              <select
                value={salesYear}
                onChange={e => setSalesYear(parseInt(e.target.value, 10))}
                className="badge badge-gold"
                style={{ border: "1px solid rgba(212,175,55,0.3)", outline: "none", cursor: "pointer", fontFamily: "inherit", appearance: "none", WebkitAppearance: "none", textAlign: "center", minWidth: 64 }}
              >
                {availableYears.map(y => <option key={y} value={y} style={{ background: "var(--bg2)", color: "#fff" }}>{y}</option>)}
              </select>
              <button className="btn-icon" style={{ width: 28, height: 28, opacity: yearIdx > 0 ? 1 : 0.3 }} disabled={yearIdx <= 0} onClick={() => setSalesYear(availableYears[yearIdx - 1])} title="السنة التالية">‹</button>
            </div>
          </div>
          <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 10 }}>
            إجمالي مبيعات {salesYear}: <strong style={{ color: "var(--gold)", fontSize: 14 }}>{formatCurrency(yearTotal)}</strong>
          </div>
          <SimpleBarChart data={monthlyData} height={160} />
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">أكثر المنتجات مبيعاً</span>
          </div>
          {topProducts.map((p, i) => (
            <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
              <div style={{ width: 28, height: 28, borderRadius: 6, background: "var(--card2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "var(--gold)" }}>{i + 1}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>{p.name}</div>
                <div style={{ height: 4, background: "var(--border)", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.min(100, (p.soldQty / (topProducts[0]?.soldQty || 1)) * 100)}%`, background: "linear-gradient(90deg, var(--gold), var(--gold-dark))", borderRadius: 2 }} />
                </div>
              </div>
              <span style={{ fontSize: 12, color: "var(--gold)", fontWeight: 700 }}>{Math.round(p.soldQty * 100) / 100} قطعة</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">آخر الفواتير</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>رقم الفاتورة</th><th>العميل</th><th>المبلغ</th><th>الحالة</th></tr>
              </thead>
              <tbody>
                {recentInvoices.map(inv => (
                  <tr key={inv.id}>
                    <td data-label="رقم الفاتورة"><span style={{ fontWeight: 600, color: "var(--gold)" }}>{inv.id}</span></td>
                    <td data-label="العميل">{inv.customerName}</td>
                    <td data-label="المبلغ">{formatCurrency(inv.total)}</td>
                    <td data-label="الحالة">
                      <span className={`badge ${inv.status === "paid" ? "badge-green" : inv.status === "partial" ? "badge-gold" : "badge-red"}`}>
                        {inv.status === "paid" ? "مدفوعة" : inv.status === "partial" ? "جزئي" : "آجل"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">تحذيرات المخزون</span>
            <span className="badge badge-red">{lowStockProducts.length}</span>
          </div>
          {lowStockProducts.length === 0 ? (
            <div className="empty"><div>✅</div><div>المخزون بخير</div></div>
          ) : (
            lowStockProducts.map(p => (
              <div key={p.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text3)" }}>SKU: {p.sku}</div>
                </div>
                <span className={`badge ${p.qty === 0 ? "badge-red" : "badge-gold"}`}>{p.qty === 0 ? "نفذ" : `متبقي ${formatStock(p.qty)}`}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ==================== PRODUCTS MANAGEMENT ====================
function ProductModal({ product, onSave, onClose }) {
  const [form, setForm] = useState(product || {
    name: "", sku: "", barcode: "", category: "شامبو", qty: 0,
    buyPrice: 0, sellPrice: 0, traderPrice: 0, specialistPrice: 0, clientPrice: 0,
    supplier: "", expiry: "", minQty: 10, notes: "", sale_unit: "piece"
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const autoBarcode = () => set("barcode", `600${Date.now().toString().slice(-10)}`);
  const autoSku = () => {
    const cat = CATEGORIES.indexOf(form.category);
    set("sku", `AP-${String.fromCharCode(65 + cat)}-${Date.now().toString().slice(-3)}`);
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <span className="modal-title">{product ? "تعديل المنتج" : "إضافة منتج جديد"}</span>
          <button className="btn-icon" onClick={onClose}><Icon name="close" size={16} /></button>
        </div>
        <div className="modal-body">
          <div className="grid grid-3">
            <div className="form-group">
              <label className="form-label">اسم المنتج *</label>
              <input className="form-control" value={form.name} onChange={e => set("name", e.target.value)} placeholder="اسم المنتج" />
            </div>
            <div className="form-group">
              <label className="form-label">التصنيف</label>
              <select className="form-control" value={form.category} onChange={e => set("category", e.target.value)}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">وحدة البيع</label>
              <select className="form-control" value={form.sale_unit || "piece"} onChange={e => set("sale_unit", e.target.value)}>
                <option value="piece">قطعة (Piece)</option>
                <option value="weight">وزن (كيلو/جرام)</option>
              </select>
            </div>
          </div>
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">SKU</label>
              <div style={{ display: "flex", gap: 6 }}>
                <input className="form-control" value={form.sku} onChange={e => set("sku", e.target.value)} placeholder="AP-SH-001" />
                <button className="btn btn-secondary btn-sm" onClick={autoSku}>توليد</button>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">الباركود</label>
              <div style={{ display: "flex", gap: 6 }}>
                <input className="form-control" value={form.barcode} onChange={e => set("barcode", e.target.value)} placeholder="6001234567890" />
                <button className="btn btn-secondary btn-sm" onClick={autoBarcode}>توليد</button>
              </div>
            </div>
          </div>
          <div className="section-title">الأسعار</div>
          <div className="grid grid-3" style={{ marginBottom: 16 }}>
            {[
              { label: "سعر الشراء", key: "buyPrice" },
              { label: "سعر البيع (عادي)", key: "clientPrice" },
              { label: "سعر المتخصصة", key: "specialistPrice" },
              { label: "سعر التاجر", key: "traderPrice" },
              { label: "سعر الإجمالي", key: "sellPrice" },
            ].map(f => (
              <div className="form-group" key={f.key}>
                <label className="form-label">{f.label}</label>
                <input className="form-control" type="number" value={form[f.key]} onChange={e => set(f.key, +e.target.value)} />
              </div>
            ))}
          </div>
          <div className="section-title">المخزون</div>
          <div className="grid grid-3">
            <div className="form-group">
              <label className="form-label">الكمية الحالية</label>
              <input className="form-control" type="number" value={form.qty} onChange={e => set("qty", +e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">الحد الأدنى للتنبيه</label>
              <input className="form-control" type="number" value={form.minQty} onChange={e => set("minQty", +e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">تاريخ الصلاحية</label>
              <input className="form-control" type="date" value={form.expiry} onChange={e => set("expiry", e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">المورد</label>
            <input className="form-control" value={form.supplier} onChange={e => set("supplier", e.target.value)} placeholder="اسم المورد" />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>إلغاء</button>
          <button className="btn btn-primary" onClick={() => { if (!form.name) return; onSave({ ...form, id: product?.id || Date.now() }); }}>
            <Icon name="check" size={16} /> {product ? "تحديث" : "إضافة"}
          </button>
        </div>
      </div>
    </div>
  );
}

function WasteModal({ products, onSave, onClose }) {
  const [productId, setProductId] = useState(products[0]?.id || "");
  const [type, setType] = useState("waste");
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState("");

  const selectedProduct = products.find(p => p.id === Number(productId));

  const handleSave = () => {
    if (!productId) return;
    if (qty <= 0) return;
    if (selectedProduct && qty > selectedProduct.qty) {
      if (!confirm(`الكمية المدخلة (${qty}) أكبر من المخزون المتوفر (${selectedProduct.qty}). هل تريد الاستمرار؟`)) {
        return;
      }
    }
    onSave({
      productId: Number(productId),
      qty: Number(qty),
      type,
      notes,
    });
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 500 }}>
        <div className="modal-header">
          <span className="modal-title">تسجيل هالك / هدية</span>
          <button className="btn-icon" onClick={onClose}><Icon name="close" size={16} /></button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">المنتج *</label>
            <select className="form-control" value={productId} onChange={e => setProductId(e.target.value)}>
              {products.map(p => (
                <option key={p.id} value={p.id}>{p.name} (متوفر: {p.qty})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">النوع *</label>
              <select className="form-control" value={type} onChange={e => setType(e.target.value)}>
                <option value="waste">هالك (تالف / منتهي)</option>
                <option value="gift">هدية (عينات دعائية / ترويجية)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">الكمية *</label>
              <input className="form-control" type="number" min="1" value={qty} onChange={e => setQty(Math.max(1, parseInt(e.target.value) || 1))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">ملاحظات / سبب الحركة</label>
            <textarea className="form-control" value={notes} onChange={e => setNotes(e.target.value)} placeholder="مثال: عينة مجانية لعميل VIP، كسر بالعبوة..." />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>إلغاء</button>
          <button className="btn btn-primary" onClick={handleSave} style={{ background: type === 'waste' ? 'linear-gradient(135deg, var(--red), var(--gold-dark))' : 'linear-gradient(135deg, var(--blue), var(--gold-dark))' }}>
            <Icon name="check" size={16} /> تسجيل الحركة
          </button>
        </div>
      </div>
    </div>
  );
}

function ProductsPage({ products, setProducts, wasteLogs = [], setWasteLogs, user, showNotif, reloadData }) {
  const [subTab, setSubTab] = useState("list"); // "list" or "waste"
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("الكل");
  const [modal, setModal] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  // Waste sub-tab state
  const [wasteSearch, setWasteSearch] = useState("");
  const [wasteTypeFilter, setWasteTypeFilter] = useState("الكل");
  const [wasteModal, setWasteModal] = useState(null);

  const filtered = products.filter(p =>
    (catFilter === "الكل" || p.category === catFilter) &&
    (p.name.includes(search) || p.sku.includes(search) || p.barcode.includes(search))
  );

  const filteredWaste = (wasteLogs || []).filter(w => {
    const prod = products.find(p => p.id === w.productId);
    const prodName = prod ? prod.name : (w.name || "");
    const matchesSearch = prodName.toLowerCase().includes(wasteSearch.toLowerCase()) || (w.notes || "").toLowerCase().includes(wasteSearch.toLowerCase());
    const matchesType = wasteTypeFilter === "الكل" || w.type === wasteTypeFilter;
    return matchesSearch && matchesType;
  });

  const handleSave = async (prod) => {
    const payload = {
      name: prod.name, sku: prod.sku, barcode: prod.barcode, category: prod.category,
      stock: prod.qty, cost: prod.buyPrice, price_retail: prod.clientPrice,
      price_specialist: prod.specialistPrice, price_dealer: prod.traderPrice,
      traderPrice: prod.traderPrice, specialistPrice: prod.specialistPrice, clientPrice: prod.clientPrice,
      supplier: prod.supplier, expiry: prod.expiry || null, min_qty: prod.minQty, notes: prod.notes,
      sale_unit: prod.sale_unit || "piece",
    };
    if (prod.id && products.find(p => p.id === prod.id)) {
      const { error } = await supabase.from("products").update(payload).eq("id", prod.id);
      if (error) { showNotif("خطأ عند تحديث المنتج: " + error.message, "error"); return; }
      showNotif("تم تحديث المنتج بنجاح", "success");
    } else {
      const { error } = await supabase.from("products").insert(payload);
      if (error) { showNotif("خطأ عند إضافة المنتج: " + error.message, "error"); return; }
      showNotif("تم إضافة المنتج بنجاح", "success");
    }
    setModal(null);
    if (reloadData) reloadData();
  };

  const handleDelete = async (id) => {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) { showNotif("خطأ عند الحذف: " + error.message, "error"); return; }
    showNotif("تم حذف المنتج", "error");
    setDeleteId(null);
    if (reloadData) reloadData();
  };

  const handleSaveWaste = async (data) => {
    const prod = products.find(p => p.id === data.productId);
    if (!prod) return;
    // Insert waste_log — the DB trigger will auto-deduct stock
    const { error } = await supabase.from("waste_logs").insert({
      product_id: data.productId,
      qty: data.qty,
      type: data.type,
      cost: prod.buyPrice * data.qty,
      notes: data.notes || null,
created_by: user?.id || null,  // UUID, not email
    });
    if (error) { showNotif("خطأ: " + error.message, "error"); return; }
    showNotif(data.type === "waste" ? "تم تسجيل هالك وتحديث المخزون" : "تم تسجيل هدية وتحديث المخزون", "success");
    setWasteModal(null);
    if (reloadData) reloadData();
  };

  const handleDeleteWaste = async (log) => {
    if (confirm("هل أنت متأكد من حذف هذه الحركة وإرجاع الكمية للمخزون؟")) {
      const { error } = await supabase.from("waste_logs").delete().eq("id", log.id);
      if (error) { showNotif("خطأ عند الحذف: " + error.message, "error"); return; }
      showNotif("تم حذف الحركة وإرجاع المخزون بنجاح", "success");
      if (reloadData) reloadData();
    }
  };

  const stockColor = (p) => p.qty === 0 ? "var(--red)" : p.qty <= p.minQty ? "var(--gold)" : "var(--green)";

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 10 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800 }}>إدارة المنتجات والمخزون</h2>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>
            {subTab === "list" ? `${products.length} منتج في المخزون` : `${filteredWaste.length} حركة مسجلة`}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {subTab === "list" ? (
            <button className="btn btn-primary" onClick={() => setModal("new")}><Icon name="plus" size={16} />إضافة منتج</button>
          ) : (
            <button className="btn btn-primary" onClick={() => setWasteModal("new")} style={{ background: "linear-gradient(135deg, var(--red), var(--gold-dark))" }}><Icon name="plus" size={16} />تسجيل هالك / هدية</button>
          )}
        </div>
      </div>

      <div className="tabs" style={{ marginBottom: 16 }}>
        <div className={`tab ${subTab === "list" ? "active" : ""}`} onClick={() => setSubTab("list")}>قائمة المنتجات</div>
        <div className={`tab ${subTab === "waste" ? "active" : ""}`} onClick={() => setSubTab("waste")}>الهوالك والهدايا</div>
      </div>

      {subTab === "list" ? (
        <>
          <div className="card" style={{ marginBottom: 16, padding: "14px 20px" }}>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
              <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
                <Icon name="search" size={16} style={{ color: "var(--text3)" }} />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث بالاسم أو SKU أو الباركود..." />
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["الكل", ...CATEGORIES].map(c => (
                  <button key={c} className={`btn btn-sm ${catFilter === c ? "btn-primary" : "btn-secondary"}`} onClick={() => setCatFilter(c)}>{c}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>المنتج</th><th>SKU</th><th>التصنيف</th><th>الكمية</th>
                    <th>سعر الشراء</th><th>سعر البيع</th><th>الربح</th><th>المورد</th><th>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={9}><div className="empty"><div className="empty-icon">📦</div><div>لا توجد منتجات</div></div></td></tr>
                  ) : filtered.map(p => (
                    <tr key={p.id}>
                      <td data-label="المنتج">
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ width: 36, height: 36, borderRadius: 8, background: "var(--card2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>💊</div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
                            <div style={{ fontSize: 11, color: "var(--text3)" }}>{p.barcode}</div>
                          </div>
                        </div>
                      </td>
                      <td data-label="SKU"><span className="tag">{p.sku}</span></td>
                      <td data-label="التصنيف"><span className="badge badge-blue">{p.category}</span></td>
                      <td data-label="الكمية">
                        <div className="stock-indicator">
                          <div className="stock-dot" style={{ background: stockColor(p) }} />
                          <span style={{ color: stockColor(p), fontWeight: 600 }}>{formatStock(p.qty, p.sale_unit)}</span>
                          <span style={{ color: "var(--text3)", fontSize: 10 }}>/ الحد الأدنى: {formatStock(p.minQty, p.sale_unit)}</span>
                        </div>
                      </td>
                      <td data-label="سعر الشراء">{formatCurrency(p.buyPrice)}</td>
                      <td data-label="سعر البيع" style={{ color: "var(--gold)", fontWeight: 600 }}>{formatCurrency(p.clientPrice)}</td>
                      <td data-label="الربح" style={{ color: "var(--green)", fontWeight: 600 }}>{formatCurrency(p.clientPrice - p.buyPrice)}</td>
                      <td data-label="المورد" style={{ color: "var(--text2)", fontSize: 12 }}>{p.supplier}</td>
                      <td data-label="إجراءات">
                        <div style={{ display: "flex", gap: 6 }}>
                          <button className="btn-icon" onClick={() => setModal(p)} title="تعديل"><Icon name="edit" size={14} /></button>
                          <button className="btn-icon" style={{ color: "var(--red)", borderColor: "rgba(224,90,90,0.3)" }} onClick={() => setDeleteId(p.id)} title="حذف"><Icon name="trash" size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="card" style={{ marginBottom: 16, padding: "14px 20px" }}>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
              <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
                <Icon name="search" size={16} style={{ color: "var(--text3)" }} />
                <input value={wasteSearch} onChange={e => setWasteSearch(e.target.value)} placeholder="بحث باسم المنتج أو الملاحظات..." />
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["الكل", "waste", "gift"].map(type => (
                  <button 
                    key={type} 
                    className={`btn btn-sm ${wasteTypeFilter === type ? "btn-primary" : "btn-secondary"}`} 
                    onClick={() => setWasteTypeFilter(type)}
                  >
                    {type === "الكل" ? "الكل" : type === "waste" ? "هالك 🗑️" : "هدية 🎁"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>المنتج</th><th>النوع</th><th>الكمية</th><th>التكلفة الإجمالية</th><th>التاريخ</th><th>الملاحظات / السبب</th><th>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWaste.length === 0 ? (
                    <tr><td colSpan={7}><div className="empty"><div className="empty-icon">🗑️</div><div>لا توجد حركات مسجلة</div></div></td></tr>
                  ) : filteredWaste.map(w => {
                    const prod = products.find(p => p.id === w.productId);
                    const prodName = prod ? prod.name : (w.name || `منتج #${w.productId}`);
                    return (
                      <tr key={w.id}>
                        <td data-label="المنتج">
                          <div style={{ fontWeight: 600 }}>{prodName}</div>
                        </td>
                        <td data-label="النوع">
                          <span className={`badge ${w.type === 'gift' ? 'badge-green' : 'badge-red'}`}>
                            {w.type === 'gift' ? 'هدية 🎁' : 'هالك 🗑️'}
                          </span>
                        </td>
                        <td data-label="الكمية" style={{ fontWeight: 600 }}>{w.qty}</td>
                        <td data-label="التكلفة الإجمالية">{formatCurrency(w.cost)}</td>
                        <td data-label="التاريخ" style={{ color: "var(--text2)", fontSize: 12 }}>{formatDate(w.createdAt || w.created_at)}</td>
                        <td data-label="الملاحظات" style={{ color: "var(--text2)", fontSize: 12 }}>{w.notes || "—"}</td>
                        <td data-label="إجراءات">
                          <button className="btn-icon" style={{ color: "var(--red)", borderColor: "rgba(224,90,90,0.3)" }} onClick={() => handleDeleteWaste(w)} title="حذف وإرجاع للمخزون"><Icon name="trash" size={14} /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {(modal === "new" || (modal && modal.id)) && (
        <ProductModal product={modal === "new" ? null : modal} onSave={handleSave} onClose={() => setModal(null)} />
      )}

      {wasteModal === "new" && (
        <WasteModal products={products} onSave={handleSaveWaste} onClose={() => setWasteModal(null)} />
      )}

      {deleteId && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 400 }}>
            <div className="modal-header"><span className="modal-title">تأكيد الحذف</span></div>
            <div className="modal-body">
              <div className="alert alert-danger"><Icon name="warning" size={16} />هل أنت متأكد من حذف هذا المنتج؟ لا يمكن التراجع عن هذا الإجراء.</div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteId(null)}>إلغاء</button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteId)}><Icon name="trash" size={16} />حذف</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== POS ====================
function POSPage({ products, setProducts, customers, invoices, setInvoices, showNotif, customerTypes, wasteLogs, setWasteLogs, user, reloadData }) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("الكل");
  const [cart, setCart] = useState([]);
  const [customerType, setCustomerType] = useState("client");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(0);
  const [paidAmount, setPaidAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [showSuccess, setShowSuccess] = useState(null);
  const [isSharing, setIsSharing] = useState(false);

  const handleShareInvoice = async (invoice) => {
    setIsSharing(true);
    try {
      showNotif("جاري توليد ملف الـ PDF... ⏳", "info");
      const pdfBlob = await downloadInvoicePDF(invoice, true, products);

      let shareUrl = null;
      const fileName = `invoice-${invoice.id}-${Date.now()}.pdf`;

      // محاولة 1: Supabase bucket 'invoices'
      const { error: uploadError1 } = await supabase.storage
        .from('invoices')
        .upload(fileName, pdfBlob, { contentType: 'application/pdf', upsert: true });

      if (!uploadError1) {
        const { data: { publicUrl } } = supabase.storage.from('invoices').getPublicUrl(fileName);
        shareUrl = publicUrl;
      } else {
        console.warn("invoices bucket failed:", uploadError1.message);

        // محاولة 2: Supabase bucket 'public'
        const { error: uploadError2 } = await supabase.storage
          .from('public')
          .upload(`invoices/${fileName}`, pdfBlob, { contentType: 'application/pdf', upsert: true });

        if (!uploadError2) {
          const { data: { publicUrl } } = supabase.storage.from('public').getPublicUrl(`invoices/${fileName}`);
          shareUrl = publicUrl;
        } else {
          console.warn("public bucket failed:", uploadError2.message);

          // محاولة 3: file.io (سيرفس مجاني بدون إعداد)
          try {
            const fileioForm = new FormData();
            fileioForm.append("file", pdfBlob, fileName);
            const fileioRes = await fetch("https://file.io/?expires=7d", {
              method: "POST",
              body: fileioForm
            });
            const fileioData = await fileioRes.json();
            if (fileioData.success && fileioData.link) {
              shareUrl = fileioData.link;
              console.log("file.io upload success:", shareUrl);
            }
          } catch (fileioErr) {
            console.warn("file.io failed:", fileioErr.message);
          }
        }
      }

      const phone = (invoice.customerPhone || invoice.customer_phone || "").replace(/\D/g, "");
      if (!phone) {
        showNotif("رقم هاتف العميل غير متوفر. يرجى إضافة رقم الهاتف للعميل أولاً.", "error");
        return;
      }

      const itemsList = (invoice.items || []).map((it, i) => `   ${i+1}. ${it.name} × ${it.qty} = ${it.total ?? (it.price * it.qty)} ج.م`).join("\n");
      const invoiceDetails = `🧾 *فاتورة ASH PURE*
━━━━━━━━━━━━━━━━
👤 *العميل:* ${invoice.customerName || "عميلنا العزيز"}
🔢 *رقم الفاتورة:* ${invoice.id}
📅 *التاريخ:* ${invoice.date || ""}
━━━━━━━━━━━━━━━━
🛒 *المنتجات:*
${itemsList || "   -"}
━━━━━━━━━━━━━━━━
💰 *الإجمالي:* ${invoice.total} ج.م
✅ *المدفوع:* ${invoice.paid ?? invoice.total} ج.م
⏳ *المتبقي:* ${invoice.remaining ?? 0} ج.م
💳 *طريقة الدفع:* ${invoice.paymentMethod || "كاش"}
📦 *الحالة:* ${invoice.status === "paid" ? "مدفوعة ✅" : "آجل ⏳"}
━━━━━━━━━━━━━━━━`;

      let message;
      if (shareUrl) {
        try { await navigator.clipboard.writeText(shareUrl); } catch {}
        showNotif("تم توليد الرابط ✅ جاري فتح واتساب...", "success");
        message = `السلام عليكم ورحمة الله وبركاته 👋
الأستاذ / *${invoice.customerName || "عميلنا الكريم"}*

نشكر حضرتك على تعاملك مع *شركة ASH PURE* 🌟
يسعدنا إرسال فاتورتك رقم *${invoice.id}*

${invoiceDetails}

📎 *رابط تحميل الفاتورة:*
${shareUrl}

نتطلع لاستمرار تعاملك معنا 🤝
_شركة ASH PURE_`;
      } else {
        showNotif("تم إرسال تفاصيل الفاتورة عبر واتساب ✅", "success");
        message = `السلام عليكم ورحمة الله وبركاته 👋
الأستاذ / *${invoice.customerName || "عميلنا الكريم"}*

نشكر حضرتك على تعاملك مع *شركة ASH PURE* 🌟
يسعدنا إرسال فاتورتك رقم *${invoice.id}*

${invoiceDetails}

نتطلع لاستمرار تعاملك معنا 🤝
_شركة ASH PURE_`;
      }

      await navigator.clipboard.writeText(message);
      showNotif("✅ تم نسخ الرسالة! افتح واتساب والصقها", "success");

    } catch (e) {
      console.error("handleShareInvoice error:", e);
      showNotif(`فشل مشاركة الفاتورة: ${e?.message || "خطأ غير متوقع"}`, "error");
      alert("خطأ: " + (e?.message || JSON.stringify(e)));
    } finally {
      setIsSharing(false);
    }
  };

  const priceKey = customerTypes.find(t => t.id === customerType)?.priceKey || "clientPrice";

  const getSpecialPriceFromMock = (customerId, productId) => {
    const sp = INITIAL_SPECIAL_PRICES.find(s => s.customerId === customerId && s.productId === productId);
    return sp ? sp.specialPrice : null;
  };

  const filtered = products.filter(p =>
    (selectedCategory === "الكل" || p.category === selectedCategory) &&
    (p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.barcode.includes(search) || p.sku.includes(search))
  );

  const addToCart = (product) => {
    if (product.qty === 0) return showNotif("المنتج نفذ من المخزون", "error");
    setCart(prev => {
      const existing = prev.find(i => i.productId === product.id);
      const saleUnit = product.sale_unit || 'piece';
      if (existing) {
        const existingQtyInKg = existing.unit === 'g' ? existing.qty / 1000 : existing.qty;
        if (existingQtyInKg >= product.qty) return showNotif("لا توجد كمية كافية في المخزن", "error"), prev;
        const addStep = existing.unit === 'g' ? 100 : (existing.unit === 'kg' ? 0.1 : 1);
        const newQty = Number((existing.qty + addStep).toFixed(3));
        const total = existing.movement_type === 'sale' ? (existing.unit === 'g' ? (newQty * existing.price / 1000) : (newQty * existing.price)) : 0;
        return prev.map(i => i.productId === product.id ? { ...i, qty: newQty, total: Number(total.toFixed(2)) } : i);
      }
      // If customer has a special price for this product, use it
      const special = selectedCustomer ? (product.specialPrice || getSpecialPriceFromMock(selectedCustomer.id, product.id)) : null;
      const basePrice = special != null ? special : (product[priceKey] || product.clientPrice || 0);
      const defaultUnit = saleUnit === 'weight' ? 'kg' : 'piece';
      return [...prev, { productId: product.id, name: product.name, qty: 1, unit: defaultUnit, price: basePrice, total: basePrice, maxQty: product.qty, movement_type: 'sale' }];
    });
  };

  const updateQty = (productId, delta) => {
    setCart(prev => prev.map(i => {
      if (i.productId !== productId) return i;
      const step = i.unit === 'g' ? 100 : (i.unit === 'kg' ? 0.1 : 1);
      const newQty = i.qty + (delta * step);
      if (newQty <= 0) return null;
      const maxAllowed = i.unit === 'g' ? i.maxQty * 1000 : i.maxQty;
      if (newQty > maxAllowed) return showNotif("لا توجد كمية كافية في المخزن", "warning"), i;
      const total = i.movement_type === 'sale' ? (i.unit === 'g' ? (newQty * i.price / 1000) : (newQty * i.price)) : 0;
      return { ...i, qty: Number(newQty.toFixed(3)), total: Number(total.toFixed(2)) };
    }).filter(Boolean));
  };

  const toggleUnit = (productId) => {
    setCart(prev => prev.map(i => {
      if (i.productId !== productId) return i;
      if (i.unit === 'piece') return i;
      const newUnit = i.unit === 'g' ? 'kg' : 'g';
      const newQty = newUnit === 'g' ? i.qty * 1000 : i.qty / 1000;
      const total = i.movement_type === 'sale' ? (newUnit === 'g' ? (newQty * i.price / 1000) : (newQty * i.price)) : 0;
      return { ...i, unit: newUnit, qty: Number(newQty.toFixed(3)), total: Number(total.toFixed(2)) };
    }));
  };

  const removeFromCart = (productId) => setCart(prev => prev.filter(i => i.productId !== productId));

  useEffect(() => {
    setCart(prev => prev.map(i => {
      if (i.isCustomPrice) return i;
      const p = products.find(pr => pr.id === i.productId);
      const special = selectedCustomer ? getSpecialPriceFromMock(selectedCustomer.id, i.productId) : null;
      const price = i.movement_type === 'sale' ? (special != null ? special : (p ? (p[priceKey] || p.clientPrice) : i.price)) : 0;
      const total = i.movement_type === 'sale' ? (i.unit === 'g' ? (i.qty * price / 1000) : (i.qty * price)) : 0;
      return { ...i, price, total };
    }));
  }, [customerType, priceKey, selectedCustomer, products]);

  // subtotal counts only actual sales
  const subtotal = cart.reduce((s, i) => s + (i.movement_type === 'sale' ? i.total : 0), 0);
  // discount is now a fixed amount in EGP (not a percentage)
  const discountAmt = discount || 0;
  const discountPct = subtotal > 0 ? ((discountAmt / subtotal) * 100).toFixed(1) : 0;
  const taxAmt = ((subtotal - discountAmt) * tax) / 100;
  const total = subtotal - discountAmt + taxAmt;
  const remaining = paymentMethod === "deferred" ? total : 0;
  const totalCartQty = cart.reduce((s, item) => s + item.qty, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return showNotif("السلة فارغة", "warning");
    if (paymentMethod === "deferred" && !selectedCustomer) return showNotif("اختر العميل للدفع الآجل", "warning");
    const invoiceId = generateId("INV");
    const paidAmt = paymentMethod === "deferred" ? 0 : total;
    const { error: invErr } = await supabase.from("invoices").insert({
      id: invoiceId, customer_id: selectedCustomer?.id || null,
      customer_name: selectedCustomer?.name?.trim() || "عميل نقدي", customer_type: customerType,
      customer_phone: selectedCustomer?.phone || "",
      subtotal, discount, tax, total, paid: paidAmt, remaining,
      payment_method: paymentMethod, date: new Date().toISOString().split("T")[0],
      due_date: null, status: paymentMethod === "deferred" ? "deferred" : (remaining > 0 ? "partial" : "paid"),
      created_by: (user?.id ?? null),
    });
    if (invErr) { showNotif("خطأ عند إنشاء الفاتورة: " + invErr.message, "error"); return; }
    const itemRows = cart.map(i => {
      const dbQty = i.unit === 'g' ? i.qty / 1000 : i.qty;
      return {
        invoice_id: invoiceId, product_id: i.productId, name: i.name,
        qty: dbQty, price: i.price, total: i.total, movement_type: i.movement_type || "sale",
      };
    });
    const { error: itmErr } = await supabase.from("invoice_items").insert(itemRows);
    if (itmErr) { showNotif("خطأ عند حفظ بنود الفاتورة: " + itmErr.message, "error"); return; }
    if (selectedCustomer && remaining > 0)
      await supabase.from("customers").update({ balance: (selectedCustomer.balance || 0) + remaining }).eq("id", selectedCustomer.id);
    const displayInvoice = {
      id: invoiceId, customerName: selectedCustomer?.name || "عميل نقدي",
      date: new Date().toISOString().split("T")[0], total,
      subtotal, discount: discountAmt, paymentMethod,
      items: cart.map(i => ({ productId: i.productId, name: i.name, qty: i.unit === 'g' ? i.qty / 1000 : i.qty, total: i.total })),
    };
    setShowSuccess(displayInvoice);
    setCart([]); setSearch(""); setDiscount(0); setTax(0); setPaidAmount("");
    showNotif(`تم إنشاء الفاتورة ${invoiceId} بنجاح`, "success");
    if (reloadData) reloadData();
  };

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800 }}>نقطة البيع</h2>
      </div>
      <div className="pos-layout">
        <div className="pos-products">
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
            <div className="search-bar" style={{ flex: 1, minWidth: "200px" }}>
              <Icon name="search" size={16} />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="ابحث بالاسم أو الباركود..." />
              {search && <button className="btn-icon" style={{ padding: 2 }} onClick={() => setSearch("")}><Icon name="close" size={12} /></button>}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {customerTypes.map(t => (
                <button key={t.id} className={`btn btn-sm ${customerType === t.id ? "btn-primary" : "btn-secondary"}`} onClick={() => {
                  setCustomerType(t.id);
                  setCart(prev => prev.map(item => ({ ...item, isCustomPrice: false })));
                }}>{t.label}</button>
              ))}
            </div>
          </div>

          {/* Interactive Category Selector */}
          <div className="pos-categories" style={{ display: "flex", gap: 6, overflowX: "auto", padding: "8px 0", borderBottom: "1px solid var(--border)", marginBottom: 8, whiteSpace: "nowrap" }}>
            {["الكل", ...CATEGORIES].map(c => (
              <button 
                key={c} 
                className={`btn btn-sm ${selectedCategory === c ? "btn-primary" : "btn-secondary"}`} 
                onClick={() => setSelectedCategory(c)}
                style={{ height: 32, padding: "0 14px", fontSize: 12, borderRadius: 16 }}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="pos-grid">
            {filtered.map(p => {
              const price = p[priceKey] || p.clientPrice;
              return (
                <div key={p.id} className={`pos-product-card ${p.qty === 0 ? "out" : ""}`} onClick={() => addToCart(p)}>
                  <div className="pos-product-img">{getProductIcon(p)}</div>
                  <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 2 }}>{p.category} • {p.sku}</div>
                  <div className="pos-product-name">{p.name}</div>
                  <div className="pos-product-price">{formatCurrency(price)}</div>
                  <div className="pos-product-qty" style={{ color: p.qty === 0 ? "var(--red)" : p.qty <= p.minQty ? "var(--gold)" : "var(--green)", fontWeight: 700 }}>
                    {p.qty === 0 ? "نفذ" : `متوفر: ${formatStock(p.qty)}`}
                  </div>
                </div>
              );
            })}
          </div>
          
          {window.innerWidth <= 768 && (
            <button className="btn btn-primary" onClick={() => setMobileCartOpen(true)} style={{ position: 'absolute', bottom: 'max(16px, env(safe-area-inset-bottom))', left: 16, right: 16, zIndex: 1000, height: 56, borderRadius: 28, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Icon name="cart" size={20} /> عرض السلة ({totalCartQty}) - {formatCurrency(total)}
            </button>
          )}
        </div>

        <div className={`cart ${mobileCartOpen ? 'open' : ''}`}>
          <div className="cart-header">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button className="cart-toggle-btn" onClick={() => setMobileCartOpen(false)} style={{ color: "var(--gold)" }}><Icon name="close" size={24} /></button>
                <span style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}><Icon name="cart" size={16} style={{ color: "var(--gold)" }} /> السلة ({cart.length} منتج)</span>
              </div>
              {cart.length > 0 && <button className="btn btn-danger btn-sm" style={{ background: "rgba(224,90,90,0.15)", color: "var(--red)", border: "1px solid rgba(224,90,90,0.3)" }} onClick={() => setCart([])}>مسح الكل</button>}
            </div>
            <div className="form-group" style={{ marginBottom: 12 }}>
              <label className="form-label" style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>العميل</label>
              <div style={{ position: 'relative' }}>
                <select 
                  className="form-control" 
                  value={selectedCustomer?.id || ""} 
                  onChange={e => {
                    const customerId = e.target.value;
                    setSelectedCustomer(customers.find(c => c.id === customerId) || null);
                    setCart(prev => prev.map(item => ({ ...item, isCustomPrice: false })));
                  }}
                  style={{
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border)',
                    background: 'rgba(20, 20, 30, 0.8)',
                    padding: '8px 12px 8px 32px',
                    color: '#fff',
                    fontSize: 13,
                    cursor: 'pointer',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                    width: '100%',
                    height: '38px',
                    outline: 'none',
                    appearance: 'none',
                    WebkitAppearance: 'none',
                    backgroundImage: 'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23D4AF37\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><polyline points=\'6 9 12 15 18 9\'></polyline></svg>")',
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'left 10px center',
                    backgroundSize: '14px'
                  }}
                >
                  <option value="" style={{ background: 'var(--bg2)', color: '#fff' }}>عميل نقدي / بدون حساب</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id} style={{ background: 'var(--bg2)', color: '#fff' }}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="cart-items">
            {cart.length === 0 ? (
              <div className="empty"><div className="empty-icon" style={{ color: "var(--gold)" }}><Icon name="cart" size={48} /></div><div>السلة فارغة</div><div style={{ fontSize: 12, marginTop: 4 }}>اختر منتجاً للبدء</div></div>
            ) : (
              cart.map(item => (
                <div className="cart-item" key={item.productId} style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: 12, 
                  padding: '12px 14px', 
                  borderRadius: 'var(--radius)', 
                  border: '1px solid rgba(212, 175, 55, 0.15)', 
                  background: 'rgba(20, 20, 30, 0.45)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  transition: 'border-color 0.2s',
                  position: 'relative'
                }}>
                  {/* Main Info Row: Icon, Name, Qty Adjuster, Price, Delete */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between', width: '100%' }}>
                    {/* Left part: Icon & Name & Price */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                      <div style={{
                        width: 38,
                        height: 38,
                        borderRadius: 'var(--radius-sm)',
                        background: 'linear-gradient(135deg, rgba(20,20,30,0.8), rgba(212,175,55,0.08))',
                        border: '1px solid rgba(212,175,55,0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {/* Render custom SVG icon scaled down */}
                        <div style={{ transform: 'scale(0.55)', transformOrigin: 'center' }}>{getProductIcon(item)}</div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <span className="cart-item-name" style={{ 
                          fontWeight: 700, 
                          fontSize: 13,
                          color: 'var(--text)',
                          wordBreak: 'break-word',
                          whiteSpace: 'normal',
                          lineHeight: 1.2
                        }}>
                          {item.name}
                        </span>
                        {/* Price Input or Label */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                          {item.movement_type === 'sale' ? (
                            <>
                              <input 
                                type="number" 
                                value={item.price} 
                                onChange={(e) => {
                                  const newPrice = parseFloat(e.target.value) || 0;
                                  setCart(prev => prev.map(ci => ci.productId === item.productId ? { ...ci, price: newPrice, total: ci.unit === 'g' ? (ci.qty * newPrice / 1000) : (ci.qty * newPrice), isCustomPrice: true } : ci));
                                }} 
                                style={{ 
                                  width: 60, 
                                  background: 'rgba(20, 20, 30, 0.6)', 
                                  border: '1px solid rgba(212, 175, 55, 0.25)', 
                                  borderRadius: 'var(--radius-sm)', 
                                  color: 'var(--gold)', 
                                  padding: '2px 4px',
                                  textAlign: 'center',
                                  fontFamily: 'inherit',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  outline: 'none'
                                }}
                              />
                              <span style={{ fontSize: 10, color: 'var(--text3)' }}>ج.م</span>
                            </>
                          ) : (
                            <span style={{ fontSize: 11, color: 'var(--green)', fontWeight: 700 }}>هدية مجانًا</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Center part: Qty adjusters [+ / Qty / -] */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                      <button className="qty-btn" style={{ width: 24, height: 24, borderRadius: 6, border: '1px solid var(--gold)', color: 'var(--gold)', fontWeight: 'bold' }} onClick={() => updateQty(item.productId, -1)}>−</button>
                      <input 
                        type="number" 
                        value={item.qty} 
                        step={item.unit === 'g' ? 50 : (item.unit === 'kg' ? 0.1 : 1)}
                        min={item.unit === 'g' ? 50 : (item.unit === 'kg' ? 0.1 : 1)}
                        onChange={(e) => {
                          const isWeight = item.unit === 'kg' || item.unit === 'g';
                          const val = isWeight ? (parseFloat(e.target.value) || 0) : (parseInt(e.target.value, 10) || 0);
                          const maxAllowed = item.unit === 'g' ? item.maxQty * 1000 : item.maxQty;
                          if (val > maxAllowed) {
                            showNotif("الكمية المطلوبة تتعدى المتوفر في المخزن", "warning");
                            return;
                          }
                          setCart(prev => prev.map(ci => {
                            if (ci.productId === item.productId) {
                              const total = ci.movement_type === 'sale' ? (item.unit === 'g' ? (val * ci.price / 1000) : (val * ci.price)) : 0;
                              return { ...ci, qty: val, total };
                            }
                            return ci;
                          }));
                        }}
                        style={{
                          width: 44,
                          background: 'rgba(20, 20, 30, 0.6)',
                          border: '1px solid rgba(255,255,255,0.08)',
                          borderRadius: 'var(--radius-sm)',
                          color: 'var(--text)',
                          padding: '2px 2px',
                          textAlign: 'center',
                          fontFamily: 'inherit',
                          fontSize: 12,
                          fontWeight: 700,
                          outline: 'none'
                        }}
                      />
                      <button className="qty-btn" style={{ width: 24, height: 24, borderRadius: 6, border: '1px solid var(--gold)', color: 'var(--gold)', fontWeight: 'bold' }} onClick={() => updateQty(item.productId, 1)}>+</button>
                    </div>

                    {/* Right part: Delete Button */}
                    <button className="btn-icon" style={{ 
                      width: 26, 
                      height: 26, 
                      borderRadius: '50%', 
                      color: 'var(--red)', 
                      borderColor: 'transparent',
                      background: 'rgba(224,90,90,0.1)',
                      flexShrink: 0
                    }} onClick={() => removeFromCart(item.productId)} title="إزالة من السلة">
                      <Icon name="close" size={10} />
                    </button>
                  </div>

                  {/* Sub-row for extra controls if weight based or movement type customisation */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 8 }}>
                    {/* Movement Type Toggle */}
                    <div style={{ display: 'flex', background: 'rgba(20, 20, 30, 0.6)', padding: 2, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                      {[['sale', 'بيع'], ['gift', 'هدية'], ['waste', 'هالك']].map(([type, label]) => {
                        const active = (item.movement_type || 'sale') === type;
                        let activeColor = 'var(--gold)';
                        let activeBg = 'rgba(212, 175, 55, 0.15)';
                        if (type === 'gift') { activeColor = 'var(--green)'; activeBg = 'rgba(76, 175, 133, 0.15)'; }
                        if (type === 'waste') { activeColor = 'var(--red)'; activeBg = 'rgba(224, 90, 90, 0.15)'; }
                        return (
                          <button 
                            key={type} 
                            onClick={() => setCart(prev => prev.map(ci => ci.productId === item.productId ? { 
                              ...ci, 
                              movement_type: type, 
                              price: type === 'sale' ? (ci.price || 0) : 0, 
                              total: type === 'sale' ? (ci.unit === 'g' ? (ci.qty * (ci.price || 0) / 1000) : (ci.qty * (ci.price || 0))) : 0,
                              isCustomPrice: type === 'sale' ? ci.isCustomPrice : false
                            } : ci))}
                            style={{
                              border: 'none',
                              background: active ? activeBg : 'transparent',
                              color: active ? activeColor : 'var(--text3)',
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: 4,
                              cursor: 'pointer',
                              transition: 'all 0.15s'
                            }}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Unit selection or total item sum */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {(item.unit === 'kg' || item.unit === 'g') ? (
                        <button 
                          onClick={() => toggleUnit(item.productId)}
                          style={{
                            border: '1px solid var(--border)',
                            background: 'rgba(20, 20, 30, 0.6)',
                            color: 'var(--gold)',
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '3px 6px',
                            borderRadius: 4,
                            cursor: 'pointer'
                          }}
                        >
                          {item.unit === 'g' ? 'جرام' : 'كيلو'}
                        </button>
                      ) : (
                        <span 
                          style={{
                            border: '1px solid var(--border)',
                            background: 'rgba(255,255,255,0.02)',
                            color: 'var(--text3)',
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '3px 6px',
                            borderRadius: 4,
                            minHeight: 20,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          قطعة
                        </span>
                      )}
                      <span style={{ fontWeight: 800, fontSize: 13, color: 'var(--gold)', minWidth: 60, textAlign: 'left' }}>
                        {formatCurrency(item.total)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="cart-footer">
            {/* Compact discount + payment in one row */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, background: 'rgba(20,20,30,0.6)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '0 10px', height: 38 }}>
                <label style={{ fontSize: 11, color: 'var(--text3)', whiteSpace: 'nowrap', fontWeight: 600 }}>خصم</label>
                <input
                  type="number" min="0" value={discount}
                  onChange={e => setDiscount(+e.target.value)}
                  placeholder="0"
                  style={{ flex: 1, background: 'transparent', border: 'none', color: 'var(--gold)', fontSize: 13, fontWeight: 700, outline: 'none', textAlign: 'center', width: '100%' }}
                />
                <span style={{ fontSize: 10, color: 'var(--text3)' }}>ج.م</span>
              </div>
              <div style={{ flex: 2, position: 'relative' }}>
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value)}
                  style={{
                    width: '100%', height: 38,
                    background: 'rgba(20,20,30,0.8)',
                    border: '1px solid rgba(212,175,55,0.35)',
                    borderRadius: 'var(--radius-sm)',
                    color: '#fff', fontSize: 13, fontWeight: 700,
                    padding: '0 32px 0 10px',
                    outline: 'none', cursor: 'pointer',
                    appearance: 'none', WebkitAppearance: 'none',
                    backgroundImage: 'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'16\' height=\'16\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23D4AF37\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><polyline points=\'6 9 12 15 18 9\'></polyline></svg>")',
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'left 8px center',
                    backgroundSize: '14px'
                  }}
                >
                  {PAYMENT_METHODS.map(m => (
                    <option key={m.id} value={m.id} style={{ background: 'var(--bg2)', color: '#fff' }}>{m.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ padding: "10px 0", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", marginBottom: 10 }}>
              <div className="total-row" style={{ fontSize: 12 }}><span>المجموع الفرعي</span><span>{formatCurrency(subtotal)}</span></div>
              {discountAmt > 0 && <div className="total-row" style={{ color: "var(--green)", fontSize: 12 }}><span>خصم</span><span>- {formatCurrency(discountAmt)}</span></div>}
              {remaining > 0 && <div className="total-row" style={{ color: "var(--red)", fontSize: 12 }}><span>متبقي</span><span>{formatCurrency(remaining)}</span></div>}
              <div className="total-row" style={{ marginTop: 6 }}><span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text)' }}>الإجمالي</span><span className="total-final">{formatCurrency(total)}</span></div>
            </div>

            <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center", padding: "14px" }} onClick={handleCheckout} disabled={cart.length === 0}>
              <Icon name="check" size={18} /> إتمام البيع وطباعة الفاتورة
            </button>
          </div>
        </div>
      </div>

      {showSuccess && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <span className="modal-title">✅ تم إنشاء الفاتورة بنجاح</span>
              <button className="btn-icon" onClick={() => setShowSuccess(null)}><Icon name="close" size={16} /></button>
            </div>
            <div className="modal-body">
              <div style={{ textAlign: "center", marginBottom: 24 }}>
                <div style={{ marginBottom: 16 }}>
                  <img src="/logo.jpg" alt="Ash Pure" style={{ height: 64, objectFit: "contain", borderRadius: 8 }} />
                  <div style={{ fontSize: 20, fontWeight: 900, color: "var(--text)", marginTop: 8, letterSpacing: 1 }}>ASH PURE</div>
                  <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>العناية الفائقة بالشعر</div>
                </div>
                <div style={{ fontSize: 22, fontWeight: 800, color: "var(--gold)", marginTop: 12 }}>{showSuccess.id}</div>
                <div style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>{formatCurrency(showSuccess.total)}</div>
                <div style={{ color: "var(--text2)", marginTop: 4 }}>{showSuccess.customerName} • {formatDate(showSuccess.date)}</div>
              </div>
              <div style={{ background: "var(--card)", borderRadius: "var(--radius-sm)", padding: 16, marginBottom: 16 }}>
                {showSuccess.items.map((item, i) => {
                  const prod = products.find(p => p.id === item.productId);
                  const saleUnit = prod ? prod.sale_unit : 'weight';
                  return (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 13 }}>
                      <span>{item.name} × {formatQty(item.qty, saleUnit)}</span>
                      <span>{formatCurrency(item.total)}</span>
                    </div>
                  );
                })}
              </div>
              {/* Totals breakdown */}
              <div style={{ background: "var(--card)", borderRadius: "var(--radius-sm)", padding: "12px 16px", marginBottom: 16, display: "flex", flexDirection: "column", gap: 6 }}>
                {showSuccess.discount > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--text2)" }}>
                    <span>المجموع قبل الخصم</span>
                    <span>{formatCurrency(showSuccess.subtotal)}</span>
                  </div>
                )}
                {showSuccess.discount > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--green)", fontWeight: 700 }}>
                    <span>خصم ✨</span>
                    <span>- {formatCurrency(showSuccess.discount)}</span>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 900, color: "var(--gold)", borderTop: showSuccess.discount > 0 ? "1px solid var(--border)" : "none", paddingTop: showSuccess.discount > 0 ? 8 : 0, marginTop: showSuccess.discount > 0 ? 4 : 0 }}>
                  <span>الإجمالي</span>
                  <span>{formatCurrency(showSuccess.total)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text3)", marginTop: 2 }}>
                  <span>طريقة الدفع</span>
                  <span>{PAYMENT_METHODS.find(m => m.id === showSuccess.paymentMethod)?.label || showSuccess.paymentMethod}</span>
                </div>
              </div>
            </div>
            <div className="modal-footer" style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "space-between", width: "100%" }}>
              <div style={{ display: "flex", gap: 6 }}>
                <button className="btn btn-secondary" onClick={() => downloadInvoicePDF(showSuccess, false, products)} style={{ background: "var(--card)", border: "1px solid var(--border)", color: "var(--text)" }}>
                  <Icon name="download" size={16} /> تحميل PDF
                </button>
                <button className="btn btn-secondary" onClick={() => handleShareInvoice(showSuccess)} disabled={isSharing} style={{ background: "var(--gold-bg)", color: "var(--gold)", border: "1px solid var(--gold)" }}>
                  <Icon name="link" size={16} /> {isSharing ? "جاري الرفع..." : "مشاركة و WhatsApp"}
                </button>
              </div>
              <button className="btn btn-primary" onClick={() => setShowSuccess(null)}>إغلاق</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== CUSTOMERS ====================
function CustomerModal({ customer, onSave, onClose }) {
  const isCustomInitial = customer ? (customer.type !== "client" && customer.type !== "specialist" && customer.type !== "trader") : false;

  const [form, setForm] = useState(customer || { name: "", phone: "", address: "", type: "client", priceKey: "clientPrice", notes: "" });
  const [isCustomSelected, setIsCustomSelected] = useState(isCustomInitial);
  const [customTypeName, setCustomTypeName] = useState(isCustomInitial ? customer.type : "");

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleTypeChange = (val) => {
    if (val === "custom") {
      setIsCustomSelected(true);
      const newTypeName = customTypeName || "عميل مخصص";
      setForm(f => ({ ...f, type: newTypeName, priceKey: f.priceKey || "clientPrice" }));
    } else {
      setIsCustomSelected(false);
      const standardPriceKeys = { client: "clientPrice", specialist: "specialistPrice", trader: "traderPrice" };
      setForm(f => ({ ...f, type: val, priceKey: standardPriceKeys[val] }));
    }
  };

  const handleCustomNameChange = (val) => {
    setCustomTypeName(val);
    setForm(f => ({ ...f, type: val }));
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{customer ? "تعديل العميل" : "إضافة عميل جديد"}</span>
          <button className="btn-icon" onClick={onClose}><Icon name="close" size={16} /></button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">الاسم *</label>
            <input className="form-control" value={form.name} onChange={e => set("name", e.target.value)} placeholder="اسم العميل أو الشركة" />
          </div>
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">رقم الهاتف</label>
              <input className="form-control" value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="01xxxxxxxxx" />
            </div>
            <div className="form-group">
              <label className="form-label">نوع العميل</label>
              <select className="form-control" value={isCustomSelected ? "custom" : form.type} onChange={e => handleTypeChange(e.target.value)}>
                {CUSTOMER_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                <option value="custom">نوع مخصص...</option>
              </select>
            </div>
          </div>

          {isCustomSelected && (
            <div className="grid grid-2" style={{ animation: "slideUp 0.2s", background: "var(--card)", padding: 12, borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", marginBottom: 16 }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">اسم النوع المخصص *</label>
                <input className="form-control" value={customTypeName} onChange={e => handleCustomNameChange(e.target.value)} placeholder="مثال: موزع، VIP، خارجي" />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">فئة السعر المطبقة</label>
                <select className="form-control" value={form.priceKey || "clientPrice"} onChange={e => set("priceKey", e.target.value)}>
                  <option value="clientPrice">سعر العميل العادي</option>
                  <option value="specialistPrice">سعر المتخصصة</option>
                  <option value="traderPrice">سعر التاجر</option>
                </select>
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">العنوان</label>
            <input className="form-control" value={form.address} onChange={e => set("address", e.target.value)} placeholder="المدينة - المنطقة" />
          </div>
          <div className="form-group">
            <label className="form-label">ملاحظات</label>
            <textarea className="form-control" value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="أي ملاحظات خاصة..." />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>إلغاء</button>
          <button className="btn btn-primary" onClick={() => { if (!form.name) return; onSave({ ...form, id: customer?.id || Date.now(), balance: customer?.balance || 0, totalPurchases: customer?.totalPurchases || 0 }); }}>
            <Icon name="check" size={16} />{customer ? "تحديث" : "إضافة"}
          </button>
        </div>
      </div>
    </div>
  );
}

function CustomersPage({ customers, setCustomers, invoices, showNotif, customerTypes, reloadData }) {
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("الكل");
  const [viewCustomer, setViewCustomer] = useState(null);

  const filtered = customers.filter(c =>
    (typeFilter === "الكل" || c.type === typeFilter) &&
    (c.name.includes(search) || c.phone.includes(search))
  );

  const getCustomerInvoices = (id) => invoices.filter(inv => inv.customerId === id);

  const handleSave = async (c) => {
    const cleanName = String(c.name || "").replace(/\s+/g, " ").trim();
    const cleanPhone = String(c.phone || "").replace(/\s+/g, "");
    if (!cleanName) { showNotif("أدخل اسم العميل", "warning"); return; }
    const isEdit = !!customers.find(x => x.id === c.id);
    // Block duplicates (same name ignoring extra spaces, or same phone)
    const orig = isEdit ? customers.find(x => x.id === c.id) : null;
    const changed = !orig || String(orig.name || "").replace(/\s+/g, " ").trim() !== cleanName || String(orig.phone || "").replace(/\s+/g, "") !== cleanPhone;
    const dup = !changed ? null : customers.find(x => x.id !== c.id && (
      String(x.name || "").replace(/\s+/g, " ").trim() === cleanName ||
      (cleanPhone && String(x.phone || "").replace(/\s+/g, "") === cleanPhone)
    ));
    if (dup) { showNotif(`العميل "${dup.name.trim()}" موجود بالفعل — لا يمكن تكرار الاسم أو رقم الهاتف`, "warning"); return; }
    const payload = { name: cleanName, phone: cleanPhone, address: c.address, type: c.type, notes: c.notes };
    if (isEdit) {
      const { error } = await supabase.from("customers").update(payload).eq("id", c.id);
      if (error) { showNotif("خطأ: " + error.message, "error"); return; }
      showNotif("تم تحديث بيانات العميل", "success");
    } else {
      const { error } = await supabase.from("customers").insert({ ...payload, balance: 0, total_purchases: 0 });
      if (error) { showNotif("خطأ: " + error.message, "error"); return; }
      showNotif("تم إضافة العميل بنجاح", "success");
    }
    setModal(null);
    if (reloadData) reloadData();
  };

  const typeLabel = (type) => customerTypes.find(t => t.id === type)?.label || type;
  const typeBadge = (type) => {
    if (type === "trader") return "badge-gold";
    if (type === "specialist") return "badge-purple";
    if (type === "client") return "badge-blue";
    return "badge-gold";
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 10 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800 }}>إدارة العملاء</h2>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>{customers.length} عميل مسجل</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal("new")}><Icon name="plus" size={16} />إضافة عميل</button>
      </div>

      <div className="card" style={{ marginBottom: 16, padding: "14px 20px" }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
            <Icon name="search" size={16} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث بالاسم أو الهاتف..." />
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {["الكل", ...customerTypes.map(t => t.label)].map((label, i) => {
              const typeId = i === 0 ? "الكل" : customerTypes[i - 1].id;
              return (
                <button key={label} className={`btn btn-sm ${typeFilter === typeId ? "btn-primary" : "btn-secondary"}`} onClick={() => setTypeFilter(typeId)}>{label}</button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>العميل</th><th>النوع</th><th>الهاتف</th><th>العنوان</th><th>إجمالي المشتريات</th><th>الرصيد المتبقي</th><th>إجراءات</th></tr>
            </thead>
            <tbody>
              {filtered.map(c => (
                <tr key={c.id}>
                  <td data-label="العميل">
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg, var(--gold), var(--gold-dark))", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14, color: "#000" }}>
                        {c.name.charAt(0)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</div>
                        {c.notes && <div style={{ fontSize: 11, color: "var(--text3)" }}>{c.notes}</div>}
                      </div>
                    </div>
                  </td>
                  <td data-label="النوع"><span className={`badge ${typeBadge(c.type)}`}>{typeLabel(c.type)}</span></td>
                  <td data-label="الهاتف" style={{ direction: "ltr", textAlign: "right" }}>{c.phone}</td>
                  <td data-label="العنوان" style={{ color: "var(--text2)", fontSize: 12 }}>{c.address}</td>
                  <td data-label="إجمالي المشتريات" style={{ color: "var(--gold)", fontWeight: 600 }}>{formatCurrency(c.totalPurchases)}</td>
                  <td data-label="الرصيد المتبقي">
                    {c.balance > 0
                      ? <span className="badge badge-red">{formatCurrency(c.balance)}</span>
                      : <span className="badge badge-green">لا يوجد</span>}
                  </td>
                  <td data-label="إجراءات">
                    <div style={{ display: "flex", gap: 6 }}>
                      <button className="btn-icon" onClick={() => setViewCustomer(c)} title="عرض"><Icon name="eye" size={14} /></button>
                      <button className="btn-icon" onClick={() => setModal(c)} title="تعديل"><Icon name="edit" size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {(modal === "new" || (modal && modal.id)) && (
        <CustomerModal customer={modal === "new" ? null : modal} onSave={handleSave} onClose={() => setModal(null)} />
      )}

      {viewCustomer && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setViewCustomer(null)}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <span className="modal-title">ملف العميل — {viewCustomer.name}</span>
              <button className="btn-icon" onClick={() => setViewCustomer(null)}><Icon name="close" size={16} /></button>
            </div>
            <div className="modal-body">
              <div className="grid grid-3" style={{ marginBottom: 20 }}>
                {[
                  { label: "النوع", value: typeLabel(viewCustomer.type) },
                  { label: "الهاتف", value: viewCustomer.phone },
                  { label: "العنوان", value: viewCustomer.address },
                  { label: "إجمالي المشتريات", value: formatCurrency(viewCustomer.totalPurchases) },
                  { label: "الرصيد المتبقي", value: formatCurrency(viewCustomer.balance) },
                  { label: "عدد الفواتير", value: getCustomerInvoices(viewCustomer.id).length },
                ].map((s, i) => (
                  <div key={i} className="card" style={{ padding: "12px 16px" }}>
                    <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 4 }}>{s.label}</div>
                    <div style={{ fontWeight: 700, color: "var(--gold)" }}>{s.value || "—"}</div>
                  </div>
                ))}
              </div>
              <div className="section-title">سجل الفواتير</div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>المبلغ</th><th>الحالة</th></tr></thead>
                  <tbody>
                    {getCustomerInvoices(viewCustomer.id).length === 0 ? (
                      <tr><td colSpan={4} style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>لا توجد فواتير</td></tr>
                    ) : getCustomerInvoices(viewCustomer.id).map(inv => (
                      <tr key={inv.id}>
                        <td style={{ color: "var(--gold)", fontWeight: 600 }}>{inv.id}</td>
                        <td>{formatDate(inv.date)}</td>
                        <td>{formatCurrency(inv.total)}</td>
                        <td><span className={`badge ${inv.status === "paid" ? "badge-green" : "badge-red"}`}>{inv.status === "paid" ? "مدفوعة" : "آجل"}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ marginTop: 16 }}>
                <CustomerSpecialPrices customerId={viewCustomer.id} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== EDIT INVOICE ====================
function EditInvoiceModal({ invoice, customers, products, customerTypes, showNotif, onClose, onSaved }) {
  const [customerId, setCustomerId] = useState(invoice.customerId || "");
  const [customerName, setCustomerName] = useState(invoice.customerName || "");
  const [customerPhone, setCustomerPhone] = useState(invoice.customerPhone || "");
  const [customerType, setCustomerType] = useState(invoice.customerType || "client");
  const [discount, setDiscount] = useState(Number(invoice.discount) || 0);
  const [tax, setTax] = useState(Number(invoice.tax) || 0);
  const [items, setItems] = useState(() => (invoice.items || []).map(i => ({
    productId: i.productId, name: i.name, qty: Number(i.qty), price: Number(i.price) || 0,
    movement_type: i.movement_type || "sale",
  })));
  const [productSearch, setProductSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const priceKey = customerTypes.find(t => t.id === customerType)?.priceKey || "clientPrice";

  const pickCustomer = (id) => {
    setCustomerId(id);
    if (!id) { setCustomerName("عميل نقدي"); return; }
    const c = customers.find(x => x.id === id);
    if (c) {
      setCustomerName(c.name);
      setCustomerPhone(c.phone || "");
      setCustomerType(c.type || customerType);
    }
  };

  const updateItem = (idx, patch) => setItems(prev => prev.map((it, i) => i === idx ? { ...it, ...patch } : it));
  const removeItem = (idx) => setItems(prev => prev.filter((_, i) => i !== idx));

  const addProduct = (p) => {
    setItems(prev => {
      const existing = prev.findIndex(it => it.productId === p.id && it.movement_type === "sale");
      if (existing >= 0) return prev.map((it, i) => i === existing ? { ...it, qty: Number((it.qty + 1).toFixed(3)) } : it);
      return [...prev, { productId: p.id, name: p.name, qty: 1, price: Number(p[priceKey] || p.clientPrice || 0), movement_type: "sale" }];
    });
    setProductSearch("");
  };

  const oldQtyByProduct = {};
  (invoice.items || []).forEach(i => { oldQtyByProduct[i.productId] = (oldQtyByProduct[i.productId] || 0) + Number(i.qty); });
  const usedByProduct = {};
  items.forEach(i => { usedByProduct[i.productId] = (usedByProduct[i.productId] || 0) + (Number(i.qty) || 0); });
  const stockProblem = (pid) => {
    const p = products.find(x => x.id === pid);
    if (!p) return false;
    return usedByProduct[pid] > Number(p.qty) + (oldQtyByProduct[pid] || 0) + 1e-9;
  };

  const lineTotal = (i) => i.movement_type === "sale" ? Math.round((Number(i.qty) || 0) * (Number(i.price) || 0) * 100) / 100 : 0;
  const subtotal = items.reduce((s, i) => s + lineTotal(i), 0);
  const disc = Math.max(Number(discount) || 0, 0);
  const taxPct = Math.max(Number(tax) || 0, 0);
  const total = Math.max(Math.round((subtotal - disc + ((subtotal - disc) * taxPct) / 100) * 100) / 100, 0);

  const matches = productSearch.trim()
    ? products.filter(p => (p.name || "").includes(productSearch.trim()) || (p.sku || "").includes(productSearch.trim()) || (p.barcode || "").includes(productSearch.trim())).slice(0, 6)
    : [];

  const handleSave = async () => {
    if (items.length === 0) return showNotif("يجب أن تحتوي الفاتورة على منتج واحد على الأقل", "warning");
    if (items.some(i => !(Number(i.qty) > 0))) return showNotif("الكمية يجب أن تكون أكبر من صفر", "warning");
    if (items.some(i => stockProblem(i.productId))) return showNotif("الكمية المطلوبة أكبر من المخزون المتاح", "warning");
    setSaving(true);
    try {
      const { error } = await supabase.rpc("update_invoice", {
        p_invoice_id: invoice.id,
        p_customer_id: customerId || null,
        p_customer_name: customerName,
        p_customer_type: customerType,
        p_customer_phone: customerPhone,
        p_discount: disc,
        p_tax: taxPct,
        p_items: items.map(i => ({
          product_id: i.productId, name: i.name, qty: Number(i.qty),
          price: i.movement_type === "sale" ? Number(i.price) || 0 : 0, movement_type: i.movement_type,
        })),
      });
      if (error) throw new Error(error.message);
      showNotif(`تم تعديل الفاتورة ${invoice.id} بنجاح`, "success");
      await onSaved();
      onClose();
    } catch (err) {
      showNotif("فشل تعديل الفاتورة: " + err.message, "error");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const unitLabel = (pid) => (products.find(x => x.id === pid)?.sale_unit === "weight" ? "كجم" : "قطعة");

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && !saving && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <span className="modal-title">تعديل الفاتورة {invoice.id}</span>
          <button className="btn-icon" onClick={onClose} disabled={saving}><Icon name="close" size={16} /></button>
        </div>
        <div className="modal-body" style={{ overflowY: "auto" }}>
          <div className="grid grid-2" style={{ marginBottom: 16 }}>
            <div className="form-group">
              <label className="form-label">العميل</label>
              <select className="form-control" value={customerId} onChange={e => pickCustomer(e.target.value)}>
                <option value="">عميل نقدي (بدون حساب)</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}{c.phone ? ` - ${c.phone}` : ""}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">اسم العميل على الفاتورة</label>
              <input className="form-control" value={customerName} onChange={e => setCustomerName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">رقم الهاتف</label>
              <input className="form-control" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} placeholder="01xxxxxxxxx" />
            </div>
            <div className="form-group">
              <label className="form-label">نوع العميل (للأسعار)</label>
              <select className="form-control" value={customerType} onChange={e => setCustomerType(e.target.value)}>
                {customerTypes.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group" style={{ position: "relative", marginBottom: 12 }}>
            <label className="form-label">إضافة منتج</label>
            <input className="form-control" value={productSearch} onChange={e => setProductSearch(e.target.value)} placeholder="ابحث بالاسم أو الباركود..." />
            {matches.length > 0 && (
              <div style={{ position: "absolute", insetInline: 0, top: "100%", zIndex: 5, background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 8, maxHeight: 220, overflowY: "auto" }}>
                {matches.map(p => (
                  <div key={p.id} onClick={() => addProduct(p)} style={{ padding: "8px 12px", cursor: "pointer", display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <span>{p.name}</span>
                    <span style={{ color: "var(--text3)", fontSize: 12 }}>متاح: {p.qty}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="table-wrap" style={{ marginBottom: 16 }}>
            <table>
              <thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th><th></th></tr></thead>
              <tbody>
                {items.map((it, idx) => (
                  <tr key={idx}>
                    <td>
                      <span>{it.name}</span>
                      {it.movement_type === "gift" && <span style={{ marginInlineStart: 6, padding: "2px 6px", borderRadius: 6, background: "#1E90FF", color: "#fff", fontSize: 12 }}>هدية</span>}
                      {it.movement_type === "waste" && <span style={{ marginInlineStart: 6, padding: "2px 6px", borderRadius: 6, background: "#FF4D4F", color: "#fff", fontSize: 12 }}>هالك</span>}
                      {stockProblem(it.productId) && <div style={{ color: "var(--red)", fontSize: 11 }}>الكمية أكبر من المخزون المتاح</div>}
                    </td>
                    <td style={{ minWidth: 110 }}>
                      <input className="form-control" type="number" min="0" step="any" value={it.qty}
                        onChange={e => updateItem(idx, { qty: e.target.value === "" ? "" : Number(e.target.value) })} />
                      <div style={{ color: "var(--text3)", fontSize: 11 }}>{unitLabel(it.productId)}</div>
                    </td>
                    <td style={{ minWidth: 110 }}>
                      <input className="form-control" type="number" min="0" step="any" value={it.movement_type === "sale" ? it.price : 0}
                        disabled={it.movement_type !== "sale"}
                        onChange={e => updateItem(idx, { price: e.target.value === "" ? "" : Number(e.target.value) })} />
                    </td>
                    <td style={{ fontWeight: 600, color: "var(--gold)" }}>{formatCurrency(lineTotal(it))}</td>
                    <td><button className="btn-icon" onClick={() => removeItem(idx)} title="حذف المنتج" style={{ color: "var(--red)" }}><Icon name="trash" size={14} /></button></td>
                  </tr>
                ))}
                {items.length === 0 && <tr><td colSpan={5} style={{ textAlign: "center", color: "var(--text3)" }}>لا توجد منتجات في الفاتورة</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="grid grid-2" style={{ marginBottom: 12 }}>
            <div className="form-group">
              <label className="form-label">الخصم (ج.م)</label>
              <input className="form-control" type="number" min="0" step="any" value={discount} onChange={e => setDiscount(e.target.value === "" ? "" : Number(e.target.value))} />
            </div>
            <div className="form-group">
              <label className="form-label">الضريبة (%)</label>
              <input className="form-control" type="number" min="0" step="any" value={tax} onChange={e => setTax(e.target.value === "" ? "" : Number(e.target.value))} />
            </div>
          </div>

          <div style={{ background: "var(--card)", borderRadius: "var(--radius-sm)", padding: 16 }}>
            <div className="total-row"><span>المجموع الفرعي</span><span>{formatCurrency(subtotal)}</span></div>
            {disc > 0 && <div className="total-row" style={{ color: "var(--green)" }}><span>خصم</span><span>- {formatCurrency(disc)}</span></div>}
            {taxPct > 0 && <div className="total-row"><span>ضريبة ({taxPct}%)</span><span>{formatCurrency(total - (subtotal - disc))}</span></div>}
            <div className="total-row" style={{ fontSize: 16, fontWeight: 800, marginTop: 8, paddingTop: 8, borderTop: "1px solid var(--border)" }}>
              <span>الإجمالي بعد التعديل</span><span style={{ color: "var(--gold)" }}>{formatCurrency(total)}</span>
            </div>
          </div>
          <p style={{ color: "var(--text3)", fontSize: 12, marginTop: 10 }}>
            عند الحفظ يتم تعديل المخزون ورصيد العميل تلقائياً حسب التغييرات.
          </p>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>إلغاء</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? "جاري الحفظ..." : "حفظ التعديلات"}</button>
        </div>
      </div>
    </div>
  );
}

// ==================== INVOICES ====================
function InvoicesPage({ invoices, customers, showNotif, customerTypes, products, reloadData }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("الكل");
  const [viewInvoice, setViewInvoice] = useState(null);
  const [isSharing, setIsSharing] = useState(false);
  const [refundInvoice, setRefundInvoice] = useState(null);
  const [refunding, setRefunding] = useState(false);
  const [editInvoice, setEditInvoice] = useState(null);
  const [payInvoice, setPayInvoice] = useState(null);
  const [payForm, setPayForm] = useState({ amount: "", method: "cash", note: "" });
  const [paying, setPaying] = useState(false);
  const [viewPayments, setViewPayments] = useState([]);

  // Load payment history for the invoice being viewed (fails softly if the table isn't created yet)
  useEffect(() => {
    if (!viewInvoice) { setViewPayments([]); return; }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.from("invoice_payments").select("*").eq("invoice_id", viewInvoice.id).order("paid_at", { ascending: true });
      if (!cancelled) setViewPayments(error ? [] : (data || []));
    })();
    return () => { cancelled = true; };
  }, [viewInvoice]);

  const openPayModal = (inv) => {
    setPayForm({ amount: "", method: "cash", note: "" });
    setPayInvoice(inv);
  };

  const submitPayment = async () => {
    if (!payInvoice) return;
    const amt = Math.round((Number(payForm.amount) || 0) * 100) / 100;
    if (amt <= 0) return showNotif("أدخل مبلغاً صحيحاً", "warning");
    if (amt > Math.round(payInvoice.remaining * 100) / 100) return showNotif("المبلغ أكبر من المتبقي على الفاتورة", "warning");
    setPaying(true);
    try {
      const { data, error } = await supabase.rpc("record_invoice_payment", {
        p_invoice_id: payInvoice.id, p_amount: amt, p_method: payForm.method, p_note: payForm.note || null,
      });
      if (error) throw new Error("فشل تسجيل الدفعة: " + error.message);
      showNotif(data?.status === "paid"
        ? `✅ تم سداد الفاتورة ${payInvoice.id} بالكامل`
        : `تم تسجيل دفعة ${formatCurrency(amt)} — المتبقي ${formatCurrency(data?.remaining ?? 0)}`, "success");
      setPayInvoice(null);
      setViewInvoice(null);
      if (reloadData) await reloadData();
    } catch (err) {
      showNotif(err.message, "error");
    } finally {
      setPaying(false);
    }
  };

  const executeRefund = async () => {
    if (!refundInvoice) return;
    setRefunding(true);
    try {
      // Refund runs server-side (SECURITY DEFINER RPC): invoice status, stock and customer balance in one transaction
      const { error: rpcErr } = await supabase.rpc("refund_invoice", { p_invoice_id: refundInvoice.id });
      if (rpcErr) throw new Error("فشل إرجاع الفاتورة: " + rpcErr.message);

      showNotif(`تم إرجاع الفاتورة ${refundInvoice.id} بنجاح وإعادة المنتجات للمخزون`, "success");
      setRefundInvoice(null);
      if (reloadData) await reloadData();
    } catch (err) {
      showNotif(err.message, "error");
      console.error(err);
    } finally {
      setRefunding(false);
    }
  };

  const handleRefundClick = (invoice) => {
    setRefundInvoice(invoice);
  };

  const handleShareInvoice = async (invoice) => {
    setIsSharing(true);
    try {
      showNotif("جاري توليد ملف الـ PDF... ⏳", "info");
      const pdfBlob = await downloadInvoicePDF(invoice, true, products);

      let shareUrl = null;
      const fileName = `invoice-${invoice.id}-${Date.now()}.pdf`;

      // محاولة 1: Supabase bucket 'invoices'
      const { error: uploadError1 } = await supabase.storage
        .from('invoices')
        .upload(fileName, pdfBlob, { contentType: 'application/pdf', upsert: true });

      if (!uploadError1) {
        const { data: { publicUrl } } = supabase.storage.from('invoices').getPublicUrl(fileName);
        shareUrl = publicUrl;
      } else {
        console.warn("invoices bucket failed:", uploadError1.message);

        // محاولة 2: Supabase bucket 'public'
        const { error: uploadError2 } = await supabase.storage
          .from('public')
          .upload(`invoices/${fileName}`, pdfBlob, { contentType: 'application/pdf', upsert: true });

        if (!uploadError2) {
          const { data: { publicUrl } } = supabase.storage.from('public').getPublicUrl(`invoices/${fileName}`);
          shareUrl = publicUrl;
        } else {
          console.warn("public bucket failed:", uploadError2.message);

          // محاولة 3: file.io (سيرفس مجاني بدون إعداد)
          try {
            const fileioForm = new FormData();
            fileioForm.append("file", pdfBlob, fileName);
            const fileioRes = await fetch("https://file.io/?expires=7d", {
              method: "POST",
              body: fileioForm
            });
            const fileioData = await fileioRes.json();
            if (fileioData.success && fileioData.link) {
              shareUrl = fileioData.link;
              console.log("file.io upload success:", shareUrl);
            }
          } catch (fileioErr) {
            console.warn("file.io failed:", fileioErr.message);
          }
        }
      }

      const phone = (invoice.customerPhone || invoice.customer_phone || "").replace(/\D/g, "");
      if (!phone) {
        showNotif("رقم هاتف العميل غير متوفر. يرجى إضافة رقم الهاتف للعميل أولاً.", "error");
        return;
      }

      const itemsList = (invoice.items || []).map((it, i) => `   ${i+1}. ${it.name} × ${it.qty} = ${it.total ?? (it.price * it.qty)} ج.م`).join("\n");
      const invoiceDetails = `🧾 *فاتورة ASH PURE*
━━━━━━━━━━━━━━━━
👤 *العميل:* ${invoice.customerName || "عميلنا العزيز"}
🔢 *رقم الفاتورة:* ${invoice.id}
📅 *التاريخ:* ${invoice.date || ""}
━━━━━━━━━━━━━━━━
🛒 *المنتجات:*
${itemsList || "   -"}
━━━━━━━━━━━━━━━━
💰 *الإجمالي:* ${invoice.total} ج.م
✅ *المدفوع:* ${invoice.paid ?? invoice.total} ج.م
⏳ *المتبقي:* ${invoice.remaining ?? 0} ج.م
💳 *طريقة الدفع:* ${invoice.paymentMethod || "كاش"}
📦 *الحالة:* ${invoice.status === "paid" ? "مدفوعة ✅" : "آجل ⏳"}
━━━━━━━━━━━━━━━━`;

      let message;
      if (shareUrl) {
        try { await navigator.clipboard.writeText(shareUrl); } catch {}
        showNotif("تم توليد الرابط ✅ جاري فتح واتساب...", "success");
        message = `السلام عليكم ورحمة الله وبركاته 👋
الأستاذ / *${invoice.customerName || "عميلنا الكريم"}*

نشكر حضرتك على تعاملك مع *شركة ASH PURE* 🌟
يسعدنا إرسال فاتورتك رقم *${invoice.id}*

${invoiceDetails}

📎 *رابط تحميل الفاتورة:*
${shareUrl}

نتطلع لاستمرار تعاملك معنا 🤝
_شركة ASH PURE_`;
      } else {
        showNotif("تم إرسال تفاصيل الفاتورة عبر واتساب ✅", "success");
        message = `السلام عليكم ورحمة الله وبركاته 👋
الأستاذ / *${invoice.customerName || "عميلنا الكريم"}*

نشكر حضرتك على تعاملك مع *شركة ASH PURE* 🌟
يسعدنا إرسال فاتورتك رقم *${invoice.id}*

${invoiceDetails}

نتطلع لاستمرار تعاملك معنا 🤝
_شركة ASH PURE_`;
      }

      await navigator.clipboard.writeText(message);
      showNotif("✅ تم نسخ الرسالة! افتح واتساب والصقها", "success");

    } catch (e) {
      console.error("handleShareInvoice error:", e);
      showNotif(`فشل مشاركة الفاتورة: ${e?.message || "خطأ غير متوقع"}`, "error");
    } finally {
      setIsSharing(false);
    }
  };

  const filtered = invoices.filter(inv =>
    (statusFilter === "الكل" || 
     (statusFilter === "مدفوعة" && inv.status === "paid") || 
     (statusFilter === "مرتجع" && inv.status === "refunded") ||
     (statusFilter === "آجل" && inv.status !== "paid" && inv.status !== "refunded")) &&
    (inv.id.includes(search) || inv.customerName.includes(search))
  );

  const paymentLabel = (m) => PAYMENT_METHODS.find(x => x.id === m)?.label || m;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800 }}>إدارة الفواتير</h2>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>{invoices.length} فاتورة إجمالية</p>
        </div>
        <button className="btn btn-secondary"><Icon name="download" size={16} />تصدير Excel</button>
      </div>

      <div className="card" style={{ marginBottom: 16, padding: "14px 20px" }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
            <Icon name="search" size={16} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث برقم الفاتورة أو العميل..." />
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {["الكل", "مدفوعة", "آجل", "مرتجع"].map(s => (
              <button key={s} className={`btn btn-sm ${statusFilter === s ? (s === "مرتجع" ? "btn-danger" : "btn-primary") : "btn-secondary"}`} onClick={() => setStatusFilter(s)}>{s}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>رقم الفاتورة</th><th>العميل</th><th>النوع</th><th>المبلغ</th><th>المدفوع</th><th>المتبقي</th><th>طريقة الدفع</th><th>التاريخ</th><th>الحالة</th><th></th></tr>
            </thead>
            <tbody>
              {filtered.map(inv => (
                <tr key={inv.id}>
                  <td data-label="رقم الفاتورة"><span style={{ fontWeight: 700, color: "var(--gold)" }}>{inv.id}</span></td>
                  <td data-label="العميل">{inv.customerName}</td>
                  <td data-label="النوع"><span className="badge badge-blue" style={{ fontSize: 10 }}>{customerTypes.find(t => t.id === inv.customerType)?.label || inv.customerType}</span></td>
                  <td data-label="المبلغ" style={{ fontWeight: 600 }}>{formatCurrency(inv.total)}</td>
                  <td data-label="المدفوع" style={{ color: "var(--green)" }}>{formatCurrency(inv.paid)}</td>
                  <td data-label="المتبقي" style={{ color: inv.remaining > 0 ? "var(--red)" : "var(--text3)" }}>{formatCurrency(inv.remaining)}</td>
                  <td data-label="طريقة الدفع"><span className="tag">{paymentLabel(inv.paymentMethod)}</span></td>
                  <td data-label="التاريخ" style={{ color: "var(--text2)", fontSize: 12 }}>{formatDate(inv.date)}</td>
                  <td data-label="الحالة"><span className={`badge ${inv.status === "paid" ? "badge-green" : inv.status === "partial" ? "badge-gold" : inv.status === "refunded" ? "badge-red" : "badge-red"}`}>{inv.status === "paid" ? "مدفوعة" : inv.status === "partial" ? "جزئي" : inv.status === "refunded" ? "مرتجع" : "آجل"}</span></td>
	                  <td data-label="إجراءات">
	                    <div style={{ display: "flex", gap: 4 }}>
	                      {inv.remaining > 0 && inv.status !== "refunded" && (
	                        <button className="btn-icon" onClick={() => openPayModal(inv)} title="تسجيل دفعة" style={{ color: "var(--green)" }}><Icon name="check" size={14} /></button>
	                      )}
	                      <button className="btn-icon" onClick={() => setViewInvoice(inv)} title="عرض الفاتورة"><Icon name="eye" size={14} /></button>
	                      <button className="btn-icon" onClick={() => downloadInvoicePDF(inv, false, products)} title="تحميل PDF"><Icon name="download" size={14} /></button>
	                      <button className="btn-icon" onClick={() => handleShareInvoice(inv)} disabled={isSharing} title="مشاركة و WhatsApp" style={{ color: "var(--gold)" }}>
	                        <Icon name="link" size={14} />
	                      </button>
	                      {inv.status !== "refunded" && (
	                        <button className="btn-icon" onClick={() => setEditInvoice(inv)} title="تعديل الفاتورة"><Icon name="edit" size={14} /></button>
	                      )}
	                      {inv.status !== "refunded" && (
	                        <button 
	                          className="btn-icon" 
	                          onClick={() => handleRefundClick(inv)} 
	                          title="مرتجع الفاتورة" 
	                          style={{ color: "var(--red)" }}
	                        >
	                          <Icon name="refresh" size={14} />
	                        </button>
	                      )}
	                    </div>
	                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editInvoice && (
        <EditInvoiceModal
          invoice={editInvoice}
          customers={customers}
          products={products}
          customerTypes={customerTypes}
          showNotif={showNotif}
          onClose={() => setEditInvoice(null)}
          onSaved={async () => { if (reloadData) await reloadData(); }}
        />
      )}

      {viewInvoice && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setViewInvoice(null)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">فاتورة {viewInvoice.id}</span>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <button className="btn btn-secondary btn-sm" onClick={() => downloadInvoicePDF(viewInvoice, false, products)} style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
                  <Icon name="download" size={14} /> تحميل PDF
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => handleShareInvoice(viewInvoice)} disabled={isSharing} style={{ background: "var(--gold-bg)", color: "var(--gold)", border: "1px solid var(--gold)" }}>
                  <Icon name="link" size={14} /> {isSharing ? "جاري الرفع..." : "مشاركة و WhatsApp"}
                </button>
                {viewInvoice.status !== "refunded" && (
                  <button className="btn btn-secondary btn-sm" onClick={() => { const inv = viewInvoice; setViewInvoice(null); setEditInvoice(inv); }} style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
                    <Icon name="edit" size={14} /> تعديل
                  </button>
                )}
                {viewInvoice.status !== "refunded" && (
                  <button 
                    className="btn btn-danger btn-sm" 
                    onClick={() => {
                      setViewInvoice(null);
                      handleRefundClick(viewInvoice);
                    }}
                    style={{ background: "rgba(224,90,90,0.15)", color: "var(--red)", border: "1px solid rgba(224,90,90,0.3)" }}
                  >
                    <Icon name="refresh" size={14} /> مرتجع
                  </button>
                )}
                <button className="btn-icon" onClick={() => setViewInvoice(null)}><Icon name="close" size={16} /></button>
              </div>
            </div>
            <div className="modal-body">
              <div style={{ textAlign: "center", marginBottom: 20, padding: "16px 0", borderBottom: "1px solid var(--border)" }}>
                <div className="logo-brand" style={{ fontSize: 24 }}>ASH PURE</div>
                <div style={{ color: "var(--text3)", fontSize: 12 }}>فاتورة ضريبية</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "var(--gold)", marginTop: 8 }}>{viewInvoice.id}</div>
              </div>
              <div className="grid grid-2" style={{ marginBottom: 16 }}>
                <div><div className="form-label">العميل</div><div style={{ fontWeight: 600 }}>{viewInvoice.customerName}</div></div>
                <div><div className="form-label">التاريخ</div><div style={{ fontWeight: 600 }}>{formatDate(viewInvoice.date)}</div></div>
                <div><div className="form-label">طريقة الدفع</div><div style={{ fontWeight: 600 }}>{paymentLabel(viewInvoice.paymentMethod)}</div></div>
                <div><div className="form-label">الحالة</div><span className={`badge ${viewInvoice.status === "paid" ? "badge-green" : viewInvoice.status === "partial" ? "badge-gold" : viewInvoice.status === "refunded" ? "badge-red" : "badge-red"}`}>{viewInvoice.status === "paid" ? "مدفوعة" : viewInvoice.status === "partial" ? "جزئي" : viewInvoice.status === "refunded" ? "مرتجع" : "آجل"}</span></div>
              </div>
              <div className="table-wrap" style={{ marginBottom: 16 }}>
                <table>
                  <thead><tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead>
                  <tbody>
                    {viewInvoice.items.map((item, i) => {
                      const prod = products.find(p => p.id === item.productId) || {};
                      const defaultPrice = viewInvoice.customerType === 'trader' ? prod.traderPrice : viewInvoice.customerType === 'specialist' ? prod.specialistPrice : prod.clientPrice;
                      const isSpecial = defaultPrice != null && item.price !== defaultPrice && item.price > 0;
                      return (
                        <tr key={i}>
                          <td style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <span>{item.name}</span>
                            {item.movement_type === 'gift' && <span style={{ padding: '2px 6px', borderRadius: 6, background: '#1E90FF', color: '#fff', fontSize: 12 }}>هدية</span>}
                            {item.movement_type === 'waste' && <span style={{ padding: '2px 6px', borderRadius: 6, background: '#FF4D4F', color: '#fff', fontSize: 12 }}>هالك</span>}
                            {isSpecial && <span style={{ padding: '2px 6px', borderRadius: 6, background: 'gold', color: '#000', fontSize: 12 }}>سعر خاص</span>}
                          </td>
                          <td>{formatQty(item.qty, prod?.sale_unit)}</td>
                          <td>{item.movement_type === 'sale' ? (isSpecial ? <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span style={{ textDecoration: 'line-through', color: '#888' }}>{formatCurrency(defaultPrice)}</span><span style={{ color: 'gold', fontWeight: 800 }}>{formatCurrency(item.price)}</span></span> : formatCurrency(item.price)) : '-'}</td>
                          <td style={{ fontWeight: 600, color: "var(--gold)" }}>{formatCurrency(item.total)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div style={{ background: "var(--card)", borderRadius: "var(--radius-sm)", padding: 16 }}>
                <div className="total-row"><span>المجموع الفرعي</span><span>{formatCurrency(viewInvoice.subtotal)}</span></div>
                {viewInvoice.discount > 0 && <div className="total-row" style={{ color: "var(--green)" }}><span>خصم</span><span>- {formatCurrency(viewInvoice.discount)}</span></div>}
                <div className="total-row" style={{ fontSize: 16, fontWeight: 800, marginTop: 8, paddingTop: 8, borderTop: "1px solid var(--border)" }}><span>الإجمالي</span><span style={{ color: "var(--gold)" }}>{formatCurrency(viewInvoice.total)}</span></div>
                {viewInvoice.paid > 0 && viewInvoice.remaining > 0 && <div className="total-row" style={{ color: "var(--green)" }}><span>المدفوع</span><span>{formatCurrency(viewInvoice.paid)}</span></div>}
                {viewInvoice.remaining > 0 && <div className="total-row" style={{ color: "var(--red)" }}><span>المتبقي</span><span>{formatCurrency(viewInvoice.remaining)}</span></div>}
              </div>
              {viewPayments.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <div className="form-label" style={{ marginBottom: 8 }}>سجل الدفعات</div>
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>التاريخ</th><th>المبلغ</th><th>الطريقة</th><th>ملاحظة</th></tr></thead>
                      <tbody>
                        {viewPayments.map(pm => (
                          <tr key={pm.id}>
                            <td>{formatDate(pm.paid_at)}</td>
                            <td style={{ color: "var(--green)", fontWeight: 600 }}>{formatCurrency(pm.amount)}</td>
                            <td>{paymentLabel(pm.payment_method)}</td>
                            <td style={{ color: "var(--text2)", fontSize: 12 }}>{pm.note || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {viewInvoice.remaining > 0 && viewInvoice.status !== "refunded" && (
                <button className="btn btn-primary" style={{ width: "100%", marginTop: 16, justifyContent: "center" }} onClick={() => openPayModal(viewInvoice)}>
                  <Icon name="check" size={16} /> تسجيل دفعة
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {payInvoice && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && !paying && setPayInvoice(null)}>
          <div className="modal" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <span className="modal-title">تسجيل دفعة — {payInvoice.id}</span>
              <button className="btn-icon" onClick={() => setPayInvoice(null)}><Icon name="close" size={16} /></button>
            </div>
            <div className="modal-body">
              <div style={{ background: "var(--bg)", borderRadius: "var(--radius-sm)", padding: 12, marginBottom: 16, border: "1px solid var(--border)", fontSize: 13 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}><span style={{ color: "var(--text2)" }}>العميل</span><span style={{ fontWeight: 600 }}>{payInvoice.customerName}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}><span style={{ color: "var(--text2)" }}>إجمالي الفاتورة</span><span>{formatCurrency(payInvoice.total)}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}><span style={{ color: "var(--text2)" }}>المدفوع حتى الآن</span><span style={{ color: "var(--green)" }}>{formatCurrency(payInvoice.paid)}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800 }}><span>المتبقي</span><span style={{ color: "var(--red)" }}>{formatCurrency(payInvoice.remaining)}</span></div>
              </div>
              <div className="form-group">
                <label className="form-label">المبلغ المدفوع</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input className="form-control" type="number" inputMode="decimal" min="0" max={payInvoice.remaining} step="0.01" autoFocus
                    value={payForm.amount} onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00" />
                  <button type="button" className="btn btn-secondary btn-sm" style={{ whiteSpace: "nowrap" }} onClick={() => setPayForm(f => ({ ...f, amount: String(payInvoice.remaining) }))}>سداد كامل</button>
                </div>
                {Number(payForm.amount) > 0 && Number(payForm.amount) <= payInvoice.remaining && (
                  <div style={{ fontSize: 12, marginTop: 6, color: Math.round((payInvoice.remaining - Number(payForm.amount)) * 100) === 0 ? "var(--green)" : "var(--text2)" }}>
                    {Math.round((payInvoice.remaining - Number(payForm.amount)) * 100) === 0
                      ? "✅ ستُسدَّد الفاتورة بالكامل"
                      : `المتبقي بعد الدفعة: ${formatCurrency(payInvoice.remaining - Number(payForm.amount))}`}
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">طريقة الدفع</label>
                <select className="form-control" value={payForm.method} onChange={e => setPayForm(f => ({ ...f, method: e.target.value }))}>
                  {PAYMENT_METHODS.filter(m => m.id !== "deferred").map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">ملاحظة (اختياري)</label>
                <input className="form-control" value={payForm.note} onChange={e => setPayForm(f => ({ ...f, note: e.target.value }))} placeholder="مثال: دفعة من الحساب" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setPayInvoice(null)} disabled={paying}>إلغاء</button>
              <button className="btn btn-primary" onClick={submitPayment} disabled={paying}>{paying ? "جاري الحفظ..." : "تسجيل الدفعة"}</button>
            </div>
          </div>
        </div>
      )}

      {refundInvoice && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setRefundInvoice(null)}>
          <div className="modal" style={{ maxWidth: 500, borderTop: "4px solid var(--red)" }}>
            <div className="modal-header">
              <span className="modal-title" style={{ color: "var(--red)", display: "flex", alignItems: "center", gap: 8 }}>
                <Icon name="warning" size={20} /> تأكيد مرتجع الفاتورة
              </span>
              <button className="btn-icon" onClick={() => setRefundInvoice(null)}><Icon name="close" size={16} /></button>
            </div>
            <div className="modal-body">
              <div style={{ textAlign: "center", marginBottom: 20, padding: "10px 0" }}>
                <p style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>هل أنت متأكد من رغبتك في إرجاع الفاتورة رقم <span style={{ color: "var(--gold)" }}>{refundInvoice.id}</span>؟</p>
                <p style={{ fontSize: 12, color: "var(--text3)", marginTop: 6 }}>سيتم إلغاء الفاتورة بالكامل وإعادة الكميات المباعة تلقائياً للمستودع وتسوية حساب العميل.</p>
              </div>

              <div style={{ background: "var(--bg)", borderRadius: "var(--radius-sm)", padding: 12, marginBottom: 16, border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 13 }}>
                  <span style={{ color: "var(--text2)" }}>العميل:</span>
                  <span style={{ fontWeight: 600 }}>{refundInvoice.customerName}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 13 }}>
                  <span style={{ color: "var(--text2)" }}>تاريخ الفاتورة:</span>
                  <span>{formatDate(refundInvoice.date)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <span style={{ color: "var(--text2)" }}>قيمة الفاتورة:</span>
                  <span style={{ fontWeight: 600, color: "var(--gold)" }}>{formatCurrency(refundInvoice.total)}</span>
                </div>
              </div>

              <div className="table-wrap" style={{ maxHeight: 200, overflowY: "auto", marginBottom: 16, border: "1px solid var(--border)", borderRadius: "var(--radius-sm)" }}>
                <table style={{ margin: 0 }}>
                  <thead>
                    <tr>
                      <th style={{ padding: "8px 12px" }}>المنتج</th>
                      <th style={{ padding: "8px 12px", textAlign: "center" }}>الكمية المسترجعة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {refundInvoice.items.map((item, i) => {
                      const prod = products.find(p => p.id === item.productId);
                      return (
                        <tr key={i}>
                          <td style={{ padding: "8px 12px" }}>{item.name}</td>
                          <td style={{ padding: "8px 12px", textAlign: "center", fontWeight: 700, color: "var(--red)" }}>
                            {formatQty(item.qty, prod?.sale_unit)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
                <button className="btn btn-secondary" onClick={() => setRefundInvoice(null)} disabled={refunding}>إلغاء</button>
                <button 
                  className="btn btn-danger" 
                  onClick={executeRefund} 
                  disabled={refunding}
                  style={{ background: "var(--red)", color: "#fff", display: "flex", alignItems: "center", gap: 8 }}
                >
                  {refunding ? "⏳ جاري الإرجاع..." : <>تأكيد إرجاع الفاتورة</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== REPORTS ====================
function ReportsPage({ invoices, products, customers, wasteLogs = [] }) {
  const [tab, setTab] = useState("sales");

  const gifts = (wasteLogs || []).filter(w => w.type === 'gift');
  const wastes = (wasteLogs || []).filter(w => w.type === 'waste');
  const wastedByProduct = products.map(p => ({ product: p, wastedQty: wastes.filter(w => w.productId === p.id).reduce((s, x) => s + (x.qty || 0), 0) })).sort((a,b)=>b.wastedQty-a.wastedQty).slice(0,10);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filtered = invoices.filter(inv => {
    if (dateFrom && inv.date < dateFrom) return false;
    if (dateTo && inv.date > dateTo) return false;
    return true;
  });

  const activeFiltered = filtered.filter(inv => inv.status !== 'refunded');

  const totalSales = activeFiltered.reduce((s, i) => s + i.total, 0);
  const totalCost = activeFiltered.reduce((s, inv) => {
    return s + inv.items.reduce((c, item) => {
      const p = products.find(pr => pr.id === item.productId);
      return c + (p ? p.buyPrice * item.qty : 0);
    }, 0);
  }, 0);
  const totalProfit = totalSales - totalCost;
  const profitMargin = totalSales > 0 ? ((totalProfit / totalSales) * 100).toFixed(1) : 0;

  const topCustomers = customers.map(c => ({
    ...c,
    invoiceCount: activeFiltered.filter(inv => inv.customerId === c.id).length,
    totalAmount: activeFiltered.filter(inv => inv.customerId === c.id).reduce((s, inv) => s + inv.total, 0)
  })).sort((a, b) => b.totalAmount - a.totalAmount).slice(0, 5);

  const debtCustomers = customers.filter(c => c.balance > 0).sort((a, b) => b.balance - a.balance);

  const productSales = products.map(p => ({
    ...p,
    soldQty: activeFiltered.reduce((s, inv) => s + inv.items.filter(i => i.productId === p.id).reduce((q, i) => q + i.qty, 0), 0),
    revenue: activeFiltered.reduce((s, inv) => s + inv.items.filter(i => i.productId === p.id).reduce((r, i) => r + i.total, 0), 0),
  })).sort((a, b) => b.soldQty - a.soldQty);

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800 }}>التقارير والإحصائيات</h2>
      </div>

      <div className="card" style={{ marginBottom: 16, padding: "14px 20px" }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">من تاريخ</label>
            <input className="form-control" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">إلى تاريخ</label>
            <input className="form-control" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
          </div>
          <button className="btn btn-secondary" onClick={() => { setDateFrom(""); setDateTo(""); }}><Icon name="refresh" size={16} />إعادة تعيين</button>
          <button className="btn btn-primary" style={{ marginRight: "auto" }}><Icon name="download" size={16} />تصدير PDF</button>
        </div>
      </div>

      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        {[
          { label: "إجمالي المبيعات", value: formatCurrency(totalSales), color: "var(--gold)" },
          { label: "إجمالي التكلفة", value: formatCurrency(totalCost), color: "var(--red)" },
          { label: "صافي الربح", value: formatCurrency(totalProfit), color: "var(--green)" },
          { label: "هامش الربح", value: `${profitMargin}%`, color: "var(--blue)" },
        ].map((s, i) => (
          <div key={i} className="stat-card">
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="tabs">
        {[["sales", "تقارير المبيعات"], ["products", "تقارير المنتجات"], ["customers", "تقارير العملاء"], ["stock", "تقارير المخزون"]].map(([id, label]) => (
          <div key={id} className={`tab ${tab === id ? "active" : ""}`} onClick={() => setTab(id)}>{label}</div>
        ))}
      </div>

      {tab === "sales" && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">سجل المبيعات</span>
            <button className="btn btn-secondary btn-sm"><Icon name="download" size={14} />Excel</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>رقم الفاتورة</th><th>العميل</th><th>المبلغ</th><th>التكلفة</th><th>الربح</th><th>التاريخ</th><th>الحالة</th></tr></thead>
              <tbody>
                {filtered.map(inv => {
                  const cost = inv.items.reduce((c, item) => {
                    const p = products.find(pr => pr.id === item.productId);
                    return c + (p ? p.buyPrice * item.qty : 0);
                  }, 0);
                  const profit = inv.total - cost;
                  return (
                    <tr key={inv.id}>
                      <td style={{ color: "var(--gold)", fontWeight: 600 }}>{inv.id}</td>
                      <td>{inv.customerName}</td>
                      <td>{formatCurrency(inv.total)}</td>
                      <td style={{ color: "var(--red)" }}>{formatCurrency(cost)}</td>
                      <td style={{ color: "var(--green)", fontWeight: 600 }}>{formatCurrency(profit)}</td>
                      <td style={{ color: "var(--text2)", fontSize: 12 }}>{formatDate(inv.date)}</td>
                       <td><span className={`badge ${inv.status === "paid" ? "badge-green" : inv.status === "partial" ? "badge-gold" : inv.status === "refunded" ? "badge-red" : "badge-red"}`}>{inv.status === "paid" ? "مدفوعة" : inv.status === "partial" ? "جزئي" : inv.status === "refunded" ? "مرتجع" : "آجل"}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "products" && (
        <div className="card">
          <div className="card-header"><span className="card-title">تقرير المنتجات</span></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>المنتج</th><th>الكمية المباعة</th><th>الإيراد</th><th>التكلفة</th><th>الربح</th><th>هامش الربح</th></tr></thead>
              <tbody>
                {productSales.map(p => {
                  const cost = p.buyPrice * p.soldQty;
                  const profit = p.revenue - cost;
                  const margin = p.revenue > 0 ? ((profit / p.revenue) * 100).toFixed(1) : 0;
                  return (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>{p.name}</td>
                      <td>{formatQty(p.soldQty, products.find(prod => prod.id === p.id)?.sale_unit || 'weight')}</td>
                      <td style={{ color: "var(--gold)" }}>{formatCurrency(p.revenue)}</td>
                      <td style={{ color: "var(--red)" }}>{formatCurrency(cost)}</td>
                      <td style={{ color: "var(--green)" }}>{formatCurrency(profit)}</td>
                      <td><span className="badge badge-blue">{margin}%</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "customers" && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-header"><span className="card-title">أفضل العملاء</span></div>
            {topCustomers.map((c, i) => (
              <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg, var(--gold), var(--gold-dark))", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 12, color: "#000" }}>{i + 1}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text3)" }}>{c.invoiceCount} فاتورة</div>
                </div>
                <span style={{ color: "var(--gold)", fontWeight: 700 }}>{formatCurrency(c.totalAmount)}</span>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-header"><span className="card-title">المديونيات</span><span className="badge badge-red">{debtCustomers.length}</span></div>
            {debtCustomers.length === 0 ? (
              <div className="empty"><div>✅</div><div>لا توجد مديونيات</div></div>
            ) : debtCustomers.map(c => (
              <div key={c.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text3)" }}>{c.phone}</div>
                </div>
                <span className="badge badge-red">{formatCurrency(c.balance)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "stock" && (
        <div className="card">
          <div className="card-header"><span className="card-title">تقرير المخزون</span></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>المنتج</th><th>SKU</th><th>الكمية</th><th>الحد الأدنى</th><th>قيمة المخزون</th><th>تاريخ الصلاحية</th><th>الحالة</th></tr></thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td><span className="tag">{p.sku}</span></td>
                    <td style={{ fontWeight: 600 }}>{formatStock(p.qty, p.sale_unit)}</td>
                    <td style={{ color: "var(--text3)" }}>{formatStock(p.minQty, p.sale_unit)}</td>
                    <td style={{ color: "var(--gold)" }}>{formatCurrency(p.qty * p.buyPrice)}</td>
                    <td style={{ color: "var(--text2)", fontSize: 12 }}>{formatDate(p.expiry)}</td>
                    <td>
                      <span className={`badge ${p.qty === 0 ? "badge-red" : p.qty <= p.minQty ? "badge-gold" : "badge-green"}`}>
                        {p.qty === 0 ? "نفذ" : p.qty <= p.minQty ? "منخفض" : "متوفر"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== SETTINGS ====================
function SettingsPage({ user, showNotif, reloadData }) {
  const [activeTab, setActiveTab] = useState("general");
  const [settings, setSettings] = useState({
    companyName: "Ash Pure", taxRate: 14, currency: "ج.م", lowStockAlert: 10,
    address: "القاهرة، مصر", phone: "01000000000", email: "info@ashpure.com"
  });

  // ── Profiles & User management ─────────────────────────
  const [profiles, setProfiles] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [addUserModal, setAddUserModal] = useState(false);
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "sales" });

  const loadProfiles = useCallback(async () => {
    setUsersLoading(true);
    try {
      const { data, error } = await supabase.from("profiles").select("*").order("created_at");
      if (error) throw error;
      if (data) setProfiles(data);
    } catch (e) {
      showNotif("خطأ أثناء تحميل المستخدمين: " + e.message, "error");
    }
    setUsersLoading(false);
  }, [showNotif]);

  useEffect(() => {
    if (activeTab === "users") loadProfiles();
  }, [activeTab, loadProfiles]);

  const handleUpdateRole = async (userId, newRole) => {
    try {
      const { error } = await supabase.from("profiles").update({ role: newRole }).eq("id", userId);
      if (error) throw error;
      showNotif("تم تحديث دور المستخدم بنجاح", "success");
      loadProfiles();
    } catch (e) {
      showNotif("خطأ: " + e.message, "error");
    }
  };

  const handleCreateUserSubmit = async (e) => {
    e.preventDefault();
    if (!newUser.name || !newUser.email || !newUser.password) {
      showNotif("يرجى ملء جميع الحقول المطلوبة", "warning");
      return;
    }
    try {
      const { data, error: createError } = await supabase.functions.invoke("manage-users", {
        body: { action: "createUser", email: newUser.email, password: newUser.password, name: newUser.name, role: newUser.role }
      });
      if (createError) throw createError;
      if (data?.error) throw new Error(data.error);

      showNotif("تم إضافة المستخدم بنجاح", "success");
      setAddUserModal(false);
      setNewUser({ name: "", email: "", password: "", role: "sales" });
      loadProfiles();
    } catch (e) {
      showNotif("فشل إضافة المستخدم: " + e.message, "error");
    }
  };

  // ── Client-side Excel/XLSX Importer ────────────────────────
  const [xlsxFile, setXlsxFile] = useState(null);
  const [xlsxSheets, setXlsxSheets] = useState([]);
  const [selectedSheet, setSelectedSheet] = useState("");
  const [targetTable, setTargetTable] = useState("products");
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importTotal, setImportTotal] = useState(0);
  const [parsedRows, setParsedRows] = useState([]);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setXlsxFile(file);
    try {
      await loadScript("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js");
      const reader = new FileReader();
      reader.onload = (event) => {
        const data = new Uint8Array(event.target.result);
        const workbook = window.XLSX.read(data, { type: "array" });
        setXlsxSheets(workbook.SheetNames);
        if (workbook.SheetNames.length > 0) {
          setSelectedSheet(workbook.SheetNames[0]);
          parseSheetData(workbook, workbook.SheetNames[0]);
        }
      };
      reader.readAsArrayBuffer(file);
    } catch (err) {
      showNotif("فشل تحميل مكتبة قراءة Excel: " + err.message, "error");
    }
  };

  const parseSheetData = (workbook, sheetName) => {
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = window.XLSX.utils.sheet_to_json(worksheet);
    setParsedRows(jsonData);
  };

  const handleSheetChange = (e) => {
    const name = e.target.value;
    setSelectedSheet(name);
    if (xlsxFile) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const data = new Uint8Array(event.target.result);
        const workbook = window.XLSX.read(data, { type: "array" });
        parseSheetData(workbook, name);
      };
      reader.readAsArrayBuffer(xlsxFile);
    }
  };

  const startImport = async () => {
    if (parsedRows.length === 0) {
      showNotif("لا توجد بيانات صالحة للاستيراد في هذه الصفحة", "warning");
      return;
    }
    setImporting(true);
    setImportProgress(0);

    // Deduplicate parsedRows based on targetTable
    let dedupedRows = [];
    if (targetTable === "products") {
      const seen = new Map();
      parsedRows.forEach(row => {
        const pName = row["الاسم"] || row["المنتج"] || row["اسم المنتج"] || row["name"] || row["ProductName"];
        const sku = String(row["sku"] || row["كود"] || row["الرمز"] || row["الكود"] || "").trim();
        const key = sku || String(pName).trim(); // Dedupe by SKU or Name
        if (key && !seen.has(key)) {
          seen.set(key, row);
        } else if (key && seen.has(key)) {
          // If duplicate found, we can sum quantities or just ignore. 
          // The request says "لو فيه حاجه متكرره يشلها" (if there is something duplicate, remove it).
          // We will just keep the first one and skip/remove the duplicates.
        }
      });
      dedupedRows = Array.from(seen.values());
    } else {
      const seen = new Map();
      parsedRows.forEach(row => {
        const cName = String(row["الاسم"] || row["العميل"] || row["اسم العميل"] || row["name"] || row["CustomerName"]).trim();
        const phone = String(row["الهاتف"] || row["الهاتف"] || row["phone"] || "").trim();
        const key = phone || cName;
        if (key && !seen.has(key)) {
          seen.set(key, row);
        }
      });
      dedupedRows = Array.from(seen.values());
    }

    setImportTotal(dedupedRows.length);

    let successCount = 0;
    let failCount = 0;

    for (let index = 0; index < dedupedRows.length; index++) {
      const row = dedupedRows[index];
      try {
        if (targetTable === "products") {
          // Detect fields mapping
          const pName = row["الاسم"] || row["المنتج"] || row["اسم المنتج"] || row["name"] || row["ProductName"];
          if (!pName) continue; // Skip empty rows without name

          const retailVal = parseFloat(String(
            row["العميل العادي"] || row["سعر العميل العادي"] || row["العميل"] || row["سعر العميل"] || 
            row["سعر البيع"] || row["البيع"] || row["price_retail"] || row["clientPrice"] || 0
          ).replace(/[^\d.]/g, "")) || 0;

          const dealerVal = parseFloat(String(
            row["التاجر"] || row["سعر التاجر"] || row["تاجر"] || row["سعر تاجر"] || 
            row["جملة"] || row["سعر الجملة"] || row["price_dealer"] || row["traderPrice"] || 0
          ).replace(/[^\d.]/g, "")) || 0;

          const specialistVal = parseFloat(String(
            row["المتخصصة"] || row["سعر المتخصصة"] || row["متخصصة"] || row["سعر متخصصة"] || 
            row["price_specialist"] || row["specialistPrice"] || 0
          ).replace(/[^\d.]/g, "")) || 0;

          const stockVal = parseFloat(String(
            row["الكمية المكتوبة"] || row["الكمية"] || row["الرصيد"] || row["stock"] || 
            row["qty"] || row["الكمية الحالية"] || 0
          ).replace(/[^\d.]/g, "")) || 0;

          let saleUnitVal = "piece";
          const rawUnit = String(row["وحدة البيع"] || row["وحدة_البيع"] || row["sale_unit"] || row["unit"] || "").trim().toLowerCase();
          if (rawUnit.includes("weight") || rawUnit.includes("وزن") || rawUnit.includes("كيلو") || rawUnit.includes("جرام") || rawUnit.includes("كجم") || rawUnit.includes("جم")) {
            saleUnitVal = "weight";
          }

          const payload = {
            name: String(pName).trim(),
            sku: String(row["sku"] || row["كود"] || row["الرمز"] || row["الكود"] || generateId("AP")).trim(),
            barcode: row["الباركود"] || row["باركود"] || row["barcode"] || null,
            category: row["الفئة"] || row["القسم"] || row["التصنيف"] || row["category"] || "أخرى",
            stock: stockVal,
            cost: parseFloat(String(row["cost"] || row["التكلفة"] || row["سعر الشراء"] || 0).replace(/[^\d.]/g, "")) || 0,
            price_retail: retailVal,
            price_specialist: specialistVal,
            price_dealer: dealerVal,
            traderPrice: dealerVal,
            specialistPrice: specialistVal,
            clientPrice: retailVal,
            supplier: row["المورد"] || row["supplier"] || "مورد عام",
            notes: row["ملاحظات"] || row["notes"] || null,
            min_qty: parseInt(row["min_qty"] || row["الحد الأدنى"] || 10),
            sale_unit: saleUnitVal,
          };

          const { error } = await supabase.from("products").upsert(payload, { onConflict: "sku" });
          if (error) throw error;
        } else {
          // Customers mapping
          const cName = row["الاسم"] || row["العميل"] || row["اسم العميل"] || row["name"] || row["CustomerName"];
          if (!cName) continue;

          let cType = "client";
          const rawType = String(row["type"] || row["النوع"] || row["الفئة"] || "").toLowerCase();
          if (rawType.includes("trader") || rawType.includes("تاجر")) cType = "trader";
          else if (rawType.includes("specialist") || rawType.includes("متخصصة")) cType = "specialist";

          const payload = {
            name: String(cName).trim(),
            phone: row["الهاتف"] || row["الهاتف"] || row["phone"] || null,
            address: row["العنوان"] || row["address"] || null,
            type: cType,
            balance: parseFloat(row["balance"] || row["الرصيد"] || row["المديونية"] || 0),
            notes: row["ملاحظات"] || row["notes"] || null,
          };
          const { error } = await supabase.from("customers").insert(payload);
          if (error) throw error;
        }
        successCount++;
      } catch (err) {
        console.error("Import row error:", err);
        failCount++;
      }
      setImportProgress(index + 1);
    }

    setImporting(false);
    showNotif(`اكتمل الاستيراد: تم بنجاح ${successCount}، وفشل ${failCount}`, failCount > 0 ? "warning" : "success");
    setXlsxFile(null);
    setParsedRows([]);
    if (reloadData) reloadData();
  };

  const ROLE_LABELS = { admin: "مدير النظام", sales: "مندوب مبيعات", warehouse: "مدير المخزن" };

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20 }}>الإعدادات</h2>
      <div className="tabs" style={{ maxWidth: 650 }}>
        {[
          ["general", "عام"],
          ...(user.role === "admin" ? [["users", "المستخدمون"]] : []),
          ...(user.role === "admin" ? [["import", "استيراد البيانات"]] : []),
          ["backup", "النسخ الاحتياطي"]
        ].map(([id, label]) => (
          <div key={id} className={`tab ${activeTab === id ? "active" : ""}`} onClick={() => setActiveTab(id)}>{label}</div>
        ))}
      </div>

      {activeTab === "general" && (
        <div className="card" style={{ maxWidth: 600 }}>
          <div className="card-header"><span className="card-title">إعدادات النظام</span></div>
          <div className="form-group">
            <label className="form-label">اسم الشركة / البراند</label>
            <input className="form-control" value={settings.companyName} onChange={e => setSettings(s => ({ ...s, companyName: e.target.value }))} />
          </div>
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">نسبة الضريبة (%)</label>
              <input className="form-control" type="number" value={settings.taxRate} onChange={e => setSettings(s => ({ ...s, taxRate: +e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">العملة</label>
              <select className="form-control" value={settings.currency} onChange={e => setSettings(s => ({ ...s, currency: e.target.value }))}>
                <option>ج.م</option><option>USD</option><option>EUR</option><option>SAR</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">حد التنبيه لنقص المخزون</label>
            <input className="form-control" type="number" value={settings.lowStockAlert} onChange={e => setSettings(s => ({ ...s, lowStockAlert: +e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">العنوان</label>
            <input className="form-control" value={settings.address} onChange={e => setSettings(s => ({ ...s, address: e.target.value }))} />
          </div>
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">الهاتف</label>
              <input className="form-control" value={settings.phone} onChange={e => setSettings(s => ({ ...s, phone: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">البريد الإلكتروني</label>
              <input className="form-control" type="email" value={settings.email} onChange={e => setSettings(s => ({ ...s, email: e.target.value }))} />
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => showNotif("تم حفظ الإعدادات", "success")}><Icon name="check" size={16} />حفظ الإعدادات</button>
        </div>
      )}

      {activeTab === "users" && (
        <div className="card" style={{ maxWidth: 700 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span className="card-title">إدارة المستخدمين والصلاحيات</span>
            <button className="btn btn-primary btn-sm" onClick={() => setAddUserModal(true)}><Icon name="plus" size={14} />إضافة مستخدم جديد</button>
          </div>
          {usersLoading ? (
            <div style={{ textAlign: "center", padding: 24 }}>⏳ جاري تحميل المستخدمين...</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>المستخدم</th>
                    <th>البريد الإلكتروني</th>
                    <th>الدور الحالي</th>
                    <th>تغيير الصلاحية</th>
                  </tr>
                </thead>
                <tbody>
                  {profiles.map(p => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>{p.name || "مستخدم جديد"}</td>
                      <td style={{ color: "var(--text2)" }}>{p.email}</td>
                      <td>
                        <span className={`badge ${p.role === "admin" ? "badge-gold" : p.role === "warehouse" ? "badge-blue" : "badge-green"}`}>
                          {ROLE_LABELS[p.role] || p.role}
                        </span>
                      </td>
                      <td>
                        {p.id !== user.id ? (
                          <select className="form-control" style={{ padding: "4px 8px", fontSize: 12, height: "auto", width: 130 }} value={p.role} onChange={(e) => handleUpdateRole(p.id, e.target.value)}>
                            <option value="admin">مدير النظام</option>
                            <option value="sales">مندوب مبيعات</option>
                            <option value="warehouse">مدير المخزن</option>
                          </select>
                        ) : (
                          <span style={{ fontSize: 11, color: "var(--text3)" }}>حسابك الحالي</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "import" && (
        <div className="card" style={{ maxWidth: 650 }}>
          <div className="card-header"><span className="card-title">إستيراد البيانات من Excel (ASH.xlsx)</span></div>
          <p style={{ color: "var(--text2)", fontSize: 13, marginBottom: 16 }}>
            يمكنك رفع شيت الإكسيل الخاص بالمنتجات أو العملاء ليقوم النظام تلقائياً بفرز البيانات ومطابقتها ورفعها مباشرة إلى قاعدة بيانات Supabase.
          </p>

          <div className="form-group">
            <label className="form-label">اختر جدول الهدف في قاعدة البيانات</label>
            <div style={{ display: "flex", gap: 16, marginTop: 6 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                <input type="radio" checked={targetTable === "products"} onChange={() => setTargetTable("products")} /> المنتجات والمخزون
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                <input type="radio" checked={targetTable === "customers"} onChange={() => setTargetTable("customers")} /> العملاء والمديونيات
              </label>
            </div>
          </div>

          <div className="form-group" style={{ marginTop: 16 }}>
            <label className="form-label">اختر ملف Excel (.xlsx / .xls)</label>
            <input type="file" accept=".xlsx, .xls" className="form-control" onChange={handleFileChange} />
          </div>

          {xlsxSheets.length > 0 && (
            <div className="form-group" style={{ marginTop: 12 }}>
              <label className="form-label">اختر صفحة العمل (Sheet) داخل الملف</label>
              <select className="form-control" value={selectedSheet} onChange={handleSheetChange}>
                {xlsxSheets.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}

          {parsedRows.length > 0 && (
            <div style={{ background: "var(--bg)", padding: 12, borderRadius: 8, marginTop: 16, border: "1px solid var(--border)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 13 }}>
                <span>عدد السجلات المكتشفة: <strong>{parsedRows.length} سجل</strong></span>
                <span style={{ color: "var(--gold)" }}>الجدول المستهدف: <strong>{targetTable === "products" ? "products" : "customers"}</strong></span>
              </div>
              <p style={{ fontSize: 11, color: "var(--text3)", margin: 0 }}>
                * سيقوم النظام بمطابقة الأعمدة تلقائياً (مثل الاسم، الباركود، الكمية، السعر، الهاتف، العنوان، إلخ).
              </p>
            </div>
          )}

          {importing && (
            <div style={{ marginTop: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 6 }}>
                <span>جاري استيراد ورفع البيانات...</span>
                <span>{importProgress} / {importTotal}</span>
              </div>
              <div style={{ width: "100%", height: 8, background: "var(--border)", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ width: `${(importProgress / importTotal) * 100}%`, height: "100%", background: "var(--gold)", transition: "width 0.1s" }} />
              </div>
            </div>
          )}

          <div style={{ marginTop: 20 }}>
            <button className="btn btn-primary" onClick={startImport} disabled={importing || parsedRows.length === 0} style={{ width: "100%", justifyContent: "center" }}>
              {importing ? "⏳ جاري الاستيراد..." : "🚀 ابدأ استيراد البيانات لقاعدة البيانات"}
            </button>
          </div>
        </div>
      )}

      {activeTab === "backup" && (
        <div className="card" style={{ maxWidth: 600 }}>
          <div className="card-header"><span className="card-title">النسخ الاحتياطي التلقائي (Google Sheets)</span></div>
          <p style={{ fontSize: 13, color: "var(--text2)", marginBottom: 16 }}>
            بمجرد إدخال بريدك الإلكتروني أدناه، سيتم إنشاء ملف Google Sheets تلقائياً يحتوي على كافة البيانات (مبيعات، فواتير، عملاء، منتجات) وسيتم تحديثه مع كل عملية تتم على الموقع.
          </p>
          <div className="form-group">
            <label className="form-label">البريد الإلكتروني (Gmail)</label>
            <div style={{ display: "flex", gap: 10 }}>
              <input 
                className="form-control" 
                type="email" 
                placeholder="example@gmail.com" 
                value={settings.backupEmail || ""} 
                onChange={e => setSettings(s => ({ ...s, backupEmail: e.target.value }))} 
              />
              <button className="btn btn-primary" onClick={async () => {
                if(!settings.backupEmail) return showNotif("يرجى إدخال البريد الإلكتروني", "warning");
                showNotif("جاري تفعيل النسخ الاحتياطي التلقائي...", "info");
                try {
                  const { error } = await supabase.from('app_settings').upsert({ id: 'backup_email', value: settings.backupEmail });
                  if(error) throw error;
                  // Trigger Edge Function to create/share sheet
                  const session = (await supabase.auth.getSession()).data.session;
                  if (!session) {
                    throw new Error("لم يتم العثور على جلسة تسجيل دخول نشطة. يرجى تسجيل الدخول مجدداً.");
                  }
                  
                  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sync-google-sheets`, {
                    method: "POST",
                    headers: { 
                      "Content-Type": "application/json", 
                      "Authorization": `Bearer ${session.access_token}`,
                      "apikey": import.meta.env.VITE_SUPABASE_ANON_KEY
                    },
                    body: JSON.stringify({ action: "setup", email: settings.backupEmail })
                  });
                  
                  if (!res.ok) {
                    const errData = await res.json().catch(() => ({}));
                    throw new Error(errData.error || errData.message || `خطأ من الخادم (كود: ${res.status})`);
                  }
                  
                  showNotif("تم تفعيل النسخ الاحتياطي بنجاح! سيصلك بريد إلكتروني برابط الشيت.", "success");
                } catch(err) {
                  showNotif("فشل التفعيل: " + err.message, "error");
                }
              }}>
                <Icon name="check" size={16} /> تفعيل
              </button>
            </div>
          </div>
          
          <hr style={{ border: "0", borderTop: "1px solid var(--border)", margin: "24px 0" }} />
          
          <div className="card-header"><span className="card-title">نسخ احتياطي يدوي</span></div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <button className="btn btn-secondary" onClick={async () => {
              showNotif("جاري تجهيز النسخة الاحتياطية (JSON)...", "info");
              try {
                const { data: dbProducts } = await supabase.from('products').select('*');
                const { data: dbCustomers } = await supabase.from('customers').select('*');
                const { data: dbInvoices } = await supabase.from('invoices').select('*');
                const { data: dbItems } = await supabase.from('invoice_items').select('*');
                
                const backupData = {
                  products: dbProducts || [],
                  customers: dbCustomers || [],
                  invoices: dbInvoices || [],
                  invoice_items: dbItems || [],
                  exportedAt: new Date().toISOString()
                };
                
                const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `Ash_Pure_ERP_Backup_${new Date().toISOString().split('T')[0]}.json`;
                a.click();
                URL.revokeObjectURL(url);
                showNotif("📥 تم تحميل نسخة JSON بنجاح!", "success");
              } catch (e) {
                showNotif("فشل تصدير النسخة الاحتياطية: " + e.message, "error");
              }
            }} style={{ justifyContent: "flex-start" }}>
              <Icon name="download" size={16} />تحميل نسخة احتياطية (JSON)
            </button>
            <button className="btn btn-secondary" onClick={async () => {
              showNotif("⏳ جاري تجهيز ملف Excel وتحميل البيانات...", "info");
              try {
                await loadScript("https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js");
                
                const { data: dbProducts, error: pe } = await supabase.from('products').select('*');
                const { data: dbCustomers, error: ce } = await supabase.from('customers').select('*');
                const { data: dbInvoices, error: ie } = await supabase.from('invoices').select('*');
                const { data: dbItems, error: ite } = await supabase.from('invoice_items').select('*');
                
                if (pe || ce || ie || ite) {
                  throw new Error((pe?.message || ce?.message || ie?.message || ite?.message || "فشل جلب البيانات من الخادم"));
                }
                
                const productsSheetData = (dbProducts || []).map(p => ({
                  'اسم المنتج': p.name,
                  'SKU': p.sku,
                  'الباركود': p.barcode,
                  'التصنيف': p.category,
                  'المخزون': p.stock ?? 0,
                  'التكلفة': p.cost ?? 0,
                  'سعر بيع التجزئة': p.price_retail ?? 0,
                  'سعر الجملة': p.price_dealer ?? 0,
                  'سعر الأخصائي': p.price_specialist ?? 0,
                  'وحدة البيع': p.sale_unit === 'weight' ? 'وزن' : 'قطعة',
                  'تاريخ الصلاحية': p.expiry
                }));
                
                const customersSheetData = (dbCustomers || []).map(c => ({
                  'اسم العميل': c.name,
                  'الهاتف': c.phone,
                  'العنوان': c.address,
                  'الفئة': c.type === 'trader' ? 'تاجر جملة' : c.type === 'specialist' ? 'أخصائي' : 'عميل تجزئة',
                  'الرصيد المتبقي (دين)': c.balance,
                  'إجمالي المشتريات': c.totalPurchases,
                  'ملاحظات': c.notes
                }));
                
                const invoicesSheetData = (dbInvoices || []).map(inv => {
                  const invItems = dbItems ? dbItems.filter(i => i.invoice_id === inv.id) : [];
                  const itemsStr = invItems.map(i => `${i.name} (${i.qty})`).join(', ');
                  return {
                    'رقم الفاتورة': inv.id,
                    'التاريخ': inv.date,
                    'العميل': inv.customer_name,
                    'رقم الهاتف': inv.customer_phone,
                    'نوع العميل': inv.customer_type === 'trader' ? 'تاجر جملة' : inv.customer_type === 'specialist' ? 'أخصائي' : 'عميل تجزئة',
                    'المنتجات': itemsStr,
                    'المجموع ': inv.subtotal,
                    'الخصم': inv.discount,
                    'الضريبة': inv.tax,
                    'الإجمالي': inv.total,
                    'المدفوع': inv.paid,
                    'المتبقي': inv.remaining,
                    'طريقة الدفع': inv.payment_method === 'cash' ? 'كاش' : inv.payment_method === 'deferred' ? 'آجل' : inv.payment_method === 'bank' ? 'تحويل بنكي' : inv.payment_method === 'vodafone' ? 'فودافون كاش' : 'إنستا باي',
                    'الحالة': inv.status === 'paid' ? 'مدفوعة بالكامل' : 'مدفوعة جزئياً'
                  };
                });

                const invoicesByCustomer = {};
                (dbInvoices || []).forEach(inv => {
                  const name = inv.customer_name || 'عميل نقدي';
                  if (!invoicesByCustomer[name]) {
                    invoicesByCustomer[name] = [];
                  }
                  invoicesByCustomer[name].push(inv);
                });

                const ExcelJS = window.ExcelJS;
                const wb = new ExcelJS.Workbook();
                wb.creator = 'Ash Pure ERP';
                wb.created = new Date();

                // ── Theme ──
                const GOLD = 'FFD4AF37', DARK = 'FF1A1A2E', ZEBRA = 'FFFAF6E8', BORDER = 'FFD9D9D9';
                const GREEN_BG = 'FFE3F5E8', GREEN_TX = 'FF1B7A3A', AMBER_BG = 'FFFFF1D6', AMBER_TX = 'FF9A6700', RED_TX = 'FFC62828';
                const thin = { style: 'thin', color: { argb: BORDER } };
                const border = { top: thin, left: thin, bottom: thin, right: thin };
                const MONEY_FMT = '#,##0.00';
                const exportDate = new Date().toLocaleDateString('en-GB');

                const MONEY = ['التكلفة', 'سعر بيع التجزئة', 'سعر الجملة', 'سعر الأخصائي', 'الرصيد المتبقي (دين)', 'إجمالي المشتريات', 'المجموع', 'الخصم', 'الضريبة', 'الإجمالي', 'المدفوع', 'المتبقي'];
                const INTS = ['المخزون'];
                const DATES = ['التاريخ', 'تاريخ الصلاحية'];
                const TEXTS = ['الهاتف', 'رقم الهاتف', 'الباركود', 'SKU', 'رقم الفاتورة'];
                const WIDE = ['المنتجات', 'المنتجات المشتراة', 'العنوان', 'ملاحظات'];
                const INVOICE_TOTALS = ['المجموع', 'الخصم', 'الضريبة', 'الإجمالي', 'المدفوع', 'المتبقي'];

                const toDate = (v) => {
                  if (!v) return null;
                  if (v instanceof Date) return { d: v, time: false };
                  if (typeof v === 'string') {
                    const m = v.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
                    if (m) {
                      const hasTime = !!m[4];
                      return { d: new Date(+m[1], +m[2] - 1, +m[3], hasTime ? +m[4] : 0, hasTime ? +m[5] : 0), time: hasTime };
                    }
                  }
                  return null;
                };

                const addStyledSheet = (sheetName, title, rows, totalKeys = []) => {
                  const ws = wb.addWorksheet(sheetName, {
                    views: [{ rightToLeft: true, state: 'frozen', ySplit: 3, showGridLines: false }],
                    properties: { tabColor: { argb: GOLD } },
                    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
                  });
                  const keys = Object.keys(rows[0]);
                  const n = keys.length;
                  const label = (k) => k.trim();

                  // Title + subtitle
                  ws.mergeCells(1, 1, 1, n);
                  const t = ws.getCell(1, 1);
                  t.value = `ASH PURE  —  ${title}`;
                  t.font = { name: 'Cairo', size: 16, bold: true, color: { argb: DARK } };
                  t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GOLD } };
                  t.alignment = { horizontal: 'center', vertical: 'middle' };
                  ws.getRow(1).height = 32;

                  ws.mergeCells(2, 1, 2, n);
                  const st = ws.getCell(2, 1);
                  st.value = `تاريخ التصدير: ${exportDate}   |   عدد السجلات: ${rows.length}`;
                  st.font = { name: 'Cairo', size: 10, color: { argb: 'FF555555' } };
                  st.alignment = { horizontal: 'center', vertical: 'middle' };
                  st.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3EBC8' } };
                  ws.getRow(2).height = 20;

                  // Header
                  const hr = ws.getRow(3);
                  keys.forEach((k, i) => {
                    const c = hr.getCell(i + 1);
                    c.value = label(k);
                    c.font = { name: 'Cairo', size: 11, bold: true, color: { argb: GOLD } };
                    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DARK } };
                    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                    c.border = border;
                  });
                  hr.height = 26;

                  // Data
                  const sums = {};
                  rows.forEach((row, ri) => {
                    const xr = ws.addRow([]);
                    keys.forEach((k, ci) => {
                      const key = label(k);
                      const cell = xr.getCell(ci + 1);
                      let v = row[k];
                      let align = 'center';
                      if (MONEY.includes(key)) {
                        v = Number(v) || 0; cell.numFmt = MONEY_FMT;
                        sums[key] = (sums[key] || 0) + v;
                      } else if (INTS.includes(key)) {
                        v = Number(v) || 0; cell.numFmt = '#,##0';
                      } else if (DATES.includes(key) && toDate(v)) {
                        const r = toDate(v); v = r.d; cell.numFmt = r.time ? 'dd/mm/yyyy hh:mm' : 'dd/mm/yyyy';
                      } else if (TEXTS.includes(key)) {
                        v = v == null ? '' : String(v); cell.numFmt = '@';
                      } else {
                        v = v == null ? '' : v; align = 'right';
                      }
                      cell.value = v;
                      cell.font = { name: 'Cairo', size: 10 };
                      cell.alignment = { horizontal: align, vertical: 'middle', wrapText: WIDE.includes(key) };
                      cell.border = border;
                      if (ri % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };

                      // Smart highlights
                      if ((key === 'المتبقي' || key === 'الرصيد المتبقي (دين)') && Number(v) > 0) {
                        cell.font = { name: 'Cairo', size: 10, bold: true, color: { argb: RED_TX } };
                      }
                      if (key === 'المخزون' && Number(v) <= 0) {
                        cell.font = { name: 'Cairo', size: 10, bold: true, color: { argb: RED_TX } };
                      }
                      if (key === 'الحالة') {
                        const paid = String(v).includes('بالكامل');
                        cell.font = { name: 'Cairo', size: 10, bold: true, color: { argb: paid ? GREEN_TX : AMBER_TX } };
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: paid ? GREEN_BG : AMBER_BG } };
                      }
                    });
                    xr.height = 22;
                  });

                  // Totals row
                  if (totalKeys.length) {
                    const first = 4, last = 3 + rows.length;
                    const tr = ws.addRow([]);
                    keys.forEach((k, ci) => {
                      const key = label(k);
                      const cell = tr.getCell(ci + 1);
                      if (ci === 0) cell.value = 'الإجمالي';
                      else if (totalKeys.includes(key)) {
                        const col = ws.getColumn(ci + 1).letter;
                        cell.value = { formula: `SUM(${col}${first}:${col}${last})`, result: sums[key] || 0 };
                        cell.numFmt = MONEY_FMT;
                      }
                      cell.font = { name: 'Cairo', size: 11, bold: true, color: { argb: DARK } };
                      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GOLD } };
                      cell.alignment = { horizontal: 'center', vertical: 'middle' };
                      cell.border = border;
                    });
                    tr.height = 26;
                  }

                  // Column widths
                  keys.forEach((k, ci) => {
                    const key = label(k);
                    let max = key.length;
                    rows.forEach(r => {
                      const s = r[k] == null ? '' : String(r[k]);
                      if (s.length > max) max = s.length;
                    });
                    let w = Math.min(Math.max(max + 4, 12), WIDE.includes(key) ? 50 : 32);
                    if (MONEY.includes(key)) w = Math.max(w, 15);
                    if (DATES.includes(key)) w = Math.max(w, 18);
                    ws.getColumn(ci + 1).width = w;
                  });

                  ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: n } };
                  return ws;
                };

                // ── Summary sheet ──
                const sumWs = wb.addWorksheet('ملخص', {
                  views: [{ rightToLeft: true, showGridLines: false }],
                  properties: { tabColor: { argb: DARK } }
                });
                sumWs.columns = [{ width: 34 }, { width: 24 }];
                sumWs.mergeCells('A1:B1');
                const st1 = sumWs.getCell('A1');
                st1.value = 'ASH PURE — ملخص قاعدة البيانات';
                st1.font = { name: 'Cairo', size: 18, bold: true, color: { argb: DARK } };
                st1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GOLD } };
                st1.alignment = { horizontal: 'center', vertical: 'middle' };
                sumWs.getRow(1).height = 38;
                sumWs.mergeCells('A2:B2');
                const st2 = sumWs.getCell('A2');
                st2.value = `تاريخ التصدير: ${exportDate}`;
                st2.font = { name: 'Cairo', size: 10, color: { argb: 'FF555555' } };
                st2.alignment = { horizontal: 'center' };
                const totalSales = (dbInvoices || []).reduce((a, i) => a + (Number(i.total) || 0), 0);
                const totalPaid = (dbInvoices || []).reduce((a, i) => a + (Number(i.paid) || 0), 0);
                const totalRemaining = (dbInvoices || []).reduce((a, i) => a + (Number(i.remaining) || 0), 0);
                const stockValue = (dbProducts || []).reduce((a, p) => a + (Number(p.stock) || 0) * (Number(p.cost) || 0), 0);
                const summaryRows = [
                  ['عدد المنتجات', (dbProducts || []).length, '#,##0'],
                  ['قيمة المخزون (بسعر التكلفة)', stockValue, MONEY_FMT],
                  ['عدد العملاء', (dbCustomers || []).length, '#,##0'],
                  ['عدد الفواتير', (dbInvoices || []).length, '#,##0'],
                  ['إجمالي المبيعات', totalSales, MONEY_FMT],
                  ['إجمالي المدفوع', totalPaid, MONEY_FMT],
                  ['إجمالي المتبقي (ديون)', totalRemaining, MONEY_FMT]
                ];
                summaryRows.forEach(([label, val, fmt], i) => {
                  const r = sumWs.getRow(4 + i);
                  const a = r.getCell(1), b = r.getCell(2);
                  a.value = label; b.value = val; b.numFmt = fmt;
                  a.font = { name: 'Cairo', size: 12, bold: true, color: { argb: GOLD } };
                  a.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DARK } };
                  b.font = { name: 'Cairo', size: 12, bold: true, color: { argb: label.includes('المتبقي') ? RED_TX : DARK } };
                  if (i % 2 === 1) b.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
                  a.alignment = { horizontal: 'right', vertical: 'middle', indent: 1 };
                  b.alignment = { horizontal: 'center', vertical: 'middle' };
                  a.border = border; b.border = border;
                  r.height = 28;
                });

                // ── Main sheets ──
                if (productsSheetData.length > 0) addStyledSheet('المنتجات', 'قائمة المنتجات', productsSheetData);
                if (customersSheetData.length > 0) addStyledSheet('العملاء', 'قائمة العملاء', customersSheetData);
                if (invoicesSheetData.length > 0) addStyledSheet('جميع الفواتير', 'جميع الفواتير', invoicesSheetData, INVOICE_TOTALS);

                // ── One sheet per customer (unique, Excel-safe names) ──
                const usedSheetNames = new Set(wb.worksheets.map(w => w.name.toLowerCase()));
                const makeUniqueSheetName = (raw) => {
                  let base = String(raw || '').replace(/[\\\/\?\*\:\[\]]/g, '').replace(/^'+|'+$/g, '').replace(/\s+/g, ' ').trim();
                  base = base.substring(0, 31).trim() || "عميل غير معروف";
                  let candidate = base;
                  let n = 2;
                  while (usedSheetNames.has(candidate.toLowerCase())) {
                    const suffix = ` (${n++})`;
                    candidate = base.substring(0, 31 - suffix.length).trim() + suffix;
                  }
                  usedSheetNames.add(candidate.toLowerCase());
                  return candidate;
                };
                const payLabel = (m) => m === 'cash' ? 'كاش' : m === 'deferred' ? 'آجل' : m === 'bank' ? 'تحويل بنكي' : m === 'vodafone' ? 'فودافون كاش' : 'إنستا باي';
                Object.keys(invoicesByCustomer).forEach(custName => {
                  const custSheetData = invoicesByCustomer[custName].map(inv => {
                    const invItems = dbItems ? dbItems.filter(i => i.invoice_id === inv.id) : [];
                    return {
                      'رقم الفاتورة': inv.id,
                      'التاريخ': inv.date,
                      'المنتجات المشتراة': invItems.map(i => `${i.name} (${i.qty})`).join('، '),
                      'المجموع': inv.subtotal,
                      'الخصم': inv.discount,
                      'الضريبة': inv.tax,
                      'الإجمالي': inv.total,
                      'المدفوع': inv.paid,
                      'المتبقي': inv.remaining,
                      'طريقة الدفع': payLabel(inv.payment_method)
                    };
                  });
                  if (custSheetData.length > 0) {
                    addStyledSheet(makeUniqueSheetName(custName), `فواتير العميل: ${custName}`, custSheetData, INVOICE_TOTALS);
                  }
                });

                const wbout = await wb.xlsx.writeBuffer();
                const xlsxBlob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                const xlsxUrl = URL.createObjectURL(xlsxBlob);
                const xlsxLink = document.createElement('a');
                xlsxLink.href = xlsxUrl;
                xlsxLink.download = `Ash_Pure_ERP_Backup_${new Date().toISOString().split('T')[0]}.xlsx`;
                xlsxLink.click();
                URL.revokeObjectURL(xlsxUrl);
                showNotif("📥 تم تحميل ملف Excel بنجاح!", "success");
              } catch (e) {
                showNotif("فشل تصدير Excel: " + e.message, "error");
              }
            }} style={{ justifyContent: "flex-start" }}>
              <Icon name="download" size={16} />تصدير قاعدة البيانات (Excel)
            </button>
            <div className="alert alert-warning"><Icon name="warning" size={14} />يُنصح بأخذ نسخة احتياطية أسبوعياً. Supabase يحتفظ بنسخ احتياطية تلقائية.</div>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {addUserModal && (
        <div className="modal-backdrop">
          <div className="modal" style={{ maxWidth: 450 }}>
            <div className="modal-header">
              <span className="modal-title">إضافة مستخدم جديد</span>
              <button className="btn-icon" onClick={() => setAddUserModal(false)}><Icon name="close" size={18} /></button>
            </div>
            <form onSubmit={handleCreateUserSubmit}>
              <div className="form-group">
                <label className="form-label">الاسم بالكامل</label>
                <input className="form-control" required placeholder="مثال: أحمد محمد" value={newUser.name} onChange={e => setNewUser(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">البريد الإلكتروني</label>
                <input className="form-control" type="email" required placeholder="user@example.com" value={newUser.email} onChange={e => setNewUser(prev => ({ ...prev, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">كلمة المرور</label>
                <input className="form-control" type="password" required minLength={6} placeholder="••••••" value={newUser.password} onChange={e => setNewUser(prev => ({ ...prev, password: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">الصلاحية / الدور</label>
                <select className="form-control" value={newUser.role} onChange={e => setNewUser(prev => ({ ...prev, role: e.target.value }))}>
                  <option value="admin">مدير النظام (Admin)</option>
                  <option value="sales">مندوب مبيعات (Sales)</option>
                  <option value="warehouse">مدير المخزن (Warehouse)</option>
                </select>
              </div>
              <div className="modal-footer" style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setAddUserModal(false)}>إلغاء</button>
                <button type="submit" className="btn btn-primary">إضافة المستخدم</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== NOTIFICATIONS ====================
function Notifications({ notifs }) {
  return (
    <div className="notification">
      {notifs.map(n => (
        <div key={n.id} className={`notif notif-${n.type}`}>{n.message}</div>
      ))}
    </div>
  );
}

// ==================== MAIN APP ====================
export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [wasteLogs, setWasteLogs] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");

  const mapProduct = r => ({
    id: r.id, name: r.name, sku: r.sku || "", barcode: r.barcode || "",
    category: r.category || "", qty: r.stock ?? 0, buyPrice: r.cost ?? 0,
    sellPrice: r.price_retail || r.clientPrice || 0, 
    traderPrice: r.traderPrice || r.price_dealer || 0,
    specialistPrice: r.specialistPrice || r.price_specialist || 0,
    clientPrice: r.clientPrice || r.price_retail || 0,
    supplier: r.supplier || "", expiry: r.expiry || "", minQty: r.min_qty ?? 10,
    notes: r.notes || "", image: r.image || null,
    sale_unit: r.sale_unit || "piece",
  });
  const mapCustomer = r => ({
    id: r.id, name: r.name, phone: r.phone || "", address: r.address || "",
    type: r.type || "client", balance: r.balance ?? 0,
    totalPurchases: r.total_purchases ?? 0, notes: r.notes || "",
  });
  const mapInvoice = (r, allItems) => ({
    id: r.id, customerId: r.customer_id, customerName: r.customer_name,
    customerType: r.customer_type, customerPhone: r.customer_phone || "",
    items: (allItems || []).filter(i => i.invoice_id === r.id).map(i => ({
      productId: i.product_id, name: i.name, qty: i.qty,
      price: i.price, total: i.total, movement_type: i.movement_type || "sale",
    })),
    subtotal: r.subtotal ?? 0, discount: r.discount ?? 0, tax: r.tax ?? 0,
    total: r.total ?? 0, paid: r.paid ?? 0, remaining: r.remaining ?? 0,
    paymentMethod: r.payment_method, date: r.date, dueDate: r.due_date || null,
    status: r.status,
  });
  const mapWasteLog = r => ({
    id: r.id, productId: r.product_id, qty: r.qty, type: r.type,
    cost: r.cost ?? 0, createdBy: r.created_by, createdAt: r.created_at, notes: r.notes || "",
  });

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [pR, cR, iR, itmR, wR] = await Promise.all([
        supabase.from("products").select("*").order("name"),
        supabase.from("customers").select("*").order("name"),
        supabase.from("invoices").select("*").order("created_at", { ascending: false }),
        supabase.from("invoice_items").select("*"),
        supabase.from("waste_logs").select("*").order("created_at", { ascending: false }),
      ]);
      if (pR.data)   setProducts(pR.data.map(mapProduct));
      if (cR.data)   setCustomers(cR.data.map(mapCustomer));
      if (iR.data) {
        const invoicesData = iR.data.map(r => mapInvoice(r, itmR.data || []));
        setInvoices(invoicesData);
      }
      if (wR.data)   setWasteLogs(wR.data.map(mapWasteLog));
    } catch (e) { console.error("Supabase load error:", e); }
    setDataLoaded(true);
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  const dynamicCustomerTypes = useMemo(() => {
    const list = [...CUSTOMER_TYPES];
    customers.forEach(c => {
      if (c.type && !list.some(t => t.id === c.type))
        list.push({ id: c.type, label: c.type, priceKey: c.priceKey || "clientPrice" });
    });
    return list;
  }, [customers]);

  const showNotif = useCallback((message, type = "success") => {
    const id = Date.now();
    setNotifs(prev => [...prev, { id, message, type }]);
    setTimeout(() => setNotifs(prev => prev.filter(n => n.id !== id)), 3500);
  }, []);

  const lowStockCount = products.filter(p => p.qty <= p.minQty).length;
  const debtCount = customers.filter(c => c.balance > 0).length;

  if (!user) return (
    <>
      <style>{styles}</style>
      <LoginPage onLogin={setUser} />
    </>
  );

  const ROLE_NAV = {
    admin:     ["dashboard","pos","products","customers","invoices","reports","settings"],
    sales:     ["dashboard","pos","customers","invoices"],
    warehouse: ["dashboard","products"],
  };
  const allowedPages = ROLE_NAV[user.role] || ["dashboard"];
  const ALL_NAV = [
    { id: "dashboard", label: "الرئيسية",           icon: "dashboard" },
    { id: "pos",       label: "نقطة البيع",          icon: "pos" },
    { id: "products",  label: "المنتجات والمخزون",   icon: "products", badge: lowStockCount > 0 ? lowStockCount : null },
    { id: "customers", label: "العملاء",              icon: "customers" },
    { id: "invoices",  label: "الفواتير",             icon: "invoices" },
    { id: "reports",   label: "التقارير",             icon: "reports" },
    { id: "settings",  label: "الإعدادات",            icon: "settings" },
  ];
  const navItems = ALL_NAV.filter(n => allowedPages.includes(n.id));
  const pageTitle = navItems.find(n => n.id === page)?.label || "";

  const renderPage = () => {
    if (!allowedPages.includes(page)) return (
      <div style={{ textAlign: "center", padding: 60, color: "var(--text3)" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🚫</div>
        <div style={{ fontSize: 18, fontWeight: 700 }}>غير مصرح لك بالوصول لهذه الصفحة</div>
      </div>
    );
    switch (page) {
      case "dashboard": return <Dashboard products={products} customers={customers} invoices={invoices} wasteLogs={wasteLogs} />;
      case "pos":       return <POSPage products={products} setProducts={setProducts} customers={customers} invoices={invoices} setInvoices={setInvoices} showNotif={showNotif} customerTypes={dynamicCustomerTypes} wasteLogs={wasteLogs} setWasteLogs={setWasteLogs} user={user} reloadData={loadData} />;
      case "products":  return <ProductsPage products={products} setProducts={setProducts} wasteLogs={wasteLogs} setWasteLogs={setWasteLogs} user={user} showNotif={showNotif} reloadData={loadData} />;
      case "customers": return <CustomersPage customers={customers} setCustomers={setCustomers} invoices={invoices} showNotif={showNotif} customerTypes={dynamicCustomerTypes} reloadData={loadData} />;
      case "invoices":  return <InvoicesPage invoices={invoices} customers={customers} showNotif={showNotif} customerTypes={dynamicCustomerTypes} products={products} reloadData={loadData} />;
      case "reports":   return <ReportsPage invoices={invoices} products={products} customers={customers} wasteLogs={wasteLogs} />;
      case "settings":  return <SettingsPage user={user} showNotif={showNotif} reloadData={loadData} />;
      default: return null;
    }
  };

  return (
    <>
      <style>{styles}</style>
      <Notifications notifs={notifs} />

      <div className="app">
        {/* SIDEBAR */}
        <div className={`sidebar ${sidebarOpen ? "open" : ""}`}>
          <div className="logo-area">
            <div>
              <div className="logo-brand">ASH PURE</div>
              <div className="logo-sub">نظام إدارة المبيعات</div>
            </div>
            <button className="close-sidebar-btn" onClick={() => setSidebarOpen(false)}><Icon name="close" size={24} /></button>
          </div>

          <nav className="nav">
            <div className="nav-section">القائمة الرئيسية</div>
            {navItems.slice(0, 2).map(item => (
              <div key={item.id} className={`nav-item ${page === item.id ? "active" : ""}`} onClick={() => { setPage(item.id); if (window.innerWidth < 900) setSidebarOpen(false); }}>
                <Icon name={item.icon} size={18} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.badge && <span style={{ background: "var(--red)", color: "#fff", fontSize: 10, padding: "2px 6px", borderRadius: 10 }}>{item.badge}</span>}
              </div>
            ))}

            <div className="nav-section">الإدارة</div>
            {navItems.slice(2, 6).map(item => (
              <div key={item.id} className={`nav-item ${page === item.id ? "active" : ""}`} onClick={() => { setPage(item.id); if (window.innerWidth < 900) setSidebarOpen(false); }}>
                <Icon name={item.icon} size={18} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.badge && <span style={{ background: "var(--red)", color: "#fff", fontSize: 10, padding: "2px 6px", borderRadius: 10 }}>{item.badge}</span>}
              </div>
            ))}

            <div className="nav-section">النظام</div>
            {navItems.slice(6).map(item => (
              <div key={item.id} className={`nav-item ${page === item.id ? "active" : ""}`} onClick={() => { setPage(item.id); if (window.innerWidth < 900) setSidebarOpen(false); }}>
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
              </div>
            ))}
          </nav>

          <div className="sidebar-footer">
            {debtCount > 0 && (
              <div className="alert alert-danger" style={{ marginBottom: 10, padding: "8px 12px", fontSize: 12 }}>
                <Icon name="warning" size={14} /> {debtCount} عميل لديه مديونيات
              </div>
            )}
            <div className="user-info">
              <div className="user-avatar">{user.name?.charAt(0) || "A"}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="user-name">{user.name}</div>
                <div className="user-role">{user.role === "admin" ? "مدير النظام" : user.role === "warehouse" ? "مدير المخزن" : "مندوب مبيعات"}</div>
              </div>
              <button className="btn-icon" title="تسجيل الخروج" onClick={() => setUser(null)}><Icon name="logout" size={16} /></button>
            </div>
          </div>
        </div>
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />

        {/* MAIN */}
        <div className="main">
          <header className="header">
            <div className="header-left">
              <button className="menu-toggle" onClick={() => setSidebarOpen(true)}><Icon name="menu" size={24} style={{ color: "var(--gold)" }} /></button>
              <span className="header-title">{pageTitle}</span>
            </div>
            {/* Center Logo Branding */}
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span className="logo-brand" style={{ fontSize: 18, fontWeight: 900, letterSpacing: 1.5 }}>ASH PURE</span>
              <span style={{ background: "var(--gold)", color: "#000", fontSize: 9, fontWeight: 900, padding: "2px 4px", borderRadius: 4, transform: "scale(0.85)" }}>AP</span>
            </div>
            <div className="header-actions">
              <div className="search-bar">
                <Icon name="search" size={16} />
                <input value={globalSearch} onChange={e => setGlobalSearch(e.target.value)} placeholder="بحث سريع..." />
              </div>
              <button className="btn-icon" style={{ position: "relative", color: "var(--gold)" }} title="الإشعارات" onClick={() => setPage("products")}>
                <Icon name="bell" size={18} />
                {lowStockCount > 0 && <span style={{ position: "absolute", top: -4, left: -4, width: 16, height: 16, background: "var(--red)", borderRadius: "50%", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>{lowStockCount}</span>}
              </button>
              <button className="btn btn-primary btn-sm" style={{ borderRadius: 22, color: "#fff", background: "linear-gradient(135deg, var(--gold), var(--gold-dark))" }} onClick={() => setPage("pos")}><Icon name="cart" size={16} />بيع جديد</button>
            </div>
          </header>

          <div className="content">
            {renderPage()}
          </div>
        </div>
      </div>
    </>
  );
}
