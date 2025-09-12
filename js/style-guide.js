document.addEventListener('DOMContentLoaded', () => {
    // Use the global App object to load the dynamic page header
    if (window.App && window.App.loadPageHeader) {
        window.App.loadPageHeader({
            title: 'Style Guide',
            description: 'A living document showcasing all reusable components and design tokens for the NIQM Gateway.'
        });
    }

    // Color swatches
    const colorSwatches = [
        { name: '--color-accent-primary', value: '#FFD700' },
        { name: '--color-accent-secondary', value: '#120097' },
        { name: '--color-background', value: '#FFFFFF' },
        { name: '--color-background-subtle', value: '#F8F9FA' },
        { name: '--color-ui-background', value: '#e7e7e7' },
        { name: '--color-foreground', value: '#000000' },
        { name: '--color-foreground-muted', value: '#212529' },
        { name: '--color-placeholder', value: '#6c757d' },
        { name: '--color-border', value: '#EAEAEA' },
        { name: '--color-link', value: '#0056b3' },
        { name: '--color-success', value: '#0F8000' },
        { name: '--color-warning', value: '#BD5500' },
        { name_css: '--color-danger', value: '#A30000' },
        { name: '--color-info', value: '#4A4A4A' },
    ];

    const swatchContainer = document.getElementById('color-swatch-container');
    if (swatchContainer) {
        swatchContainer.innerHTML = colorSwatches.map(swatch => `
            <div class="swatch">
                <div class="swatch-color" style="background-color: var(${swatch.name});"></div>
                <div class="swatch-info">
                    <strong>${swatch.name}</strong><br>
                    <span>${swatch.value}</span>
                </div>
            </div>
        `).join('');
    }

    // Star rating
    const starRatingContainer = document.getElementById('star-rating-example');
    if (starRatingContainer && window.App && window.App.renderStars) {
        starRatingContainer.innerHTML = window.App.renderStars(4);
    }
});