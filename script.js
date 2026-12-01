// Smooth scrolling and animations
document.addEventListener('DOMContentLoaded', function() {
    // Fade in animation for elements
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);

    // Observe all sections for fade-in animation
    const sections = document.querySelectorAll('.about-me, .longevity, .services, .cta, .contact-section, .closing-cta, .founders-note, .speaking-block, .speaking-page-hero, .life-easier, .testimonials, .speaking-faq, .speaking-talks, .value-points, .booking-process, .insomnia-page-hero, .insomnia-video, .insomnia-faq, .insomnia-cta');
    sections.forEach(section => {
        section.classList.add('fade-in');
        observer.observe(section);
    });

    // Site header scroll state
    const siteHeader = document.querySelector('.site-header');
    if (siteHeader) {
        window.addEventListener('scroll', function() {
            if (window.scrollY > 20) {
                siteHeader.classList.add('is-scrolled');
            } else {
                siteHeader.classList.remove('is-scrolled');
            }
        });
    }

    // Mobile navigation toggle
    const navToggle = document.querySelector('.site-header-toggle');
    const siteNav = document.querySelector('.site-header-nav');

    if (navToggle && siteNav) {
        navToggle.addEventListener('click', function() {
            const isOpen = siteNav.classList.toggle('is-open');
            navToggle.setAttribute('aria-expanded', isOpen);
            navToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
        });

        siteNav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', function() {
                siteNav.classList.remove('is-open');
                navToggle.setAttribute('aria-expanded', 'false');
                navToggle.setAttribute('aria-label', 'Open menu');
            });
        });
    }

    // Smooth scroll for in-page navigation links
    const navLinks = document.querySelectorAll('a[href^="#"]');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const targetId = this.getAttribute('href');
            if (!targetId || targetId === '#') return;

            const targetSection = document.querySelector(targetId);
            if (!targetSection) return;

            e.preventDefault();
            const headerHeight = siteHeader ? siteHeader.offsetHeight : 0;
            const targetTop = targetSection.getBoundingClientRect().top + window.pageYOffset - headerHeight - 16;

            window.scrollTo({ top: targetTop, behavior: 'smooth' });
        });
    });

    // Parallax effect for hero video
    const heroVideo = document.querySelector('.hero-video');
    if (heroVideo) {
        window.addEventListener('scroll', function() {
            const scrolled = window.pageYOffset;
            const rate = scrolled * -0.5;
            heroVideo.style.transform = `translateY(${rate}px)`;
        });
    }

    // Testimonials: ~2-row tall pages; shorter quotes pack into leftover column space
    (function() {
        const scroll = document.querySelector('.testimonials-scroll');
        const container = document.querySelector('[data-testimonials-pages]');
        if (!scroll || !container) return;

        const cards = Array.from(container.querySelectorAll('.testimonial-card'));
        if (!cards.length) return;

        const GAP = 13.6; // ~0.85rem

        function getPageWidth() {
            const styles = window.getComputedStyle(scroll);
            const padL = parseFloat(styles.paddingLeft) || 0;
            const padR = parseFloat(styles.paddingRight) || 0;
            return Math.max(260, scroll.clientWidth - padL - padR);
        }

        function isSingleColumn() {
            return window.matchMedia('(max-width: 768px)').matches;
        }

        function measureHeights(pageWidth, columns) {
            const measure = document.createElement('div');
            measure.className = 'testimonials-page testimonials-page--featured';
            measure.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;pointer-events:none;height:auto;overflow:visible;';
            measure.style.width = pageWidth + 'px';
            measure.style.flex = '0 0 ' + pageWidth + 'px';
            if (columns === 1) measure.style.flexDirection = 'column';

            const col = document.createElement('div');
            col.className = 'testimonials-page__col';
            // Match live column width so wrap lengths are accurate
            col.style.width = columns === 1
                ? pageWidth + 'px'
                : ((pageWidth - GAP) / 2) + 'px';
            measure.appendChild(col);
            container.appendChild(measure);

            const heights = new Map();
            cards.forEach(function(card) {
                col.appendChild(card);
                heights.set(card, card.offsetHeight);
            });

            measure.remove();
            return heights;
        }

        function packPages(heights, targetHeight, columns) {
            // Keep DOM-first card as the lead quote; pack the rest tallest-first
            const lead = cards[0] || null;
            const pool = cards.slice(1).sort(function(a, b) {
                return (heights.get(b) || 0) - (heights.get(a) || 0);
            });
            const pages = [];
            const TOL = 10;
            let leadPlaced = false;

            function remaining(colIndex, colH, colCards) {
                const used = colH[colIndex];
                const gap = colCards[colIndex].length ? GAP : 0;
                return targetHeight + TOL - used - gap;
            }

            function findFit(colH, colCards) {
                const order = Array.from({ length: columns }, function(_, i) { return i; })
                    .sort(function(a, b) { return colH[a] - colH[b]; });

                for (let o = 0; o < order.length; o += 1) {
                    const c = order[o];
                    const room = remaining(c, colH, colCards);
                    if (room < 40) continue;

                    let bestIdx = -1;
                    let bestH = -1;
                    for (let i = 0; i < pool.length; i += 1) {
                        const h = heights.get(pool[i]) || 120;
                        if (h <= room && h > bestH) {
                            bestIdx = i;
                            bestH = h;
                        }
                    }
                    if (bestIdx >= 0) {
                        return { index: bestIdx, col: c, h: bestH };
                    }
                }
                return null;
            }

            while ((!leadPlaced && lead) || pool.length) {
                const colH = Array.from({ length: columns }, function() { return 0; });
                const colCards = Array.from({ length: columns }, function() { return []; });

                if (!leadPlaced && lead) {
                    colCards[0].push(lead);
                    colH[0] = heights.get(lead) || 120;
                    leadPlaced = true;
                    // Seed remaining columns with next tallest
                    for (let c = 1; c < columns && pool.length; c += 1) {
                        const seed = pool.shift();
                        colCards[c].push(seed);
                        colH[c] = heights.get(seed) || 120;
                    }
                } else {
                    for (let c = 0; c < columns && pool.length; c += 1) {
                        const seed = pool.shift();
                        colCards[c].push(seed);
                        colH[c] = heights.get(seed) || 120;
                    }
                }

                let fit = findFit(colH, colCards);
                while (fit) {
                    const card = pool.splice(fit.index, 1)[0];
                    colCards[fit.col].push(card);
                    colH[fit.col] += GAP + fit.h;
                    fit = findFit(colH, colCards);
                }

                pages.push({
                    columns: colCards,
                    height: Math.max.apply(null, colH.concat([0]))
                });
            }

            return pages;
        }

        function rebuild() {
            const pageWidth = getPageWidth();
            const columns = isSingleColumn() ? 1 : 2;
            const heights = measureHeights(pageWidth, columns);

            const sortedH = Array.from(heights.values()).sort(function(a, b) { return a - b; });
            // Always fit the tallest card + a short one underneath (true ~2-row height)
            const tallest = sortedH[sortedH.length - 1] || 220;
            const short = sortedH[Math.floor(sortedH.length * 0.25)] || sortedH[0] || 140;
            const targetHeight = tallest + GAP + short;

            const packed = packPages(heights, targetHeight, columns);

            container.innerHTML = '';
            const pageEls = packed.map(function(pack) {
                const page = document.createElement('div');
                page.className = 'testimonials-page testimonials-page--featured';
                page.style.width = pageWidth + 'px';
                page.style.flex = '0 0 ' + pageWidth + 'px';
                if (columns === 1) page.style.flexDirection = 'column';

                for (let c = 0; c < columns; c += 1) {
                    const col = document.createElement('div');
                    col.className = 'testimonials-page__col';
                    (pack.columns[c] || []).forEach(function(card) {
                        col.appendChild(card);
                    });
                    page.appendChild(col);
                }

                container.appendChild(page);
                return page;
            });

            // Equalize to the tallest packed page (no artificial empty floor)
            let maxH = 0;
            pageEls.forEach(function(page) {
                maxH = Math.max(maxH, page.scrollHeight);
            });
            pageEls.forEach(function(page) {
                page.style.height = maxH + 'px';
            });
        }

        const progressThumb = document.querySelector('[data-testimonials-progress]');

        function updateScrollProgress() {
            if (!progressThumb) return;
            const max = scroll.scrollWidth - scroll.clientWidth;
            if (max <= 1) {
                progressThumb.style.width = '100%';
                return;
            }
            const ratio = scroll.clientWidth / scroll.scrollWidth;
            const thumbPct = Math.max(18, Math.min(90, ratio * 100));
            const travel = 100 - thumbPct;
            const pos = (scroll.scrollLeft / max) * travel;
            progressThumb.style.width = thumbPct + '%';
            progressThumb.style.left = pos + '%';
        }

        rebuild();
        updateScrollProgress();
        scroll.addEventListener('scroll', updateScrollProgress, { passive: true });

        let resizeTimer;
        window.addEventListener('resize', function() {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function() {
                rebuild();
                updateScrollProgress();
            }, 120);
        });
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(function() {
                rebuild();
                updateScrollProgress();
            });
        }
    })();

    // Topic carousel (Easy Booking Process) — show multiple clickable cards
    document.querySelectorAll('[data-topic-carousel]').forEach(function(carousel) {
        const cards = Array.from(carousel.querySelectorAll('.topic-card'));
        const viewport = carousel.querySelector('.topic-carousel-viewport');
        const prevBtn = carousel.querySelector('.topic-carousel-btn--prev');
        const nextBtn = carousel.querySelector('.topic-carousel-btn--next');
        if (!cards.length || !viewport) return;

        function selectCard(card) {
            cards.forEach(function(item) {
                const selected = item === card;
                item.classList.toggle('is-selected', selected);
                item.setAttribute('aria-pressed', selected ? 'true' : 'false');
            });
        }

        cards.forEach(function(card) {
            card.addEventListener('click', function() {
                selectCard(card);
                card.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
            });
        });

        function scrollByCard(direction) {
            const cardWidth = cards[0].getBoundingClientRect().width + 10;
            viewport.scrollBy({ left: direction * cardWidth, behavior: 'smooth' });
        }

        if (prevBtn) prevBtn.addEventListener('click', function() { scrollByCard(-1); });
        if (nextBtn) nextBtn.addEventListener('click', function() { scrollByCard(1); });
    });

    // Add loading animation
    window.addEventListener('load', function() {
        document.body.classList.add('loaded');
    });

    // Service cards hover effect
    const serviceCards = document.querySelectorAll('.service-card');
    serviceCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-8px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0) scale(1)';
        });
    });

    // CTA button pulse effect
    const ctaButton = document.querySelector('.cta-button');
    if (ctaButton) {
        setInterval(() => {
            ctaButton.style.boxShadow = '0 15px 40px rgba(0, 212, 170, 0.4)';
            setTimeout(() => {
                ctaButton.style.boxShadow = '0 5px 20px rgba(0, 212, 170, 0.2)';
            }, 1000);
        }, 3000);
    }

});

