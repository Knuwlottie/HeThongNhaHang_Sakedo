package com.example.fooddelivery.service;

import com.example.fooddelivery.dto.UpdateProfileRequest;
import com.example.fooddelivery.model.Driver;
import com.example.fooddelivery.model.Order;
import com.example.fooddelivery.repository.DriverRepository;
import com.example.fooddelivery.repository.OrderRepository;
import org.springframework.stereotype.Service;
import com.example.fooddelivery.exception.DriverNotFoundException;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class DriverService {

    private final DriverRepository driverRepository;
    private final OrderRepository orderRepository;

    public DriverService(DriverRepository driverRepository, OrderRepository orderRepository) {
        this.driverRepository = driverRepository;
        this.orderRepository = orderRepository;
    }

    // Đăng nhập tài xế
    public Driver login(String username, String password) {
        Optional<Driver> driver = driverRepository.findByUsername(username);
        
        if (driver.isPresent() && driver.get().getPassword().equals(password)) {
            return driver.get();
        }
        return null; // Đăng nhập thất bại
    }

    // Cập nhật trạng thái tài xế (AVAILABLE / OFFLINE)
    public Driver updateStatus(String driverId, String status) {

    Optional<Driver> driverOpt = driverRepository.findById(driverId);

    if (driverOpt.isPresent()) {
        Driver driver = driverOpt.get();
        driver.setStatus(status);
        return driverRepository.save(driver);
    }

    throw new DriverNotFoundException("Driver not found");
}

    // Lấy thông tin tài xế
    public Driver getDriverById(String driverId) {
        return driverRepository.findById(driverId).orElse(null);
    }

    // Lấy tất cả tài xế
    public List<Driver> getAllDrivers() {
        return driverRepository.findAll();
    }

    // Tăng số đơn đã hoàn thành
    public void incrementCompletedOrders(String driverId) {
        Optional<Driver> driverOpt = driverRepository.findById(driverId);
        
        if (driverOpt.isPresent()) {
            Driver driver = driverOpt.get();
            Integer completed = driver.getCompletedOrders();
            driver.setCompletedOrders(completed == null ? 1 : completed + 1);
            driverRepository.save(driver);
        }
    }

    // Tạo tài xế mới
    public Driver createDriver(Driver driver) {
        if (driver.getCompletedOrders() == null) {
            driver.setCompletedOrders(0);
        }
        if (driver.getStatus() == null) {
            driver.setStatus("OFFLINE");
        }
        if (driver.getTotalEarnings() == null) {
            driver.setTotalEarnings(0.0);
        }
        if (driver.getDailyEarnings() == null) {
            driver.setDailyEarnings(0.0);
        }
        if (driver.getFailedOrders() == null) {
            driver.setFailedOrders(0);
        }
        if (driver.getRating() == null) {
            driver.setRating(5.0);
        }
        driver.setCreatedAt(java.time.LocalDateTime.now());
        return driverRepository.save(driver);
    }

    // ===== CHỨC NĂNG MỚI =====

    // Cập nhật profile
    public Driver updateProfile(String driverId, UpdateProfileRequest request) {
        Optional<Driver> driverOpt = driverRepository.findById(driverId);
        
        if (driverOpt.isPresent()) {
            Driver driver = driverOpt.get();
            
            if (request.getName() != null && !request.getName().isEmpty()) {
                driver.setName(request.getName());
            }
            if (request.getPhone() != null && !request.getPhone().isEmpty()) {
                driver.setPhone(request.getPhone());
            }
            if (request.getEmail() != null && !request.getEmail().isEmpty()) {
                driver.setEmail(request.getEmail());
            }
            if (request.getVehicleType() != null && !request.getVehicleType().isEmpty()) {
                driver.setVehicleType(request.getVehicleType());
            }
            if (request.getLicensePlate() != null && !request.getLicensePlate().isEmpty()) {
                driver.setVehiclePlate(request.getLicensePlate());
            }
            
            return driverRepository.save(driver);
        }
        return null;
    }

    // Đổi mật khẩu
    public boolean changePassword(String driverId, String oldPassword, String newPassword) {
        Optional<Driver> driverOpt = driverRepository.findById(driverId);
        
        if (driverOpt.isPresent()) {
            Driver driver = driverOpt.get();
            
            if (driver.getPassword().equals(oldPassword)) {
                driver.setPassword(newPassword);
                driverRepository.save(driver);
                return true;
            }
        }
        return false;
    }

    // Cập nhật avatar
    public Driver updateAvatar(String driverId, String avatarBase64) {
        Optional<Driver> driverOpt = driverRepository.findById(driverId);
        
        if (driverOpt.isPresent()) {
            Driver driver = driverOpt.get();
            driver.setAvatar(avatarBase64);
            return driverRepository.save(driver);
        }
        return null;
    }

    // Lấy lịch sử với filter
    public List<Order> getOrderHistory(String driverId, String status, String dateFrom, String dateTo) {
        // Lấy tất cả đơn của driver
        List<Order> orders = orderRepository.findByDriverId(driverId);
        
        // Lọc theo status
        if (status != null && !status.isEmpty()) {
            try {
                Integer statusCode = Integer.parseInt(status);
                orders = orders.stream()
                        .filter(order -> statusCode.equals(order.getStatus()))
                        .collect(Collectors.toList());
            } catch (NumberFormatException e) {
                // Ignore invalid status
            }
        }
        
        // Lọc theo khoảng thời gian
        if (dateFrom != null && !dateFrom.isEmpty()) {
            try {
                java.time.LocalDate fromDate = java.time.LocalDate.parse(dateFrom);
                java.time.LocalDate toDate = (dateTo != null && !dateTo.isEmpty()) 
                    ? java.time.LocalDate.parse(dateTo) 
                    : java.time.LocalDate.now();
                
                orders = orders.stream()
                        .filter(order -> {
                            // Ưu tiên completedAt, nếu không có thì dùng createdAt
                            java.time.LocalDateTime orderDateTime = order.getCompletedAt() != null 
                                ? order.getCompletedAt() 
                                : order.getCreatedAt();
                            
                            if (orderDateTime != null) {
                                java.time.LocalDate orderDate = orderDateTime.toLocalDate();
                                // Kiểm tra ngày nằm trong khoảng (bao gồm cả fromDate và toDate)
                                return (orderDate.isEqual(fromDate) || orderDate.isAfter(fromDate)) 
                                    && (orderDate.isEqual(toDate) || orderDate.isBefore(toDate));
                            }
                            return false;
                        })
                        .collect(Collectors.toList());
            } catch (Exception e) {
                // Ignore invalid date format
                System.err.println("Invalid date format: " + e.getMessage());
            }
        }
        
        // Sắp xếp theo thời gian mới nhất
        orders.sort((o1, o2) -> {
            java.time.LocalDateTime date1 = o1.getCompletedAt() != null ? o1.getCompletedAt() : o1.getCreatedAt();
            java.time.LocalDateTime date2 = o2.getCompletedAt() != null ? o2.getCompletedAt() : o2.getCreatedAt();
            if (date1 == null && date2 == null) return 0;
            if (date1 == null) return 1;
            if (date2 == null) return -1;
            return date2.compareTo(date1); // Mới nhất trước
        });
        
        return orders;
    }

    // Thống kê thu nhập
    public java.util.Map<String, Object> getEarningsStats(String driverId, String period) {
        java.util.Map<String, Object> stats = new java.util.HashMap<>();
        Optional<Driver> driverOpt = driverRepository.findById(driverId);
        
        if (driverOpt.isPresent()) {
            Driver driver = driverOpt.get();
            
            // Lấy tất cả orders của driver
            List<Order> allOrders = orderRepository.findByDriverId(driverId);
            
            java.time.LocalDate today = java.time.LocalDate.now();
            
            // Tính thu nhập cho hôm nay (daily)
            Double dailyEarnings = 0.0;
            Integer dailyCompletedOrders = 0;
            Integer dailyFailedOrders = 0;
            
            // Tính thu nhập tuần (7 ngày gần nhất)
            Double weeklyEarnings = 0.0;
            Integer weeklyCompletedOrders = 0;
            Integer weeklyFailedOrders = 0;
            java.time.LocalDate weekStart = today.minusDays(6);
            
            // Tính thu nhập tháng (30 ngày gần nhất)
            Double monthlyEarnings = 0.0;
            Integer monthlyCompletedOrders = 0;
            Integer monthlyFailedOrders = 0;
            java.time.LocalDate monthStart = today.minusDays(29);
            
            for (Order order : allOrders) {
                if (order.getCompletedAt() != null) {
                    java.time.LocalDate orderDate = order.getCompletedAt().toLocalDate();
                    Double fee = order.getShippingFee() != null ? order.getShippingFee() : 0.0;
                    
                    // Thu nhập hôm nay
                    if (orderDate.equals(today)) {
                        if (order.getStatus() == 4) { // COMPLETED
                            dailyEarnings += fee;
                            dailyCompletedOrders++;
                        } else if (order.getStatus() == 5) { // FAILED
                            dailyFailedOrders++;
                        }
                    }
                    
                    // Thu nhập tuần (trong 7 ngày gần nhất)
                    if (!orderDate.isBefore(weekStart) && !orderDate.isAfter(today)) {
                        if (order.getStatus() == 4) {
                            weeklyEarnings += fee;
                            weeklyCompletedOrders++;
                        } else if (order.getStatus() == 5) {
                            weeklyFailedOrders++;
                        }
                    }
                    
                    // Thu nhập tháng (trong 30 ngày gần nhất)
                    if (!orderDate.isBefore(monthStart) && !orderDate.isAfter(today)) {
                        if (order.getStatus() == 4) {
                            monthlyEarnings += fee;
                            monthlyCompletedOrders++;
                        } else if (order.getStatus() == 5) {
                            monthlyFailedOrders++;
                        }
                    }
                }
            }
            
            // Tính average dựa trên period được chọn
            Double averagePerOrder = 0.0;
            Integer completedOrdersForPeriod = 0;
            Integer failedOrdersForPeriod = 0;
            
            if ("week".equals(period)) {
                completedOrdersForPeriod = weeklyCompletedOrders;
                failedOrdersForPeriod = weeklyFailedOrders;
                if (weeklyCompletedOrders > 0) {
                    averagePerOrder = weeklyEarnings / weeklyCompletedOrders;
                }
            } else if ("month".equals(period)) {
                completedOrdersForPeriod = monthlyCompletedOrders;
                failedOrdersForPeriod = monthlyFailedOrders;
                if (monthlyCompletedOrders > 0) {
                    averagePerOrder = monthlyEarnings / monthlyCompletedOrders;
                }
            } else { // "day" hoặc null
                completedOrdersForPeriod = dailyCompletedOrders;
                failedOrdersForPeriod = dailyFailedOrders;
                if (dailyCompletedOrders > 0) {
                    averagePerOrder = dailyEarnings / dailyCompletedOrders;
                }
            }
            
            // Lấy dữ liệu tổng từ driver
            Double totalEarnings = driver.getTotalEarnings() != null ? driver.getTotalEarnings() : 0.0;
            
            // Trả về tất cả các khoảng thời gian
            stats.put("dailyEarnings", dailyEarnings);
            stats.put("weeklyEarnings", weeklyEarnings);
            stats.put("monthlyEarnings", monthlyEarnings);
            stats.put("totalEarnings", totalEarnings);
            stats.put("completedOrders", completedOrdersForPeriod);
            stats.put("failedOrders", failedOrdersForPeriod);
            stats.put("averagePerOrder", averagePerOrder);
            stats.put("period", period != null ? period : "day");
        }
        
        return stats;
    }

    private double calculateAverageEarnings(Driver driver) {
        if (driver.getCompletedOrders() != null && driver.getCompletedOrders() > 0) {
            double total = driver.getTotalEarnings() != null ? driver.getTotalEarnings() : 0.0;
            return total / driver.getCompletedOrders();
        }
        return 0.0;
    }

    // Thêm đánh giá
    public Driver addRating(String driverId, Integer rating) {
        Optional<Driver> driverOpt = driverRepository.findById(driverId);
        
        if (driverOpt.isPresent()) {
            Driver driver = driverOpt.get();
            
            // Tính rating trung bình (giả sử mỗi order có 1 rating)
            Double currentRating = driver.getRating() != null ? driver.getRating() : 5.0;
            Integer completedOrders = driver.getCompletedOrders() != null ? driver.getCompletedOrders() : 1;
            
            double newRating = ((currentRating * completedOrders) + rating) / (completedOrders + 1);
            driver.setRating(Math.round(newRating * 10.0) / 10.0);
            
            return driverRepository.save(driver);
        }
        return null;
    }

    // Lấy thống kê dashboard
    public java.util.Map<String, Object> getDashboardStats(String driverId) {
        java.util.Map<String, Object> stats = new java.util.HashMap<>();
        Optional<Driver> driverOpt = driverRepository.findById(driverId);
        
        if (driverOpt.isPresent()) {
            Driver driver = driverOpt.get();
            
            stats.put("completedOrders", driver.getCompletedOrders() != null ? driver.getCompletedOrders() : 0);
            stats.put("failedOrders", driver.getFailedOrders() != null ? driver.getFailedOrders() : 0);
            stats.put("rating", driver.getRating() != null ? driver.getRating() : 5.0);
            stats.put("dailyEarnings", driver.getDailyEarnings() != null ? driver.getDailyEarnings() : 0.0);
            stats.put("totalEarnings", driver.getTotalEarnings() != null ? driver.getTotalEarnings() : 0.0);
            stats.put("status", driver.getStatus());
            
            // Đếm số đơn đang giao
            List<Order> orders = orderRepository.findByDriverId(driverId);
            long activeCount = orders.stream()
                    .filter(order -> order.getStatus() != null && 
                            (order.getStatus() == 1 || order.getStatus() == 2 || order.getStatus() == 3)) // 1=ASSIGNED, 2=PICKING_UP, 3=DELIVERING
                    .count();
            stats.put("activeOrders", activeCount);
        }
        
        return stats;
    }

    // Cập nhật thu nhập sau khi hoàn thành đơn
    public void updateEarnings(String driverId, Double shippingFee) {
        System.out.println(">>> updateEarnings called for driver: " + driverId + ", fee: " + shippingFee);
        Optional<Driver> driverOpt = driverRepository.findById(driverId);
        
        if (driverOpt.isPresent()) {
            Driver driver = driverOpt.get();
            System.out.println(">>> Found driver: " + driver.getName());
            System.out.println(">>> Current dailyEarnings: " + driver.getDailyEarnings());
            System.out.println(">>> Current totalEarnings: " + driver.getTotalEarnings());
            
            Double currentDaily = driver.getDailyEarnings() != null ? driver.getDailyEarnings() : 0.0;
            Double currentTotal = driver.getTotalEarnings() != null ? driver.getTotalEarnings() : 0.0;
            
            Double newDaily = currentDaily + shippingFee;
            Double newTotal = currentTotal + shippingFee;
            
            driver.setDailyEarnings(newDaily);
            driver.setTotalEarnings(newTotal);
            
            System.out.println(">>> New dailyEarnings: " + newDaily);
            System.out.println(">>> New totalEarnings: " + newTotal);
            
            driverRepository.save(driver);
            System.out.println(">>> Driver saved successfully");
        } else {
            System.out.println(">>> ERROR: Driver not found!");
        }
    }

    // Tăng số đơn thất bại
    public void incrementFailedOrders(String driverId) {
        Optional<Driver> driverOpt = driverRepository.findById(driverId);
        
        if (driverOpt.isPresent()) {
            Driver driver = driverOpt.get();
            Integer failed = driver.getFailedOrders();
            driver.setFailedOrders(failed == null ? 1 : failed + 1);
            driverRepository.save(driver);
        }
    }

    // Lấy dữ liệu biểu đồ 7 ngày
    public java.util.Map<String, Object> getChartData(String driverId) {
        java.util.Map<String, Object> chartData = new java.util.HashMap<>();
        
        // Lấy tất cả orders của driver
        List<Order> allOrders = orderRepository.findByDriverId(driverId);
        
        // Tính dữ liệu cho 7 ngày gần nhất
        java.time.LocalDate today = java.time.LocalDate.now();
        java.util.List<String> dates = new java.util.ArrayList<>();
        java.util.List<Double> revenues = new java.util.ArrayList<>();
        java.util.List<Integer> orderCounts = new java.util.ArrayList<>();
        
        for (int i = 6; i >= 0; i--) {
            java.time.LocalDate date = today.minusDays(i);
            dates.add(date.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM")));
            
            // Tính revenue cho ngày này
            Double dayRevenue = 0.0;
            Integer dayOrderCount = 0;
            
            for (Order order : allOrders) {
                if (order.getCompletedAt() != null) {
                    java.time.LocalDate completedDate = order.getCompletedAt().toLocalDate();
                    if (completedDate.equals(date) && order.getStatus() == 4) { // 4 = COMPLETED
                        dayRevenue += order.getShippingFee() != null ? order.getShippingFee() : 0.0;
                        dayOrderCount++;
                    }
                }
            }
            
            revenues.add(dayRevenue);
            orderCounts.add(dayOrderCount);
        }
        
        // Tính tỷ lệ hoàn thành
        long completedCount = allOrders.stream().filter(o -> o.getStatus() == 4).count();
        long failedCount = allOrders.stream().filter(o -> o.getStatus() == 5).count();
        
        chartData.put("dates", dates);
        chartData.put("revenues", revenues);
        chartData.put("orderCounts", orderCounts);
        chartData.put("completedOrders", completedCount);
        chartData.put("failedOrders", failedCount);
        chartData.put("totalOrders", completedCount + failedCount);
        
        return chartData;
    }
}
