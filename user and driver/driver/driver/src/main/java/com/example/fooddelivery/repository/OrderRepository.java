package com.example.fooddelivery.repository;

import com.example.fooddelivery.model.Order;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends MongoRepository<Order, String> {
    
    // Tìm đơn hàng theo trạng thái
    List<Order> findByStatus(Integer status);
    
    // Tìm đơn hàng theo tài xế
    List<Order> findByDriverId(String driverId);
    
    // Tìm đơn hàng theo ID chứa chuỗi tìm kiếm (tìm kiếm gần đúng - partial match)
    // Hỗ trợ tìm kiếm với ID ngắn hoặc đầy đủ
    @Query("{'_id': {$regex: '^?0', $options: 'i'}}")
    List<Order> searchByOrderId(String orderId);
}
