package com.cinema.controller;

import com.cinema.dto.ScreeningDto;
import com.cinema.entity.Hall;
import com.cinema.entity.Movie;
import com.cinema.entity.Screening;
import com.cinema.exception.NotFoundException;
import com.cinema.mapper.EntityMapper;
import com.cinema.repository.HallRepository;
import com.cinema.repository.MovieRepository;
import com.cinema.repository.ScreeningRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/screenings")
@RequiredArgsConstructor
public class ScreeningController {

    private final ScreeningRepository repository;
    private final MovieRepository movieRepository;
    private final HallRepository hallRepository;

    @GetMapping
    public List<ScreeningDto> findAll() {
        return repository.findAll().stream().map(EntityMapper::toDto).toList();
    }

    @GetMapping("/{id}")
    public ScreeningDto findOne(@PathVariable Long id) {
        Screening s = repository.findById(id).orElseThrow(() -> new NotFoundException("Screening not found: " + id));
        return EntityMapper.toDto(s);
    }

    @PostMapping
    public ScreeningDto create(@RequestBody ScreeningDto dto) {
        Movie movie = movieRepository.findById(dto.getMovieId())
                .orElseThrow(() -> new NotFoundException("Movie not found: " + dto.getMovieId()));
        Hall hall = hallRepository.findById(dto.getHallNumber())
                .orElseThrow(() -> new NotFoundException("Hall not found: " + dto.getHallNumber()));
        Screening s = Screening.builder()
                .dateTime(dto.getDateTime())
                .movie(movie)
                .hall(hall)
                .build();
        return EntityMapper.toDto(repository.save(s));
    }

    @PutMapping("/{id}")
    public ScreeningDto update(@PathVariable Long id, @RequestBody ScreeningDto dto) {
        Screening s = repository.findById(id).orElseThrow(() -> new NotFoundException("Screening not found: " + id));
        s.setDateTime(dto.getDateTime());
        if (dto.getMovieId() != null) {
            Movie movie = movieRepository.findById(dto.getMovieId())
                    .orElseThrow(() -> new NotFoundException("Movie not found: " + dto.getMovieId()));
            s.setMovie(movie);
        }
        if (dto.getHallNumber() != null) {
            Hall hall = hallRepository.findById(dto.getHallNumber())
                    .orElseThrow(() -> new NotFoundException("Hall not found: " + dto.getHallNumber()));
            s.setHall(hall);
        }
        return EntityMapper.toDto(repository.save(s));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) throw new NotFoundException("Screening not found: " + id);
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
