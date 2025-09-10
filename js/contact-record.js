document.addEventListener('DOMContentLoaded', () => {

    // --- CONFIGURATION ---
    const urlParams = new URLSearchParams(window.location.search);
    const contactIdFromUrl = urlParams.get('id');

    // --- DOM ELEMENTS ---
    const contactHeaderEl = document.getElementById('contact-header');
    const contactDetailsContainerEl = document.getElementById('contact-details-container');
    const associationsTableEl = document.getElementById('associations-table');
    const associationsDescriptionEl = document.getElementById('associations-description');
    const headerEl = document.getElementById('main-header');
    const footerEl = document.getElementById('main-footer');
    const addAssociationBtn = document.getElementById('add-association-btn');
    const editAssociationBtn = document.getElementById('edit-association-btn');
    const selectAllCheckbox = document.getElementById('select-all-checkbox');

    // --- DATA FETCHING ---
    async function loadContactData() {
        if (!contactIdFromUrl) {
            displayError('No Contact ID was provided in the URL. Please access this page from the Contact Management table.');
            try {
                const [headerRes, footerRes] = await Promise.all([fetch('header.html'), fetch('footer.html')]);
                headerEl.innerHTML = await headerRes.text();
                footerEl.innerHTML = await footerRes.text();
            } catch (e) { console.error("Could not load header/footer", e); }
            return;
        }

        try {
            const [contactsRes, detailsRes, headerRes, footerRes] = await Promise.all([
                fetch('data/fictitious-contacts-PCOM-00001.json'),
                fetch('data/contact-details-PCOM-00001.json'),
                fetch('header.html'),
                fetch('footer.html')
            ]);

            if (!contactsRes.ok || !detailsRes.ok || !headerRes.ok || !footerRes.ok) {
                throw new Error('Failed to load one or more required files.');
            }

            const allContacts = await contactsRes.json();
            const allDetails = await detailsRes.json();
            const headerHtml = await headerRes.text();
            const footerHtml = await footerRes.text();

            headerEl.innerHTML = headerHtml;
            footerEl.innerHTML = footerHtml;

            const contactSummary = allContacts.associated_contacts.find(c => c.integration_id === contactIdFromUrl);
            const contactDetails = allDetails.find(d => d.integration_id === contactIdFromUrl);
            const parentCompany = allContacts.associated_contacts.find(c => c.associated_entity_id.startsWith('PCOM'));

            if (contactSummary && contactDetails) {
                populatePage(contactSummary, contactDetails, allContacts.associated_contacts, parentCompany);
                setupEventListeners();
            } else {
                displayError(`Contact with ID "${contactIdFromUrl}" could not be found.`);
            }

        } catch (error) {
            console.error('Error loading page data:', error);
            displayError('Could not load contact information.');
        }
    }

    // --- HELPERS ---
    function getEntityType(id) {
        if (id.startsWith('PCOM')) return 'Parent Company';
        if (id.startsWith('ACCO')) return 'Accredited Company';
        if (id.startsWith('AFCO')) return 'Affiliated Company';
        if (id.startsWith('BRCHO')) return 'Site';
        return 'Unknown';
    }

    // --- UI POPULATION ---
    function populatePage(summary, details, allContactsArray, parentCompany) {
        populateHeader(summary, details);
        populateDetails(details);
        populateAssociations(allContactsArray, details.personalDetails.portalUserNotificationEmail, parentCompany);
    }

    function populateHeader(summary, details) {
        contactHeaderEl.innerHTML = `
            <div style="display: flex; align-items: center; gap: 0; margin-bottom: var(--space-8); font-size: var(--font-size-xs);">
                <div class="entity">Contact</div>
                <div class="pcom">${details.integration_id.replace('CRL', 'CON')}</div>
            </div>
            <div class="h1box">
                <h1>${details.personalDetails.title} ${details.personalDetails.firstName} ${details.personalDetails.lastName}</h1>
                <p><strong>Primary Position:</strong> ${summary.organisation_association.position}</p>
            </div>
        `;
    }

    function populateDetails(details) {
        const { personalDetails, discontinuedContactInformation } = details;
        let discontinuedItems = `<li><span>Continuing Contact:</span><strong>${discontinuedContactInformation.continuingContact}</strong></li>`;
        if (discontinuedContactInformation.continuingContact === 'No') {
            discontinuedItems += `
                <li><span>Reason:</span><strong>${discontinuedContactInformation.reasonForDiscontinuing}</strong></li>
                <li><span>Date Discontinued:</span><strong>${discontinuedContactInformation.dateDiscontinued}</strong></li>
                <li><span>Approval Details:</span><strong>${discontinuedContactInformation.detailsOfApproval}</strong></li>
            `;
        }
        let detailsContent = `
            <h3 style="font-weight: var(--font-weight-bold); margin-bottom: var(--space-8);"> Details</h3>
            <ul class="details-list">
                <li><span>Preferred Name:</span><strong>${personalDetails.preferredName}</strong></li>
                <li><span>Date of Birth:</span><strong>${personalDetails.dateOfBirth}</strong></li>
                <li><span>Portal Notification Email:</span><strong><a href="mailto:${personalDetails.portalUserNotificationEmail}">${personalDetails.portalUserNotificationEmail}</a></strong></li>
                <li><span>Name Effective Date:</span><strong>${personalDetails.nameEffectiveDate}</strong></li>
            </ul>
            <ul class="details-list">
                ${discontinuedItems}
            </ul>
        `;
        detailsContent += `<button class="btn btn-secondary">Edit Contact Details</button>`;
        contactDetailsContainerEl.innerHTML = detailsContent;
    }

    function populateAssociations(allContactsArray, email, parentCompany) {
        const associatedRoles = allContactsArray.filter(c => c.contact_details.email === email);
        const tableBody = associationsTableEl.querySelector('tbody');
        const tableFoot = associationsTableEl.querySelector('tfoot');

        if (parentCompany) {
            associationsDescriptionEl.textContent = `This contact is associated with the following entities and roles under the parent company ${parentCompany.associated_entity_name}.`;
        }

        if (associatedRoles.length > 0) {
            tableBody.innerHTML = associatedRoles.map((role, index) => `
                <tr>
                    <td>${index + 1}</td>
                    <td><input type="checkbox" class="form-check row-checkbox" style="margin: 0;" data-id="${role.integration_id}"></td>
                    <td>
                        (${role.associated_entity_id})<br>
                        <strong>${role.associated_entity_name}</strong><br>
                        <small style="color: var(--color-placeholder-grey);">${getEntityType(role.associated_entity_id)}</small>
                    </td>
                    <td>${role.organisation_association.role}</td>
                    <td>${role.organisation_association.position}</td>
                    <td>${role.contact_purpose || 'N/A'}</td>
                </tr>
            `).join('');
            tableFoot.innerHTML = `<tr><td colspan="6">Total Associations: ${associatedRoles.length}</td></tr>`;
        } else {
            tableBody.innerHTML = '<tr><td colspan="6">No associations found for this contact.</td></tr>';
            tableFoot.innerHTML = '';
        }
    }

    // --- EVENT LISTENERS & LOGIC ---
    function setupEventListeners() {
        if (!associationsTableEl) return;
        selectAllCheckbox.addEventListener('change', () => {
            associationsTableEl.querySelectorAll('.row-checkbox').forEach(checkbox => checkbox.checked = selectAllCheckbox.checked);
        });
        associationsTableEl.addEventListener('change', (e) => {
            if (e.target.classList.contains('row-checkbox')) {
                const allRowCheckboxes = associationsTableEl.querySelectorAll('.row-checkbox');
                selectAllCheckbox.checked = Array.from(allRowCheckboxes).every(cb => cb.checked);
            }
        });
        addAssociationBtn.addEventListener('click', () => console.log('"Add New Association" button clicked.'));
        editAssociationBtn.addEventListener('click', () => {
            const selectedIds = Array.from(associationsTableEl.querySelectorAll('.row-checkbox:checked')).map(cb => cb.dataset.id);
            if (selectedIds.length === 0) {
                console.log('No associations selected to edit.');
            } else {
                console.log('"Edit Selected" button clicked for IDs:', selectedIds);
            }
        });
    }

    function displayError(message) {
        contactHeaderEl.innerHTML = `<h1>Error</h1><p>${message}</p>`;
        contactDetailsContainerEl.innerHTML = '';
        if (associationsTableEl) associationsTableEl.style.display = 'none';
        const hr = document.querySelector('hr');
        if(hr) hr.style.display = 'none';
        const toolbar = document.querySelector('.table-toolbar');
        if(toolbar) toolbar.style.display = 'none';
    }

    // --- INITIALIZATION ---
    loadContactData();
});
