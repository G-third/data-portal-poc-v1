document.addEventListener('DOMContentLoaded', () => {
    // Check for a unique element on this page to ensure the script runs only here.
    if (document.getElementById('site-id-badge')) {
        
        const urlParams = new URLSearchParams(window.location.search);
        let siteId = urlParams.get('id');
        const PCOM_ID = 'PCOM-00001';

        // --- STATE & DOM ELEMENTS ---
        let AppState = {
            contacts: { all: [], filtered: [] }
        };

        const contactsTableBody = document.getElementById('contacts-table-body');
        
        const tableFooters = {
            contacts: document.querySelector('#contacts-table tfoot')
        };

        const contactFilterName = document.getElementById('contact-filter-name');
        const contactFilterRole = document.getElementById('contact-filter-role');
        const contactFilterPurpose = document.getElementById('contact-filter-purpose');

        // --- DATA INITIALIZATION ---
        async function initializeDashboard() {
            // If no ID is in the URL, load a default for demonstration to prevent errors.
            if (!siteId) {
                console.warn("URL parameter 'id' not found. Loading default site 'BRCHO-00120' for demonstration.");
                siteId = 'BRCHO-00120';
            }

            try {
                // Fetch all required data sources simultaneously.
                const [companiesRes, detailsRes, contactsRes] = await Promise.all([
                    fetch('data/fictitious-companies.json'),
                    fetch('data/sites-details.json'),
                    fetch('data/fictitious-contacts-PCOM-00001.json')
                ]);

                if (!companiesRes.ok) throw new Error('Could not load company data.');
                if (!detailsRes.ok) throw new Error('Could not load site details data.');
                if (!contactsRes.ok) throw new Error('Could not load contacts data.');

                const companiesData = await companiesRes.json();
                const detailsData = await detailsRes.json();
                const contactsData = await contactsRes.json();

                const parentCompany = companiesData.parent_companies.find(pc => pc.pcom_id === PCOM_ID);
                if (!parentCompany) throw new Error("Parent company data not found.");

                // Find the site and its parent accredited company
                let siteData = null;
                let parentAccreditedCompany = null;
                for (const acco of parentCompany.accredited_companies) {
                    const foundSite = (acco.company_branches || []).find(s => s.brch_id === siteId);
                    if (foundSite) {
                        siteData = foundSite;
                        parentAccreditedCompany = acco;
                        break;
                    }
                }
                
                if (!siteData) throw new Error(`Site with ID '${siteId}' not found.`);

                const siteDetails = detailsData.details.find(d => d.brch_id === siteId);
                if (!siteDetails) throw new Error(`Details for site ID '${siteId}' not found.`);

                populateHeader(siteData, siteDetails);
                populateDetails(siteData, siteDetails, parentAccreditedCompany);
                
                const siteContacts = (contactsData.associated_contacts || []).filter(contact => contact.associated_entity_id === siteId);

                AppState.contacts.all = siteContacts;
                
                setupEventListeners();
                populateFilterDropdowns();
                applyFilters();

            } catch (error) {
                console.error("Error on Site Dashboard:", error);
                document.querySelector('.container').innerHTML = `<div class="notification notification-danger"><i class="bi bi-exclamation-triangle-fill"></i><div class="notification-content"><b>Error:</b> ${error.message}</div></div>`;
            }
        }

        // --- UI POPULATION ---
        function populateHeader(site, details) {
            document.getElementById('site-id-badge').textContent = site.brch_id;
            document.getElementById('site-name').textContent = site.name;
            document.getElementById('site-description').textContent = details.description;
        }

        function populateDetails(site, details, parentAcco) {
            const businessOpsContainer = document.getElementById('business-ops-col');
            const businessContactContainer = document.getElementById('business-contact-col');

            const opStatusColor = site.operationalStatus === 'Operational' ? 'var(--color-success)' : (site.operationalStatus === 'Non-operational' ? 'var(--color-warning)' : 'var(--color-danger)');

            const businessOpsFields = {
                "Operational Status": `<span class="status-badge-table" style="background-color: ${opStatusColor};">${site.operationalStatus}</span>`,
                "Account Type": details.account_type,
                "Asset Transfer Status": details.asset_transfer_status,
                "Parent Account": parentAcco.name
            };

            const businessContactFields = {
                "Business Contact Number": details.business_contact,
                "Alternate Phone Number": details.alternate_phone,
                "Emergency and After Hours Contact": details.emergency_contact,
                "Email": `<a href="mailto:${details.email}">${details.email}</a>`,
                "Website": `<a href="https://${details.website}" target="_blank">${details.website}</a>`
            };

            const createListHTML = (fields) => {
                return Object.entries(fields)
                    .map(([key, value]) => `<li style="padding: var(--space-8) 0; display: flex; justify-content: space-between; align-items: center;"><span>${key}:</span> <strong style="text-align: right; font-weight: var(--font-weight-regular);">${value}</strong></li>`)
                    .join('');
            };

            businessOpsContainer.innerHTML = `
                <h3 style="font-weight: var(--font-weight-bold); margin-bottom: var(--space-8);">Business Operations</h3>
                <ul style="list-style: none; padding: 0; margin: 0; font-size: var(--font-size-sm);">
                    ${createListHTML(businessOpsFields)}
                </ul>`;

            businessContactContainer.innerHTML = `
                <h3 style="font-weight: var(--font-weight-bold); margin-bottom: var(--space-8);">Business Contact</h3>
                <ul style="list-style: none; padding: 0; margin: 0; font-size: var(--font-size-sm);">
                    ${createListHTML(businessContactFields)}
                </ul>`;
        }
        
        // --- FILTERING & RENDERING ---
        function applyFilters() {
            const contactNameTerm = contactFilterName.value.toLowerCase();
            const contactRoleTerm = contactFilterRole.value;
            const contactPurposeTerm = contactFilterPurpose.value;
            AppState.contacts.filtered = AppState.contacts.all.filter(item =>
                (item.contact_details.name.toLowerCase().includes(contactNameTerm) || item.integration_id.toLowerCase().includes(contactNameTerm) || item.organisation_association.position.toLowerCase().includes(contactNameTerm)) &&
                (!contactRoleTerm || item.organisation_association.role === contactRoleTerm) &&
                (!contactPurposeTerm || (item.contact_purpose && item.contact_purpose.includes(contactPurposeTerm)))
            );

            renderAllTables();
            updateTableFooters();
        }

        function populateFilterDropdowns() {
            const createOptions = (items) => [...new Set(items)].filter(Boolean).map(i => `<option value="${i}">${i}</option>`).join('');
            
            const allContactPurposes = AppState.contacts.all
                .flatMap(c => c.contact_purpose ? c.contact_purpose.split(', ') : [])
                .filter(p => p);

            contactFilterRole.innerHTML = '<option value="">All Roles</option>' + createOptions(AppState.contacts.all.map(item => item.organisation_association.role));
            contactFilterPurpose.innerHTML = '<option value="">All Purposes</option>' + createOptions(allContactPurposes);
        }

        function setupEventListeners() {
            contactFilterName.addEventListener('input', applyFilters);
            [contactFilterRole, contactFilterPurpose].forEach(el => el.addEventListener('change', applyFilters));
        }

        function updateTableFooters() {
            const createFooterContent = (count, colspan, itemType) => {
                const text = `${count} ${itemType}${count !== 1 ? 's' : ''} found`;
                return `<tr><td colspan="${colspan}" style="text-align: center;">${text}</td></tr>`;
            };

            if (tableFooters.contacts) tableFooters.contacts.innerHTML = createFooterContent(AppState.contacts.filtered.length, 7, 'contact');
        }

        function renderAllTables() {
            renderTable(AppState.contacts.filtered, contactsTableBody, renderContactRow);
        }
        
        function renderTable(data, body, rowRenderer) {
            const colSpan = body.closest('table').querySelector('thead tr').children.length;
            if (data.length === 0) {
                body.innerHTML = `<tr><td colspan="${colSpan}" style="text-align:center;">No records found.</td></tr>`;
            } else {
                const sortedData = [...data].sort((a, b) => a.contact_details.name.localeCompare(b.contact_details.name));
                body.innerHTML = sortedData.map(rowRenderer).join('');
            }
        }
        
        const renderContactRow = (contact, index) => `<tr><td>${index + 1}</td><td>${contact.integration_id}</td><td>${contact.contact_details.name}</td><td>${contact.organisation_association.position}</td><td>${contact.organisation_association.role}</td><td>${contact.contact_purpose || 'N/A'}</td><td><a href="contact-record.html?id=${contact.integration_id}" class="btn btn-secondary" style="height: 40px;">View</a></td></tr>`;

        // --- START THE APPLICATION ---
        initializeDashboard();
    }
});
