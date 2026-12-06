/**
 * Abu Haami Artisanal Parfumerie - Official Native Shopify Theme Scripts
 * Handles AJAX Cart Drawer, Navigation Drawer, Search Modal, Buy Now, and PDP Variant Switching
 */

document.addEventListener('DOMContentLoaded', () => {
  initDrawersAndModals();
  initCartActions();
  initProductGallery();
  initVariantSelection();
  initKwikPassTrigger();
});

function initKwikPassTrigger() {
  const loginTriggers = document.querySelectorAll('.kp-login-trigger');
  loginTriggers.forEach(el => {
    el.addEventListener('click', (e) => {
      if (window.KP_LOGIN_SDK_INSTANCE && typeof window.KP_LOGIN_SDK_INSTANCE.handleKpLogin === 'function') {
        e.preventDefault();
        window.KP_LOGIN_SDK_INSTANCE.handleKpLogin();
      }
    });
  });
}

// Reset button states when returning via browser Back button (bfcache)
window.addEventListener('pageshow', () => {
  document.querySelectorAll('[data-action^="buy-now"], [data-action="add-to-cart"]').forEach(btn => {
    if (btn.dataset.originalHtml) {
      btn.innerHTML = btn.dataset.originalHtml;
    }
    btn.style.opacity = '';
    btn.disabled = false;
  });
});

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ==========================================================================
   1. UNIFIED DRAWERS & MODALS (Menu Drawer, Cart Drawer, Search Modal)
   ========================================================================== */
