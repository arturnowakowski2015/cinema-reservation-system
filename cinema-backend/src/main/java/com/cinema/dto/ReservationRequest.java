package com.cinema.dto;

import lombok.*;

import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ReservationRequest {
    private Long customerId;
    private Long screeningId;
    private List<ReservationTicketRequest> tickets;

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
    public static class ReservationTicketRequest {
        private Long seatId;
        private double finalPrice;
    }
}
