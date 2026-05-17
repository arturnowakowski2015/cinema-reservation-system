package com.cinema.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ScreeningDto {
    private Long id;
    private LocalDateTime dateTime;
    private Long movieId;
    private String movieTitle;
    private Integer hallNumber;
}
