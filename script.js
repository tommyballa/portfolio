/* ================================================================
   Portfolio script
   ================================================================ */

const DATA_URL = 'data.json';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ----------------------------------------------------------------
   Navbar: border on scroll, active section, mobile menu
   ---------------------------------------------------------------- */
const navbar = document.getElementById('navbar');
const navLinks = document.querySelectorAll('.nav-link');
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.getElementById('nav-links');

window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 8);
}, { passive: true });

const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => link.classList.toggle('active', link.dataset.section === entry.target.id));
    });
}, { rootMargin: '-40% 0px -55% 0px' });
document.querySelectorAll('section[id]').forEach((s) => sectionObserver.observe(s));

function setMenu(open) {
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    navMenu.classList.toggle('open', open);
}
navToggle.addEventListener('click', () => setMenu(navToggle.getAttribute('aria-expanded') !== 'true'));
navLinks.forEach((link) => link.addEventListener('click', () => setMenu(false)));

/* ----------------------------------------------------------------
   Hero: k-means running on three groups of points
   ---------------------------------------------------------------- */
(function clusterDemo() {
    const canvas = document.getElementById('cluster-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Small seeded RNG so the picture is the same on every load.
    function rng(seed) {
        return () => {
            seed = (seed * 1664525 + 1013904223) % 4294967296;
            return seed / 4294967296;
        };
    }
    function gauss(rand) {
        const u = Math.max(rand(), 1e-9), v = rand();
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }

    const rand = rng(7);
    const blobs = [[0.26, 0.32, 0.085], [0.74, 0.36, 0.095], [0.5, 0.75, 0.08]];
    const points = [];
    blobs.forEach(([cx, cy, sd]) => {
        for (let i = 0; i < 55; i++) {
            points.push({
                x: Math.min(0.96, Math.max(0.04, cx + gauss(rand) * sd)),
                y: Math.min(0.94, Math.max(0.06, cy + gauss(rand) * sd)),
                k: -1,
            });
        }
    });

    let centroids, iteration, timer;
    let colors = [];

    function readColors() {
        colors = [css('--honey'), css('--slate'), css('--moss')];
    }

    function reset(randomStart) {
        // Default start is deliberately poor (all centroids bottom-left) so the movement is visible.
        centroids = randomStart
            ? [0, 1, 2].map(() => ({ x: 0.1 + Math.random() * 0.8, y: 0.1 + Math.random() * 0.8 }))
            : [{ x: 0.12, y: 0.86 }, { x: 0.22, y: 0.62 }, { x: 0.34, y: 0.9 }];
        centroids.forEach((c) => { c.tx = c.x; c.ty = c.y; });
        points.forEach((p) => { p.k = -1; });
        iteration = 0;
    }

    function assign() {
        let changed = false;
        points.forEach((p) => {
            let best = 0, bestD = Infinity;
            centroids.forEach((c, i) => {
                const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
                if (d < bestD) { bestD = d; best = i; }
            });
            if (p.k !== best) { p.k = best; changed = true; }
        });
        return changed;
    }

    function updateTargets() {
        centroids.forEach((c, i) => {
            const mine = points.filter((p) => p.k === i);
            if (!mine.length) return;
            c.tx = mine.reduce((s, p) => s + p.x, 0) / mine.length;
            c.ty = mine.reduce((s, p) => s + p.y, 0) / mine.length;
        });
    }

    function size() {
        const dpr = window.devicePixelRatio || 1;
        const w = canvas.clientWidth, h = canvas.clientHeight;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function hex(x, y, r) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = Math.PI / 3 * i + Math.PI / 6;
            const px = x + r * Math.cos(a), py = y + r * Math.sin(a);
            i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath();
    }

    function draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.clearRect(0, 0, w, h);
        const r = Math.max(3.2, w / 110);
        const grey = css('--line');

        points.forEach((p) => {
            hex(p.x * w, p.y * h, r);
            ctx.fillStyle = p.k < 0 ? grey : colors[p.k];
            ctx.fill();
        });

        centroids.forEach((c, i) => {
            const x = c.x * w, y = c.y * h, s = r * 2.4;
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = css('--surface');
            ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.stroke();
            ctx.lineWidth = 2;
            ctx.strokeStyle = colors[i];
            ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = css('--ink');
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x - s * 0.5, y); ctx.lineTo(x + s * 0.5, y);
            ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x, y + s * 0.5);
            ctx.stroke();
        });

        ctx.fillStyle = css('--ink-3');
        ctx.font = `500 ${Math.max(11, w / 40)}px ${css('--font')}`;
        ctx.textBaseline = 'top';
        ctx.fillText(iteration === 0 ? 'k = 3, before the first step' : `iteration ${iteration}`, 8, 6);
    }

    function animateCentroids(done) {
        const start = centroids.map((c) => ({ x: c.x, y: c.y }));
        const t0 = performance.now(), dur = 650;
        function frame(now) {
            const t = Math.min((now - t0) / dur, 1);
            const e = 1 - (1 - t) ** 3;
            centroids.forEach((c, i) => {
                c.x = start[i].x + (c.tx - start[i].x) * e;
                c.y = start[i].y + (c.ty - start[i].y) * e;
            });
            draw();
            if (t < 1) requestAnimationFrame(frame); else done();
        }
        requestAnimationFrame(frame);
    }

    function step() {
        const changed = assign();
        iteration++;
        draw();
        if (!changed && iteration > 1) return; // converged
        timer = setTimeout(() => {
            updateTargets();
            animateCentroids(() => { timer = setTimeout(step, 450); });
        }, 500);
    }

    function runToEnd() {
        let guard = 0;
        while (assign() && guard++ < 50) {
            updateTargets();
            centroids.forEach((c) => { c.x = c.tx; c.y = c.ty; });
            iteration++;
        }
        iteration++;
        draw();
    }

    function start(randomStart) {
        clearTimeout(timer);
        reset(randomStart);
        draw();
        if (reduceMotion) { runToEnd(); return; }
        timer = setTimeout(step, 900);
    }

    readColors();
    size();

    // Start when the canvas is on screen, so the one animation on the page is actually seen.
    const obs = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) { start(false); obs.disconnect(); }
    }, { threshold: 0.4 });
    reset(false);
    draw();
    obs.observe(canvas);

    const replay = document.createElement('button');
    replay.type = 'button';
    replay.className = 'replay';
    replay.textContent = 'Run again from a random start';
    replay.addEventListener('click', () => start(true));
    canvas.closest('figure').querySelector('figcaption').append(' ', replay);

    window.addEventListener('resize', () => { size(); draw(); });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readColors(); draw(); });
})();

