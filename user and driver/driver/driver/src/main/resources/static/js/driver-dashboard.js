// ===== DRIVER DASHBOARD JAVASCRIPT =====

// Driver backend chạy trên 8081 (user-backend dùng 8080)
const API_BASE = 'http://localhost:8081/api';
let currentDriver = null;
let refreshInterval = null;

// Lấy driverId từ query string nếu có (hỗ trợ đăng nhập từ trang auth chung)
function getDriverIdFromUrl() {
    try {
        const params = new URLSearchParams(window.location.search);
        return params.get('driverId');
    } catch (e) {
        return null;
    }
}

// Đảm bảo đã có thông tin driver trong currentDriver (ưu tiên localStorage, fallback gọi API theo driverId trên URL)
async function ensureDriverSession() {
    // 1. Thử lấy từ localStorage (khi đăng nhập trực tiếp tại 8081)
    const stored = localStorage.getItem('driver');
    if (stored) {
        try {
            currentDriver = JSON.parse(stored);
        } catch (e) {
            currentDriver = null;
        }
    }

    // 2. Nếu chưa có, thử lấy driverId từ URL (đăng nhập từ giao diện user chung)
    if (!currentDriver) {
        const driverId = getDriverIdFromUrl();
        if (driverId) {
            try {
                const res = await fetch(`${API_BASE}/drivers/${driverId}`);
                if (res.ok) {
                    const driver = await res.json();
                    currentDriver = driver;
                    localStorage.setItem('driver', JSON.stringify(driver));
                }
            } catch (e) {
                console.error('Không thể load thông tin tài xế từ API:', e);
            }
        }
    }
}

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', async () => {
    await ensureDriverSession();

    // Nếu vẫn chưa có driver → quay lại trang đăng nhập chung của user/driver
    if (!currentDriver) {
        // Live Server thường đang serve trực tiếp thư mục mini-store-frontend,
        // nên chỉ cần đường dẫn /pages/auth.html
        window.location.href = 'http://127.0.0.1:5500/user/mini-store-frontend/pages/auth.html';
        return;
    }

    initializeApp();
    loadDashboardData();
    setupEventListeners();
    startAutoRefresh();
});

function initializeApp() {
    // Set driver info in header
    document.getElementById('headerDriverName').textContent = currentDriver.name;
    document.getElementById('headerDriverRating').textContent = (currentDriver.rating || 5.0).toFixed(1);
    
    // Set status toggle
    const statusToggle = document.getElementById('statusToggle');
    const statusLabel = document.getElementById('statusLabel');
    
    if (currentDriver.status === 'AVAILABLE') {
        statusToggle.checked = true;
        statusLabel.textContent = 'ONLINE';
        statusLabel.classList.add('online');
        statusLabel.classList.remove('offline');
    } else {
        statusToggle.checked = false;
        statusLabel.textContent = 'OFFLINE';
        statusLabel.classList.add('offline');
        statusLabel.classList.remove('online');
    }
    
    // Set initial active nav item (dashboard)
    navigateToPage('dashboard');
}

// ===== EVENT LISTENERS =====
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.getAttribute('data-page');
            navigateToPage(page);
            // Close sidebar on mobile when clicking nav item
            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('sidebarOverlay');
            if (sidebar && window.innerWidth < 1024) {
                sidebar.classList.add('-translate-x-full');
                if (overlay) overlay.classList.add('hidden');
            }
        });
    });

    // Status toggle
    document.getElementById('statusToggle').addEventListener('change', toggleStatus);

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', logout);

    // Menu toggle for mobile
    document.getElementById('menuToggle')?.addEventListener('click', toggleMobile);

    // Orders tabs
    document.querySelectorAll('[data-tab]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = btn.getAttribute('data-tab');
            if (tab === 'pending' || tab === 'myorders') {
                switchTab(tab);
            }
        });
    });

    // Profile form
    document.getElementById('profileForm')?.addEventListener('submit', updateProfile);

    // Password form
    document.getElementById('passwordForm')?.addEventListener('submit', changePassword);

    // Report failed form
    document.getElementById('reportFailedForm')?.addEventListener('submit', submitFailedReport);
    
    // Reject order form
    document.getElementById('rejectOrderForm')?.addEventListener('submit', submitRejectOrder);

    // Support center button
    document.getElementById('supportCenterBtn')?.addEventListener('click', () => {
        openModal('supportCenterModal');
    });

    // Order search input
    const orderSearchInput = document.getElementById('orderSearchInput');
    if (orderSearchInput) {
        let searchTimeout;
        orderSearchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                searchOrders(e.target.value);
            }, 500); // Debounce 500ms
        });
    }
}

// ===== NAVIGATION =====
function navigateToPage(page) {
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        item.classList.remove('sidebar-active-gradient');
        // Reset to default hover state
        if (!item.classList.contains('sidebar-active-gradient')) {
            item.className = item.className.replace(/text-primary-\d+|text-white/g, '');
            item.className += ' text-slate-500 dark:text-slate-400';
        }
    });
    
    const activeItem = document.querySelector(`[data-page="${page}"]`);
    if (activeItem) {
        activeItem.classList.add('active');
        activeItem.classList.add('sidebar-active-gradient');
        activeItem.classList.remove('text-slate-500', 'dark:text-slate-400');
        activeItem.classList.add('text-primary-400');
    }

    // Update page content
    document.querySelectorAll('.page-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(`${page}Page`).classList.add('active');

    // Update page title
    const titles = {
        dashboard: 'Dashboard',
        orders: 'Đơn hàng',
        history: 'Lịch sử giao hàng',
        earnings: 'Thu nhập',
        profile: 'Hồ sơ cá nhân'
    };
    const pageTitleEl = document.getElementById('pageTitle');
    if (pageTitleEl) {
        pageTitleEl.textContent = titles[page] || 'Dashboard';
        
        // Add subtitle for orders page
        if (page === 'orders') {
            const statusLabel = document.getElementById('statusLabel');
            const isOnline = statusLabel && statusLabel.classList.contains('online');
            const subtitle = isOnline ? 'Trực tuyến: Khu vực Hồ Chí Minh' : 'Ngoại tuyến';
            let subtitleEl = pageTitleEl.parentElement.querySelector('.page-subtitle');
            if (!subtitleEl) {
                subtitleEl = document.createElement('p');
                subtitleEl.className = 'text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2 page-subtitle';
                pageTitleEl.parentElement.appendChild(subtitleEl);
            }
            subtitleEl.innerHTML = `<span class="w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}"></span>${subtitle}`;
        } else {
            // Remove subtitle for other pages
            const subtitleEl = pageTitleEl.parentElement.querySelector('.page-subtitle');
            if (subtitleEl) subtitleEl.remove();
        }
    }

    // Load page data
    loadPageData(page);
}

function loadPageData(page) {
    switch (page) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'orders':
            loadPendingOrders();
            loadMyOrders();
            break;
        case 'history':
            loadHistory();
            break;
        case 'earnings':
            loadEarningsData();
            setTimeout(() => loadChartData(), 300); // Reload charts
            break;
        case 'profile':
            loadProfileData();
            break;
    }
}

function switchTab(tab) {
    // Update tab buttons (both old and new style)
    document.querySelectorAll('.tab-btn, [data-tab="pending"], [data-tab="myorders"]').forEach(btn => {
        btn.classList.remove('active');
        if (btn.classList.contains('tab-active')) {
            btn.classList.remove('tab-active');
        }
    });
    
    const activeBtn = document.querySelector(`[data-tab="${tab}"]`);
    if (activeBtn) {
        activeBtn.classList.add('active');
        // Add tab-active class for new style
        if (tab === 'pending' || tab === 'myorders') {
            activeBtn.classList.add('tab-active');
        }
    }

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    if (tab === 'pending') {
        document.getElementById('pendingOrdersContent').classList.add('active');
        // Kiểm tra xem có đang tìm kiếm không
        const searchInput = document.getElementById('orderSearchInput');
        if (searchInput && searchInput.value.trim()) {
            searchOrders(searchInput.value);
        } else {
            loadPendingOrders();
        }
    } else if (tab === 'myorders') {
        document.getElementById('myOrdersContent').classList.add('active');
        // Kiểm tra xem có đang tìm kiếm không
        const searchInput = document.getElementById('orderSearchInput');
        if (searchInput && searchInput.value.trim()) {
            searchOrders(searchInput.value);
        } else {
            loadMyOrders();
        }
    }
}