// Availability enquiry form + in-page modal
document.addEventListener('DOMContentLoaded', function() {
    const modal = document.getElementById('availability-modal');
    const form = document.getElementById('availabilityForm');
    if (!form) return;

    function openAvailabilityModal() {
        if (!modal) return;
        modal.hidden = false;
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('availability-modal-open');
        const firstField = form.querySelector('input, button.availability-chip, select');
        if (firstField) firstField.focus({ preventScroll: true });
    }

    function closeAvailabilityModal() {
        if (!modal) return;
        modal.hidden = true;
        modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('availability-modal-open');
    }

    document.querySelectorAll('[data-open-availability]').forEach((trigger) => {
        trigger.addEventListener('click', (event) => {
            event.preventDefault();
            openAvailabilityModal();
        });
    });

    document.querySelectorAll('[data-close-availability]').forEach((trigger) => {
        trigger.addEventListener('click', () => closeAvailabilityModal());
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && modal && !modal.hidden) {
            closeAvailabilityModal();
        }
    });

    // Deep-link support: #contact or #availability opens the modal
    if (window.location.hash === '#contact' || window.location.hash === '#availability') {
        openAvailabilityModal();
    }

    const monthChipsEl = document.getElementById('availability-month-chips');
    const talksInput = document.getElementById('availability-talks');
    const monthsInput = document.getElementById('availability-months');
    const weekdaysInput = document.getElementById('availability-weekdays');
    const datesInput = document.getElementById('availability-dates');
    const dateInput = document.getElementById('availability-date-input');
    const dateAddBtn = document.getElementById('availability-date-add');
    const dateListEl = document.getElementById('availability-date-list');
    const summaryText = document.querySelector('#availability-summary .availability-summary-text');
    const clearBtn = document.getElementById('availability-clear');
    const submitBtn = document.getElementById('availability-submit');
    const statusEl = document.getElementById('availability-status');

    const selectedDates = [];

    function selectedValues(group) {
        return Array.from(form.querySelectorAll(`[data-chip-group="${group}"] .availability-chip.is-selected`))
            .map((chip) => chip.dataset.value);
    }

    function syncHiddenFields() {
        talksInput.value = selectedValues('talks').join(', ');
        monthsInput.value = selectedValues('months').join(', ');
        weekdaysInput.value = selectedValues('weekdays').join(', ');
        datesInput.value = selectedDates.join(', ');
        updateSummary();
    }

    function updateSummary() {
        const parts = [];
        const talks = selectedValues('talks');
        const months = selectedValues('months');
        const weekdays = selectedValues('weekdays');

        if (talks.length) parts.push(talks.join(', '));
        if (months.length) parts.push(months.join(', '));
        if (weekdays.length) parts.push(weekdays.join(', '));
        if (selectedDates.length) parts.push(selectedDates.join(', '));

        if (!parts.length) {
            summaryText.textContent = 'Nothing picked yet.';
            clearBtn.hidden = true;
            return;
        }

        summaryText.textContent = parts.join(' · ');
        clearBtn.hidden = false;
    }

    function formatDateLabel(iso) {
        const date = new Date(`${iso}T00:00:00`);
        return date.toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }

    function renderDates() {
        dateListEl.innerHTML = '';
        selectedDates.forEach((iso) => {
            const tag = document.createElement('span');
            tag.className = 'availability-date-tag';
            tag.innerHTML = `<span>${formatDateLabel(iso)}</span>`;
            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.setAttribute('aria-label', `Remove ${formatDateLabel(iso)}`);
            removeBtn.textContent = '×';
            removeBtn.addEventListener('click', () => {
                const idx = selectedDates.indexOf(iso);
                if (idx > -1) selectedDates.splice(idx, 1);
                renderDates();
                syncHiddenFields();
            });
            tag.appendChild(removeBtn);
            dateListEl.appendChild(tag);
        });
    }

    // Build next 9 month chips
    if (monthChipsEl) {
        const now = new Date();
        // Cover through next December so Sep–Dec stay selectable
        const end = new Date(now.getFullYear() + 1, 11, 1);
        let cursor = new Date(now.getFullYear(), now.getMonth(), 1);
        while (cursor <= end) {
            const label = cursor.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
            const value = cursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'availability-chip';
            btn.dataset.value = value;
            btn.textContent = label.replace(' ', " '");
            monthChipsEl.appendChild(btn);
            cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
        }
    }

    const calendarJump = form.querySelector('.availability-calendar-jump');
    if (calendarJump) {
        calendarJump.addEventListener('click', (event) => {
            event.preventDefault();
            const target = document.getElementById('wellbeing-calendar-2027');
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    }

    form.addEventListener('click', (event) => {
        const chip = event.target.closest('.availability-chip');
        if (!chip || !form.contains(chip)) return;
        chip.classList.toggle('is-selected');
        chip.setAttribute('aria-pressed', chip.classList.contains('is-selected') ? 'true' : 'false');
        syncHiddenFields();
    });

    if (dateAddBtn && dateInput) {
        dateAddBtn.addEventListener('click', () => {
            const value = dateInput.value;
            if (!value) return;
            if (!selectedDates.includes(value)) {
                selectedDates.push(value);
                selectedDates.sort();
                renderDates();
                syncHiddenFields();
            }
            dateInput.value = '';
        });
    }

    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            form.querySelectorAll('.availability-chip.is-selected').forEach((chip) => {
                chip.classList.remove('is-selected');
                chip.setAttribute('aria-pressed', 'false');
            });
            selectedDates.length = 0;
            renderDates();
            syncHiddenFields();
        });
    }

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        syncHiddenFields();

        if (statusEl) {
            statusEl.hidden = true;
            statusEl.classList.remove('is-success', 'is-error');
            statusEl.textContent = '';
        }

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Sending…';
        submitBtn.disabled = true;

        try {
            const response = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' }
            });

            if (!response.ok) {
                throw new Error('Submission failed');
            }

            form.reset();
            form.querySelectorAll('.availability-chip.is-selected').forEach((chip) => {
                chip.classList.remove('is-selected');
                chip.setAttribute('aria-pressed', 'false');
            });
            selectedDates.length = 0;
            renderDates();
            syncHiddenFields();

            if (statusEl) {
                statusEl.hidden = false;
                statusEl.classList.add('is-success');
                statusEl.textContent = 'Thanks — we’ll email availability options shortly.';
            }
            submitBtn.textContent = 'Sent';
            setTimeout(() => {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }, 2500);
        } catch (err) {
            if (statusEl) {
                statusEl.hidden = false;
                statusEl.classList.add('is-error');
                statusEl.textContent = 'Something went wrong. Please email hello@thevitalroom.com.';
            }
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    });

    syncHiddenFields();
});

