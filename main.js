/**
 * MAIN APPLICATION
 * Initializes the app and defines all conversion tools
 */

// ========================================
// TOOL DEFINITIONS
// ========================================

const TOOLS = {
    image: [
        {
            id: 'jpg-to-png',
            name: 'JPG to PNG',
            description: 'Convert JPG images to PNG format',
            icon: '🖼️',
            acceptedTypes: ['image/jpeg', 'image/jpg'],
            multiple: false,
            options: [
                {
                    id: 'quality',
                    label: 'Quality',
                    type: 'range',
                    min: 0,
                    max: 100,
                    default: 92,
                    step: 1
                }
            ],
            handler: async (files, options) => {
                await handleImageFormatConversion(files, {
                    format: 'png',
                    quality: parseFloat(options.quality) / 100
                });
            }
        },
        {
            id: 'png-to-jpg',
            name: 'PNG to JPG',
            description: 'Convert PNG images to JPG format',
            icon: '🖼️',
            acceptedTypes: ['image/png'],
            multiple: false,
            options: [
                {
                    id: 'quality',
                    label: 'Quality',
                    type: 'range',
                    min: 0,
                    max: 100,
                    default: 92,
                    step: 1
                }
            ],
            handler: async (files, options) => {
                await handleImageFormatConversion(files, {
                    format: 'jpg',
                    quality: parseFloat(options.quality) / 100
                });
            }
        },
        {
            id: 'webp-converter',
            name: 'WEBP Converter',
            description: 'Convert images to/from WEBP format',
            icon: '🌐',
            acceptedTypes: ['image/*'],
            multiple: false,
            options: [
                {
                    id: 'format',
                    label: 'Target Format',
                    type: 'select',
                    choices: [
                        { value: 'webp', label: 'WEBP' },
                        { value: 'png', label: 'PNG' },
                        { value: 'jpg', label: 'JPG' }
                    ]
                },
                {
                    id: 'quality',
                    label: 'Quality',
                    type: 'range',
                    min: 0,
                    max: 100,
                    default: 92,
                    step: 1
                }
            ],
            handler: handleImageFormatConversion
        },
        {
            id: 'image-compress',
            name: 'Compress Image',
            description: 'Reduce image file size and quality',
            icon: '📦',
            acceptedTypes: ['image/*'],
            multiple: false,
            options: [
                {
                    id: 'quality',
                    label: 'Quality (%)',
                    type: 'range',
                    min: 10,
                    max: 100,
                    default: 80,
                    step: 5
                }
            ],
            handler: handleImageCompression
        },
        {
            id: 'image-resize',
            name: 'Resize Image',
            description: 'Change image dimensions',
            icon: '📏',
            acceptedTypes: ['image/*'],
            multiple: false,
            options: [
                {
                    id: 'width',
                    label: 'Width (px)',
                    type: 'number',
                    min: 1,
                    max: 10000,
                    default: 800
                },
                {
                    id: 'height',
                    label: 'Height (px)',
                    type: 'number',
                    min: 1,
                    max: 10000,
                    default: 600
                },
                {
                    id: 'maintainRatio',
                    label: 'Maintain Aspect Ratio',
                    type: 'select',
                    choices: [
                        { value: 'true', label: 'Yes' },
                        { value: 'false', label: 'No' }
                    ]
                }
            ],
            handler: handleImageResize
        },
        {
            id: 'image-rotate',
            name: 'Rotate Image',
            description: 'Rotate image by degrees',
            icon: '🔄',
            acceptedTypes: ['image/*'],
            multiple: false,
            options: [
                {
                    id: 'rotation',
                    label: 'Rotation',
                    type: 'select',
                    choices: [
                        { value: '90', label: '90° Clockwise' },
                        { value: '180', label: '180°' },
                        { value: '270', label: '270° Clockwise' }
                    ]
                }
            ],
            handler: handleImageRotation
        },
        {
            id: 'image-filter',
            name: 'Image Filters',
            description: 'Apply filters to images',
            icon: '🎨',
            acceptedTypes: ['image/*'],
            multiple: false,
            options: [
                {
                    id: 'filter',
                    label: 'Filter Type',
                    type: 'select',
                    choices: [
                        { value: 'grayscale', label: 'Grayscale' },
                        { value: 'sepia', label: 'Sepia' },
                        { value: 'blur', label: 'Blur' },
                        { value: 'brightness', label: 'Brightness' },
                        { value: 'contrast', label: 'Contrast' },
                        { value: 'invert', label: 'Invert' }
                    ]
                }
            ],
            handler: handleImageFilter
        },
        {
            id: 'image-metadata',
            name: 'Extract Metadata',
            description: 'Extract EXIF and image information',
            icon: 'ℹ️',
            acceptedTypes: ['image/*'],
            multiple: false,
            options: [],
            handler: handleMetadataExtraction
        }
    ],
    pdf: [
        {
            id: 'image-to-pdf',
            name: 'Image to PDF',
            description: 'Convert single image to PDF',
            icon: '📄',
            acceptedTypes: ['image/*'],
            multiple: false,
            options: [],
            handler: handleImageToPDF
        },
        {
            id: 'images-to-pdf',
            name: 'Merge Images to PDF',
            description: 'Combine multiple images into one PDF',
            icon: '📑',
            acceptedTypes: ['image/*'],
            multiple: true,
            options: [],
            handler: handleMultipleImagesToPDF
        },
        {
            id: 'text-to-pdf',
            name: 'Text to PDF',
            description: 'Convert text file to PDF',
            icon: '📝',
            acceptedTypes: ['text/plain'],
            multiple: false,
            options: [
                {
                    id: 'fontSize',
                    label: 'Font Size',
                    type: 'number',
                    min: 8,
                    max: 24,
                    default: 12
                }
            ],
            handler: handleTextToPDF
        },
        {
            id: 'html-to-pdf',
            name: 'HTML to PDF',
            description: 'Convert HTML file to PDF',
            icon: '🌐',
            acceptedTypes: ['text/html'],
            multiple: false,
            options: [],
            handler: handleHTMLToPDF
        }
    ],
    file: [
        {
            id: 'create-zip',
            name: 'Create ZIP',
            description: 'Compress multiple files into ZIP',
            icon: '🗜️',
            acceptedTypes: ['*/*'],
            multiple: true,
            options: [],
            handler: handleCreateZip
        },
        {
            id: 'extract-zip',
            name: 'Extract ZIP',
            description: 'Extract files from ZIP archive',
            icon: '📦',
            acceptedTypes: ['application/zip', 'application/x-zip-compressed'],
            multiple: false,
            options: [],
            handler: handleExtractZip
        },
        {
            id: 'file-to-base64',
            name: 'File to Base64',
            description: 'Convert file to Base64 encoding',
            icon: '🔤',
            acceptedTypes: ['*/*'],
            multiple: false,
            options: [],
            handler: handleFileToBase64
        },
        {
            id: 'base64-to-file',
            name: 'Base64 to File',
            description: 'Decode Base64 to file',
            icon: '📁',
            acceptedTypes: ['text/plain'],
            multiple: false,
            options: [
                {
                    id: 'filename',
                    label: 'Output Filename',
                    type: 'text',
                    default: 'decoded_file.bin'
                }
            ],
            handler: handleBase64ToFile
        }
    ]
};

