let currentUser = null;
let currentService = null;
let conversationHistory = [];
let servicesData = [];

const API_BASE = 'http://localhost:8081/api';

document.addEventListener('DOMContentLoaded', () => {
  initAuth();
  initAIChat();
  initModals();
  initUserCenter();
  initServiceDetail();
  initBooking();
  initReview();
  initCarousel();
  initContactForm();
  loadServices();
  loadConsultations();
  setMinDate();
});

function initCarousel() {
  const items = document.querySelectorAll('.carousel-item');
  const indicators = document.querySelectorAll('.indicator');
  const prevBtn = document.getElementById('carouselPrev');
  const nextBtn = document.getElementById('carouselNext');
  let currentIndex = 0;

  function showSlide(index) {
    items.forEach((item, i) => {
      item.classList.toggle('active', i === index);
    });
    indicators.forEach((indicator, i) => {
      indicator.classList.toggle('active', i === index);
    });
    currentIndex = index;
  }

  function nextSlide() {
    const newIndex = (currentIndex + 1) % items.length;
    showSlide(newIndex);
  }

  function prevSlide() {
    const newIndex = (currentIndex - 1 + items.length) % items.length;
    showSlide(newIndex);
  }

  prevBtn.addEventListener('click', prevSlide);
  nextBtn.addEventListener('click', nextSlide);

  indicators.forEach((indicator, index) => {
    indicator.addEventListener('click', () => showSlide(index));
  });

  setInterval(nextSlide, 5000);
}

