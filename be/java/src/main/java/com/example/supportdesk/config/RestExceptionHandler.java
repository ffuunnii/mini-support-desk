package com.example.supportdesk.config;

import com.example.supportdesk.api.ApiError;
import jakarta.validation.ConstraintViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;

@RestControllerAdvice
public class RestExceptionHandler {

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<ApiError> onValidation(MethodArgumentNotValidException ex) {
    var details = new HashMap<String, Object>();
    ex.getBindingResult().getFieldErrors().forEach(err -> details.put(err.getField(), err.getDefaultMessage()));
    return ResponseEntity.badRequest().body(new ApiError("VALIDATION_ERROR", "Invalid request", details));
  }

  @ExceptionHandler(ConstraintViolationException.class)
  public ResponseEntity<ApiError> onConstraint(ConstraintViolationException ex) {
    return ResponseEntity.badRequest().body(ApiError.simple("VALIDATION_ERROR", ex.getMessage()));
  }
}
