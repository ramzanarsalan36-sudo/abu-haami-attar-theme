/**
 * Abu Haami Artisanal Parfumerie - Official Native Shopify Theme Scripts
 * Handles AJAX Cart Drawer, Navigation Drawer, Search Modal, and PDP Variant Switching
 */

document.addEventListener('DOMContentLoaded', () => {
  initMenuDrawer();
  initSearchModal();
  initCartDrawer();
  initProductGallery();
  initVariantSelection();
});

/* ==========================================================================
   1. MENU DRAWER (Mobile & Desktop)
   ========================================================================== */
function initMenuDrawer() {
  const menuButtons = document.querySelectorAll('[data-action="open-menu"]');
  const closeButtons = document.querySelectorAll('[data-action="close-menu"]');
  const drawer = document.getElementById('MenuDrawer');
  const backdrop = document.getElementById('DrawerBackdrop');

  if (!drawer || !backdrop) return;

  function openMenu() {
    backdrop.classList.add('active');
    drawer.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    backdrop.classList.remove('active');
    drawer.classList.remove('active');
    document.body.style.overflow = '';
  }

  menuButtons.forEach(btn => btn.addEventListener('click', openMenu));
  closeButtons.forEach(btn => btn.addEventListener('click', closeMenu));
  backdrop.addEventListener('click', closeMenu);
}

/* ==========================================================================
   2. SEARCH MODAL
   ========================================================================== */
function initSearchModal() {
  const searchButtons = document.querySelectorAll('[data-action="open-search"]');
  const closeButtons = document.querySelectorAll('[data-action="close-search"]');
  const modal = document.getElementById('SearchModal');
  const input = document.getElementById('SearchInput');

  if (!modal) return;

  function openSearch() {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      if (input) input.focus();
    }, 100);
  }

  function closeSearch() {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }

  searchButtons.forEach(btn => btn.addEventListener('click', openSearch));
  closeButtons.forEach(btn => btn.addEventListener('click', closeSearch));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      closeSearch();
    }
  });
}

/* ==========================================================================
   3. NATIVE AJAX CART DRAWER
   ========================================================================== */
function initCartDrawer() {
  const cartButtons = document.querySelectorAll('[data-action="open-cart"]');
  const closeButtons = document.querySelectorAll('[data-action="close-cart"]');
  const drawer = document.getElementById('CartDrawer');
  const backdrop = document.getElementById('DrawerBackdrop');

  if (!drawer || !backdrop) return;

  function openCart() {
    fetchCartAndRender();
    backdrop.classList.add('active');
    drawer.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    backdrop.classList.remove('active');
    drawer.classList.remove('active');
    document.body.style.overflow = '';
  }

  cartButtons.forEach(btn => btn.addEventListener('click', openCart));
  closeButtons.forEach(btn => btn.addEventListener('click', closeCart));

  // Intercept Add To Cart Forms
  document.querySelectorAll('form[action$="/cart/add"]').forEach(form => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('[type="submit"]');
      const originalText = submitBtn ? submitBtn.innerText : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = 'Adding to Bag...';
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
          openCart();
        } else {
          const err = await res.json();
          alert(err.description || 'Could not add to bag.');
        }
      } catch (err) {
        console.error('Add to cart error:', err);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerText = originalText;
        }
      }
    });
  });

  // Intercept Quick Add to Cart buttons
  document.querySelectorAll('[data-action="add-to-cart"]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const variantId = btn.getAttribute('data-variant-id') || document.querySelector('input[name="id"]')?.value;
      const quantity = document.querySelector('input[name="quantity"]')?.value || 1;

      if (!variantId) return;

      const originalHtml = btn.innerHTML;
      btn.innerHTML = '<span>Adding...</span>';
      btn.disabled = true;

      try {
        const res = await fetch('/cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ id: variantId, quantity: parseInt(quantity) || 1 })
        });
        if (res.ok) {
          await fetchCartAndRender();
          openCart();
        }
      } catch (err) {
        console.error('Quick Add to Cart error:', err);
      } finally {
        btn.innerHTML = originalHtml;
        btn.disabled = false;
      }
    });
  });

  // Intercept 1-Click Buy Now buttons (Buy COD & Buy Online)
  document.querySelectorAll('[data-action^="buy-now"]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const variantId = btn.getAttribute('data-variant-id') || document.querySelector('input[name="id"]')?.value;
      const quantity = document.querySelector('input[name="quantity"]')?.value || document.getElementById('StickyQtyDisplay')?.innerText || 1;

      if (!variantId) return;

      const originalHtml = btn.innerHTML;
      btn.innerHTML = '<span>Connecting...</span>';
      btn.style.opacity = '0.75';
      btn.disabled = true;

      try {
        await fetch('/cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ id: variantId, quantity: parseInt(quantity) || 1 })
        });
        window.location.href = '/checkout';
      } catch (err) {
        window.location.href = `/cart/${variantId}:${quantity}`;
      } finally {
        setTimeout(() => {
          btn.innerHTML = originalHtml;
          btn.style.opacity = '1';
          btn.disabled = false;
        }, 4000);
      }
    });
  });
}

