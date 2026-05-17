package com.cinema.controller;

import com.cinema.dto.ReservationDto;
import com.cinema.dto.ReservationRequest;
import com.cinema.entity.*;
import com.cinema.exception.NotFoundException;
import com.cinema.exception.SeatUnavailableException;
import com.cinema.mapper.EntityMapper;
import com.cinema.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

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

    private boolean isAdmin(User user) {
        return user != null && user.getRole() == Role.ROLE_ADMIN;
    }

    private void assertCanAccess(Reservation r, User user) {
        if (isAdmin(user)) return;
        if (user == null || user.getCustomer() == null
                || !user.getCustomer().getId().equals(r.getCustomer().getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your reservation.");
        }
    }

    @GetMapping
    public List<ReservationDto> findAll(@AuthenticationPrincipal User user) {
        List<Reservation> list;
        if (isAdmin(user)) {
            list = repository.findAll();
        } else if (user != null && user.getCustomer() != null) {
            list = repository.findByCustomerIdOrderByCreatedAtDesc(user.getCustomer().getId());
        } else {
            list = List.of();
        }
        return list.stream().map(EntityMapper::toDto).toList();
    }

    @GetMapping("/{id}")
    public ReservationDto findOne(@PathVariable Long id, @AuthenticationPrincipal User user) {
        Reservation r = repository.findById(id).orElseThrow(() -> new NotFoundException("Reservation not found: " + id));
        assertCanAccess(r, user);
        return EntityMapper.toDto(r);
    }

    @PostMapping
    @Transactional
    public ReservationDto create(@RequestBody ReservationRequest request, @AuthenticationPrincipal User user) {
        // Customers can only create reservations for themselves; admin may pass any customerId
        Customer customer;
        if (isAdmin(user)) {
            customer = customerRepository.findById(request.getCustomerId())
                    .orElseThrow(() -> new NotFoundException("Customer not found: " + request.getCustomerId()));
        } else {
            if (user == null || user.getCustomer() == null) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Customer profile required.");
            }
            customer = user.getCustomer();
        }

        Screening screening = screeningRepository.findById(request.getScreeningId())
                .orElseThrow(() -> new NotFoundException("Screening not found: " + request.getScreeningId()));

        if (request.getTickets() == null || request.getTickets().isEmpty()) {
            throw new IllegalArgumentException("At least one ticket is required.");
        }

        List<Long> seatIds = request.getTickets().stream()
                .map(ReservationRequest.ReservationTicketRequest::getSeatId)
                .toList();

        Set<Long> uniqueSeats = new HashSet<>(seatIds);
        if (uniqueSeats.size() != seatIds.size()) {
            throw new SeatUnavailableException("Duplicate seats in the same reservation.");
        }

        for (Long seatId : seatIds) {
            Seat seat = seatRepository.findById(seatId)
                    .orElseThrow(() -> new NotFoundException("Seat not found: " + seatId));
            if (!seat.getHall().getNumber().equals(screening.getHall().getNumber())) {
                throw new SeatUnavailableException(
                        "Seat " + seatId + " belongs to a different hall than the screening's hall."
                );
            }
        }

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
    public ReservationDto updateStatus(@PathVariable Long id,
                                       @RequestBody Map<String, String> body,
                                       @AuthenticationPrincipal User user) {
        Reservation r = repository.findById(id).orElseThrow(() -> new NotFoundException("Reservation not found: " + id));
        assertCanAccess(r, user);
        String status = body.get("status");
        if (status == null) throw new IllegalArgumentException("status is required");
        ReservationStatus newStatus = ReservationStatus.valueOf(status);

        // Non-admin customers cannot mark as PAID directly (in a real system that'd be the payment flow)
        if (!isAdmin(user) && newStatus == ReservationStatus.PAID) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only admin can mark reservations as PAID.");
        }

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
    public ReservationDto update(@PathVariable Long id,
                                 @RequestBody ReservationRequest request,
                                 @AuthenticationPrincipal User user) {
        Reservation r = repository.findById(id).orElseThrow(() -> new NotFoundException("Reservation not found: " + id));
        assertCanAccess(r, user);
        // Only admin may reassign customer / screening
        if (!isAdmin(user)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only admin can edit reservation links.");
        }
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
    public ResponseEntity<Void> delete(@PathVariable Long id, @AuthenticationPrincipal User user) {
        Reservation r = repository.findById(id).orElseThrow(() -> new NotFoundException("Reservation not found: " + id));
        assertCanAccess(r, user);
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
