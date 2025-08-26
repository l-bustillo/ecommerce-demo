/* ---------- Product Catalog (edit me) ---------- */
const PRODUCTS = [
  {
    id: "p-101",
    name: "Canvas Tote",
    price: 19.99,
    image: "https://picsum.photos/seed/tote/600/450",
    description: "Eco-friendly everyday tote."
  },
  {
    id: "p-102",
    name: "Enamel Mug",
    price: 12.5,
    image: "https://picsum.photos/seed/mug/600/450",
    description: "Lightweight and durable."
  },
  {
    id: "p-103",
    name: "Notebook",
    price: 8.0,
    image: "https://picsum.photos/seed/notebook/600/450",
    description: "Dotted, 120 pages."
  }
];

/* ---------- Utilities ---------- */
const $ = (sel) => document.querySelector(sel);
const currency = (n) => n.toLocaleString(undefined, { style: "currency", currency: "USD" });
const LS_KEY = "cart_v1";

function loadCart() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; }
  catch (e) { return []; }
}
function saveCart(cart) { localStorage.setItem(LS_KEY, JSON.stringify(cart)); }
function cartCount(cart) { return cart.reduce((n, i) => n + i.qty, 0); }
function findProduct(id) { return PRODUCTS.find(p => p.id === id); }

/* ---------- User Info ---------- */
const LS_USER = "checkout_user";

function loadUser() {
  try { return JSON.parse(localStorage.getItem(LS_USER)) || {}; }
  catch (e) { return {}; }
}

function saveUser(user) {
  localStorage.setItem(LS_USER, JSON.stringify(user));
}


/* ---------- Cart Ops ---------- */
function addToCart(id) {
  const cart = loadCart();
  const item = cart.find(i => i.id === id);
  if (item) item.qty += 1; else cart.push({ id, qty: 1 });
  saveCart(cart);
  updateCartBadge();
}

function changeQty(id, delta) {
  const cart = loadCart().map(i => i.id === id ? { ...i, qty: i.qty + delta } : i)
                         .filter(i => i.qty > 0);
  saveCart(cart);
  renderCart();
  updateCartBadge();
}

function removeItem(id) {
  const cart = loadCart().filter(i => i.id !== id);
  saveCart(cart);
  renderCart();
  updateCartBadge();
}

function clearCart() {
  saveCart([]);
  renderCart();
  updateCartBadge();
}

/* ---------- Rendering ---------- */
function renderProducts(filter = "") {
  const mount = $("#products-list");
  if (!mount) return;

  const term = filter.toLowerCase();
  const filtered = PRODUCTS.filter(p =>
    p.name.toLowerCase().includes(term) ||
    p.description.toLowerCase().includes(term)
  );

  if (filtered.length === 0) {
    mount.innerHTML = `<p class="muted">No products found.</p>`;
    return;
  }

  mount.innerHTML = filtered.map(p => `
    <article class="product" aria-label="${p.name}">
      <img src="${p.image}" alt="${p.name}" loading="lazy" />
      <div class="content">
        <h3><a href="product.html?id=${p.id}">${p.name}</a></h3>
        <p class="muted">${p.description}</p>
        <div class="price">${currency(p.price)}</div>
        <button class="btn" data-add="${p.id}">Add to cart</button>
      </div>
    </article>
  `).join("");

  // Delegate add-to-cart clicks
  mount.onclick = (e) => {
    const id = e.target?.getAttribute?.("data-add");
    if (id) addToCart(id);
  };
}


function renderCart() {
  const table = $("#cart-table");
  const empty = $("#cart-empty");
  if (!table || !empty) return;

  const cart = loadCart();
  if (cart.length === 0) {
    table.innerHTML = "";
    empty.style.display = "block";
    $("#cart-total").textContent = currency(0);
    return;
  }

  empty.style.display = "none";
  const rows = cart.map(i => {
    const p = findProduct(i.id);
    const line = p.price * i.qty;
    return `
      <tr>
        <td style="width:56px">
          <img src="${p.image}" alt="" style="width:56px;height:42px;object-fit:cover;border-radius:8px" />
        </td>
        <td>${p.name}</td>
        <td>${currency(p.price)}</td>
        <td>
          <div class="qty">
            <button aria-label="Decrease" data-dec="${p.id}">−</button>
            <span>${i.qty}</span>
            <button aria-label="Increase" data-inc="${p.id}">+</button>
          </div>
        </td>
        <td>${currency(line)}</td>
        <td><button class="btn ghost" data-del="${p.id}">Remove</button></td>
      </tr>
    `;
  }).join("");

  table.innerHTML = `
    <thead>
      <tr><th>Item</th><th></th><th>Price</th><th>Qty</th><th>Line</th><th></th></tr>
    </thead>
    <tbody>${rows}</tbody>
  `;

  const total = cart.reduce((sum, i) => {
    const p = findProduct(i.id);
    return sum + p.price * i.qty;
  }, 0);
  $("#cart-total").textContent = currency(total);

  // Event delegation for qty/remove
  table.onclick = (e) => {
    const t = e.target;
    const inc = t.getAttribute?.("data-inc");
    const dec = t.getAttribute?.("data-dec");
    const del = t.getAttribute?.("data-del");
    if (inc) changeQty(inc, +1);
    if (dec) changeQty(dec, -1);
    if (del) removeItem(del);
  };
}

