// Main Application JavaScript for Capulong Farms
document.addEventListener("DOMContentLoaded", function() {
  // Set WhatsApp number globally for cart.js
  window.WHATSAPP_NUMBER = document.querySelector('meta[name="whatsapp-number"]')?.content || '966542761620';
  // Same route as the WhatsApp number: a static .js file cannot read
  // hugo.toml, so baseof.html puts the value in a meta tag. The literal is
  // kept only as a fallback for a cached page served without the tag.
  window.MESSENGER_ID = document.querySelector('meta[name="messenger-id"]')?.content || '61582708015159';
  
  updateCartCount();
  addMobileEventListeners();
  initializeTabs();
  attachFloatingContactHandlers();
  initializeDealOfTheDay();
  initializeSearch();
});

// Tab functionality
function initializeTabs() {
  const tabs = document.querySelectorAll(".tab-button");
  const contents = document.querySelectorAll(".tab-content");

  tabs.forEach(tab => {
    tab.addEventListener("click", (e) => {
      e.preventDefault();
      
      // Check if this tab has an external link
      if (tab.dataset.externalLink) {
        window.open(tab.dataset.externalLink, '_blank');
        return;
      }
      
      // Regular tab functionality
      tabs.forEach(t => t.classList.remove("active"));
      contents.forEach(c => c.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(tab.dataset.tab).classList.add("active");
    });
  });
}

// Contact button behavior: build message from cart or fallback message
function getContactMessage() {
  const cart = getCart();
  if (!cart || cart.length === 0) {
    return 'Hi, I browsed your products and I am interested to purchase. Kindly return my message for more details?';
  }

  let message = 'I would like to order the following items:\n\n';
  let total = 0;
  cart.forEach(item => {
    const originalPrice = parseFloat(String(item.price).replace(/[^0-9.-]+/g, '')) || 0;
    const discount = item.discount || 0;
    const discountedPrice = discount === 100 ? 0 : originalPrice * (100 - discount) / 100;
    const itemTotal = discountedPrice * item.quantity;
    
    let priceDisplay = item.price;
    if (discount > 0) {
      if (discount === 100) {
        priceDisplay = `${item.price} (FREE!)`;
      } else {
        priceDisplay = `${item.price} (${discount}% off = ₱${discountedPrice.toFixed(2)})`;
      }
    }
    
    message += `• ${item.name} (${priceDisplay}) x ${item.quantity}\n`;
    total += itemTotal;
  });
  message += `\nTotal: ₱${total.toFixed(2)}\n\nPlease confirm availability and delivery.`;
  return message;
}

// Attach click handlers to floating/contact anchors (whatsapp & messenger)
function attachFloatingContactHandlers() {
  const whatsappNumber = window.WHATSAPP_NUMBER || '966542761620';
  const messengerId = window.MESSENGER_ID;

  const selectors = [
    'a[href*="wa.me"]',
    'a[href*="api.whatsapp.com"]',
    'a[href*="m.me"]',
    'a[href*="facebook.com/messages"]',
    'a.floating-whatsapp',
    'a.floating-messenger',
    'a.whatsapp-float',
    'a.messenger-float',
    'a.whatsapp',
    'a.messenger',
    'a.whatsapp-contact-link',
    'a.messenger-contact-link',
    'a.contact-float'
  ].join(',');

  const anchors = document.querySelectorAll(selectors);
  // Query message — shown when customer contacts via WhatsApp or Messenger
  const queryMsg = 'Thanks for browsing through our products, please leave your message and we will revert back to you very shortly';
  const encoded  = encodeURIComponent(queryMsg);

  anchors.forEach(a => {
    a.addEventListener('click', function(e) {
      const href = (a.getAttribute('href') || '').toLowerCase();

      if (href.includes('wa.me') || href.includes('api.whatsapp') || a.classList.contains('floating-whatsapp') || a.classList.contains('whatsapp') || a.classList.contains('whatsapp-contact-link') || a.classList.contains('whatsapp-float')) {
        e.preventDefault();
        window.open('https://wa.me/' + whatsappNumber + '?text=' + encoded, '_blank');
        return;
      }

      if (href.includes('m.me') || href.includes('facebook.com/messages') || a.classList.contains('floating-messenger') || a.classList.contains('messenger-float') || a.classList.contains('messenger') || a.classList.contains('messenger-contact-link')) {
        e.preventDefault();
        window.open('https://m.me/' + messengerId + '?text=' + encoded, '_blank');
        return;
      }

      // Anything else caught by the selector list keeps its own href.
      //
      // preventDefault() belongs INSIDE the two branches, never above them.
      // 'a.contact-float' is in that list, so the Telegram float was cancelled
      // here, matched neither branch, and fell through to nothing at all - a
      // button that looked perfectly normal and did absolutely nothing when
      // tapped. Any future float that is not WhatsApp or Messenger would go
      // the same way.
    });
  });
}

// =============================
// Deal of the Day Functionality
// =============================

// Initialize Deal of the Day
function initializeDealOfTheDay() {
  loadDealOfTheDay();
}

// Load and display the Deal of the Day product
function loadDealOfTheDay() {
  const productCards = document.querySelectorAll('.product-card[data-deal-of-the-day="true"]');

  if (productCards.length > 1) {
    console.warn(
      'Deal of the Day: ' + productCards.length + ' products are flagged as deal_of_the_day: true in products.yaml. ' +
      'Only one is allowed — showing the first one. Please set deal_of_the_day: true on only one product.'
    );
  }

  if (productCards.length === 0) {
    hideDealButton();
    return;
  }

  const card = productCards[0];
  const productAvailable = !card.classList.contains('not-available');

  if (!productAvailable) {
    hideDealButton();
    return;
  }

  const dealProduct = {
    name: card.dataset.productName,
    price: card.dataset.productPrice,
    discount: parseInt(card.dataset.productDiscount) || 0,
    image: card.querySelector('img')?.src
  };

  populateDealDialog(dealProduct);
  showDealButton();
}

// Populate the deal dialog with product information
function populateDealDialog(product) {
  const dialogContent = document.querySelector('#deal-of-the-day-dialog .deal-dialog-content');
  const productId = product.name.toLowerCase().replace(/[^a-z0-9]/g, '');
  
  let discountHtml = '';
  if (product.discount > 0) {
    if (product.discount === 100) {
      discountHtml = '<div class="discount-watermark">FREE</div>';
    } else {
      discountHtml = `<div class="discount-watermark">
        <span class="discount-percentage">${product.discount}%</span>
        <span class="discount-text">discount</span>
      </div>`;
    }
  }
  
  dialogContent.innerHTML = `
    <div class="deal-product-card">
      <div class="product-image">
        <a href="javascript:void(0);" onclick="orderProduct('${product.name}', '${product.price}', ${product.discount})" style="display:block; position: relative;">
          <img src="${product.image}" alt="${product.name}" loading="lazy" onerror="this.src='/images/placeholder.png'">
          <div class="available-icon">✔</div>
          ${discountHtml}
          <div class="deal-of-the-day-badge"><i class="ic" aria-hidden="true"><svg viewBox="0 0 576 512"><use href="#i-star"></use></svg></i> Deal!</div>
        </a>
      </div>
      <div class="product-details">
        <h4>${product.name}</h4>
        <p class="price">${product.price}</p>
        <div class="quantity-container">
          <label class="quantity-label">Quantity:</label>
          <div class="quantity-controls">
            <button class="qty-btn minus-btn" onclick="changeDealQuantity('${productId}', -1)">-</button>
            <input type="number" class="qty-input" id="deal-qty-${productId}" value="1" min="1" max="9999" onchange="validateDealQuantity('${productId}')" oninput="validateDealQuantityInput('${productId}')" onkeypress="return isNumberKey(event)">
            <button class="qty-btn plus-btn" onclick="changeDealQuantity('${productId}', 1)">+</button>
          </div>
        </div>
        <button class="add-to-cart-btn" onclick="addDealToCartWithQuantity('${product.name}', '${product.price}', '${productId}', ${product.discount})">
          <i class="ic" aria-hidden="true"><svg viewBox="0 0 576 512"><use href="#i-shopping-cart"></use></svg></i> Add to Cart
        </button>
      </div>
    </div>
  `;
}

// Show Deal Button
function showDealButton() {
  const button = document.getElementById('deal-of-the-day-btn');
  if (button) {
    button.style.display = 'flex';
  }
}

// Hide Deal Button
function hideDealButton() {
  const button = document.getElementById('deal-of-the-day-btn');
  if (button) {
    button.style.display = 'none';
  }
}

// Open Deal Dialog
// openDialog/closeDialog come from cart.js, which is deferred ahead of this
// file, so they are defined by the time anything can click the Deal button.
// They are what give the dialog its role, its Escape key, a focus trap and a
// way back to the button that opened it.
function openDealDialog() {
  const dialog = document.getElementById('deal-of-the-day-dialog');
  if (dialog) {
    dialog.style.display = 'block';
    if (typeof openDialog === 'function') openDialog(dialog, closeDealDialog);
  }
}

// Close Deal Dialog
function closeDealDialog() {
  const dialog = document.getElementById('deal-of-the-day-dialog');
  if (dialog) {
    if (typeof closeDialog === 'function') closeDialog(dialog);
    dialog.style.display = 'none';
  }
}

// Deal quantity management functions
function changeDealQuantity(productId, delta) {
  const input = document.getElementById('deal-qty-' + productId);
  if (input) {
    const currentValue = parseInt(input.value) || 1;
    const newValue = Math.max(1, Math.min(9999, currentValue + delta));
    input.value = newValue;
  }
}

function validateDealQuantity(productId) {
  const input = document.getElementById('deal-qty-' + productId);
  if (input) {
    let value = parseInt(input.value);
    if (isNaN(value) || value < 1) {
      input.value = 1;
    } else if (value > 9999) {
      input.value = 9999;
    }
  }
}

function validateDealQuantityInput(productId) {
  const input = document.getElementById('deal-qty-' + productId);
  if (input) {
    const value = input.value.replace(/[^0-9]/g, '');
    input.value = value;
    if (value === '' || parseInt(value) < 1) {
      input.value = 1;
    } else if (parseInt(value) > 9999) {
      input.value = 9999;
    }
  }
}

function addDealToCartWithQuantity(productName, productPrice, productId, discount = 0) {
  const priceStr = String(productPrice);
  if (priceStr.includes('---') || priceStr.includes('___')) {
    showToast('Please contact us for pricing on this item.', 'info');
    return;
  }
  const quantityInput = document.getElementById('deal-qty-' + productId);
  const quantity = parseInt(quantityInput.value) || 1;
  // Defined in cart.js, which loads first; guarded so the deal still works if
  // the stock figures never arrived.
  if (typeof refuseOverStock === 'function' && refuseOverStock(productName, quantity)) return;

  const cart = getCart();
  const existingItem = cart.find(item => item.name === productName);
  
  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    cart.push({ name: productName, price: productPrice, quantity: quantity, discount: discount });
  }
  
  saveCart(cart);
  showToast(productName + ' (x' + quantity + ') added to cart!', 'success');
  
  // Reset quantity to 1
  quantityInput.value = 1;
}