// ========================================
// RENDER TOOLS
// ========================================

/**
 * Render tool cards on the page
 */
function renderTools() {
    // Render image tools
    const imageToolsContainer = document.getElementById('imageTools');
    TOOLS.image.forEach(tool => {
        const card = createToolCard(tool);
        imageToolsContainer.appendChild(card);
    });

    // Render PDF tools
    const pdfToolsContainer = document.getElementById('pdfTools');
    TOOLS.pdf.forEach(tool => {
        const card = createToolCard(tool);
        pdfToolsContainer.appendChild(card);
    });

    // Render file tools
    const fileToolsContainer = document.getElementById('fileTools');
    TOOLS.file.forEach(tool => {
        const card = createToolCard(tool);
        fileToolsContainer.appendChild(card);
    });
}

/**
 * Create tool card element
 * @param {Object} tool - Tool configuration
 * @returns {HTMLElement}
 */
function createToolCard(tool) {
    const card = document.createElement('div');
    card.className = 'tool-card';
    card.setAttribute('data-tool-id', tool.id);

    card.innerHTML = `
        <span class="tool-icon">${tool.icon}</span>
        <h3 class="tool-name">${tool.name}</h3>
        <p class="tool-description">${tool.description}</p>
    `;

    card.addEventListener('click', () => {
        openModal(tool);
    });

    return card;
}

// ========================================
// INITIALIZATION
// ========================================

/**
 * Initialize the application
 */
function initApp() {
    // Initialize UI
    initializeUI();

    // Render tools
    renderTools();

    // Log initialization
    console.log('%c⚡ FileForge Initialized', 'color: #6366f1; font-size: 16px; font-weight: bold;');
    console.log('%c100% Client-Side File Conversion', 'color: #8b5cf6; font-size: 12px;');
}

// Start app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

// ========================================
// GLOBAL ERROR HANDLING
// ========================================

window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    showToast('An unexpected error occurred', 'error');
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    showToast('An unexpected error occurred', 'error');
});
