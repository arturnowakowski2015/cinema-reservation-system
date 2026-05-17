package com.cinema.dto;

import com.cinema.entity.ReservationStatus;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ReservationDto {
    private Long id;
    private Long customerId;
    private String customerFullName;
    private Long screeningId;
    private List<TicketDto> tickets;
    private LocalDateTime createdAt;
    private ReservationStatus status;
}
