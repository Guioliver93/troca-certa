const categories = [
  { id: "roupas", name: "Roupas", icon: "bi-bag" },
  { id: "livros", name: "Livros", icon: "bi-book" },
  { id: "eletronicos", name: "Eletrônicos", icon: "bi-laptop" },
  { id: "moveis", name: "Móveis", icon: "bi-lamp" },
  { id: "utensilios", name: "Utensílios", icon: "bi-cup-hot" },
  { id: "maquinas", name: "Máquinas", icon: "bi-gear" },
  { id: "madeira", name: "Madeira", icon: "bi-tree" },
  { id: "entulho", name: "Entulho", icon: "bi-bricks" },
  { id: "sucata", name: "Sucata", icon: "bi-recycle" },
  { id: "construcao", name: "Construção", icon: "bi-building" },
  { id: "outros", name: "Outros", icon: "bi-box" },
];

let currentUser = null;
let currentProposalTab = "received";
let tempPhotos = [];

function getUsers() {
  return JSON.parse(localStorage.getItem("tc_users") || "[]");
}
function saveUsers(u) {
  localStorage.setItem("tc_users", JSON.stringify(u));
}
function getItems() {
  return JSON.parse(localStorage.getItem("tc_items") || "[]");
}
function saveItems(i) {
  localStorage.setItem("tc_items", JSON.stringify(i));
}
function getProposals() {
  return JSON.parse(localStorage.getItem("tc_proposals") || "[]");
}
function saveProposals(p) {
  localStorage.setItem("tc_proposals", JSON.stringify(p));
}

function showPage(page) {
  if (
    ["newItem", "myItems", "profile", "proposals"].includes(page) &&
    !currentUser
  ) {
    showPage("login");
    return;
  }
  document
    .querySelectorAll("[data-page]")
    .forEach((p) => p.classList.remove("active"));
  document.querySelector(`[data-page="${page}"]`).classList.add("active");
  window.scrollTo(0, 0);
  if (page === "explore") renderExploreItems();
  if (page === "myItems") renderMyItems();
  if (page === "profile") loadProfile();
  if (page === "proposals") renderProposals();
  if (page === "home") {
    renderRecentItems();
    renderHomeCategories();
  }
  if (page === "newItem") resetNewItemForm();
}

function updateNavbar() {
  const navAuth = document.getElementById("navAuth");
  const navUser = document.getElementById("navUser");
  if (currentUser) {
    navAuth.classList.add("d-none");
    navUser.classList.remove("d-none");
    document.getElementById("userMenuName").textContent =
      currentUser.name.split(" ")[0];
    updateNotificationBadge();
  } else {
    navAuth.classList.remove("d-none");
    navUser.classList.add("d-none");
  }
}

function updateNotificationBadge() {
  const proposals = getProposals().filter(
    (p) => p.ownerId === currentUser?.id && p.status === "pending"
  );
  const badge = document.getElementById("notifBadge");
  if (proposals.length > 0) {
    badge.textContent = proposals.length;
    badge.classList.remove("d-none");
  } else {
    badge.classList.add("d-none");
  }
}

// AUTH
document
  .getElementById("registerForm")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    const pwd = document.getElementById("regPassword").value;
    if (pwd !== document.getElementById("regPassword2").value) {
      alert("As senhas não coincidem!");
      return;
    }
    const users = getUsers();
    const email = document.getElementById("regEmail").value;
    if (users.find((u) => u.email === email)) {
      alert("Este e-mail já está cadastrado!");
      return;
    }
    const user = {
      id: Date.now().toString(),
      name: document.getElementById("regName").value,
      email: email,
      phone: document.getElementById("regPhone").value,
      password: pwd,
      bio: "",
      address: {
        cep: document.getElementById("regCep").value,
        street: document.getElementById("regStreet").value,
        number: document.getElementById("regNumber").value,
        neighborhood: document.getElementById("regNeighborhood").value,
        city: document.getElementById("regCity").value,
      },
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    saveUsers(users);
    currentUser = user;
    localStorage.setItem("tc_currentUser", JSON.stringify(user));
    updateNavbar();
    showPage("home");
    alert("Conta criada com sucesso!");
  });

document.getElementById("loginForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value;
  const pwd = document.getElementById("loginPassword").value;
  const users = getUsers();
  const user = users.find((u) => u.email === email && u.password === pwd);
  if (user) {
    currentUser = user;
    localStorage.setItem("tc_currentUser", JSON.stringify(user));
    updateNavbar();
    showPage("home");
  } else {
    alert("E-mail ou senha incorretos!");
  }
});

