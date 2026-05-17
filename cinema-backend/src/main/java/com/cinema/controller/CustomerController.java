package com.cinema.controller;

import com.cinema.dto.CustomerDto;
import com.cinema.entity.Customer;
import com.cinema.exception.NotFoundException;
import com.cinema.mapper.EntityMapper;
import com.cinema.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customers")
@RequiredArgsConstructor
public class CustomerController {

    private final CustomerRepository repository;

    @GetMapping
    public List<CustomerDto> findAll() {
        return repository.findAll().stream().map(EntityMapper::toDto).toList();
    }

    @GetMapping("/{id}")
    public CustomerDto findOne(@PathVariable Long id) {
        Customer c = repository.findById(id).orElseThrow(() -> new NotFoundException("Customer not found: " + id));
        return EntityMapper.toDto(c);
    }

    @PostMapping
    public CustomerDto create(@RequestBody CustomerDto dto) {
        Customer c = Customer.builder()
                .firstName(dto.getFirstName())
                .lastName(dto.getLastName())
                .email(dto.getEmail())
                .build();
        return EntityMapper.toDto(repository.save(c));
    }

    @PutMapping("/{id}")
    public CustomerDto update(@PathVariable Long id, @RequestBody CustomerDto dto) {
        Customer c = repository.findById(id).orElseThrow(() -> new NotFoundException("Customer not found: " + id));
        c.setFirstName(dto.getFirstName());
        c.setLastName(dto.getLastName());
        c.setEmail(dto.getEmail());
        return EntityMapper.toDto(repository.save(c));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!repository.existsById(id)) throw new NotFoundException("Customer not found: " + id);
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