// Calendly modal helpers (used on legacy pages that still embed the widget)
function openCalendlyModal(type) {
    const modal = document.getElementById('calendly-modal');
    const widget = document.querySelector('.calendly-inline-widget');
    if (!modal || !widget) return;

    if (type === 'high-performance') {
        widget.setAttribute('data-url', 'https://calendly.com/hello-thevitalroom/the-vital-run-project');
    }

    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';

    if (typeof Calendly !== 'undefined') {
        Calendly.initInlineWidget({
            url: widget.getAttribute('data-url'),
            parentElement: widget
        });
    }
}

function closeCalendlyModal() {
    const modal = document.getElementById('calendly-modal');
    if (!modal) return;
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

window.addEventListener('click', function(event) {
    const modal = document.getElementById('calendly-modal');
    if (modal && event.target === modal) {
        closeCalendlyModal();
    }
});

// Add some subtle animations on page load
document.addEventListener('DOMContentLoaded', function() {
    // Animate logo on load
    const logoContainer = document.querySelector('.logo-container');
    if (logoContainer) {
        logoContainer.style.opacity = '0';
        logoContainer.style.transform = 'translateY(-20px)';
        setTimeout(() => {
            logoContainer.style.transition = 'all 0.8s ease';
            logoContainer.style.opacity = '1';
            logoContainer.style.transform = 'translateY(0)';
        }, 300);
    }

    // Animate hero on load
    const heroContent = document.querySelector('.hero-content');
    const heroVisual = document.querySelector('.hero-visual-frame');

    if (heroContent) {
        heroContent.style.opacity = '0';
        heroContent.style.transform = 'translateY(20px)';
        setTimeout(() => {
            heroContent.style.transition = 'opacity 0.8s ease-out, transform 0.6s ease';
            heroContent.style.opacity = '1';
            heroContent.style.transform = 'translateY(0)';
        }, 200);
    }

    if (heroVisual) {
        heroVisual.style.opacity = '0';
        heroVisual.style.transform = 'rotate(2deg) translateY(32px)';
        setTimeout(() => {
            heroVisual.style.transition = 'opacity 0.9s ease-out, transform 0.5s ease, box-shadow 0.45s ease';
            heroVisual.style.opacity = '1';
            heroVisual.style.transform = 'rotate(2deg) translateY(0)';
        }, 380);
    }
});