function logout() {
  currentUser = null;
  localStorage.removeItem("tc_currentUser");
  updateNavbar();
  showPage("home");
}

// PROFILE
function loadProfile() {
  if (!currentUser) return;
  document.getElementById("profileName").textContent = currentUser.name;
  document.getElementById("profileAvatar").textContent = currentUser.name
    .charAt(0)
    .toUpperCase();
  document.getElementById("profName").value = currentUser.name;
  document.getElementById("profPhone").value = currentUser.phone;
  document.getElementById("profEmail").value = currentUser.email;
  document.getElementById("profBio").value = currentUser.bio || "";
  document.getElementById("profCep").value = currentUser.address?.cep || "";
  document.getElementById("profStreet").value =
    currentUser.address?.street || "";
  document.getElementById("profNumber").value =
    currentUser.address?.number || "";
  document.getElementById("profNeighborhood").value =
    currentUser.address?.neighborhood || "";
  document.getElementById("profCity").value = currentUser.address?.city || "";
}

document.getElementById("profileForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === currentUser.id);
  users[idx] = {
    ...users[idx],
    name: document.getElementById("profName").value,
    phone: document.getElementById("profPhone").value,
    bio: document.getElementById("profBio").value,
    address: {
      cep: document.getElementById("profCep").value,
      street: document.getElementById("profStreet").value,
      number: document.getElementById("profNumber").value,
      neighborhood: document.getElementById("profNeighborhood").value,
      city: document.getElementById("profCity").value,
    },
  };
  saveUsers(users);
  currentUser = users[idx];
  localStorage.setItem("tc_currentUser", JSON.stringify(currentUser));
  updateNavbar();
  alert("Perfil atualizado!");
});

// ITEMS
function handlePhotos(input) {
  const files = Array.from(input.files).slice(0, 4);
  tempPhotos = [];
  const container = document.getElementById("photoPreviewContainer");
  container.innerHTML = "";
  files.forEach((file, i) => {
    const reader = new FileReader();
    reader.onload = function (e) {
      tempPhotos.push(e.target.result);
      const div = document.createElement("div");
      div.className = "col-6 col-md-3";
      div.innerHTML = `<div class="photo-preview"><img src="${
        e.target.result
      }" alt="Foto ${i + 1}"></div>`;
      container.appendChild(div);
      if (tempPhotos.length < 4) {
        const addDiv = document.createElement("div");
        addDiv.className = "col-6 col-md-3";
        addDiv.innerHTML = `<div class="photo-preview" onclick="document.getElementById('photoInput').click()"><i class="bi bi-plus-lg fs-1 text-muted"></i></div>`;
        container.appendChild(addDiv);
      }
    };
    reader.readAsDataURL(file);
  });
  if (files.length === 0) {
    container.innerHTML = `<div class="col-6 col-md-3"><div class="photo-preview" onclick="document.getElementById('photoInput').click()"><i class="bi bi-camera fs-1 text-muted"></i></div></div>`;
  }
}

function resetNewItemForm() {
  document.getElementById("newItemForm").reset();
  tempPhotos = [];
  document.getElementById(
    "photoPreviewContainer"
  ).innerHTML = `<div class="col-6 col-md-3"><div class="photo-preview" onclick="document.getElementById('photoInput').click()"><i class="bi bi-camera fs-1 text-muted"></i></div></div>`;
  document.getElementById("customAddressFields").style.display = "none";
  document.getElementById("priceField").style.display = "none";
}

function toggleAddressFields() {
  const useProfile = document.getElementById("useProfileAddress").checked;
  document.getElementById("customAddressFields").style.display = useProfile
    ? "none"
    : "block";
}

document.getElementById("itemType").addEventListener("change", function () {
  document.getElementById("priceField").style.display =
    this.value === "venda" ? "block" : "none";
});