// ===== STATUS MANAGEMENT =====
async function toggleStatus() {
    const toggle = document.getElementById('statusToggle');
    const label = document.getElementById('statusLabel');
    const newStatus = toggle.checked ? 'AVAILABLE' : 'OFFLINE';

    try {
        const response = await fetch(`${API_BASE}/drivers/${currentDriver.id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
            
        if (response.ok) {
            const driver = await response.json();
            currentDriver = driver;
            localStorage.setItem('driver', JSON.stringify(driver));

            label.textContent = newStatus === 'AVAILABLE' ? 'ONLINE' : 'OFFLINE';
            label.className = `status-label ${newStatus === 'AVAILABLE' ? 'online' : 'offline'}`;

            showToast('success', 'Thành công', 
                newStatus === 'AVAILABLE' ? 'Đã bật chế độ nhận đơn!' : 'Đã tắt chế độ nhận đơn!');

            if (newStatus === 'AVAILABLE') {
                loadPendingOrders();
            }
        } else {
            toggle.checked = !toggle.checked;
            showToast('error', 'Lỗi', 'Không thể cập nhật trạng thái!');
        }
    } catch (error) {
        console.error('Error updating status:', error);
        toggle.checked = !toggle.checked;
        showToast('error', 'Lỗi', 'Không thể kết nối đến server!');
    }
}

// ===== DASHBOARD DATA =====
async function loadDashboardData() {
    try {
        // Load stats
        const statsResponse = await fetch(`${API_BASE}/drivers/${currentDriver.id}/dashboard-stats`);
        if (statsResponse.ok) {
            const stats = await statsResponse.json();
            updateDashboardStats(stats);
        }

        // Load active orders
        await refreshActiveOrders();

    } catch (error) {
        console.error('Error loading dashboard:', error);
    }

    // Initialize charts
    setTimeout(() => loadChartData(), 500);
}

function updateDashboardStats(stats) {
    document.getElementById('totalCompleted').textContent = stats.completedOrders || 0;
    document.getElementById('todayEarnings').textContent = formatCurrency(stats.dailyEarnings || 0);
    document.getElementById('activeOrders').textContent = stats.activeOrders || 0;
    document.getElementById('averageRating').textContent = (stats.rating || 5.0).toFixed(1);
}

async function refreshActiveOrders() {
    try {
        const response = await fetch(`${API_BASE}/drivers/${currentDriver.id}/orders`);
        if (response.ok) {
            const orders = await response.json();
            const activeOrders = orders.filter(o => 
                [1, 2, 3].includes(o.status) // 1=ASSIGNED, 2=PICKING_UP, 3=DELIVERING
            );
            
            displayActiveOrders(activeOrders);
            document.getElementById('activeOrders').textContent = activeOrders.length;
        }
    } catch (error) {
        console.error('Error loading active orders:', error);
    }
}

function displayActiveOrders(orders) {
    const container = document.getElementById('activeOrdersList');
    
    if (orders.length === 0) {
        container.innerHTML = `
            <div class="empty-state py-10 text-center text-slate-500 dark:text-slate-400">
                <i class="fas fa-box-open text-2xl mb-2"></i>
                <p>Không có đơn đang giao</p>
            </div>
        `;
        return;
    }

    // Display orders with step chips design (2 cards per row)
    container.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
            ${orders.map(order => createActiveOrderCardVariantB(order)).join('')}
        </div>
    `;
}

function createActiveOrderCardVariantB(order) {
    const statusText = getStatusText(order.status);
    const orderId = order.id ? `#${order.id.substring(0, 8)}` : '#N/A';
    const shippingFee = order.shippingFee || 15000;
    const totalAmount = order.totalAmount || 0;

    const steps = [
        { key: 1, label: 'Đã nhận', icon: 'check_circle' },
        { key: 2, label: 'Đến quán', icon: 'two_wheeler' },
        { key: 3, label: 'Đang giao', icon: 'local_shipping' },
        { key: 4, label: 'Hoàn thành', icon: 'task_alt' }
    ];
    const current = order.status;
    const stepChips = steps.map(s => {
        const state = current > s.key ? 'done' : (current === s.key ? 'active' : 'todo');
        const cls =
            state === 'done'
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                : state === 'active'
                    ? 'bg-primary-500/10 text-primary-700 dark:text-primary-300 border-primary-500/20'
                    : 'bg-slate-100/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 border-slate-200/60 dark:border-slate-700/50';
        const iconColor =
            state === 'done'
                ? 'text-emerald-600 dark:text-emerald-400'
                : state === 'active'
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-slate-400';
        return `
            <span class="inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-bold ${cls}">
                <span class="material-symbols-outlined text-[14px] ${iconColor}">${s.icon}</span>
                ${s.label}
            </span>
        `;
    }).join('');

    let actionButtons = '';
    if (order.status === 1) {
        actionButtons = `
            <button class="px-3 py-2 text-[10px] lg:text-xs font-bold rounded-xl bg-primary-600 text-white hover:bg-primary-700 transition-colors active:scale-95"
                onclick="updateOrderStatus('${order.id}', 2)">Đến quán</button>
        `;
    } else if (order.status === 2) {
        actionButtons = `
            <button class="px-3 py-2 text-[10px] lg:text-xs font-bold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors active:scale-95"
                onclick="updateOrderStatus('${order.id}', 3)">Đã lấy hàng</button>
        `;
    } else if (order.status === 3) {
        actionButtons = `
            <button class="px-3 py-2 text-[10px] lg:text-xs font-bold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors active:scale-95"
                onclick="updateOrderStatus('${order.id}', 4)">Hoàn thành</button>
            <button class="px-3 py-2 text-[10px] lg:text-xs font-bold rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition-colors active:scale-95"
                onclick="reportFailed('${order.id}')">Thất bại</button>
        `;
    }

    return `
        <div class="glass-card rounded-xl lg:rounded-2xl p-3 lg:p-4 flex flex-col gap-2.5">
            <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                    <div class="text-[9px] font-bold tracking-wider text-slate-400 uppercase mb-0.5">Mã đơn</div>
                    <div class="text-xs lg:text-sm font-extrabold text-slate-900 dark:text-white truncate">${orderId}</div>
                    <div class="mt-1 text-[10px] lg:text-xs text-slate-500 dark:text-slate-400">
                        Phí ship: <span class="font-bold text-primary-600 dark:text-primary-400">${formatCurrency(shippingFee)}</span>
                    </div>
                </div>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    ${statusText}
                </span>
            </div>

            <div class="flex flex-wrap gap-1.5">${stepChips}</div>

            <div class="space-y-1.5">
                <div class="flex items-start gap-1.5 text-xs">
                    <i class="fas fa-user text-primary-500 text-[11px] mt-0.5 shrink-0"></i>
                    <div class="min-w-0 flex-1">
                        <span class="text-[9px] font-semibold text-slate-400 uppercase tracking-wide">Khách</span>
                        <p class="text-slate-900 dark:text-white font-medium truncate">${order.customerName || 'N/A'}</p>
                    </div>
                </div>
                <div class="flex items-start gap-1.5 text-xs">
                    <i class="fas fa-map-marker-alt text-rose-500 text-[11px] mt-0.5 shrink-0"></i>
                    <div class="min-w-0 flex-1">
                        <span class="text-[9px] font-semibold text-slate-400 uppercase tracking-wide">Địa chỉ</span>
                        <p class="text-slate-900 dark:text-white font-medium line-clamp-1">${order.customerAddress || 'Chưa có địa chỉ'}</p>
                    </div>
                </div>
            </div>

            <div class="pt-2 mt-0.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div class="text-[10px] lg:text-xs text-slate-500 dark:text-slate-400">
                    <span class="font-semibold text-slate-700 dark:text-slate-200">Tổng: </span>
                    <span class="font-extrabold text-emerald-600 dark:text-emerald-400">${formatCurrency(totalAmount)}</span>
                </div>
                <div class="flex items-center gap-1.5">
                    ${actionButtons}
                    <button class="px-3 py-2 text-[10px] lg:text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                        onclick="viewOrderDetail('${order.id}')">Chi tiết</button>
                </div>
            </div>
        </div>
    `;
}

// ===== ORDERS MANAGEMENT =====
async function loadPendingOrders() {
    try {
        const response = await fetch(`${API_BASE}/drivers/orders/pending`);
        if (response.ok) {
            const orders = await response.json();
            displayPendingOrders(orders);
            document.getElementById('pendingBadge').textContent = orders.length;
        }
    } catch (error) {
        console.error('Error loading pending orders:', error);
    }
}

// Tìm kiếm đơn hàng theo mã đơn hàng
async function searchOrders(orderId) {
    const searchInput = document.getElementById('orderSearchInput');
    if (!searchInput) return;

    let trimmedId = (orderId || '').trim();
    
    // Loại bỏ các ký tự đặc biệt (#, SF-, v.v.) để tìm kiếm chính xác
    trimmedId = trimmedId.replace(/^[#SF\-\s]+/i, '').trim();
    
    console.log('Tìm kiếm với mã:', trimmedId); // Debug log
    
    // Kiểm tra tab nào đang active
    const activeTab = document.querySelector('[data-tab].tab-active, [data-tab].active');
    const currentTab = activeTab ? activeTab.getAttribute('data-tab') : 'pending';
    
    // Nếu không có giá trị tìm kiếm, load lại tất cả đơn hàng theo tab
    if (!trimmedId) {
        if (currentTab === 'myorders') {
            loadMyOrders();
        } else {
            loadPendingOrders();
        }
        return;
    }

    try {
        if (currentTab === 'myorders') {
            // Tìm kiếm trong đơn của tôi
            const response = await fetch(`${API_BASE}/orders/search?orderId=${encodeURIComponent(trimmedId)}`);
            if (response.ok) {
                const orders = await response.json();
                // Lọc chỉ đơn của driver hiện tại
                const myOrders = orders.filter(o => o.driverId === currentDriver.id);
                displayMyOrders(myOrders);
                
                // Hiển thị thông báo kết quả
                if (myOrders.length === 0) {
                    showToast('info', 'Tìm kiếm', `Không tìm thấy đơn hàng của bạn với mã: "${trimmedId}"`);
                }
            } else {
                showToast('error', 'Lỗi', 'Không thể tìm kiếm đơn hàng!');
            }
        } else {
            // Tìm kiếm trong đơn hàng chờ
            const response = await fetch(`${API_BASE}/orders/search?orderId=${encodeURIComponent(trimmedId)}`);
            if (response.ok) {
                const orders = await response.json();
                // Lọc chỉ hiển thị đơn hàng có status = 2 (READY - chờ giao)
                const pendingOrders = orders.filter(o => o.status === 2);
                displayPendingOrders(pendingOrders);
                
                // Cập nhật thông báo kết quả tìm kiếm
                const rangeInfo = document.getElementById('ordersRangeInfo');
                if (rangeInfo) {
                    if (orders.length === 0) {
                        rangeInfo.textContent = `Không tìm thấy đơn hàng với mã: "${trimmedId}"`;
                    } else if (pendingOrders.length === 0) {
                        rangeInfo.textContent = `Tìm thấy ${orders.length} đơn nhưng không có đơn nào đang chờ giao`;
                    } else {
                        rangeInfo.textContent = `Tìm kiếm: "${trimmedId}" • ${pendingOrders.length} kết quả`;
                    }
                }
            } else {
                showToast('error', 'Lỗi', 'Không thể tìm kiếm đơn hàng!');
            }
        }
    } catch (error) {
        console.error('Error searching orders:', error);
        showToast('error', 'Lỗi', 'Không thể kết nối đến server!');
    }
}

function displayPendingOrders(orders) {
    const container = document.getElementById('pendingOrdersList');
    const rangeInfo = document.getElementById('ordersRangeInfo');
    const searchInput = document.getElementById('orderSearchInput');
    const isSearching = searchInput && searchInput.value.trim().length > 0;
    
    // Update range info
    if (rangeInfo && !isSearching) {
        rangeInfo.textContent = `Phạm vi tìm kiếm: 5.0km • ${orders.length} kết quả`;
    }
    
    // Update badge
    const badge = document.getElementById('pendingBadge');
    if (badge) badge.textContent = orders.length;
    const badgeTab = document.getElementById('pendingBadgeTab');
    if (badgeTab) badgeTab.textContent = orders.length;
    
    if (orders.length === 0) {
        const emptyMessage = isSearching 
            ? `
                <div class="col-span-full flex-1 flex flex-col items-center justify-center p-12 text-center">
                    <div class="relative mb-8">
                        <div class="relative w-48 h-48 flex items-center justify-center">
                            <div class="w-32 h-32 glass-card rounded-3xl flex items-center justify-center group overflow-hidden">
                                <span class="material-symbols-outlined text-7xl text-slate-200 dark:text-slate-700/60">search_off</span>
                                <div class="absolute inset-0 bg-gradient-to-tr from-rose-500/5 to-transparent"></div>
                            </div>
                        </div>
                    </div>
                    <div class="max-w-lg mx-auto space-y-3">
                        <h4 class="text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight">Không tìm thấy đơn hàng</h4>
                        <p class="text-slate-500 dark:text-slate-400 text-base font-medium leading-relaxed">
                            Không có đơn hàng nào khớp với mã "<strong>${searchInput.value.trim()}</strong>". Vui lòng kiểm tra lại mã đơn hàng.
                        </p>
                        <button onclick="document.getElementById('orderSearchInput').value = ''; loadPendingOrders();" 
                                class="mt-4 px-6 py-2.5 bg-primary-600 text-white rounded-xl font-bold text-sm hover:bg-primary-700 transition-all">
                            <span class="material-symbols-outlined text-sm align-middle">close</span>
                            Xóa tìm kiếm
                        </button>
                    </div>
                </div>
            `
            : `
                <div class="col-span-full flex-1 flex flex-col items-center justify-center p-12 text-center">
                    <div class="relative mb-16">
                        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[80px] animate-pulse"></div>
                        <div class="relative w-72 h-72 flex items-center justify-center">
                            <div class="absolute inset-0 border-[1.5px] border-dashed border-slate-300/50 dark:border-white/10 rounded-full animate-[spin_20s_linear_infinite]"></div>
                            <div class="absolute inset-10 border border-slate-200/50 dark:border-white/5 rounded-full"></div>
                            <div class="relative w-44 h-44 glass-card rounded-[3rem] flex items-center justify-center group overflow-hidden">
                                <span class="material-symbols-outlined text-8xl text-slate-200 dark:text-slate-700/60 transition-transform group-hover:scale-110 duration-500">local_shipping</span>
                                <div class="absolute inset-0 bg-gradient-to-tr from-primary/5 to-transparent"></div>
                                <div class="absolute -top-4 -right-4 w-16 h-16 bg-primary text-white rounded-3xl shadow-xl flex items-center justify-center border-4 border-white dark:border-slate-800">
                                    <span class="material-symbols-outlined text-3xl font-bold animate-bounce mt-1">search</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="max-w-lg mx-auto space-y-4">
                        <h4 class="text-3xl lg:text-4xl font-black text-slate-900 dark:text-white tracking-tight">Khu vực đang yên tĩnh</h4>
                        <p class="text-slate-500 dark:text-slate-400 text-lg font-medium leading-relaxed">
                            Hiện tại chưa có đơn hàng mới nào được tạo trong khu vực của bạn. Hãy giữ ứng dụng luôn mở để nhận thông báo sớm nhất.
                        </p>
                    </div>
                </div>
            `;
        container.innerHTML = emptyMessage;
        return;
    }

    container.innerHTML = orders.map(order => createPendingOrderCard(order)).join('');
}

async function loadMyOrders() {
    try {
        const response = await fetch(`${API_BASE}/drivers/${currentDriver.id}/orders`);
        if (response.ok) {
            const orders = await response.json();
            displayMyOrders(orders);
        }
    } catch (error) {
        console.error('Error loading my orders:', error);
    }
}

function displayMyOrders(orders) {
    const container = document.getElementById('myOrdersList');
    const searchInput = document.getElementById('orderSearchInput');
    const isSearching = searchInput && searchInput.value.trim().length > 0;
    
    if (orders.length === 0) {
        const emptyMessage = isSearching 
            ? `
                <div class="col-span-full flex-1 flex flex-col items-center justify-center p-12 text-center">
                    <div class="relative mb-8">
                        <div class="relative w-48 h-48 flex items-center justify-center">
                            <div class="w-32 h-32 glass-card rounded-3xl flex items-center justify-center group overflow-hidden">
                                <span class="material-symbols-outlined text-7xl text-slate-200 dark:text-slate-700/60">search_off</span>
                                <div class="absolute inset-0 bg-gradient-to-tr from-rose-500/5 to-transparent"></div>
                            </div>
                        </div>
                    </div>
                    <div class="max-w-lg mx-auto space-y-3">
                        <h4 class="text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight">Không tìm thấy đơn hàng</h4>
                        <p class="text-slate-500 dark:text-slate-400 text-base font-medium leading-relaxed">
                            Bạn không có đơn hàng nào với mã "<strong>${searchInput.value.trim()}</strong>".
                        </p>
                        <button onclick="document.getElementById('orderSearchInput').value = ''; loadMyOrders();" 
                                class="mt-4 px-6 py-2.5 bg-primary-600 text-white rounded-xl font-bold text-sm hover:bg-primary-700 transition-all">
                            <span class="material-symbols-outlined text-sm align-middle">close</span>
                            Xóa tìm kiếm
                        </button>
                    </div>
                </div>
            `
            : `
                <div class="empty-state">
                    <i class="fas fa-box-open"></i>
                    <p>Chưa có đơn hàng nào</p>
                </div>
            `;
        container.innerHTML = emptyMessage;
        return;
    }

    container.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
            ${orders.map(order => createActiveOrderCardVariantB(order)).join('')}
        </div>
    `;
}

// New function for pending orders card (modern style)
function createPendingOrderCard(order) {
    const orderId = order.id ? `SF-${order.id.substring(0, 5)}` : 'SF-00000';
    const timeAgo = getTimeAgo(order.createdAt);
    const isOnline = currentDriver.status === 'AVAILABLE';
    const hasRejected = order.rejectedBy && order.rejectedBy.includes(currentDriver.id);
    
    // Determine status badge (Mới, Gấp, Tiêu chuẩn)
    let statusBadge = '';
    const minutesAgo = getMinutesAgo(order.createdAt);
    if (minutesAgo < 5) {
        statusBadge = '<span class="text-[10px] font-bold text-emerald-500 uppercase flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Mới</span>';
    } else if (order.isUrgent || minutesAgo < 10) {
        statusBadge = '<span class="text-[10px] font-bold text-orange-500 uppercase flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-orange-500"></span> Gấp</span>';
    } else {
        statusBadge = '<span class="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-slate-300"></span> Tiêu chuẩn</span>';
    }
    
    // Calculate distance and estimated time (mock data for now)
    const distance = (order.distance || Math.random() * 5 + 1).toFixed(1);
    const estimatedTime = Math.ceil(distance * 3);
    const shippingFee = order.shippingFee || 15000;
    
    return `
        <div class="glass-card rounded-2xl lg:rounded-3xl p-4 lg:p-6 flex flex-col gap-4 lg:gap-6 group">
            <div class="flex items-center justify-between flex-wrap gap-2">
                <div class="flex items-center gap-2 lg:gap-3 flex-wrap">
                    <div class="px-2.5 lg:px-3 py-1 bg-primary/10 text-primary text-[9px] lg:text-[10px] font-black rounded-lg border border-primary/20">${orderId}</div>
                    ${statusBadge}
                </div>
                <span class="text-[9px] lg:text-[10px] font-bold text-slate-900 dark:text-slate-300">${timeAgo}</span>
            </div>
            <div class="relative pl-6 lg:pl-8 space-y-4 lg:space-y-6">
                <div class="absolute left-3 top-2 bottom-2 w-0.5 bg-gradient-to-b from-primary via-primary/30 to-rose-400 rounded-full">
                    <div class="absolute top-0 -left-[5px] w-3 h-3 rounded-full bg-primary border-2 border-white dark:border-slate-800"></div>
                    <div class="absolute bottom-0 -left-[5px] w-3 h-3 rounded-full bg-rose-400 border-2 border-white dark:border-slate-800"></div>
                </div>
                <div>
                    <p class="text-[10px] font-bold text-slate-900 dark:text-slate-300 uppercase tracking-widest mb-1">Điểm lấy hàng</p>
                    <p class="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">${order.restaurantName || order.pickupAddress || 'Chưa có thông tin'}</p>
                    ${order.restaurantAddress || order.pickupAddress ? `<p class="text-xs text-slate-700 dark:text-slate-300 mt-0.5">${order.restaurantAddress || order.pickupAddress}</p>` : ''}
                </div>
                <div>
                    <p class="text-[10px] font-bold text-slate-900 dark:text-slate-300 uppercase tracking-widest mb-1">Điểm giao hàng</p>
                    <p class="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">${order.customerName || 'Khách hàng'}</p>
                    <p class="text-xs text-slate-700 dark:text-slate-300 mt-0.5">${order.customerAddress || 'Chưa có địa chỉ'}</p>
                </div>
            </div>
            <div class="grid grid-cols-2 gap-3 lg:gap-4 py-3 lg:py-4 border-y border-white/20 dark:border-white/5">
                <div class="flex flex-col">
                    <span class="text-[9px] lg:text-[10px] font-bold text-slate-900 dark:text-slate-300 uppercase">Khoảng cách</span>
                    <div class="flex items-center gap-1 text-slate-900 dark:text-white font-black text-sm lg:text-base">
                        <span class="material-symbols-outlined text-xs lg:text-sm">distance</span>
                        ${distance} km
                    </div>
                </div>
                <div class="flex flex-col">
                    <span class="text-[9px] lg:text-[10px] font-bold text-slate-900 dark:text-slate-300 uppercase">Ước tính</span>
                    <div class="flex items-center gap-1 text-slate-900 dark:text-white font-black text-sm lg:text-base">
                        <span class="material-symbols-outlined text-xs lg:text-sm">schedule</span>
                        ${estimatedTime} phút
                    </div>
                </div>
            </div>
            <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between pt-2 gap-3">
                <div class="flex flex-col">
                    <span class="text-[9px] lg:text-[10px] font-bold text-slate-900 dark:text-slate-300 uppercase tracking-widest">Thu nhập</span>
                    <span class="text-xl lg:text-2xl font-black text-indigo-600 dark:text-indigo-400">${formatCurrency(shippingFee)}</span>
                </div>
                <div class="flex w-full sm:w-auto gap-2 justify-end">
                    ${isOnline && !hasRejected ? `
                    <button class="px-3 lg:px-4 py-2 lg:py-2.5 bg-white/10 dark:bg-white/5 text-xs lg:text-sm font-bold text-slate-800 dark:text-slate-100 rounded-xl lg:rounded-2xl border border-slate-300/60 dark:border-slate-600/60 hover:bg-white/20 dark:hover:bg-white/10 transition-all active:scale-95"
                            onclick="showRejectModal('${order.id}')">
                        Hủy đơn
                    </button>
                    ` : ''}
                    <button class="flex-1 sm:flex-none px-4 lg:px-6 py-2.5 lg:py-3 bg-red-600 hover:bg-red-700 text-white text-xs lg:text-sm font-black rounded-xl lg:rounded-2xl shadow-lg shadow-red-600/40 hover:shadow-red-600/50 transition-all active:scale-95 ${!isOnline || hasRejected ? 'opacity-50 cursor-not-allowed bg-slate-400' : ''}" 
                            onclick="${isOnline && !hasRejected ? `acceptOrder('${order.id}')` : ''}" 
                            ${!isOnline || hasRejected ? 'disabled' : ''}>
                        ${isOnline ? 'Nhận đơn' : 'OFFLINE'}
                    </button>
                </div>
            </div>
            ${hasRejected ? '<div class="text-xs text-amber-500 font-medium mt-2"><span class="material-symbols-outlined text-sm align-middle">info</span> Bạn đã từ chối đơn này</div>' : ''}
        </div>
    `;
}

function createOrderCard(order, showActions = false) {
    const statusClass = getStatusClass(order.status);
    const statusText = getStatusText(order.status);
    const orderId = order.id ? `#${order.id.substring(0, 8)}` : '#N/A';
    const shippingFee = order.shippingFee || 15000;
    const totalAmount = order.totalAmount || 0;

    let actionsHTML = '';
    if (showActions && [1, 2, 3].includes(order.status)) { // Đơn đang giao / đã nhận
        actionsHTML = getOrderActions(order);
    } else if (!showActions && order.status === 0) { // Fallback cho nơi khác nếu dùng
        const isOnline = currentDriver.status === 'AVAILABLE';
        const hasRejected = order.rejectedBy && order.rejectedBy.includes(currentDriver.id);
        const disabled = !isOnline || hasRejected;

        actionsHTML = `
            <div class="flex flex-wrap gap-2 justify-end mt-3">
                ${isOnline && !hasRejected ? `
                <button class="px-3 py-2 text-xs font-semibold rounded-xl bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition"
                        onclick="showRejectModal('${order.id}')">
                    Từ chối
                </button>
                ` : ''}
                <button class="px-4 py-2 text-xs font-bold rounded-xl ${disabled ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-primary-600 text-white hover:bg-primary-700'} transition"
                        ${disabled ? 'disabled' : `onclick="acceptOrder('${order.id}')"`}>
                    ${isOnline ? 'Nhận đơn' : 'OFFLINE'}
                </button>
            </div>
        `;
    }

    return `
        <div class="glass-card rounded-xl lg:rounded-2xl p-3 lg:p-4 flex flex-col gap-2.5 lg:gap-3">
            <div class="flex items-start justify-between gap-2">
                <div class="flex-1 min-w-0">
                    <div class="text-[9px] font-bold tracking-wider text-slate-400 uppercase mb-0.5">Mã đơn</div>
                    <div class="text-xs lg:text-sm font-extrabold text-slate-900 dark:text-white truncate">${orderId}</div>
                    <div class="mt-1 text-[10px] lg:text-xs text-slate-500 dark:text-slate-400">
                        Phí ship: <span class="font-bold text-primary-600 dark:text-primary-400">${formatCurrency(shippingFee)}</span>
                    </div>
                </div>
                <span class="order-status ${statusClass} text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0">
                    ${statusText}
                </span>
            </div>

            <div class="space-y-1.5 lg:space-y-2">
                <div class="flex items-start gap-1.5 text-xs lg:text-sm">
                    <i class="fas fa-user text-primary-500 text-[11px] mt-0.5 shrink-0"></i>
                    <div class="min-w-0 flex-1">
                        <span class="text-[9px] font-semibold text-slate-400 uppercase tracking-wide">Khách</span>
                        <p class="text-slate-900 dark:text-white font-medium truncate">${order.customerName || 'N/A'}</p>
                    </div>
                </div>
                <div class="flex items-start gap-1.5 text-xs lg:text-sm">
                    <i class="fas fa-map-marker-alt text-rose-500 text-[11px] mt-0.5 shrink-0"></i>
                    <div class="min-w-0 flex-1">
                        <span class="text-[9px] font-semibold text-slate-400 uppercase tracking-wide">Địa chỉ</span>
                        <p class="text-slate-900 dark:text-white font-medium line-clamp-1">${order.customerAddress || 'Chưa có địa chỉ'}</p>
                    </div>
                </div>
                <div class="flex items-start gap-1.5 text-xs lg:text-sm">
                    <i class="fas fa-phone text-emerald-500 text-[11px] mt-0.5 shrink-0"></i>
                    <div class="min-w-0 flex-1">
                        <span class="text-[9px] font-semibold text-slate-400 uppercase tracking-wide">SĐT</span>
                        <p class="text-slate-900 dark:text-white font-medium">${maskPhone(order.customerPhone)}</p>
                    </div>
                </div>
            </div>

            <div class="pt-2 mt-0.5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div class="text-[10px] lg:text-xs text-slate-500 dark:text-slate-400">
                    <span class="font-semibold text-slate-700 dark:text-slate-200">Tổng: </span>
                    <span class="font-extrabold text-emerald-600 dark:text-emerald-400">${formatCurrency(totalAmount)}</span>
                </div>
                <div class="w-full sm:w-auto flex justify-end">
                    ${actionsHTML}
                </div>
            </div>
        </div>
    `;
}

function getOrderActions(order) {
    const actions = {
        1: `
            <div class="flex flex-wrap gap-1.5">
                <button class="px-2.5 py-1.5 text-[10px] lg:text-xs font-bold rounded-lg bg-primary-600 text-white hover:bg-primary-700 transition-colors active:scale-95" onclick="updateOrderStatus('${order.id}', 2)">
                    <i class="fas fa-motorcycle text-[9px]"></i> Đến quán
                </button>
                <button class="px-2.5 py-1.5 text-[10px] lg:text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors" onclick="viewOrderDetail('${order.id}')">
                    <i class="fas fa-eye text-[9px]"></i> Chi tiết
                </button>
            </div>
        `,
        2: `
            <div class="flex flex-wrap gap-1.5">
                <button class="px-2.5 py-1.5 text-[10px] lg:text-xs font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors active:scale-95" onclick="updateOrderStatus('${order.id}', 3)">
                    <i class="fas fa-box text-[9px]"></i> Đã lấy hàng
                </button>
                <button class="px-2.5 py-1.5 text-[10px] lg:text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors" onclick="viewOrderDetail('${order.id}')">
                    <i class="fas fa-eye text-[9px]"></i> Chi tiết
                </button>
            </div>
        `,
        3: `
            <div class="flex flex-wrap gap-1.5">
                <button class="px-2.5 py-1.5 text-[10px] lg:text-xs font-bold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors active:scale-95" onclick="updateOrderStatus('${order.id}', 4)">
                    <i class="fas fa-check-circle text-[9px]"></i> Hoàn thành
                </button>
                <button class="px-2.5 py-1.5 text-[10px] lg:text-xs font-bold rounded-lg bg-rose-600 text-white hover:bg-rose-700 transition-colors active:scale-95" onclick="reportFailed('${order.id}')">
                    <i class="fas fa-times-circle text-[9px]"></i> Thất bại
                </button>
                <button class="px-2.5 py-1.5 text-[10px] lg:text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors" onclick="viewOrderDetail('${order.id}')">
                    <i class="fas fa-eye text-[9px]"></i> Chi tiết
                </button>
            </div>
        `
    };

    return actions[order.status] || '';
}

// ===== ORDER ACTIONS =====
async function acceptOrder(orderId) {
    // Kiểm tra driver status
    if (currentDriver.status !== 'AVAILABLE') {
        showToast('warning', 'Cảnh báo', 'Bạn phải bật chế độ ONLINE để nhận đơn!');
        return;
    }

    if (!confirm('Bạn có chắc muốn nhận đơn này?')) return;

    try {
        const response = await fetch(`${API_BASE}/drivers/${currentDriver.id}/orders/${orderId}/accept`, {
            method: 'POST'
        });

        if (response.ok) {
            const result = await response.json();
            if (result.success) {
                showToast('success', 'Thành công', 'Đã nhận đơn hàng!');
                loadPendingOrders();
                loadMyOrders();
                refreshActiveOrders();
            } else {
                showToast('error', 'Lỗi', result.message || 'Không thể nhận đơn!');
            }
        } else {
            const error = await response.json();
            showToast('error', 'Lỗi', error.message || 'Không thể nhận đơn!');
        }
    } catch (error) {
        console.error('Error accepting order:', error);
        showToast('error', 'Lỗi', 'Không thể kết nối đến server!');
    }
}
async function updateOrderStatus(orderId, newStatus) {
    try {
        const response = await fetch(`${API_BASE}/drivers/orders/${orderId}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });

        if (response.ok) {
            const statusMessages = {
                2: 'Đang đến quán lấy hàng',
                3: 'Đã lấy hàng, đang giao',
                4: 'Đã giao hàng thành công!'
            };
            
            showToast('success', 'Cập nhật trạng thái', statusMessages[newStatus] || 'Đã cập nhật!');
            
            // Reload all relevant data
            loadMyOrders();
            refreshActiveOrders();
            loadDashboardData();
            loadEarningsData(); // Refresh earnings when order status changes
        }
    } catch (error) {
        console.error('Error updating order status:', error);
        showToast('error', 'Lỗi', 'Không thể cập nhật trạng thái!');
    }
}

async function viewOrderDetail(orderId) {
    try {
        const response = await fetch(`${API_BASE}/drivers/orders/${orderId}`);
        if (response.ok) {
            const order = await response.json();
            displayOrderDetail(order);
            openModal('orderDetailModal');
        }
    } catch (error) {
        console.error('Error loading order detail:', error);
        showToast('error', 'Lỗi', 'Không thể tải chi tiết đơn hàng!');
    }
}

function displayOrderDetail(order) {
    const body = document.getElementById('orderDetailBody');
    const actions = document.getElementById('orderDetailActions');

    body.innerHTML = `
        <div class="order-detail">
            <div class="detail-section">
                <h3><i class="fas fa-info-circle"></i> Thông tin đơn hàng</h3>
                <div class="detail-row">
                    <span>Mã đơn:</span>
                    <strong style="font-family: monospace; font-size: 13px; user-select: all;">#${order.id || 'N/A'}</strong>
                </div>
                <div class="detail-row">
                    <span>Trạng thái:</span>
                    <span class="order-status ${getStatusClass(order.status)}">${getStatusText(order.status)}</span>
                </div>
                <div class="detail-row">
                    <span>Thời gian tạo:</span>
                    <strong>${formatDateTime(order.createdAt)}</strong>
                </div>
            </div>

            <div class="detail-section">
                <h3><i class="fas fa-store"></i> Thông tin quán</h3>
                <div class="detail-row">
                    <span>Tên quán:</span>
                    <strong>${order.restaurantName || 'Chưa có thông tin'}</strong>
                </div>
                <div class="detail-row">
                    <span>Địa chỉ:</span>
                    <strong>${order.pickupAddress || 'Chưa có thông tin'}</strong>
                </div>
            </div>

            <div class="detail-section">
                <h3><i class="fas fa-user"></i> Thông tin khách hàng</h3>
                <div class="detail-row">
                    <span>Tên khách:</span>
                    <strong>${order.customerName || 'N/A'}</strong>
                </div>
                <div class="detail-row">
                    <span>SĐT:</span>
                    <strong><a href="tel:${order.customerPhone}">${order.customerPhone || 'N/A'}</a></strong>
                </div>
                <div class="detail-row">
                    <span>Địa chỉ giao:</span>
                    <strong>${order.customerAddress || 'N/A'}</strong>
                </div>
                ${order.note ? `
                <div class="detail-row">
                    <span>Ghi chú:</span>
                    <strong class="text-warning">${order.note}</strong>
                </div>
                ` : ''}
            </div>

            <div class="detail-section">
                <h3><i class="fas fa-utensils"></i> Món ăn</h3>
                <ul class="items-list">
                    ${(order.items || []).length > 0 
                        ? order.items.map(item => `<li>${item.productName} - SL: ${item.quantity} - ${formatCurrency(item.price)}</li>`).join('') 
                        : '<li>Chưa có thông tin</li>'}
                </ul>
            </div>

            <div class="detail-section">
                <h3><i class="fas fa-money-bill-wave"></i> Thông tin thanh toán</h3>
                <div class="detail-row">
                    <span>Phương thức:</span>
                    <strong class="${order.paymentMethod === 'BANK' ? 'text-info' : 'text-warning'}">
                        <i class="fas fa-${order.paymentMethod === 'BANK' ? 'credit-card' : 'money-bill'}" style="margin-right: 5px;"></i>
                        ${(() => {
                            const pm = order.paymentMethod;
                            if (!pm) return 'Chưa xác định';
                            if (pm === 'BANK' || pm === 'bank') return 'Chuyển khoản';
                            if (pm === 'COD' || pm === 'cod') return 'Tiền mặt (COD)';
                            return pm; // Display raw value if unknown
                        })()}
                    </strong>
                </div>
                <div class="detail-row">
                    <span>Tổng tiền:</span>
                    <strong class="text-success">${formatCurrency(order.totalAmount || 0)}</strong>
                </div>
                <div class="detail-row">
                    <span>Phí giao hàng:</span>
                    <strong class="text-primary">${formatCurrency(order.shippingFee || 15000)}</strong>
                </div>
            </div>
        </div>
    `;

    actions.innerHTML = `
        <button class="btn btn-secondary" onclick="closeModal('orderDetailModal')">Đóng</button>
    `;
}

function reportFailed(orderId) {
    document.getElementById('failedOrderId').value = orderId;
    openModal('reportFailedModal');
}

// ===== REJECT ORDER =====
function showRejectModal(orderId) {
    document.getElementById('rejectOrderId').value = orderId;
    openModal('rejectOrderModal');
}

async function submitRejectOrder(e) {
    e.preventDefault();
    
    const orderId = document.getElementById('rejectOrderId').value;
    const reason = document.getElementById('rejectReason').value;
    const notes = document.getElementById('rejectNotes').value;

    if (!reason) {
        showToast('warning', 'Cảnh báo', 'Vui lòng chọn lý do từ chối!');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/drivers/${currentDriver.id}/orders/${orderId}/reject`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reason, notes })
        });

        if (response.ok) {
            const result = await response.json();
            if (result.success) {
                showToast('success', 'Đã từ chối', result.message || 'Đã từ chối đơn hàng thành công');
                closeModal('rejectOrderModal');
                document.getElementById('rejectOrderForm').reset();
                loadPendingOrders(); // Refresh pending orders
                loadDashboardData();
            } else {
                showToast('error', 'Lỗi', result.message || 'Không thể từ chối đơn');
            }
        } else {
            const result = await response.json();
            showToast('error', 'Lỗi', result.message || 'Không thể từ chối đơn');
        }
    } catch (error) {
        console.error('Error rejecting order:', error);
        showToast('error', 'Lỗi', 'Không thể kết nối đến server!');
    }
}

async function submitFailedReport(e) {
    e.preventDefault();
    
    const orderId = document.getElementById('failedOrderId').value;
    const reason = document.getElementById('failedReason').value;
    const notes = document.getElementById('failedNotes').value;

    if (!reason) {
        showToast('warning', 'Cảnh báo', 'Vui lòng chọn lý do!');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/drivers/orders/${orderId}/report-failed`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reason, notes })
        });

        if (response.ok) {
            const result = await response.json();
            if (result.success) {
                showToast('success', 'Đã gửi báo cáo', 'Đơn hàng đã được đánh dấu thất bại');
                closeModal('reportFailedModal');
                document.getElementById('reportFailedForm').reset();
                loadMyOrders();
                refreshActiveOrders();
                loadDashboardData();
            }
        }
    } catch (error) {
        console.error('Error reporting failed:', error);
        showToast('error', 'Lỗi', 'Không thể gửi báo cáo!');
    }
}

// ===== HISTORY =====
async function loadHistory() {
    try {
        const response = await fetch(`${API_BASE}/drivers/${currentDriver.id}/history`);
        if (response.ok) {
            const orders = await response.json();
            displayHistory(orders);
        }
    } catch (error) {
        console.error('Error loading history:', error);
    }
}

async function applyHistoryFilter() {
    const status = document.getElementById('statusFilter').value;
    const date = document.getElementById('dateFilter').value;
    const dateTo = document.getElementById('dateFilterTo')?.value;

    try {
        let url = `${API_BASE}/drivers/${currentDriver.id}/history?`;
        if (status) url += `status=${status}&`;
        if (date) url += `date=${date}&`;
        if (dateTo) url += `dateTo=${dateTo}&`;

        const response = await fetch(url);
        if (response.ok) {
            const orders = await response.json();
            displayHistory(orders);
            showToast('success', 'Thành công', 'Đã áp dụng bộ lọc');
        }
    } catch (error) {
        console.error('Error filtering history:', error);
        showToast('error', 'Lỗi', 'Không thể áp dụng bộ lọc');
    }
}

function displayHistory(orders) {
    const container = document.getElementById('historyList');
    
    if (orders.length === 0) {
        container.innerHTML = `
            <div class="glass-card rounded-2xl p-6 text-center py-20">
                <span class="material-symbols-outlined text-6xl text-slate-300 dark:text-slate-700 mb-4">history</span>
                <p class="text-slate-500 dark:text-slate-400 font-medium">Chưa có lịch sử giao hàng</p>
            </div>
        `;
        return;
    }

    const statusClass = (status) => {
        if (status === 4) return 'status-success';
        if (status === 5) return 'status-failed';
        return 'status-pending';
    };

    const statusText = (status) => {
        if (status === 4) return 'THÀNH CÔNG';
        if (status === 5) return 'ĐÃ HỦY';
        return 'ĐANG XỬ LÝ';
    };

    container.innerHTML = orders.map(order => {
        const orderDate = formatDateTime(order.completedAt || order.createdAt);
        const isSuccess = order.status === 4;
        const shippingFee = order.shippingFee || 15000;
        const tip = order.tip || 0;
        const total = (isSuccess ? shippingFee + tip : (order.status === 5 ? 5000 : 0));
        
        return `
            <div class="glass-card rounded-2xl p-6 transition-all hover:shadow-md group cursor-pointer" onclick="viewOrderDetail('${order.id}')">
                <div class="grid grid-cols-12 gap-6">
                    <div class="col-span-12 lg:col-span-3 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-slate-800 pb-4 lg:pb-0">
                        <div>
                            <span class="text-xs font-bold text-primary-600 dark:text-primary-400 uppercase tracking-wider">Đơn hàng</span>
                            <h3 class="text-lg font-bold text-slate-800 dark:text-white mt-1">#${order.id ? order.id.substring(0, 12).toUpperCase() : 'N/A'}</h3>
                            <p class="text-sm text-slate-400 dark:text-slate-500 mt-1">${orderDate}</p>
                        </div>
                        <div class="mt-4">
                            <span class="${statusClass(order.status)} px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5">
                                <span class="w-1.5 h-1.5 rounded-full ${isSuccess ? 'bg-emerald-500' : 'bg-rose-500'}"></span>
                                ${statusText(order.status)}
                            </span>
                        </div>
                    </div>
                    <div class="col-span-12 lg:col-span-6 space-y-4">
                        <div class="flex items-start gap-3">
                            <div class="flex flex-col items-center">
                                <span class="material-symbols-outlined text-primary-600 text-lg">radio_button_checked</span>
                                <div class="w-0.5 h-8 bg-slate-100 dark:bg-slate-800"></div>
                                <span class="material-symbols-outlined text-rose-500 text-lg">location_on</span>
                            </div>
                            <div class="flex-1 space-y-4">
                                <div>
                                    <p class="text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">Điểm lấy hàng</p>
                                    <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">${order.restaurantName || 'Nhà hàng'}</p>
                                    <p class="text-xs text-slate-500 dark:text-slate-400">${order.restaurantAddress || order.pickupAddress || 'Địa chỉ lấy hàng'}</p>
                                </div>
                                <div>
                                    <p class="text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">Điểm giao hàng</p>
                                    <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">${order.customerName || 'Khách hàng'}</p>
                                    <p class="text-xs text-slate-500 dark:text-slate-400">${order.customerAddress || 'Địa chỉ giao hàng'}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="col-span-12 lg:col-span-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 flex flex-col justify-center ${!isSuccess ? 'opacity-60' : ''}">
                        <div class="flex justify-between items-center mb-2">
                            <span class="text-xs text-slate-500 dark:text-slate-400 font-medium">Phí vận chuyển</span>
                            <span class="text-sm font-semibold text-slate-600 dark:text-slate-300 ${!isSuccess ? 'line-through' : ''}">${formatCurrency(shippingFee)}</span>
                        </div>
                        ${tip > 0 && isSuccess ? `
                        <div class="flex justify-between items-center mb-4 pb-2 border-b border-slate-200 dark:border-slate-700">
                            <span class="text-xs text-slate-500 dark:text-slate-400 font-medium">Tiền tip</span>
                            <span class="text-sm font-semibold text-slate-600 dark:text-slate-300">${formatCurrency(tip)}</span>
                        </div>
                        ` : ''}
                        ${order.status === 5 ? `
                        <div class="flex justify-between items-center mb-4 pb-2 border-b border-slate-200 dark:border-slate-700">
                            <span class="text-xs text-slate-500 dark:text-slate-400 font-medium">Phí hủy đơn</span>
                            <span class="text-sm font-semibold text-slate-600 dark:text-slate-300">${formatCurrency(5000)}</span>
                        </div>
                        ` : ''}
                        <div class="flex justify-between items-center">
                            <span class="text-sm font-bold text-slate-800 dark:text-white">Tổng thu nhập</span>
                            <span class="text-xl font-bold ${isSuccess ? 'text-primary-600 dark:text-primary-400' : 'text-slate-500'}">${formatCurrency(total)}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ===== EARNINGS =====
async function loadEarningsData() {
    const period = document.getElementById('earningsPeriod')?.value || 'day';

    try {
        const response = await fetch(`${API_BASE}/drivers/${currentDriver.id}/earnings?period=${period}`);
        if (response.ok) {
            const earnings = await response.json();
            displayEarnings(earnings);
        }
    } catch (error) {
        console.error('Error loading earnings:', error);
    }
}

function displayEarnings(earnings) {
    console.log('Earnings data received:', earnings); // Debug log
    document.getElementById('totalEarnings').textContent = formatCurrency(earnings.totalEarnings || 0);
    document.getElementById('dailyEarnings').textContent = formatCurrency(earnings.dailyEarnings || 0);
    document.getElementById('weeklyEarnings').textContent = formatCurrency(earnings.weeklyEarnings || 0);
    document.getElementById('monthlyEarnings').textContent = formatCurrency(earnings.monthlyEarnings || 0);
    
    document.getElementById('completedOrdersCount').textContent = earnings.completedOrders || 0;
    document.getElementById('averagePerOrder').textContent = formatCurrency(earnings.averagePerOrder || 0);
    document.getElementById('failedOrdersCount').textContent = earnings.failedOrders || 0;
}

// ===== PROFILE =====
// Generate random gradient color based on driver ID/username
function generateProfileGradient(driverId, username) {
    // Use driver ID or username to generate consistent color
    const seed = driverId || username || 'default';
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
        hash = seed.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    // Predefined gradient color sets (beautiful combinations)
    const gradients = [
        { from: '#7c3aed', via: '#6366f1', to: '#8b5cf6' }, // Purple-Indigo
        { from: '#059669', via: '#10b981', to: '#34d399' }, // Emerald-Teal
        { from: '#dc2626', via: '#ef4444', to: '#f87171' }, // Red-Pink
        { from: '#ea580c', via: '#f97316', to: '#fb923c' }, // Orange-Amber
        { from: '#0284c7', via: '#0ea5e9', to: '#38bdf8' }, // Sky-Blue
        { from: '#7e22ce', via: '#a855f7', to: '#c084fc' }, // Purple-Violet
        { from: '#be185d', via: '#ec4899', to: '#f472b6' }, // Pink-Rose
        { from: '#0891b2', via: '#06b6d4', to: '#22d3ee' }, // Cyan-Teal
        { from: '#b45309', via: '#d97706', to: '#f59e0b' }, // Amber-Orange
        { from: '#1e40af', via: '#3b82f6', to: '#60a5fa' }, // Blue-Indigo
        { from: '#6b21a8', via: '#9333ea', to: '#a78bfa' }, // Purple-Lavender
        { from: '#0f766e', via: '#14b8a6', to: '#5eead4' }, // Teal-Cyan
    ];
    
    // Use hash to select gradient (consistent for same driver)
    const gradientIndex = Math.abs(hash) % gradients.length;
    const gradient = gradients[gradientIndex];
    
    return `linear-gradient(to bottom right, ${gradient.from}, ${gradient.via}, ${gradient.to})`;
}

async function loadProfileData() {
    try {
        // Fetch latest driver data from server
        const response = await fetch(`${API_BASE}/drivers/${currentDriver.id}`);
        if (response.ok) {
            const updatedDriver = await response.json();
            // Update current driver object
            Object.assign(currentDriver, updatedDriver);
            localStorage.setItem('driver', JSON.stringify(currentDriver));
        }
    } catch (error) {
        console.error('Error loading driver data:', error);
    }
    
    // Set random profile background gradient
    const profileHeaderBg = document.getElementById('profileHeaderBg');
    if (profileHeaderBg) {
        const gradient = generateProfileGradient(currentDriver.id, currentDriver.username);
        profileHeaderBg.style.background = gradient;
        
        // Also update avatar placeholder gradient to match
        const avatarPlaceholder = document.getElementById('profileAvatarPlaceholder');
        if (avatarPlaceholder && !currentDriver.avatar) {
            avatarPlaceholder.style.background = gradient;
        }
    }
    
    // Update UI with current driver data
    document.getElementById('profileName').textContent = currentDriver.name;
    document.getElementById('profileUsername').textContent = `@${currentDriver.username}`;
    document.getElementById('profileRating').textContent = (currentDriver.rating || 5.0).toFixed(1);
    
    // Update trips count
    const tripsCount = currentDriver.completedOrders || 0;
    const ratingCountEl = document.getElementById('profileTripsCount');
    if (ratingCountEl) {
        ratingCountEl.textContent = `${tripsCount} chuyến`;
    }
    
    // Update avatar if exists
    const avatarImg = document.getElementById('profileAvatarImg');
    const avatarPlaceholder = document.getElementById('profileAvatarPlaceholder');
    
    console.log('Loading avatar:', currentDriver.avatar ? 'Has avatar data' : 'No avatar');
    
    if (currentDriver.avatar && currentDriver.avatar.trim() !== '') {
        if (avatarImg) {
            // Ensure avatar URL is valid (handle both base64 and URL)
            let avatarUrl = currentDriver.avatar.trim();
            
            // Check if it already has data:image prefix
            if (!avatarUrl.startsWith('data:image') && !avatarUrl.startsWith('http://') && !avatarUrl.startsWith('https://')) {
                // It's base64 without prefix, detect format and add prefix
                let mimeType = 'image/jpeg'; // default
                if (avatarUrl.startsWith('iVBORw0KGgo') || avatarUrl.startsWith('iVBOR')) {
                    mimeType = 'image/png';
                } else if (avatarUrl.startsWith('UklGR') || avatarUrl.startsWith('/9j/')) {
                    mimeType = 'image/jpeg';
                } else if (avatarUrl.startsWith('R0lGOD')) {
                    mimeType = 'image/gif';
                } else if (avatarUrl.startsWith('UklGRiI')) {
                    mimeType = 'image/webp';
                }
                avatarUrl = `data:${mimeType};base64,${avatarUrl}`;
                console.log('Added data:image prefix to avatar');
            }
            
            console.log('Setting avatar src, length:', avatarUrl.length);
            
            // Set image source and show
            avatarImg.src = avatarUrl;
            avatarImg.style.display = 'block';
            avatarImg.onload = function() {
                // Image loaded successfully, hide placeholder
                console.log('Avatar image loaded successfully');
                if (avatarPlaceholder) {
                    avatarPlaceholder.style.display = 'none';
                }
            };
            avatarImg.onerror = function() {
                // If image fails to load, show placeholder
                console.error('Failed to load avatar image. URL preview:', avatarUrl.substring(0, 100) + '...');
                avatarImg.style.display = 'none';
                avatarImg.src = '';
                if (avatarPlaceholder) {
                    avatarPlaceholder.style.display = 'flex';
                }
            };
        } else {
            console.warn('Avatar img element not found');
        }
    } else {
        // No avatar, show placeholder
        console.log('No avatar, showing placeholder');
        if (avatarImg) {
            avatarImg.style.display = 'none';
            avatarImg.src = '';
        }
        if (avatarPlaceholder) {
            avatarPlaceholder.style.display = 'flex';
        }
    }
    
    document.getElementById('profileNameInput').value = currentDriver.name || '';
    document.getElementById('profilePhone').value = currentDriver.phone || '';
    document.getElementById('profileEmail').value = currentDriver.email || '';
    document.getElementById('profileVehicle').value = currentDriver.vehiclePlate || '';
    document.getElementById('profileArea').value = currentDriver.area || '';
}

// Upload avatar function
async function uploadAvatar(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
        showToast('error', 'Lỗi', 'Vui lòng chọn file ảnh!');
        return;
    }
    
    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
        showToast('error', 'Lỗi', 'Kích thước ảnh không được vượt quá 2MB!');
        return;
    }
    
    // Convert to base64
    const reader = new FileReader();
    reader.onload = async function(e) {
        const base64String = e.target.result;
        
        try {
            const response = await fetch(`${API_BASE}/drivers/${currentDriver.id}/avatar`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ avatar: base64String })
            });
            
            const result = await response.json();
            
            if (result.success) {
                // Update current driver object with the driver data from server
                if (result.driver) {
                    Object.assign(currentDriver, result.driver);
                } else {
                    currentDriver.avatar = base64String;
                }
                localStorage.setItem('driver', JSON.stringify(currentDriver));
                
                // Update UI immediately
                const avatarImg = document.getElementById('profileAvatarImg');
                const avatarPlaceholder = document.getElementById('profileAvatarPlaceholder');
                
                if (avatarImg) {
                    // base64String from FileReader already includes "data:image/..." prefix
                    avatarImg.src = base64String;
                    avatarImg.style.display = 'block';
                    avatarImg.onload = function() {
                        // Image loaded successfully
                        if (avatarPlaceholder) {
                            avatarPlaceholder.style.display = 'none';
                        }
                    };
                    avatarImg.onerror = function() {
                        console.error('Failed to load uploaded avatar');
                        avatarImg.style.display = 'none';
                        if (avatarPlaceholder) avatarPlaceholder.style.display = 'flex';
                    };
                } else {
                    // If avatarImg doesn't exist yet, hide placeholder
                    if (avatarPlaceholder) {
                        avatarPlaceholder.style.display = 'none';
                    }
                }
                
                // Update header avatar if exists
                const headerAvatar = document.getElementById('headerAvatar');
                if (headerAvatar) {
                    headerAvatar.src = base64String;
                }
                
                showToast('success', 'Thành công', 'Cập nhật avatar thành công!');
            } else {
                showToast('error', 'Lỗi', result.message || 'Không thể cập nhật avatar!');
            }
        } catch (error) {
            console.error('Error uploading avatar:', error);
            showToast('error', 'Lỗi', 'Có lỗi xảy ra khi upload avatar!');
        }
    };
    
    reader.readAsDataURL(file);
}

