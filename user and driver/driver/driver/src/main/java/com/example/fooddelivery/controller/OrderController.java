package com.example.fooddelivery.controller;

import com.example.fooddelivery.model.Order;
import com.example.fooddelivery.service.OrderService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }
    // Lấy tất cả đơn hàng
    @GetMapping
    public ResponseEntity<List<Order>> getAllOrders() {
        List<Order> orders = orderService.getAllOrders();
        return ResponseEntity.ok(orders);
    }

    // Lấy chi tiết đơn hàng
    @GetMapping("/{orderId}")
    public ResponseEntity<Order> getOrderById(@PathVariable String orderId) {
        Order order = orderService.getOrderById(orderId);
        
        if (order != null) {
            return ResponseEntity.ok(order);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    // Cập nhật địa chỉ lấy hàng mặc định cho tất cả đơn hàng
    @PostMapping("/update-pickup-address")
    public ResponseEntity<String> updateAllPickupAddresses() {
        int updatedCount = orderService.updateAllOrdersPickupAddress();
        return ResponseEntity.ok("Đã cập nhật " + updatedCount + " đơn hàng với địa chỉ lấy hàng mặc định");
    }

    // Tìm kiếm đơn hàng theo mã đơn hàng
    @GetMapping("/search")
    public ResponseEntity<List<Order>> searchOrders(@RequestParam(required = false) String orderId) {
        List<Order> orders = orderService.searchOrderById(orderId);
        return ResponseEntity.ok(orders);
    }
}
