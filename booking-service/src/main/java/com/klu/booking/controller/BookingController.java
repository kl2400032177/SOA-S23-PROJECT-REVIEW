package com.klu.booking.controller;

import com.klu.booking.dto.BookingRequest;
import com.klu.booking.dto.UpdateBookingRequest;
import com.klu.booking.entity.Reservation;
import com.klu.booking.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    public ResponseEntity<Reservation> createBooking(
            @Valid @RequestBody BookingRequest request,
            @RequestHeader("X-User-Email") String email,
            @RequestHeader("X-User-Role") String role) {
        // A guest can only book for themselves, whatever the body says
        if (!isAdmin(role)) {
            request.setGuestEmail(email);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createBooking(request));
    }

    @GetMapping
    public ResponseEntity<List<Reservation>> getAllBookings() {
        // The Gateway only lets admins reach this
        return ResponseEntity.ok(bookingService.getAllBookings());
    }

    @GetMapping("/my")
    public ResponseEntity<List<Reservation>> getMyBookings(@RequestHeader("X-User-Email") String email) {
        return ResponseEntity.ok(bookingService.getBookingsForGuest(email));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Reservation> getBooking(
            @PathVariable Long id,
            @RequestHeader("X-User-Email") String email,
            @RequestHeader("X-User-Role") String role) {
        Reservation reservation = bookingService.getBooking(id);
        checkOwner(reservation, email, role);
        return ResponseEntity.ok(reservation);
    }

    @GetMapping("/guest/{guestEmail}")
    public ResponseEntity<List<Reservation>> getBookingsForGuest(
            @PathVariable String guestEmail,
            @RequestHeader("X-User-Email") String email,
            @RequestHeader("X-User-Role") String role) {
        if (!isAdmin(role) && !guestEmail.equalsIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only view your own bookings");
        }
        return ResponseEntity.ok(bookingService.getBookingsForGuest(guestEmail));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Reservation> updateBooking(
            @PathVariable Long id,
            @Valid @RequestBody UpdateBookingRequest request,
            @RequestHeader("X-User-Email") String email,
            @RequestHeader("X-User-Role") String role) {
        checkOwner(bookingService.getBooking(id), email, role);
        return ResponseEntity.ok(bookingService.updateBooking(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Reservation> cancelBooking(
            @PathVariable Long id,
            @RequestHeader("X-User-Email") String email,
            @RequestHeader("X-User-Role") String role) {
        checkOwner(bookingService.getBooking(id), email, role);
        return ResponseEntity.ok(bookingService.cancelBooking(id));
    }

    private boolean isAdmin(String role) {
        return "PROPERTY_ADMIN".equals(role);
    }

    private void checkOwner(Reservation reservation, String email, String role) {
        if (!isAdmin(role) && !reservation.getGuestEmail().equalsIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only access your own bookings");
        }
    }

}