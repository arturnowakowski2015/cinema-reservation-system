package com.cinema.dto;

import com.cinema.entity.Role;
import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AuthResponse {
    private String token;
    private Long userId;
    private String email;
    private Role role;
    private Long customerId; // null for admin
    private String customerFullName;
}
