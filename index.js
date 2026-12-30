// ===== Role Switcher =====
const heroTitleEl = document.getElementById('hero-title');
const bioTextEl = document.getElementById('bio-text');

const originalHeroTitle = 'Data Scientist | ML Engineer | Program Lead';
const originalBioText = bioTextEl ? bioTextEl.innerHTML : '';

const roleConfig = {
  ds: {
    title: 'Data Scientist',
    bio: '<strong>Data Scientist</strong> with 9+ years applying advanced probabilistic and deep learning methods to high-impact problems in agriculture, infectious diseases and global health. Expert in Bayesian modeling, uncertainty quantification, and probabilistic forecasting. Author of 13 <a href="https://scholar.google.com/citations?user=Tpw16M0AAAAJ" target="_blank" rel="noopener noreferrer">peer-reviewed publications</a> and 12 <a href="https://patents.google.com/?inventor=Hunter+Merrill" target="_blank" rel="noopener noreferrer">patents</a>.',
  },
  mle: {
    title: 'Machine Learning Engineer',
    bio: '<strong>ML Engineer</strong> with end-to-end experience building and deploying production ML systems — from large-scale data processing and model development to cloud infrastructure (AWS, GCP, DigitalOcean), CI/CD pipelines, Docker containerization, and mobile app development with edge inference. Delivered real-world systems for agriculture and global health.',
  },
  lead: {
    title: 'Technical Program Lead',
    bio: '<strong>Technical Program Lead</strong> with 6+ years leading cross-functional agile teams to deliver scalable AI solutions for agriculture, infectious diseases and global health. Defines scientific strategy, sets quarterly roadmaps, manages stakeholders, and aligns data science research with commercial goals.',
  },
};

function dismissTooltip(event) {
  if (event) {
    event.stopPropagation();
  }
  const tooltip = document.getElementById('recruiter-tooltip');
  if (tooltip) {
    tooltip.classList.remove('show');
    localStorage.setItem('recruiter_tip_dismissed', 'true');
  }
}

window.dismissTooltip = dismissTooltip;

function setRole(role) {
  // Auto-dismiss recruiter tip on interaction
  dismissTooltip();

  // Update buttons
  document.querySelectorAll('.role-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.role === role);
  });

  // Update URL
  const url = new URL(window.location);
  if (role === 'all') { url.searchParams.delete('role'); }
  else { url.searchParams.set('role', role); }
  history.pushState({}, '', url);

  // Swap hero bio
  if (role !== 'all' && roleConfig[role]) {
    heroTitleEl.textContent = roleConfig[role].title;
    bioTextEl.innerHTML = roleConfig[role].bio;
  } else {
    heroTitleEl.textContent = originalHeroTitle;
    bioTextEl.innerHTML = originalBioText;
  }

  // Dim or omit bullets that don't match this role
  document.querySelectorAll('li[data-roles]').forEach(li => {
    if (role === 'all') {
      li.classList.remove('role-dimmed');
      li.classList.remove('role-omitted');  // comment out to only dim
    } else {
      const roles = li.dataset.roles.split(' ');
      li.classList.toggle('role-dimmed', !roles.includes(role));
      li.classList.toggle('role-omitted', !roles.includes(role));  // comment out to only dim
    }
  });

  // Show/hide skill cards
  document.querySelectorAll('.skill-card[data-roles]').forEach(card => {
    if (role === 'all') {
      card.classList.remove('role-hidden');
    } else {
      const roles = card.dataset.roles.split(' ');
      card.classList.toggle('role-hidden', !roles.includes(role));
    }
  });
}

// Expose for inline onclick handlers (module scope ≠ global)
window.setRole = setRole;

// ===== Collapsible Experience Entries =====
function toggleEntry(btn) {
  const expanded = btn.getAttribute('aria-expanded') === 'true';
  btn.setAttribute('aria-expanded', String(!expanded));
  const wrap = document.getElementById(btn.dataset.target);
  wrap.classList.toggle('open', !expanded);
}

window.toggleEntry = toggleEntry;

// ===== Active Nav Link on Scroll =====
const sections = document.querySelectorAll('main section[id]');
const navLinks = document.querySelectorAll('.nav-link');

const navObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navLinks.forEach(l => {
        l.classList.toggle('active', l.getAttribute('href') === '#' + entry.target.id);
      });
    }
  });
}, { rootMargin: '-40% 0px -55% 0px' });

sections.forEach(s => navObserver.observe(s));

// ===== Fade-in on Scroll =====
const fadeObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      fadeObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.06 });

document.querySelectorAll('.tl-card, .skill-card, .info-card, .edu-entry').forEach(el => {
  el.classList.add('fade-target');
  fadeObserver.observe(el);
});

// Fade layers make Chrome emit card text after all headings in the PDF, scrambling ATS parsing.
// Title doubles as Chrome's default PDF filename.
const pageTitle = document.title;
window.addEventListener('beforeprint', () => {
  document.querySelectorAll('.fade-target').forEach(el => el.classList.remove('fade-target'));
  if (!pageTitle.startsWith('Hunter_Merrill_Resume')) document.title = 'Hunter_Merrill_Resume';
});
window.addEventListener('afterprint', () => { document.title = pageTitle; });

// ===== Apply ?role= query param on load & show recruiter tip =====
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const initialRole = params.get('role');
  if (initialRole && roleConfig[initialRole]) {
    setRole(initialRole);
  }

  // ?edit → edit text in place for a one-off tailored PDF (⌘P); changes vanish on reload
  if (params.has('edit')) {
    document.designMode = 'on';
    document.querySelectorAll('.entry-body-wrap').forEach(w => w.classList.add('open'));
    // Phone stays out of the public repo; type it in before printing (highlight doesn't print)
    document.querySelector('.hero-links').insertAdjacentHTML('beforeend',
      '<span class="hero-link" id="phone" style="background:#ff0;color:#000">(000) 000-0000</span>');
  }

  // Gracefully show recruiter tip after page loading animation finishes
  setTimeout(() => {
    const tooltip = document.getElementById('recruiter-tooltip');
    if (tooltip && !localStorage.getItem('recruiter_tip_dismissed')) {
      tooltip.classList.add('show');
    }
  }, 500);
});
