package main

import (
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

// RequireAuth is the bouncer for our protected routes
func RequireAuth(c *gin.Context) {
	// 1. Grab the "Authorization" header from the incoming request
	authHeader := c.GetHeader("Authorization")

	if authHeader == "" {
		// No pass? Kick them out immediately.
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization header is required"})
		c.Abort() // Stops the request from going any further
		return
	}

	// 2. The standard format is "Bearer eyJhbGciOiJIUzI1NiIsIn..."
	// We need to strip away the word "Bearer " to get just the token string.
	tokenString := strings.TrimPrefix(authHeader, "Bearer ")
	if tokenString == authHeader {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token format"})
		c.Abort()
		return
	}

	// 3. Parse and validate the token using the same secret key from auth.go
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		// Ensure the signing method is what we expect
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method")
		}
		return jwtSecret, nil 
	})

	// If there's an error or the token is just flat-out invalid
	if err != nil || !token.Valid {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token"})
		c.Abort()
		return
	}

	// 4. Extract the data (claims) hidden inside the token
	claims, ok := token.Claims.(jwt.MapClaims);
	if  ok {
		// Double-check expiration (just to be safe)
		if float64(time.Now().Unix()) > claims["exp"].(float64) {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Token has expired"})
			c.Abort()
			return
		}

		// MAGIC STEP: Take the user's ID out of the token and attach it to the current request.
		// Now, the next function in line will know EXACTLY who is making the request!
		c.Set("userID", claims["sub"])

		// Open the door and let the request continue to the actual handler
		c.Next()

	} else {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Failed to read token data"})
		c.Abort()
		return
	}
}