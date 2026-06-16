// State Management
let releaseNotes = [];
let filteredNotes = [];
let currentFilter = 'all';
let searchQuery = '';

// DOM Elements
const btnRefresh = document.getElementById('btn-refresh');
const refreshIcon = document.getElementById('refresh-icon');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search');
const filterContainer = document.getElementById('filter-container');
const notesGrid = document.getElementById('notes-grid');
const updateCount = document.getElementById('update-count');
const lastUpdated = document.getElementById('last-updated');
const errorBanner = document.getElementById('error-banner');
const errorMessage = document.getElementById('error-message');
const warningBanner = document.getElementById('warning-banner');
const warningMessage = document.getElementById('warning-message');
const emptyState = document.getElementById('empty-state');

// Tweet Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCount = document.getElementById('char-count');
const modalClose = document.getElementById('modal-close');
const modalCancelBtn = document.getElementById('modal-cancel-btn');
const modalTweetBtn = document.getElementById('modal-tweet-btn');

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    setupEventListeners();
});

// Fetch Release Notes from Backend
async function fetchReleaseNotes(forceRefresh = false) {
    showLoading();
    dismissError();
    dismissWarning();
    
    let url = '/api/notes';
    if (forceRefresh) {
        url += '?refresh=true';
    }
    
    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Server error occurred');
        }
        
        releaseNotes = data.entries || [];
        
        if (data.warning) {
            showWarning(data.warning);
        }
        
        // Update last updated timestamp
        const now = new Date();
        lastUpdated.textContent = `Last synced: ${now.toLocaleTimeString()}`;
        
        applyFiltersAndSearch();
        
    } catch (error) {
        console.error('Error fetching release notes:', error);
        showError(error.message || 'Failed to fetch release notes from server.');
        notesGrid.innerHTML = '';
        updateCount.textContent = '0 updates';
    } finally {
        hideLoading();
    }
}