function initContactForm() {
  const form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('contactName').value;
      const phone = document.getElementById('contactPhone').value;
      const message = document.getElementById('contactMessage').value;
      const resultEl = document.getElementById('contactMessageResult');

      if (!name || !phone) {
        resultEl.textContent = '请填写姓名和联系电话';
        resultEl.className = 'modal-message error';
        return;
      }

      if (!message) {
        resultEl.textContent = '请填写咨询内容';
        resultEl.className = 'modal-message error';
        return;
      }

      try {
        const response = await fetch(`${API_BASE}/consultations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: currentUser?.id || null,
            name,
            phone,
            message
          })
        });
        const data = await response.json();

        if (data.success) {
          resultEl.textContent = data.message;
          resultEl.className = 'modal-message success';
          form.reset();
          loadConsultations();
        } else {
          resultEl.textContent = data.message;
          resultEl.className = 'modal-message error';
        }
      } catch (error) {
        resultEl.textContent = '提交失败，请稍后重试';
        resultEl.className = 'modal-message error';
      }

      setTimeout(() => {
        resultEl.textContent = '';
        resultEl.className = 'modal-message';
      }, 3000);
    });
  }
}

async function loadConsultations() {
  const listEl = document.getElementById('consultationList');
  if (!listEl) return;

  try {
    const response = await fetch(`${API_BASE}/consultations${currentUser ? `?userId=${currentUser.id}` : ''}`);
    const consultations = await response.json();

    if (consultations.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <span>📝</span>
          <p>暂无咨询记录</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = consultations.map(c => `
      <div class="consultation-item">
        <div class="consultation-header">
          <span class="consultation-name">${c.name}</span>
          <span class="consultation-status ${c.status === '已回复' ? 'replied' : 'pending'}">${c.status}</span>
        </div>
        <div class="consultation-message">${c.message}</div>
        ${c.reply ? `
          <div class="consultation-reply">
            <div class="consultation-reply-title">📩 回复：</div>
            <p>${c.reply}</p>
          </div>
        ` : ''}
        <div class="consultation-date">提交时间：${c.createdAt}</div>
        ${c.repliedAt ? `<div class="consultation-date">回复时间：${c.repliedAt}</div>` : ''}
      </div>
    `).join('');
  } catch (error) {
    console.error('加载咨询记录失败:', error);
  }
}

function setMinDate() {
  const dateInput = document.getElementById('bookingDate');
  const today = new Date().toISOString().split('T')[0];
  dateInput.setAttribute('min', today);
}

async function loadServices() {
  try {
    const response = await fetch(`${API_BASE}/services`);
    servicesData = await response.json();
    renderServices(servicesData);
    await loadCategories();
  } catch (error) {
    console.error('加载服务失败:', error);
  }
}

async function loadCategories() {
  try {
    const response = await fetch(`${API_BASE}/services/categories`);
    const categories = await response.json();
    const container = document.querySelector('.categories');
    categories.forEach(category => {
      const btn = document.createElement('button');
      btn.className = 'category-btn';
      btn.dataset.category = category;
      btn.textContent = category;
      btn.onclick = () => filterByCategory(category);
      container.appendChild(btn);
    });
  } catch (error) {
    console.error('加载分类失败:', error);
  }
}

function filterByCategory(category) {
  document.querySelectorAll('.category-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.category === category || (category === 'all' && btn.dataset.category === 'all'));
  });

  if (category === 'all') {
    renderServices(servicesData);
  } else {
    const filtered = servicesData.filter(s => s.category === category);
    renderServices(filtered);
  }
}

function renderServices(services) {
  const grid = document.querySelector('.services-grid');
  grid.innerHTML = '';

  services.forEach(service => {
    const card = document.createElement('div');
    card.className = 'service-card';
    card.innerHTML = `
      <div class="service-card-header">
        <div class="service-icon">${service.imageUrl ? `<img src="${service.imageUrl}" alt="${service.name}">` : '🏠'}</div>
        <div class="service-info">
          <h3>${service.name}</h3>
          <span class="service-category">${service.category}</span>
        </div>
      </div>
      <p>${service.description.substring(0, 80)}...</p>
      <div class="service-card-footer">
        <span class="service-price">¥${service.price}/次</span>
        <span class="service-rating">${getStars(0)} <span>(0)</span></span>
      </div>
      <div class="service-actions">
        <button class="btn-secondary" onclick="viewServiceDetail(${service.id})">查看详情</button>
        <button class="btn-primary" onclick="bookService(${service.id})">立即预约</button>
      </div>
    `;
    grid.appendChild(card);
  });

  loadRatings(services);
}

async function loadRatings(services) {
  for (const service of services) {
    try {
      const response = await fetch(`${API_BASE}/services/${service.id}`);
      const data = await response.json();
      const card = document.querySelector(`.service-card:nth-child(${services.indexOf(service) + 1})`);
      if (card) {
        const ratingHtml = `${getStars(data.avgRating || 0)} <span>(${data.reviewCount || 0})</span>`;
        card.querySelector('.service-rating').innerHTML = ratingHtml;
      }
    } catch (error) {
      console.error('加载评分失败:', error);
    }
  }
}

function getStars(rating) {
  const fullStars = Math.floor(rating);
  const emptyStars = 5 - fullStars;
  return '★'.repeat(fullStars) + '☆'.repeat(emptyStars);
}

function initAuth() {
  document.getElementById('loginBtn').onclick = () => showModal('loginModal');
  document.getElementById('registerBtn').onclick = () => showModal('registerModal');
  document.getElementById('logoutBtn').onclick = logout;
  document.getElementById('closeLoginModal').onclick = () => hideModal('loginModal');
  document.getElementById('closeRegisterModal').onclick = () => hideModal('registerModal');

  document.getElementById('loginForm').onsubmit = handleLogin;
  document.getElementById('registerForm').onsubmit = handleRegister;

  checkAuthStatus();
}

function checkAuthStatus() {
  const savedUser = localStorage.getItem('zhongzhou_user');
  if (savedUser) {
    currentUser = JSON.parse(savedUser);
    updateUIForLoggedInUser();
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('loginUsername').value;
  const password = document.getElementById('loginPassword').value;
  const messageEl = document.getElementById('loginMessage');

  if (!username || !password) {
    messageEl.textContent = '请输入用户名和密码';
    messageEl.className = 'modal-message error';
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await response.json();

    if (data.success) {
      currentUser = data.user;
      localStorage.setItem('zhongzhou_user', JSON.stringify(currentUser));
      updateUIForLoggedInUser();
      hideModal('loginModal');
      messageEl.textContent = '';
      
      if (currentUser.role === 'admin') {
        window.location.href = 'admin.html';
      }
    } else {
      messageEl.textContent = data.message;
      messageEl.className = 'modal-message error';
    }
  } catch (error) {
    messageEl.textContent = '登录失败，请稍后重试';
    messageEl.className = 'modal-message error';
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const username = document.getElementById('registerUsername').value;
  const password = document.getElementById('registerPassword').value;
  const phone = document.getElementById('registerPhone').value;
  const age = document.getElementById('registerAge').value;
  const address = document.getElementById('registerAddress').value;
  const careLevel = document.getElementById('registerCareLevel').value;
  const messageEl = document.getElementById('registerMessage');

  if (!username || !password || !phone) {
    messageEl.textContent = '请填写用户名、密码和电话';
    messageEl.className = 'modal-message error';
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, phone, age, address, careLevel })
    });
    const data = await response.json();

    if (data.success) {
      currentUser = data.user;
      localStorage.setItem('zhongzhou_user', JSON.stringify(currentUser));
      updateUIForLoggedInUser();
      hideModal('registerModal');
      messageEl.textContent = '';
    } else {
      messageEl.textContent = data.message;
      messageEl.className = 'modal-message error';
    }
  } catch (error) {
    messageEl.textContent = '注册失败，请稍后重试';
    messageEl.className = 'modal-message error';
  }
}

function logout() {
  currentUser = null;
  localStorage.removeItem('zhongzhou_user');
  document.getElementById('authButtons').style.display = 'flex';
  document.getElementById('userInfo').style.display = 'none';
}

function updateUIForLoggedInUser() {
  document.getElementById('authButtons').style.display = 'none';
  document.getElementById('userInfo').style.display = 'flex';
  document.getElementById('usernameDisplay').textContent = currentUser.username;
}

function initAIChat() {
  const toggleBtn = document.getElementById('aiToggleBtn');
  const chatContainer = document.getElementById('aiChatContainer');
  const closeBtn = document.getElementById('closeChat');
  const clearBtn = document.getElementById('clearChat');
  const sendBtn = document.getElementById('sendBtn');
  const chatInput = document.getElementById('chatInput');

  toggleBtn.onclick = () => chatContainer.classList.toggle('active');
  closeBtn.onclick = () => chatContainer.classList.remove('active');
  clearBtn.onclick = clearChat;
  sendBtn.onclick = sendMessage;
  chatInput.onkeypress = (e) => {
    if (e.key === 'Enter') sendMessage();
  };
}

function clearChat() {
  conversationHistory = [];
  const messagesContainer = document.getElementById('chatMessages');
  messagesContainer.innerHTML = `
    <div class="message bot-message">
      <span class="avatar">🤖</span>
      <div class="message-content">
        <p>您好！我是中州养老智能助手，请问有什么可以帮助您的？</p>
      </div>
    </div>
  `;
}

async function sendMessage() {
  const input = document.getElementById('chatInput');
  const message = input.value.trim();
  if (!message) return;

  const messagesContainer = document.getElementById('chatMessages');

  const userMsg = document.createElement('div');
  userMsg.className = 'message user-message';
  userMsg.innerHTML = `
    <span class="avatar">👤</span>
    <div class="message-content"><p>${message}</p></div>
  `;
  messagesContainer.appendChild(userMsg);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
  input.value = '';

  conversationHistory.push({ role: 'user', content: message });

  const typing = document.createElement('div');
  typing.className = 'message bot-message';
  typing.id = 'typingIndicator';
  typing.innerHTML = `
    <span class="avatar">🤖</span>
    <div class="message-content">
      <div class="typing-indicator">
        <span></span><span></span><span></span>
      </div>
    </div>
  `;
  messagesContainer.appendChild(typing);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  try {
    const response = await fetch(`${API_BASE}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: conversationHistory,
        userId: currentUser?.id
      })
    });
    const data = await response.json();
    document.getElementById('typingIndicator')?.remove();

    const botMsg = document.createElement('div');
    botMsg.className = 'message bot-message';
    botMsg.innerHTML = `
      <span class="avatar">🤖</span>
      <div class="message-content"><p>${data.response}</p></div>
    `;
    messagesContainer.appendChild(botMsg);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    conversationHistory.push({ role: 'assistant', content: data.response });
  } catch (error) {
    document.getElementById('typingIndicator')?.remove();
    const errorMsg = document.createElement('div');
    errorMsg.className = 'message bot-message';
    errorMsg.innerHTML = `
      <span class="avatar">🤖</span>
      <div class="message-content"><p>抱歉，服务暂时不可用，请稍后重试。</p></div>
    `;
    messagesContainer.appendChild(errorMsg);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }
}