/* ----------------------------------------------------------------
   Data-driven sections
   ---------------------------------------------------------------- */
async function loadData() {
    try {
        const res = await fetch(DATA_URL, { cache: 'no-cache' });
        if (!res.ok) throw new Error(res.status);
        return await res.json();
    } catch (err) {
        console.error('Could not load data.json:', err);
        return null;
    }
}

const GITHUB_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>';

function renderProjects(projects) {
    const grid = document.getElementById('projects-grid');
    if (!grid) return;
    const featured = (projects || []).filter((p) => p.featured);
    if (!featured.length) {
        grid.innerHTML = '<p class="loading">Projects could not be loaded. See them on <a class="text-link" href="https://github.com/tommyballa">GitHub</a>.</p>';
        return;
    }
    const markColors = ['var(--honey)', 'var(--slate)', 'var(--moss)'];
    grid.innerHTML = featured.map((p, i) => {
        const initials = (p.category || p.title).split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
        const tags = (p.tech || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('');
        const link = p.github
            ? `<a href="${escapeHtml(p.github)}" target="_blank" rel="noopener noreferrer" class="text-link project-link">${GITHUB_ICON} View code</a>`
            : '';
        return `
            <article class="project">
                <span class="project-mark" style="--c:${markColors[i % markColors.length]}" aria-hidden="true">${escapeHtml(initials)}</span>
                <div>
                    <div class="project-top">
                        <h3>${escapeHtml(p.title)}</h3>
                        <span class="project-category">${escapeHtml(p.category || '')}</span>
                    </div>
                    <p class="project-desc">${escapeHtml(p.desc)}</p>
                    <div class="project-foot">
                        <ul class="chips" aria-label="Technologies">${tags}</ul>
                        ${link}
                    </div>
                </div>
            </article>`;
    }).join('');
}

function renderSkills(skills) {
    const box = document.getElementById('skills-container');
    if (!box || !skills) return;
    const names = { languages: 'Languages', frameworks: 'Libraries & frameworks', tools: 'Tools' };
    box.innerHTML = Object.entries(skills).map(([key, items]) => `
        <div class="skill-group">
            <h3>${escapeHtml(names[key] || key)}</h3>
            <ul>${items.map((s) => `<li>${escapeHtml(s.name)}</li>`).join('')}</ul>
        </div>`).join('');
}

loadData().then((data) => {
    renderProjects(data && data.projects);
    renderSkills(data && data.skills);
});
