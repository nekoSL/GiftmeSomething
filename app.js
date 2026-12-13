const pageLinks = document.querySelectorAll("[data-page-link]");
const pages = document.querySelectorAll("[data-page]");
const bagCount = document.querySelector(".bag-count");
const bagButton = document.querySelector(".bag-button");
const toast = document.querySelector(".toast");
const themeToggle = document.querySelector(".theme-toggle");
const themeIcon = document.querySelector(".theme-icon");
const themeLabel = document.querySelector(".theme-label");
const themeColor = document.querySelector('meta[name="theme-color"]');
const cursorTrail = document.querySelector(".cursor-trail");
const wishingStars = document.querySelector(".wishing-stars");
const finePointer = window.matchMedia("(pointer: fine)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const trailColors = ["#f09a73", "#f4cf72", "#94c99b", "#9fc9ed", "#d0a6e8", "#f2a4b7"];

let itemCount = 0;
let toastTimeout;
let bagOpenFrame;
let bagCloseTimeout;
let lastTrailPoint;
let lastTrailTime = 0;
let trailStep = 0;
const hoveredWishStars = new WeakSet();

function randomTrailColor() {
  return trailColors[Math.floor(Math.random() * trailColors.length)];
}

function setTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = theme;
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
  themeIcon.textContent = isDark ? "☀" : "☾";
  themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
  themeColor.setAttribute("content", isDark ? "#111b2b" : "#b8dff2");
  window.localStorage.setItem("giftme-theme", theme);
}

const savedTheme = window.localStorage.getItem("giftme-theme");
setTheme(savedTheme === "dark" ? "dark" : "light");

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(nextTheme);
});