function initModals() {
  document.querySelectorAll('.modal').forEach(modal => {
    modal.onclick = (e) => {
      if (e.target === modal) hideModal(modal.id);
    };
  });
}

function showModal(modalId) {
  document.getElementById(modalId).classList.add('active');
}

function hideModal(modalId) {
  document.getElementById(modalId).classList.remove('active');
}

function initUserCenter() {
  document.getElementById('userCenterBtn').onclick = openUserCenter;
  document.getElementById('closeUserCenterModal').onclick = () => hideModal('userCenterModal');
  document.getElementById('editProfileBtn').onclick = openEditProfile;
  document.getElementById('closeEditProfileModal').onclick = () => hideModal('editProfileModal');

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });

  document.getElementById('editProfileForm').onsubmit = handleEditProfile;
}

async function openUserCenter() {
  if (!currentUser) {
    showModal('loginModal');
    return;
  }

  showModal('userCenterModal');
  loadUserProfile();
  loadUserOrders();
  loadUserFavorites();
}

function loadUserProfile() {
  document.getElementById('profileUsername').textContent = currentUser.username;
  document.getElementById('profileAge').textContent = currentUser.age || '-';
  document.getElementById('profilePhone').textContent = currentUser.phone;
  document.getElementById('profileAddress').textContent = currentUser.address || '-';
  document.getElementById('profileCareLevel').textContent = currentUser.careLevel;
}

