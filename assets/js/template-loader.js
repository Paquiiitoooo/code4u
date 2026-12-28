(function() {
    'use strict';
    function loadTemplate(templatePath, placeholderId) {
        // Pages publiques : le menu est déjà dans le HTML (docs/inclure-menu.py)
        const included = document.getElementById(placeholderId);
        if (included && included.children.length) {
            document.dispatchEvent(new CustomEvent('templateLoaded', {
                detail: { template: templatePath, placeholder: placeholderId }
            }));
            return;
        }
        return fetch(templatePath)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`Erreur lors du chargement du template: ${response.status}`);
                }
                return response.text();
            })
            .then(data => {
                const placeholder = document.getElementById(placeholderId);
                if (placeholder) {
                    placeholder.innerHTML = data;
                    if (placeholderId === 'footer-placeholder' && document.body.classList.contains('client-space-page')) {
                        placeholder.querySelector('#chatbotToggle')?.remove();
                        placeholder.querySelector('#chatbotWindow')?.remove();
                        placeholder.querySelector('#mobileCtaBar')?.remove();
                    }
                    const event = new CustomEvent('templateLoaded', {
                        detail: { template: templatePath, placeholder: placeholderId }
                    });
                    document.dispatchEvent(event);
                }
            })
            .catch(error => {
            });
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            loadTemplate('/templates/header.html', 'header-placeholder');
            loadTemplate('/templates/footer.html', 'footer-placeholder');
        });
    } else {
        loadTemplate('/templates/header.html', 'header-placeholder');
        loadTemplate('/templates/footer.html', 'footer-placeholder');
    }
})();