function showPage() {
  const page = window.location.hash === "#about" ? "about" : "shop";

  pages.forEach((section) => {
    section.hidden = section.dataset.page !== page;
  });

  pageLinks.forEach((link) => {
    const isActive = link.dataset.pageLink === page;
    link.classList.toggle("is-active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2400);
}

function burstWishStar(star) {
  if (reducedMotion.matches) {
    showToast("Wish sent into the universe!");
    return;
  }

  const bounds = star.getBoundingClientRect();
  const burst = document.createElement("span");
  burst.className = "wish-burst";
  burst.style.left = `${bounds.left + bounds.width / 2}px`;
  burst.style.top = `${bounds.top + bounds.height / 2}px`;

  for (let index = 0; index < 20; index += 1) {
    const angle = (Math.PI * 2 * index) / 20;
    const distance = 62 + Math.random() * 40;
    const particle = document.createElement("span");
    particle.className = "wish-burst-particle";
    particle.textContent = index % 3 === 0 ? "✦" : "·";
    particle.style.color = randomTrailColor();
    particle.style.setProperty("--burst-x", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--burst-y", `${Math.sin(angle) * distance}px`);
    particle.addEventListener("animationend", () => particle.remove(), { once: true });
    burst.append(particle);
  }

  wishingStars.append(burst);
  window.setTimeout(() => burst.remove(), 950);
  showToast("Wish sent into the universe!");
}

window.addEventListener("hashchange", showPage);
showPage();

const productSection = document.querySelector(".products-section");
const productCue = document.querySelector("[data-product-cue]");
if (reducedMotion.matches) {
  productCue.classList.add("is-hidden");
} else {
  productSection.inert = true;
  productSection.classList.add("is-pending");
  window.requestAnimationFrame(() => {
    productSection.classList.add("is-scroll-reveal");
  });

  let previousScrollY = window.scrollY;
  let isProductSectionRevealed = false;
  const setProductSectionRevealed = (isRevealed) => {
    isProductSectionRevealed = isRevealed;
    productSection.inert = !isRevealed;
    productSection.classList.toggle("is-pending", !isRevealed);
    productSection.classList.toggle("is-revealed", isRevealed);
    productCue.classList.toggle("is-hidden", isRevealed);
  };
  const updateProductSectionVisibility = () => {
    const currentScrollY = window.scrollY;
    const scrollingDown = currentScrollY > previousScrollY;
    previousScrollY = currentScrollY;
    const sectionTop = productSection.getBoundingClientRect().top;
    const revealThreshold = window.innerHeight * 0.9;

    if (scrollingDown && !isProductSectionRevealed && sectionTop < revealThreshold) {
      setProductSectionRevealed(true);
    } else if (
      !scrollingDown &&
      isProductSectionRevealed &&
      (sectionTop >= revealThreshold || currentScrollY === 0)
    ) {
      setProductSectionRevealed(false);
    }
  };

  if (
    previousScrollY > 0 &&
    productSection.getBoundingClientRect().top < window.innerHeight * 0.9
  ) {
    setProductSectionRevealed(true);
  }
  window.addEventListener("scroll", updateProductSectionVisibility, { passive: true });
}

wishingStars.addEventListener("pointerover", (event) => {
  const star = event.target.closest(".wish-star");
  if (
    event.pointerType !== "mouse" ||
    !star ||
    star.contains(event.relatedTarget) ||
    hoveredWishStars.has(star)
  ) {
    return;
  }

  hoveredWishStars.add(star);
  burstWishStar(star);
});

wishingStars.addEventListener("pointerout", (event) => {
  const star = event.target.closest(".wish-star");
  if (star && !star.contains(event.relatedTarget)) {
    hoveredWishStars.delete(star);
  }
});

wishingStars.addEventListener("click", (event) => {
  const star = event.target.closest(".wish-star");
  if (star && !(event.detail > 0 && hoveredWishStars.has(star))) {
    burstWishStar(star);
  }
});

window.addEventListener("pointermove", (event) => {
  if (
    event.pointerType !== "mouse" ||
    !finePointer.matches ||
    reducedMotion.matches
  ) {
    return;
  }

  const now = performance.now();
  const deltaX = lastTrailPoint ? event.clientX - lastTrailPoint.x : 0;
  const deltaY = lastTrailPoint ? event.clientY - lastTrailPoint.y : 0;
  if (now - lastTrailTime < 28 || (lastTrailPoint && Math.hypot(deltaX, deltaY) < 8)) {
    return;
  }

  lastTrailPoint = { x: event.clientX, y: event.clientY };
  lastTrailTime = now;

  const direction = Math.atan2(deltaY, deltaX);
  const star = document.createElement("span");
  star.className = "cursor-particle cursor-particle--star";
  star.textContent = Math.random() > 0.5 ? "✦" : "✧";
  star.style.color = randomTrailColor();
  star.style.left = `${event.clientX}px`;
  star.style.top = `${event.clientY}px`;
  star.style.setProperty("--drift-x", `${-Math.cos(direction) * 18}px`);
  star.style.setProperty("--drift-y", `${-Math.sin(direction) * 18}px`);
  star.addEventListener("animationend", () => star.remove(), { once: true });
  cursorTrail.append(star);

  if (trailStep % 2 === 0) {
    const dust = document.createElement("span");
    dust.className = "cursor-particle cursor-particle--dust";
    dust.style.color = randomTrailColor();
    dust.style.left = `${event.clientX + (Math.random() - 0.5) * 12}px`;
    dust.style.top = `${event.clientY + (Math.random() - 0.5) * 12}px`;
    dust.style.setProperty("--drift-x", `${(Math.random() - 0.5) * 24}px`);
    dust.style.setProperty("--drift-y", `${(Math.random() - 0.5) * 24}px`);
    dust.addEventListener("animationend", () => dust.remove(), { once: true });
    cursorTrail.append(dust);
  }
  trailStep += 1;

  while (cursorTrail.childElementCount > 48) {
    cursorTrail.firstElementChild.remove();
  }
});

const bagOverlay = document.querySelector("[data-bag-overlay]");
const bagDrawer = document.querySelector("[data-bag-drawer]");
const bagClose = document.querySelector("[data-bag-close]");
const bagItems = document.querySelector("[data-bag-items]");
const bagSummary = document.querySelector("[data-bag-summary]");
const bagResult = document.querySelector("[data-bag-result]");
const placeOrderButton = document.querySelector("[data-place-order]");
const paymentDialog = document.querySelector("[data-payment-dialog]");
const paymentOrderId = document.querySelector("[data-payment-order-id]");
const paymentTotal = document.querySelector("[data-payment-total]");
const paymentDate = document.querySelector("[data-payment-date]");
const paymentReceiptItems = document.querySelector("[data-payment-receipt-items]");
const paymentSubtotal = document.querySelector("[data-payment-subtotal]");
const paymentShipping = document.querySelector("[data-payment-shipping]");
const paymentReceiptTotal = document.querySelector("[data-payment-receipt-total]");
const paymentPrint = document.querySelector("[data-payment-print]");
const paymentCloseButtons = document.querySelectorAll("[data-payment-close]");
const productDialog = document.querySelector("[data-product-dialog]");
const productDialogVisual = document.querySelector("[data-dialog-visual]");
const productDialogTitle = document.querySelector("[data-dialog-title]");
const productDialogDescription = document.querySelector("[data-dialog-description]");
const productDialogPrice = document.querySelector("[data-dialog-price]");
const productDialogStock = document.querySelector("[data-dialog-stock]");
const productDialogAdd = document.querySelector("[data-dialog-add]");
const productDialogResult = document.querySelector("[data-dialog-result]");
const productDialogClose = document.querySelector("[data-dialog-close]");
const cart = new Map();
let productDialogTrigger;
let productDialogCard;
const productNames = Object.fromEntries(
  [...document.querySelectorAll(".product-card")].map((card) => [
    card.dataset.productId,
    card.querySelector(".product-info h3").textContent,
  ]),
);

function formatMoney(cents) {
  return `₱${(cents / 100).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function updateBagCount() {
  itemCount = [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
  bagCount.textContent = String(itemCount);
  bagButton.setAttribute(
    "aria-label",
    `Shopping bag, ${itemCount} ${itemCount === 1 ? "item" : "items"}`,
  );
}

function setCartQuantity(productId, quantity) {
  const card = document.querySelector(`.product-card[data-product-id="${productId}"]`);
  const stock = Number(card.dataset.stock);
  const next = Math.min(Math.max(quantity, 0), stock);

  if (next === 0) cart.delete(productId);
  else cart.set(productId, next);

  card.querySelector("[data-quantity]").textContent = String(next);
  updateBagCount();
  return next;
}

function openBag() {
  window.clearTimeout(bagCloseTimeout);
  window.cancelAnimationFrame(bagOpenFrame);
  bagOverlay.hidden = false;
  bagDrawer.hidden = false;
  bagDrawer.setAttribute("aria-hidden", "false");
  bagDrawer.inert = false;
  bagOpenFrame = window.requestAnimationFrame(() => {
    document.body.classList.add("is-bag-open");
    bagOverlay.classList.add("is-visible");
    bagDrawer.classList.add("is-open");
    bagClose.focus();
  });
  refreshBag();
}

function closeBag() {
  window.cancelAnimationFrame(bagOpenFrame);
  document.body.classList.remove("is-bag-open");
  bagOverlay.classList.remove("is-visible");
  bagDrawer.classList.remove("is-open");
  bagDrawer.setAttribute("aria-hidden", "true");
  bagDrawer.inert = true;
  bagButton.focus();
  window.clearTimeout(bagCloseTimeout);
  bagCloseTimeout = window.setTimeout(() => {
    if (bagDrawer.classList.contains("is-open")) return;
    bagOverlay.hidden = true;
    bagDrawer.hidden = true;
  }, 350);
}

function openProductDialog(card, trigger) {
  const imageVariant = [...trigger.classList].find((className) => className.startsWith("product-image-"));
  productDialogVisual.className = `product-image product-dialog-visual ${imageVariant}`;
  productDialogVisual.replaceChildren(
    ...[...trigger.children].map((element) => element.cloneNode(true)),
  );
  productDialogTitle.textContent = card.querySelector(".product-info h3").textContent;
  productDialogDescription.textContent = card.querySelector(".product-info p").textContent;
  productDialogPrice.textContent = card.querySelector(".product-price").textContent;
  productDialogCard = card;
  const quantity = cart.get(card.dataset.productId) || 0;
  const stock = Number(card.dataset.stock);
  productDialogStock.textContent = quantity
    ? `${stock - quantity} available · ${quantity} in your bag`
    : `${stock} available`;
  productDialogAdd.disabled = quantity >= stock;
  productDialogAdd.textContent = productDialogAdd.disabled ? "Maximum quantity reached" : "Add to bag";
  productDialogResult.textContent = "";
  productDialogTrigger = trigger;
  productDialog.showModal();
  productDialogClose.focus();
}

async function refreshBag() {
  updateBagCount();

  if (itemCount === 0) {
    bagItems.innerHTML = '<p class="bag-empty">Your bag is waiting for something lovely.</p>';
    bagSummary.hidden = true;
    bagResult.textContent = "";
    return;
  }

  bagItems.innerHTML = '<p class="bag-loading">Calculating with COBOL…</p>';
  bagSummary.hidden = true;

  try {
    const response = await fetch("/api/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [...cart.entries()].map(([id, quantity]) => ({ id, quantity })),
      }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "The COBOL calculation failed.");

    const order = payload.order;
    bagItems.innerHTML = order.items.map((item) => {
      const card = document.querySelector(`.product-card[data-product-id="${item.id}"]`);
      const stock = Number(card.dataset.stock);
      return `
        <div class="bag-item" data-product-id="${item.id}">
          <div class="bag-item-details">
            <strong>${item.name}</strong>
            <span>Qty ${item.quantity} × ${formatMoney(item.unitPrice)}</span>
          </div>
          <div class="bag-item-controls">
            <strong>${formatMoney(item.subtotal)}</strong>
            <div class="bag-item-quantity" role="group" aria-label="${item.name} quantity">
              <button type="button" data-bag-quantity-action="decrease" aria-label="Decrease ${item.name} quantity">−</button>
              <span aria-live="polite">${item.quantity}</span>
              <button type="button" data-bag-quantity-action="increase" aria-label="Increase ${item.name} quantity" ${item.quantity >= stock ? "disabled" : ""}>+</button>
            </div>
          </div>
        </div>
      `;
    }).join("");
    document.querySelector("[data-order-subtotal]").textContent = formatMoney(order.subtotal);
    document.querySelector("[data-order-shipping]").textContent = formatMoney(order.shipping);
    document.querySelector("[data-order-total]").textContent = formatMoney(order.total);
    bagSummary.hidden = false;
    return order;
  } catch (error) {
    bagItems.innerHTML = `<p class="bag-error">${error.message}</p>`;
    return null;
  }
}

document.querySelectorAll(".product-card").forEach((card) => {
  const productId = card.dataset.productId;
  const stock = Number(card.dataset.stock);
  const productTrigger = card.querySelector("[data-product-open]");

  productTrigger.addEventListener("click", () => {
    openProductDialog(card, productTrigger);
  });

  card.querySelectorAll("[data-quantity-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const current = cart.get(productId) || 0;
      const next = button.dataset.quantityAction === "increase"
        ? Math.min(current + 1, stock)
        : Math.max(current - 1, 0);

      setCartQuantity(productId, next);

      if (next > current) {
        showToast(`${productNames[productId]} quantity updated.`);
      } else if (button.dataset.quantityAction === "increase") {
        showToast(`Maximum available quantity reached.`);
      }
    });
  });
});

bagButton.addEventListener("click", openBag);
bagClose.addEventListener("click", closeBag);
bagOverlay.addEventListener("click", closeBag);
bagItems.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-bag-quantity-action]");
  if (!button) return;

  const productId = button.closest(".bag-item").dataset.productId;
  const current = cart.get(productId) || 0;
  const quantity = button.dataset.bagQuantityAction === "increase"
    ? current + 1
    : current - 1;
  setCartQuantity(productId, quantity);
  await refreshBag();
});
productDialogAdd.addEventListener("click", () => {
  const productId = productDialogCard.dataset.productId;
  const quantity = cart.get(productId) || 0;
  const stock = Number(productDialogCard.dataset.stock);
  if (quantity >= stock) {
    productDialogAdd.disabled = true;
    productDialogAdd.textContent = "Maximum quantity reached";
    return;
  }

  const next = quantity + 1;
  cart.set(productId, next);
  productDialogCard.querySelector("[data-quantity]").textContent = String(next);
  updateBagCount();
  productDialogStock.textContent = `${stock - next} available · ${next} in your bag`;
  productDialogAdd.disabled = next >= stock;
  productDialogAdd.textContent = productDialogAdd.disabled ? "Maximum quantity reached" : "Add to bag";
  productDialogResult.textContent = `${productNames[productId]} added to your bag.`;
});
productDialogClose.addEventListener("click", () => productDialog.close());
productDialog.addEventListener("click", (event) => {
  if (event.target === productDialog) productDialog.close();
});
productDialog.addEventListener("close", () => {
  productDialogTrigger?.focus();
  productDialogTrigger = undefined;
  productDialogCard = undefined;
});
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !paymentDialog.open && !productDialog.open && !bagDrawer.hidden) {
    closeBag();
  }
});
paymentCloseButtons.forEach((button) => {
  button.addEventListener("click", () => paymentDialog.close());
});
paymentDialog.addEventListener("click", (event) => {
  if (event.target === paymentDialog) paymentDialog.close();
});
paymentDialog.addEventListener("close", () => placeOrderButton.focus());
paymentPrint.addEventListener("click", () => window.print());

function renderPaymentReceipt(order) {
  paymentReceiptItems.replaceChildren();

  order.items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "payment-receipt-item";

    const details = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = item.name;
    const quantity = document.createElement("span");
    quantity.textContent = `${item.quantity} × ${formatMoney(item.unitPrice)}`;
    details.append(name, quantity);

    const subtotal = document.createElement("strong");
    subtotal.textContent = formatMoney(item.subtotal);
    row.append(details, subtotal);
    paymentReceiptItems.append(row);
  });

  paymentDate.textContent = new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(new Date());
  paymentSubtotal.textContent = formatMoney(order.subtotal);
  paymentShipping.textContent = formatMoney(order.shipping);
  paymentReceiptTotal.textContent = formatMoney(order.total);
}

placeOrderButton.addEventListener("click", async () => {
  placeOrderButton.disabled = true;
  placeOrderButton.textContent = "Processing…";
  bagResult.textContent = "";

  try {
    const order = await refreshBag();
    if (!order) {
      bagResult.textContent = "The order could not be calculated.";
      return;
    }

    paymentOrderId.textContent = order.orderId;
    paymentTotal.textContent = formatMoney(order.total);
    renderPaymentReceipt(order);
    paymentDialog.showModal();
    paymentCloseButtons[0].focus();
  } catch (error) {
    bagResult.textContent = error.message;
  } finally {
    placeOrderButton.disabled = false;
    placeOrderButton.textContent = "Place order";
  }
});