function initializeSearch() {
  const input = document.getElementById('product-search');
  if (!input) return;
  input.addEventListener('input', function() {
    handleProductSearch(this.value);
  });
}

function handleProductSearch(term) {
  const clearBtn = document.getElementById('product-search-clear');
  const contents = document.querySelectorAll('.tab-content');
  const cards = document.querySelectorAll('.product-card');
  const trimmed = term.trim().toLowerCase();

  if (clearBtn) clearBtn.style.display = trimmed ? 'flex' : 'none';

  if (!trimmed) {
    contents.forEach(c => c.style.display = '');
    cards.forEach(card => card.style.display = '');
    return;
  }

  // Show all tab contents in search mode
  contents.forEach(c => c.style.display = 'block');

  // Show/hide cards based on search term
  cards.forEach(card => {
    const name = (card.dataset.productName || '').toLowerCase();
    card.style.display = name.includes(trimmed) ? '' : 'none';
  });

  // Hide tab contents that have no visible product cards
  contents.forEach(c => {
    const hasVisible = Array.from(c.querySelectorAll('.product-card')).some(card => card.style.display !== 'none');
    if (!hasVisible) c.style.display = 'none';
  });
}

function clearProductSearch() {
  const input = document.getElementById('product-search');
  if (input) {
    input.value = '';
    handleProductSearch('');
  }
}

// ── Keep --header-h equal to the header's actual height ──────────────
// style.css carries a measured value per breakpoint, which is what the first
// paint uses. This corrects it from the live element afterwards, and that is
// the part that stops the problem coming back: the old code hard-coded six
// offsets across three breakpoints, the logo sizes changed later, and nothing
// connected the two - so the page spent a year with its top 8px underneath
// the header at desktop and 22px of dead space at phone width.
//
// The header is position:fixed, so nothing else reveals when it changes size:
// it does not push the page down, it just quietly covers more of it. A nav
// that wraps to two lines at some width between the breakpoints would do it.
function syncHeaderHeight() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const h = Math.round(header.getBoundingClientRect().height);
  if (h > 0) document.documentElement.style.setProperty('--header-h', h + 'px');
}

document.addEventListener('DOMContentLoaded', function () {
  syncHeaderHeight();
  // Again after load: a webfont or the logo arriving late can change the
  // height after DOMContentLoaded has already run.
  window.addEventListener('load', syncHeaderHeight);
  if (window.ResizeObserver) {
    const header = document.querySelector('.site-header');
    if (header) new ResizeObserver(syncHeaderHeight).observe(header);
  } else {
    window.addEventListener('resize', syncHeaderHeight);
  }
});
