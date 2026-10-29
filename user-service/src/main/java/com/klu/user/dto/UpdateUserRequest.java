package com.klu.user.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UpdateUserRequest {

    @NotBlank(message = "name is required")
    private String name;

    // optional: only changed when provided
    private String password;

}