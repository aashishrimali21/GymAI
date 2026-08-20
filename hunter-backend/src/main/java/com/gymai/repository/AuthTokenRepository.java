package com.gymai.repository;

import com.gymai.entity.AuthToken;
import com.gymai.entity.TokenType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AuthTokenRepository extends JpaRepository<AuthToken, Long> {

    Optional<AuthToken> findByTokenAndTokenType(String token, TokenType tokenType);

    void deleteByUser_UserIdAndTokenType(Long userId, TokenType tokenType);
}
