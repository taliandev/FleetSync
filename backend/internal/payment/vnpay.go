package payment

import (
	"crypto/hmac"
	"crypto/sha512"
	"encoding/hex"
	"fmt"
	"net/url"
	"sort"
	"strings"
	"time"

	"slog-backend/internal/models"
	"slog-backend/internal/services"
)

// VNPayProvider implements VNPay payment gateway
type VNPayProvider struct {
	TmnCode   string // Terminal/Merchant Code
	HashSecret string // Secret key for signature
	PaymentURL string // VNPay payment gateway URL
	Version    string // API version
}

// NewVNPayProvider creates a new VNPay provider
func NewVNPayProvider(tmnCode, hashSecret, paymentURL string) *VNPayProvider {
	return &VNPayProvider{
		TmnCode:    tmnCode,
		HashSecret: hashSecret,
		PaymentURL: paymentURL,
		Version:    "2.1.0",
	}
}

// CreatePaymentURL creates a payment URL for VNPay
func (v *VNPayProvider) CreatePaymentURL(invoice *models.Invoice, returnURL string) (string, error) {
	// Create payment parameters
	params := make(map[string]string)
	
	// Required parameters
	params["vnp_Version"] = v.Version
	params["vnp_Command"] = "pay"
	params["vnp_TmnCode"] = v.TmnCode
	params["vnp_Amount"] = fmt.Sprintf("%.0f", invoice.Total*100) // VNPay uses smallest currency unit (VND * 100)
	params["vnp_CurrCode"] = "VND"
	params["vnp_TxnRef"] = invoice.InvoiceNumber // Use invoice number as transaction reference
	params["vnp_OrderInfo"] = fmt.Sprintf("Payment for invoice %s", invoice.InvoiceNumber)
	params["vnp_OrderType"] = "billpayment"
	params["vnp_Locale"] = "vn"
	params["vnp_ReturnUrl"] = returnURL
	params["vnp_IpAddr"] = "127.0.0.1" // Should be replaced with actual client IP
	params["vnp_CreateDate"] = time.Now().Format("20060102150405")
	
	// Optional: Expire time (15 minutes from now)
	params["vnp_ExpireDate"] = time.Now().Add(15 * time.Minute).Format("20060102150405")

	// Generate secure hash
	secureHash := v.generateSecureHash(params)
	params["vnp_SecureHash"] = secureHash

	// Build URL
	paymentURL := v.PaymentURL + "?" + v.buildQueryString(params)
	
	return paymentURL, nil
}

// HandleCallback processes VNPay callback
func (v *VNPayProvider) HandleCallback(params map[string]string) (*services.PaymentResult, error) {
	result := &services.PaymentResult{}

	// Verify signature first
	if !v.VerifySignature(params) {
		return nil, fmt.Errorf("invalid signature")
	}

	// Get response code
	responseCode := params["vnp_ResponseCode"]
	transactionStatus := params["vnp_TransactionStatus"]
	
	// VNPay response codes:
	// 00: Success
	// Others: Failed
	if responseCode == "00" && transactionStatus == "00" {
		result.Success = true
		result.Status = "completed"
	} else {
		result.Success = false
		result.Status = "failed"
		result.FailureReason = v.getErrorMessage(responseCode)
	}

	// Extract transaction details
	result.TransactionID = params["vnp_TransactionNo"]
	if amount, ok := params["vnp_Amount"]; ok {
		// Convert back from smallest unit
		var amountFloat float64
		fmt.Sscanf(amount, "%f", &amountFloat)
		result.Amount = amountFloat / 100
	}
	result.Currency = "VND"

	// Store full response as JSON-like string
	var responseParts []string
	for k, v := range params {
		responseParts = append(responseParts, fmt.Sprintf(`"%s":"%s"`, k, v))
	}
	result.ProviderResponse = "{" + strings.Join(responseParts, ",") + "}"

	return result, nil
}

