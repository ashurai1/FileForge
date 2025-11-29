/**
 * UTILITY FUNCTIONS
 * Helper functions for file operations, validation, and conversions
 */

// ========================================
// FILE VALIDATION
// ========================================

/**
 * Validate file type against allowed types
 * @param {File} file - File object to validate
 * @param {Array} allowedTypes - Array of allowed MIME types
 * @returns {boolean}
 */
function validateFileType(file, allowedTypes) {
    return allowedTypes.some(type => {
        if (type.endsWith('/*')) {
            const category = type.split('/')[0];
            return file.type.startsWith(category + '/');
        }
        return file.type === type;
    });
}

/**
 * Validate file size
 * @param {File} file - File object to validate
 * @param {number} maxSizeMB - Maximum size in MB
 * @returns {boolean}
 */
function validateFileSize(file, maxSizeMB = 50) {
    const maxBytes = maxSizeMB * 1024 * 1024;
    return file.size <= maxBytes;
}

/**
 * Format file size to human readable format
 * @param {number} bytes - File size in bytes
 * @returns {string}
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

// ========================================
// FILE READING
// ========================================

/**
 * Read file as Data URL
 * @param {File} file - File to read
 * @returns {Promise<string>}
 */
function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = (e) => reject(e);
        reader.readAsDataURL(file);
    });
}

/**
 * Read file as Array Buffer
 * @param {File} file - File to read
 * @returns {Promise<ArrayBuffer>}
 */
function readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = (e) => reject(e);
        reader.readAsArrayBuffer(file);
    });
}

/**
 * Read file as Text
 * @param {File} file - File to read
 * @returns {Promise<string>}
 */
function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = (e) => reject(e);
        reader.readAsText(file);
    });
}

// ========================================
// IMAGE OPERATIONS
// ========================================

/**
 * Load image from file
 * @param {File} file - Image file
 * @returns {Promise<HTMLImageElement>}
 */
function loadImage(file) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;

        readFileAsDataURL(file).then(dataUrl => {
            img.src = dataUrl;
        }).catch(reject);
    });
}

/**
 * Get image dimensions
 * @param {File} file - Image file
 * @returns {Promise<{width: number, height: number}>}
 */
async function getImageDimensions(file) {
    const img = await loadImage(file);
    return {
        width: img.naturalWidth,
        height: img.naturalHeight
    };
}

/**
 * Create canvas from image
 * @param {HTMLImageElement} img - Image element
 * @param {number} width - Canvas width
 * @param {number} height - Canvas height
 * @returns {HTMLCanvasElement}
 */
function createCanvasFromImage(img, width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);
    return canvas;
}

/**
 * Convert canvas to Blob
 * @param {HTMLCanvasElement} canvas - Canvas element
 * @param {string} mimeType - Output MIME type
 * @param {number} quality - Quality (0-1)
 * @returns {Promise<Blob>}
 */
function canvasToBlob(canvas, mimeType = 'image/png', quality = 1) {
    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (blob) resolve(blob);
                else reject(new Error('Canvas to Blob conversion failed'));
            },
            mimeType,
            quality
        );
    });
}

// ========================================
// FILE DOWNLOAD
// ========================================

/**
 * Trigger file download
 * @param {Blob} blob - File blob
 * @param {string} filename - Download filename
 */
function downloadFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * Download multiple files as ZIP
 * @param {Array} files - Array of {blob, filename}
 * @param {string} zipName - ZIP filename
 */
async function downloadAsZip(files, zipName = 'files.zip') {
    const zip = new JSZip();

    files.forEach(({ blob, filename }) => {
        zip.file(filename, blob);
    });

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadFile(zipBlob, zipName);
}

// ========================================
// DATA CONVERSION
// ========================================

/**
 * Convert Data URL to Blob
 * @param {string} dataUrl - Data URL string
 * @returns {Blob}
 */
function dataURLToBlob(dataUrl) {
    const arr = dataUrl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
}

/**
 * Convert Blob to Data URL
 * @param {Blob} blob - Blob object
 * @returns {Promise<string>}
 */
function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

/**
 * Convert File to Base64
 * @param {File} file - File object
 * @returns {Promise<string>}
 */