document.getElementById("newItemForm").addEventListener("submit", function (e) {
  e.preventDefault();
  if (tempPhotos.length === 0) {
    alert("Adicione pelo menos uma foto!");
    return;
  }
  const useProfileAddr = document.getElementById("useProfileAddress").checked;
  const address = useProfileAddr
    ? currentUser.address
    : {
        cep: document.getElementById("itemCep").value,
        street: document.getElementById("itemStreet").value,
        number: document.getElementById("itemNumber").value,
        neighborhood: document.getElementById("itemNeighborhood").value,
        city: document.getElementById("itemCity").value,
      };
  const item = {
    id: Date.now().toString(),
    userId: currentUser.id,
    userName: currentUser.name,
    title: document.getElementById("itemTitle").value,
    category: document.getElementById("itemCategory").value,
    description: document.getElementById("itemDescription").value,
    volume: document.getElementById("itemVolume").value,
    condition: document.getElementById("itemCondition").value,
    type: document.getElementById("itemType").value,
    price: document.getElementById("itemPrice").value || null,
    photos: tempPhotos,
    address: address,
    status: "active",
    createdAt: new Date().toISOString(),
  };
  const items = getItems();
  items.unshift(item);
  saveItems(items);
  alert("Anúncio publicado com sucesso!");
  showPage("myItems");
});

function renderItemCard(item, showActions = false) {
  const cat = categories.find((c) => c.id === item.category);
  const typeLabel = { doacao: "Doação", venda: "Venda", troca: "Troca" };
  const condLabel = {
    novo: "Novo",
    seminovo: "Seminovo",
    usado: "Usado",
    "precisa-reparo": "Precisa Reparo",
  };
  return `
        <div class="col-md-6 col-lg-4">
          <div class="card-dark item-card h-100">
            <img src="${item.photos[0]}" alt="${
    item.title
  }" onclick="showItemDetail('${item.id}')">
            <div class="p-3">
              <div class="d-flex justify-content-between align-items-start mb-2">
                <span class="badge badge-category"><i class="${
                  cat?.icon
                } me-1"></i>${cat?.name}</span>
                <span class="badge badge-status">${typeLabel[item.type]}</span>
              </div>
              <h5 class="mb-1" style="cursor:pointer" onclick="showItemDetail('${
                item.id
              }')">${item.title}</h5>
              <p class="text-muted small mb-2"><i class="bi bi-geo-alt me-1"></i>${
                item.address?.city || "Não informado"
              }</p>
              ${
                item.type === "venda" && item.price
                  ? `<p class="mb-2" style="color: var(--accent-green); font-weight: 700;">R$ ${parseFloat(
                      item.price
                    ).toFixed(2)}</p>`
                  : ""
              }
              <p class="small text-muted mb-0">${condLabel[item.condition]} • ${
    item.volume || "Não informado"
  }</p>
              ${
                showActions
                  ? `
                <div class="mt-3 d-flex gap-2">
                  <button class="btn btn-sm btn-outline-light" onclick="editItem('${item.id}')"><i class="bi bi-pencil"></i></button>
                  <button class="btn btn-sm btn-danger-custom" onclick="deleteItem('${item.id}')"><i class="bi bi-trash"></i></button>
                </div>
              `
                  : ""
              }
            </div>
          </div>
        </div>
      `;
}

function renderRecentItems() {
  const items = getItems()
    .filter((i) => i.status === "active")
    .slice(0, 6);
  document.getElementById("recentItems").innerHTML = items.length
    ? items.map((i) => renderItemCard(i)).join("")
    : '<div class="col-12 text-center text-muted">Nenhum anúncio disponível ainda.</div>';
}

function renderExploreItems() {
  const items = getItems().filter((i) => i.status === "active");
  document.getElementById("exploreItems").innerHTML = items.length
    ? items.map((i) => renderItemCard(i)).join("")
    : '<div class="col-12 text-center text-muted">Nenhum anúncio encontrado.</div>';
}

function renderMyItems() {
  const items = getItems().filter((i) => i.userId === currentUser?.id);
  document.getElementById("myItemsList").innerHTML = items.length
    ? items.map((i) => renderItemCard(i, true)).join("")
    : '<div class="col-12 text-center text-muted">Você ainda não tem anúncios.</div>';
}

function filterItems() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const category = document.getElementById("filterCategory").value;
  let items = getItems().filter((i) => i.status === "active");
  if (search)
    items = items.filter(
      (i) =>
        i.title.toLowerCase().includes(search) ||
        i.description.toLowerCase().includes(search)
    );
  if (category) items = items.filter((i) => i.category === category);
  document.getElementById("exploreItems").innerHTML = items.length
    ? items.map((i) => renderItemCard(i)).join("")
    : '<div class="col-12 text-center text-muted">Nenhum item encontrado.</div>';
}

