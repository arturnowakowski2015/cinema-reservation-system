package com.cinema.controller;

import com.cinema.dto.ReservationDto;
import com.cinema.dto.ReservationRequest;
import com.cinema.entity.*;
import com.cinema.exception.NotFoundException;
import com.cinema.exception.SeatUnavailableException;
import com.cinema.mapper.EntityMapper;
import com.cinema.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationRepository repository;
    private final CustomerRepository customerRepository;
    private final ScreeningRepository screeningRepository;
    private final SeatRepository seatRepository;
    private final TicketRepository ticketRepository;

    @GetMapping
    public List<ReservationDto> findAll() {
        return repository.findAll().stream().map(EntityMapper::toDto).toList();
    }

    @GetMapping("/{id}")
    public ReservationDto findOne(@PathVariable Long id) {
        Reservation r = repository.findById(id).orElseThrow(() -> new NotFoundException("Reservation not found: " + id));
        return EntityMapper.toDto(r);
    }

    @PostMapping
    @Transactional
    public ReservationDto create(@RequestBody ReservationRequest request) {
        Customer customer = customerRepository.findById(request.getCustomerId())
                .orElseThrow(() -> new NotFoundException("Customer not found: " + request.getCustomerId()));
        Screening screening = screeningRepository.findById(request.getScreeningId())
                .orElseThrow(() -> new NotFoundException("Screening not found: " + request.getScreeningId()));

        if (request.getTickets() == null || request.getTickets().isEmpty()) {
            throw new IllegalArgumentException("At least one ticket is required.");
        }

        List<Long> seatIds = request.getTickets().stream()
                .map(ReservationRequest.ReservationTicketRequest::getSeatId)
                .toList();

        // 1) No duplicate seats inside the same request
        Set<Long> uniqueSeats = new HashSet<>(seatIds);
        if (uniqueSeats.size() != seatIds.size()) {
            throw new SeatUnavailableException("Duplicate seats in the same reservation.");
        }

        // 2) All seats must belong to the screening's hall
        for (Long seatId : seatIds) {
            Seat seat = seatRepository.findById(seatId)
                    .orElseThrow(() -> new NotFoundException("Seat not found: " + seatId));
            if (!seat.getHall().getNumber().equals(screening.getHall().getNumber())) {
                throw new SeatUnavailableException(
                        "Seat " + seatId + " belongs to a different hall than the screening's hall."
                );
            }
        }

        // 3) None of the seats may already be taken by an active (non-cancelled) reservation for the same screening
        List<Ticket> conflicts = ticketRepository.findConflicts(
                screening.getId(), seatIds, ReservationStatus.CANCELLED, null
        );
        if (!conflicts.isEmpty()) {
            String taken = conflicts.stream()
                    .map(t -> String.valueOf(t.getSeat().getId()))
                    .collect(Collectors.joining(", "));
            throw new SeatUnavailableException("Seats already reserved for this screening: " + taken);
        }

        Reservation reservation = Reservation.builder()
                .customer(customer)
                .screening(screening)
                .createdAt(LocalDateTime.now())
                .status(ReservationStatus.PENDING)
                .build();

        for (ReservationRequest.ReservationTicketRequest tReq : request.getTickets()) {
            Seat seat = seatRepository.findById(tReq.getSeatId())
                    .orElseThrow(() -> new NotFoundException("Seat not found: " + tReq.getSeatId()));
            Ticket ticket = Ticket.builder()
                    .seat(seat)
                    .reservation(reservation)
                    .finalPrice(tReq.getFinalPrice())
                    .build();
            reservation.getTickets().add(ticket);
        }

        return EntityMapper.toDto(repository.save(reservation));
    }

    @PatchMapping("/{id}/status")
    public ReservationDto updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        Reservation r = repository.findById(id).orElseThrow(() -> new NotFoundException("Reservation not found: " + id));
        String status = body.get("status");
        if (status == null) throw new IllegalArgumentException("status is required");
        ReservationStatus newStatus = ReservationStatus.valueOf(status);

        // If re-activating a previously cancelled reservation, ensure its seats are not now taken by others
        if (r.getStatus() == ReservationStatus.CANCELLED && newStatus != ReservationStatus.CANCELLED) {
            List<Long> seatIds = r.getTickets().stream().map(t -> t.getSeat().getId()).toList();
            if (!seatIds.isEmpty()) {
                List<Ticket> conflicts = ticketRepository.findConflicts(
                        r.getScreening().getId(), seatIds, ReservationStatus.CANCELLED, r.getId()
                );
                if (!conflicts.isEmpty()) {
                    String taken = conflicts.stream()
                            .map(t -> String.valueOf(t.getSeat().getId()))
                            .collect(Collectors.joining(", "));
                    throw new SeatUnavailableException("Cannot reactivate — these seats are now taken: " + taken);
                }
            }
        }

        r.setStatus(newStatus);
        return EntityMapper.toDto(repository.save(r));
    }

    @PutMapping("/{id}")
    @Transactional
    public ReservationDto update(@PathVariable Long id, @RequestBody ReservationRequest request) {
        Reservation r = repository.findById(id).orElseThrow(() -> new NotFoundException("Reservation not found: " + id));
        if (request.getCustomerId() != null) {
            Customer customer = customerRepository.findById(request.getCustomerId())
                    .orElseThrow(() -> new NotFoundException("Customer not found: " + request.getCustomerId()));
            r.setCustomer(customer);
        }
        if (request.getScreeningId() != null) {
            Screening screening = screeningRepository.findById(request.getScreeningId())
                    .orElseThrow(() -> new NotFoundException("Screening not found: " + request.getScreeningId()));
            r.setScreening(screening);
        }
        return EntityMapper.toDto(repository.save(r));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) throw new NotFoundException("Reservation not found: " + id);
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
