package com.cinema.repository;

import com.cinema.entity.ReservationStatus;
import com.cinema.entity.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TicketRepository extends JpaRepository<Ticket, Long> {

    @Query("""
        SELECT t FROM Ticket t
        WHERE t.reservation.screening.id = :screeningId
          AND t.reservation.status <> :excludeStatus
    """)
    List<Ticket> findActiveTicketsForScreening(
            @Param("screeningId") Long screeningId,
            @Param("excludeStatus") ReservationStatus excludeStatus
    );

    @Query("""
        SELECT t FROM Ticket t
        WHERE t.reservation.screening.id = :screeningId
          AND t.seat.id IN :seatIds
          AND t.reservation.status <> :excludeStatus
          AND (:excludeReservationId IS NULL OR t.reservation.id <> :excludeReservationId)
    """)
    List<Ticket> findConflicts(
            @Param("screeningId") Long screeningId,
            @Param("seatIds") List<Long> seatIds,
            @Param("excludeStatus") ReservationStatus excludeStatus,
            @Param("excludeReservationId") Long excludeReservationId
    );
}
