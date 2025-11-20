package middleware

import (
	"fmt"
	"log"
	"os"
	"runtime/debug"

	"github.com/gin-gonic/gin"
)

// ErrorHandler middleware để catch và log errors chi tiết
func ErrorHandler() gin.HandlerFunc {
	isDev := os.Getenv("ENV") != "production"

	return func(c *gin.Context) {
		defer func() {
			if err := recover(); err != nil {
				// Log stack trace
				stack := string(debug.Stack())
				log.Printf("[PANIC] %v\n%s", err, stack)

				// Trả về error chi tiết nếu dev mode
				if isDev {
					c.JSON(500, gin.H{
						"error":       fmt.Sprintf("%v", err),
						"stack_trace": stack,
						"path":        c.Request.URL.Path,
						"method":      c.Request.Method,
					})
				} else {
					c.JSON(500, gin.H{
						"error": "Internal server error",
					})
				}
				c.Abort()
			}
		}()

		c.Next()

		// Log errors từ handlers
		if len(c.Errors) > 0 {
			for _, e := range c.Errors {
				log.Printf("[ERROR] %s %s - %v", c.Request.Method, c.Request.URL.Path, e.Err)
			}

			// Trả về error chi tiết nếu dev mode
			if isDev && c.Writer.Status() >= 400 {
				lastError := c.Errors.Last()
				if lastError != nil {
					c.JSON(c.Writer.Status(), gin.H{
						"error":  lastError.Error(),
						"path":   c.Request.URL.Path,
						"method": c.Request.Method,
					})
				}
			}
		}
	}
}

// DetailedError helper để trả về error chi tiết
func DetailedError(c *gin.Context, status int, message string, err error) {
	isDev := os.Getenv("ENV") != "production"

	log.Printf("[ERROR] %s %s - %s: %v", c.Request.Method, c.Request.URL.Path, message, err)

	response := gin.H{
		"error": message,
	}

	if isDev && err != nil {
		response["detail"] = err.Error()
		response["path"] = c.Request.URL.Path
		response["method"] = c.Request.Method
	}

	c.JSON(status, response)
}
