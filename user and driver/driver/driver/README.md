# 🚗 HỆ THỐNG QUẢN LÝ GIAO HÀNG - TÀI XẾ

Hệ thống quản lý giao hàng thức ăn cho tài xế, xây dựng bằng **Spring Boot** (Backend) và **HTML/CSS/JavaScript** (Frontend).

---

## 📋 TÍNH NĂNG

### 1. Đăng nhập tài xế
- Tài xế đăng nhập vào hệ thống
- Xác thực thông tin và trạng thái hoạt động

### 2. Cập nhật trạng thái hoạt động
- **AVAILABLE**: Sẵn sàng nhận đơn
- **OFFLINE**: Không nhận đơn

### 3. Xem danh sách đơn chờ giao
- Hiển thị các đơn đã chuẩn bị xong
- Chưa có tài xế nhận
- Thông tin: Mã đơn, địa chỉ giao, khoảng cách ước lượng

### 4. Nhận đơn giao hàng
- Tài xế chọn và nhận một đơn giao
- Hệ thống gán đơn cho tài xế
- Cập nhật trạng thái đơn: **ASSIGNED**

### 5. Xem chi tiết giao hàng
- Thông tin khách hàng
- Địa chỉ giao hàng
- Danh sách món ăn
- Ghi chú giao hàng

### 6. Cập nhật trạng thái giao hàng
Tài xế cập nhật trạng thái theo tiến trình:
- **ASSIGNED** → **PICKING_UP** (Đang lấy hàng)
- **PICKING_UP** → **DELIVERING** (Đang giao)
- **DELIVERING** → **COMPLETED** (Hoàn thành)

### 7. Hoàn thành đơn giao
- Xác nhận giao hàng thành công
- Lưu lịch sử giao hàng của tài xế

---

## 🛠️ CÔNG NGHỆ SỬ DỤNG

### Backend
- **Spring Boot 3.2.5**
- **Spring Data MongoDB**
- **MongoDB Atlas** (Cloud Database)

### Frontend
- **HTML5**
- **CSS3** (Responsive Design)
- **Vanilla JavaScript**
- **Fetch API** (REST Communication)

---

## 📁 CẤU TRÚC DỰ ÁN

```
fooddelivery/
├── src/
│   ├── main/
│   │   ├── java/com/example/fooddelivery/
│   │   │   ├── FooddeliveryApplication.java
│   │   │   ├── model/
│   │   │   │   ├── Driver.java          # Entity tài xế
│   │   │   │   └── Order.java           # Entity đơn hàng
│   │   │   ├── repository/
│   │   │   │   ├── DriverRepository.java
│   │   │   │   └── OrderRepository.java
│   │   │   ├── service/
│   │   │   │   ├── DriverService.java   # Business logic tài xế
│   │   │   │   └── OrderService.java    # Business logic đơn hàng
│   │   │   └── controller/
│   │   │       ├── DriverController.java # REST API tài xế
│   │   │       └── OrderController.java  # REST API đơn hàng
│   │   └── resources/
│   │       ├── application.properties
│   │       └── static/
│   │           ├── index.html           # Redirect trang chủ
│   │           ├── login.html           # Trang đăng nhập
│   │           ├── dashboard.html       # Trang dashboard tài xế
│   │           ├── setup.html           # Trang tạo dữ liệu test
│   │           ├── css/
│   │           │   └── style.css        # CSS chính
│   │           └── js/
│   │               ├── login.js         # Logic đăng nhập
│   │               └── dashboard.js     # Logic dashboard
│   └── test/
└── pom.xml
```

---

## 🚀 HƯỚNG DẪN CÀI ĐẶT VÀ CHẠY

### 1. Yêu cầu hệ thống
- **Java 17+**
- **Maven 3.6+**
- **MongoDB Atlas** (đã được cấu hình)
- **VS Code** hoặc **IntelliJ IDEA**

### 2. Clone hoặc mở project
Mở thư mục `fooddelivery` trong VS Code.

### 3. Cấu hình MongoDB
File `application.properties` đã được cấu hình sẵn:
```properties
spring.data.mongodb.uri=mongodb+srv://admin:hello12345@cluster0.krjlsfr.mongodb.net/food_delivery?retryWrites=true&w=majority
server.port=8080
```

### 4. Build và chạy ứng dụng

#### Cách 1: Sử dụng Maven
```bash
# Build project
mvn clean install

# Chạy ứng dụng
mvn spring-boot:run
```

#### Cách 2: Chạy trong VS Code
- Mở file `FooddeliveryApplication.java`
- Nhấn **F5** hoặc click **Run** ở thanh menu

### 5. Truy cập ứng dụng
- **Frontend**: http://localhost:8080
- **Trang tạo dữ liệu test**: http://localhost:8080/setup.html
- **API Docs**: http://localhost:8080/api/drivers

---

## 🧪 TẠO DỮ LIỆU TEST

### Cách 1: Sử dụng trang Setup
1. Truy cập: http://localhost:8080/setup.html
2. Click các nút để tạo tài xế và đơn hàng mẫu

### Cách 2: Sử dụng API
#### Tạo tài xế
```bash
curl -X POST http://localhost:8080/api/drivers \
  -H "Content-Type: application/json" \
  -d '{
    "username": "driver1",
    "password": "123456",
    "name": "Nguyễn Văn A",
    "phone": "0901234567",
    "vehiclePlate": "XX-1234",
    "area": "Quận 1"
  }'
```

