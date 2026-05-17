package com.cinema.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class MovieDto {
    private Long id;
    private String title;
    private int durationMinutes;
}
