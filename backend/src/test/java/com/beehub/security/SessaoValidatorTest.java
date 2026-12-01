package com.beehub.security;

import com.beehub.exceptions.AcessoNaoPermitidoException;
import com.beehub.exceptions.SessaoNaoAutenticadaException;
import jakarta.servlet.http.HttpSession;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SessaoValidatorTest {
    private final SessaoValidator validator = new SessaoValidator();

    @Test
    void treatsGroupDetailsRequestWithoutSessionAsUnauthenticated() {
        HttpSession session = mock(HttpSession.class);

        assertThrows(
                SessaoNaoAutenticadaException.class,
                () -> validator.validarAcessoInterno(session)
        );
    }

    @Test
    void keepsAuthenticatedUsersWithoutAdminRoleForbidden() {
        HttpSession session = mock(HttpSession.class);
        when(session.getAttribute(SessaoValidator.ALUNO)).thenReturn(12345L);

        assertThrows(AcessoNaoPermitidoException.class, () -> validator.validarAdmin(session));
    }
}
