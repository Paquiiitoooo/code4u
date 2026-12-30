/* Rétractation en ligne : saisie, vérification, puis confirmation. */
(function () {
    'use strict';
    var form = document.getElementById('retractForm');
    if (!form) return;
    var byId = function (id) { return document.getElementById(id); };
    var fields = byId('retractFields');
    var check = byId('retractCheck');
    var message = byId('retractMessage');

    function show(text, type) {
        message.textContent = text;
        message.className = 'form-message ' + (type || '');
    }
    function step(verify) {
        fields.hidden = verify;
        check.hidden = !verify;
        (verify ? check : byId('r-name')).focus();
    }

    byId('retractBack').addEventListener('click', function () { show(''); step(false); });

    form.addEventListener('submit', function (event) {
        event.preventDefault();
        if (check.hidden) {
            var bad = null;
            form.querySelectorAll('[required]').forEach(function (input) {
                var ok = input.checkValidity() && input.value.trim() !== '';
                input.setAttribute('aria-invalid', String(!ok));
                if (!ok && !bad) bad = input;
            });
            if (bad) {
                show(bad.type === 'email' && bad.value ? 'Cette adresse e-mail n’est pas valide.' : 'Remplissez le champ « ' + bad.labels[0].textContent + ' ».', 'error');
                bad.focus();
                return;
            }
            show('');
            check.querySelectorAll('[data-r]').forEach(function (dd) { dd.textContent = form.elements[dd.dataset.r].value.trim(); });
            step(true);
            return;
        }
        var buttons = check.querySelectorAll('button');
        buttons.forEach(function (b) { b.disabled = true; });
        show('Envoi en cours...');
        fetch('/retractation.php', { method: 'POST', body: new FormData(form) })
            .then(function (response) { return response.json(); })
            .then(function (data) {
                show(data.message, data.success ? 'success' : 'error');
                if (data.success) check.hidden = true;
            })
            .catch(function () {
                show('L’envoi a échoué. Écrivez à contact@code4u.fr : votre demande compte dès l’envoi de cet e-mail.', 'error');
            })
            .then(function () { buttons.forEach(function (b) { b.disabled = false; }); });
    });
})();
