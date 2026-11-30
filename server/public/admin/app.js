(function () {
  const ICONS = {
    overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    shops: '<path d="M4 9l1-5h14l1 5"/><path d="M4 9a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0"/><path d="M5 9v10h14V9"/><path d="M9 21v-6h6v6"/>',
    devices: '<rect x="7" y="2" width="10" height="20" rx="2"/><line x1="11" y1="18" x2="13" y2="18"/>',
    brands: '<path d="M20.59 13.41 13.41 20.59a2 2 0 0 1-2.82 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.4" fill="currentColor" stroke="none"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
    check: '<circle cx="12" cy="12" r="9"/><polyline points="8 12 11 15 16 9"/>',
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>',
    box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><polyline points="3.5 8.5 12 13 20.5 8.5"/><line x1="12" y1="13" x2="12" y2="22"/>',
    cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>',
    subscriptions: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/><line x1="6" y1="15" x2="10" y2="15"/>',
    ban: '<circle cx="12" cy="12" r="9"/><line x1="5.5" y1="5.5" x2="18.5" y2="18.5"/>',
  };

  function iconSvg(name) {
    return `<svg viewBox="0 0 24 24">${ICONS[name] || ''}</svg>`;
  }

  document.querySelectorAll('[data-icon]').forEach(el => {
    el.innerHTML = iconSvg(el.dataset.icon);
  });

  const TOKEN_KEY = 'vp_admin_token';

  const loginView = document.getElementById('login-view');
  const appView = document.getElementById('app-view');
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');

  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('backdrop');
  const hamburgerBtn = document.getElementById('hamburger-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const pageTitle = document.getElementById('page-title');
  const navItems = Array.from(document.querySelectorAll('.nav-item'));
  const panels = Array.from(document.querySelectorAll('.panel'));

  const PAGE_TITLES = {
    overview: 'Overview',
    shops: 'Shops',
    subscriptions: 'Subscriptions',
    devices: 'Devices',
    brands: 'Brands',
  };

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function setToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
  }

  function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
  }

  async function api(path, options) {
    const res = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options && options.headers),
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== '/api/admin/login') {
      clearToken();
      showLogin();
      throw new Error('Session expired. Please log in again.');
    }
    if (!res.ok) {
      throw new Error(data.error || 'Something went wrong.');
    }
    return data;
  }

  function showLogin() {
    loginView.hidden = false;
    appView.hidden = true;
  }

  function showApp() {
    loginView.hidden = true;
    appView.hidden = false;
    switchView('overview');
  }

  function switchView(view) {
    navItems.forEach(btn => btn.classList.toggle('active', btn.dataset.view === view));
    panels.forEach(panel => {
      panel.hidden = panel.dataset.panel !== view;
    });
    pageTitle.textContent = PAGE_TITLES[view] || '';
    closeSidebar();

    if (view === 'overview') loadOverview();
    if (view === 'shops') loadShops();
    if (view === 'subscriptions') loadSubscriptions();
    if (view === 'devices') loadDevices({ reset: true });
    if (view === 'brands') loadBrands();
  }

  function openSidebar() {
    sidebar.classList.add('open');
    backdrop.hidden = false;
  }

  function closeSidebar() {
    sidebar.classList.remove('open');
    backdrop.hidden = true;
  }

  hamburgerBtn.addEventListener('click', () => {
    sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
  });
  backdrop.addEventListener('click', closeSidebar);

  navItems.forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  logoutBtn.addEventListener('click', () => {
    clearToken();
    showLogin();
  });

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    loginError.hidden = true;
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    try {
      const data = await api('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(data.token);
      showApp();
    } catch (err) {
      loginError.textContent = err.message;
      loginError.hidden = false;
    }
  });

  function badge(className, text) {
    const span = document.createElement('span');
    span.className = `badge ${className}`;
    span.textContent = text;
    return span;
  }

  function shopCell(name, phone) {
    const wrap = document.createElement('div');
    wrap.className = 'shop-cell';
    const initial = (name || '?').trim().charAt(0).toUpperCase();
    wrap.innerHTML = `
      <div class="shop-avatar">${initial}</div>
      <div class="shop-cell-text">
        <span class="shop-cell-name">${name || '—'}</span>
        <span class="shop-cell-phone">${phone || '—'}</span>
      </div>
    `;
    return wrap;
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
  }

  function formatMoney(n) {
    if (n === null || n === undefined) return '—';
    return `₹${Number(n).toLocaleString('en-IN')}`;
  }

  // ---------- Overview ----------
  async function loadOverview() {
    const grid = document.getElementById('stat-grid');
    try {
      const data = await api('/api/admin/overview');
      const stats = [
        { label: 'Total Shops', value: data.totalShops, view: 'shops', icon: 'shops', color: 'orange' },
        { label: 'Complete Profiles', value: data.completedProfiles, view: 'shops', icon: 'check', color: 'green' },
        { label: 'Active Subscriptions', value: data.activeSubs, view: 'shops', icon: 'bolt', color: 'blue' },
        { label: 'Trial Subscriptions', value: data.trialSubs, view: 'shops', icon: 'clock', color: 'purple' },
        { label: 'Total Devices', value: data.totalDevices, view: 'devices', status: '', icon: 'devices', color: 'orange' },
        {
          label: 'Available Stock',
          value: data.availableDevices,
          view: 'devices',
          status: 'Available',
          icon: 'box',
          color: 'green',
        },
        { label: 'Sold', value: data.soldDevices, view: 'devices', status: 'Sold', icon: 'cart', color: 'purple' },
        { label: 'Brands', value: data.totalBrands, view: 'brands', icon: 'brands', color: 'blue' },
      ];
      grid.innerHTML = '';
      for (const stat of stats) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'stat-card';
        card.innerHTML = `
          <div class="stat-icon ${stat.color}">${iconSvg(stat.icon)}</div>
          <div class="stat-body">
            <div class="stat-value">${stat.value}</div>
            <div class="stat-label">${stat.label}</div>
          </div>
        `;
        card.addEventListener('click', () => {
          if (stat.status !== undefined) {
            devicesStatusFilter.value = stat.status;
          }
          switchView(stat.view);
        });
        grid.appendChild(card);
      }
    } catch (err) {
      grid.innerHTML = `<p class="error">${err.message}</p>`;
    }
  }

  // ---------- Shops ----------
  const shopsSearch = document.getElementById('shops-search');
  const shopsError = document.getElementById('shops-error');
  const shopsGrid = document.getElementById('shops-grid');
  const shopsEmpty = document.getElementById('shops-empty');

  const SUBSCRIPTION_STATUSES = ['none', 'trial', 'active', 'expired'];
  const PLAN_IDS = ['monthly', 'yearly', 'weekly_test'];

  let shopsSearchTimer = null;
  shopsSearch.addEventListener('input', () => {
    clearTimeout(shopsSearchTimer);
    shopsSearchTimer = setTimeout(loadShops, 300);
  });

  function loadShops() {
    const q = shopsSearch.value.trim();
    shopsError.hidden = true;
    api(`/api/admin/shops${q ? `?q=${encodeURIComponent(q)}` : ''}`)
      .then(data => renderShops(data.shops))
      .catch(err => {
        shopsError.textContent = err.message;
        shopsError.hidden = false;
      });
  }

  function renderShops(shops) {
    shopsGrid.innerHTML = '';
    shopsEmpty.hidden = shops.length > 0;

    for (const shop of shops) {
      shopsGrid.appendChild(buildShopCard(shop));
    }
  }

  function field(labelText, control) {
    const wrap = document.createElement('label');
    wrap.className = 'field';
    const label = document.createElement('span');
    label.className = 'field-label';
    label.textContent = labelText;
    wrap.appendChild(label);
    wrap.appendChild(control);
    return wrap;
  }

  function buildShopCard(shop) {
    const card = document.createElement('div');
    card.className = 'shop-card';

    const header = document.createElement('div');
    header.className = 'shop-card-header';
    header.appendChild(shopCell(shop.shopName, shop.phoneNumber));
    header.appendChild(
      badge(shop.profileCompleted ? 'yes' : 'no', shop.profileCompleted ? 'Complete' : 'Incomplete'),
    );
    card.appendChild(header);

    const fields = document.createElement('div');
    fields.className = 'shop-card-fields';
    fields.appendChild(field('Subscription', shopStatusSelect(shop)));
    fields.appendChild(field('Plan', shopPlanSelect(shop)));
    card.appendChild(fields);

    // Brands this shop added for itself (only it sees them in the app).
    const brandsRow = document.createElement('div');
    brandsRow.className = 'shop-card-brands';
    const brandsLabel = document.createElement('span');
    brandsLabel.className = 'field-label';
    const shopBrands = shop.brands || [];
    brandsLabel.textContent = `Brands added by this shop (${shopBrands.length})`;
    brandsRow.appendChild(brandsLabel);
    const brandsList = document.createElement('div');
    brandsList.className = 'shop-brand-tags';
    if (shopBrands.length === 0) {
      const none = document.createElement('span');
      none.className = 'muted';
      none.textContent = 'None';
      brandsList.appendChild(none);
    } else {
      for (const brand of shopBrands) {
        const tag = document.createElement('span');
        tag.className = brand.active ? 'shop-brand-tag' : 'shop-brand-tag inactive';
        tag.textContent = brand.active ? brand.name : `${brand.name} (inactive)`;
        brandsList.appendChild(tag);
      }
    }
    brandsRow.appendChild(brandsList);
    card.appendChild(brandsRow);

    const footer = document.createElement('div');
    footer.className = 'shop-card-footer';
    const toggleRow = document.createElement('div');
    toggleRow.className = 'toggle-row';
    const toggleLabel = document.createElement('span');
    toggleLabel.className = 'field-label';
    toggleLabel.textContent = 'OTP Bypass';
    toggleRow.appendChild(toggleLabel);
    toggleRow.appendChild(shopBypassToggle(shop));
    footer.appendChild(toggleRow);
    const joined = document.createElement('span');
    joined.className = 'shop-card-joined';
    joined.textContent = `Joined ${formatDate(shop.createdAt)}`;
    footer.appendChild(joined);
    card.appendChild(footer);

    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'secondary small shop-view-btn';
    viewBtn.textContent = 'View details';
    viewBtn.addEventListener('click', () => openShopModal(shop));
    card.appendChild(viewBtn);

    return card;
  }

  // ---------- Shop details modal ----------
  function closeShopModal() {
    const existing = document.getElementById('shop-modal');
    if (existing) existing.remove();
    document.removeEventListener('keydown', onShopModalKeydown);
  }

  function onShopModalKeydown(e) {
    if (e.key === 'Escape') closeShopModal();
  }

  async function openShopModal(shop) {
    closeShopModal();
    const overlay = el('div', 'modal-overlay');
    overlay.id = 'shop-modal';
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeShopModal();
    });
    const modal = el('div', 'modal');
    const head = el('div', 'modal-head');
    const titleWrap = el('div');
    titleWrap.appendChild(el('h2', 'modal-title', shop.shopName || 'Shop'));
    titleWrap.appendChild(el('div', 'modal-subtitle', shop.phoneNumber || ''));
    head.appendChild(titleWrap);
    const closeBtn = el('button', 'secondary small', 'Close');
    closeBtn.addEventListener('click', closeShopModal);
    head.appendChild(closeBtn);
    modal.appendChild(head);
    const body = el('div', 'modal-body');
    modal.appendChild(body);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onShopModalKeydown);
    await reloadShopModal(shop.id, body);
  }

  async function reloadShopModal(shopId, body) {
    body.replaceChildren(el('p', 'muted', 'Loading shop details…'));
    try {
      const data = await api(`/api/admin/shops/${encodeURIComponent(shopId)}`);
      body.replaceChildren(renderShopDetails(data, body));
    } catch (err) {
      body.replaceChildren(el('p', 'error', err.message));
    }
  }

  function renderShopDetails(data, body) {
    const wrap = el('div');

    const profile = el('div', 'detail-card');
    profile.appendChild(el('h3', 'detail-card-title', 'Shop profile'));
    profile.appendChild(detailRow('Shop name', data.shopName));
    profile.appendChild(detailRow('Login phone', data.phoneNumber));
    profile.appendChild(detailRow('Contact number', data.contactNumber));
    profile.appendChild(detailRow('GST number', data.gstNumber));
    profile.appendChild(detailRow('Address', data.address));
    profile.appendChild(detailRow('Profile', data.profileCompleted ? 'Complete' : 'Incomplete'));
    profile.appendChild(detailRow('OTP bypass', data.otpBypass ? 'On' : 'Off'));
    profile.appendChild(detailRow('Joined', formatDateTime(data.createdAt)));
    wrap.appendChild(profile);

    const sub = el('div', 'detail-card');
    sub.appendChild(el('h3', 'detail-card-title', 'Subscription'));
    sub.appendChild(detailRow('Status', data.subscription.status));
    sub.appendChild(detailRow('Plan', data.subscription.planId));
    if (data.subscription.trialEndsAt) sub.appendChild(detailRow('Trial ends', formatDateTime(data.subscription.trialEndsAt)));
    if (data.subscription.renewsOn) sub.appendChild(detailRow('Next renewal', formatDateTime(data.subscription.renewsOn)));
    if (data.subscription.expiredOn) sub.appendChild(detailRow('Access until', formatDateTime(data.subscription.expiredOn)));
    if (data.subscription.amount !== null) sub.appendChild(detailRow('Amount per cycle', formatMoney(data.subscription.amount)));
    if (data.subscription.paymentMethod) sub.appendChild(detailRow('Payment method', data.subscription.paymentMethod));
    wrap.appendChild(sub);

    const stock = el('div', 'detail-card');
    stock.appendChild(el('h3', 'detail-card-title', 'Phones'));
    stock.appendChild(detailRow('In stock', data.devices.inStock));
    stock.appendChild(detailRow('Sold', data.devices.sold));
    stock.appendChild(detailRow('Total purchases', data.devices.total));
    wrap.appendChild(stock);

    wrap.appendChild(el('h3', 'detail-section-title', `Brands added by this shop (${data.brands.length})`));
    wrap.appendChild(
      el('p', 'muted small-note', 'Only this shop sees these. An inactive brand can no longer be picked for new purchases; phones already saved under it are not changed.'),
    );
    if (data.brands.length === 0) {
      wrap.appendChild(el('p', 'muted', 'This shop has not added any brands of its own.'));
      return wrap;
    }
    for (const brand of data.brands) {
      const row = el('div', 'detail-card shop-brand-row');
      const info = el('div', 'shop-brand-info');
      const nameLine = el('div', 'shop-brand-name');
      nameLine.appendChild(el('span', null, brand.name));
      nameLine.appendChild(badge(brand.active ? 'active' : 'expired', brand.active ? 'Active' : 'Inactive'));
      info.appendChild(nameLine);
      info.appendChild(
        el('div', 'muted', `${brand.phones} phone${brand.phones === 1 ? '' : 's'} saved · added ${formatDate(brand.addedAt)}`),
      );
      row.appendChild(info);

      const actions = el('div', 'shop-brand-actions');
      const toggle = el('button', 'secondary small', brand.active ? 'Deactivate' : 'Activate');
      toggle.addEventListener('click', async () => {
        toggle.disabled = true;
        try {
          await api(`/api/admin/brands/${encodeURIComponent(brand.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ active: !brand.active }),
          });
          await reloadShopModal(data.id, body);
          loadShops();
        } catch (err) {
          toggle.disabled = false;
          alert(err.message);
        }
      });
      const del = el('button', 'danger small', 'Delete');
      del.addEventListener('click', async () => {
        const note = brand.phones > 0 ? ` Its ${brand.phones} saved phone(s) keep the brand name.` : '';
        if (!confirm(`Delete "${brand.name}" from ${data.shopName || 'this shop'}?${note}`)) return;
        del.disabled = true;
        try {
          await api(`/api/admin/brands/${encodeURIComponent(brand.id)}`, { method: 'DELETE' });
          await reloadShopModal(data.id, body);
          loadShops();
        } catch (err) {
          del.disabled = false;
          alert(err.message);
        }
      });
      actions.appendChild(toggle);
      actions.appendChild(del);
      row.appendChild(actions);
      wrap.appendChild(row);
    }
    return wrap;
  }

  function shopStatusSelect(shop, opts) {
    const select = document.createElement('select');
    for (const status of SUBSCRIPTION_STATUSES) {
      const option = document.createElement('option');
      option.value = status;
      option.textContent = status;
      option.selected = status === shop.subscription.status;
      select.appendChild(option);
    }
    select.addEventListener('change', () =>
      saveShop(shop.id, { subscriptionStatus: select.value }, opts),
    );
    return select;
  }

  function shopPlanSelect(shop, opts) {
    const select = document.createElement('select');
    const noneOption = document.createElement('option');
    noneOption.value = '';
    noneOption.textContent = '—';
    noneOption.selected = !shop.subscription.planId;
    select.appendChild(noneOption);
    for (const plan of PLAN_IDS) {
      const option = document.createElement('option');
      option.value = plan;
      option.textContent = plan;
      option.selected = plan === shop.subscription.planId;
      select.appendChild(option);
    }
    select.addEventListener('change', () =>
      saveShop(shop.id, { subscriptionPlanId: select.value || null }, opts),
    );
    return select;
  }

  function shopBypassToggle(shop) {
    const label = document.createElement('label');
    label.className = 'toggle';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = shop.otpBypass;
    input.addEventListener('change', () => saveShop(shop.id, { otpBypass: input.checked }));
    const track = document.createElement('span');
    track.className = 'toggle-track';
    const thumb = document.createElement('span');
    thumb.className = 'toggle-thumb';
    track.appendChild(thumb);
    label.appendChild(input);
    label.appendChild(track);
    return label;
  }

  async function saveShop(id, patch, opts) {
    const errorEl = (opts && opts.errorEl) || shopsError;
    errorEl.hidden = true;
    try {
      await api(`/api/admin/shops/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      if (opts && opts.onSaved) opts.onSaved();
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    }
  }

  // ---------- Subscriptions ----------
  const subscriptionsSummary = document.getElementById('subscriptions-summary');
  const subscriptionsSearch = document.getElementById('subscriptions-search');
  const subscriptionsStatusFilter = document.getElementById('subscriptions-status-filter');
  const subscriptionsError = document.getElementById('subscriptions-error');
  const subscriptionsGrid = document.getElementById('subscriptions-grid');
  const subscriptionsEmpty = document.getElementById('subscriptions-empty');

  const SUBSCRIPTION_SUMMARY_META = [
    { key: 'active', label: 'Active', icon: 'bolt', color: 'green' },
    { key: 'trial', label: 'Trial', icon: 'clock', color: 'blue' },
    { key: 'expired', label: 'Expired', icon: 'ban', color: 'orange' },
    { key: 'none', label: 'No Plan', icon: 'subscriptions', color: 'purple' },
  ];

  let subscriptionsSearchTimer = null;
  subscriptionsSearch.addEventListener('input', () => {
    clearTimeout(subscriptionsSearchTimer);
    subscriptionsSearchTimer = setTimeout(loadSubscriptions, 300);
  });
  subscriptionsStatusFilter.addEventListener('change', loadSubscriptions);

  function loadSubscriptions() {
    subscriptionsError.hidden = true;
    const params = new URLSearchParams();
    const q = subscriptionsSearch.value.trim();
    if (q) params.set('q', q);
    if (subscriptionsStatusFilter.value) params.set('status', subscriptionsStatusFilter.value);

    api(`/api/admin/subscriptions?${params.toString()}`)
      .then(data => {
        renderSubscriptionsSummary(data.summary);
        renderSubscriptions(data.shops);
      })
      .catch(err => {
        subscriptionsError.textContent = err.message;
        subscriptionsError.hidden = false;
      });
  }

  function renderSubscriptionsSummary(summary) {
    subscriptionsSummary.innerHTML = '';
    for (const meta of SUBSCRIPTION_SUMMARY_META) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'stat-card';
      card.innerHTML = `
        <div class="stat-icon ${meta.color}">${iconSvg(meta.icon)}</div>
        <div class="stat-body">
          <div class="stat-value">${summary[meta.key] || 0}</div>
          <div class="stat-label">${meta.label}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        subscriptionsStatusFilter.value = meta.key;
        loadSubscriptions();
      });
      subscriptionsSummary.appendChild(card);
    }
  }

  function renderSubscriptions(shops) {
    subscriptionsGrid.innerHTML = '';
    subscriptionsEmpty.hidden = shops.length > 0;
    for (const shop of shops) {
      subscriptionsGrid.appendChild(buildSubscriptionCard(shop));
    }
  }

  function buildSubscriptionCard(shop) {
    const card = document.createElement('div');
    card.className = 'shop-card';

    const header = document.createElement('div');
    header.className = 'shop-card-header';
    header.appendChild(shopCell(shop.shopName, shop.phoneNumber));
    const status = shop.subscription.status;
    header.appendChild(badge(status, status.charAt(0).toUpperCase() + status.slice(1)));
    card.appendChild(header);

    const saveOpts = { errorEl: subscriptionsError, onSaved: loadSubscriptions };
    const fields = document.createElement('div');
    fields.className = 'shop-card-fields';
    fields.appendChild(field('Subscription', shopStatusSelect(shop, saveOpts)));
    fields.appendChild(field('Plan', shopPlanSelect(shop, saveOpts)));
    card.appendChild(fields);

    const info = document.createElement('div');
    info.className = 'shop-card-info';
    const renewalLabel = document.createElement('span');
    if (status === 'trial' && shop.subscription.trialEndsAt) {
      renewalLabel.textContent = `Trial ends ${formatDate(shop.subscription.trialEndsAt)}`;
    } else if (status === 'expired' && shop.subscription.expiredOn) {
      renewalLabel.textContent = `Expired ${formatDate(shop.subscription.expiredOn)}`;
    } else if (status === 'active' && shop.subscription.renewsOn) {
      renewalLabel.textContent = `Renews ${formatDate(shop.subscription.renewsOn)}`;
    } else if (status === 'active' && shop.subscription.expiredOn) {
      renewalLabel.textContent = `Cancelled · access until ${formatDate(shop.subscription.expiredOn)}`;
    } else if (status === 'active') {
      renewalLabel.textContent = 'Renews automatically';
    } else if (status === 'trial') {
      renewalLabel.textContent = 'Free trial';
    } else {
      renewalLabel.textContent = 'No active plan';
    }
    const paymentLabel = document.createElement('span');
    // Older shops carry a placeholder payment method from before Razorpay;
    // only show one for shops Razorpay has actually charged.
    const hasPaid = shop.subscription.amount !== null && shop.subscription.amount !== undefined;
    paymentLabel.textContent = hasPaid ? shop.subscription.paymentMethod || '—' : '—';
    info.appendChild(renewalLabel);
    info.appendChild(paymentLabel);
    card.appendChild(info);

    if (status === 'trial' && shop.freeEntries) {
      card.appendChild(freeEntriesProgress(shop.freeEntries.used, shop.freeEntries.limit));
    }

    const footer = document.createElement('div');
    footer.className = 'shop-card-footer';
    const joined = document.createElement('span');
    joined.className = 'shop-card-joined';
    joined.textContent = `Joined ${formatDate(shop.createdAt)}`;
    footer.appendChild(joined);
    const paymentsBtn = document.createElement('button');
    paymentsBtn.className = 'secondary small';
    paymentsBtn.textContent = 'View payments';
    paymentsBtn.addEventListener('click', () => openPaymentsModal(shop));
    footer.appendChild(paymentsBtn);
    card.appendChild(footer);

    return card;
  }

  function freeEntriesProgress(used, limit) {
    const shown = Math.min(used, limit);
    const left = Math.max(0, limit - used);
    const wrap = document.createElement('div');
    wrap.className = 'free-entries';
    const row = document.createElement('div');
    row.className = 'free-entries-row';
    const label = document.createElement('span');
    label.textContent = left === 0 ? 'Free limit reached' : `${left} free ${left === 1 ? 'entry' : 'entries'} left`;
    const count = document.createElement('span');
    count.className = 'free-entries-count';
    count.textContent = `${shown} / ${limit} used`;
    row.appendChild(label);
    row.appendChild(count);
    const track = document.createElement('div');
    track.className = 'free-entries-track';
    const fill = document.createElement('div');
    fill.className = left === 0 ? 'free-entries-fill full' : 'free-entries-fill';
    fill.style.width = `${(shown / limit) * 100}%`;
    track.appendChild(fill);
    wrap.appendChild(row);
    wrap.appendChild(track);
    return wrap;
  }

  // ---------- Payments modal ----------
  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? '—'
      : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function detailRow(label, value) {
    const row = el('div', 'detail-row');
    row.appendChild(el('span', 'detail-label', label));
    row.appendChild(el('span', 'detail-value', value === null || value === undefined || value === '' ? '—' : String(value)));
    return row;
  }

  function closePaymentsModal() {
    const existing = document.getElementById('payments-modal');
    if (existing) existing.remove();
    document.removeEventListener('keydown', onModalKeydown);
  }

  function onModalKeydown(e) {
    if (e.key === 'Escape') closePaymentsModal();
  }

  async function openPaymentsModal(shop) {
    closePaymentsModal();
    const overlay = el('div', 'modal-overlay');
    overlay.id = 'payments-modal';
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closePaymentsModal();
    });
    const modal = el('div', 'modal');
    const head = el('div', 'modal-head');
    const titleWrap = el('div');
    titleWrap.appendChild(el('h2', 'modal-title', `Payments · ${shop.shopName || 'Shop'}`));
    titleWrap.appendChild(el('div', 'modal-subtitle', shop.phoneNumber || ''));
    head.appendChild(titleWrap);
    const closeBtn = el('button', 'secondary small', 'Close');
    closeBtn.addEventListener('click', closePaymentsModal);
    head.appendChild(closeBtn);
    modal.appendChild(head);
    const body = el('div', 'modal-body');
    body.appendChild(el('p', 'muted', 'Loading payment details from Razorpay…'));
    modal.appendChild(body);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onModalKeydown);

    try {
      const data = await api(`/api/admin/shops/${encodeURIComponent(shop.id)}/payments`);
      body.replaceChildren(renderPaymentsBody(data));
    } catch (err) {
      body.replaceChildren(el('p', 'error', err.message));
    }
  }

  function renderPaymentsBody(data) {
    const wrap = el('div');

    const subCard = el('div', 'detail-card');
    subCard.appendChild(el('h3', 'detail-card-title', 'Subscription'));
    const rs = data.razorpaySubscription;
    subCard.appendChild(detailRow('Status in app', data.subscription.status));
    subCard.appendChild(detailRow('Plan', data.subscription.planId));
    subCard.appendChild(detailRow('Amount per cycle', data.subscription.amount === null ? null : formatMoney(data.subscription.amount)));
    if (data.subscription.renewsOn) {
      subCard.appendChild(detailRow('Next renewal', formatDateTime(data.subscription.renewsOn)));
    } else if (data.subscription.expiredOn) {
      subCard.appendChild(detailRow('Access until', formatDateTime(data.subscription.expiredOn)));
    }
    subCard.appendChild(detailRow('Razorpay subscription ID', data.subscription.razorpaySubscriptionId));
    if (rs) {
      subCard.appendChild(detailRow('Status in Razorpay', rs.status));
      subCard.appendChild(detailRow('Razorpay plan ID', rs.planId));
      subCard.appendChild(detailRow('Payment method', rs.paymentMethod));
      subCard.appendChild(detailRow('Cycles paid', `${rs.paidCount ?? 0} of ${rs.totalCount ?? '—'}`));
      subCard.appendChild(detailRow('Current period ends', formatDateTime(rs.currentEnd)));
      subCard.appendChild(detailRow('Mandate ends', formatDateTime(rs.endAt)));
    }
    wrap.appendChild(subCard);

    wrap.appendChild(el('h3', 'detail-section-title', `Transactions (${data.payments.length})`));
    if (data.payments.length === 0) {
      wrap.appendChild(el('p', 'muted', 'No payments recorded for this shop yet.'));
      return wrap;
    }

    for (const p of data.payments) {
      const rp = p.razorpay || {};
      const card = el('div', 'detail-card');
      const top = el('div', 'detail-card-top');
      top.appendChild(el('span', 'detail-amount', formatMoney(p.amount)));
      const ok = (rp.status || p.status) === 'captured' || p.status === 'paid';
      top.appendChild(badge(ok ? 'active' : 'expired', rp.status || p.status || 'unknown'));
      card.appendChild(top);
      card.appendChild(detailRow('Date & time', formatDateTime(p.paidAt)));
      card.appendChild(detailRow('Razorpay payment ID', p.razorpayPaymentId));
      card.appendChild(detailRow('Subscription ID', p.razorpaySubscriptionId));
      card.appendChild(detailRow('Plan', p.planId));
      card.appendChild(detailRow('Method', rp.method || p.method));
      if (rp.vpa) card.appendChild(detailRow('UPI ID', rp.vpa));
      if (rp.card) card.appendChild(detailRow('Card', rp.card));
      if (rp.bank) card.appendChild(detailRow('Bank', rp.bank));
      if (rp.wallet) card.appendChild(detailRow('Wallet', rp.wallet));
      card.appendChild(detailRow('UPI / bank reference (RRN)', rp.bankReference));
      if (rp.upiTransactionId) card.appendChild(detailRow('Razorpay UPI transaction ID', rp.upiTransactionId));
      card.appendChild(detailRow('Customer contact', rp.contact));
      card.appendChild(detailRow('Customer email', rp.email));
      card.appendChild(detailRow('Razorpay fee', rp.fee === null || rp.fee === undefined ? null : formatMoney(rp.fee)));
      card.appendChild(detailRow('GST on fee', rp.tax === null || rp.tax === undefined ? null : formatMoney(rp.tax)));
      if (p.failureReason || rp.errorDescription) {
        card.appendChild(detailRow('Failure reason', p.failureReason || rp.errorDescription));
      }
      if (!p.recorded) {
        card.appendChild(el('p', 'muted small-note', 'Found in Razorpay but not yet recorded in our database.'));
      }
      wrap.appendChild(card);
    }
    return wrap;
  }

  // ---------- Devices ----------
  const devicesSearch = document.getElementById('devices-search');
  const devicesStatusFilter = document.getElementById('devices-status-filter');
  const devicesError = document.getElementById('devices-error');
  const devicesGrid = document.getElementById('devices-grid');
  const devicesEmpty = document.getElementById('devices-empty');
  const devicesLoadMoreBtn = document.getElementById('devices-load-more');

  let devicesCursor = null;

  let devicesSearchTimer = null;
  devicesSearch.addEventListener('input', () => {
    clearTimeout(devicesSearchTimer);
    devicesSearchTimer = setTimeout(() => loadDevices({ reset: true }), 300);
  });
  devicesStatusFilter.addEventListener('change', () => loadDevices({ reset: true }));
  devicesLoadMoreBtn.addEventListener('click', () => loadDevices({ reset: false }));

  function loadDevices({ reset }) {
    if (reset) {
      devicesCursor = null;
      devicesGrid.innerHTML = '';
    }
    devicesError.hidden = true;

    const params = new URLSearchParams();
    const q = devicesSearch.value.trim();
    if (q) params.set('q', q);
    if (devicesStatusFilter.value) params.set('status', devicesStatusFilter.value);
    if (devicesCursor) params.set('cursor', devicesCursor);

    api(`/api/admin/devices?${params.toString()}`)
      .then(data => {
        renderDevices(data.devices, { append: !reset });
        devicesCursor = data.nextCursor;
        devicesLoadMoreBtn.hidden = !devicesCursor;
        devicesEmpty.hidden = devicesGrid.children.length > 0;
      })
      .catch(err => {
        devicesError.textContent = err.message;
        devicesError.hidden = false;
      });
  }

  function renderDevices(devices, { append }) {
    if (!append) {
      devicesGrid.innerHTML = '';
    }
    for (const d of devices) {
      devicesGrid.appendChild(buildDeviceCard(d));
    }
  }

  function moneyField(labelText, value, className) {
    const wrap = document.createElement('div');
    wrap.className = 'money-field';
    const label = document.createElement('span');
    label.className = 'field-label';
    label.textContent = labelText;
    const val = document.createElement('span');
    val.className = `money-value${className ? ` ${className}` : ''}`;
    val.textContent = formatMoney(value);
    wrap.appendChild(label);
    wrap.appendChild(val);
    return wrap;
  }

  function personField(labelText, name, mobile) {
    const wrap = document.createElement('div');
    wrap.className = 'person-field';
    const label = document.createElement('span');
    label.className = 'field-label';
    label.textContent = labelText;
    const val = document.createElement('span');
    val.className = 'person-value';
    val.textContent = name ? `${name} · ${mobile}` : '—';
    wrap.appendChild(label);
    wrap.appendChild(val);
    return wrap;
  }

  function buildDeviceCard(d) {
    const card = document.createElement('div');
    card.className = 'device-card';

    const header = document.createElement('div');
    header.className = 'device-card-header';
    header.appendChild(shopCell(d.shopName, d.shopPhone));
    const badges = document.createElement('div');
    badges.className = 'device-card-badges';
    badges.appendChild(badge(d.status === 'Sold' ? 'sold' : 'available', d.status));
    badges.appendChild(
      badge(d.verification === 'Suspicious' ? 'suspicious' : 'yes', d.verification),
    );
    header.appendChild(badges);
    card.appendChild(header);

    const title = document.createElement('div');
    title.className = 'device-card-title';
    const model = document.createElement('div');
    model.className = 'device-card-model';
    model.textContent = `${d.brand} ${d.model}`;
    const imei = document.createElement('div');
    imei.className = 'device-card-imei';
    imei.textContent = d.imei1 ? `IMEI ${d.imei1}` : 'IMEI not recorded';
    title.appendChild(model);
    title.appendChild(imei);
    card.appendChild(title);

    const money = document.createElement('div');
    money.className = 'device-card-money';
    money.appendChild(moneyField('Purchase', d.purchasePrice));
    money.appendChild(moneyField('Sale', d.salePrice));
    money.appendChild(moneyField('Profit', d.profit, 'profit'));
    card.appendChild(money);

    const people = document.createElement('div');
    people.className = 'device-card-people';
    people.appendChild(personField('Seller', d.sellerName, d.sellerMobile));
    people.appendChild(personField('Buyer', d.buyerName, d.buyerMobile));
    card.appendChild(people);

    const footer = document.createElement('div');
    footer.className = 'device-card-footer';
    const purchased = document.createElement('span');
    purchased.textContent = `Purchased ${formatDate(d.purchasedAt)}`;
    const sold = document.createElement('span');
    sold.textContent = `Sold ${formatDate(d.soldAt)}`;
    footer.appendChild(purchased);
    footer.appendChild(sold);
    card.appendChild(footer);

    return card;
  }

  // ---------- Brands ----------
  const brandForm = document.getElementById('brand-form');
  const brandNameInput = document.getElementById('brand-name-input');
  const brandsError = document.getElementById('brands-error');
  const brandsGrid = document.getElementById('brands-grid');
  const brandsEmpty = document.getElementById('brands-empty');
  const shopBrandsGrid = document.getElementById('shop-brands-grid');
  const shopBrandsEmpty = document.getElementById('shop-brands-empty');

  function loadBrands() {
    brandsError.hidden = true;
    api('/api/admin/brands')
      .then(data => {
        renderBrands(data.brands);
        renderShopBrands(data.shopBrands || []);
      })
      .catch(err => {
        brandsError.textContent = err.message;
        brandsError.hidden = false;
      });
  }

  function renderBrands(brands) {
    brandsGrid.innerHTML = '';
    brandsEmpty.hidden = brands.length > 0;
    for (const brand of brands) {
      const chip = document.createElement('div');
      chip.className = 'chip';
      const nameSpan = document.createElement('span');
      nameSpan.textContent = brand.name;
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'icon-btn';
      deleteBtn.textContent = 'Delete';
      deleteBtn.addEventListener('click', () => deleteBrand(brand.id));
      chip.appendChild(nameSpan);
      chip.appendChild(deleteBtn);
      brandsGrid.appendChild(chip);
    }
  }

  // Read-only: each shop manages its own brands in the app.
  function renderShopBrands(items) {
    shopBrandsGrid.innerHTML = '';
    shopBrandsEmpty.hidden = items.length > 0;
    for (const item of items) {
      const chip = document.createElement('div');
      chip.className = item.active === false ? 'chip chip-shop inactive' : 'chip chip-shop';
      const nameSpan = document.createElement('span');
      nameSpan.textContent = item.name;
      const shopSpan = document.createElement('span');
      shopSpan.className = 'chip-shop-name';
      shopSpan.textContent = `${item.shopName || item.phoneNumber}${item.active === false ? ' · inactive' : ''}`;
      chip.appendChild(nameSpan);
      chip.appendChild(shopSpan);
      shopBrandsGrid.appendChild(chip);
    }
  }

  brandForm.addEventListener('submit', async event => {
    event.preventDefault();
    brandsError.hidden = true;
    const name = brandNameInput.value.trim();
    if (!name) return;
    try {
      await api('/api/admin/brands', { method: 'POST', body: JSON.stringify({ name }) });
      brandNameInput.value = '';
      loadBrands();
    } catch (err) {
      brandsError.textContent = err.message;
      brandsError.hidden = false;
    }
  });

  async function deleteBrand(id) {
    brandsError.hidden = true;
    try {
      await api(`/api/admin/brands/${id}`, { method: 'DELETE' });
      loadBrands();
    } catch (err) {
      brandsError.textContent = err.message;
      brandsError.hidden = false;
    }
  }

  // ---------- Boot ----------
  if (getToken()) {
    showApp();
  } else {
    showLogin();
  }
})();
