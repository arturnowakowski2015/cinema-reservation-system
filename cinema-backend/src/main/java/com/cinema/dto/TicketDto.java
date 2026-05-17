package com.cinema.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TicketDto {
    private Long id;
    private Long seatId;
    private Long reservationId;
    private double finalPrice;
}
