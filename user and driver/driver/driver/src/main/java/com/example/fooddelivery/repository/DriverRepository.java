package com.example.fooddelivery.repository;
import org.springframework.data.mongodb.repository.MongoRepository;
import com.example.fooddelivery.model.Driver;

import java.util.Optional;

public interface DriverRepository extends MongoRepository<Driver, String> {
    
    // Tìm tài xế theo username
    Optional<Driver> findByUsername(String username);
}