// Fetch and render items in Cart Drawer
async function fetchCartAndRender() {
  try {
    const res = await fetch('/cart.js');
    const cart = await res.json();

    // Update cart badge counts
    document.querySelectorAll('.cart-count-badge').forEach(badge => {
      badge.innerText = cart.item_count;
    });

    const itemsContainer = document.getElementById('CartDrawerItems');
    const subtotalEl = document.getElementById('CartDrawerSubtotal');
    const emptyStateEl = document.getElementById('CartDrawerEmpty');
    const footerEl = document.getElementById('CartDrawerFooter');

    if (!itemsContainer) return;

    if (cart.item_count === 0) {
      itemsContainer.innerHTML = '';
      if (emptyStateEl) emptyStateEl.style.display = 'block';
      if (footerEl) footerEl.style.display = 'none';
      return;
    }

    if (emptyStateEl) emptyStateEl.style.display = 'none';
    if (footerEl) footerEl.style.display = 'block';

    if (subtotalEl) {
      subtotalEl.innerText = formatMoney(cart.total_price);
    }

    itemsContainer.innerHTML = cart.items.map((item, index) => {
      const itemImg = (item.featured_image && item.featured_image.url) || item.image || '';
      return `
      <div class="cart-item-row" style="display:flex; gap:0.75rem; padding:0.75rem 0; border-bottom:1px solid #E8DDCA; align-items:center;">
        <div style="width:56px; height:56px; border-radius:0.75rem; overflow:hidden; background:#FFF; border:1px solid #E8DDCA; flex-shrink:0;">
          <img src="${itemImg}" alt="${item.title || item.product_title}" style="width:100%; height:100%; object-fit:contain;" />
        </div>
        <div style="flex:1; min-width:0;">
          <h4 style="margin:0; font-size:0.8125rem; font-weight:700; color:#2C1D0E; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            ${item.product_title}
          </h4>
          <p style="margin:2px 0 0; font-size:0.75rem; color:#7A5B1C; font-weight:700;">
            ${formatMoney(item.final_price)} × ${item.quantity}
          </p>
          <div style="display:flex; align-items:center; gap:0.5rem; margin-top:0.375rem;">
            <button onclick="updateCartQuantity(${index + 1}, ${item.quantity - 1})" style="border:1px solid #DFCBA0; background:#FFF; border-radius:4px; width:22px; height:22px; cursor:pointer; font-size:12px;">-</button>
            <span style="font-size:12px; font-weight:700;">${item.quantity}</span>
            <button onclick="updateCartQuantity(${index + 1}, ${item.quantity + 1})" style="border:1px solid #DFCBA0; background:#FFF; border-radius:4px; width:22px; height:22px; cursor:pointer; font-size:12px;">+</button>
            <button onclick="updateCartQuantity(${index + 1}, 0)" style="margin-left:auto; background:none; border:none; color:#991B1B; font-size:11px; cursor:pointer; text-decoration:underline;">Remove</button>
          </div>
        </div>
      </div>
    `;
    }).join('');

  } catch (err) {
    console.error('Cart render error:', err);
  }
}

// Update quantity helper
window.updateCartQuantity = async function(line, quantity) {
  try {
    await fetch('/cart/change.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ line, quantity })
    });
    fetchCartAndRender();
  } catch (err) {
    console.error('Cart change error:', err);
  }
};

function formatMoney(cents) {
  return '₹' + (cents / 100).toLocaleString('en-IN');
}

/* ==========================================================================
   4. PRODUCT GALLERY THUMBNAILS & SWIPING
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
   5. PDP VARIANT SELECTION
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
    const submitBtn = document.getElementById('AddToCartBtn');
    const buyNowBtns = document.querySelectorAll('[data-action^="buy-now"]');
    const hiddenId = document.getElementById('SelectedVariantId');
    const codPriceEl = document.getElementById('CodPriceText');
    const onlinePriceEl = document.getElementById('OnlinePriceText');
    const stickyCodPriceEl = document.getElementById('StickyCodPrice');
    const stickyOnlinePriceEl = document.getElementById('StickyOnlinePrice');

    if (priceEl && price) priceEl.innerText = price;
    if (compareEl && comparePrice) compareEl.innerText = comparePrice;
    if (hiddenId) hiddenId.value = selectedOption.value;

    if (price) {
      if (codPriceEl) codPriceEl.innerText = price;
      if (stickyCodPriceEl) stickyCodPriceEl.innerText = price;

      const numMatch = price.replace(/[^0-9.]/g, '');
      if (numMatch) {
        const numVal = parseFloat(numMatch);
        const discVal = Math.round(numVal * 0.95);
        const onlineFormatted = '₹' + discVal.toLocaleString('en-IN');
        if (onlinePriceEl) onlinePriceEl.innerText = onlineFormatted;
        if (stickyOnlinePriceEl) stickyOnlinePriceEl.innerText = onlineFormatted;
      }
    }

    if (submitBtn) {
      if (available) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span>Add to Bag &bull; Free Air Delivery</span>';
      } else {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Sold Out</span>';
      }
    }

    buyNowBtns.forEach(btn => {
      btn.disabled = !available;
      btn.setAttribute('data-variant-id', selectedOption.value);
    });
  });
}
