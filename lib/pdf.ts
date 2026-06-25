import { Buffer } from "node:buffer";
import type { MeetingSummary } from "@/lib/informes";

function escapePdfText(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function stripUnsupported(text: string) {
  return text
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/[^\x09\x0A\x0D\x20-\x7EÀ-ÿ]/g, "");
}

function wrapLine(text: string, maxChars: number) {
  const words = stripUnsupported(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

function textCommands(summary: MeetingSummary, areaName: string, dateLabel: string) {
  const commands: string[] = ["BT", "/F1 22 Tf", "50 790 Td", `(${escapePdfText(stripUnsupported(summary.titulo))}) Tj`];
  let y = 760;
  const line = (text: string, size = 11, indent = 0) => {
    commands.push(`/F1 ${size} Tf`, `1 0 0 1 ${50 + indent} ${y} Tm`, `(${escapePdfText(stripUnsupported(text))}) Tj`);
    y -= size + 7;
    if (y < 70) {
      y = 70;
      commands.push("/F1 10 Tf", "1 0 0 1 50 45 Tm", "(Continua en notas del sistema si el resumen es muy extenso.) Tj");
    }
  };
  const block = (title: string, body: string | string[]) => {
    y -= 6;
    line(title, 14);
    const items = Array.isArray(body) ? body : [body];
    for (const item of items) {
      for (const wrapped of wrapLine(item, 88)) line(Array.isArray(body) ? `- ${wrapped}` : wrapped, 10, Array.isArray(body) ? 10 : 0);
    }
  };

  line(`${areaName} · ${dateLabel}`, 10);
  block("Resumen", summary.resumen);
  block("Puntos clave", summary.puntos_clave.length ? summary.puntos_clave : ["Sin puntos clave detectados."]);
  block("Acuerdos", summary.acuerdos.length ? summary.acuerdos : ["Sin acuerdos claros detectados."]);
  block("Pendientes posibles", summary.pendientes.length ? summary.pendientes : ["Sin pendientes claros detectados."]);
  commands.push("ET");
  return commands.join("\n");
}

export function createMeetingSummaryPdf(summary: MeetingSummary, areaName: string, dateLabel: string) {
  const stream = textCommands(summary, areaName, dateLabel);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, "latin1");
}
