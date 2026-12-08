package br.com.soce.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.soce.dto.AtletaResponse;
import br.com.soce.service.AtletaService;

@RestController
@RequestMapping("/api/atletas")
public class AtletaController {

    private final AtletaService atletaService;

    public AtletaController(AtletaService atletaService) {
        this.atletaService = atletaService;
    }

    @GetMapping
    public List<AtletaResponse> listar() {
        return atletaService.listarDisponiveis().stream()
                .map(AtletaResponse::de)
                .toList();
    }
}