async function fileToBase64(file) {
    const dataUrl = await readFileAsDataURL(file);
    return dataUrl.split(',')[1]; // Remove data URL prefix
}

/**
 * Convert Base64 to File
 * @param {string} base64 - Base64 string
 * @param {string} filename - Output filename
 * @param {string} mimeType - MIME type
 * @returns {File}
 */
function base64ToFile(base64, filename, mimeType) {
    const dataUrl = `data:${mimeType};base64,${base64}`;
    const blob = dataURLToBlob(dataUrl);
    return new File([blob], filename, { type: mimeType });
}

// ========================================
// EXIF DATA EXTRACTION
// ========================================

/**
 * Extract basic EXIF data from image
 * @param {File} file - Image file
 * @returns {Promise<Object>}
 */
async function extractImageMetadata(file) {
    const img = await loadImage(file);
    const dimensions = await getImageDimensions(file);

    return {
        filename: file.name,
        size: formatFileSize(file.size),
        type: file.type,
        width: dimensions.width,
        height: dimensions.height,
        aspectRatio: (dimensions.width / dimensions.height).toFixed(2),
        lastModified: new Date(file.lastModified).toLocaleString()
    };
}

// ========================================
// PROGRESS TRACKING
// ========================================

/**
 * Simulate progress for operations
 * @param {Function} callback - Progress callback (0-100)
 * @param {number} duration - Duration in ms
 */
function simulateProgress(callback, duration = 2000) {
    let progress = 0;
    const interval = 50;
    const increment = (interval / duration) * 100;

    const timer = setInterval(() => {
        progress += increment;
        if (progress >= 100) {
            progress = 100;
            clearInterval(timer);
        }
        callback(Math.round(progress));
    }, interval);

    return timer;
}

// ========================================
// MIME TYPE HELPERS
// ========================================

/**
 * Get MIME type from file extension
 * @param {string} filename - Filename with extension
 * @returns {string}
 */
function getMimeTypeFromFilename(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const mimeTypes = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'webp': 'image/webp',
        'gif': 'image/gif',
        'bmp': 'image/bmp',
        'pdf': 'application/pdf',
        'txt': 'text/plain',
        'html': 'text/html',
        'zip': 'application/zip'
    };
    return mimeTypes[ext] || 'application/octet-stream';
}

/**
 * Get file extension from MIME type
 * @param {string} mimeType - MIME type
 * @returns {string}
 */
function getExtensionFromMimeType(mimeType) {
    const extensions = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/gif': 'gif',
        'image/bmp': 'bmp',
        'application/pdf': 'pdf',
        'text/plain': 'txt',
        'text/html': 'html',
        'application/zip': 'zip'
    };
    return extensions[mimeType] || 'bin';
}

// ========================================
// ERROR HANDLING
// ========================================

/**
 * Create user-friendly error message
 * @param {Error} error - Error object
 * @returns {string}
 */
function getUserFriendlyError(error) {
    const errorMessages = {
        'QuotaExceededError': 'File is too large to process',
        'NotReadableError': 'Unable to read file',
        'SecurityError': 'Security error - file access denied',
        'TypeError': 'Invalid file type',
        'NetworkError': 'Network error occurred'
    };

    return errorMessages[error.name] || error.message || 'An unexpected error occurred';
}

// ========================================
// DEBOUNCE & THROTTLE
// ========================================

/**
 * Debounce function
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in ms
 * @returns {Function}
 */
function debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Throttle function
 * @param {Function} func - Function to throttle
 * @param {number} limit - Limit time in ms
 * @returns {Function}
 */
function throttle(func, limit = 300) {
    let inThrottle;
    return function (...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Export functions (if using modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        validateFileType,
        validateFileSize,
        formatFileSize,
        readFileAsDataURL,
        readFileAsArrayBuffer,
        readFileAsText,
        loadImage,
        getImageDimensions,
        createCanvasFromImage,
        canvasToBlob,
        downloadFile,
        downloadAsZip,
        dataURLToBlob,
        blobToDataURL,
        fileToBase64,
        base64ToFile,
        extractImageMetadata,
        simulateProgress,
        getMimeTypeFromFilename,
        getExtensionFromMimeType,
        getUserFriendlyError,
        debounce,
        throttle
    };
}