function initDrawersAndModals() {
  const menuDrawer = document.getElementById('MenuDrawer');
  const cartDrawer = document.getElementById('CartDrawer');
  const searchModal = document.getElementById('SearchModal');
  const searchInput = document.getElementById('SearchInput');
  const backdrop = document.getElementById('DrawerBackdrop');

  function closeAllOverlays() {
    if (menuDrawer) {
      menuDrawer.classList.remove('active');
      menuDrawer.setAttribute('aria-hidden', 'true');
    }
    if (cartDrawer) {
      cartDrawer.classList.remove('active');
      cartDrawer.setAttribute('aria-hidden', 'true');
    }
    if (searchModal) {
      searchModal.classList.remove('active');
      searchModal.setAttribute('aria-hidden', 'true');
    }
    if (backdrop) {
      backdrop.classList.remove('active');
    }
    const reviewModal = document.getElementById('PdpReviewModal');
    if (reviewModal) {
      reviewModal.classList.remove('open');
    }
    const homeReviewModal = document.getElementById('HomeReviewModal');
    if (homeReviewModal) {
      homeReviewModal.classList.remove('open');
    }
    document.body.style.overflow = '';
  }

  function openMenu() {
    closeAllOverlays();
    if (!menuDrawer || !backdrop) return;
    backdrop.classList.add('active');
    menuDrawer.classList.add('active');
    menuDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function openCart() {
    closeAllOverlays();
    if (!cartDrawer || !backdrop) return;
    fetchCartAndRender();
    backdrop.classList.add('active');
    cartDrawer.classList.add('active');
    cartDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function openSearch() {
    closeAllOverlays();
    if (!searchModal) return;
    searchModal.classList.add('active');
    searchModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      if (searchInput) searchInput.focus();
    }, 100);
  }

  window.openAbuHaamiCart = openCart;
  window.closeAbuHaamiOverlays = closeAllOverlays;

  document.querySelectorAll('[data-action="open-menu"]').forEach(btn => btn.addEventListener('click', openMenu));
  document.querySelectorAll('[data-action="close-menu"]').forEach(btn => btn.addEventListener('click', closeAllOverlays));

  document.querySelectorAll('[data-action="open-cart"]').forEach(btn => btn.addEventListener('click', openCart));
  document.querySelectorAll('[data-action="close-cart"]').forEach(btn => btn.addEventListener('click', closeAllOverlays));

  document.querySelectorAll('[data-action="open-search"]').forEach(btn => btn.addEventListener('click', openSearch));
  document.querySelectorAll('[data-action="close-search"]').forEach(btn => btn.addEventListener('click', closeAllOverlays));

  if (backdrop) {
    backdrop.addEventListener('click', closeAllOverlays);
  }

  if (searchModal) {
    searchModal.addEventListener('click', (e) => {
      if (e.target === searchModal) {
        closeAllOverlays();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllOverlays();
    }
  });
}

/* ==========================================================================
   2. NATIVE AJAX CART & 1-CLICK BUY NOW ACTIONS
   ========================================================================== */
function getSelectedVariantAndQty(btn) {
  const variantId =
    btn?.getAttribute('data-variant-id') ||
    document.getElementById('SelectedVariantId')?.value ||
    document.querySelector('input[name="id"]')?.value;

  const qtyRaw =
    document.getElementById('PdpQtyInput')?.value ||
    document.querySelector('input[name="quantity"]')?.value ||
    document.getElementById('StickyQtyDisplay')?.innerText ||
    '1';

  const quantity = Math.max(1, Math.min(99, parseInt(qtyRaw, 10) || 1));
  return { variantId, quantity };
}

function initCartActions() {
  // Intercept Standard Add To Cart Forms
  document.querySelectorAll('form[action$="/cart/add"]').forEach(form => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('[type="submit"]');
      const originalHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Adding to Cart...</span>';
      }

      try {
        const formData = new FormData(form);
        const res = await fetch('/cart/add.js', {
          method: 'POST',
          body: formData,
          headers: { 'Accept': 'application/json' }
        });

        if (res.ok) {
          await fetchCartAndRender();
          notifyCartUpdated();
          if (typeof window.openAbuHaamiCart === 'function') {
            window.openAbuHaamiCart();
          }
        } else {
          const err = await res.json().catch(() => ({}));
          alert(err.description || err.message || 'Could not add item to your bag.');
        }
      } catch (err) {
        console.error('Add to cart error:', err);
        alert('Network error while adding to bag. Please try again.');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalHtml;
        }
      }
    });
  });

  // Intercept Add to Cart buttons
  document.querySelectorAll('[data-action="add-to-cart"]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const { variantId, quantity } = getSelectedVariantAndQty(btn);
      if (!variantId) return;

      if (!btn.dataset.originalHtml) {
        btn.dataset.originalHtml = btn.innerHTML;
      }
      btn.innerHTML = '<span>Adding...</span>';
      btn.disabled = true;

      try {
        const res = await fetch('/cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ id: Number(variantId), quantity })
        });
        if (res.ok) {
          await fetchCartAndRender();
          notifyCartUpdated();
          if (typeof window.openAbuHaamiCart === 'function') {
            window.openAbuHaamiCart();
          }
        } else {
          const err = await res.json().catch(() => ({}));
          alert(err.description || err.message || 'Could not add item to your bag.');
        }
      } catch (err) {
        console.error('Quick Add to Cart error:', err);
        alert('Unable to add item right now. Please try again.');
      } finally {
        btn.innerHTML = btn.dataset.originalHtml;
        btn.disabled = false;
      }
    });
  });

  // Intercept 1-Click Buy Now buttons
  document.querySelectorAll('[data-action^="buy-now"]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const { variantId, quantity } = getSelectedVariantAndQty(btn);
      if (!variantId) return;

      if (!btn.dataset.originalHtml) {
        btn.dataset.originalHtml = btn.innerHTML;
      }
      btn.innerHTML = '<span>Opening Checkout...</span>';
      btn.style.opacity = '0.85';
      btn.disabled = true;

      try {
        const res = await fetch('/cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ id: Number(variantId), quantity })
        });

        if (res.ok) {
          notifyCartUpdated();
          triggerGoKwikOrCheckout();
          fetchCartAndRender();
          setTimeout(() => {
            btn.innerHTML = btn.dataset.originalHtml;
            btn.style.opacity = '';
            btn.disabled = false;
          }, 2500);
        } else {
          const err = await res.json().catch(() => ({}));
          alert(err.description || err.message || 'This item could not be added for checkout.');
          btn.innerHTML = btn.dataset.originalHtml;
          btn.style.opacity = '';
          btn.disabled = false;
        }
      } catch (err) {
        window.location.href = `/cart/${variantId}:${quantity}`;
      }
    });
  });
}

