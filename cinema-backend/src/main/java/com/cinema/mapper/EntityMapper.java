package com.cinema.mapper;

import com.cinema.dto.*;
import com.cinema.entity.*;

import java.util.stream.Collectors;

public class EntityMapper {

    public static MovieDto toDto(Movie m) {
        return MovieDto.builder()
                .id(m.getId())
                .title(m.getTitle())
                .durationMinutes(m.getDurationMinutes())
                .build();
    }

    public static HallDto toDto(Hall h) {
        return HallDto.builder().number(h.getNumber()).build();
    }

    public static SeatDto toDto(Seat s) {
        return SeatDto.builder()
                .id(s.getId())
                .rowNumber(s.getRowNumber())
                .seatNumber(s.getSeatNumber())
                .hallNumber(s.getHall() != null ? s.getHall().getNumber() : null)
                .build();
    }

    public static ScreeningDto toDto(Screening s) {
        return ScreeningDto.builder()
                .id(s.getId())
                .dateTime(s.getDateTime())
                .movieId(s.getMovie() != null ? s.getMovie().getId() : null)
                .movieTitle(s.getMovie() != null ? s.getMovie().getTitle() : null)
                .hallNumber(s.getHall() != null ? s.getHall().getNumber() : null)
                .build();
    }

    public static CustomerDto toDto(Customer c) {
        return CustomerDto.builder()
                .id(c.getId())
                .firstName(c.getFirstName())
                .lastName(c.getLastName())
                .email(c.getEmail())
                .build();
    }

    public static TicketDto toDto(Ticket t) {
        return TicketDto.builder()
                .id(t.getId())
                .seatId(t.getSeat() != null ? t.getSeat().getId() : null)
                .reservationId(t.getReservation() != null ? t.getReservation().getId() : null)
                .finalPrice(t.getFinalPrice())
                .build();
    }

    public static ReservationDto toDto(Reservation r) {
        String fullName = r.getCustomer() != null
                ? r.getCustomer().getFirstName() + " " + r.getCustomer().getLastName()
                : null;
        return ReservationDto.builder()
                .id(r.getId())
                .customerId(r.getCustomer() != null ? r.getCustomer().getId() : null)
                .customerFullName(fullName)
                .screeningId(r.getScreening() != null ? r.getScreening().getId() : null)
                .tickets(r.getTickets().stream().map(EntityMapper::toDto).collect(Collectors.toList()))
                .createdAt(r.getCreatedAt())
                .status(r.getStatus())
                .build();
    }
}
