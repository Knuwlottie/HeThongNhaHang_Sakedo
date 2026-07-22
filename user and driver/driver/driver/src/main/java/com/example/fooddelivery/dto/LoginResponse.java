package com.example.fooddelivery.dto;

import com.example.fooddelivery.model.Driver;

public class LoginResponse {
    private boolean success;
    private String message;
    private Driver driver;

    public LoginResponse() {
    }

    public LoginResponse(boolean success, String message, Driver driver) {
        this.success = success;
        this.message = message;
        this.driver = driver;
    }

    public static LoginResponse success(Driver driver) {
        return new LoginResponse(true, "Đăng nhập thành công", driver);
    }

    public static LoginResponse failure(String message) {
        return new LoginResponse(false, message, null);
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public Driver getDriver() {
        return driver;
    }

    public void setDriver(Driver driver) {
        this.driver = driver;
    }
}