function notifyCartUpdated() {
  document.dispatchEvent(new CustomEvent('cart:updated'));
  document.dispatchEvent(new CustomEvent('cart:refresh'));
}

function triggerGoKwikOrCheckout() {
  // 1. Prefer GoKwik global SDK trigger if exposed
  if (window.goKwik && typeof window.goKwik.triggerCheckout === 'function') {
    window.goKwik.triggerCheckout();
    return;
  }
  if (window.gokwikSdk && typeof window.gokwikSdk.initCheckout === 'function') {
    window.gokwikSdk.initCheckout();
    return;
  }

  // 2. Prefer GoKwik-injected checkout button inside Cart Drawer Footer or page
  const injectedGokwikBtn = document.querySelector(
    '#CartDrawerFooter [id*="gokwik"], #CartDrawerFooter [class*="gkc"], #CartDrawerFooter .gokwik-checkout:not(#CartDrawerCheckoutBtn), #ProductForm [id*="gokwik"], #ProductForm [class*="gkc"]'
  );
  if (injectedGokwikBtn) {
    injectedGokwikBtn.click();
    return;
  }

  // 3. Trigger Cart Drawer's standard button[name="checkout"].gokwik-checkout
  // (Opens GoKwik if bound, otherwise submits POST /cart -> Shopify /checkout)
  const cartCheckoutBtn = document.getElementById('CartDrawerCheckoutBtn');
  if (cartCheckoutBtn) {
    cartCheckoutBtn.click();
    return;
  }

  window.location.href = '/checkout';
}