// VerifySignature verifies VNPay callback signature
func (v *VNPayProvider) VerifySignature(params map[string]string) bool {
	// Extract signature from params
	receivedHash := params["vnp_SecureHash"]
	if receivedHash == "" {
		return false
	}

	// Remove signature from params for verification
	verifyParams := make(map[string]string)
	for k, v := range params {
		if k != "vnp_SecureHash" && k != "vnp_SecureHashType" {
			verifyParams[k] = v
		}
	}

	// Generate hash from params
	calculatedHash := v.generateSecureHash(verifyParams)

	// Compare hashes
	return calculatedHash == receivedHash
}

// Charge processes a direct charge (for saved payment methods)
func (v *VNPayProvider) Charge(invoice *models.Invoice, paymentMethod *models.PaymentMethod) (*services.PaymentResult, error) {
	// VNPay doesn't support direct charging with saved tokens in standard integration
	// This would require VNPay's tokenization API which needs separate contract
	// For now, return error indicating redirect is required
	return nil, fmt.Errorf("VNPay requires redirect payment flow - use CreatePaymentURL instead")
}

// generateSecureHash generates HMAC SHA512 hash for VNPay
func (v *VNPayProvider) generateSecureHash(params map[string]string) string {
	// Sort parameters by key
	keys := make([]string, 0, len(params))
	for k := range params {
		keys = append(keys, k)
	}
	sort.Strings(keys)

	// Build hash data string
	var hashData []string
	for _, k := range keys {
		value := params[k]
		if value != "" {
			hashData = append(hashData, fmt.Sprintf("%s=%s", k, url.QueryEscape(value)))
		}
	}
	hashString := strings.Join(hashData, "&")

	// Generate HMAC SHA512
	h := hmac.New(sha512.New, []byte(v.HashSecret))
	h.Write([]byte(hashString))
	hash := hex.EncodeToString(h.Sum(nil))

	return hash
}

// buildQueryString builds URL query string from parameters
func (v *VNPayProvider) buildQueryString(params map[string]string) string {
	// Sort parameters by key
	keys := make([]string, 0, len(params))
	for k := range params {
		keys = append(keys, k)
	}
	sort.Strings(keys)

	// Build query string
	var queryParts []string
	for _, k := range keys {
		value := params[k]
		if value != "" {
			queryParts = append(queryParts, fmt.Sprintf("%s=%s", k, url.QueryEscape(value)))
		}
	}

	return strings.Join(queryParts, "&")
}

// getErrorMessage returns human-readable error message for VNPay response codes
func (v *VNPayProvider) getErrorMessage(code string) string {
	errorMessages := map[string]string{
		"00": "Transaction successful",
		"07": "Transaction successful. Deduct money successfully. Transaction is suspicious (related to fraud, unusual transaction)",
		"09": "Transaction failed: Customer's card/account not registered for InternetBanking service at the bank",
		"10": "Transaction failed: Customer authentication information is incorrect more than 3 times",
		"11": "Transaction failed: Payment timeout. Please try again",
		"12": "Transaction failed: Customer's card/account is locked",
		"13": "Transaction failed: Incorrect transaction authentication password (OTP)",
		"24": "Transaction failed: Customer canceled transaction",
		"51": "Transaction failed: Insufficient account balance",
		"65": "Transaction failed: Customer's account has exceeded daily transaction limit",
		"75": "Payment bank is under maintenance",
		"79": "Transaction failed: Incorrect payment password more than allowed number of times",
		"99": "Unknown error",
	}

	if msg, ok := errorMessages[code]; ok {
		return msg
	}
	return fmt.Sprintf("Unknown error code: %s", code)
}

// GetSupportedMethods returns supported payment methods
func (v *VNPayProvider) GetSupportedMethods() []string {
	return []string{"card", "qr", "bank_transfer"}
}

// GetSupportedCurrencies returns supported currencies
func (v *VNPayProvider) GetSupportedCurrencies() []string {
	return []string{"VND"}
}