/* ---------- Header, Footer, Checkout ---------- */
function updateCartBadge() {
  const count = cartCount(loadCart());
  const badge = $("#cart-count");
  if (badge) badge.textContent = count;
}

function wireCartPageControls() {
  const clearBtn = $("#clear-cart");
  const checkoutBtn = $("#checkout");
  if (clearBtn) clearBtn.onclick = clearCart;
  if (checkoutBtn) checkoutBtn.onclick = () => {
  const cart = loadCart();
  if (!cart.length) return alert("Your cart is empty.");

  const nameInput = $("#cust-name");
  const emailInput = $("#cust-email");
  const user = {
    name: nameInput?.value.trim() || "",
    email: emailInput?.value.trim() || ""
  };

  if (!user.name || !user.email) {
    return alert("Please enter your name and email.");
  }

  // Save user info
  saveUser(user);

  const lines = cart.map(i => {
    const p = findProduct(i.id);
    return `• ${p.name} x ${i.qty} — ${currency(p.price * i.qty)}`;
  }).join("\n");
  const total = $("#cart-total").textContent;

  alert(`Order summary:\n\nCustomer: ${user.name} <${user.email}>\n\n${lines}\n\nTotal: ${total}\n\nDemo only — hook up PayPal or Stripe for real payments.`);
};
}

function setYear() { const y = $("#year"); if (y) y.textContent = new Date().getFullYear(); }

/* ---------- Boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  renderProducts();
  const search = $("#search-box");
if (search) {
  search.addEventListener("input", () => {
    renderProducts(search.value);
  });
}

  renderCart();
  // Prefill user info if saved
const user = loadUser();
if (user.name) $("#cust-name").value = user.name;
if (user.email) $("#cust-email").value = user.email;

  renderProductDetail();
  wireCartPageControls();
  updateCartBadge();
  setYear();
});

function renderProductDetail() {
  const mount = document.querySelector("#product-detail");
  if (!mount) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  const product = findProduct(id);

  if (!product) {
    mount.innerHTML = `<p class="muted">Product not found.</p>`;
    return;
  }

  mount.innerHTML = `
    <img src="${product.image}" alt="${product.name}" />
    <div class="info">
      <h2>${product.name}</h2>
      <p class="muted">${product.description}</p>
      <div class="price">${currency(product.price)}</div>
      <button class="btn" onclick="addToCart('${product.id}')">Add to Cart</button>
    </div>
  `;
}

document.addEventListener("DOMContentLoaded", () => {
  renderCartLink();
  renderProducts();
  renderCart();
  renderProductDetail();

  // Checkout form
  const form = $("#checkout-form");
  if (form) {
    const user = loadUser();
    if (user.name) form.name.value = user.name;
    if (user.email) form.email.value = user.email;
    if (user.address) form.address.value = user.address;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        address: form.address.value.trim()
      };
      saveUser(data);
      alert("User info saved! (Next step: order review/payment)");
    });
  }
  
  // Order summary at checkout
  const checkoutCart = $("#checkout-cart");
  if (checkoutCart) {
    const cart = loadCart();
    let total = 0;
    checkoutCart.innerHTML = cart.map(item => {
      const product = findProduct(item.id);
      const subtotal = product.price * item.qty;
      total += subtotal;
      return `
        <tr>
          <td>${product.name}</td>
          <td>${item.qty}</td>
          <td>${currency(product.price)}</td>
          <td>${currency(subtotal)}</td>
        </tr>`;
    }).join("");
    $("#checkout-total").textContent = currency(total);

    // Place order button
    $("#place-order").addEventListener("click", () => {
      if (!form) {
        alert("Please fill in your info first.");
        return;
      }
      const user = loadUser();
      if (!user.name || !user.email || !user.address) {
        alert("Missing user info. Please complete the form.");
        return;
      }
      if (cart.length === 0) {
        alert("Your cart is empty.");
        return;
      }
      
      alert("🎉 Order placed! (Here you could connect payments/confirmation)");
      localStorage.removeItem(LS_KEY); // clear cart
      renderCartLink();
      
      // Redirect to thank you page
  window.location.href = "thankyou.html";
    });
  }
});

if (document.querySelector("#paypal-button-container")) {
  const cart = loadCart();
  const total = cart.reduce((sum, i) => {
    const p = findProduct(i.id);
    return sum + p.price * i.qty;
  }, 0);

  paypal.Buttons({
    createOrder: (data, actions) => {
      return actions.order.create({
        purchase_units: [{
          amount: { value: total.toFixed(2) }
        }]
      });
    },
    onApprove: (data, actions) => {
      return actions.order.capture().then((details) => {
        alert(`✅ Payment successful, thanks ${details.payer.name.given_name}!`);
        localStorage.removeItem(LS_KEY); // clear cart
        renderCartLink();
      });
    }
  }).render("#paypal-button-container");
}

const stripeButton = document.querySelector("#stripe-button");
if (stripeButton) {
  stripeButton.addEventListener("click", () => {
    alert("⚠️ Stripe Checkout requires a server. Here you’d redirect to a Stripe payment page.");
    // Example:
    // window.location.href = "https://buy.stripe.com/test_checkout_link";
  });
}

if (document.querySelector("#amazonpay-button")) {
  document.querySelector("#amazonpay-button").innerHTML =
    `<button class="btn">Pay with Amazon</button>`;
  document.querySelector("#amazonpay-button button").addEventListener("click", () => {
    alert("⚠️ Amazon Pay requires merchant integration. Here you'd call Amazon’s API.");
  });
}