async function loadUserOrders() {
  const ordersList = document.getElementById('ordersList');

  try {
    const response = await fetch(`${API_BASE}/users/${currentUser.id}/orders`);
    const orders = await response.json();

    if (orders.length === 0) {
      ordersList.innerHTML = `
        <div class="empty-state">
          <span>📋</span>
          <p>暂无预约记录</p>
        </div>
      `;
      return;
    }

    ordersList.innerHTML = orders.map(order => `
      <div class="order-item">
        <img src="${order.imageUrl || '🏠'}" alt="${order.serviceName}">
        <div class="order-details">
          <h4>${order.serviceName}</h4>
          <div class="order-meta">
            <span>¥${order.price}</span>
            <span>${order.appointmentDate || '待定'}</span>
            <span>${order.appointmentTime || ''}</span>
          </div>
        </div>
        <span class="order-status ${order.status === '已完成' ? 'completed' : order.status === '已确认' ? 'confirmed' : 'pending'}">${order.status}</span>
        <button class="btn-secondary" onclick="openReviewModal(${order.serviceId}, '${order.serviceName}')">评价</button>
      </div>
    `).join('');
  } catch (error) {
    ordersList.innerHTML = '<div class="empty-state"><p>加载失败</p></div>';
  }
}

async function loadUserFavorites() {
  const favoritesList = document.getElementById('favoritesList');

  try {
    const response = await fetch(`${API_BASE}/users/${currentUser.id}/favorites`);
    const favorites = await response.json();

    if (favorites.length === 0) {
      favoritesList.innerHTML = `
        <div class="empty-state">
          <span>❤️</span>
          <p>暂无收藏</p>
        </div>
      `;
      return;
    }

    favoritesList.innerHTML = favorites.map(service => `
      <div class="favorite-item">
        <img src="${service.imageUrl || '🏠'}" alt="${service.name}">
        <div class="favorite-details">
          <h4>${service.name}</h4>
          <div class="favorite-meta">
            <span>¥${service.price}/次</span>
            <span>${service.category}</span>
          </div>
        </div>
        <button class="btn-secondary" onclick="bookService(${service.id})">预约</button>
        <button class="btn-favorite" onclick="toggleFavorite(${service.id}, this)">♡</button>
      </div>
    `).join('');
  } catch (error) {
    favoritesList.innerHTML = '<div class="empty-state"><p>加载失败</p></div>';
  }
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-content').forEach(tab => {
    tab.style.display = tab.id === `${tabName}Tab` ? 'block' : 'none';
  });
}

function openEditProfile() {
  document.getElementById('editUsername').value = currentUser.username;
  document.getElementById('editAge').value = currentUser.age || '';
  document.getElementById('editPhone').value = currentUser.phone;
  document.getElementById('editAddress').value = currentUser.address || '';
  document.getElementById('editCareLevel').value = currentUser.careLevel;
  showModal('editProfileModal');
}

