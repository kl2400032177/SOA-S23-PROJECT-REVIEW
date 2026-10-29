package com.klu.booking.service;

import com.klu.booking.client.RoomServiceClient;
import com.klu.booking.dto.AvailabilityResponse;
import com.klu.booking.dto.BlockDateRequest;
import com.klu.booking.dto.BookingRequest;
import com.klu.booking.dto.UpdateBookingRequest;
import com.klu.booking.entity.Reservation;
import com.klu.booking.repository.ReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final ReservationRepository reservationRepository;
    private final RoomServiceClient roomServiceClient;

    public Reservation createBooking(BookingRequest request) {
        if (!request.getCheckOut().isAfter(request.getCheckIn())) {
            throw new IllegalArgumentException("checkOut must be after checkIn");
        }

        AvailabilityResponse availability;
        try {
            availability = roomServiceClient.checkAvailability(
                    request.getRoomId(), request.getCheckIn(), request.getCheckOut());
        } catch (Exception e) {
            throw new IllegalArgumentException("Could not reach Room Service: " + e.getMessage());
        }

        if (!availability.isAvailable()) {
            throw new IllegalArgumentException("Room is not available for the requested dates");
        }

        Reservation reservation = new Reservation();
        reservation.setRoomId(request.getRoomId());
        reservation.setGuestEmail(request.getGuestEmail());
        reservation.setCheckIn(request.getCheckIn());
        reservation.setCheckOut(request.getCheckOut());
        reservation.setStatus("CONFIRMED");
        reservation = reservationRepository.save(reservation);

        try {
            roomServiceClient.blockDates(new BlockDateRequest(
                    request.getRoomId(), request.getCheckIn(), request.getCheckOut(), reservation.getId()));
        } catch (Exception e) {
            reservationRepository.delete(reservation);
            throw new IllegalArgumentException("Could not lock the room for these dates: " + e.getMessage());
        }

        return reservation;
    }

    public Reservation updateBooking(Long id, UpdateBookingRequest request) {
        Reservation reservation = getBooking(id);

        if ("CANCELLED".equals(reservation.getStatus())) {
            throw new IllegalArgumentException("Cancelled bookings cannot be updated");
        }
        if (!request.getCheckOut().isAfter(request.getCheckIn())) {
            throw new IllegalArgumentException("checkOut must be after checkIn");
        }

        Long roomId = reservation.getRoomId();
        LocalDate oldCheckIn = reservation.getCheckIn();
        LocalDate oldCheckOut = reservation.getCheckOut();

        // 1. Free the old dates so this booking does not block itself
        roomServiceClient.releaseDates(id);

        try {
            // 2. Check the new dates
            AvailabilityResponse availability = roomServiceClient.checkAvailability(
                    roomId, request.getCheckIn(), request.getCheckOut());
            if (!availability.isAvailable()) {
                throw new IllegalArgumentException("Room is not available for the new dates");
            }
            // 3. Lock the new dates
            roomServiceClient.blockDates(new BlockDateRequest(
                    roomId, request.getCheckIn(), request.getCheckOut(), id));
        } catch (Exception e) {
            // Put the original block back so the booking is never left unlocked
            roomServiceClient.blockDates(new BlockDateRequest(roomId, oldCheckIn, oldCheckOut, id));
            if (e instanceof IllegalArgumentException) {
                throw (IllegalArgumentException) e;
            }
            throw new IllegalArgumentException("Could not update booking: " + e.getMessage());
        }

        reservation.setCheckIn(request.getCheckIn());
        reservation.setCheckOut(request.getCheckOut());
        return reservationRepository.save(reservation);
    }

    public Reservation cancelBooking(Long bookingId) {
        Reservation reservation = reservationRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingId));

        if ("CANCELLED".equals(reservation.getStatus())) {
            throw new IllegalArgumentException("Booking is already cancelled");
        }

        reservation.setStatus("CANCELLED");
        reservationRepository.save(reservation);

        roomServiceClient.releaseDates(bookingId);

        return reservation;
    }

    public List<Reservation> getAllBookings() {
        return reservationRepository.findAll();
    }

    public List<Reservation> getBookingsForGuest(String guestEmail) {
        return reservationRepository.findByGuestEmail(guestEmail);
    }

    public Reservation getBooking(Long id) {
        return reservationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + id));
    }

}