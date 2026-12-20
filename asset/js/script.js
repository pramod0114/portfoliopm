$(document).ready(function () {

    $('#menu').click(function () {
        $(this).toggleClass('fa-times');
        $('.navbar').toggleClass('nav-toggle');
    });

    $(window).on('scroll load', function () {
        $('#menu').removeClass('fa-times');
        $('.navbar').removeClass('nav-toggle');

        if (window.scrollY > 60) {
            document.querySelector('#scroll-top').classList.add('active');
        } else {
            document.querySelector('#scroll-top').classList.remove('active');
        }

        // scroll spy
        $('section').each(function () {
            let height = $(this).height();
            let offset = $(this).offset().top - 200;
            let top = $(window).scrollTop();
            let id = $(this).attr('id');

            if (top > offset && top < offset + height) {
                $('.navbar ul li a').removeClass('active');
                $('.navbar').find(`[href="#${id}"]`).addClass('active');
            }
        });
    });

    // smooth scrolling
    $('a[href*="#"]').on('click', function (e) {
        e.preventDefault();
        $('html, body').animate({
            scrollTop: $($(this).attr('href')).offset().top,
        }, 500, 'linear')
    });

    // contact form with formspree
    $("#contact-form").submit(function (event) {
        event.preventDefault();

        const form = document.getElementById("contact-form");
        const formData = new FormData(form);

        fetch("https://formspree.io/f/mykooqan", {
            method: "POST",
            body: formData,
            headers: {
                'Accept': 'application/json'
            }
        })
        .then(function(response) {
            if (response.ok) {
                document.getElementById("contact-form").reset();
                alert("Message sent successfully! I'll get back to you soon.");
            } else {
                alert("There was a problem sending your message. Please try again.");
            }
        })
        .catch(function(error) {
            console.error('Error:', error);
            alert("Error sending message. Please try again.");
        });
    });

    // skill tab filter
    $('.skill-tab').on('click', function () {
        $('.skill-tab').removeClass('active');
        $(this).addClass('active');

        let filter = $(this).attr('data-filter');

        if (filter === 'all') {
            $('.skill-card').stop(true, true).fadeIn(300);
        } else {
            $('.skill-card').each(function () {
                let cat = $(this).attr('data-category');
                if (cat && cat.includes(filter)) {
                    $(this).stop(true, true).fadeIn(300);
                } else {
                    $(this).stop(true, true).fadeOut(200);
                }
            });
        }
    });

});

document.addEventListener('visibilitychange',
    function () {
        if (document.visibilityState === "visible") {
            document.title = "Portfolio | Pramod Mahajan";
            $("#favicon").attr("href", "./asset/images/favicon.png");
        }
        else {
            document.title = "Come Back To Portfolio";
            $("#favicon").attr("href", "./asset/images/favicon.png");
        }
    });


// <!-- typed js effect starts -->
var typed = new Typed(".typing-text", {
    strings: ["Java Fullstack Developer", "Cloud Computing", "Google Cloud", "Data Science", "AI & Computer Vision", "Cloud Engineering", "Frontend Development", "Web Development"],
    loop: true,
    typeSpeed: 50,
    backSpeed: 25,
    backDelay: 500,
});
// <!-- typed js effect ends -->

