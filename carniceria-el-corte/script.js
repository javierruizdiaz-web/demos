(function () {
  var CATS = [
    ["vacuno", "Vacuno"], ["parrilla", "Parrilla"], ["cerdo", "Cerdo"],
    ["pollo", "Pollo"], ["elaborados", "Elaborados"]
  ];
  var ITEMS = [
    ["vacuno", "Bola de lomo", 15900], ["vacuno", "Cuadrada", 15900], ["vacuno", "Nalga", 17500],
    ["vacuno", "Peceto", 18900], ["vacuno", "Lomo", 22900], ["vacuno", "Filete", 17900],
    ["vacuno", "Carnaza", 12900], ["vacuno", "Osobuco", 8900], ["vacuno", "Picada común", 9900],
    ["vacuno", "Picada especial", 12900],
    ["parrilla", "Asado", 13900, "Oferta"], ["parrilla", "Vacío", 17900], ["parrilla", "Matambre", 16900],
    ["parrilla", "Entraña", 21900], ["parrilla", "Chorizo", 8900], ["parrilla", "Morcilla", 6900],
    ["cerdo", "Bondiola", 11900], ["cerdo", "Costilla de cerdo", 9900], ["cerdo", "Pechito de cerdo", 10900],
    ["cerdo", "Matambrito de cerdo", 13900],
    ["pollo", "Pollo entero", 4900], ["pollo", "Pata muslo", 5400], ["pollo", "Pechuga", 7900],
    ["elaborados", "Milanesa de nalga", 17900], ["elaborados", "Milanesa de pollo", 9900],
    ["elaborados", "Pastel de carne", 8500, "Por unidad"], ["elaborados", "Hamburguesas caseras", 9900, "x 4 u."]
  ];
  var BRANCHES = [
    { id: "laprida", name: "Av. Laprida 302", rating: "4,5", reviews: 159, pm: 17 * 60 },
    { id: "italia", name: "Av. Italia 145", rating: "4,4", reviews: 137, pm: 17 * 60, tel: "03624762566", telTxt: "0362 476-2566" },
    { id: "sarmiento", name: "Av. Sarmiento 1040", rating: "4,2", reviews: 75, pm: 17 * 60 + 30 },
    { id: "corrientes", name: "Corrientes 398", rating: "3,8", reviews: 30, pm: 17 * 60 + 30 }
  ];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return "$ " + Math.round(n).toLocaleString("es-AR"); };
  var slug = function (s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-"); };
  var unitOf = function (it) { return it[3] === "Por unidad" || it[3] === "x 4 u." ? "u" : "kg"; };

  // Fecha de actualización
  var upd = $("[data-updated]");
  if (upd) {
    var d = new Date();
    upd.textContent = "Actualizado hoy, " + d.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" }) + " · precio por kilo";
  }

  // Pizarra
  var state = { cat: "todos", q: "" };
  var cart = {};
  var chips = $("[data-chips]");
  [["todos", "Todo"]].concat(CATS).forEach(function (c) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = c[1]; b.dataset.cat = c[0];
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", c[0] === "todos" ? "true" : "false");
    b.addEventListener("click", function () { state.cat = c[0]; renderBoard(); });
    chips.appendChild(b);
  });
  $("[data-search]").addEventListener("input", function (e) { state.q = slug(e.target.value.trim()); renderBoard(); });

  function renderBoard() {
    $$(".chip", chips).forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.cat === state.cat)); });
    var board = $("[data-board]");
    board.innerHTML = "";
    var shown = 0;
    CATS.forEach(function (c) {
      if (state.cat !== "todos" && state.cat !== c[0]) return;
      var rows = ITEMS.filter(function (it) { return it[0] === c[0] && (!state.q || slug(it[1]).indexOf(state.q) > -1); });
      if (!rows.length) return;
      shown += rows.length;
      var col = document.createElement("div");
      col.className = "board-col";
      col.innerHTML = '<h3 class="board-cat">' + c[1] + "</h3>";
      var ul = document.createElement("ul");
      rows.forEach(function (it) {
        var id = slug(it[1]);
        var li = document.createElement("li");
        li.className = "row";
        li.innerHTML =
          '<span class="r-name"></span><span class="r-dots" aria-hidden="true"></span>' +
          '<span class="r-price"></span>' +
          '<button type="button" class="add" aria-label=""><span aria-hidden="true">+</span></button>';
        $(".r-name", li).textContent = it[1];
        if (it[3]) { var t = document.createElement("small"); t.className = it[3] === "Oferta" ? "tag hot" : "tag"; t.textContent = it[3]; $(".r-name", li).appendChild(t); }
        $(".r-price", li).textContent = money(it[2]);
        var add = $(".add", li);
        add.setAttribute("aria-label", "Agregar " + it[1] + " al pedido");
        if (cart[id]) add.classList.add("in");
        add.addEventListener("click", function () { addItem(it); add.classList.add("in"); });
        ul.appendChild(li);
      });
      col.appendChild(ul);
      board.appendChild(col);
    });
    $("[data-empty]").hidden = shown > 0;
  }

  // Pedido
  function addItem(it) {
    var id = slug(it[1]);
    var step = unitOf(it) === "kg" ? 0.5 : 1;
    if (cart[id]) cart[id].qty += step;
    else cart[id] = { name: it[1], price: it[2], qty: unitOf(it) === "kg" ? 1 : 1, unit: unitOf(it), step: step };
    renderCart();
    toast(it[1] + " agregado al pedido");
  }
  function fmtQty(l) { return l.unit === "kg" ? (l.qty % 1 ? l.qty.toFixed(1).replace(".", ",") : l.qty) + " kg" : l.qty + " u."; }
  function renderCart() {
    var ids = Object.keys(cart);
    $$("[data-count]").forEach(function (el) { el.textContent = ids.length; });
    $$(".fab").forEach(function (f) { f.classList.toggle("show", ids.length > 0); });
    var ul = $("[data-lines]");
    ul.innerHTML = "";
    var total = 0;
    ids.forEach(function (id) {
      var l = cart[id];
      total += l.qty * l.price;
      var li = document.createElement("li");
      li.className = "line";
      li.innerHTML = '<span class="l-name"></span><div class="qty"><button type="button" data-d="-">−</button><output></output><button type="button" data-d="+">+</button></div><span class="l-sub"></span>';
      $(".l-name", li).textContent = l.name;
      $("output", li).textContent = fmtQty(l);
      $(".l-sub", li).textContent = money(l.qty * l.price);
      $$("button", li).forEach(function (b) {
        b.setAttribute("aria-label", (b.dataset.d === "+" ? "Sumar " : "Restar ") + l.name);
        b.addEventListener("click", function () {
          l.qty += b.dataset.d === "+" ? l.step : -l.step;
          if (l.qty <= 0) delete cart[id];
          renderCart(); renderBoard();
        });
      });
      ul.appendChild(li);
    });
    $("[data-empty-cart]").hidden = ids.length > 0;
    $("[data-total]").textContent = money(total);
  }

  var sel = $("[data-branch-select]");
  BRANCHES.forEach(function (b) { var o = document.createElement("option"); o.value = b.id; o.textContent = b.name; sel.appendChild(o); });

  var drawer = $("[data-drawer]");
  var lastFocus = null;
  function openCart() { lastFocus = document.activeElement; drawer.hidden = false; document.body.classList.add("lock"); $(".x", drawer).focus(); }
  function closeCart() { drawer.hidden = true; document.body.classList.remove("lock"); if (lastFocus) lastFocus.focus(); }
  $$("[data-open-cart]").forEach(function (b) { b.addEventListener("click", openCart); });
  $$("[data-close-cart]").forEach(function (b) { b.addEventListener("click", closeCart); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !drawer.hidden) closeCart(); });

  $("[data-send]").addEventListener("click", function () {
    var ids = Object.keys(cart);
    if (!ids.length) { toast("Agregá al menos un corte"); return; }
    var b = BRANCHES.filter(function (x) { return x.id === sel.value; })[0];
    var name = $("[data-name]").value.trim();
    var when = $("[data-when]").value.trim();
    var txt = "Hola El Corte" + (name ? ", soy " + name : "") + ". Quiero hacer este pedido para retirar en " + b.name + ":\n";
    ids.forEach(function (id) { txt += "• " + fmtQty(cart[id]) + " de " + cart[id].name + "\n"; });
    if (when) txt += "Lo retiro: " + when + "\n";
    txt += "¡Gracias!";
    window.open("https://api.whatsapp.com/send?text=" + encodeURIComponent(txt), "_blank", "noopener");
  });

  // Sucursales + abierto ahora
  function status(b) {
    var d = new Date();
    var m = d.getHours() * 60 + d.getMinutes();
    var open = (m >= 480 && m < 780) || (m >= b.pm && m < 1230);
    var next;
    if (open) next = m < 780 ? "cierra a las 13" : "cierra a las 20:30";
    else if (m < 480) next = "abre a las 8";
    else if (m < b.pm) next = "abre a las " + Math.floor(b.pm / 60) + (b.pm % 60 ? ":" + b.pm % 60 : "");
    else next = "abre mañana a las 8";
    if (d.getDay() === 0) { open = false; next = "domingo: consultá"; }
    return { open: open, next: next };
  }
  var mapEl = $("[data-map]");
  function renderBranches(activeId) {
    var list = $("[data-branches]");
    list.innerHTML = "";
    BRANCHES.forEach(function (b) {
      var s = status(b);
      var card = document.createElement("article");
      card.className = "branch" + (b.id === activeId ? " active" : "");
      var q = encodeURIComponent(b.name + ", Resistencia, Chaco");
      card.innerHTML =
        '<button type="button" class="b-main"><span class="b-name"></span>' +
        '<span class="b-meta"><span class="dot ' + (s.open ? "on" : "off") + '"></span>' + (s.open ? "Abierto" : "Cerrado") + " · " + s.next + "</span>" +
        "</button>" +
        '<div class="b-links"><a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + q + '">Cómo llegar ↗</a>' +
        (b.tel ? '<a href="tel:' + b.tel + '">Llamar ' + b.telTxt + "</a>" : "") +
        '<button type="button" class="b-order">Pedir acá</button></div>';
      $(".b-name", card).textContent = b.name;
      $(".b-main", card).addEventListener("click", function () {
        mapEl.src = "https://maps.google.com/maps?q=" + q + "&z=15&output=embed";
        renderBranches(b.id);
      });
      $(".b-order", card).addEventListener("click", function () { sel.value = b.id; openCart(); });
      list.appendChild(card);
    });
  }
  function renderNow() {
    var row = $("[data-now]");
    row.innerHTML = '<span class="now-lbl">Ahora</span>';
    BRANCHES.forEach(function (b) {
      var s = status(b);
      var a = document.createElement("a");
      a.href = "#sucursales"; a.className = "now-item";
      a.innerHTML = '<span class="dot ' + (s.open ? "on" : "off") + '"></span><b></b><span>' + (s.open ? "Abierto" : "Cerrado") + "</span>";
      $("b", a).textContent = b.name;
      row.appendChild(a);
    });
  }

  var tId;
  function toast(msg) {
    var t = $("[data-toast]");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(tId); tId = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  renderBoard(); renderCart(); renderBranches("laprida"); renderNow();
  setInterval(function () { renderNow(); }, 60000);
})();
