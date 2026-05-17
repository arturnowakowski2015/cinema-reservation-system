package com.cinema.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SeatDto {
    private Long id;
    private int rowNumber;
    private int seatNumber;
    private Integer hallNumber;
}
