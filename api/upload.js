import formidable from "formidable";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PDFDocument, rgb } from "pdf-lib";

export const config = {
  api: {
    bodyParser: false,
  },
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido" });
  }

  try {
    const form = formidable({ multiples: false });
    const [fields, files] = await form.parse(req);
    const file = files.file[0];
    const filePath = file.filepath || file.path;

    const pdfBytes = fs.readFileSync(filePath);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const pages = pdfDoc.getPages();
    const lastPage = pages[pages.length - 1];
    const { width, height } = lastPage.getSize();

    lastPage.drawText("Assinado digitalmente ✅", {
      x: width - 220,
      y: 40,
      size: 14,
      color: rgb(0, 0.53, 0.71),
    });

    const signedPdfBytes = await pdfDoc.save();
    const outputPath = path.join(__dirname, "signed.pdf");
    fs.writeFileSync(outputPath, signedPdfBytes);

    res.setHeader("Content-Type", "application/json");
    res.status(200).json({ url: "/api/signed.pdf" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro ao processar o PDF" });
  }
}
