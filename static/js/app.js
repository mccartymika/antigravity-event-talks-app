document.addEventListener('DOMContentLoaded', () => {
    // State Variables
    let allUpdates = [];
    let activeFilters = {
        search: '',
        type: 'ALL'
    };
    let currentTweetUpdate = null;

    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshSpinner = document.getElementById('refresh-spinner');
    const searchInput = document.getElementById('search-input');
    const typeFilter = document.getElementById('type-filter');
    const feedContainer = document.getElementById('feed-container');
    
    // Stats Elements
    const statTotal = document.getElementById('stat-total');
    const statFeatures = document.getElementById('stat-features');
    const statIssues = document.getElementById('stat-issues');
    const statSource = document.getElementById('stat-source');
    
    // Modal Elements
    const tweetModal = document.getElementById('tweet-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const modalContent = document.querySelector('.modal-content');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const tweetLinkPreview = document.getElementById('tweet-link-preview');
    const charCount = document.getElementById('char-count');
    const progressCircle = document.querySelector('.progress-ring__circle');
    const modalCopyBtn = document.getElementById('modal-copy-btn');
    const modalTweetBtn = document.getElementById('modal-tweet-btn');
    const charWarningMsg = document.getElementById('char-warning-msg');
    
    // Toast Element
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');

    // Progress Ring Constants
    const radius = 14;
    const circumference = 2 * Math.PI * radius;
    if (progressCircle) {
        progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
        progressCircle.style.strokeDashoffset = circumference;
    }

    // Load Initial Data
    fetchUpdates();

    // Event Listeners
    refreshBtn.addEventListener('click', () => {
        fetchUpdates(true);
    });

    searchInput.addEventListener('input', (e) => {
        activeFilters.search = e.target.value.toLowerCase().trim();
        renderFeed();
    });

    typeFilter.addEventListener('change', (e) => {
        activeFilters.type = e.target.value;
        renderFeed();
    });

    // Close Modal Event Listeners
    closeModalBtn.addEventListener('click', hideModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) hideModal();
    });

    // Character Counter input listener
    tweetTextarea.addEventListener('input', () => {
        updateCharCounter();
    });

    modalCopyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(tweetTextarea.value)
            .then(() => showToast('Tweet text copied to clipboard!'))
            .catch(() => showToast('Failed to copy text', true));
    });

    modalTweetBtn.addEventListener('click', () => {
        const text = encodeURIComponent(tweetTextarea.value);
        const url = `https://twitter.com/intent/tweet?text=${text}`;
        window.open(url, '_blank', 'width=600,height=400');
        hideModal();
    });

    // Fetch Updates from Backend API
    function fetchUpdates(forceRefresh = false) {
        toggleSpinner(true);
        
        let url = '/api/updates';
        if (forceRefresh) {
            url += '?refresh=true';
        }

        fetch(url)
            .then(res => {
                if (!res.ok) {
                    throw new Error(`Server returned status ${res.status}`);
                }
                return res.json();
            })
            .then(data => {
                if (data.success) {
                    allUpdates = data.updates;
                    updateDashboard(data.source);
                    populateTypeFilter();
                    renderFeed();
                    if (forceRefresh) {
                        showToast('Release notes successfully refreshed!');
                    }
                } else {
                    throw new Error(data.error || 'Failed to fetch updates');
                }
            })
            .catch(err => {
                console.error(err);
                showToast(`Error: ${err.message}`, true);
                renderErrorState(err.message);
            })
            .finally(() => {
                toggleSpinner(false);
            });
    }

    // Toggle Loading Spinner
    function toggleSpinner(show) {
        if (show) {
            refreshSpinner.classList.add('active');
            refreshBtn.disabled = true;
        } else {
            refreshSpinner.classList.remove('active');
            refreshBtn.disabled = false;
        }
    }

    // Populate Select Options based on available types in the feed
    function populateTypeFilter() {
        const types = new Set();
        allUpdates.forEach(up => {
            if (up.type) types.add(up.type);
        });

        // Clear existing except first
        typeFilter.innerHTML = '<option value="ALL">All Types</option>';
        
        Array.from(types).sort().forEach(type => {
            const option = document.createElement('option');
            option.value = type;
            option.textContent = type;
            typeFilter.appendChild(option);
        });

        typeFilter.value = activeFilters.type;
    }

    // Update Dashboard Metrics
    function updateDashboard(source) {
        statTotal.textContent = allUpdates.length;
        
        const featureCount = allUpdates.filter(u => u.type.toLowerCase() === 'feature').length;
        statFeatures.textContent = featureCount;
        
        const issueCount = allUpdates.filter(u => {
            const t = u.type.toLowerCase();
            return t.includes('issue') || t.includes('deprecated') || t.includes('changed');
        }).length;
        statIssues.textContent = issueCount;

        statSource.textContent = source === 'live' ? 'Live RSS' : 'Cache';
        statSource.className = 'stat-value value-source';
        if (source === 'live') {
            statSource.style.color = '#10b981'; // green for live
        } else {
            statSource.style.color = '#8b5cf6'; // purple for cache
        }
    }

    // Filter Updates
    function getFilteredUpdates() {
        return allUpdates.filter(up => {
            // Filter by type
            if (activeFilters.type !== 'ALL' && up.type !== activeFilters.type) {
                return false;
            }
            
            // Filter by search text
            if (activeFilters.search) {
                const searchStr = `${up.date} ${up.type} ${up.text}`.toLowerCase();
                if (!searchStr.includes(activeFilters.search)) {
                    return false;
                }
            }
            
            return true;
        });
    }

    // Render Feed
    function renderFeed() {
        const filtered = getFilteredUpdates();
        feedContainer.innerHTML = '';

        if (filtered.length === 0) {
            renderEmptyState();
            return;
        }

        // Group updates by date
        const groups = {};
        filtered.forEach(up => {
            if (!groups[up.date]) {
                groups[up.date] = [];
            }
            groups[up.date].push(up);
        });

        // Render each date group
        Object.keys(groups).forEach(date => {
            const dateGroup = document.createElement('div');
            dateGroup.className = 'date-group';

            const header = document.createElement('div');
            header.className = 'date-header';
            header.innerHTML = `
                <h2 class="date-title">${date}</h2>
                <div class="date-line"></div>
            `;
            dateGroup.appendChild(header);

            groups[date].forEach(update => {
                const card = createUpdateCard(update);
                dateGroup.appendChild(card);
            });

            feedContainer.appendChild(dateGroup);
        });
    }

    // Helper to determine CSS variable for update type color badge
    function getTypeColorVar(type) {
        const t = type.toLowerCase();
        if (t === 'feature') return 'var(--color-feature)';
        if (t === 'announcement') return 'var(--color-announcement)';
        if (t === 'changed') return 'var(--color-changed)';
        if (t === 'deprecated') return 'var(--color-deprecated)';
        if (t.includes('issue')) return 'var(--color-issue)';
        if (t === 'resolved') return 'var(--color-resolved)';
        return 'var(--color-general)';
    }

    // Create Card DOM Element
    function createUpdateCard(update) {
        const card = document.createElement('article');
        card.className = 'update-card';
        card.style.setProperty('--type-color', getTypeColorVar(update.type));
        card.setAttribute('data-id', update.id);

        // Header
        const header = document.createElement('div');
        header.className = 'card-header';
        
        const badgeWrapper = document.createElement('div');
        badgeWrapper.className = 'badge-wrapper';
        badgeWrapper.innerHTML = `<span class="badge">${update.type}</span>`;
        
        const actions = document.createElement('div');
        actions.className = 'card-actions';

        const tweetBtn = document.createElement('button');
        tweetBtn.className = 'btn btn-secondary';
        tweetBtn.innerHTML = `
            <svg class="icon icon-twitter" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
            <span>Tweet</span>
        `;
        tweetBtn.addEventListener('click', () => showTweetModal(update));

        const linkBtn = document.createElement('a');
        linkBtn.className = 'btn btn-secondary';
        linkBtn.href = update.link;
        linkBtn.target = '_blank';
        linkBtn.rel = 'noopener noreferrer';
        linkBtn.innerHTML = `
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                <polyline points="15 3 21 3 21 9"></polyline>
                <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
            <span>Details</span>
        `;

        actions.appendChild(tweetBtn);
        actions.appendChild(linkBtn);
        header.appendChild(badgeWrapper);
        header.appendChild(actions);

        // Body
        const body = document.createElement('div');
        body.className = 'card-body';
        body.innerHTML = update.html;

        // Render checkboxes, code tags, lists cleanly, and intercept anchors if needed
        const anchors = body.querySelectorAll('a');
        anchors.forEach(a => {
            a.setAttribute('target', '_blank');
            a.setAttribute('rel', 'noopener noreferrer');
        });

        card.appendChild(header);
        card.appendChild(body);

        return card;
    }

    // Show Tweet Modal
    function showTweetModal(update) {
        currentTweetUpdate = update;
        
        // Construct pre-populated tweet
        const emojiMap = {
            'feature': '🚀',
            'announcement': '📢',
            'changed': '🔄',
            'deprecated': '⚠️',
            'issue': '❌',
            'known issue': '❌',
            'resolved': '✅',
            'update': '⚡'
        };
        const emoji = emojiMap[update.type.toLowerCase()] || '⚡';
        
        const headerText = `${emoji} BigQuery ${update.type} (${update.date}): `;
        const footerText = ` #BigQuery ${update.link}`;
        
        // X/Twitter limit is 280 characters.
        const maxTextLen = 280 - headerText.length - footerText.length;
        
        let updateText = update.text;
        if (updateText.length > maxTextLen) {
            updateText = updateText.substring(0, maxTextLen - 3) + '...';
        }
        
        tweetTextarea.value = `${headerText}${updateText}${footerText}`;
        tweetLinkPreview.textContent = update.link.replace('https://', '');
        
        tweetModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        
        updateCharCounter();
        tweetTextarea.focus();
    }

    // Hide Modal
    function hideModal() {
        tweetModal.classList.remove('active');
        document.body.style.overflow = '';
        currentTweetUpdate = null;
    }

    // Update Tweet Character Counter
    function updateCharCounter() {
        const len = tweetTextarea.value.length;
        const remaining = 280 - len;
        
        charCount.textContent = remaining;
        
        // Progress Ring Drawing
        const progress = Math.min(len / 280, 1);
        const offset = circumference - (progress * circumference);
        
        if (progressCircle) {
            progressCircle.style.strokeDashoffset = offset;
            
            // Color thresholds
            if (len > 280) {
                progressCircle.style.stroke = 'var(--color-deprecated)'; // Red
                charCount.className = 'text-danger';
                charWarningMsg.textContent = 'Exceeds character limit!';
                charWarningMsg.className = 'char-warning-msg text-danger active';
                modalTweetBtn.disabled = true;
            } else if (remaining <= 20) {
                progressCircle.style.stroke = 'var(--color-changed)'; // Amber
                charCount.className = 'text-warning';
                charWarningMsg.textContent = '';
                charWarningMsg.className = 'char-warning-msg';
                modalTweetBtn.disabled = false;
            } else {
                progressCircle.style.stroke = 'var(--color-primary)'; // Blue
                charCount.className = '';
                charWarningMsg.textContent = '';
                charWarningMsg.className = 'char-warning-msg';
                modalTweetBtn.disabled = false;
            }
        }
    }

    // Show Notification Toast
    function showToast(message, isError = false) {
        toastMessage.textContent = message;
        
        if (isError) {
            toast.classList.add('toast-error');
        } else {
            toast.classList.remove('toast-error');
        }
        
        toast.classList.add('active');
        
        setTimeout(() => {
            toast.classList.remove('active');
        }, 3000);
    }

    // Render States: Empty
    function renderEmptyState() {
        feedContainer.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    <line x1="8" y1="11" x2="14" y2="11"></line>
                </svg>
                <h3>No updates found</h3>
                <p>We couldn't find any release notes matching your search or filters. Try adjusting your query.</p>
            </div>
        `;
    }

    // Render States: Error
    function renderErrorState(message) {
        feedContainer.innerHTML = `
            <div class="error-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"></polygon>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <h3>Failed to load release notes</h3>
                <p>${message || 'An error occurred while fetching the feed from Google.'}</p>
                <button id="retry-btn" class="btn btn-secondary">Retry Fetch</button>
            </div>
        `;
        
        document.getElementById('retry-btn').addEventListener('click', () => {
            fetchUpdates(true);
        });
    }
});