async function handleEditProfile(e) {
  e.preventDefault();
  const messageEl = document.getElementById('editProfileMessage');

  const updatedData = {
    username: document.getElementById('editUsername').value,
    age: document.getElementById('editAge').value,
    phone: document.getElementById('editPhone').value,
    address: document.getElementById('editAddress').value,
    careLevel: document.getElementById('editCareLevel').value
  };

  try {
    const response = await fetch(`${API_BASE}/users/${currentUser.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedData)
    });
    const data = await response.json();

    if (data.success) {
      currentUser = data.user;
      localStorage.setItem('zhongzhou_user', JSON.stringify(currentUser));
      updateUIForLoggedInUser();
      loadUserProfile();
      hideModal('editProfileModal');
      messageEl.textContent = '';
    } else {
      messageEl.textContent = data.message;
      messageEl.className = 'modal-message error';
    }
  } catch (error) {
    messageEl.textContent = '更新失败，请稍后重试';
    messageEl.className = 'modal-message error';
  }
}

function initServiceDetail() {
  document.getElementById('closeServiceDetailModal').onclick = () => hideModal('serviceDetailModal');
  document.getElementById('favoriteBtn').onclick = handleFavorite;
  document.getElementById('bookNowBtn').onclick = () => {
    hideModal('serviceDetailModal');
    bookService(currentService.id);
  };
}

async function viewServiceDetail(serviceId) {
  try {
    const response = await fetch(`${API_BASE}/services/${serviceId}`);
    currentService = await response.json();

    document.getElementById('detailServiceName').textContent = currentService.name;
    document.getElementById('detailServiceIcon').textContent = currentService.imageUrl || '🏠';
    document.getElementById('detailStars').textContent = getStars(currentService.avgRating);
    document.getElementById('detailRating').textContent = currentService.avgRating;
    document.getElementById('detailReviewCount').textContent = `(${currentService.reviewCount}条评价)`;
    document.getElementById('detailPrice').textContent = `¥${currentService.price}/次`;
    document.getElementById('detailDescription').textContent = currentService.description;

    const featuresContainer = document.getElementById('detailFeatures');
    featuresContainer.innerHTML = (currentService.features || []).map(f => `<span>${f}</span>`).join('');

    const reviewsList = document.getElementById('reviewsList');
    if (currentService.reviews && currentService.reviews.length > 0) {
      reviewsList.innerHTML = currentService.reviews.map(review => `
        <div class="review-item">
          <div class="review-header">
            <span class="review-user">${review.userName}</span>
            <span class="review-rating">${getStars(review.rating)}</span>
          </div>
          <p class="review-comment">${review.comment || ''}</p>
          <p class="review-date">${new Date(review.createdAt).toLocaleDateString()}</p>
        </div>
      `).join('');
    } else {
      reviewsList.innerHTML = '<p style="text-align:center;color:#999;">暂无评价</p>';
    }

    if (currentUser) {
      const favResponse = await fetch(`${API_BASE}/services/favorites/check/${currentUser.id}/${serviceId}`);
      const favData = await favResponse.json();
      updateFavoriteButton(favData.isFavorite);
    }

    showModal('serviceDetailModal');
  } catch (error) {
    console.error('加载服务详情失败:', error);
  }
}

async function handleFavorite() {
  if (!currentUser) {
    hideModal('serviceDetailModal');
    showModal('loginModal');
    return;
  }

  const btn = document.getElementById('favoriteBtn');
  const isFavorited = btn.classList.contains('active');

  try {
    if (isFavorited) {
      await fetch(`${API_BASE}/services/favorite/${currentUser.id}/${currentService.id}`, { method: 'DELETE' });
      updateFavoriteButton(false);
    } else {
      const response = await fetch(`${API_BASE}/services/favorite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, serviceId: currentService.id })
      });
      const data = await response.json();
      if (data.success) {
        updateFavoriteButton(true);
      } else {
        alert(data.message);
      }
    }
  } catch (error) {
    console.error('收藏操作失败:', error);
  }
}

