/* Code4U : comportements communs aux pages du site.
   L'en-tête et le pied de page arrivent après coup (template-loader.js),
   d'où l'écoute de l'événement « templateLoaded ». */
(function () {
    'use strict';

    var root = document.documentElement;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function readStore(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
    function writeStore(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* stockage bloqué */ } }

    root.setAttribute('data-theme', readStore('theme') || 'light');

    function onTemplate(placeholder, init) {
        var done = false;
        function run() {
            var el = document.getElementById(placeholder);
            if (done || !el || !el.children.length) return;
            done = true;
            init(el);
        }
        document.addEventListener('templateLoaded', function (e) {
            if (e.detail && e.detail.placeholder === placeholder) run();
        });
        run();
    }

    /* ---- En-tête : thème, menu mobile, sous-menu Services ---- */
    onTemplate('header-placeholder', function (header) {
        var themeButton = header.querySelector('.theme-toggle');
        var themeIcon = themeButton && themeButton.querySelector('i');
        function showTheme() {
            if (themeIcon) themeIcon.className = root.getAttribute('data-theme') === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        }
        if (themeButton) {
            themeButton.addEventListener('click', function () {
                var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
                root.setAttribute('data-theme', next);
                writeStore('theme', next);
                showTheme();
            });
        }
        showTheme();

        var toggle = header.querySelector('#menuToggle');
        var sub = header.querySelector('#servicesMenu');
        var subButton = sub && sub.querySelector('button');

        function setMenu(open) {
            if (!toggle) return;
            document.body.classList.toggle('nav-open', open);
            toggle.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
            // Le reste de la page n'est plus atteignable tant que le menu est ouvert
            ['main-content', 'footer-placeholder'].forEach(function (id) {
                var el = document.getElementById(id);
                if (el) el.inert = open;
            });
            if (window.code4uLenis) window.code4uLenis[open ? 'stop' : 'start']();
        }
        function setSub(open) {
            if (!sub) return;
            sub.classList.toggle('is-open', open);
            subButton.setAttribute('aria-expanded', String(open));
        }

        if (toggle) toggle.addEventListener('click', function () { setMenu(!document.body.classList.contains('nav-open')); });
        if (sub) {
            subButton.addEventListener('click', function () { setSub(!sub.classList.contains('is-open')); });
            document.addEventListener('click', function (e) { if (!sub.contains(e.target)) setSub(false); });
            sub.addEventListener('focusout', function (e) { if (e.relatedTarget && !sub.contains(e.relatedTarget)) setSub(false); });
        }
        document.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape') return;
            if (sub && sub.classList.contains('is-open')) { setSub(false); subButton.focus(); }
            if (document.body.classList.contains('nav-open')) { setMenu(false); toggle.focus(); }
        });
        var ask = header.querySelector('#menuAsk');
        if (ask) ask.addEventListener('click', function () {
            setMenu(false);
            var chat = document.getElementById('chatbotToggle');
            if (chat) chat.click();
        });
        header.querySelectorAll('nav a').forEach(function (link) {
            if (link.pathname === location.pathname && !link.hash) link.setAttribute('aria-current', 'page');
            link.addEventListener('click', function () { setMenu(false); setSub(false); });
        });
        window.matchMedia('(min-width: 1241px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
    });

    /* ---- Pied de page : cookies (RGPD) et barre d'action mobile ---- */
    onTemplate('footer-placeholder', function () {
        var byId = function (id) { return document.getElementById(id); };
        var banner = byId('cookieBanner');
        var modal = byId('cookieModal');
        var analytics = byId('cookieAnalytics');

        function on(id, handler) { var el = byId(id); if (el) el.addEventListener('click', handler); }
        function closeModal() { if (modal) modal.classList.remove('active'); }
        function openModal() {
            if (!modal) return;
            if (analytics) analytics.checked = readStore('cookieAnalytics') === 'true';
            modal.classList.add('active');
            byId('cookieModalClose').focus();
        }
        function save(consent, withAnalytics) {
            writeStore('cookieConsent', consent);
            writeStore('cookieAnalytics', String(withAnalytics));
            banner.classList.remove('visible');
            closeModal();
        }

        if (banner) {
            if (!readStore('cookieConsent')) banner.classList.add('visible');
            on('cookieAccept', function () { save('all', true); });
            on('cookieRejectBanner', function () { save('essential', false); });
            on('cookieRejectAll', function () { save('essential', false); });
            on('cookieSavePreferences', function () { save('custom', !!(analytics && analytics.checked)); });
            on('cookiePreferences', openModal);
            on('cookieSettingsFooter', function (e) { e.preventDefault(); openModal(); });
            on('cookieModalClose', closeModal);
            if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
        }

        /* Visible après le haut de page, masquée devant le formulaire */
        if (byId('mobileCtaBar')) {
            var contact = byId('contact');
            var lastY = window.scrollY;
            var update = function () {
                var y = window.scrollY;
                if (Math.abs(y - lastY) > 6) { document.body.classList.toggle('is-reading', y > lastY); lastY = y; }
                var rect = contact ? contact.getBoundingClientRect() : null;
                var onContact = rect && rect.top < window.innerHeight * 0.8 && rect.bottom > 0;
                document.body.classList.toggle('has-cta-bar', window.scrollY > 500 && !onContact);
            };
            window.addEventListener('scroll', update, { passive: true });
            update();
        }
    });

    document.addEventListener('DOMContentLoaded', function () {
        /* ---- Défilement fluide, coupé si l'on demande moins d'animations ---- */
        if (window.Lenis && !reduceMotion.matches) {
            window.code4uLenis = new window.Lenis({ autoRaf: true, lerp: 0.14 });
            reduceMotion.addEventListener('change', function (e) {
                if (e.matches && window.code4uLenis) { window.code4uLenis.destroy(); window.code4uLenis = null; }
            });
        }

        function scrollToTarget(target) {
            if (window.code4uLenis) window.code4uLenis.scrollTo(target, { offset: -79 });
            else target.scrollIntoView({ behavior: 'auto', block: 'start' });
        }
        document.addEventListener('click', function (e) {
            var link = e.target.closest('a[href^="#"], a[href^="/#"]');
            if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
            var href = link.getAttribute('href');
            if (href.charAt(0) === '/' && !/^\/(index\.html)?$/.test(location.pathname)) return;
            var target = document.getElementById(href.slice(href.indexOf('#') + 1));
            if (!target) return;
            e.preventDefault();
            history.pushState(null, '', '#' + target.id);
            scrollToTarget(target);
        });

        /* ---- Prix de départ selon le projet choisi ---- */
        var pick = document.getElementById('pick');
        if (pick) {
            pick.addEventListener('click', function (e) {
                var button = e.target.closest('button');
                if (!button) return;
                pick.querySelectorAll('button').forEach(function (el) { el.setAttribute('aria-pressed', String(el === button)); });
                document.getElementById('pickGo').href = 'commander.html?service=' + button.dataset.service;
                document.getElementById('price').textContent = Number(button.dataset.price).toLocaleString('fr-FR').replace(/\s/g, '\u00a0') + '\u00a0€';
            });
        }

        /* ---- Haut de page : le mur de sites défile et suit la souris ---- */
        document.querySelectorAll('.way ol, .steps').forEach(function (list) {
            list.style.setProperty('--n', list.children.length - 1);
            Array.prototype.forEach.call(list.children, function (li, i) { li.style.setProperty('--i', i); });
        });
        var wall = document.getElementById('wall');
        if (wall && !reduceMotion.matches) {
            var plane = wall.querySelector('.wall__plane');
            if (window.matchMedia('(hover: hover) and (min-width: 901px)').matches) {
                wall.closest('.hero').addEventListener('pointermove', function (e) {
                    plane.style.setProperty('--ry', ((e.clientX / window.innerWidth - 0.5) * 10).toFixed(2) + 'deg');
                    plane.style.setProperty('--rx', ((e.clientY / window.innerHeight - 0.5) * -8).toFixed(2) + 'deg');
                });
            }
            // Les créations défilent de haut en bas (CSS) ; tout s'arrête hors de l'écran
            if ('IntersectionObserver' in window) {
                new IntersectionObserver(function (entries) {
                    wall.classList.toggle('is-away', !entries[entries.length - 1].isIntersecting);
                }).observe(wall);
            }
        }

        /* ---- Projets, services et étapes : ils s'assemblent au fil du défilement ---- */
        if (!reduceMotion.matches) {
            var scenes = [];
            // start et end : hauteur dans l'écran (0 en haut, 1 en bas) où l'animation commence et finit
            var addScenes = function (selector, start, end) {
                document.querySelectorAll(selector).forEach(function (el) { scenes.push({ el: el, start: start, end: end, last: -1 }); });
            };
            addScenes('.case__img', 1, 0.35);
            addScenes('.card--wide, .card--tel', 1, 0.45);
            addScenes('.way ol, .steps:not(.steps--long)', 0.85, 0.35);
            document.querySelectorAll('.steps--long').forEach(function (el) { scenes.push({ el: el, long: true, last: -1 }); });

            var waiting = false;
            var playScenes = function () {
                waiting = false;
                var height = window.innerHeight;
                scenes.forEach(function (scene) {
                    var box = scene.el.getBoundingClientRect();
                    // Une longue liste, ou les étapes empilées sur téléphone, suit le milieu de l'écran
                    var tall = scene.long || (scene.el.matches('ol') && box.height > height * 0.5);
                    var p = tall ? (height * 0.65 - box.top) / box.height : (scene.start * height - box.top) / ((scene.start - scene.end) * height);
                    p = Math.round(Math.min(1, Math.max(0, p)) * 1000) / 1000;
                    if (p === scene.last) return;
                    scene.last = p;
                    scene.el.style.setProperty('--p', p);
                    if (scene.el.matches('ol')) {
                        var count = scene.el.children.length;
                        Array.prototype.forEach.call(scene.el.children, function (li, i) { li.classList.toggle('is-wait', p * (count - 1) < i - 0.02 || p === 0); });
                    }
                });
            };
            var askScenes = function () {
                if (waiting) return;
                waiting = true;
                window.requestAnimationFrame(playScenes);
            };
            window.addEventListener('scroll', askScenes, { passive: true });
            window.addEventListener('resize', askScenes);
            playScenes();
        }

        /* ---- Questions fréquentes ---- */
        var faqItems = Array.prototype.slice.call(document.querySelectorAll('.faq-item'));
        faqItems.forEach(function (item) {
            var question = item.querySelector('.faq-question');
            if (!question) return;
            question.addEventListener('click', function () {
                var open = !item.classList.contains('active');
                faqItems.forEach(function (other) {
                    var isOpen = other === item && open;
                    other.classList.toggle('active', isOpen);
                    var button = other.querySelector('.faq-question');
                    if (button) button.setAttribute('aria-expanded', String(isOpen));
                });
            });
        });

        /* ---- Formulaire de contact ---- */
        var contactForm = document.getElementById('contactForm');
        var formMessage = document.getElementById('formMessage');
        if (contactForm && formMessage) {
            /* Une question à la fois. Sans JavaScript, toutes les questions restent visibles. */
            var steps = Array.prototype.slice.call(contactForm.querySelectorAll('.step'));
            var stepBack = document.getElementById('stepBack');
            var stepNext = document.getElementById('stepNext');
            var stepSend = document.getElementById('stepSend');
            var current = 0;

            var showStep = function (index, moveFocus) {
                current = index;
                var last = index === steps.length - 1;
                steps.forEach(function (step, i) { step.hidden = i !== index; });
                stepBack.hidden = index === 0;
                stepNext.hidden = last || !steps[index].querySelector(':checked');
                stepSend.hidden = !last;
                document.getElementById('stepCount').textContent = 'Question ' + (index + 1) + ' sur ' + steps.length;
                document.getElementById('stepBar').value = index + 1;
                formMessage.textContent = '';
                if (!moveFocus) return;
                steps[index].querySelector('legend').focus({ preventScroll: true });
                if (contactForm.getBoundingClientRect().top < 80) contactForm.scrollIntoView();
                if (typeof dataLayer !== 'undefined' && dataLayer.push) dataLayer.push({ event: 'contact_step', step: index + 1 });
            };

            // Champs de l'étape affichée : le navigateur montre lui-même ce qui manque
            var stepIsValid = function () {
                return Array.prototype.every.call(steps[current].querySelectorAll('input, textarea'), function (field) { return field.reportValidity(); });
            };
            var goNext = function () { if (stepIsValid()) showStep(current + 1, true); };

            contactForm.noValidate = true;
            document.getElementById('contactSteps').hidden = false;
            showStep(0, false);

            contactForm.addEventListener('change', function (e) {
                if (e.target.type === 'radio') stepNext.hidden = false;
            });
            // Un clic ou un toucher passe à la suite ; au clavier, on choisit puis on valide avec Continuer ou Entrée
            contactForm.addEventListener('click', function (e) {
                if (e.detail === 0 || !e.target.closest('.choice')) return;
                var from = current;
                window.setTimeout(function () { if (current === from) goNext(); }, 180);
            });
            stepNext.addEventListener('click', goNext);
            stepBack.addEventListener('click', function () { showStep(current - 1, true); });

            contactForm.addEventListener('submit', function (e) {
                e.preventDefault();
                if (current < steps.length - 1) { goNext(); return; }
                if (!stepIsValid()) return;
                formMessage.textContent = 'Envoi en cours...';
                formMessage.className = 'form-message';
                stepSend.disabled = true;

                // Les réponses aux questions partent dans le message reçu par e-mail
                var data = new FormData(contactForm);
                var details = data.get('message').trim();
                data.set('message', 'Situation : ' + data.get('situation') + '\nPour quand : ' + data.get('echeance') + (details ? '\n\n' + details : ''));

                fetch('contact.php', { method: 'POST', body: data })
                    .then(function (response) { return response.json(); })
                    .then(function (data) {
                        formMessage.textContent = data.message;
                        formMessage.className = 'form-message ' + (data.success ? 'success' : 'error');
                        if (!data.success) return;
                        var done = document.createElement('div');
                        done.className = 'form__done';
                        done.tabIndex = -1;
                        done.innerHTML = '<h3>C’est envoyé, merci.</h3><p>Je vous réponds sous 24 h avec votre devis gratuit. Si c’est urgent, appelez-moi au <a href="tel:+33652372636">06 52 37 26 36</a>.</p>';
                        contactForm.reset();
                        contactForm.replaceChildren(done);
                        done.focus({ preventScroll: true });
                        contactForm.scrollIntoView({ block: 'nearest' });
                        // SEA / GA4 : conversion "demande de devis"
                        if (typeof gtag === 'function') gtag('event', 'generate_lead', { method: 'contact_form' });
                        if (typeof dataLayer !== 'undefined' && dataLayer.push) dataLayer.push({ event: 'form_submit_success', cta: 'contact_form' });
                    })
                    .catch(function () {
                        formMessage.textContent = 'Erreur. Réessayez ou contactez-nous par email.';
                        formMessage.className = 'form-message error';
                    })
                    .then(function () { stepSend.disabled = false; });
            });
        }
    });
})();
