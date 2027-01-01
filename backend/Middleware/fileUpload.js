const multer = require("multer");
const path = require("path");
const fs = require("fs");

const imageUploadPath = path.join(__dirname, "../uploads/images");
const fileUploadPath = path.join(__dirname, "../uploads/files");
const audioUploadPath = path.join(__dirname, "../uploads/audio");

[imageUploadPath, fileUploadPath, audioUploadPath].forEach((folder) => {
  fs.mkdirSync(folder, { recursive: true });
});

// Common storage
const storage = (destinationPath) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, destinationPath);
    },
    filename: (req, file, cb) => {
      const uniqueName =
        Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, uniqueName + path.extname(file.originalname));
    },
  });

// Image upload
const imageUpload = multer({
  storage: storage(imageUploadPath),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Single file upload
const fileUpload = multer({
  storage: storage(fileUploadPath),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// Multiple file upload
const multipleFileUpload = multer({
  storage: storage(fileUploadPath),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// Audio upload
const audioUpload = multer({
  storage: storage(audioUploadPath),
  limits: { fileSize: 10 * 1024 * 1024 },
});

module.exports = {
  imageUpload,
  fileUpload,
  multipleFileUpload,
  audioUpload,
};
