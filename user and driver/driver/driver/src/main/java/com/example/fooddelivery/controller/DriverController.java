package com.example.fooddelivery.controller;
import com.example.fooddelivery.dto.*;
import com.example.fooddelivery.model.Driver;
import com.example.fooddelivery.model.Order;
import com.example.fooddelivery.service.DriverService;
import com.example.fooddelivery.service.OrderService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/drivers")
@CrossOrigin(origins = "*")
public class DriverController {

    private final DriverService driverService;
    private final OrderService orderService;

    public DriverController(DriverService driverService, OrderService orderService) {
        this.driverService = driverService;
        this.orderService = orderService;
    }

    // 1. Đăng nhập tài xế
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@RequestBody LoginRequest request) {
        Driver driver = driverService.login(request.getUsername(), request.getPassword());
        
        if (driver != null) {
            return ResponseEntity.ok(LoginResponse.success(driver));
        } else {
            return ResponseEntity.status(401).body(
                LoginResponse.failure("Sai tên đăng nhập hoặc mật khẩu")
            );
        }
    }

    // 2. Cập nhật trạng thái hoạt động (AVAILABLE / OFFLINE)
    @PutMapping("/{driverId}/status")
    public ResponseEntity<Driver> updateStatus(
            @PathVariable String driverId,
            @RequestBody UpdateStatusRequest request) {
        
        Driver driver = driverService.updateStatus(driverId, request.getStatus());
        
        if (driver != null) {
            return ResponseEntity.ok(driver);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    // 3. Xem danh sách đơn chờ giao (PENDING)
    @GetMapping("/orders/pending")
    public ResponseEntity<List<Order>> getPendingOrders() {
        List<Order> orders = orderService.getPendingOrders();
        return ResponseEntity.ok(orders);
    }

    // 4. Nhận đơn giao hàng
    @PostMapping("/{driverId}/orders/{orderId}/accept")
    public ResponseEntity<ApiResponse<Order>> acceptOrder(
            @PathVariable String driverId,
            @PathVariable String orderId) {
        
        // Kiểm tra xem driver có đang AVAILABLE không
        Driver driver = driverService.getDriverById(driverId);
        if (driver == null) {
            return ResponseEntity.status(404).body(
                ApiResponse.error("Không tìm thấy tài xế!")
            );
        }
        
        if (!"AVAILABLE".equals(driver.getStatus())) {
            return ResponseEntity.status(400).body(
                ApiResponse.error("Bạn phải ở chế độ ONLINE để nhận đơn!")
            );
        }
        
        Order order = orderService.assignOrder(orderId, driverId);
        
        if (order != null) {
            return ResponseEntity.ok(ApiResponse.success("Đã nhận đơn hàng!", order));
        } else {
            return ResponseEntity.badRequest().body(
                ApiResponse.error("Không thể nhận đơn. Đơn đã được nhận hoặc không tồn tại.")
            );
        }
    }
    
    // 4.1 Từ chối đơn giao hàng
    @PostMapping("/{driverId}/orders/{orderId}/reject")
    public ResponseEntity<ApiResponse<Order>> rejectOrder(
            @PathVariable String driverId,
            @PathVariable String orderId,
            @RequestBody RejectOrderRequest request) {
        
        Order order = orderService.rejectOrder(orderId, driverId, 
            request.getReason(), request.getNotes());
        
        if (order != null) {
            return ResponseEntity.ok(ApiResponse.success("Đã từ chối đơn hàng!", order));
        } else {
            return ResponseEntity.badRequest().body(
                ApiResponse.error("Không thể từ chối đơn. Đơn đã được nhận hoặc bạn đã từ chối rồi.")
            );
        }
    }
    // 5. Xem chi tiết đơn hàng
    @GetMapping("/orders/{orderId}")
    public ResponseEntity<Order> getOrderDetail(@PathVariable String orderId) {
        Order order = orderService.getOrderById(orderId);
        
        if (order != null) {
            return ResponseEntity.ok(order);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    // 6. Cập nhật trạng thái giao hàng
    @PutMapping("/orders/{orderId}/status")
    public ResponseEntity<Order> updateOrderStatus(
            @PathVariable String orderId,
            @RequestBody OrderStatusRequest request) {
        
        Order order = orderService.updateOrderStatusWithEarnings(orderId, request.getStatus());
        
        if (order != null) {
            return ResponseEntity.ok(order);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    // 7. Lấy đơn hàng của tài xế
    @GetMapping("/{driverId}/orders")
    public ResponseEntity<List<Order>> getDriverOrders(@PathVariable String driverId) {
        List<Order> orders = orderService.getOrdersByDriver(driverId);
        return ResponseEntity.ok(orders);
    }

    // 8. Lấy thông tin tài xế
    @GetMapping("/{driverId}")
    public ResponseEntity<Driver> getDriverInfo(@PathVariable String driverId) {
        Driver driver = driverService.getDriverById(driverId);
        
        if (driver != null) {
            return ResponseEntity.ok(driver);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    // === API hỗ trợ (để test) ===
    
    // Tạo tài xế mới
    @PostMapping
    public ResponseEntity<Driver> createDriver(@RequestBody Driver driver) {
        Driver created = driverService.createDriver(driver);
        return ResponseEntity.ok(created);
    }

    // Lấy tất cả tài xế
    @GetMapping
    public ResponseEntity<List<Driver>> getAllDrivers() {
        List<Driver> drivers = driverService.getAllDrivers();
        return ResponseEntity.ok(drivers);
    }

    // ===== CHỨC NĂNG MỚI =====
    
    // 9. Cập nhật thông tin profile
    @PutMapping("/{driverId}/profile")
    public ResponseEntity<ApiResponse<Driver>> updateProfile(
            @PathVariable String driverId,
            @RequestBody UpdateProfileRequest request) {
        
        Driver driver = driverService.updateProfile(driverId, request);
        
        if (driver != null) {
            return ResponseEntity.ok(ApiResponse.success("Cập nhật thông tin thành công!", driver));
        } else {
            return ResponseEntity.status(404).body(
                ApiResponse.error("Không tìm thấy tài xế!")
            );
        }
    }

    // 10. Đổi mật khẩu
    @PutMapping("/{driverId}/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @PathVariable String driverId,
            @RequestBody ChangePasswordRequest request) {
        
        boolean success = driverService.changePassword(
            driverId, 
            request.getOldPassword(), 
            request.getNewPassword()
        );
        
        if (success) {
            return ResponseEntity.ok(ApiResponse.success("Đổi mật khẩu thành công!", null));
        } else {
            return ResponseEntity.badRequest().body(
                ApiResponse.error("Mật khẩu cũ không đúng!")
            );
        }
    }

    // 11. Lấy lịch sử giao hàng với filter
    @GetMapping("/{driverId}/history")
    public ResponseEntity<List<Order>> getOrderHistory(
            @PathVariable String driverId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String dateTo) {
        
        List<Order> orders = driverService.getOrderHistory(driverId, status, date, dateTo);
        return ResponseEntity.ok(orders);
    }

    // 12. Thống kê thu nhập
    @GetMapping("/{driverId}/earnings")
    public ResponseEntity<Map<String, Object>> getEarnings(
            @PathVariable String driverId,
            @RequestParam(required = false) String period) {
        
        Map<String, Object> earnings = driverService.getEarningsStats(driverId, period);
        return ResponseEntity.ok(earnings);
    }

    // 13. Báo cáo giao thất bại
    @PutMapping("/orders/{orderId}/report-failed")
    public ResponseEntity<?> reportFailedDelivery(
            @PathVariable String orderId,
            @RequestBody Map<String, String> request) {
        
        String reason = request.get("reason");
        String notes = request.get("notes");
        
        Order order = orderService.markOrderAsFailed(orderId, reason, notes);
        
        if (order != null) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("order", order);
            response.put("message", "Đã báo cáo giao thất bại!");
            return ResponseEntity.ok(response);
        } else {
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "Không thể cập nhật đơn hàng!");
            return ResponseEntity.badRequest().body(response);
        }
    }

    // 14. Đánh giá từ khách hàng (optional - admin có thể gọi)
    @PostMapping("/{driverId}/rating")
    public ResponseEntity<?> addRating(
            @PathVariable String driverId,
            @RequestBody Map<String, Integer> ratingData) {
        
        Integer rating = ratingData.get("rating");
        Driver driver = driverService.addRating(driverId, rating);
        
        if (driver != null) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("driver", driver);
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    // 15. Lấy số liệu thống kê tổng quan
    @GetMapping("/{driverId}/dashboard-stats")
    public ResponseEntity<Map<String, Object>> getDashboardStats(@PathVariable String driverId) {
        Map<String, Object> stats = driverService.getDashboardStats(driverId);
        return ResponseEntity.ok(stats);
    }

    // 16. Lấy dữ liệu biểu đồ 7 ngày
    @GetMapping("/{driverId}/chart-data")
    public ResponseEntity<Map<String, Object>> getChartData(@PathVariable String driverId) {
        Map<String, Object> chartData = driverService.getChartData(driverId);
        return ResponseEntity.ok(chartData);
    }

    // 17. Upload avatar
    @PutMapping("/{driverId}/avatar")
    public ResponseEntity<?> uploadAvatar(
            @PathVariable String driverId,
            @RequestBody Map<String, String> request) {
        
        String avatarBase64 = request.get("avatar");
        Driver driver = driverService.updateAvatar(driverId, avatarBase64);
        
        if (driver != null) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("driver", driver);
            response.put("message", "Cập nhật avatar thành công!");
            return ResponseEntity.ok(response);
        } else {
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "Không tìm thấy tài xế!");
            return ResponseEntity.notFound().build();
        }
    }
}
