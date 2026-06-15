package main

import (
	"fmt"
	"log"
	"os"
	"strings"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	// 1. Connect to DB and auto-migrate tables
	ConnectDatabase()

	// 2. Connect to Redis
	ConnectRedis()

	// 3. Initialize router
	router := gin.Default()
	config := cors.DefaultConfig()
	clientURL := strings.TrimSpace(os.Getenv("CLIENT_URL"))
	if clientURL == "" {
		clientURL = "http://localhost:5173"
	}
	config.AllowOrigins = []string{clientURL} // Allows your React frontend
	config.AllowMethods = []string{"POST", "GET", "OPTIONS", "PUT", "DELETE"}
	config.AllowHeaders = []string{"Origin", "Content-Type", "Accept", "Authorization"}
	config.AllowCredentials = true
	router.Use(cors.New(config))

	router.POST("/register", RegisterUser)
	router.POST("/login", LoginUser)

	protected := router.Group("/")
	protected.Use(RequireAuth)
	{
		protected.POST("/tasks", CreateTask)
		protected.GET("/tasks", GetTasks)
		protected.GET("/tasks/:id", GetTaskByID)
		protected.PUT("/tasks/:id", UpdateTask)
		protected.DELETE("/tasks/:id", DeleteTask)
	}
	// 4. Start the server
	fmt.Println("🚀 Gin Server starting on port 8080...")
	if err := router.Run(":8080"); err != nil {
		log.Fatal("Server failed to start: ", err)
	}
}
