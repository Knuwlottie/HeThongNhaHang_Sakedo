package com.example.fooddelivery.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.LocalDateTime;
import java.util.List;

@Document(collection = "orders")
@JsonIgnoreProperties(ignoreUnknown = true)
public class Order {

    @Id
    private String id;
    
    @Field("customerName")
    private String customerName;
    
    @Field("customerPhone")
    private String customerPhone;
    
    @Field("customerAddress")
    private String customerAddress;
    
    @Field("pickupAddress")
    private String pickupAddress; 
    
    @Field("restaurantName")
    private String restaurantName;
    
    @Field("note")
    private String note;
    
    @Field("shippingFee")
    private Double shippingFee;
    
    @Field("totalAmount")
    private Double totalAmount;
    
    
    @Field("paymentMethod")
    private String paymentMethod;
    
    @Field("status")
    private Integer status;
    
    @Field("createdAt")
    private LocalDateTime createdAt;
    
    @Field("items")
    private List<OrderItem> items;
    
    // Thông tin tài xế (optional)
    @Field("driverId")
    private String driverId;
    
    @Field("driverName")
    private String driverName;
    
    @Field("assignedAt")
    private LocalDateTime assignedAt;
    
    @Field("completedAt")
    private LocalDateTime completedAt;
    
    // Thông tin từ chối đơn
    private List<String> rejectedBy; // Danh sách driver đã từ chối
    private String rejectedReason; // Lý do từ chối gần nhất
    private String rejectedNotes; // Ghi chú từ chối
    private LocalDateTime rejectedAt; // Thời gian từ chối gần nhất

    // Inner class for order items
    public static class OrderItem {
        private String productName;
        private Integer quantity;
        private Double price;

        public OrderItem() {}

        public OrderItem(String productName, Integer quantity, Double price) {
            this.productName = productName;
            this.quantity = quantity;
            this.price = price;
        }

        public String getProductName() {
            return productName;
        }

        public void setProductName(String productName) {
            this.productName = productName;
        }

        public Integer getQuantity() {
            return quantity;
        }

        public void setQuantity(Integer quantity) {
            this.quantity = quantity;
        }

        public Double getPrice() {
            return price;
        }

        public void setPrice(Double price) {
            this.price = price;
        }
    }

    // ===== CONSTRUCTORS =====
    public Order() {
        this.createdAt = LocalDateTime.now();
        this.status = 0; // Default: Pending
        this.pickupAddress = "70 Tô Ký, Tân Chánh Hiệp, Quận 12, Hồ Chí Minh"; // Địa chỉ lấy hàng mặc định
        this.restaurantName = "Sakedo"; // Tên cửa hàng mặc định
    }

    // ===== GETTERS & SETTERS =====

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getCustomerPhone() {
        return customerPhone;
    }

    public void setCustomerPhone(String customerPhone) {
        this.customerPhone = customerPhone;
    }

    public String getCustomerAddress() {
        return customerAddress;
    }

    public void setCustomerAddress(String customerAddress) {
        this.customerAddress = customerAddress;
    }

    public String getPickupAddress() {
        return pickupAddress;
    }

    public void setPickupAddress(String pickupAddress) {
        this.pickupAddress = pickupAddress;
    }

    public String getRestaurantName() {
        return restaurantName;
    }

    public void setRestaurantName(String restaurantName) {
        this.restaurantName = restaurantName;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public Double getShippingFee() {
        return shippingFee;
    }

    public void setShippingFee(Double shippingFee) {
        this.shippingFee = shippingFee;
    }

    public Double getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(Double totalAmount) {
        this.totalAmount = totalAmount;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public Integer getStatus() {
        return status;
    }

    public void setStatus(Integer status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public List<OrderItem> getItems() {
        return items;
    }

    public void setItems(List<OrderItem> items) {
        this.items = items;
    }

    public String getDriverId() {
        return driverId;
    }

    public void setDriverId(String driverId) {
        this.driverId = driverId;
    }

    public String getDriverName() {
        return driverName;
    }

    public void setDriverName(String driverName) {
        this.driverName = driverName;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }

    public void setAssignedAt(LocalDateTime assignedAt) {
        this.assignedAt = assignedAt;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(LocalDateTime completedAt) {
        this.completedAt = completedAt;
    }

    public List<String> getRejectedBy() {
        return rejectedBy;
    }

    public void setRejectedBy(List<String> rejectedBy) {
        this.rejectedBy = rejectedBy;
    }

    public String getRejectedReason() {
        return rejectedReason;
    }

    public void setRejectedReason(String rejectedReason) {
        this.rejectedReason = rejectedReason;
    }

    public String getRejectedNotes() {
        return rejectedNotes;
    }

    public void setRejectedNotes(String rejectedNotes) {
        this.rejectedNotes = rejectedNotes;
    }

    public LocalDateTime getRejectedAt() {
        return rejectedAt;
    }

    public void setRejectedAt(LocalDateTime rejectedAt) {
        this.rejectedAt = rejectedAt;
    }
}