#### Tạo đơn hàng
```bash
curl -X POST http://localhost:8080/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "Nguyễn Thị B",
    "customerPhone": "0912345678",
    "deliveryAddress": "123 Lê Lợi, Q1, TP.HCM",
    "items": ["Phở bò", "Trà đá"],
    "estimatedDistance": 2.5,
    "notes": "Giao trước 12h"
  }'
```

---

## 📱 HƯỚNG DẪN SỬ DỤNG

### 1. Đăng nhập
- Truy cập: http://localhost:8080/login.html
- Nhập thông tin:
  - **Username**: `driver1`
  - **Password**: `123456`
- Click **Đăng nhập**

### 2. Bật/Tắt trạng thái nhận đơn
- Click **Bật nhận đơn (AVAILABLE)** để sẵn sàng nhận đơn
- Click **Tắt nhận đơn (OFFLINE)** để ngừng nhận đơn

### 3. Xem và nhận đơn chờ giao
- Tab **Đơn chờ giao**: Hiển thị các đơn PENDING
- Click **Nhận đơn** để nhận đơn giao hàng
- Click **Chi tiết** để xem thông tin đầy đủ

### 4. Quản lý đơn của tôi
- Tab **Đơn của tôi**: Hiển thị các đơn đã nhận
- Cập nhật trạng thái theo từng bước:
  - **Đang lấy hàng** → **Đang giao hàng** → **Hoàn thành**

---

## 🔌 API ENDPOINTS

### Driver APIs (`/api/drivers`)

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/login` | Đăng nhập tài xế |
| PUT | `/{id}/status` | Cập nhật trạng thái AVAILABLE/OFFLINE |
| GET | `/orders/pending` | Lấy danh sách đơn chờ giao |
| POST | `/{driverId}/orders/{orderId}/accept` | Nhận đơn giao hàng |
| GET | `/orders/{orderId}` | Xem chi tiết đơn hàng |
| PUT | `/orders/{orderId}/status` | Cập nhật trạng thái giao hàng |
| GET | `/{driverId}/orders` | Lấy đơn hàng của tài xế |
| GET | `/{driverId}` | Lấy thông tin tài xế |

### Order APIs (`/api/orders`)

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/` | Tạo đơn hàng mới |
| GET | `/` | Lấy tất cả đơn hàng |
| GET | `/{orderId}` | Lấy chi tiết đơn hàng |

---

## 🎨 GIAO DIỆN

### Trang đăng nhập
- Thiết kế hiện đại với gradient background
- Form đăng nhập đơn giản, dễ sử dụng
- Thông báo lỗi rõ ràng

### Dashboard
- **Header**: Tên tài xế, trạng thái, nút đăng xuất
- **Status Control**: Bật/tắt chế độ nhận đơn
- **Statistics**: Hiển thị số đơn đã giao và đơn đang giao
- **Tabs**: 
  - Đơn chờ giao (PENDING)
  - Đơn của tôi (MY ORDERS)
- **Order Cards**: Hiển thị thông tin đơn hàng trực quan
- **Modal**: Xem chi tiết đơn hàng

### Responsive Design
- Giao diện tương thích với mobile, tablet, desktop
- Sử dụng CSS Grid và Flexbox

---

## 🔒 BẢO MẬT

⚠️ **Lưu ý**: Đây là ứng dụng demo, không sử dụng cho production.

Để tăng cường bảo mật, cần thêm:
- **JWT Authentication** thay vì lưu thông tin trong localStorage
- **Password Hashing** (BCrypt)
- **HTTPS**
- **Rate Limiting**
- **Input Validation**

---

## 📊 TRẠNG THÁI ĐƠN HÀNG

```
PENDING (Chờ giao)
    ↓
ASSIGNED (Đã nhận) - Tài xế nhận đơn
    ↓
PICKING_UP (Đang lấy hàng) - Tài xế đang đến lấy hàng
    ↓
DELIVERING (Đang giao) - Tài xế đang giao hàng
    ↓
COMPLETED (Hoàn thành) - Đã giao thành công
```

---

## 🐛 XỬ LÝ LỖI

### Lỗi kết nối MongoDB
```
Kiểm tra:
1. Internet connection
2. MongoDB URI trong application.properties
3. MongoDB Atlas whitelist IP
```

### Lỗi CORS
```
Backend đã cấu hình @CrossOrigin(origins = "*")
Nếu vẫn lỗi, kiểm tra trình duyệt console
```

### Lỗi 404 Not Found
```
Kiểm tra:
1. Server đã chạy chưa (port 8080)
2. URL đúng chưa
3. Controller đã có @RequestMapping chưa
```

---

## 📞 HỖ TRỢ

Nếu gặp vấn đề, kiểm tra:
1. **Console log** trong trình duyệt (F12)
2. **Terminal log** của Spring Boot
3. **MongoDB Atlas** logs

---

## 🎯 TÍNH NĂNG MỞ RỘNG (Tương lai)

- [ ] Tích hợp Google Maps API cho định vị thực tế
- [ ] Notification thời gian thực (WebSocket)
- [ ] Lịch sử giao hàng chi tiết
- [ ] Đánh giá từ khách hàng
- [ ] Thống kê thu nhập tài xế
- [ ] Chat với khách hàng
- [ ] Multiple languages support

---

## 📝 LICENSE

This project is for educational purposes.

---

**Developed with ❤️ using Spring Boot & Vanilla JavaScript**
