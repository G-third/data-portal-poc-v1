document.addEventListener('DOMContentLoaded', () => {
    // Check for a unique element on this page to ensure the script runs only here.
    if (document.querySelector('.parent-company-summary')) {
        
        const PCOM_ID = 'PCOM-00001'; // Hardcoded Parent Company ID for this user session

        async function initializeDashboard() {
            try {
                const [companiesRes, contactsRes] = await Promise.all([
                    fetch('data/fictitious-companies.json'),
                    fetch('data/fictitious-contacts-PCOM-00001.json')
                ]);

                if (!companiesRes.ok) throw new Error('Could not load company data.');
                if (!contactsRes.ok) throw new Error('Could not load contacts data.');

                const companiesData = await companiesRes.json();
                const contactsData = await contactsRes.json();

                const parentCompany = companiesData.parent_companies.find(pc => pc.pcom_id === PCOM_ID);
                if (!parentCompany) throw new Error("Parent company data not found.");

                populateHeader(parentCompany);
                populateDetails(parentCompany);
                populateStats(parentCompany, contactsData);

            } catch (error) {
                console.error("Error on Dashboard:", error);
                document.querySelector('.container').innerHTML = `<div class="notification notification-danger"><i class="bi bi-exclamation-triangle-fill"></i><div class="notification-content"><p>${error.message}</p></div></div>`;
            }
        }

        function populateHeader(company) {
            if (window.App && window.App.loadPageHeader) {
                window.App.loadPageHeader({
                    entityType: 'Parent Company',
                    entityId: company.pcom_id,
                    title: company.parent_company,
                    description: 'This is your corporate command centre. It presents the parent company\'s core details alongside a high-level summary of the group\'s most critical operational data and tasks.',
                    fullWidth: true
                });
            }
        }

        function populateDetails(company) {
            const detailsContainer = document.getElementById('pcom-details-list').parentElement;
            if (!detailsContainer) return;

            const statusValue = company.operationalStatus || 'N/A';
            const statusClass = statusValue.toLowerCase().replace(/\s+/g, '-');
            
            detailsContainer.innerHTML = `
                <h3 class="details-subheader">Details</h3>
                <ul class="details-list">
                    <li>
                        <span>Operational Status:</span>
                        <strong>
                            <span class="status-badge-table status-${statusClass}">${statusValue}</span>
                        </strong>
                    </li>
                </ul>

                <h3 class="details-subheader">Organisational Details</h3>
                <ul class="details-list">
                    <li><span>Organisation Purpose:</span><strong>Public-Private Partnership Facilitator</strong></li>
                    <li><span>Organisation Type:</span><strong>Federal Statutory Authority</strong></li>
                    <li><span>Organisation Type Effective Date:</span><strong>01 Jul 2010</strong></li>
                </ul>

                <h3 class="details-subheader">Incorporation Details</h3>
                <ul class="details-list">
                    <li><span>ABN:</span><strong>25 123 456 789</strong></li>
                    <li><span>Incorporation ID Type:</span><strong>ACN</strong></li>
                    <li><span>Incorporation ID:</span><strong>123 456 789</strong></li>
                    <li><span>ARBN:</span><strong>Not Applicable</strong></li>
                    <li><span>Incorporated Association Name:</span><strong>National Infrastructure Solutions</strong></li>
                </ul>

                <h3 class="details-subheader">Special Project Authority Details</h3>
                <ul class="details-list">
                    <li><span>SPA Status:</span><strong>Not Applicable</strong></li>
                </ul>
                <button class="btn btn-secondary">Update Company Info</button>
            `;
        }

        function populateStats(company, contacts) {
            const accreditedCompanies = company.accredited_companies || [];
            const affiliatedCompanies = company.affiliated_companies || [];
            
            // Filter stats based on specific statuses
            const trulyAccreditedCount = accreditedCompanies.filter(ac => ac.accreditationStatus === 'Accredited').length;
            const operationalAffiliatedCount = affiliatedCompanies.filter(af => af.operationalStatus === 'Operational').length;
            const operationalSitesCount = accreditedCompanies.reduce((total, current) => {
                const operationalBranches = (current.company_branches || []).filter(site => site.operationalStatus === 'Operational');
                return total + operationalBranches.length;
            }, 0);
            const contactsCount = (contacts.associated_contacts || []).length;

            document.getElementById('accredited-co-stat').textContent = trulyAccreditedCount;
            document.getElementById('affiliated-co-stat').textContent = operationalAffiliatedCount;
            document.getElementById('sites-stat').textContent = operationalSitesCount;
            document.getElementById('contacts-stat').textContent = contactsCount;
        }

        initializeDashboard();
    }
});
