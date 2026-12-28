import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { getMedia } from "./data";

async function photograph(doc, id, w, h) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = getMedia(id);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#faf7ef";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const ratio = Math.max(canvas.width / image.width, canvas.height / image.height);
  ctx.drawImage(
    image,
    (canvas.width - image.width * ratio) / 2,
    (canvas.height - image.height * ratio) / 2,
    image.width * ratio,
    image.height * ratio,
  );
  return doc.embedJpg(canvas.toDataURL("image/jpeg", 0.9));
}

export async function makePDF(list) {
  const doc = await PDFDocument.create();
  doc.setTitle("MAKAO — Saved Homes & Shortlist");
  doc.setAuthor("MAKAO");
  const roman = await doc.embedFont(StandardFonts.TimesRoman);
  const italic = await doc.embedFont(StandardFonts.TimesRomanItalic);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const ink = rgb(0.15, 0.24, 0.21);
  const pale = rgb(0.98, 0.97, 0.93);
  const hero = await photograph(doc, "villa", 519, 152);

  for (let j = 0; j < list.length; j += 5) {
    const page = doc.addPage([595, 842]);
    const text = (str, x, y, size, font = sans) =>
      page.drawText(String(str || ""), { x, y, size, font, color: ink });
    page.drawRectangle({ width: 595, height: 842, color: pale });
    text("M A K A O    /    C U R A T E D   H O U S E S   &   B N B S", 38, 798, 9);
    text(1 + j / 5 + "   /   " + Math.ceil(list.length / 5), 524, 798, 10);
    text("Saved homes & itinerary", 38, 739, 38, italic);
    page.drawImage(hero, { x: 38, y: 565, width: 519, height: 152 });

    for (const [i, item] of list.slice(j, j + 5).entries()) {
      const y = 479 - i * 91;
      const photo = await photograph(doc, item.pic || "villa", 96, 64);
      page.drawImage(photo, { x: 38, y, width: 96, height: 64 });
      text(
        item.group === "Stay"
          ? "SELECTED HOME"
          : "DAY " + item.day + "     /     " + item.group.toUpperCase(),
        154,
        y + 53,
        9,
      );
      text(item.title, 154, y + 27, 20, roman);
      text(item.line, 154, y + 7, 10.5);
    }

    page.drawLine({
      start: { x: 38, y: 85 },
      end: { x: 557, y: 85 },
      color: ink,
      thickness: 0.5,
    });
    text("MAKAO", 38, 57, 16, italic);
    text("Personal shortlist only · No stays reserved", 360, 58, 10);
  }

  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([await doc.save()], { type: "application/pdf" }),
  );
  link.download = "MAKAO-saved-homes.pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