async function updateProfile(e) {
    e.preventDefault();

    const profileData = {
        name: document.getElementById('profileNameInput').value,
        phone: document.getElementById('profilePhone').value,
        email: document.getElementById('profileEmail').value,
        vehiclePlate: document.getElementById('profileVehicle').value,
        area: document.getElementById('profileArea').value
    };

    try {
        const response = await fetch(`${API_BASE}/drivers/${currentDriver.id}/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profileData)
        });

        if (response.ok) {
            const result = await response.json();
            if (result.success) {
                currentDriver = result.driver;
                localStorage.setItem('driver', JSON.stringify(currentDriver));
                
                // Update header
                document.getElementById('headerDriverName').textContent = currentDriver.name;
                
                // Reload profile data to get updated trips count
                await loadProfileData();
                
                showToast('success', 'Thành công', 'Cập nhật thông tin thành công!');
            } else {
                showToast('error', 'Lỗi', result.message || 'Không thể cập nhật thông tin!');
            }
        } else {
            const result = await response.json();
            showToast('error', 'Lỗi', result.message || 'Không thể cập nhật thông tin!');
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        showToast('error', 'Lỗi', 'Không thể cập nhật thông tin!');
    }
}

async function changePassword(e) {
    e.preventDefault();

    const oldPassword = document.getElementById('oldPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (newPassword !== confirmPassword) {
        showToast('error', 'Lỗi', 'Mật khẩu xác nhận không khớp!');
        return;
    }

    if (newPassword.length < 6) {
        showToast('warning', 'Cảnh báo', 'Mật khẩu phải có ít nhất 6 ký tự!');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/drivers/${currentDriver.id}/change-password`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ oldPassword, newPassword })
        });

        const result = await response.json();
        
        if (response.ok && result.success) {
            showToast('success', 'Thành công', result.message || 'Đổi mật khẩu thành công!');
            document.getElementById('passwordForm').reset();
        } else {
            showToast('error', 'Lỗi', result.message || 'Mật khẩu cũ không đúng!');
        }
    } catch (error) {
        console.error('Error changing password:', error);
        showToast('error', 'Lỗi', 'Không thể kết nối đến server!');
    }
}

