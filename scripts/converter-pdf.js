/**
 * PDF CONVERSION FUNCTIONS
 * Handles all PDF-related conversions and operations
 */

// ========================================
// IMAGE TO PDF
// ========================================

/**
 * Convert single image to PDF
 * @param {File} file - Image file
 * @returns {Promise<Blob>}
 */
async function imageToPDF(file) {
    try {
        const { jsPDF } = window.jspdf;
        const img = await loadImage(file);

        // Calculate PDF dimensions (A4 ratio)
        const imgWidth = img.naturalWidth;
        const imgHeight = img.naturalHeight;
        const ratio = imgWidth / imgHeight;

        let pdfWidth = 210; // A4 width in mm
        let pdfHeight = pdfWidth / ratio;

        // If height exceeds A4, scale down
        if (pdfHeight > 297) {
            pdfHeight = 297;
            pdfWidth = pdfHeight * ratio;
        }

        const pdf = new jsPDF({
            orientation: ratio > 1 ? 'landscape' : 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const dataUrl = await readFileAsDataURL(file);
        pdf.addImage(dataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight);

        const pdfBlob = pdf.output('blob');
        return pdfBlob;
    } catch (error) {
        throw new Error(`Image to PDF conversion failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for image to PDF conversion
 */
async function handleImageToPDF(files, options) {
    try {
        showProgress('Converting image to PDF...');

        const file = files[0];

        simulateProgress(updateProgress, 1500);

        const blob = await imageToPDF(file);

        const originalName = file.name.split('.')[0];
        const filename = `${originalName}.pdf`;

        updateProgress(100);
        showDownload(blob, filename);
        showToast('PDF created successfully!', 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// MULTIPLE IMAGES TO PDF
// ========================================

/**
 * Convert multiple images to single PDF
 * @param {Array<File>} files - Array of image files
 * @returns {Promise<Blob>}
 */
async function multipleImagesToPDF(files) {
    try {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const img = await loadImage(file);

            // Calculate dimensions
            const imgWidth = img.naturalWidth;
            const imgHeight = img.naturalHeight;
            const ratio = imgWidth / imgHeight;

            let pdfWidth = 210;
            let pdfHeight = pdfWidth / ratio;

            if (pdfHeight > 297) {
                pdfHeight = 297;
                pdfWidth = pdfHeight * ratio;
            }

            // Add new page for subsequent images
            if (i > 0) {
                pdf.addPage();
            }

            const dataUrl = await readFileAsDataURL(file);
            pdf.addImage(dataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight);
        }

        const pdfBlob = pdf.output('blob');
        return pdfBlob;
    } catch (error) {
        throw new Error(`Multiple images to PDF failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for multiple images to PDF
 */
async function handleMultipleImagesToPDF(files, options) {
    try {
        showProgress(`Converting ${files.length} images to PDF...`);

        simulateProgress(updateProgress, 2000);

        const blob = await multipleImagesToPDF(files);

        const filename = 'merged_images.pdf';

        updateProgress(100);
        showDownload(blob, filename);
        showToast(`${files.length} images merged into PDF!`, 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// TEXT TO PDF
// ========================================

/**
 * Convert text to PDF
 * @param {string} text - Text content
 * @param {Object} options - PDF options
 * @returns {Promise<Blob>}
 */
async function textToPDF(text, options = {}) {
    try {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const fontSize = options.fontSize || 12;
        const margin = options.margin || 20;
        const lineHeight = options.lineHeight || 7;

        pdf.setFontSize(fontSize);

        // Split text into lines that fit the page width
        const pageWidth = 210 - (margin * 2);
        const lines = pdf.splitTextToSize(text, pageWidth);

        let y = margin;
        const pageHeight = 297 - margin;

        lines.forEach((line, index) => {
            if (y > pageHeight) {
                pdf.addPage();
                y = margin;
            }
            pdf.text(line, margin, y);
            y += lineHeight;
        });

        const pdfBlob = pdf.output('blob');
        return pdfBlob;
    } catch (error) {
        throw new Error(`Text to PDF conversion failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for text to PDF conversion
 */
async function handleTextToPDF(files, options) {
    try {
        showProgress('Converting text to PDF...');

        const file = files[0];
        const text = await readFileAsText(file);

        simulateProgress(updateProgress, 1500);

        const pdfOptions = {
            fontSize: parseInt(options.fontSize || 12),
            margin: parseInt(options.margin || 20),
            lineHeight: parseInt(options.lineHeight || 7)
        };

        const blob = await textToPDF(text, pdfOptions);

        const originalName = file.name.split('.')[0];
        const filename = `${originalName}.pdf`;

        updateProgress(100);
        showDownload(blob, filename);
        showToast('PDF created from text!', 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// HTML TO PDF
// ========================================

/**
 * Convert HTML to PDF
 * @param {string} html - HTML content
 * @returns {Promise<Blob>}
 */
async function htmlToPDF(html) {
    try {
        // Create temporary container
        const container = document.createElement('div');
        container.innerHTML = html;
        container.style.position = 'absolute';
        container.style.left = '-9999px';
        container.style.width = '800px';
        document.body.appendChild(container);

        // Convert to canvas using html2canvas
        const canvas = await html2canvas(container, {
            scale: 2,
            useCORS: true,
            logging: false
        });

        // Remove temporary container
        document.body.removeChild(container);

        // Create PDF
        const { jsPDF } = window.jspdf;
        const imgWidth = 210;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        const pdf = new jsPDF({
            orientation: imgHeight > imgWidth ? 'portrait' : 'landscape',
            unit: 'mm',
            format: 'a4'
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);

        const pdfBlob = pdf.output('blob');
        return pdfBlob;
    } catch (error) {
        throw new Error(`HTML to PDF conversion failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for HTML to PDF conversion
 */
async function handleHTMLToPDF(files, options) {
    try {
        showProgress('Converting HTML to PDF...');

        const file = files[0];
        const html = await readFileAsText(file);

        simulateProgress(updateProgress, 2000);

        const blob = await htmlToPDF(html);

        const originalName = file.name.split('.')[0];
        const filename = `${originalName}.pdf`;

        updateProgress(100);
        showDownload(blob, filename);
        showToast('PDF created from HTML!', 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// CANVAS TO PDF
// ========================================

/**
 * Convert canvas to PDF
 * @param {HTMLCanvasElement} canvas - Canvas element
 * @param {string} filename - PDF filename
 * @returns {Promise<Blob>}
 */
async function canvasToPDF(canvas, filename = 'canvas.pdf') {
    try {
        const { jsPDF } = window.jspdf;

        const imgWidth = 210;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        const pdf = new jsPDF({
            orientation: imgHeight > imgWidth ? 'portrait' : 'landscape',
            unit: 'mm',
            format: 'a4'
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);

        const pdfBlob = pdf.output('blob');
        return pdfBlob;
    } catch (error) {
        throw new Error(`Canvas to PDF conversion failed: ${getUserFriendlyError(error)}`);
    }
}

// ========================================
// BLANK PDF CREATION
// ========================================

/**
 * Create blank PDF
 * @param {number} pages - Number of pages
 * @returns {Promise<Blob>}
 */
async function createBlankPDF(pages = 1) {
    try {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        for (let i = 1; i < pages; i++) {
            pdf.addPage();
        }

        const pdfBlob = pdf.output('blob');
        return pdfBlob;
    } catch (error) {
        throw new Error(`Blank PDF creation failed: ${getUserFriendlyError(error)}`);
    }
}

// Export functions (if using modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        imageToPDF,
        handleImageToPDF,
        multipleImagesToPDF,
        handleMultipleImagesToPDF,
        textToPDF,
        handleTextToPDF,
        htmlToPDF,
        handleHTMLToPDF,
        canvasToPDF,
        createBlankPDF
    };
}
