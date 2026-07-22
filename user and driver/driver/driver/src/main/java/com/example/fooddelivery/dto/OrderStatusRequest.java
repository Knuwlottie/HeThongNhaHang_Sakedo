package com.example.fooddelivery.dto;

public class OrderStatusRequest {
    private Integer status;

    public OrderStatusRequest() {
    }

    public OrderStatusRequest(Integer status) {
        this.status = status;
    }

    public Integer getStatus() {
        return status;
    }

    public void setStatus(Integer status) {
        this.status = status;
    }
}