// Fetch and render items in Cart Drawer
async function fetchCartAndRender() {
  try {
    const res = await fetch('/cart.js', { headers: { 'Accept': 'application/json' } });
    if (!res.ok) return;
    const cart = await res.json();

    // Update cart badge counts
    document.querySelectorAll('.cart-count-badge').forEach(badge => {
      badge.innerText = cart.item_count;
    });

    const itemsContainer = document.getElementById('CartDrawerItems');
    const subtotalEl = document.getElementById('CartDrawerSubtotal');
    const emptyStateEl = document.getElementById('CartDrawerEmpty');
    const footerEl = document.getElementById('CartDrawerFooter');
    const shippingBarEl = document.getElementById('CartShippingBar');
    const shippingTextEl = document.getElementById('CartShippingText');
    const shippingFillEl = document.getElementById('CartShippingFill');
    const upsellSectionEl = document.getElementById('CartUpsellSection');

    if (!itemsContainer) return;

    if (cart.item_count === 0) {
      itemsContainer.innerHTML = '';
      if (emptyStateEl) emptyStateEl.style.display = 'block';
      if (footerEl) footerEl.style.display = 'none';
      if (shippingBarEl) shippingBarEl.style.display = 'none';
      if (upsellSectionEl) upsellSectionEl.style.display = 'none';
      return;
    }

    if (emptyStateEl) emptyStateEl.style.display = 'none';
    if (footerEl) footerEl.style.display = 'block';

    // Update Live Free Shipping Milestone Progress Bar (₹999 threshold = 99900 cents)
    if (shippingBarEl && shippingTextEl && shippingFillEl) {
      const thresholdCents = 99900;
      const pct = Math.min(100, Math.round((cart.total_price / thresholdCents) * 100));
      const remaining = Math.max(0, thresholdCents - cart.total_price);
      shippingBarEl.style.display = 'block';
      shippingFillEl.style.width = pct + '%';
      if (remaining === 0) {
        shippingTextEl.innerHTML = '<strong>Unlocked:</strong> Free Insured Shipping across India';
        shippingBarEl.classList.add('unlocked');
      } else {
        shippingTextEl.innerHTML = `Add <strong>${formatMoney(remaining)}</strong> more for <strong>Free Insured Shipping</strong>`;
        shippingBarEl.classList.remove('unlocked');
      }
    }

    if (subtotalEl) {
      subtotalEl.innerText = formatMoney(cart.total_price);
    }

    itemsContainer.innerHTML = cart.items.map((item, index) => {
      const itemImg = (item.featured_image && item.featured_image.url) || item.image || '';
      const safeTitle = escapeHtml(item.product_title || item.title || 'Artisanal Attar');
      const safeVariant =
        item.variant_title && item.variant_title !== 'Default Title'
          ? `<p style="margin:1px 0 0; font-size:0.7rem; color:#735A42;">${escapeHtml(item.variant_title)}</p>`
          : '';
      const imgHtml = itemImg
        ? `<img src="${escapeHtml(itemImg)}" alt="${safeTitle}" style="width:100%; height:100%; object-fit:cover;" />`
        : `<div style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:#8A5F1A; font-size:18px;">&#10022;</div>`;

      return `
      <div class="cart-item-row" style="display:flex; gap:0.85rem; padding:0.85rem 0; border-bottom:1px solid #EFE6D5; align-items:center;">
        <div style="width:62px; height:62px; border-radius:4px; overflow:hidden; background:#FAF6EE; border:1px solid #E5D9C3; flex-shrink:0;">
          ${imgHtml}
        </div>
        <div style="flex:1; min-width:0;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
            <h4 style="margin:0; font-family:'Playfair Display',Georgia,serif; font-size:0.9rem; font-weight:600; color:#1E140B; line-height:1.25;">
              ${safeTitle}
            </h4>
            <span style="font-size:0.85rem; font-weight:800; color:#1E140B; white-space:nowrap; font-variant-numeric:tabular-nums;">
              ${formatMoney(item.final_line_price)}
            </span>
          </div>
          ${safeVariant}
          <p style="margin:2px 0 0; font-size:0.72rem; color:#8A5F1A; font-weight:600; font-variant-numeric:tabular-nums;">
            ${formatMoney(item.final_price)} each
          </p>
          <div style="display:flex; align-items:center; gap:0.5rem; margin-top:0.45rem;">
            <div style="display:inline-flex; align-items:center; border:1px solid #DFCBA0; border-radius:3px; background:#FFF;">
              <button type="button" onclick="updateCartQuantity(${index + 1}, ${item.quantity - 1})" aria-label="Decrease quantity" style="border:none; background:none; width:24px; height:24px; cursor:pointer; font-size:13px; font-weight:700; color:#1E140B;">-</button>
              <span style="font-size:12px; font-weight:700; min-width:18px; text-align:center;">${item.quantity}</span>
              <button type="button" onclick="updateCartQuantity(${index + 1}, ${item.quantity + 1})" aria-label="Increase quantity" style="border:none; background:none; width:24px; height:24px; cursor:pointer; font-size:13px; font-weight:700; color:#1E140B;">+</button>
            </div>
            <button type="button" onclick="updateCartQuantity(${index + 1}, 0)" style="margin-left:auto; background:none; border:none; color:#8B261D; font-size:11px; font-weight:600; cursor:pointer; text-decoration:underline;">Remove</button>
          </div>
        </div>
      </div>
    `;
    }).join('');

    // Filter upsell cards so products already in cart stay hidden (show up to 3)
    if (upsellSectionEl) {
      const inCartProductIds = new Set(cart.items.map(i => String(i.product_id)));
      let shownUpsells = 0;
      upsellSectionEl.querySelectorAll('.cart-upsell-card').forEach(card => {
        const pid = card.getAttribute('data-product-id');
        if (!inCartProductIds.has(pid) && shownUpsells < 3) {
          card.style.display = 'flex';
          shownUpsells++;
        } else {
          card.style.display = 'none';
        }
      });
      upsellSectionEl.style.display = shownUpsells > 0 ? 'block' : 'none';
    }
  } catch (err) {
    console.error('Cart render error:', err);
  }
}