// <!-- google cloud arcade badges gallery starts -->
(function initArcadeBadges() {
    const grid = document.getElementById('arcadeBadgesGrid');
    if (!grid) return;

    const totalLabel = document.getElementById('badgesTotalLabel');
    const countS2 = document.getElementById('countS2');
    const countS1 = document.getElementById('countS1');
    const footer = document.getElementById('arcadeBadgesFooter');
    const showAllBtn = document.getElementById('showAllBadgesBtn');
    const tabs = document.querySelectorAll('.arcade-filter-tab');

    const INITIAL_COUNT = 10; // 2 rows of 5 on desktop
    let allBadges = [];
    let activeSeason = '2';
    let expanded = false;

    function isSafeUrl(url) {
        try {
            const parsed = new URL(url);
            return parsed.protocol === 'https:';
        } catch {
            return false;
        }
    }

    function getFilteredBadges() {
        return allBadges.filter(function (badge) {
            return String(badge.season) === activeSeason;
        });
    }

    function renderBadges() {
        const filtered = getFilteredBadges();
        const slice = expanded ? filtered : filtered.slice(0, INITIAL_COUNT);
        grid.innerHTML = '';

        if (slice.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'badges-loading';
            empty.textContent = 'No badges found for this season.';
            grid.appendChild(empty);
            footer.style.display = 'none';
            return;
        }

        const fragment = document.createDocumentFragment();
        slice.forEach(function (badge) {
            const card = document.createElement('a');
            card.className = 'real-badge-card';
            if (badge.url && isSafeUrl(badge.url)) {
                card.href = badge.url;
                card.target = '_blank';
                card.rel = 'noopener noreferrer';
            }

            const imgWrap = document.createElement('div');
            imgWrap.className = 'real-badge-img-wrap';
            const img = document.createElement('img');
            img.src = isSafeUrl(badge.image) ? badge.image : '';
            img.alt = badge.title;
            img.loading = 'lazy';
            imgWrap.appendChild(img);

            const body = document.createElement('div');
            body.className = 'real-badge-body';

            const title = document.createElement('h4');
            title.className = 'real-badge-title';
            title.textContent = badge.title;

            const earned = document.createElement('p');
            earned.className = 'real-badge-date';
            earned.textContent = badge.earned;

            const verify = document.createElement('span');
            verify.className = 'real-badge-link';
            verify.textContent = 'Learn more ';
            const icon = document.createElement('i');
            icon.className = 'fas fa-external-link-alt';
            verify.appendChild(icon);

            body.appendChild(title);
            if (badge.earned) body.appendChild(earned);
            body.appendChild(verify);

            card.appendChild(imgWrap);
            card.appendChild(body);
            fragment.appendChild(card);
        });

        grid.appendChild(fragment);

        if (filtered.length <= INITIAL_COUNT) {
            footer.style.display = 'none';
        } else {
            footer.style.display = 'flex';
            if (!expanded) {
                showAllBtn.textContent = 'Show More (' + (filtered.length - INITIAL_COUNT) + ' more)';
            } else {
                showAllBtn.textContent = 'Show Less';
            }
        }
    }

    function applyData(data) {
        allBadges = Array.isArray(data.badges) ? data.badges : [];
        const s1 = data.counts ? data.counts.season1 : allBadges.filter(function (b) { return b.season === 1; }).length;
        const s2 = data.counts ? data.counts.season2 : allBadges.filter(function (b) { return b.season === 2; }).length;
        const total = data.counts ? data.counts.total : allBadges.length;

        if (totalLabel) totalLabel.textContent = total + ' Real Badges';
        if (countS2) countS2.textContent = String(s2);
        if (countS1) countS1.textContent = String(s1);
        renderBadges();
    }

    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            tabs.forEach(function (t) { t.classList.remove('active'); });
            tab.classList.add('active');
            activeSeason = tab.getAttribute('data-season') || '2';
            expanded = false;
            renderBadges();
        });
    });

    if (showAllBtn) {
        showAllBtn.addEventListener('click', function () {
            expanded = !expanded;
            renderBadges();
            if (!expanded) {
                document.getElementById('arcade-badges').scrollIntoView({ behavior: 'smooth' });
            }
        });
    }

    fetch('/api/arcade-badges')
        .then(function (res) {
            if (!res.ok) throw new Error('API failed');
            return res.json();
        })
        .catch(function () {
            return fetch('./asset/data/arcade-badges.json').then(function (res) { return res.json(); });
        })
        .then(applyData)
        .catch(function () {
            grid.innerHTML = '';
            const msg = document.createElement('div');
            msg.className = 'badges-loading';
            msg.textContent = 'Unable to load badges right now. Use the profile links above to view all badges.';
            grid.appendChild(msg);
            footer.style.display = 'none';
        });
})();
// <!-- google cloud arcade badges gallery ends -->


