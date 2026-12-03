import multer from "multer";

// Keep the logo in memory and send it straight to Cloudinary (no temp files)
const uploadLogo = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
})

export default uploadLogo;
