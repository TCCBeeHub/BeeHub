package com.beehub.exceptions;

public class SessaoNaoAutenticadaException extends RuntimeException {
    public SessaoNaoAutenticadaException(String message) {
        super(message);
    }
}