// 1-Click Add Upsell Product directly inside Cart Drawer
window.addUpsellToCart = async function(variantId, btnEl) {
  if (!variantId) return;
  const origText = btnEl ? btnEl.innerText : '+ Add';
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.innerText = 'Adding...';
  }
  try {
    const res = await fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ id: Number(variantId), quantity: 1 })
    });
    if (res.ok) {
      await fetchCartAndRender();
      notifyCartUpdated();
    } else {
      const err = await res.json().catch(() => ({}));
      alert(err.description || 'Could not add product.');
    }
  } catch (err) {
    console.error('Upsell add error:', err);
  } finally {
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.innerText = origText;
    }
  }
};

// Update quantity helper
window.updateCartQuantity = async function(line, quantity) {
  try {
    const res = await fetch('/cart/change.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ line, quantity: Math.max(0, quantity) })
    });
    if (res.ok) {
      fetchCartAndRender();
    }
  } catch (err) {
    console.error('Cart change error:', err);
  }
};

function formatMoney(cents) {
  return '₹' + (cents / 100).toLocaleString('en-IN');
}

/* ==========================================================================
   3. PRODUCT GALLERY THUMBNAILS & SWIPING (Fallback if carousel markup used)
   ========================================================================== */
function initProductGallery() {
  const slides = document.querySelectorAll('.carousel-slide-item');
  const thumbs = document.querySelectorAll('.product-thumb-item');

  if (!slides.length || !thumbs.length) return;

  window.selectProductSlide = function(index) {
    slides.forEach((s, idx) => s.classList.toggle('active', idx === index));
    thumbs.forEach((t, idx) => t.classList.toggle('active', idx === index));
  };
}

/* ==========================================================================
   4. PDP VARIANT SELECTION
   ========================================================================== */
function initVariantSelection() {
  const variantSelect = document.getElementById('ProductVariantSelect');
  if (!variantSelect) return;

  variantSelect.addEventListener('change', () => {
    const selectedOption = variantSelect.options[variantSelect.selectedIndex];
    const price = selectedOption.getAttribute('data-price');
    const comparePrice = selectedOption.getAttribute('data-compare-price');
    const available = selectedOption.getAttribute('data-available') === 'true';

    const priceEl = document.getElementById('ProductPrice');
    const compareEl = document.getElementById('ProductComparePrice');
    const addBtn = document.getElementById('AddToCartBtn');
    const buyNowBtns = document.querySelectorAll('[data-action^="buy-now"]');
    const addCartBtns = document.querySelectorAll('[data-action="add-to-cart"]');
    const hiddenId = document.getElementById('SelectedVariantId');

    if (priceEl && price) priceEl.innerText = price;
    if (compareEl && comparePrice) compareEl.innerText = 'MRP ' + comparePrice;
    if (hiddenId) hiddenId.value = selectedOption.value;

    addCartBtns.forEach(btn => {
      btn.disabled = !available;
      btn.setAttribute('data-variant-id', selectedOption.value);
    });

    if (addBtn) {
      addBtn.innerHTML = available ? '<span>ADD TO CART</span>' : '<span>SOLD OUT</span>';
    }

    buyNowBtns.forEach(btn => {
      btn.disabled = !available;
      btn.setAttribute('data-variant-id', selectedOption.value);
    });
  });
}
