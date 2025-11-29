/**
 * UI MANAGEMENT
 * Functions for managing UI interactions, modals, toasts, and animations
 */

// ========================================
// TOAST NOTIFICATIONS
// ========================================

/**
 * Show toast notification
 * @param {string} message - Toast message
 * @param {string} type - Toast type (success, error, info)
 * @param {number} duration - Duration in ms
 */
function showToast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toastContainer');

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: '✓',
        error: '✕',
        info: 'ℹ'
    };

    toast.innerHTML = `
        <span class="toast-icon">${icons[type]}</span>
        <span class="toast-message">${message}</span>
    `;

    container.appendChild(toast);

    // Auto remove after duration
    setTimeout(() => {
        toast.style.animation = 'slide-in-right 0.3s ease reverse';
        setTimeout(() => {
            container.removeChild(toast);
        }, 300);
    }, duration);
}

// ========================================
// MODAL MANAGEMENT
// ========================================

let currentTool = null;
let selectedFiles = [];

/**
 * Open converter modal
 * @param {Object} tool - Tool configuration
 */
function openModal(tool) {
    currentTool = tool;
    selectedFiles = [];

    const modal = document.getElementById('converterModal');
    const title = document.getElementById('modalTitle');
    const subtitle = document.getElementById('modalSubtitle');

    title.textContent = tool.name;
    subtitle.textContent = tool.description;

    // Reset modal state
    resetModal();

    // Show modal
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

/**
 * Close converter modal
 */
function closeModal() {
    const modal = document.getElementById('converterModal');
    modal.classList.remove('active');
    document.body.style.overflow = '';

    // Reset state
    currentTool = null;
    selectedFiles = [];
    resetModal();
}

/**
 * Reset modal to initial state
 */
function resetModal() {
    // Hide all sections
    document.getElementById('filePreview').classList.add('hidden');
    document.getElementById('conversionOptions').classList.add('hidden');
    document.getElementById('progressContainer').classList.add('hidden');
    document.getElementById('convertBtn').classList.add('hidden');
    document.getElementById('downloadSection').classList.add('hidden');

    // Show upload zone
    document.getElementById('uploadZone').classList.remove('hidden');

    // Clear previews
    document.getElementById('previewList').innerHTML = '';

    // Reset file input
    document.getElementById('fileInput').value = '';

    // Reset progress
    document.getElementById('progressFill').style.width = '0%';
    document.getElementById('progressText').textContent = 'Processing...';
}

// ========================================
// FILE UPLOAD HANDLING
// ========================================

/**
 * Handle file selection
 * @param {FileList} files - Selected files
 */
async function handleFileSelection(files) {
    if (!currentTool) return;

    // Validate files
    const validFiles = [];
    for (const file of files) {
        if (validateFileType(file, currentTool.acceptedTypes)) {
            if (validateFileSize(file, 50)) {
                validFiles.push(file);
            } else {
                showToast(`File ${file.name} is too large (max 50MB)`, 'error');
            }
        } else {
            showToast(`File ${file.name} has invalid type`, 'error');
        }
    }

    if (validFiles.length === 0) {
        showToast('No valid files selected', 'error');
        return;
    }

    // Check if tool supports multiple files
    if (!currentTool.multiple && validFiles.length > 1) {
        showToast('This tool only supports single file conversion', 'error');
        selectedFiles = [validFiles[0]];
    } else {
        selectedFiles = validFiles;
    }

    // Show file preview
    await displayFilePreview();

    // Show conversion options if available
    if (currentTool.options) {
        displayConversionOptions();
    }

    // Show convert button
    document.getElementById('convertBtn').classList.remove('hidden');

    // Hide upload zone
    document.getElementById('uploadZone').classList.add('hidden');
}

/**
 * Display file preview
 */
async function displayFilePreview() {
    const previewContainer = document.getElementById('filePreview');
    const previewList = document.getElementById('previewList');

    previewList.innerHTML = '';

    for (const file of selectedFiles) {
        const item = document.createElement('div');
        item.className = 'preview-item';

        // Create thumbnail for images
        let thumbnailHTML = '<div class="preview-thumbnail"></div>';
        if (file.type.startsWith('image/')) {
            const dataUrl = await readFileAsDataURL(file);
            thumbnailHTML = `<img src="${dataUrl}" alt="${file.name}" class="preview-thumbnail">`;
        }

        // Get dimensions for images
        let metaInfo = `${formatFileSize(file.size)} • ${file.type.split('/')[1].toUpperCase()}`;
        if (file.type.startsWith('image/')) {
            const dimensions = await getImageDimensions(file);
            metaInfo += ` • ${dimensions.width}×${dimensions.height}`;
        }

        item.innerHTML = `
            ${thumbnailHTML}
            <div class="preview-info">
                <div class="preview-name">${file.name}</div>
                <div class="preview-meta">${metaInfo}</div>
            </div>
        `;

        previewList.appendChild(item);
    }

    previewContainer.classList.remove('hidden');
}

/**
 * Display conversion options
 */
function displayConversionOptions() {
    const optionsContainer = document.getElementById('conversionOptions');
    optionsContainer.innerHTML = '';

    currentTool.options.forEach(option => {
        const group = document.createElement('div');
        group.className = 'option-group';

        let inputHTML = '';

        if (option.type === 'select') {
            inputHTML = `
                <select id="${option.id}" class="option-select">
                    ${option.choices.map(choice =>
                `<option value="${choice.value}">${choice.label}</option>`
            ).join('')}
                </select>
            `;
        } else if (option.type === 'number') {
            inputHTML = `
                <input 
                    type="number" 
                    id="${option.id}" 
                    class="option-input"
                    min="${option.min || 0}"
                    max="${option.max || 100}"
                    value="${option.default || option.min || 0}"
                    step="${option.step || 1}"
                >
            `;
        } else if (option.type === 'range') {
            inputHTML = `
                <input 
                    type="range" 
                    id="${option.id}" 
                    class="option-input"
                    min="${option.min || 0}"
                    max="${option.max || 100}"
                    value="${option.default || 50}"
                    step="${option.step || 1}"
                >
                <span id="${option.id}-value">${option.default || 50}</span>
            `;
        }

        group.innerHTML = `
            <label class="option-label" for="${option.id}">${option.label}</label>
            ${inputHTML}
        `;

        optionsContainer.appendChild(group);

        // Add event listener for range inputs to update value display
        if (option.type === 'range') {
            const input = document.getElementById(option.id);
            const valueDisplay = document.getElementById(`${option.id}-value`);
            input.addEventListener('input', (e) => {
                valueDisplay.textContent = e.target.value;
            });
        }
    });

    optionsContainer.classList.remove('hidden');
}

/**
 * Get conversion options values
 * @returns {Object}
 */
function getConversionOptions() {
    const options = {};

    if (currentTool.options) {
        currentTool.options.forEach(option => {
            const element = document.getElementById(option.id);
            if (element) {
                options[option.id] = element.value;
            }
        });
    }

    return options;
}

// ========================================
// PROGRESS MANAGEMENT
// ========================================

/**
 * Show progress bar
 * @param {string} text - Progress text
 */
function showProgress(text = 'Processing...') {
    const container = document.getElementById('progressContainer');
    const progressText = document.getElementById('progressText');

    progressText.textContent = text;
    container.classList.remove('hidden');

    // Hide convert button
    document.getElementById('convertBtn').classList.add('hidden');
}

/**
 * Update progress
 * @param {number} percent - Progress percentage (0-100)
 */
function updateProgress(percent) {
    const fill = document.getElementById('progressFill');
    fill.style.width = `${percent}%`;
}

/**
 * Hide progress bar
 */
function hideProgress() {
    const container = document.getElementById('progressContainer');
    container.classList.add('hidden');
    updateProgress(0);
}

// ========================================
// DOWNLOAD MANAGEMENT
// ========================================

let downloadBlob = null;
let downloadFilename = null;

/**
 * Show download section
 * @param {Blob} blob - File blob
 * @param {string} filename - Download filename
 */
function showDownload(blob, filename) {
    downloadBlob = blob;
    downloadFilename = filename;

    const section = document.getElementById('downloadSection');
    section.classList.remove('hidden');

    hideProgress();
}

/**
 * Trigger download
 */
function triggerDownload() {
    if (downloadBlob && downloadFilename) {
        downloadFile(downloadBlob, downloadFilename);
        showToast('File downloaded successfully!', 'success');
    }
}

// ========================================
// SEARCH FUNCTIONALITY
// ========================================

/**
 * Filter tools based on search query
 * @param {string} query - Search query
 */
function filterTools(query) {
    const normalizedQuery = query.toLowerCase().trim();

    if (!normalizedQuery) {
        // Show all tools
        document.querySelectorAll('.tool-card').forEach(card => {
            card.style.display = '';
        });
        return;
    }

    document.querySelectorAll('.tool-card').forEach(card => {
        const name = card.querySelector('.tool-name').textContent.toLowerCase();
        const description = card.querySelector('.tool-description').textContent.toLowerCase();

        if (name.includes(normalizedQuery) || description.includes(normalizedQuery)) {
            card.style.display = '';
        } else {
            card.style.display = 'none';
        }
    });
}

// ========================================
// THEME MANAGEMENT
// ========================================

/**
 * Toggle theme
 */
function toggleTheme() {
    const currentTheme = document.body.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    document.body.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
}

/**
 * Load saved theme
 */
function loadTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.body.setAttribute('data-theme', savedTheme);
}