function deleteItem(id) {
  if (!confirm("Tem certeza que deseja excluir este anúncio?")) return;
  const items = getItems().filter((i) => i.id !== id);
  saveItems(items);
  renderMyItems();
}

function showItemDetail(id) {
  const item = getItems().find((i) => i.id === id);
  if (!item) return;
  const cat = categories.find((c) => c.id === item.category);
  const typeLabel = { doacao: "Doação", venda: "Venda", troca: "Troca" };
  const condLabel = {
    novo: "Novo",
    seminovo: "Seminovo",
    usado: "Usado",
    "precisa-reparo": "Precisa Reparo",
  };
  const user = getUsers().find((u) => u.id === item.userId);
  document.getElementById("modalItemTitle").textContent = item.title;
  document.getElementById("modalItemBody").innerHTML = `
        <div class="row">
          <div class="col-md-6 mb-3">
            <div id="carouselItem" class="carousel slide" data-bs-ride="carousel">
              <div class="carousel-inner">
                ${item.photos
                  .map(
                    (p, i) =>
                      `<div class="carousel-item ${
                        i === 0 ? "active" : ""
                      }"><img src="${p}" class="d-block w-100" style="height:250px;object-fit:cover;border-radius:8px;"></div>`
                  )
                  .join("")}
              </div>
              ${
                item.photos.length > 1
                  ? `
                <button class="carousel-control-prev" type="button" data-bs-target="#carouselItem" data-bs-slide="prev"><span class="carousel-control-prev-icon"></span></button>
                <button class="carousel-control-next" type="button" data-bs-target="#carouselItem" data-bs-slide="next"><span class="carousel-control-next-icon"></span></button>
              `
                  : ""
              }
            </div>
          </div>
          <div class="col-md-6">
            <span class="badge badge-category mb-2"><i class="${
              cat?.icon
            } me-1"></i>${cat?.name}</span>
            <span class="badge badge-status mb-2">${typeLabel[item.type]}</span>
            ${
              item.type === "venda" && item.price
                ? `<h4 style="color: var(--accent-green)">R$ ${parseFloat(
                    item.price
                  ).toFixed(2)}</h4>`
                : ""
            }
            <p>${item.description || "Sem descrição"}</p>
            <p class="small"><strong>Condição:</strong> ${
              condLabel[item.condition]
            }</p>
            <p class="small"><strong>Volume:</strong> ${
              item.volume || "Não informado"
            }</p>
            <hr style="border-color:#555">
            <p class="small"><i class="bi bi-person me-1"></i><strong>Anunciante:</strong> ${
              user?.name || "Desconhecido"
            }</p>
            <p class="small"><i class="bi bi-geo-alt me-1"></i>${
              item.address?.street || ""
            }, ${item.address?.number || ""} - ${
    item.address?.neighborhood || ""
  }, ${item.address?.city || ""}</p>
          </div>
        </div>
      `;
  const isOwner = currentUser && item.userId === currentUser.id;
  document.getElementById("modalItemFooter").innerHTML = isOwner
    ? `<button class="btn btn-outline-light" data-bs-dismiss="modal">Fechar</button>`
    : `
        <button class="btn btn-outline-light" data-bs-dismiss="modal">Fechar</button>
        <button class="btn btn-accent" onclick="openProposalModal('${
          item.id
        }')" ${
        !currentUser ? 'disabled title="Faça login para enviar proposta"' : ""
      }><i class="bi bi-chat-dots me-2"></i>Fazer Proposta</button>
      `;
  new bootstrap.Modal(document.getElementById("itemDetailModal")).show();
}

// PROPOSALS
function openProposalModal(itemId) {
  bootstrap.Modal.getInstance(
    document.getElementById("itemDetailModal")
  )?.hide();
  document.getElementById("proposalItemId").value = itemId;
  document.getElementById("proposalMessage").value = "";
  document.getElementById("proposalValue").value = "";
  new bootstrap.Modal(document.getElementById("proposalModal")).show();
}

document
  .getElementById("proposalForm")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    const itemId = document.getElementById("proposalItemId").value;
    const item = getItems().find((i) => i.id === itemId);
    const proposal = {
      id: Date.now().toString(),
      itemId: itemId,
      itemTitle: item.title,
      ownerId: item.userId,
      ownerName: item.userName,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderPhone: currentUser.phone,
      message: document.getElementById("proposalMessage").value,
      value: document.getElementById("proposalValue").value || null,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    const proposals = getProposals();
    proposals.unshift(proposal);
    saveProposals(proposals);
    bootstrap.Modal.getInstance(
      document.getElementById("proposalModal")
    ).hide();
    updateNotificationBadge();
    alert("Proposta enviada com sucesso!");
  });

function showProposalTab(tab, el) {
  currentProposalTab = tab;
  document
    .querySelectorAll(".tab-custom .nav-link")
    .forEach((l) => l.classList.remove("active"));
  el.classList.add("active");
  renderProposals();
}

function renderProposals() {
  const proposals = getProposals();
  const filtered =
    currentProposalTab === "received"
      ? proposals.filter((p) => p.ownerId === currentUser?.id)
      : proposals.filter((p) => p.senderId === currentUser?.id);
  const statusLabel = {
    pending: "Pendente",
    accepted: "Aceita",
    rejected: "Recusada",
  };
  const statusClass = {
    pending: "bg-warning text-dark",
    accepted: "bg-success",
    rejected: "bg-danger",
  };
  document.getElementById("proposalsList").innerHTML = filtered.length
    ? filtered
        .map(
          (p) => `
        <div class="card-dark p-3 mb-3 proposal-card">
          <div class="d-flex justify-content-between align-items-start flex-wrap gap-2">
            <div>
              <h6 class="mb-1">${p.itemTitle}</h6>
              <p class="small text-muted mb-1">${
                currentProposalTab === "received"
                  ? `De: ${p.senderName}`
                  : `Para: ${p.ownerName}`
              }</p>
              <p class="mb-1">${p.message}</p>
              ${
                p.value
                  ? `<p class="mb-0" style="color: var(--accent-green)"><strong>Valor:</strong> R$ ${parseFloat(
                      p.value
                    ).toFixed(2)}</p>`
                  : ""
              }
            </div>
            <div class="text-end">
              <span class="badge ${statusClass[p.status]} mb-2">${
            statusLabel[p.status]
          }</span>
              ${
                currentProposalTab === "received" && p.status === "pending"
                  ? `
                <div class="d-flex gap-1 mt-2">
                  <button class="btn btn-sm btn-accent" onclick="respondProposal('${p.id}', 'accepted')"><i class="bi bi-check"></i></button>
                  <button class="btn btn-sm btn-danger-custom" onclick="respondProposal('${p.id}', 'rejected')"><i class="bi bi-x"></i></button>
                </div>
              `
                  : ""
              }
              ${
                p.status === "accepted" && currentProposalTab === "received"
                  ? `<p class="small mt-2 mb-0"><i class="bi bi-phone me-1"></i>${p.senderPhone}</p>`
                  : ""
              }
            </div>
          </div>
        </div>
      `
        )
        .join("")
    : `<div class="text-center text-muted">Nenhuma proposta ${
        currentProposalTab === "received" ? "recebida" : "enviada"
      }.</div>`;
}

function respondProposal(id, status) {
  const proposals = getProposals();
  const idx = proposals.findIndex((p) => p.id === id);
  proposals[idx].status = status;
  saveProposals(proposals);
  updateNotificationBadge();
  renderProposals();
  alert(
    status === "accepted"
      ? "Proposta aceita! O contato do interessado está disponível."
      : "Proposta recusada."
  );
}

// CATEGORIES
function renderHomeCategories() {
  document.getElementById("homeCategories").innerHTML = categories
    .map(
      (c) => `
        <div class="category-btn" onclick="goToCategory('${c.id}')">
          <i class="bi ${c.icon}"></i>
          <span>${c.name}</span>
        </div>
      `
    )
    .join("");
}

function goToCategory(catId) {
  showPage("explore");
  document.getElementById("filterCategory").value = catId;
  filterItems();
}

function populateCategorySelects() {
  const html = categories
    .map((c) => `<option value="${c.id}">${c.name}</option>`)
    .join("");
  document.getElementById("itemCategory").innerHTML = html;
  document.getElementById(
    "filterCategory"
  ).innerHTML = `<option value="">Todas as categorias</option>${html}`;
}

// INIT
function init() {
  const saved = localStorage.getItem("tc_currentUser");
  if (saved) {
    currentUser = JSON.parse(saved);
    const users = getUsers();
    const fresh = users.find((u) => u.id === currentUser.id);
    if (fresh) currentUser = fresh;
  }
  updateNavbar();
  populateCategorySelects();
  renderHomeCategories();
  renderRecentItems();
}

init();
