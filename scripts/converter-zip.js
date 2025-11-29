/**
 * FILE OPERATIONS & ZIP FUNCTIONS
 * Handles ZIP/UNZIP and other file operations
 */

// ========================================
// ZIP FILES
// ========================================

/**
 * Create ZIP from multiple files
 * @param {Array<File>} files - Array of files to zip
 * @param {string} zipName - ZIP filename
 * @returns {Promise<Blob>}
 */
async function createZip(files, zipName = 'archive.zip') {
    try {
        const zip = new JSZip();

        // Add all files to ZIP
        for (const file of files) {
            const arrayBuffer = await readFileAsArrayBuffer(file);
            zip.file(file.name, arrayBuffer);
        }

        // Generate ZIP blob
        const zipBlob = await zip.generateAsync({
            type: 'blob',
            compression: 'DEFLATE',
            compressionOptions: {
                level: 9
            }
        });

        return zipBlob;
    } catch (error) {
        throw new Error(`ZIP creation failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for ZIP creation
 */
async function handleCreateZip(files, options) {
    try {
        showProgress(`Creating ZIP with ${files.length} files...`);

        simulateProgress(updateProgress, 2000);

        const zipName = options.zipName || 'archive.zip';
        const blob = await createZip(files, zipName);

        updateProgress(100);
        showDownload(blob, zipName);
        showToast(`ZIP created with ${files.length} files!`, 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// UNZIP FILES
// ========================================

/**
 * Extract files from ZIP
 * @param {File} zipFile - ZIP file
 * @returns {Promise<Array>}
 */
async function extractZip(zipFile) {
    try {
        const arrayBuffer = await readFileAsArrayBuffer(zipFile);
        const zip = await JSZip.loadAsync(arrayBuffer);

        const extractedFiles = [];

        // Extract all files
        for (const [filename, file] of Object.entries(zip.files)) {
            if (!file.dir) {
                const blob = await file.async('blob');
                extractedFiles.push({
                    filename: filename,
                    blob: blob,
                    size: blob.size
                });
            }
        }

        return extractedFiles;
    } catch (error) {
        throw new Error(`ZIP extraction failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for ZIP extraction
 */
async function handleExtractZip(files, options) {
    try {
        showProgress('Extracting ZIP file...');

        const zipFile = files[0];

        simulateProgress(updateProgress, 2000);

        const extractedFiles = await extractZip(zipFile);

        if (extractedFiles.length === 0) {
            throw new Error('No files found in ZIP');
        }

        updateProgress(100);

        // If single file, download directly
        if (extractedFiles.length === 1) {
            const file = extractedFiles[0];
            showDownload(file.blob, file.filename);
            showToast('File extracted successfully!', 'success');
        } else {
            // Multiple files - download as separate ZIP or show list
            // For now, we'll create a new ZIP with extracted files
            const repackedZip = await createZip(
                extractedFiles.map(f => new File([f.blob], f.filename)),
                'extracted_files.zip'
            );
            showDownload(repackedZip, 'extracted_files.zip');
            showToast(`${extractedFiles.length} files extracted!`, 'success');
        }

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// BASE64 CONVERSION
// ========================================

/**
 * Convert file to Base64
 * @param {File} file - File to convert
 * @returns {Promise<string>}
 */
async function convertFileToBase64(file) {
    try {
        const base64 = await fileToBase64(file);
        return base64;
    } catch (error) {
        throw new Error(`Base64 conversion failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for file to Base64 conversion
 */
async function handleFileToBase64(files, options) {
    try {
        showProgress('Converting to Base64...');

        const file = files[0];

        simulateProgress(updateProgress, 1000);

        const base64 = await convertFileToBase64(file);

        // Create text file with Base64 content
        const content = `File: ${file.name}\nMIME Type: ${file.type}\nSize: ${formatFileSize(file.size)}\n\nBase64 Data:\n${base64}`;
        const blob = new Blob([content], { type: 'text/plain' });

        const filename = `${file.name.split('.')[0]}_base64.txt`;

        updateProgress(100);
        showDownload(blob, filename);
        showToast('Converted to Base64!', 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

/**
 * Handler for Base64 to file conversion
 */
async function handleBase64ToFile(files, options) {
    try {
        showProgress('Converting Base64 to file...');

        const file = files[0];
        const content = await readFileAsText(file);

        // Extract Base64 data (assume it's after "Base64 Data:" or just the content)
        let base64Data = content;
        if (content.includes('Base64 Data:')) {
            base64Data = content.split('Base64 Data:')[1].trim();
        }

        // Remove whitespace and newlines
        base64Data = base64Data.replace(/\s/g, '');

        simulateProgress(updateProgress, 1000);

        // Determine MIME type (default to binary)
        const mimeType = options.mimeType || 'application/octet-stream';
        const filename = options.filename || 'decoded_file.bin';

        const decodedFile = base64ToFile(base64Data, filename, mimeType);
        const blob = new Blob([decodedFile], { type: mimeType });

        updateProgress(100);
        showDownload(blob, filename);
        showToast('Base64 decoded successfully!', 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// FILE SPLITTING
// ========================================

/**
 * Split large file into chunks
 * @param {File} file - File to split
 * @param {number} chunkSizeMB - Chunk size in MB
 * @returns {Promise<Array<Blob>>}
 */
async function splitFile(file, chunkSizeMB = 10) {
    try {
        const chunkSize = chunkSizeMB * 1024 * 1024;
        const chunks = [];
        let offset = 0;

        while (offset < file.size) {
            const chunk = file.slice(offset, offset + chunkSize);
            chunks.push(chunk);
            offset += chunkSize;
        }

        return chunks;
    } catch (error) {
        throw new Error(`File splitting failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for file splitting
 */
async function handleFileSplit(files, options) {
    try {
        showProgress('Splitting file...');

        const file = files[0];
        const chunkSizeMB = parseInt(options.chunkSize || 10);

        simulateProgress(updateProgress, 1500);

        const chunks = await splitFile(file, chunkSizeMB);

        // Create ZIP with all chunks
        const zip = new JSZip();
        const baseName = file.name.split('.')[0];
        const extension = file.name.split('.').pop();

        chunks.forEach((chunk, index) => {
            const chunkName = `${baseName}.part${index + 1}.${extension}`;
            zip.file(chunkName, chunk);
        });

        const zipBlob = await zip.generateAsync({ type: 'blob' });

        updateProgress(100);
        showDownload(zipBlob, `${baseName}_split.zip`);
        showToast(`File split into ${chunks.length} parts!`, 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// ========================================
// FILE MERGING
// ========================================

/**
 * Merge multiple files into one
 * @param {Array<File>} files - Files to merge
 * @param {string} mimeType - Output MIME type
 * @returns {Promise<Blob>}
 */
async function mergeFiles(files, mimeType = 'application/octet-stream') {
    try {
        const chunks = [];

        for (const file of files) {
            const arrayBuffer = await readFileAsArrayBuffer(file);
            chunks.push(arrayBuffer);
        }

        const mergedBlob = new Blob(chunks, { type: mimeType });
        return mergedBlob;
    } catch (error) {
        throw new Error(`File merging failed: ${getUserFriendlyError(error)}`);
    }
}

/**
 * Handler for file merging
 */
async function handleFileMerge(files, options) {
    try {
        showProgress(`Merging ${files.length} files...`);

        simulateProgress(updateProgress, 1500);

        const mimeType = options.mimeType || 'application/octet-stream';
        const blob = await mergeFiles(files, mimeType);

        const filename = options.filename || 'merged_file.bin';

        updateProgress(100);
        showDownload(blob, filename);
        showToast('Files merged successfully!', 'success');

    } catch (error) {
        hideProgress();
        showToast(error.message, 'error');
    }
}

// Export functions (if using modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        createZip,
        handleCreateZip,
        extractZip,
        handleExtractZip,
        convertFileToBase64,
        handleFileToBase64,
        handleBase64ToFile,
        splitFile,
        handleFileSplit,
        mergeFiles,
        handleFileMerge
    };
}
