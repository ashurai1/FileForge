/**
 * IMAGE CONVERSION FUNCTIONS
 * Handles all image-related conversions and operations
 */

// ========================================
// IMAGE FORMAT CONVERSION
// ========================================

/**
 * Convert image to different format
 * @param {File} file - Source image file
 * @param {string} targetFormat - Target format (jpeg, png, webp)
 * @param {number} quality - Quality (0-1)
 * @returns {Promise<Blob>}
 */
async function convertImageFormat(file, targetFormat, quality = 0.92) {
    try {
        const img = await loadImage(file);
        const canvas = createCanvasFromImage(img, img.naturalWidth, img.naturalHeight);

        const mimeType = `image/${targetFormat === 'jpg' ? 'jpeg' : targetFormat}`;
        const blob = await canvasToBlob(canvas, mimeType, quality);

        return blob;
    } catch (error) {
        throw new Error(`Image conversion failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for image format conversion
 */
async function handleImageFormatConversion(files, options) {
    try {
        showProgress('Converting image format...');

        const file = files[0];
        const targetFormat = options.format || 'png';
        const quality = parseFloat(options.quality || 0.92);

        // Simulate progress
        simulateProgress(updateProgress, 1500);

        const blob = await convertImageFormat(file, targetFormat, quality);

        const originalName = file.name.split('.')[0];
        const extension = targetFormat === 'jpg' ? 'jpg' : targetFormat;
        const filename = `${originalName}_converted.${extension}`;

        updateProgress(100);
        showDownload(blob, filename);
        showToast('Image converted successfully!', 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// IMAGE COMPRESSION
// ========================================

/**
 * Compress image
 * @param {File} file - Source image file
 * @param {number} quality - Quality (0-1)
 * @param {number} maxWidth - Maximum width (optional)
 * @param {number} maxHeight - Maximum height (optional)
 * @returns {Promise<Blob>}
 */
async function compressImage(file, quality = 0.8, maxWidth = null, maxHeight = null) {
    try {
        const img = await loadImage(file);
        let width = img.naturalWidth;
        let height = img.naturalHeight;

        // Resize if max dimensions specified
        if (maxWidth || maxHeight) {
            const ratio = Math.min(
                maxWidth ? maxWidth / width : 1,
                maxHeight ? maxHeight / height : 1
            );

            if (ratio < 1) {
                width = Math.round(width * ratio);
                height = Math.round(height * ratio);
            }
        }

        const canvas = createCanvasFromImage(img, width, height);
        const blob = await canvasToBlob(canvas, 'image/jpeg', quality);

        return blob;
    } catch (error) {
        throw new Error(`Image compression failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for image compression
 */
async function handleImageCompression(files, options) {
    try {
        showProgress('Compressing image...');

        const file = files[0];
        const quality = parseFloat(options.quality || 80) / 100;
        const maxWidth = options.maxWidth ? parseInt(options.maxWidth) : null;
        const maxHeight = options.maxHeight ? parseInt(options.maxHeight) : null;

        simulateProgress(updateProgress, 1500);

        const blob = await compressImage(file, quality, maxWidth, maxHeight);

        const originalName = file.name.split('.')[0];
        const filename = `${originalName}_compressed.jpg`;

        const originalSize = formatFileSize(file.size);
        const compressedSize = formatFileSize(blob.size);
        const savings = Math.round((1 - blob.size / file.size) * 100);

        updateProgress(100);
        showDownload(blob, filename);
        showToast(`Compressed! ${originalSize} → ${compressedSize} (${savings}% smaller)`, 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// IMAGE RESIZING
// ========================================

/**
 * Resize image
 * @param {File} file - Source image file
 * @param {number} width - Target width
 * @param {number} height - Target height
 * @param {boolean} maintainRatio - Maintain aspect ratio
 * @returns {Promise<Blob>}
 */
async function resizeImage(file, width, height, maintainRatio = true) {
    try {
        const img = await loadImage(file);

        let targetWidth = width;
        let targetHeight = height;

        if (maintainRatio) {
            const ratio = img.naturalWidth / img.naturalHeight;
            if (width && !height) {
                targetHeight = Math.round(width / ratio);
            } else if (height && !width) {
                targetWidth = Math.round(height * ratio);
            } else if (width && height) {
                // Fit within bounds
                const widthRatio = width / img.naturalWidth;
                const heightRatio = height / img.naturalHeight;
                const scale = Math.min(widthRatio, heightRatio);
                targetWidth = Math.round(img.naturalWidth * scale);
                targetHeight = Math.round(img.naturalHeight * scale);
            }
        }

        const canvas = createCanvasFromImage(img, targetWidth, targetHeight);
        const blob = await canvasToBlob(canvas, file.type, 0.92);

        return blob;
    } catch (error) {
        throw new Error(`Image resize failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for image resizing
 */
async function handleImageResize(files, options) {
    try {
        showProgress('Resizing image...');

        const file = files[0];
        const width = parseInt(options.width) || null;
        const height = parseInt(options.height) || null;
        const maintainRatio = options.maintainRatio !== 'false';

        if (!width && !height) {
            throw new Error('Please specify width or height');
        }

        simulateProgress(updateProgress, 1500);

        const blob = await resizeImage(file, width, height, maintainRatio);

        const originalName = file.name.split('.')[0];
        const extension = file.name.split('.').pop();
        const filename = `${originalName}_${width || 'auto'}x${height || 'auto'}.${extension}`;

        updateProgress(100);
        showDownload(blob, filename);
        showToast('Image resized successfully!', 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// IMAGE ROTATION
// ========================================

/**
 * Rotate image
 * @param {File} file - Source image file
 * @param {number} degrees - Rotation degrees (90, 180, 270)
 * @returns {Promise<Blob>}
 */
async function rotateImage(file, degrees) {
    try {
        const img = await loadImage(file);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Adjust canvas size for rotation
        if (degrees === 90 || degrees === 270) {
            canvas.width = img.naturalHeight;
            canvas.height = img.naturalWidth;
        } else {
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
        }

        // Rotate
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((degrees * Math.PI) / 180);
        ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

        const blob = await canvasToBlob(canvas, file.type, 0.92);
        return blob;
    } catch (error) {
        throw new Error(`Image rotation failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for image rotation
 */
async function handleImageRotation(files, options) {
    try {
        showProgress('Rotating image...');

        const file = files[0];
        const degrees = parseInt(options.rotation || 90);

        simulateProgress(updateProgress, 1000);

        const blob = await rotateImage(file, degrees);

        const originalName = file.name.split('.')[0];
        const extension = file.name.split('.').pop();
        const filename = `${originalName}_rotated_${degrees}.${extension}`;

        updateProgress(100);
        showDownload(blob, filename);
        showToast('Image rotated successfully!', 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// IMAGE FILTERS
// ========================================

/**
 * Apply filter to image
 * @param {File} file - Source image file
 * @param {string} filter - Filter type
 * @returns {Promise<Blob>}
 */
async function applyImageFilter(file, filter) {
    try {
        const img = await loadImage(file);
        const canvas = createCanvasFromImage(img, img.naturalWidth, img.naturalHeight);
        const ctx = canvas.getContext('2d');

        // Apply CSS filter
        const filters = {
            grayscale: 'grayscale(100%)',
            sepia: 'sepia(100%)',
            blur: 'blur(5px)',
            brightness: 'brightness(150%)',
            contrast: 'contrast(150%)',
            invert: 'invert(100%)'
        };

        if (filters[filter]) {
            ctx.filter = filters[filter];
            ctx.drawImage(img, 0, 0);
        }

        const blob = await canvasToBlob(canvas, file.type, 0.92);
        return blob;
    } catch (error) {
        throw new Error(`Filter application failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for image filters
 */
async function handleImageFilter(files, options) {
    try {
        showProgress('Applying filter...');

        const file = files[0];
        const filter = options.filter || 'grayscale';

        simulateProgress(updateProgress, 1000);

        const blob = await applyImageFilter(file, filter);

        const originalName = file.name.split('.')[0];
        const extension = file.name.split('.').pop();
        const filename = `${originalName}_${filter}.${extension}`;

        updateProgress(100);
        showDownload(blob, filename);
        showToast('Filter applied successfully!', 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// IMAGE CROPPING
// ========================================

/**
 * Crop image
 * @param {File} file - Source image file
 * @param {Object} cropData - Crop dimensions {x, y, width, height}
 * @returns {Promise<Blob>}
 */
async function cropImage(file, cropData) {
    try {
        const img = await loadImage(file);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        canvas.width = cropData.width;
        canvas.height = cropData.height;

        ctx.drawImage(
            img,
            cropData.x, cropData.y, cropData.width, cropData.height,
            0, 0, cropData.width, cropData.height
        );

        const blob = await canvasToBlob(canvas, file.type, 0.92);
        return blob;
    } catch (error) {
        throw new Error(`Image crop failed: ${getUserFriendlyError(error)}`);
    }
}

// ========================================
// METADATA EXTRACTION
// ========================================

/**
 * Handler for metadata extraction
 */
async function handleMetadataExtraction(files, options) {
    try {
        showProgress('Extracting metadata...');

        const file = files[0];

        simulateProgress(updateProgress, 1000);

        const metadata = await extractImageMetadata(file);

        // Create text file with metadata
        const metadataText = Object.entries(metadata)
            .map(([key, value]) => `${key}: ${value}`)
            .join('\n');

        const blob = new Blob([metadataText], { type: 'text/plain' });
        const filename = `${file.name.split('.')[0]}_metadata.txt`;

        updateProgress(100);
        showDownload(blob, filename);
        showToast('Metadata extracted successfully!', 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// Export functions (if using modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        convertImageFormat,
        handleImageFormatConversion,
        compressImage,
        handleImageCompression,
        resizeImage,
        handleImageResize,
        rotateImage,
        handleImageRotation,
        applyImageFilter,
        handleImageFilter,
        cropImage,
        handleMetadataExtraction
    };
}
