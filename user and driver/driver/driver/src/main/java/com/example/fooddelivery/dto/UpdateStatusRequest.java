package com.example.fooddelivery.dto;

public class UpdateStatusRequest {
    private String status; // AVAILABLE, OFFLINE

    public UpdateStatusRequest() {
    }

    public UpdateStatusRequest(String status) {
        this.status = status;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