// Setup all DOM interaction events
function setupEventListeners() {
    // Refresh button click
    btnRefresh.addEventListener('click', () => {
        fetchReleaseNotes(true);
    });

    // Search bar typing
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
        applyFiltersAndSearch();
    });

    // Clear search
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        applyFiltersAndSearch();
        searchInput.focus();
    });

    // Filter tags click
    filterContainer.addEventListener('click', (e) => {
        const target = e.target;
        if (target.classList.contains('filter-btn')) {
            // Remove active from all
            document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            // Add active to current
            target.classList.add('active');
            
            currentFilter = target.getAttribute('data-type');
            applyFiltersAndSearch();
        }
    });

    // Modal close events
    modalClose.addEventListener('click', closeTweetModal);
    modalCancelBtn.addEventListener('click', closeTweetModal);
    
    // Close modal when clicking outside the card
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });

    // Textarea character counting
    tweetTextarea.addEventListener('input', () => {
        updateCharCount();
    });

    // Modal submit (tweet intent)
    modalTweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        const encodedText = encodeURIComponent(text);
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodedText}`;
        window.open(twitterUrl, '_blank', 'noopener,noreferrer');
        closeTweetModal();
    });
}

// Helper to filter and search results
function applyFiltersAndSearch() {
    filteredNotes = releaseNotes.filter(note => {
        // Filter match
        let matchesFilter = false;
        if (currentFilter === 'all') {
            matchesFilter = true;
        } else if (currentFilter === 'other') {
            matchesFilter = !['Feature', 'Issue', 'Deprecated'].includes(note.type);
        } else {
            matchesFilter = note.type === currentFilter;
        }
        
        // Search match
        let matchesSearch = true;
        if (searchQuery) {
            const dateMatch = note.date.toLowerCase().includes(searchQuery);
            const typeMatch = note.type.toLowerCase().includes(searchQuery);
            const contentMatch = note.textContent.toLowerCase().includes(searchQuery);
            matchesSearch = dateMatch || typeMatch || contentMatch;
        }
        
        return matchesFilter && matchesSearch;
    });
    
    renderNotes();
}

// Render release note cards to grid
function renderNotes() {
    notesGrid.innerHTML = '';
    
    if (filteredNotes.length === 0) {
        emptyState.style.display = 'flex';
        updateCount.textContent = '0 updates found';
        return;
    }
    
    emptyState.style.display = 'none';
    updateCount.textContent = `${filteredNotes.length} update${filteredNotes.length === 1 ? '' : 's'} found`;
    
    filteredNotes.forEach(note => {
        const card = document.createElement('div');
        card.className = 'note-card';
        
        // Assign CSS custom variable for side accent line color
        let typeColor = 'var(--primary)';
        let tagClass = 'tag-other';
        
        const noteTypeLower = note.type.toLowerCase();
        if (noteTypeLower === 'feature') {
            typeColor = 'var(--color-feature)';
            tagClass = 'tag-feature';
        } else if (noteTypeLower === 'issue') {
            typeColor = 'var(--color-issue)';
            tagClass = 'tag-issue';
        } else if (noteTypeLower === 'deprecated') {
            typeColor = 'var(--color-deprecated)';
            tagClass = 'tag-deprecated';
        } else if (noteTypeLower === 'changed') {
            typeColor = 'var(--color-changed)';
            tagClass = 'tag-changed';
        } else if (noteTypeLower === 'fixed') {
            typeColor = 'var(--color-fixed)';
            tagClass = 'tag-fixed';
        }
        
        card.style.setProperty('--type-color', typeColor);
        
        card.innerHTML = `
            <div class="note-header">
                <div class="note-meta">
                    <span class="type-tag ${tagClass}">${note.type}</span>
                    <span class="note-date">
                        <i class="fa-regular fa-calendar-days"></i> ${note.date}
                    </span>
                </div>
                <div class="card-actions">
                    <button class="action-btn tweet-btn" title="Tweet this update">
                        <i class="fa-brands fa-x-twitter"></i> Tweet
                    </button>
                </div>
            </div>
            <div class="note-body">
                ${note.htmlContent}
            </div>
        `;
        
        // Wire up Tweet button on specific card
        card.querySelector('.tweet-btn').addEventListener('click', () => {
            openTweetModal(note);
        });
        
        notesGrid.appendChild(card);
    });
}

// Open tweet customization modal
function openTweetModal(note) {
    // Generate pre-populated tweet text
    // Example: BigQuery Feature (June 15, 2026): Use Gemini Cloud Assist to analyze your SQL...
    let rawText = note.textContent;
    
    // Truncate text content if it's too long, leaving space for hashtags, links and formatting
    // Max tweet length = 280. 
    // Format: "BigQuery [Type] ([Date]): [Text] https://cloud.google.com/bigquery/docs/release-notes #BigQuery #GCP"
    // Prefix is ~ 35-40 chars. Suffix (link + tags) is ~ 70 chars. 
    // We target about 150 chars for the main update snippet.
    const prefix = `BigQuery ${note.type} (${note.date}): `;
    const suffix = `\n\nRelease notes details: https://cloud.google.com/bigquery/docs/release-notes\n#BigQuery #GCP`;
    
    const maxSnippetLen = 280 - prefix.length - suffix.length - 5; // buffer
    let snippet = rawText;
    if (snippet.length > maxSnippetLen) {
        snippet = snippet.substring(0, maxSnippetLen - 3) + '...';
    }
    
    tweetTextarea.value = `${prefix}"${snippet}"${suffix}`;
    tweetModal.style.display = 'flex';
    updateCharCount();
    tweetTextarea.focus();
    tweetTextarea.setSelectionRange(0, 0); // Put cursor at start for convenience
}

function closeTweetModal() {
    tweetModal.style.display = 'none';
}

function updateCharCount() {
    const count = tweetTextarea.value.length;
    charCount.textContent = count;
    
    // Change coloring based on character length alert zones
    charCount.className = '';
    if (count > 280) {
        charCount.classList.add('error');
        modalTweetBtn.disabled = true;
    } else if (count > 250) {
        charCount.classList.add('warning');
        modalTweetBtn.disabled = false;
    } else {
        modalTweetBtn.disabled = false;
    }
}

// UI feedback functions
function showLoading() {
    btnRefresh.disabled = true;
    refreshIcon.classList.add('spin');
    
    // Render skeleton loading cards
    notesGrid.innerHTML = `
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
    `;
    emptyState.style.display = 'none';
}

function hideLoading() {
    btnRefresh.disabled = false;
    refreshIcon.classList.remove('spin');
}

function showError(msg) {
    errorMessage.textContent = msg;
    errorBanner.style.display = 'flex';
}

function dismissError() {
    errorBanner.style.display = 'none';
}

function showWarning(msg) {
    warningMessage.textContent = msg;
    warningBanner.style.display = 'flex';
}

function dismissWarning() {
    warningBanner.style.display = 'none';
}
