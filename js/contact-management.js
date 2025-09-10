document.addEventListener('DOMContentLoaded', () => {
    // Check if we are on the Contact Management page by looking for a specific element
    if (document.getElementById('parent-contacts-tbody')) {

        // Use the global App object to load the dynamic page header
        if (window.App && window.App.loadPageHeader) {
            window.App.loadPageHeader({
                title: 'Contact Management',
                description: 'A central directory of all contacts associated with your parent company, accredited companies, and sites.'
            });
        }

        // --- STATE & DOM ELEMENTS ---
        const AppState = {
            parent: { all: [], filtered: [] },
            accredited: { all: [], filtered: [] },
            sites: { all: [], filtered: [] },
            affiliated: { all: [], filtered: [] }
        };
        const PCOM_ID = 'PCOM-00001'; // Hardcoded Parent Company ID for this user session

        const tableBodies = {
            parent: document.getElementById('parent-contacts-tbody'),
            accredited: document.getElementById('acco-contacts-tbody'),
            sites: document.getElementById('site-contacts-tbody'),
            affiliated: document.getElementById('afco-contacts-tbody')
        };
        
        const tableFooters = {
            parent: document.querySelector('#parent-contacts-table tfoot'),
            accredited: document.querySelector('#acco-contacts-table tfoot'),
            sites: document.querySelector('#site-contacts-table tfoot'),
            affiliated: document.querySelector('#afco-contacts-table tfoot')
        };

        const filters = {
            parent: {
                search: document.getElementById('parent-search-input'),
                role: document.getElementById('parent-filter-role'),
                purpose: document.getElementById('parent-filter-purpose')
            },
            accredited: {
                search: document.getElementById('acco-search-input'),
                entity: document.getElementById('acco-filter-entity'),
                role: document.getElementById('acco-filter-role'),
                purpose: document.getElementById('acco-filter-purpose')
            },
            sites: {
                search: document.getElementById('site-search-input'),
                entity: document.getElementById('site-filter-entity'),
                role: document.getElementById('site-filter-role'),
                purpose: document.getElementById('site-filter-purpose')
            },
            affiliated: {
                search: document.getElementById('afco-search-input'),
                entity: document.getElementById('afco-filter-entity'),
                purpose: document.getElementById('afco-filter-purpose')
            }
        };

        // --- DATA FETCHING & PROCESSING ---
        async function fetchData() {
            try {
                const [companiesResponse, contactsResponse] = await Promise.all([
                    fetch('data/fictitious-companies.json'),
                    fetch('data/fictitious-contacts-PCOM-00001.json')
                ]);

                if (!companiesResponse.ok) throw new Error(`HTTP error! status: ${companiesResponse.status} on companies JSON.`);
                if (!contactsResponse.ok) throw new Error(`HTTP error! status: ${contactsResponse.status} on contacts JSON.`);
                
                const companiesData = await companiesResponse.json();
                const contactsData = await contactsResponse.json();
                
                const parentData = companiesData.parent_companies.find(pc => pc.pcom_id === PCOM_ID);
                if (!parentData) throw new Error("Parent company not found in JSON.");

                const accoIds = new Set(parentData.accredited_companies.map(ac => ac.acco_id));
                const siteIds = new Set(parentData.accredited_companies.flatMap(ac => ac.company_branches.map(s => s.brch_id)));
                const afcoIds = new Set(parentData.affiliated_companies.map(af => af.afco_id));

                (contactsData.associated_contacts || []).forEach(contact => {
                    const id = contact.associated_entity_id;
                    if (id === PCOM_ID) AppState.parent.all.push(contact);
                    else if (accoIds.has(id)) AppState.accredited.all.push(contact);
                    else if (siteIds.has(id)) AppState.sites.all.push(contact);
                    else if (afcoIds.has(id)) AppState.affiliated.all.push(contact);
                });
                
                populateFilterDropdowns(parentData);
                applyFilters(); 
                setupEventListeners();

            } catch (error) {
                console.error("Error on Contact Management page:", error);
                tableBodies.parent.innerHTML = `<tr><td colspan="6" style="text-align:center; color: var(--color-danger);">${error.message}</td></tr>`;
            }
        }

        // --- FILTERING ---
        function applyFilters() {
            const parentSearch = filters.parent.search.value.toLowerCase();
            const parentRole = filters.parent.role.value;
            const parentPurpose = filters.parent.purpose.value;
            AppState.parent.filtered = AppState.parent.all.filter(c => 
                (c.contact_details.name.toLowerCase().includes(parentSearch) || c.organisation_association.position.toLowerCase().includes(parentSearch)) &&
                (!parentRole || c.contact_record_type === parentRole) &&
                (!parentPurpose || (c.contact_purpose && c.contact_purpose.includes(parentPurpose)))
            );

            const accoSearch = filters.accredited.search.value.toLowerCase();
            const accoEntity = filters.accredited.entity.value;
            const accoRole = filters.accredited.role.value;
            const accoPurpose = filters.accredited.purpose.value;
            AppState.accredited.filtered = AppState.accredited.all.filter(c => 
                (c.contact_details.name.toLowerCase().includes(accoSearch) || c.organisation_association.position.toLowerCase().includes(accoSearch)) &&
                (!accoEntity || c.associated_entity_id === accoEntity) &&
                (!accoRole || c.contact_record_type === accoRole) &&
                (!accoPurpose || (c.contact_purpose && c.contact_purpose.includes(accoPurpose)))
            );

            const siteSearch = filters.sites.search.value.toLowerCase();
            const siteEntity = filters.sites.entity.value;
            const siteRole = filters.sites.role.value;
            const sitePurpose = filters.sites.purpose.value;
            AppState.sites.filtered = AppState.sites.all.filter(c => 
                (c.contact_details.name.toLowerCase().includes(siteSearch) || c.organisation_association.position.toLowerCase().includes(siteSearch)) &&
                (!siteEntity || c.associated_entity_id === siteEntity) &&
                (!siteRole || c.contact_record_type === siteRole) &&
                (!sitePurpose || (c.contact_purpose && c.contact_purpose.includes(sitePurpose)))
            );

            const afcoSearch = filters.affiliated.search.value.toLowerCase();
            const afcoEntity = filters.affiliated.entity.value;
            const afcoPurpose = filters.affiliated.purpose.value;
            AppState.affiliated.filtered = AppState.affiliated.all.filter(c => 
                (c.contact_details.name.toLowerCase().includes(afcoSearch) || c.organisation_association.position.toLowerCase().includes(afcoSearch)) &&
                (!afcoEntity || c.associated_entity_id === afcoEntity) &&
                (!afcoPurpose || (c.contact_purpose && c.contact_purpose.includes(afcoPurpose)))
            );

            renderAllTables();
            updateTableFooters();
        }

        function populateFilterDropdowns(parentData) {
            const createOptions = (data, nameKey, idKey) => data.map(item => `<option value="${item[idKey]}">${item[nameKey]} (${item[idKey]})</option>`).join('');
            
            filters.accredited.entity.innerHTML += createOptions(parentData.accredited_companies, 'name', 'acco_id');
            filters.sites.entity.innerHTML += createOptions(parentData.accredited_companies.flatMap(ac => ac.company_branches), 'name', 'brch_id');
            filters.affiliated.entity.innerHTML += createOptions(parentData.affiliated_companies, 'name', 'afco_id');
        }

        function setupEventListeners() {
            Object.values(filters).forEach(group => {
                Object.values(group).forEach(el => {
                    el.addEventListener('input', applyFilters);
                    el.addEventListener('change', applyFilters);
                });
            });
        }

        // --- RENDERING ---
        function updateTableFooters() {
            const createFooterContent = (count, colspan) => {
                const text = `${count} contact${count !== 1 ? 's' : ''} found`;
                return `<tr><td colspan="${colspan}">${text}</td></tr>`;
            };

            tableFooters.parent.innerHTML = createFooterContent(AppState.parent.filtered.length, 6);
            tableFooters.accredited.innerHTML = createFooterContent(AppState.accredited.filtered.length, 7);
            tableFooters.sites.innerHTML = createFooterContent(AppState.sites.filtered.length, 7);
            tableFooters.affiliated.innerHTML = createFooterContent(AppState.affiliated.filtered.length, 7);
        }

        function renderAllTables() {
            renderTable(AppState.parent.filtered, tableBodies.parent, renderParentRow);
            renderTable(AppState.accredited.filtered, tableBodies.accredited, renderAccreditedRow);
            renderTable(AppState.sites.filtered, tableBodies.sites, renderSiteRow);
            renderTable(AppState.affiliated.filtered, tableBodies.affiliated, renderAffiliatedRow);
        }
        
        function renderTable(data, body, rowRenderer) {
            const colSpan = body.closest('table').querySelector('thead tr').children.length;
            if (data.length === 0) {
                body.innerHTML = `<tr><td colspan="${colSpan}" style="text-align:center;">No matching records found.</td></tr>`;
            } else {
                const sortedData = [...data].sort((a, b) => a.contact_details.name.localeCompare(b.contact_details.name));
                body.innerHTML = sortedData.map(rowRenderer).join('');
            }
        }

        const renderParentRow = (c, index) => `<tr><td>${index + 1}</td><td><strong>${c.contact_details.name}</strong></td><td>${c.organisation_association.position}</td><td>${c.contact_record_type}</td><td>${c.contact_purpose || 'N/A'}</td><td><a href="contact-record.html?id=${c.integration_id}" class="btn btn-secondary" style="height: 40px;">View</a></td></tr>`;
        const renderAccreditedRow = (c, index) => `<tr><td>${index + 1}</td><td><strong>${c.contact_details.name}</strong></td><td>${c.associated_entity_name}</td><td>${c.organisation_association.position}</td><td>${c.contact_record_type}</td><td>${c.contact_purpose || 'N/A'}</td><td><a href="contact-record.html?id=${c.integration_id}" class="btn btn-secondary" style="height: 40px;">View</a></td></tr>`;
        const renderSiteRow = (c, index) => `<tr><td>${index + 1}</td><td><strong>${c.contact_details.name}</strong></td><td>${c.associated_entity_name}</td><td>${c.organisation_association.position}</td><td>${c.contact_record_type}</td><td>${c.contact_purpose || 'N/A'}</td><td><a href="contact-record.html?id=${c.integration_id}" class="btn btn-secondary" style="height: 40px;">View</a></td></tr>`;
        const renderAffiliatedRow = (c, index) => `<tr><td>${index + 1}</td><td><strong>${c.contact_details.name}</strong></td><td>${c.associated_entity_name}</td><td>${c.organisation_association.position}</td><td>${c.contact_record_type}</td><td>${c.contact_purpose || 'N/A'}</td><td><a href="contact-record.html?id=${c.integration_id}" class="btn btn-secondary" style="height: 40px;">View</a></td></tr>`;

        // --- START THE APPLICATION ---
        fetchData();
    }
});