async function toggleFavorite(serviceId, btn) {
  if (!currentUser) {
    showModal('loginModal');
    return;
  }

  const isFavorited = btn.classList.contains('active');

  try {
    if (isFavorited) {
      await fetch(`${API_BASE}/services/favorite/${currentUser.id}/${serviceId}`, { method: 'DELETE' });
      btn.classList.remove('active');
      btn.textContent = '♡';
    } else {
      const response = await fetch(`${API_BASE}/services/favorite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, serviceId })
      });
      const data = await response.json();
      if (data.success) {
        btn.classList.add('active');
        btn.textContent = '♥';
      }
    }
  } catch (error) {
    console.error('收藏操作失败:', error);
  }
}

function updateFavoriteButton(isFavorite) {
  const btn = document.getElementById('favoriteBtn');
  if (isFavorite) {
    btn.classList.add('active');
    btn.textContent = '♥ 已收藏';
  } else {
    btn.classList.remove('active');
    btn.textContent = '♡ 收藏';
  }
}

function initBooking() {
  document.getElementById('closeBookingModal').onclick = () => hideModal('bookingModal');
  document.getElementById('bookingForm').onsubmit = handleBooking;
}

async function bookService(serviceId) {
  if (!currentUser) {
    showModal('loginModal');
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/services/${serviceId}`);
    currentService = await response.json();

    document.getElementById('bookingServiceName').textContent = currentService.name;
    document.getElementById('bookingServicePrice').textContent = `¥${currentService.price}/次`;
    document.getElementById('bookingMessage').textContent = '';
    document.getElementById('bookingMessage').className = 'modal-message';

    showModal('bookingModal');
  } catch (error) {
    console.error('加载服务失败:', error);
  }
}

async function handleBooking(e) {
  e.preventDefault();
  const messageEl = document.getElementById('bookingMessage');

  const bookingData = {
    userId: currentUser.id,
    serviceId: currentService.id,
    appointmentDate: document.getElementById('bookingDate').value,
    appointmentTime: document.getElementById('bookingTime').value
  };

  try {
    const response = await fetch(`${API_BASE}/services/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookingData)
    });
    const data = await response.json();

    if (data.success) {
      messageEl.textContent = '预约成功！工作人员将在24小时内与您联系确认';
      messageEl.className = 'modal-message success';
      setTimeout(() => {
        hideModal('bookingModal');
        loadUserOrders();
      }, 2000);
    } else {
      messageEl.textContent = data.message;
      messageEl.className = 'modal-message error';
    }
  } catch (error) {
    messageEl.textContent = '预约失败，请稍后重试';
    messageEl.className = 'modal-message error';
  }
}

function initReview() {
  document.getElementById('closeReviewModal').onclick = () => hideModal('reviewModal');
  document.getElementById('reviewForm').onsubmit = handleReview;

  document.querySelectorAll('.star').forEach(star => {
    star.onclick = () => setRating(star.dataset.rating);
  });
}

let currentReviewService = null;

function openReviewModal(serviceId, serviceName) {
  currentReviewService = { id: serviceId, name: serviceName };
  document.getElementById('reviewServiceName').textContent = serviceName;
  document.getElementById('reviewMessage').textContent = '';
  document.getElementById('reviewMessage').className = 'modal-message';
  document.getElementById('reviewComment').value = '';
  setRating(5);
  showModal('reviewModal');
}

function setRating(rating) {
  document.getElementById('reviewRating').value = rating;
  document.querySelectorAll('.star').forEach((star, index) => {
    star.classList.toggle('active', index < rating);
  });
}

async function handleReview(e) {
  e.preventDefault();
  const messageEl = document.getElementById('reviewMessage');

  const reviewData = {
    userId: currentUser.id,
    serviceId: currentReviewService.id,
    rating: parseInt(document.getElementById('reviewRating').value),
    comment: document.getElementById('reviewComment').value
  };

  try {
    const response = await fetch(`${API_BASE}/services/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reviewData)
    });
    const data = await response.json();

    if (data.success) {
      messageEl.textContent = '评价成功，感谢您的反馈！';
      messageEl.className = 'modal-message success';
      setTimeout(() => {
        hideModal('reviewModal');
        loadUserOrders();
      }, 1500);
    } else {
      messageEl.textContent = data.message;
      messageEl.className = 'modal-message error';
    }
  } catch (error) {
    messageEl.textContent = '评价失败，请稍后重试';
    messageEl.className = 'modal-message error';
  }
}

