// API Base URL (driver backend chạy trên 8081, tách khỏi user-backend 8080)
const API_BASE = 'http://localhost:8081/api';

// Login Form Handler
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorMessage = document.getElementById('errorMessage');

    try {
        const response = await fetch(`${API_BASE}/drivers/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (data.success) {
            // Lưu thông tin tài xế vào localStorage
            localStorage.setItem('driver', JSON.stringify(data.driver));
            
            // Clear any old cache và chuyển hướng đến driver dashboard mới
            // Thêm timestamp để tránh cache
            window.location.href = 'driver-dashboard.html?t=' + Date.now();
        } else {
            // Hiển thị lỗi
            errorMessage.textContent = data.message || 'Đăng nhập thất bại!';
            errorMessage.style.display = 'block';
        }
    } catch (error) {
        console.error('Login error:', error);
        errorMessage.textContent = 'Không thể kết nối đến server. Vui lòng kiểm tra lại!';
        errorMessage.style.display = 'block';
    }
});
