
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Upload folders
const imageUploadPath = path.join(__dirname, "../uploads/images");
const fileUploadPath = path.join(__dirname, "../uploads/files");

fs.mkdirSync(imageUploadPath, { recursive: true });
fs.mkdirSync(fileUploadPath, { recursive: true });

// Allowed image types
const allowedImageTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif"
];

// Allowed document types
const allowedFileTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/plain",
    "application/zip",
    "application/x-zip-compressed"
];

// Generate unique file name
const storage = (destinationPath) => {
    return multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, destinationPath);
        },

        filename: (req, file, cb) => {
            const uniqueName =
                `${Date.now()}-${Math.round(Math.random() * 1e9)}`;

            const extension =
                path.extname(file.originalname).toLowerCase();

            cb(null, uniqueName + extension);
        }
    });
};

// Image upload middleware
const imageUpload = multer({
    storage: storage(imageUploadPath),

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        if (allowedImageTypes.includes(file.mimetype)) {
            return cb(null, true);
        }

        cb(new Error("Only JPG, JPEG, PNG, WEBP and GIF images are allowed"));
    }
});

// Single document upload middleware
const fileUpload = multer({
    storage: storage(fileUploadPath),

    limits: {
        fileSize: 10 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        if (allowedFileTypes.includes(file.mimetype)) {
            return cb(null, true);
        }

        cb(new Error("Only PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT and ZIP files are allowed"));
    }
});

// Multiple document upload middleware
const multipleFileUpload = multer({
    storage: storage(fileUploadPath),

    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 5
    },

    fileFilter: (req, file, cb) => {
        if (allowedFileTypes.includes(file.mimetype)) {
            return cb(null, true);
        }

        cb(new Error("Invalid document file type"));
    }
});

module.exports = {
    imageUpload,
    fileUpload,
    multipleFileUpload
};
