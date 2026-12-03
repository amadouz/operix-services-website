const FORM_ENDPOINT = "https://aqi5k7u6x5.execute-api.us-east-1.amazonaws.com";

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

const reveals = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.12 });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add("in"));
}

const form = document.getElementById("contact-form");
const status = document.getElementById("form-status");

if (form) form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  status.textContent = "Sending...";
  status.className = "form-status";
  try {
    const res = await fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Request failed");
    status.textContent = "Thanks, we got it. We will reach out shortly.";
    status.className = "form-status ok";
    form.reset();
  } catch (err) {
    status.textContent = "Something went wrong. Please call (347) 784-1290.";
    status.className = "form-status err";
  } finally {
    button.disabled = false;
  }
});

// Address suggestions in the booking box, then into the web app's booking.
const SEARCH_URL = "https://us-east4-operix-delivery.cloudfunctions.net/siteAddressSearch";
const PIN = '<svg class="icon" viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const session = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random())).replace(/-/g, "");

document.querySelectorAll("input[data-suggest]").forEach((input) => {
  const name = input.dataset.suggest;
  const list = document.getElementById(`${name}-list`);
  const idField = input.form.querySelector(`input[name="${name}Id"]`);
  let timer = null;
  let results = [];
  let active = -1;
  let last = "";

  const close = () => {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    active = -1;
  };
  const render = () => {
    list.innerHTML = "";
    results.forEach((r, i) => {
      const li = document.createElement("li");
      li.id = `${name}-opt-${i}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === active));
      li.innerHTML = PIN;
      li.appendChild(document.createTextNode(r.label));
      li.addEventListener("mousedown", (e) => {
        e.preventDefault();
        choose(i);
      });
      list.appendChild(li);
    });
    list.hidden = results.length === 0;
    input.setAttribute("aria-expanded", String(!list.hidden));
    if (active >= 0) input.setAttribute("aria-activedescendant", `${name}-opt-${active}`);
  };
  const choose = (i) => {
    const r = results[i];
    if (!r) return;
    input.value = r.label;
    idField.value = r.placeId || "";
    last = r.label;
    close();
  };
  const search = async (q) => {
    try {
      const res = await fetch(SEARCH_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, session }),
      });
      const data = await res.json();
      if (input.value.trim() !== q) return;
      results = data.results || [];
      active = -1;
      render();
    } catch (e) {
      close();
    }
  };

  input.addEventListener("input", () => {
    idField.value = "";
    const q = input.value.trim();
    clearTimeout(timer);
    if (q.length < 3 || q === last) {
      results = [];
      close();
      return;
    }
    timer = setTimeout(() => search(q), 250);
  });
  input.addEventListener("keydown", (e) => {
    if (list.hidden) return;
    if (e.key === "ArrowDown") { active = Math.min(active + 1, results.length - 1); render(); e.preventDefault(); }
    else if (e.key === "ArrowUp") { active = Math.max(active - 1, 0); render(); e.preventDefault(); }
    else if (e.key === "Enter" && active >= 0) { choose(active); e.preventDefault(); }
    else if (e.key === "Escape") close();
  });
  input.addEventListener("blur", () => setTimeout(close, 120));
});
