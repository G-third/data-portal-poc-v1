document.addEventListener('DOMContentLoaded', () => {
    // This check ensures the code only runs on the correct page
    if (document.getElementById('level1-select')) {

        const level1Select = document.getElementById('level1-select');
        const level2Wrapper = document.getElementById('level2-wrapper');
        const level2Select = document.getElementById('level2-select');
        const submissionSection = document.getElementById('submission-section');
        let parentCompany = null;
        let accreditedCompanies = [];

        async function initializePage() {
            try {
                const response = await fetch('data/fictitious-companies.json');
                if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

                const data = await response.json();
                parentCompany = data.parent_companies.find(pc => pc.parent_company === "National Infrastructure Solutions Ltd");

                if (!parentCompany) {
                    console.error("Parent company 'National Infrastructure Solutions Ltd' not found.");
                    return;
                }

                // Load the page header with parent company context
                if (window.App && window.App.loadPageHeader) {
                    window.App.loadPageHeader({
                        entityType: 'Parent Company',
                        entityId: parentCompany.pcom_id,
                        title: 'Compliance & Accreditation',
                        description: 'This is your central hub to manage and track all submissions to the NIQM department. Start by selecting the company below. Submission options will update based on your choices.'
                    });
                }

                accreditedCompanies = parentCompany.accredited_companies || [];

                populateLevel1Select();
                setupEventListeners();
                updateVisibleCards();
            } catch (error) {
                console.error("Error loading entity data:", error);
            }
        }

        function populateLevel1Select() {
            level1Select.innerHTML = '';
            const pcOption = new Option(` ${parentCompany.pcom_id} - This Parent Company`, parentCompany.pcom_id, );
            level1Select.add(pcOption);
            accreditedCompanies.forEach(ac => {
                const optionText = `${ac.acco_id} – ${ac.name} (Accredited Company)`;
                const option = new Option(optionText, ac.acco_id);
                level1Select.add(option);
            });
            level1Select.value = parentCompany.pcom_id;
            handleLevel1Change(); // Trigger initial state
        }

        function populateLevel2Select(accoId) {
            level2Select.innerHTML = '';
            const ac = accreditedCompanies.find(ac => ac.acco_id === accoId);
            if (!ac) return;
            const defaultOption = new Option('No Site selected', accoId);
            level2Select.add(defaultOption);
            (ac.company_branches || []).forEach(site => {
                const siteText = `${site.brch_id} -  ${site.name} (Site)`;
                const option = new Option(siteText, site.brch_id);
                level2Select.add(option);
            });
            level2Select.value = accoId;
        }

        function updateVisibleCards() {
            const cards = {
                determination: document.getElementById('card-determination'),
                financial: document.getElementById('card-financial'),
                quality: document.getElementById('card-quality'),
                funding: document.getElementById('card-funding'),
                accreditation: document.getElementById('card-new-company-accreditation')
            };
            Object.values(cards).forEach(card => { if (card) card.classList.add('hidden'); });
            submissionSection.classList.add('hidden');
            const selectedLevel1 = level1Select.value;

            if (selectedLevel1 === parentCompany.pcom_id) {
                if (cards.determination) cards.determination.classList.remove('hidden');
                if (cards.financial) cards.financial.classList.remove('hidden');
                if (cards.accreditation) cards.accreditation.classList.remove('hidden');
                submissionSection.classList.remove('hidden');
            } else {
                const selectedAC = accreditedCompanies.find(ac => ac.acco_id === selectedLevel1);
                if (!selectedAC) return;
                const selectedSite = level2Select.value;
                if (!selectedSite || selectedSite === selectedAC.acco_id) {
                    if (cards.financial) cards.financial.classList.remove('hidden');
                    if (cards.quality) cards.quality.classList.remove('hidden');
                    submissionSection.classList.remove('hidden');
                } else {
                    if (cards.quality) cards.quality.classList.remove('hidden');
                    if (cards.funding) cards.funding.classList.remove('hidden');
                    submissionSection.classList.remove('hidden');
                }
            }
        }

        function handleLevel1Change() {
            const selectedValue = level1Select.value;
            const isParent = selectedValue === parentCompany.pcom_id;

            level2Wrapper.classList.toggle('hidden', isParent);

            if (!isParent) {
                populateLevel2Select(selectedValue);
            }
            updateVisibleCards();
        }

        function setupEventListeners() {
            level1Select.addEventListener('change', handleLevel1Change);
            level2Select.addEventListener('change', updateVisibleCards);
        }

        initializePage();
    }
});