// ===== UTILITY FUNCTIONS =====
function formatCurrency(amount) {
    if (!amount && amount !== 0) return '0₫';
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
}

function formatCurrencySimple(amount) {
    if (!amount && amount !== 0) return '0';
    return new Intl.NumberFormat('vi-VN').format(amount);
}

function formatDateTime(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN');
}

function getTimeAgo(dateString) {
    if (!dateString) return 'N/A';
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays < 7) return `${diffDays} ngày trước`;
    return formatDateTime(dateString);
}

function getMinutesAgo(dateString) {
    if (!dateString) return 999;
    const now = new Date();
    const date = new Date(dateString);
    return Math.floor((now - date) / 60000);
}

function maskPhone(phone) {
    if (!phone) return 'N/A';
    return phone.substring(0, 3) + '****' + phone.substring(phone.length - 3);
}

function getStatusText(status) {
    const statusMap = {
        0: 'Chờ giao',
        1: 'Đã nhận',
        2: 'Đang lấy hàng',
        3: 'Đang giao',
        4: 'Hoàn thành',
        5: 'Thất bại'
    };
    return statusMap[status] || 'Không xác định';
}

function getStatusClass(status) {
    const classMap = {
        0: 'pending',
        1: 'assigned',
        2: 'pickingup',
        3: 'delivering',
        4: 'completed',
        5: 'failed'
    };
    return classMap[status] || 'pending';
}

