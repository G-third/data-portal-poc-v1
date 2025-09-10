document.addEventListener('DOMContentLoaded', () => {
    // This check ensures the code only runs on the correct page
    if (document.getElementById('level1-select')) {

        // --- THIS IS THE NEW LINE THAT MAKES THE HEADER WORK ---
        if (window.App && window.App.loadPageHeader) {
            window.App.loadPageHeader({
                title: 'Compliance & Accreditation',
                description: 'This is your central hub to manage and track all submissions to the NIQM department. Start by selecting the company below. Submission options will update based on your choices.'
            });
        }
        // ---------------------------------------------------------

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
            Object.values(cards).forEach(card => { if (card) card.style.display = 'none'; });
            submissionSection.style.display = 'none';
            const selectedLevel1 = level1Select.value;

            if (selectedLevel1 === parentCompany.pcom_id) {
                if (cards.determination) cards.determination.style.display = 'block';
                if (cards.financial) cards.financial.style.display = 'block';
                if (cards.accreditation) cards.accreditation.style.display = 'block';
                submissionSection.style.display = 'flex';
            } else {
                const selectedAC = accreditedCompanies.find(ac => ac.acco_id === selectedLevel1);
                if (!selectedAC) return;
                const selectedSite = level2Select.value;
                if (!selectedSite || selectedSite === selectedAC.acco_id) {
                    if (cards.financial) cards.financial.style.display = 'block';
                    if (cards.quality) cards.quality.style.display = 'block';
                    submissionSection.style.display = 'flex';
                } else {
                    if (cards.quality) cards.quality.style.display = 'block';
                    if (cards.funding) cards.funding.style.display = 'block';
                    submissionSection.style.display = 'flex';
                }
            }
        }

        function handleLevel1Change() {
            const selectedValue = level1Select.value;
            if (selectedValue === parentCompany.pcom_id) {
                level2Wrapper.style.display = 'none';
            } else {
                populateLevel2Select(selectedValue);
                level2Wrapper.style.display = 'block';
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