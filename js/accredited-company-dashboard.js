document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('acco-id-badge')) {
        
        const urlParams = new URLSearchParams(window.location.search);
        let accoId = urlParams.get('id');
        const PCOM_ID = 'PCOM-00001';

        let AppState = {
            sites: { all: [], filtered: [] },
            affiliated: { all: [], filtered: [] },
            contacts: { all: [], filtered: [] }
        };

        const sitesTableBody = document.getElementById('sites-table-body');
        const affiliatedTableBody = document.getElementById('affiliated-table-body');
        const contactsTableBody = document.getElementById('contacts-table-body');

        const tableFooters = {
            sites: document.querySelector('#sites-table tfoot'),
            affiliated: document.querySelector('#affiliated-table tfoot'),
            contacts: document.querySelector('#contacts-table tfoot')
        };

        const siteFilterName = document.getElementById('site-filter-name');
        const siteFilterStatus = document.getElementById('site-filter-status');
        const afFilterName = document.getElementById('af-filter-name');
        const afFilterStatus = document.getElementById('af-filter-status');
        const contactFilterName = document.getElementById('contact-filter-name');
        const contactFilterRole = document.getElementById('contact-filter-role');
        const contactFilterPurpose = document.getElementById('contact-filter-purpose');

        async function initializeDashboard() {
            if (!accoId) {
                console.warn("URL parameter 'id' not found. Loading default company 'ACCO-00010' for demonstration.");
                accoId = 'ACCO-00010';
            }

            try {
                const [companiesRes, detailsRes, contactsRes] = await Promise.all([
                    fetch('data/fictitious-companies.json'),
                    fetch('data/accredited-company-details.json'),
                    fetch('data/fictitious-contacts-PCOM-00001.json')
                ]);

                if (!companiesRes.ok) throw new Error('Could not load company data.');
                if (!detailsRes.ok) throw new Error('Could not load company details data.');
                if (!contactsRes.ok) throw new Error('Could not load contacts data.');

                const companiesData = await companiesRes.json();
                const detailsData = await detailsRes.json();
                const contactsData = await contactsRes.json();

                const parentCompany = companiesData.parent_companies.find(pc => pc.pcom_id === PCOM_ID);
                if (!parentCompany) throw new Error("Parent company data (PCOM-00001) not found.");

                const accreditedCompany = parentCompany.accredited_companies.find(ac => ac.acco_id === accoId);
                if (!accreditedCompany) throw new Error(`Accredited company with ID '${accoId}' not found.`);
                
                const companyDetails = detailsData.details.find(d => d.acco_id === accoId);
                if (!companyDetails) throw new Error(`Details for company ID '${accoId}' not found.`);

                populateHeader(accreditedCompany, companyDetails);
                populateDetails(accreditedCompany, companyDetails);
                
                const allAffiliated = parentCompany.affiliated_companies || [];
                const accreditedNames = parentCompany.accredited_companies.map(ac => ac.name);
                const affiliatedWithThisCompany = allAffiliated
                    .map(af => ({ ...af, workingWith: generateWorkingWith(accreditedNames, af.name) }))
                    .filter(af => af.workingWith.includes(accreditedCompany.name));

                const companyContacts = (contactsData.associated_contacts || []).filter(contact => contact.associated_entity_id === accoId);

                AppState.sites.all = accreditedCompany.company_branches || [];
                AppState.affiliated.all = affiliatedWithThisCompany;
                AppState.contacts.all = companyContacts;
                
                setupEventListeners();
                populateFilterDropdowns();
                applyFilters();

            } catch (error) {
                console.error("Error on Accredited Company Dashboard:", error);
                document.querySelector('.container').innerHTML = `<div class="notification notification-danger"><i class="bi bi-exclamation-triangle-fill"></i><div class="notification-content"><b>Error:</b> ${error.message}</div></div>`;
            }
        }

        function populateHeader(company, details) {
            document.getElementById('acco-id-badge').textContent = company.acco_id;
            document.getElementById('acco-name').textContent = company.name;
            document.getElementById('acco-description').textContent = details.description;
        }

        function populateDetails(company, details) {
            const accreditationContainer = document.getElementById('accreditation-details-col');
            const registrationContainer = document.getElementById('registration-details-col');
            const contactContainer = document.getElementById('contact-details-col');

            const opStatusColor = company.operationalStatus === 'Operational' ? 'var(--color-success)' : (company.operationalStatus === 'Non-operational' ? 'var(--color-warning)' : 'var(--color-danger)');
            const accStatusColor = company.accreditationStatus === 'Accredited' ? 'var(--color-success)' : (company.accreditationStatus === 'Pending Accreditation' ? 'var(--color-warning)' : 'var(--color-danger)');
            const stars = (window.App && window.App.renderStars) ? window.App.renderStars(company.rating) : `${company.rating || 0}/5`;

            const accreditationFields = {
                "Operational Status": `<span class="status-badge-table" style="background-color: ${opStatusColor};">${company.operationalStatus}</span>`,
                "Accreditation Status": `<span class="status-badge-table" style="background-color: ${accStatusColor};">${company.accreditationStatus}</span>`,
                "Rating": `
                    <div style="margin-top: var(--space-40);">
                        ${stars}
                        <a href="#" style="font-size: var(--font-size-S); display: block; margin-top: var(--space-4);">View Ratings Details</a>
                    </div>
                `
            };

            const registrationFields = {
                "ABN": details.abn,
                "SPA Status": "Not Applicable",
                "Last Updated By": "Jane Smith",
                "Incorporation ID Type": "ACN",
                "Incorporation ID": details.acn,
                "ARBN": "Not Applicable",
                "Incorporated Association Name": `${company.name} Pty Ltd`
            };

            const contactFields = {
                "Business Contact Number": details.business_contact,
                "Emergency and After Hours Contact": details.emergency_contact,
                "Email": `<a href="mailto:${details.email}">${details.email}</a>`,
                "Website": `<a href="https://${details.website}" target="_blank">${details.website}</a>`
            };

            const createListHTML = (fields) => {
                return Object.entries(fields)
                    .map(([key, value]) => `<li style="padding: var(--space-8) 0; display: flex; justify-content: space-between; align-items: center;"><span>${key}:</span> <strong style="text-align: right; font-weight: var(--font-weight-regular);">${value}</strong></li>`)
                    .join('');
            };

            accreditationContainer.innerHTML = `
                <h3 style="font-weight: var(--font-weight-bold); margin-bottom: var(--space-8);">Accreditation</h3>
                <ul style="list-style: none; padding: 0; margin: 0; font-size: var(--font-size-sm);">
                    ${createListHTML(accreditationFields)}
                </ul>`;

            registrationContainer.innerHTML = `
                <h3 style="font-weight: var(--font-weight-bold); margin-bottom: var(--space-8);">Business Registration</h3>
                <ul style="list-style: none; padding: 0; margin: 0; font-size: var(--font-size-sm);">
                    ${createListHTML(registrationFields)}
                </ul>`;

            contactContainer.innerHTML = `
                <h3 style="font-weight: var(--font-weight-bold); margin-bottom: var(--space-8);">Business Contact</h3>
                <ul style="list-style: none; padding: 0; margin: 0; font-size: var(--font-size-sm);">
                    ${createListHTML(contactFields)}
                </ul>`;
        }
        
        function generateWorkingWith(allAccreditedNames, affiliatedName) {
            const seed = affiliatedName.length;
            if ((seed % 10) < 1.5) return "Parent Company";
            const count = (seed % 2) + 1;
            const shuffled = [...allAccreditedNames].sort((a, b) => (a.length % seed) - (b.length % seed));
            return shuffled.slice(0, count).join(', ');
        }

        function applyFilters() {
            const siteNameTerm = siteFilterName.value.toLowerCase();
            const siteStatusTerm = siteFilterStatus.value;
            AppState.sites.filtered = AppState.sites.all.filter(item => 
                (item.name.toLowerCase().includes(siteNameTerm) || item.brch_id.toLowerCase().includes(siteNameTerm)) &&
                (!siteStatusTerm || item.operationalStatus === siteStatusTerm)
            );

            const afNameTerm = afFilterName.value.toLowerCase();
            const afStatusTerm = afFilterStatus.value;
            AppState.affiliated.filtered = AppState.affiliated.all.filter(item => 
                (item.name.toLowerCase().includes(afNameTerm) || item.afco_id.toLowerCase().includes(afNameTerm)) &&
                (!afStatusTerm || item.operationalStatus === afStatusTerm)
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

            siteFilterStatus.innerHTML = '<option value="">All Statuses</option>' + createOptions(AppState.sites.all.map(item => item.operationalStatus));
            afFilterStatus.innerHTML = '<option value="">All Statuses</option>' + createOptions(AppState.affiliated.all.map(item => item.operationalStatus));
            contactFilterRole.innerHTML = '<option value="">All Roles</option>' + createOptions(AppState.contacts.all.map(item => item.organisation_association.role));
            contactFilterPurpose.innerHTML = '<option value="">All Purposes</option>' + createOptions(allContactPurposes);
        }

        function setupEventListeners() {
            [siteFilterName, afFilterName, contactFilterName].forEach(el => el.addEventListener('input', applyFilters));
            [siteFilterStatus, afFilterStatus, contactFilterRole, contactFilterPurpose].forEach(el => el.addEventListener('change', applyFilters));
        }

        function updateTableFooters() {
            const createFooterContent = (count, colspan, itemType) => {
                const text = `${count} ${itemType}${count !== 1 ? 's' : ''} found`;
                return `<tr><td colspan="${colspan}" style="text-align: center;">${text}</td></tr>`;
            };

            if (tableFooters.sites) tableFooters.sites.innerHTML = createFooterContent(AppState.sites.filtered.length, 6, 'site');
            if (tableFooters.affiliated) tableFooters.affiliated.innerHTML = createFooterContent(AppState.affiliated.filtered.length, 5, 'company');
            if (tableFooters.contacts) tableFooters.contacts.innerHTML = createFooterContent(AppState.contacts.filtered.length, 7, 'contact');
        }

        function renderAllTables() {
            renderTable(AppState.sites.filtered, sitesTableBody, renderSiteRow);
            renderTable(AppState.affiliated.filtered, affiliatedTableBody, renderAffiliatedRow);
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

        const renderSiteRow = (site, index) => {
            const opStatusColor = site.operationalStatus === 'Operational' ? 'var(--color-success)' : (site.operationalStatus === 'Non-operational' ? 'var(--color-warning)' : 'var(--color-danger)');
            return `<tr>
                <td>${index + 1}</td>
                <td>${site.brch_id}</td>
                <td>${site.name}</td>
                <td><span class="status-badge-table" style="background-color: ${opStatusColor};">${site.operationalStatus}</span></td>
                <td>${site.location.suburb}, ${site.location.state}</td>
                <td><a href="site-dashboard.html?id=${site.brch_id}" class="btn btn-secondary" style="height: 40px;">View</a></td>
            </tr>`;
        };
        
        const renderAffiliatedRow = (af, index) => {
            const opStatusColor = af.operationalStatus === 'Operational' ? 'var(--color-success)' : (af.operationalStatus === 'Non-operational' ? 'var(--color-warning)' : 'var(--color-danger)');
            return `<tr>
                <td>${index + 1}</td>
                <td>${af.afco_id}</td>
                <td>${af.name}</td>
                <td><span class="status-badge-table" style="background-color: ${opStatusColor};">${af.operationalStatus}</span></td>
                <td><a href="affiliated-company-dashboard.html?id=${af.afco_id}" class="btn btn-secondary" style="height: 40px;">View</a></td>
            </tr>`;
        };
        
        const renderContactRow = (contact, index) => `<tr><td>${index + 1}</td><td>${contact.integration_id}</td><td>${contact.contact_details.name}</td><td>${contact.organisation_association.position}</td><td>${contact.organisation_association.role}</td><td>${contact.contact_purpose || 'N/A'}</td><td><a href="contact-record.html?id=${contact.integration_id}" class="btn btn-secondary" style="height: 40px;">View</a></td></tr>`;
        
        initializeDashboard();
    }
});
