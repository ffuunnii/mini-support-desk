package com.example.supportdesk.api;

import java.util.Map;

public record ApiError(String code, String message, Map<String, Object> details) {
  public static ApiError simple(String code, String message) {
    return new ApiError(code, message, null);
  }
}
