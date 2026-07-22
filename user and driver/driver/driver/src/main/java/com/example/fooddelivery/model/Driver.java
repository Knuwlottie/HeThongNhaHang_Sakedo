package com.example.fooddelivery.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "drivers")
public class Driver {

    @Id
    private String id;

    private String username;
    private String password;
    private String name;
    private String phone;
    private String vehiclePlate;
    private String vehicleType;  // Loại phương tiện: Xe máy, Xe ô tô, etc.
    private String area;
    
    // Trạng thái hoạt động: AVAILABLE, OFFLINE
    private String status;
    
    // Số đơn đã giao
    private Integer completedOrders;
    
    // Email
    private String email;
    
    // Đánh giá trung bình (1-5 sao)
    private Double rating;
    
    // Tổng thu nhập
    private Double totalEarnings;
    
    // Thu nhập hôm nay
    private Double dailyEarnings;
    
    // Số đơn thất bại
    private Integer failedOrders;
    
    // Ngày tạo tài khoản
    private java.time.LocalDateTime createdAt;
    
    // Avatar URL (Base64 hoặc URL)
    private String avatar;

    // ===== GETTER & SETTER =====

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getVehiclePlate() {
        return vehiclePlate;
    }

    public void setVehiclePlate(String vehiclePlate) {
        this.vehiclePlate = vehiclePlate;
    }

    public String getArea() {
        return area;
    }

    public void setArea(String area) {
        this.area = area;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Integer getCompletedOrders() {
        return completedOrders;
    }

    public void setCompletedOrders(Integer completedOrders) {
        this.completedOrders = completedOrders;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Double getRating() {
        return rating;
    }

    public void setRating(Double rating) {
        this.rating = rating;
    }

    public Double getTotalEarnings() {
        return totalEarnings;
    }

    public void setTotalEarnings(Double totalEarnings) {
        this.totalEarnings = totalEarnings;
    }

    public Double getDailyEarnings() {
        return dailyEarnings;
    }

    public void setDailyEarnings(Double dailyEarnings) {
        this.dailyEarnings = dailyEarnings;
    }

    public Integer getFailedOrders() {
        return failedOrders;
    }

    public void setFailedOrders(Integer failedOrders) {
        this.failedOrders = failedOrders;
    }

    public java.time.LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(java.time.LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public String getAvatar() {
        return avatar;
    }

    public void setAvatar(String avatar) {
        this.avatar = avatar;
    }

    public String getVehicleType() {
        return vehicleType;
    }

    public void setVehicleType(String vehicleType) {
        this.vehicleType = vehicleType;
    }
}
