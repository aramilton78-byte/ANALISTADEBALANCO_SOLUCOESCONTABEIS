import * as XLSX from 'xlsx';
import mammoth from 'mammoth';

export interface ParsedUploadPayload {
  fileName: string;
  fileType: 'pdf' | 'spreadsheet' | 'docx';
  mimeType: string;
  base64Pdf?: string;
  extractedText?: string;
  previewSummary: string;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function htmlTablesToMarkdown(html: string): string {
  if (typeof DOMParser === 'undefined') {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const blocks: string[] = [];

  const walk = (node: Node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr'));
      const mdRows: string[] = [];
      rows.forEach((tr, idx) => {
        const cells = Array.from(tr.querySelectorAll('th, td')).map((cell) =>
          (cell.textContent || '').replace(/\s+/g, ' ').trim()
        );
        if (cells.some((c) => c.length > 0)) {
          mdRows.push(`| ${cells.join(' | ')} |`);
          if (idx === 0) {
            mdRows.push(`| ${cells.map(() => '---').join(' | ')} |`);
          }
        }
      });
      if (mdRows.length > 0) {
        blocks.push(mdRows.join('\n'));
      }
      return;
    }

    if (['h1', 'h2', 'h3', 'h4', 'p', 'li'].includes(tag)) {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (text) {
        if (tag.startsWith('h')) {
          blocks.push(`### ${text}`);
        } else {
          blocks.push(text);
        }
      }
      return;
    }

    Array.from(el.children).forEach(walk);
  };

  Array.from(doc.body.children).forEach(walk);
  return blocks.join('\n\n');
}

export async function parseFinancialFile(file: File): Promise<ParsedUploadPayload> {
  const name = file.name;
  const ext = name.split('.').pop()?.toLowerCase() || '';

  if (ext === 'pdf' || file.type === 'application/pdf') {
    if (file.size > 20 * 1024 * 1024) {
      throw new Error(
        'O arquivo PDF excede o limite de 20 MB. Reduza o tamanho ou envie apenas as páginas das demonstrações financeiras.'
      );
    }
    const buffer = await file.arrayBuffer();
    const base64Pdf = arrayBufferToBase64(buffer);
    return {
      fileName: name,
      fileType: 'pdf',
      mimeType: 'application/pdf',
      base64Pdf,
      previewSummary: `PDF multimodal (${(file.size / 1024).toFixed(0)} KB) pronto para leitura nativa`,
    };
  }

  if (['xlsx', 'xls', 'csv'].includes(ext)) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const markdownSections: string[] = [];

    workbook.SheetNames.forEach((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(
        sheet,
        { header: 1, defval: '' }
      );
      const nonEmptyRows = rows.filter((row) =>
        row.some((cell) => String(cell ?? '').trim() !== '')
      );
      if (nonEmptyRows.length === 0) return;

      const maxCols = Math.max(...nonEmptyRows.map((r) => r.length));
      const mdLines: string[] = [`## Planilha: ${sheetName}`];

      nonEmptyRows.forEach((row, idx) => {
        const padded = Array.from({ length: maxCols }, (_, i) =>
          String(row[i] ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim()
        );
        mdLines.push(`| ${padded.join(' | ')} |`);
        if (idx === 0) {
          mdLines.push(`| ${padded.map(() => '---').join(' | ')} |`);
        }
      });
      markdownSections.push(mdLines.join('\n'));
    });

    const extractedText = markdownSections.join('\n\n');
    if (!extractedText.trim()) {
      throw new Error('A planilha enviada está vazia ou não possui células legíveis.');
    }

    return {
      fileName: name,
      fileType: 'spreadsheet',
      mimeType: file.type || 'text/markdown',
      extractedText,
      previewSummary: `${workbook.SheetNames.length} aba(s) extraída(s) via SheetJS em formato estruturado`,
    };
  }

  if (ext === 'docx') {
    const buffer = await file.arrayBuffer();
    const htmlResult = await mammoth.convertToHtml({ arrayBuffer: buffer });
    let extractedText = htmlTablesToMarkdown(htmlResult.value);

    if (!extractedText.trim()) {
      const rawResult = await mammoth.extractRawText({ arrayBuffer: buffer });
      extractedText = rawResult.value.trim();
    }

    if (!extractedText.trim()) {
      throw new Error('O documento Word (.docx) não possui texto ou tabelas legíveis.');
    }

    return {
      fileName: name,
      fileType: 'docx',
      mimeType: 'text/markdown',
      extractedText,
      previewSummary: `Documento Word convertido via Mammoth (${extractedText.length.toLocaleString('pt-BR')} caracteres)`,
    };
  }

  throw new Error(
    'Formato não suportado. Utilize arquivos .pdf, .xlsx, .xls, .csv ou .docx.'
  );
}
