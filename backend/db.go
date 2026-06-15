package main

import (
	"fmt"
	"log"
	"os"
	"time"

	"github.com/joho/godotenv"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var DB *gorm.DB

func init() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using system environment")
	}
	jwtSecret = []byte(os.Getenv("JWT_SECRET"))
}

type User struct {
	ID        uint      `gorm:"primaryKey;autoIncrement"`
	Name      string    `gorm:"not null"`
	Email     string    `gorm:"uniqueIndex;not null"`
	Password  string    `gorm:"not null"`
	CreatedAt time.Time `gorm:"autoCreateTime"`
}
type Task struct {
	ID          uint      `json:"id" gorm:"primaryKey;autoIncrement"`
	UserID      uint      `json:"user_id" gorm:"not null"` // Links back to the User
	Title       string    `json:"title" gorm:"not null"`
	Description string    `json:"description"`                     // Optional text
	Status      string    `json:"status" gorm:"default:'pending'"` // e.g., pending, in-progress, completed
	CreatedAt   time.Time `json:"created_at" gorm:"autoCreateTime"`
}

func ConnectDatabase() {
	dbUser := os.Getenv("DB_USER")
	dbPass := os.Getenv("DB_PASS")
	dbHost := os.Getenv("DB_HOST")
	dbPort := os.Getenv("DB_PORT")
	dbName := os.Getenv("DB_NAME")

	if dbPort == "" {
		dbPort = "5432"
	}

	dsn := os.Getenv("DB_URL")
	if dsn == "" {
		dsn = fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s sslmode=disable", dbHost, dbUser, dbPass, dbName, dbPort)
	}

	var err error
	var database *gorm.DB // Temporary variable for our loop

	// --- THE BULLETPROOF LOOP ---
	// Try 5 times, waiting 2 seconds between each try
	for i := 1; i <= 5; i++ {
		database, err = gorm.Open(postgres.Open(dsn), &gorm.Config{})
		if err == nil {
			log.Println("Database connected successfully!")
			break // It worked! Break out of the loop.
		}

		log.Printf("Database not ready yet. Retrying in 2 seconds... (Attempt %d/5)\n", i)
		time.Sleep(2 * time.Second)
	}

	// If it still fails after 5 tries, then we crash the app
	if err != nil {
		log.Fatal("Failed to connect database after 5 attempts: ", err)
	}

	// Assign the successful connection back to your global DB variable
	DB = database

	// --- MIGRATIONS ---
	err = DB.AutoMigrate(&User{}, &Task{})
	if err != nil {
		log.Fatal("Migration failed:", err)
	}

	log.Println("Migration completed!")
}
