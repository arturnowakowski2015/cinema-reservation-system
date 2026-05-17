package com.cinema.controller;

import com.cinema.dto.HallDto;
import com.cinema.entity.Hall;
import com.cinema.exception.NotFoundException;
import com.cinema.mapper.EntityMapper;
import com.cinema.repository.HallRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/halls")
@RequiredArgsConstructor
public class HallController {

    private final HallRepository repository;

    @GetMapping
    public List<HallDto> findAll() {
        return repository.findAll().stream().map(EntityMapper::toDto).toList();
    }

    @GetMapping("/{number}")
    public HallDto findOne(@PathVariable Integer number) {
        Hall h = repository.findById(number).orElseThrow(() -> new NotFoundException("Hall not found: " + number));
        return EntityMapper.toDto(h);
    }

    @PostMapping
    public HallDto create(@RequestBody HallDto dto) {
        Hall h = Hall.builder().number(dto.getNumber()).build();
        return EntityMapper.toDto(repository.save(h));
    }

    @PutMapping("/{number}")
    public HallDto update(@PathVariable Integer number, @RequestBody HallDto dto) {
        Hall existing = repository.findById(number).orElseThrow(() -> new NotFoundException("Hall not found: " + number));
        // Hall has just a number which is also the ID — update is effectively a no-op
        return EntityMapper.toDto(existing);
    }

    @DeleteMapping("/{number}")
    public ResponseEntity<Void> delete(@PathVariable Integer number) {
        if (!repository.existsById(number)) throw new NotFoundException("Hall not found: " + number);
        repository.deleteById(number);
        return ResponseEntity.noContent().build();
    }
}