// ========================================
// DRAG AND DROP
// ========================================

/**
 * Setup drag and drop for upload zone
 */
function setupDragAndDrop() {
    const uploadZone = document.getElementById('uploadZone');

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => {
            uploadZone.classList.add('drag-over');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => {
            uploadZone.classList.remove('drag-over');
        }, false);
    });

    uploadZone.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        handleFileSelection(files);
    }, false);
}

// ========================================
// INITIALIZATION
// ========================================

/**
 * Initialize UI event listeners
 */
function initializeUI() {
    // Load theme
    loadTheme();

    // Theme toggle
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);

    // Modal close
    document.getElementById('modalClose').addEventListener('click', closeModal);
    document.getElementById('modalOverlay').addEventListener('click', closeModal);

    // File input
    document.getElementById('fileInput').addEventListener('change', (e) => {
        handleFileSelection(e.target.files);
    });

    // Clear files
    document.getElementById('clearFiles').addEventListener('click', () => {
        selectedFiles = [];
        resetModal();
    });

    // Convert button
    document.getElementById('convertBtn').addEventListener('click', async () => {
        if (currentTool && currentTool.handler) {
            await currentTool.handler(selectedFiles, getConversionOptions());
        }
    });

    // Download button
    document.getElementById('downloadBtn').addEventListener('click', triggerDownload);

    // Search input
    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', debounce((e) => {
        filterTools(e.target.value);
    }, 300));

    // Setup drag and drop
    setupDragAndDrop();

    // Smooth scroll for nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            const target = document.getElementById(targetId);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }

            // Update active link
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });
}

// Export functions (if using modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        showToast,
        openModal,
        closeModal,
        resetModal,
        handleFileSelection,
        displayFilePreview,
        displayConversionOptions,
        getConversionOptions,
        showProgress,
        updateProgress,
        hideProgress,
        showDownload,
        triggerDownload,
        filterTools,
        toggleTheme,
        loadTheme,
        setupDragAndDrop,
        initializeUI
    };
}
