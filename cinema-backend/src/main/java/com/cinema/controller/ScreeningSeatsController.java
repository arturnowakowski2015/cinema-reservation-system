package com.cinema.controller;

import com.cinema.entity.ReservationStatus;
import com.cinema.entity.Screening;
import com.cinema.exception.NotFoundException;
import com.cinema.repository.ScreeningRepository;
import com.cinema.repository.TicketRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/screenings/{screeningId}/seats")
@RequiredArgsConstructor
public class ScreeningSeatsController {

    private final ScreeningRepository screeningRepository;
    private final TicketRepository ticketRepository;

    /**
     * Returns the IDs of seats that are already taken (active reservations only) for the given screening.
     * Frontend uses this to disable seats in the picker.
     */
    @GetMapping("/taken")
    public Map<String, List<Long>> getTakenSeats(@PathVariable Long screeningId) {
        Screening screening = screeningRepository.findById(screeningId)
                .orElseThrow(() -> new NotFoundException("Screening not found: " + screeningId));
        List<Long> takenSeatIds = ticketRepository
                .findActiveTicketsForScreening(screening.getId(), ReservationStatus.CANCELLED)
                .stream()
                .map(t -> t.getSeat().getId())
                .distinct()
                .collect(Collectors.toList());
        return Map.of("takenSeatIds", takenSeatIds);
    }
}
