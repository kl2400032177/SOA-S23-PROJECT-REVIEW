package com.klu.booking.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class UpdateBookingRequest {

    @NotNull(message = "checkIn is required")
    private LocalDate checkIn;

    @NotNull(message = "checkOut is required")
    private LocalDate checkOut;

}