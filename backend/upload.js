// backend/upload.js
import multer from "multer";
import path from "path";
import fs from "fs";

const dir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, dir),
  filename: (_, file, cb) => {
    const ts = Date.now();
    const safe = (file.originalname || "file")
      .replace(/[^\w.\-]+/g, "_")
      .slice(0, 180);
    cb(null, `${ts}-${safe}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});
