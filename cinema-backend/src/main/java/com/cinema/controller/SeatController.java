package com.cinema.controller;

import com.cinema.dto.SeatDto;
import com.cinema.entity.Hall;
import com.cinema.entity.Seat;
import com.cinema.exception.NotFoundException;
import com.cinema.mapper.EntityMapper;
import com.cinema.repository.HallRepository;
import com.cinema.repository.SeatRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/seats")
@RequiredArgsConstructor
public class SeatController {

    private final SeatRepository repository;
    private final HallRepository hallRepository;

    @GetMapping
    public List<SeatDto> findAll(@RequestParam(required = false) Integer hallNumber) {
        List<Seat> seats = hallNumber != null
                ? repository.findByHallNumber(hallNumber)
                : repository.findAll();
        return seats.stream().map(EntityMapper::toDto).toList();
    }

    @GetMapping("/{id}")
    public SeatDto findOne(@PathVariable Long id) {
        Seat s = repository.findById(id).orElseThrow(() -> new NotFoundException("Seat not found: " + id));
        return EntityMapper.toDto(s);
    }

    @PostMapping
    public SeatDto create(@RequestBody SeatDto dto) {
        Hall hall = hallRepository.findById(dto.getHallNumber())
                .orElseThrow(() -> new NotFoundException("Hall not found: " + dto.getHallNumber()));
        Seat s = Seat.builder()
                .rowNumber(dto.getRowNumber())
                .seatNumber(dto.getSeatNumber())
                .hall(hall)
                .build();
        return EntityMapper.toDto(repository.save(s));
    }

    @PutMapping("/{id}")
    public SeatDto update(@PathVariable Long id, @RequestBody SeatDto dto) {
        Seat s = repository.findById(id).orElseThrow(() -> new NotFoundException("Seat not found: " + id));
        s.setRowNumber(dto.getRowNumber());
        s.setSeatNumber(dto.getSeatNumber());
        if (dto.getHallNumber() != null && !dto.getHallNumber().equals(s.getHall().getNumber())) {
            Hall hall = hallRepository.findById(dto.getHallNumber())
                    .orElseThrow(() -> new NotFoundException("Hall not found: " + dto.getHallNumber()));
            s.setHall(hall);
        }
        return EntityMapper.toDto(repository.save(s));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) throw new NotFoundException("Seat not found: " + id);
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