// ===== MODAL MANAGEMENT =====
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
    }
}

// Close modal on backdrop click
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});

// ===== TOAST NOTIFICATIONS =====
function showToast(type, title, message) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-times-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };

    toast.innerHTML = `
        <div class="toast-icon">
            <i class="fas ${icons[type] || icons.info}"></i>
        </div>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;

    container.appendChild(toast);

    // Auto remove after 5 seconds
    setTimeout(() => {
        toast.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

// ===== AUTO REFRESH =====
function startAutoRefresh() {
    // Refresh pending orders every 30 seconds if online
    refreshInterval = setInterval(() => {
        if (currentDriver.status === 'AVAILABLE') {
            loadPendingOrders();
            refreshActiveOrders();
        }
    }, 30000);
}

// ===== EARNINGS CHART =====
let revenueChart = null;
let completionChart = null;
let ordersChart = null;

async function loadChartData() {
    try {
        const response = await fetch(`${API_BASE}/drivers/${currentDriver.id}/chart-data`);
        if (response.ok) {
            const chartData = await response.json();
            console.log('Chart data received:', chartData);
            initCharts(chartData);
        }
    } catch (error) {
        console.error('Error loading chart data:', error);
    }
}

function initCharts(data) {
    initRevenueChart(data);
    initCompletionChart(data);
    initOrdersChart(data);
    updateSummaryStats(data);
}

function initRevenueChart(data) {
    const ctx = document.getElementById('revenueChart');
    if (!ctx) return;

    if (revenueChart) revenueChart.destroy();

    revenueChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.dates,
            datasets: [{
                label: 'Thu nhập (VND)',
                data: data.revenues,
                backgroundColor: [
                    'rgba(255, 107, 107, 0.7)',
                    'rgba(255, 159, 64, 0.7)',
                    'rgba(255, 193, 7, 0.7)',
                    'rgba(76, 175, 80, 0.7)',
                    'rgba(33, 150, 243, 0.7)',
                    'rgba(156, 39, 176, 0.7)',
                    'rgba(76, 175, 80, 0.9)'
                ],
                borderColor: [
                    'rgba(255, 107, 107, 1)',
                    'rgba(255, 159, 64, 1)',
                    'rgba(255, 193, 7, 1)',
                    'rgba(76, 175, 80, 1)',
                    'rgba(33, 150, 243, 1)',
                    'rgba(156, 39, 176, 1)',
                    'rgba(76, 175, 80, 1)'
                ],
                borderWidth: 2,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    labels: { color: '#666', font: { size: 11 } }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return value > 0 ? (value / 1000).toFixed(0) + 'k' : '0';
                        },
                        color: '#999',
                        font: { size: 10 }
                    }
                },
                x: {
                    ticks: { color: '#999', font: { size: 10 } }
                }
            }
        }
    });
}

function initCompletionChart(data) {
    const ctx = document.getElementById('completionChart');
    if (!ctx) return;

    if (completionChart) completionChart.destroy();

    const totalOrders = data.totalOrders || 1;
    const completionRate = ((data.completedOrders / totalOrders) * 100).toFixed(1);

    completionChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Hoàn thành', 'Thất bại'],
            datasets: [{
                data: [data.completedOrders, data.failedOrders],
                backgroundColor: [
                    'rgba(76, 175, 80, 0.8)',
                    'rgba(244, 67, 54, 0.8)'
                ],
                borderColor: [
                    'rgba(76, 175, 80, 1)',
                    'rgba(244, 67, 54, 1)'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#666', font: { size: 11 }, padding: 15 }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.label + ': ' + context.parsed + ' đơn';
                        }
                    }
                }
            }
        }
    });
}

function initOrdersChart(data) {
    const ctx = document.getElementById('ordersChart');
    if (!ctx) return;

    if (ordersChart) ordersChart.destroy();

    ordersChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.dates,
            datasets: [{
                label: 'Số đơn/ngày',
                data: data.orderCounts,
                borderColor: 'rgba(33, 150, 243, 1)',
                backgroundColor: 'rgba(33, 150, 243, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 5,
                pointBackgroundColor: 'rgba(33, 150, 243, 1)',
                pointBorderColor: '#fff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    labels: { color: '#666', font: { size: 11 } }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        color: '#999',
                        font: { size: 10 }
                    }
                },
                x: {
                    ticks: { color: '#999', font: { size: 10 } }
                }
            }
        }
    });
}

function updateSummaryStats(data) {
    const totalOrders = data.totalOrders || 1;
    const completionRate = totalOrders > 0 ? ((data.completedOrders / totalOrders) * 100).toFixed(1) : 0;
    const totalRevenue = data.revenues.reduce((a, b) => a + b, 0);
    const avgPerOrder = data.completedOrders > 0 ? (totalRevenue / data.completedOrders).toFixed(0) : 0;

    document.getElementById('summaryCompleted').textContent = data.completedOrders || 0;
    document.getElementById('summaryFailed').textContent = data.failedOrders || 0;
    document.getElementById('summaryRate').textContent = completionRate + '%';
    document.getElementById('summaryAvg').textContent = formatCurrency(avgPerOrder);
}

// ===== MOBILE MENU =====
function toggleMobile() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    
    if (sidebar) {
        sidebar.classList.toggle('-translate-x-full');
        if (overlay) {
            overlay.classList.toggle('hidden');
        }
    }
}

// Close sidebar when clicking on overlay
document.addEventListener('click', (e) => {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const menuToggle = document.getElementById('menuToggle');
    
    if (overlay && e.target === overlay && !sidebar.classList.contains('-translate-x-full')) {
        sidebar.classList.add('-translate-x-full');
        overlay.classList.add('hidden');
    }
    
    if (sidebar && sidebar.classList.contains('open')) {
        // Only close if clicked on content area (not sidebar, not menu toggle)
        if (contentArea && contentArea.contains(e.target)) {
            sidebar.classList.remove('open');
        }
    }
});

// ===== LOGOUT =====
function logout() {
    if (confirm('Bạn có chắc muốn đăng xuất?')) {
        localStorage.removeItem('driver');
        // Đăng xuất xong quay về trang đăng nhập chung (user + driver)
        window.location.href = 'http://127.0.0.1:5500/pages/auth.html';
    }
}

// ===== CLEANUP =====
window.addEventListener('beforeunload', () => {
    if (refreshInterval) {
        clearInterval(refreshInterval);
    }
});
