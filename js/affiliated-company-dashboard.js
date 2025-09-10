document.addEventListener('DOMContentLoaded', () => {
    // Check for a unique element on this page to ensure the script runs only here.
    if (document.getElementById('afco-id-badge')) {
        
        const urlParams = new URLSearchParams(window.location.search);
        let afcoId = urlParams.get('id');
        const PCOM_ID = 'PCOM-00001';

        // --- STATE & DOM ELEMENTS ---
        let AppState = {
            affiliations: { all: [], filtered: [] },
            contacts: { all: [], filtered: [] }
        };

        const affiliationsTableBody = document.getElementById('affiliations-table-body');
        const contactsTableBody = document.getElementById('contacts-table-body');

        const tableFooters = {
            affiliations: document.querySelector('#affiliations-table tfoot'),
            contacts: document.querySelector('#contacts-table tfoot')
        };

        const accoFilterName = document.getElementById('acco-filter-name');
        const accoFilterStatus = document.getElementById('acco-filter-status');
        const contactFilterName = document.getElementById('contact-filter-name');
        const contactFilterRole = document.getElementById('contact-filter-role');
        const contactFilterPurpose = document.getElementById('contact-filter-purpose');

        // --- DATA INITIALIZATION ---
        async function initializeDashboard() {
            if (!afcoId) {
                console.warn("URL parameter 'id' not found. Loading default company 'AFCO-00100' for demonstration.");
                afcoId = 'AFCO-00100';
            }

            try {
                const [companiesRes, detailsRes, contactsRes] = await Promise.all([
                    fetch('data/fictitious-companies.json'),
                    fetch('data/affiliated-company-details.json'),
                    fetch('data/fictitious-contacts-PCOM-00001.json')
                ]);

                if (!companiesRes.ok) throw new Error('Could not load company data.');
                if (!detailsRes.ok) throw new Error('Could not load affiliated company details data.');
                if (!contactsRes.ok) throw new Error('Could not load contacts data.');

                const companiesData = await companiesRes.json();
                const detailsData = await detailsRes.json();
                const contactsData = await contactsRes.json();

                const parentCompany = companiesData.parent_companies.find(pc => pc.pcom_id === PCOM_ID);
                if (!parentCompany) throw new Error("Parent company data not found.");

                const affiliatedCompany = parentCompany.affiliated_companies.find(ac => ac.afco_id === afcoId);
                if (!affiliatedCompany) throw new Error(`Affiliated company with ID '${afcoId}' not found.`);
                
                const companyDetails = detailsData.details.find(d => d.afco_id === afcoId);
                if (!companyDetails) throw new Error(`Details for affiliated company ID '${afcoId}' not found.`);

                populateHeader(affiliatedCompany, companyDetails);
                populateDetails(affiliatedCompany, companyDetails);
                
                const accreditedNames = parentCompany.accredited_companies.map(ac => ac.name);
                const parentCompanyName = parentCompany.parent_company;
                const workingWithString = generateWorkingWith(accreditedNames, affiliatedCompany.name, parentCompanyName);
                const workingWithList = parentCompany.accredited_companies.filter(ac => workingWithString.includes(ac.name));
                
                const companyContacts = (contactsData.associated_contacts || []).filter(contact => contact.associated_entity_id === afcoId);

                AppState.affiliations.all = workingWithList;
                AppState.contacts.all = companyContacts;
                
                setupEventListeners();
                populateFilterDropdowns();
                applyFilters();

            } catch (error) {
                console.error("Error on Affiliated Company Dashboard:", error);
                document.querySelector('.container').innerHTML = `<div class="notification notification-danger"><i class="bi bi-exclamation-triangle-fill"></i><div class="notification-content"><b>Error:</b> ${error.message}</div></div>`;
            }
        }

        // --- UI POPULATION ---
        function populateHeader(company, details) {
            document.getElementById('afco-id-badge').textContent = company.afco_id;
            document.getElementById('afco-name').textContent = company.name;
            document.getElementById('afco-description').textContent = details.description;
        }

        function populateDetails(company, details) {
            const registrationContainer = document.getElementById('registration-details-col');
            const contactContainer = document.getElementById('contact-details-col');

            const opStatusColor = company.operationalStatus === 'Operational' ? 'var(--color-success)' : (company.operationalStatus === 'Non-operational' ? 'var(--color-warning)' : 'var(--color-danger)');

            const registrationFields = {
                "Operational Status": `<span class="status-badge-table" style="background-color: ${opStatusColor};">${company.operationalStatus}</span>`,
                "ABN": details.abn,
                "ACN": details.acn,
                "Last Updated By": "System Admin"
            };

            const contactFields = {
                "Business Contact Number": details.business_contact,
                "Emergency Contact": details.emergency_contact,
                "Email": `<a href="mailto:${details.email}">${details.email}</a>`,
                "Website": `<a href="https://${details.website}" target="_blank">${details.website}</a>`
            };

            const createListHTML = (fields) => {
                return Object.entries(fields)
                    .map(([key, value]) => `<li style="padding: var(--space-8) 0; display: flex; justify-content: space-between; align-items: center;"><span>${key}:</span> <strong style="text-align: right; font-weight: var(--font-weight-regular);">${value}</strong></li>`)
                    .join('');
            };

            registrationContainer.innerHTML = `
                <h3 style="font-weight: var(--font-weight-bold); margin-bottom: var(--space-8);">Business Operations</h3>
                <ul style="list-style: none; padding: 0; margin: 0; font-size: var(--font-size-sm);">
                    ${createListHTML(registrationFields)}
                </ul>`;

            contactContainer.innerHTML = `
                <h3 style="font-weight: var(--font-weight-bold); margin-bottom: var(--space-8);">Business Contact</h3>
                <ul style="list-style: none; padding: 0; margin: 0; font-size: var(--font-size-sm);">
                    ${createListHTML(contactFields)}
                </ul>`;
        }
        
        function generateWorkingWith(allAccreditedNames, affiliatedName, parentName) {
            const seed = affiliatedName.length;
            if ((seed % 10) < 1.5) return parentName;
            const count = (seed % 2) + 1;
            const shuffled = [...allAccreditedNames].sort((a, b) => (a.length % seed) - (b.length % seed));
            return shuffled.slice(0, count).join(', ');
        }

        // --- FILTERING & RENDERING ---
        function applyFilters() {
            const accoNameTerm = accoFilterName.value.toLowerCase();
            const accoStatusTerm = accoFilterStatus.value;
            AppState.affiliations.filtered = AppState.affiliations.all.filter(item => 
                (item.name.toLowerCase().includes(accoNameTerm) || item.acco_id.toLowerCase().includes(accoNameTerm)) &&
                (!accoStatusTerm || item.operationalStatus === accoStatusTerm)
            );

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

            accoFilterStatus.innerHTML = '<option value="">All Statuses</option>' + createOptions(AppState.affiliations.all.map(item => item.operationalStatus));
            contactFilterRole.innerHTML = '<option value="">All Roles</option>' + createOptions(AppState.contacts.all.map(item => item.organisation_association.role));
            contactFilterPurpose.innerHTML = '<option value="">All Purposes</option>' + createOptions(allContactPurposes);
        }

        function setupEventListeners() {
            [accoFilterName, contactFilterName].forEach(el => el.addEventListener('input', applyFilters));
            [accoFilterStatus, contactFilterRole, contactFilterPurpose].forEach(el => el.addEventListener('change', applyFilters));
        }

        function updateTableFooters() {
            const createFooterContent = (count, colspan, itemType) => {
                const text = `${count} ${itemType}${count !== 1 ? 's' : ''} found`;
                return `<tr><td colspan="${colspan}" style="text-align: center;">${text}</td></tr>`;
            };

            if (tableFooters.affiliations) tableFooters.affiliations.innerHTML = createFooterContent(AppState.affiliations.filtered.length, 6, 'company');
            if (tableFooters.contacts) tableFooters.contacts.innerHTML = createFooterContent(AppState.contacts.filtered.length, 7, 'contact');
        }

        function renderAllTables() {
            renderTable(AppState.affiliations.filtered, affiliationsTableBody, renderAffiliationRow);
            renderTable(AppState.contacts.filtered, contactsTableBody, renderContactRow);
        }
        
        function renderTable(data, body, rowRenderer) {
            const colSpan = body.closest('table').querySelector('thead tr').children.length;
            if (data.length === 0) {
                body.innerHTML = `<tr><td colspan="${colSpan}" style="text-align:center;">No records found.</td></tr>`;
            } else {
                const sortedData = [...data].sort((a, b) => (a.name || a.contact_details.name).localeCompare(b.name || b.contact_details.name));
                body.innerHTML = sortedData.map(rowRenderer).join('');
            }
        }

        const renderAffiliationRow = (acco, index) => {
            const opStatusColor = acco.operationalStatus === 'Operational' ? 'var(--color-success)' : (acco.operationalStatus === 'Non-operational' ? 'var(--color-warning)' : 'var(--color-danger)');
            return `<tr>
                <td>${index + 1}</td>
                <td>${acco.acco_id}</td>
                <td>${acco.name}</td>
                <td><span class="status-badge-table" style="background-color: ${opStatusColor};">${acco.operationalStatus}</span></td>
                <td>${(acco.company_branches || []).length}</td>
                <td><a href="accredited-company-dashboard.html?id=${acco.acco_id}" class="btn btn-secondary" style="height: 40px;">View</a></td>
            </tr>`;
        };
        
        const renderContactRow = (contact, index) => `<tr><td>${index + 1}</td><td>${contact.integration_id}</td><td>${contact.contact_details.name}</td><td>${contact.organisation_association.position}</td><td>${contact.organisation_association.role}</td><td>${contact.contact_purpose || 'N/A'}</td><td><a href="contact-record.html?id=${contact.integration_id}" class="btn btn-secondary" style="height: 40px;">View</a></td></tr>`;

        // --- START THE APPLICATION ---
        initializeDashboard();
    }
});