function initCalendar() {
  const today = new Date();
  let currentYear = today.getFullYear();
  let currentMonth = today.getMonth();

  const prevMonthBtn = document.getElementById('prevMonth');
  const nextMonthBtn = document.getElementById('nextMonth');
  const currentMonthEl = document.getElementById('currentMonth');
  const calendarDaysEl = document.getElementById('calendarDays');

  const events = {
    '2024-06-15': [{ title: '端午节包粽子活动', time: '上午9:00', location: '活动室' }],
    '2024-06-20': [{ title: '健康讲座：夏季养生', time: '下午2:00', location: '会议室' }],
    '2024-06-25': [{ title: '太极拳培训班', time: '早晨6:30', location: '户外广场' }],
    '2024-06-30': [{ title: '生日会：六月寿星', time: '下午3:00', location: '餐厅' }],
    '2024-07-01': [{ title: '七一建党节活动', time: '上午10:00', location: '活动室' }],
    '2024-07-08': [{ title: '书法绘画展览', time: '全天', location: '展览厅' }],
    '2024-07-15': [{ title: '夏季纳凉晚会', time: '晚上7:00', location: '户外广场' }],
    '2024-07-22': [{ title: '健康体检日', time: '上午8:00', location: '医疗室' }],
    '2024-07-30': [{ title: '电影放映：经典老片', time: '下午3:00', location: '多功能厅' }],
    '2024-08-01': [{ title: '建军节座谈会', time: '上午9:00', location: '会议室' }],
    '2024-08-10': [{ title: '手工制作课', time: '下午2:00', location: '活动室' }],
    '2024-08-18': [{ title: '夏日清凉派对', time: '下午4:00', location: '户外广场' }],
    '2024-08-25': [{ title: '健康知识竞赛', time: '上午10:00', location: '会议室' }],
    '2024-08-30': [{ title: '八月寿星生日会', time: '下午3:00', location: '餐厅' }]
  };

  function renderCalendar(year, month) {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDay = firstDay.getDay();
    const totalDays = lastDay.getDate();

    currentMonthEl.textContent = `${year}年${month + 1}月`;
    calendarDaysEl.innerHTML = '';

    for (let i = 0; i < startDay; i++) {
      const emptySpan = document.createElement('span');
      emptySpan.className = 'empty';
      calendarDaysEl.appendChild(emptySpan);
    }

    for (let day = 1; day <= totalDays; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const hasEvent = events[dateStr] && events[dateStr].length > 0;
      
      const daySpan = document.createElement('span');
      daySpan.textContent = day;
      if (hasEvent) {
        daySpan.className = 'has-event';
        daySpan.title = events[dateStr].map(e => `${e.title} ${e.time}`).join('\n');
      }
      if (dateStr === today.toISOString().split('T')[0]) {
        daySpan.classList.add('today');
      }
      
      daySpan.addEventListener('click', () => showDayEvents(dateStr));
      calendarDaysEl.appendChild(daySpan);
    }
  }

  function showDayEvents(dateStr) {
    const dayEvents = events[dateStr] || [];
    const dateParts = dateStr.split('-');
    const displayDate = `${dateParts[1]}月${dateParts[2]}日`;
    
    if (dayEvents.length === 0) {
      alert(`${displayDate} 暂无活动安排`);
      return;
    }

    let eventList = `${displayDate} 的活动安排：\n\n`;
    dayEvents.forEach((event, index) => {
      eventList += `${index + 1}. ${event.title}\n   时间：${event.time}\n   地点：${event.location}\n\n`;
    });
    alert(eventList);
  }

  prevMonthBtn.addEventListener('click', () => {
    currentMonth--;
    if (currentMonth < 0) {
      currentMonth = 11;
      currentYear--;
    }
    renderCalendar(currentYear, currentMonth);
  });

  nextMonthBtn.addEventListener('click', () => {
    currentMonth++;
    if (currentMonth > 11) {
      currentMonth = 0;
      currentYear++;
    }
    renderCalendar(currentYear, currentMonth);
  });

  renderCalendar(currentYear, currentMonth);
}

document.addEventListener('DOMContentLoaded', () => {
  initCalendar();
});