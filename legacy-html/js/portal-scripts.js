document.addEventListener('DOMContentLoaded', () => {

    // --- SHARED/GLOBAL FUNCTIONALITY ---
    function loadBlock(elementId, filePath, callback) {
        const el = document.getElementById(elementId);
        if (!el) return;
        fetch(filePath)
            .then(res => res.ok ? res.text() : Promise.reject(`Failed to load ${filePath}: ${res.status}`))
            .then(html => {
                el.innerHTML = html;
                if (callback) callback();
            })
            .catch(err => console.error(`Error loading ${filePath}:`, err));
    }

    // Navigation logic
    function initializeNavigation() {
        const navContainer = document.querySelector("#header .main-nav");
        if (!navContainer) return;

        const navLinks = navContainer.querySelectorAll("a");
        const currentPage = window.location.pathname;

        navLinks.forEach(link => {
            const linkPath = new URL(link.href).pathname;
            link.classList.remove("active");
            if (currentPage.endsWith(linkPath)) {
                link.classList.add("active");
            }
        });

        navContainer.addEventListener('click', (event) => {
            if (event.target.tagName === 'A') {
                navLinks.forEach(link => link.classList.remove('active'));
                event.target.classList.add('active');
            }
        });
    }

    // Accordion functionality
    document.body.addEventListener('click', function(event) {
        const header = event.target.closest('.accordion-header');
        if (header) {
            header.classList.toggle('active');
            const content = header.nextElementSibling;
            if (content && content.classList.contains('accordion-content')) {
                if (content.style.maxHeight) {
                    content.style.maxHeight = null;
                } else {
                    content.style.maxHeight = content.scrollHeight + "px";
                }
            }
        }
    });

    // Generic tab functionality
    function initializeTabs() {
        const tabContainer = document.querySelector('.tabs');
        if (tabContainer) {
            const tabLinks = tabContainer.querySelectorAll('.tab-link');
            const tabContents = tabContainer.querySelectorAll('.tab-content');
            tabLinks.forEach(link => {
                link.addEventListener('click', () => {
                    tabLinks.forEach(l => l.classList.remove('active'));
                    tabContents.forEach(c => c.classList.remove('active'));
                    link.classList.add('active');
                    const activeContent = tabContainer.querySelector(`.tab-content[data-tab="${link.dataset.tab}"]`);
                    if (activeContent) activeContent.classList.add('active');
                });
            });
        }
    }

    // Handle URL hash for tab linking
    function handleTabLinking() {
        const hash = window.location.hash.substring(1);
        if (hash) {
            const tabLink = document.querySelector(`.tab-link[data-tab="${hash}"]`);
            if (tabLink) {
                tabLink.click();
            }
        }
    }
    
    // Page Header logic
    function loadPageHeader(data) {
        const container = document.getElementById('page-header-container');
        if (!container) return;

        fetch('page-header.html')
            .then(res => res.ok ? res.text() : Promise.reject('Failed to load page-header.html'))
            .then(template => {
                container.innerHTML = template;

                const badgeContainer = container.querySelector('#page-header-badge-container');
                const parentContainer = container.querySelector('#page-header-parent-container');
                const descContainer = container.querySelector('#page-header-desc-container');
                const titleEl = container.querySelector('#page-header-main-title');
                const actionContainer = container.querySelector('#page-header-action-container');

                if (data.entityType && data.entityId) {
                    container.querySelector('#page-header-badge-type').textContent = data.entityType;
                    container.querySelector('#page-header-badge-id').textContent = data.entityId;
                    badgeContainer.classList.remove('hidden');
                }

                if (data.parentName) {
                    container.querySelector('#page-header-parent-name').textContent = data.parentName;
                    parentContainer.classList.remove('hidden');
                }

                if (data.title) {
                    titleEl.textContent = data.title;
                }

                if (data.description) {
                    container.querySelector('#page-header-main-desc').innerHTML = data.description; // Use innerHTML to allow for <strong> etc.
                    descContainer.classList.remove('hidden');
                }

                if (data.fullWidth) {
                    actionContainer.classList.add('hidden');
                } else if (data.actionButtonHtml && actionContainer) {
                    actionContainer.innerHTML = data.actionButtonHtml;
                    actionContainer.style.visibility = 'visible';
                }
            })
            .catch(err => console.error('Error loading page header:', err));
    }

    // Rating logic
    function renderStars(rating) {
        let starsHtml = '<span class="star-rating-container">';
        const numericRating = parseInt(rating, 10) || 0;
        for (let i = 1; i <= 5; i++) {
            const starClass = i <= numericRating ? 'bi-star-fill' : 'bi-star';
            starsHtml += `<i class="bi ${starClass} star-rating-star"></i>`;
        }
        starsHtml += '</span>';
        return starsHtml;
    }

    // Expose functions on a global App object
    window.App = window.App || {};
    window.App.loadPageHeader = loadPageHeader;
    window.App.renderStars = renderStars; // Make the star function globally accessible

    // Table enhancements
    function setupTableRowHover() {
        document.body.addEventListener('mouseover', (event) => {
            const row = event.target.closest('tr');
            if (row && row.parentElement.tagName === 'TBODY' && row.querySelector('.btn')) {
                const currentlyHovered = document.querySelector('tr.row-hover');
                if (currentlyHovered && currentlyHovered !== row) {
                    currentlyHovered.classList.remove('row-hover');
                }
                row.classList.add('row-hover');
            }
        });

        document.body.addEventListener('mouseout', (event) => {
            const row = event.target.closest('tr');
            if (row && row.classList.contains('row-hover')) {
                if (!row.contains(event.relatedTarget)) {
                    row.classList.remove('row-hover');
                }
            }
        });
    }
    
    // --- SCRIPT EXECUTION START ---
    loadBlock("header", "header.html", initializeNavigation);
    loadBlock("footer", "footer.html");
    initializeTabs();
    
    setTimeout(handleTabLinking, 100);
    
    setupTableRowHover();
});
