package com.beehub.handler;

import com.beehub.exceptions.SessaoNaoAutenticadaException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import static org.junit.jupiter.api.Assertions.assertEquals;

class GlobalExceptionHandlerTest {
    @Test
    void mapsMissingSessionToUnauthorized() {
        var response = new GlobalExceptionHandler()
                .handleSessaoNaoAutenticada(
                        new SessaoNaoAutenticadaException("É necessário realizar o login!")
                );

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
    }
}
