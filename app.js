/**
 * app.js — ARTHAUS store logic (gallery, cart, interactions)
 */

// --- Gallery ---
const galleryGrid = document.getElementById('gallery-grid');
const filterBtns = document.querySelectorAll('.filter-btn');
let currentFilter = 'all';
let artPieces = [];
let artCounter = 0;

function createArtCard(style) {
    const id = ++artCounter;
    const card = document.createElement('div');
    card.className = 'art-card';
    card.dataset.style = style || '';
    card.dataset.id = id;

    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 375;
    card.appendChild(canvas);

    const overlay = document.createElement('div');
    overlay.className = 'art-card-overlay';

    const chosenStyle = style || ArtEngine.STYLE_NAMES[Math.floor(Math.random() * ArtEngine.STYLE_NAMES.length)];
    card.dataset.style = chosenStyle;

    const info = ArtEngine.generateArt(canvas, chosenStyle);

    overlay.innerHTML = `
        <div class="art-card-title">${capitalize(info.style)} #${String(id).padStart(4,'0')}</div>
        <div class="art-card-meta">${info.palette} Collection</div>
    `;
    card.appendChild(overlay);

    const price = document.createElement('div');
    price.className = 'art-card-price';
    price.textContent = 'From $9';
    card.appendChild(price);

    card.addEventListener('click', () => showArtDetail(card, info, id));

    artPieces.push({ id, style: chosenStyle, palette: info.palette, paletteIdx: info.paletteIdx });
    return card;
}

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function loadGallery(count = 9, style = null) {
    for (let i = 0; i < count; i++) {
        const s = style && style !== 'all' ? style : null;
        const card = createArtCard(s);
        galleryGrid.appendChild(card);
        // Animate in
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        setTimeout(() => {
            card.style.transition = 'opacity 0.5s, transform 0.5s';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, i * 80);
    }
}

// Filter
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        
        document.querySelectorAll('.art-card').forEach(card => {
            if (currentFilter === 'all' || card.dataset.style === currentFilter) {
                card.style.display = '';
            } else {
                card.style.display = 'none';
            }
        });
    });
});

// Load more
document.getElementById('load-more').addEventListener('click', () => {
    const style = currentFilter !== 'all' ? currentFilter : null;
    loadGallery(6, style);
});

// --- Art Detail (quick view) ---
function showArtDetail(card, info, id) {
    // For now, scroll to pricing
    document.getElementById('pricing').scrollIntoView({ behavior: 'smooth' });
}

// --- Cart ---
let cart = [];

function updateCartUI() {
    const countEl = document.getElementById('cart-count');
    const itemsEl = document.getElementById('cart-items');
    const footerEl = document.getElementById('cart-footer');
    const totalEl = document.getElementById('cart-total-price');

    countEl.textContent = cart.length;

    if (cart.length === 0) {
        itemsEl.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
        footerEl.style.display = 'none';
        return;
    }

    footerEl.style.display = 'block';
    let total = 0;
    itemsEl.innerHTML = cart.map((item, idx) => {
        total += item.price;
        return `
            <div class="cart-item">
                <div>
                    <div class="cart-item-name">${item.name}</div>
                    <div class="art-card-meta">${item.meta || ''}</div>
                </div>
                <div style="display:flex;align-items:center;gap:12px">
                    <span class="cart-item-price">$${item.price}</span>
                    <button class="cart-item-remove" data-idx="${idx}">✕</button>
                </div>
            </div>
        `;
    }).join('');
    totalEl.textContent = `$${total}`;

    // Remove handlers
    itemsEl.querySelectorAll('.cart-item-remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
            cart.splice(parseInt(e.target.dataset.idx), 1);
            updateCartUI();
        });
    });
}

// Cart modal
const cartModal = document.getElementById('cart-modal');
document.getElementById('cart-btn').addEventListener('click', (e) => {
    e.preventDefault();
    cartModal.classList.add('active');
});
document.getElementById('cart-close').addEventListener('click', () => {
    cartModal.classList.remove('active');
});
cartModal.addEventListener('click', (e) => {
    if (e.target === cartModal) cartModal.classList.remove('active');
});

// Add to cart buttons
document.querySelectorAll('.add-to-cart').forEach(btn => {
    btn.addEventListener('click', () => {
        const product = btn.dataset.product;
        const price = parseInt(btn.dataset.price);
        const names = {
            'digital': 'Digital Download (4K)',
            'print-medium': 'Print — 18"×24"',
            'print-large': 'Print — 30"×40"',
        };
        cart.push({ product, price, name: names[product], meta: 'AI Generated Art Print' });
        updateCartUI();
        
        // Flash button
        const orig = btn.textContent;
        btn.textContent = '✓ Added!';
        btn.style.background = 'rgba(6, 214, 160, 0.2)';
        btn.style.borderColor = '#06d6a0';
        setTimeout(() => {
            btn.textContent = orig;
            btn.style.background = '';
            btn.style.borderColor = '';
        }, 1500);
    });
});

// Checkout
document.getElementById('checkout-btn').addEventListener('click', () => {
    alert('🔒 Checkout coming soon! Stripe integration pending.');
});

// --- Hero Background Animation ---
function initHeroBg() {
    const container = document.getElementById('hero-bg');
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 500;
    container.appendChild(canvas);
    ArtEngine.generateArt(canvas, 'mesh');
}

// --- Mobile Menu ---
document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    const links = document.querySelector('.nav-links');
    links.style.display = links.style.display === 'flex' ? 'none' : 'flex';
    links.style.flexDirection = 'column';
    links.style.position = 'absolute';
    links.style.top = '70px';
    links.style.right = '24px';
    links.style.background = 'rgba(10,10,15,0.95)';
    links.style.padding = '24px';
    links.style.borderRadius = '12px';
    links.style.border = '1px solid rgba(255,255,255,0.1)';
});

// --- Init ---
document.addEventListener('DOMContentLoaded', () => {
    initHeroBg();
    loadGallery(9);
});
