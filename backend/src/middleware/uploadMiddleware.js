import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";
import { v2 as cloudinary } from "cloudinary";
import { httpError } from "../utils/helpers.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const extensionByMime = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    // Never trust the original filename. Use a generated name + known extension.
    const ext = extensionByMime[file.mimetype] || ".img";
    cb(null, `${Date.now()}-${randomUUID()}${ext}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (extensionByMime[file.mimetype]) return cb(null, true);
    return cb(new Error("Only JPG, PNG, WEBP or GIF images are allowed"));
  },
});

/**
 * Checks the file signature (magic bytes), not only the browser-supplied MIME.
 */
export async function validateImageFile(file) {
  if (!file) return;
  const handle = await fs.promises.open(file.path, "r");
  try {
    const buffer = Buffer.alloc(12);
    await handle.read(buffer, 0, 12, 0);
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng = buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isGif = buffer.subarray(0, 4).toString("ascii") === "GIF8";
    const isWebp = buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";

    if (!isJpeg && !isPng && !isGif && !isWebp) {
      throw httpError(400, "The uploaded file is not a valid image. Use JPG, PNG, WEBP or GIF.");
    }
  } finally {
    await handle.close();
  }
}

export async function removeLocalFile(filename) {
  if (!filename) return;
  const target = path.basename(filename);
  const full = path.join(uploadDir, target);
  await fs.promises.unlink(full).catch(() => {});
}

export function cloudinaryEnabled() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

export function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  return cloudinary;
}

/**
 * Stores an image in Cloudinary when configured. Otherwise it uses the
 * backend's own protected /uploads folder (not an arbitrary computer path).
 * Local URLs are stored as relative paths so they keep working after deploy.
 */
export async function storeImage(file) {
  if (!file) return { image_url: null, image_public_id: null };

  if (cloudinaryEnabled()) {
    const cld = configureCloudinary();
    const result = await cld.uploader.upload(file.path, {
      folder: "iitm-ocean-brew/products",
      resource_type: "image",
    });
    await removeLocalFile(file.filename);
    return { image_url: result.secure_url, image_public_id: result.public_id };
  }

  return {
    image_url: `/uploads/${file.filename}`,
    image_public_id: `local:${file.filename}`,
  };
}

export async function deleteStoredImage(publicId) {
  if (!publicId) return;

  if (publicId.startsWith("local:")) {
    await removeLocalFile(publicId.slice("local:".length));
    return;
  }

  if (cloudinaryEnabled()) {
    const cld = configureCloudinary();
    await cld.uploader.destroy(publicId).catch(() => {});
  }
}

export function safeUnlinkUpload(file) {
  if (file?.filename) removeLocalFile(file.filename);
}
