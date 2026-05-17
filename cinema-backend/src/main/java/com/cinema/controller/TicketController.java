package com.cinema.controller;

import com.cinema.dto.TicketDto;
import com.cinema.entity.Reservation;
import com.cinema.entity.Seat;
import com.cinema.entity.Ticket;
import com.cinema.exception.NotFoundException;
import com.cinema.mapper.EntityMapper;
import com.cinema.repository.ReservationRepository;
import com.cinema.repository.SeatRepository;
import com.cinema.repository.TicketRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final TicketRepository repository;
    private final SeatRepository seatRepository;
    private final ReservationRepository reservationRepository;

    @GetMapping
    public List<TicketDto> findAll() {
        return repository.findAll().stream().map(EntityMapper::toDto).toList();
    }

    @GetMapping("/{id}")
    public TicketDto findOne(@PathVariable Long id) {
        Ticket t = repository.findById(id).orElseThrow(() -> new NotFoundException("Ticket not found: " + id));
        return EntityMapper.toDto(t);
    }

    @PostMapping
    public TicketDto create(@RequestBody TicketDto dto) {
        Seat seat = seatRepository.findById(dto.getSeatId())
                .orElseThrow(() -> new NotFoundException("Seat not found: " + dto.getSeatId()));
        Reservation reservation = reservationRepository.findById(dto.getReservationId())
                .orElseThrow(() -> new NotFoundException("Reservation not found: " + dto.getReservationId()));

        // Validate hall match
        if (!seat.getHall().getNumber().equals(reservation.getScreening().getHall().getNumber())) {
            throw new com.cinema.exception.SeatUnavailableException(
                    "Seat belongs to a different hall than the reservation's screening hall."
            );
        }
        // Validate not already taken for this screening (active reservations)
        var conflicts = repository.findConflicts(
                reservation.getScreening().getId(),
                java.util.List.of(seat.getId()),
                com.cinema.entity.ReservationStatus.CANCELLED,
                reservation.getId()
        );
        if (!conflicts.isEmpty()) {
            throw new com.cinema.exception.SeatUnavailableException(
                    "Seat " + seat.getId() + " is already reserved for this screening."
            );
        }

        Ticket t = Ticket.builder()
                .seat(seat)
                .reservation(reservation)
                .finalPrice(dto.getFinalPrice())
                .build();
        return EntityMapper.toDto(repository.save(t));
    }

    @PutMapping("/{id}")
    public TicketDto update(@PathVariable Long id, @RequestBody TicketDto dto) {
        Ticket t = repository.findById(id).orElseThrow(() -> new NotFoundException("Ticket not found: " + id));
        t.setFinalPrice(dto.getFinalPrice());
        if (dto.getSeatId() != null) {
            Seat seat = seatRepository.findById(dto.getSeatId())
                    .orElseThrow(() -> new NotFoundException("Seat not found: " + dto.getSeatId()));
            t.setSeat(seat);
        }
        return EntityMapper.toDto(repository.save(t));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) throw new NotFoundException("Ticket not found: " + id);
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
