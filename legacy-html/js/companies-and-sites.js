document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('ac-table-body')) {

        // --- STATE & DOM ELEMENTS ---
        let AppState = {
            accredited: { all: [], filtered: [] },
            affiliated: { all: [], filtered: [] },
            sites: { all: [], filtered: [] }
        };
        const acTableBody = document.getElementById('ac-table-body');
        const afTableBody = document.getElementById('af-table-body');
        const sitesTableBody = document.getElementById('sites-table-body');
        
        const tableFooters = {
            accredited: document.querySelector('#ac-table tfoot'),
            affiliated: document.querySelector('#af-table tfoot'),
            sites: document.querySelector('#sites-table tfoot')
        };

        const acFilterName = document.getElementById('ac-filter-name');
        const acFilterStatus = document.getElementById('ac-filter-status');
        const afFilterName = document.getElementById('af-filter-name');
        const afFilterStatus = document.getElementById('af-filter-status');
        const siteFilterName = document.getElementById('site-filter-name');
        const siteFilterStatus = document.getElementById('site-filter-status');
        const siteFilterParent = document.getElementById('site-filter-parent');

        // --- DATA FETCHING & PROCESSING ---
        async function fetchData() {
            try {
                const response = await fetch('data/fictitious-companies.json');
                if (!response.ok) throw new Error(`HTTP error! status: ${response.status}.`);
                const data = await response.json();
                const parentData = data.parent_companies.find(pc => pc.pcom_id === "PCOM-00001");
                if (!parentData) throw new Error("Parent company not found in JSON.");

                // Load the page header with parent company context
                if (window.App && window.App.loadPageHeader) {
                    window.App.loadPageHeader({
                        entityType: 'Parent Company',
                        entityId: parentData.pcom_id,
                        title: 'Companies & Sites',
                        description: 'View and manage all companies and sites under your parent company. Use the tabs and filters to navigate your corporate structure.'
                    });
                }

                const accreditedCompanies = parentData.accredited_companies || [];
                const affiliatedCompanies = parentData.affiliated_companies || [];
                const accreditedNames = accreditedCompanies.map(ac => ac.name);
                const parentCompanyName = parentData.parent_company;

                AppState.accredited.all = accreditedCompanies;
                AppState.affiliated.all = affiliatedCompanies.map(af => ({ ...af, workingWith: generateWorkingWith(accreditedNames, af.name, parentCompanyName) }));
                AppState.sites.all = accreditedCompanies.flatMap(ac => (ac.company_branches || []).map(site => ({ ...site, parent_company_name: ac.name })));

                applyFilters();
                populateFilterDropdowns();
                setupEventListeners();
                updateTabCounts();
            } catch (error) {
                console.error("Error on Companies page:", error);
                if (acTableBody) acTableBody.innerHTML = `<tr><td colspan="8" class="table-message-cell text-danger">${error.message}</td></tr>`;
            }
        }
        
        function generateWorkingWith(accreditedNames, affiliatedName, parentName) {
            const seed = affiliatedName.length;
            if ((seed % 10) < 1.5) return parentName;
            const count = (seed % 2) + 1;
            const shuffled = [...accreditedNames].sort((a, b) => (a.length % seed) - (b.length % seed));
            return shuffled.slice(0, count).join(', ');
        }
        
        // --- FILTERING ---
        function applyFilters() {
            const acNameTerm = acFilterName.value.toLowerCase();
            const acStatusTerm = acFilterStatus.value;
            AppState.accredited.filtered = AppState.accredited.all.filter(item => 
                (item.name.toLowerCase().includes(acNameTerm) || item.acco_id.toLowerCase().includes(acNameTerm)) &&
                (!acStatusTerm || item.operationalStatus === acStatusTerm || item.accreditationStatus === acStatusTerm)
            );
            
            const afNameTerm = afFilterName.value.toLowerCase();
            const afStatusTerm = afFilterStatus.value;
            AppState.affiliated.filtered = AppState.affiliated.all.filter(item => 
                (item.name.toLowerCase().includes(afNameTerm) || item.afco_id.toLowerCase().includes(afNameTerm)) &&
                (!afStatusTerm || item.operationalStatus === afStatusTerm)
            );

            const siteNameTerm = siteFilterName.value.toLowerCase();
            const siteStatusTerm = siteFilterStatus.value;
            const siteParentTerm = siteFilterParent.value;
            AppState.sites.filtered = AppState.sites.all.filter(item => 
                (item.name.toLowerCase().includes(siteNameTerm) || item.brch_id.toLowerCase().includes(siteNameTerm)) &&
                (!siteStatusTerm || item.operationalStatus === siteStatusTerm) &&
                (!siteParentTerm || item.parent_company_name === siteParentTerm)
            );
            
            renderAllTables();
            updateTableFooters();
        }

        function populateFilterDropdowns() {
            const createOptions = (items) => [...new Set(items)].filter(Boolean).map(i => `<option value="${i}">${i}</option>`).join('');
            
            const allAccreditedStatuses = [
                ...new Set(AppState.accredited.all.map(item => item.operationalStatus)),
                ...new Set(AppState.accredited.all.map(item => item.accreditationStatus))
            ];

            acFilterStatus.innerHTML = '<option value="">All Statuses</option>' + createOptions(allAccreditedStatuses);
            afFilterStatus.innerHTML = '<option value="">All Statuses</option>' + createOptions(AppState.affiliated.all.map(item => item.operationalStatus));
            siteFilterStatus.innerHTML = '<option value="">All Statuses</option>' + createOptions(AppState.sites.all.map(item => item.operationalStatus));
            siteFilterParent.innerHTML = '<option value="">All Parent Companies</option>' + createOptions(AppState.sites.all.map(item => item.parent_company_name));
        }

        function setupEventListeners() {
            [acFilterName, afFilterName, siteFilterName].forEach(el => el.addEventListener('input', applyFilters));
            [acFilterStatus, afFilterStatus, siteFilterStatus, siteFilterParent].forEach(el => el.addEventListener('change', applyFilters));
        }

        // --- RENDERING ---
        function updateTabCounts() {
            document.querySelector('[data-tab="ac-companies"]').innerHTML = `Accredited Companies (${AppState.accredited.all.length})`;
            document.querySelector('[data-tab="af-companies"]').innerHTML = `Affiliated Companies (${AppState.affiliated.all.length})`;
            document.querySelector('[data-tab="all-sites"]').innerHTML = `All Sites (${AppState.sites.all.length})`;
        }
        
        function updateTableFooters() {
            const createFooterContent = (count, colspan, itemType) => {
                let pluralItemType = itemType;
                if (count !== 1) {
                    if (itemType === 'company') {
                        pluralItemType = 'companies';
                    } else {
                        pluralItemType = itemType + 's';
                    }
                }
                const text = `${count} ${pluralItemType} found`;
                return `<tr><td colspan="${colspan}" class="table-message-cell">${text}</td></tr>`;
            };
            
            if(tableFooters.accredited) tableFooters.accredited.innerHTML = createFooterContent(AppState.accredited.filtered.length, 8, 'company');
            if(tableFooters.affiliated) tableFooters.affiliated.innerHTML = createFooterContent(AppState.affiliated.filtered.length, 6, 'company');
            if(tableFooters.sites) tableFooters.sites.innerHTML = createFooterContent(AppState.sites.filtered.length, 7, 'site');
        }

        function renderAllTables() {
            renderTable(AppState.accredited.filtered, acTableBody, renderAccreditedRow);
            renderTable(AppState.affiliated.filtered, afTableBody, renderAffiliatedRow);
            renderTable(AppState.sites.filtered, sitesTableBody, renderSiteRow);
        }
        
        function renderTable(data, body, rowRenderer) {
            const colSpan = body.closest('table').querySelector('thead tr').children.length;
            if (data.length === 0) {
                body.innerHTML = `<tr><td colspan="${colSpan}" class="table-message-cell">No matching records found.</td></tr>`;
            } else {
                const sortedData = [...data].sort((a, b) => a.name.localeCompare(b.name));
                body.innerHTML = sortedData.map(rowRenderer).join('');
            }
        }

        const renderAccreditedRow = (ac, index) => {
            const opStatusClass = ac.operationalStatus.toLowerCase().replace(/\s+/g, '-');
            const accStatusClass = ac.accreditationStatus.toLowerCase().replace(/\s+/g, '-');
            const opStatusBadge = `<span class="status-badge-table status-${opStatusClass}">${ac.operationalStatus}</span>`;
            const accStatusBadge = `<span class="status-badge-table status-${accStatusClass}">${ac.accreditationStatus}</span>`;
            
            // Use the global star rendering function, with a fallback
            const stars = (window.App && window.App.renderStars) ? window.App.renderStars(ac.rating) : `${ac.rating || 0}/5`;

            return `<tr>
                <td>${index + 1}</td>
                <td>${ac.acco_id}</td>
                <td>${ac.name}</td>
                <td>${stars}</td>
                <td>${accStatusBadge}</td>
                <td>${opStatusBadge}</td>
                <td>${(ac.company_branches || []).length}</td>
                <td><a href="accredited-company-dashboard.html?id=${ac.acco_id}" class="btn btn-secondary btn-h-40">View</a></td>
            </tr>`;
        };

        const renderAffiliatedRow = (af, index) => {
            const opStatusClass = af.operationalStatus.toLowerCase().replace(/\s+/g, '-');
            return `<tr>
                <td>${index + 1}</td>
                <td>${af.afco_id}</td>
                <td>${af.name}</td>
                <td><span class="status-badge-table status-${opStatusClass}">${af.operationalStatus}</span></td>
                <td>${af.workingWith}</td>
                <td><a href="affiliated-company-dashboard.html?id=${af.afco_id}" class="btn btn-secondary btn-h-40">View</a></td>
            </tr>`;
        };

        const renderSiteRow = (site, index) => {
            const opStatusClass = site.operationalStatus.toLowerCase().replace(/\s+/g, '-');
            return `<tr>
                <td>${index + 1}</td>
                <td>${site.brch_id}</td>
                <td>${site.name}</td>
                <td><span class="status-badge-table status-${opStatusClass}">${site.operationalStatus}</span></td>
                <td>${site.location.suburb}, ${site.location.state}</td>
                <td>${site.parent_company_name}</td>
                <td><a href="site-dashboard.html?id=${site.brch_id}" class="btn btn-secondary btn-h-40">View</a></td>
            </tr>`;
        };

        fetchData();
    }
});
