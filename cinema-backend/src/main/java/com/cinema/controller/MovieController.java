package com.cinema.controller;

import com.cinema.dto.MovieDto;
import com.cinema.entity.Movie;
import com.cinema.exception.NotFoundException;
import com.cinema.mapper.EntityMapper;
import com.cinema.repository.MovieRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/movies")
@RequiredArgsConstructor
public class MovieController {

    private final MovieRepository repository;

    @GetMapping
    public List<MovieDto> findAll() {
        return repository.findAll().stream().map(EntityMapper::toDto).toList();
    }

    @GetMapping("/{id}")
    public MovieDto findOne(@PathVariable Long id) {
        Movie m = repository.findById(id).orElseThrow(() -> new NotFoundException("Movie not found: " + id));
        return EntityMapper.toDto(m);
    }

    @PostMapping
    public MovieDto create(@RequestBody MovieDto dto) {
        Movie m = Movie.builder()
                .title(dto.getTitle())
                .durationMinutes(dto.getDurationMinutes())
                .build();
        return EntityMapper.toDto(repository.save(m));
    }

    @PutMapping("/{id}")
    public MovieDto update(@PathVariable Long id, @RequestBody MovieDto dto) {
        Movie m = repository.findById(id).orElseThrow(() -> new NotFoundException("Movie not found: " + id));
        m.setTitle(dto.getTitle());
        m.setDurationMinutes(dto.getDurationMinutes());
        return EntityMapper.toDto(repository.save(m));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) throw new NotFoundException("Movie not found: " + id);
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
