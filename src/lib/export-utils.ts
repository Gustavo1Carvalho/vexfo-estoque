import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { format } from "date-fns";

export type ExportColumn = { header: string; key: string };

export function exportToPdf(opts: {
  title: string;
  columns: ExportColumn[];
  rows: Record<string, any>[];
  filename?: string;
}) {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const now = new Date();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(0, 87, 255);
  doc.rect(0, 0, pageWidth, 60, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("VEXFO Fibra", 40, 28);
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text("Sistema de Estoque", 40, 46);

  doc.setTextColor(20, 20, 30);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(opts.title, 40, 90);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(90, 90, 100);
  doc.text(`Gerado em ${format(now, "dd/MM/yyyy HH:mm")}`, 40, 106);
  doc.text(`Total de registros: ${opts.rows.length}`, pageWidth - 40, 106, { align: "right" });

  autoTable(doc, {
    startY: 120,
    head: [opts.columns.map((c) => c.header)],
    body: opts.rows.map((r) => opts.columns.map((c) => formatCell(r[c.key]))),
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [0, 87, 255], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 249, 255] },
    margin: { left: 40, right: 40 },
    didDrawPage: () => {
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 130);
      doc.text("Sistema de Estoque VEXFO Fibra", 40, pageHeight - 20);
      const pageNum = (doc as any).internal.getNumberOfPages();
      doc.text(`Página ${pageNum}`, pageWidth - 40, pageHeight - 20, { align: "right" });
    },
  });

  const fname = (opts.filename ?? slug(opts.title)) + `-${format(now, "yyyyMMdd-HHmm")}.pdf`;
  doc.save(fname);
}

export function exportToExcel(opts: {
  title: string;
  columns: ExportColumn[];
  rows: Record<string, any>[];
  filename?: string;
}) {
  const data = opts.rows.map((r) => {
    const o: Record<string, any> = {};
    for (const c of opts.columns) o[c.header] = formatCell(r[c.key]);
    return o;
  });
  const ws = XLSX.utils.json_to_sheet(data, { header: opts.columns.map((c) => c.header) });
  ws["!cols"] = opts.columns.map((c) => ({ wch: Math.max(12, c.header.length + 4) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, opts.title.slice(0, 30));
  const fname = (opts.filename ?? slug(opts.title)) + `-${format(new Date(), "yyyyMMdd-HHmm")}.xlsx`;
  XLSX.writeFile(wb, fname);
}

function formatCell(v: any): string {
  if (v == null) return "";
  if (v instanceof Date) return format(v, "dd/MM/yyyy HH:mm");
  return String(v);
}

function slug(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}