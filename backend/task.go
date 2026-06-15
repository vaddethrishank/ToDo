package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

// TaskInput defines what we expect React to send us
type TaskInput struct {
	Title       string `json:"title" binding:"required"`
	Description string `json:"description"`
}

// CreateTask handles POST /tasks
// CreateTask handles POST /tasks
func CreateTask(c *gin.Context) {
    var input TaskInput

    // 1. Read the JSON from React
    if err := c.ShouldBindJSON(&input); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    // 2. MAGIC STEP: Grab the UserID from the Middleware bouncer
    userID, exists := c.Get("userID")
    if !exists {
        c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found in token"})
        return
    }

    // NEW: Safely parse the UserID once, so we can use it everywhere below!
    parsedUserID := uint(userID.(float64))

    // 3. Build the Task object
    task := Task{
        UserID:      parsedUserID, 
        Title:       input.Title,
        Description: input.Description,
    }

    // 4. Save directly to the Database!
    if err := DB.Create(&task).Error; err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save task"})
        return
    }

    // 5. Invalidate the cached task list for this user
    cacheKey := fmt.Sprintf("tasks:user:%d", parsedUserID)
    ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
    defer cancel()
    RedisClient.Del(ctx, cacheKey)

    c.JSON(http.StatusCreated, gin.H{
        "message": "Task created successfully!",
        "task":    task,
    })
}

// GetTasks handles GET /tasks
func GetTasks(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found in token"})
		return
	}

	parsedUserID := uint(userID.(float64))
	cacheKey := fmt.Sprintf("tasks:user:%d", parsedUserID)

	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()

	// 1. Try cache first
	cached, err := RedisClient.Get(ctx, cacheKey).Result()
	if err == nil {
		var tasks []Task
		if err := json.Unmarshal([]byte(cached), &tasks); err == nil {
			c.JSON(http.StatusOK, gin.H{"tasks": tasks, "cache": true})
			return
		}
	}

	// 2. Cache miss or invalid cache: load from database
	var tasks []Task
	if err := DB.Where("user_id = ?", parsedUserID).Find(&tasks).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch tasks from database"})
		return
	}

	// 3. Store fresh result in Redis for 30 seconds
	payload, err := json.Marshal(tasks)
	if err == nil {
		RedisClient.Set(ctx, cacheKey, payload, 30*time.Second)
	}

	c.JSON(http.StatusOK, gin.H{"tasks": tasks, "cache": false})
}

// GetTaskByID handles GET /tasks/:id
func GetTaskByID(c *gin.Context) {
	// 1. Get the Task ID from the URL (e.g., /tasks/5 -> "5")
	taskID := c.Param("id")

	// 2. MAGIC STEP: Ask the bouncer who is making the request
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found in token"})
		return
	}
	parsedUserID := uint(userID.(float64))

	// 3. Create a bucket for the single task
	var task Task

	// 4. The Security Check: Find the task where ID matches AND UserID matches
	err := DB.Where("id = ? AND user_id = ?", taskID, parsedUserID).First(&task).Error

	if err != nil {
		// GORM has a built-in way to check if the error is just "row doesn't exist"
		if err.Error() == "record not found" {
			c.JSON(http.StatusNotFound, gin.H{"error": "Task not found"})
			return
		}
		// If it's a different error, the database might be down
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// 5. Send the full task details back to React
	c.JSON(http.StatusOK, gin.H{
		"task": task,
	})
}

// UpdateTaskInput defines what we expect the frontend to send when editing
type UpdateTaskInput struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	Status      string `json:"status"` // e.g., "completed"
}

// UpdateTask handles PUT /tasks/:id
func UpdateTask(c *gin.Context) {
	// 1. Get the ID from the URL and the UserID from the Bouncer
	taskID := c.Param("id")
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found in token"})
		return
	}
	parsedUserID := uint(userID.(float64))

	// 2. Read the new data from the JSON body
	var input UpdateTaskInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 3. SECURITY CHECK: Find the existing task to make sure they own it
	var task Task
	if err := DB.Where("id = ? AND user_id = ?", taskID, parsedUserID).First(&task).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Task not found"})
		return
	}

	// 4. Update the fields
	// We only update Title and Status if the user actually sent them in the JSON
	if input.Title != "" {
		task.Title = input.Title
	}
	if input.Status != "" {
		task.Status = input.Status
	}

	// We always update the description (in case they want to delete their description)
	task.Description = input.Description

	// 5. Save the modified full object back to PostgreSQL
	if err := DB.Save(&task).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update task"})
		return
	}

	cacheKey := fmt.Sprintf("tasks:user:%d", parsedUserID)
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	RedisClient.Del(ctx, cacheKey)

	// 6. Return the updated task!
	c.JSON(http.StatusOK, gin.H{
		"message": "Task updated successfully",
		"task":    task,
	})
}

// DeleteTask handles DELETE /tasks/:id
func DeleteTask(c *gin.Context) {
	// 1. Get the Task ID from the URL and User ID from the Bouncer
	taskID := c.Param("id")
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found in token"})
		return
	}
	parsedUserID := uint(userID.(float64))

	// 2. Perform the secure deletion
	// We tell GORM to look at the Task table and delete the row that matches both IDs
	result := DB.Where("id = ? AND user_id = ?", taskID, parsedUserID).Delete(&Task{})

	// 3. Handle Database Errors
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete task"})
		return
	}

	cacheKey := fmt.Sprintf("tasks:user:%d", parsedUserID)
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	RedisClient.Del(ctx, cacheKey)

	// 4. Handle "Not Found" or "Unauthorized"
	// If a hacker tries to delete someone else's task, PostgreSQL won't crash,
	// it just deletes 0 rows. We catch that here and return a 404.
	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Task not found"})
		return
	}

	// 5. Success!
	c.JSON(http.StatusOK, gin.H{
		"message": "Task deleted successfully",
	})
}
