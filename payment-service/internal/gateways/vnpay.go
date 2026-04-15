package gateways

import (
	"crypto/hmac"
	"crypto/sha512"
	"encoding/hex"
	"fmt"
	"net/url"
	"sort"
	"strings"
	"time"

	"github.com/shopspring/decimal"
)

type VNPayGateway struct {
	TmnCode    string
	HashSecret string
	URL        string
	ReturnURL  string
	APIURL     string
}

func NewVNPayGateway(tmnCode, hashSecret, gatewayURL, returnURL, apiURL string) *VNPayGateway {
	return &VNPayGateway{
		TmnCode:    tmnCode,
		HashSecret: hashSecret,
		URL:        gatewayURL,
		ReturnURL:  returnURL,
		APIURL:     apiURL,
	}
}

// CreatePaymentURL tạo URL thanh toán VNPay
func (g *VNPayGateway) CreatePaymentURL(
	amount decimal.Decimal,
	orderInfo string,
	txnRef string,
	ipAddr string,
) (string, error) {
	// VNPay yêu cầu amount là số nguyên (VND * 100)
	amountInt := amount.IntPart() * 100

	// Fix IP address - VNPay doesn't accept IPv6 (::1)
	if ipAddr == "::1" || ipAddr == "" {
		ipAddr = "127.0.0.1"
	}

	// 🔴 FIX CRITICAL: Thiết lập múi giờ GMT+7 chuẩn cho VNPay
	// VNPay bắt buộc phải dùng GMT+7, nếu dùng UTC sẽ bị lỗi
	loc := time.FixedZone("ICT", 7*3600)
	now := time.Now().In(loc)

	// Tạo params
	params := url.Values{}
	params.Set("vnp_Version", "2.1.0")
	params.Set("vnp_Command", "pay")
	params.Set("vnp_TmnCode", g.TmnCode)
	params.Set("vnp_Amount", fmt.Sprintf("%d", amountInt))
	params.Set("vnp_CurrCode", "VND")
	params.Set("vnp_TxnRef", txnRef)
	params.Set("vnp_OrderInfo", orderInfo) // Không cần Replace thủ công nữa
	params.Set("vnp_OrderType", "other")
	params.Set("vnp_Locale", "vn")
	params.Set("vnp_ReturnUrl", g.ReturnURL)
	params.Set("vnp_IpAddr", ipAddr)
	params.Set("vnp_CreateDate", now.Format("20060102150405"))
	
	// 💡 OPTIMIZATION: Thêm vnp_ExpireDate để tránh giao dịch treo
	// Khuyến nghị +15 phút từ thời điểm tạo
	params.Set("vnp_ExpireDate", now.Add(15*time.Minute).Format("20060102150405"))

	// Tạo secure hash
	secureHash := g.createSecureHash(params)
	params.Set("vnp_SecureHash", secureHash)

	// 🔴 FIX CRITICAL: Build URL với URL encoding chuẩn
	// VNPay 2.1.0 yêu cầu URL encode cả key và value
	var queryData []string
	keys := make([]string, 0, len(params))
	for k := range params {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	
	for _, k := range keys {
		// VNPay chuẩn yêu cầu url.QueryEscape
		queryData = append(queryData, fmt.Sprintf("%s=%s", k, url.QueryEscape(params.Get(k))))
	}
	
	queryString := strings.Join(queryData, "&")
	paymentURL := fmt.Sprintf("%s?%s", g.URL, queryString)

	return paymentURL, nil
}

// VerifyWebhook xác thực webhook từ VNPay
func (g *VNPayGateway) VerifyWebhook(params map[string]string) bool {
	// Lấy secure hash từ params
	receivedHash := params["vnp_SecureHash"]
	if receivedHash == "" {
		return false
	}

	// Remove secure hash từ params để tính lại
	delete(params, "vnp_SecureHash")
	delete(params, "vnp_SecureHashType")

	// Convert map to url.Values
	values := url.Values{}
	for k, v := range params {
		values.Set(k, v)
	}

	// Tính secure hash
	calculatedHash := g.createSecureHash(values)

	return calculatedHash == receivedHash
}

// QueryTransaction query trạng thái giao dịch từ VNPay
func (g *VNPayGateway) QueryTransaction(txnRef string, txnDate string) (map[string]string, error) {
	// 🔴 FIX: Sử dụng múi giờ GMT+7 cho vnp_CreateDate
	loc := time.FixedZone("ICT", 7*3600)
	now := time.Now().In(loc)

	params := url.Values{}
	params.Set("vnp_Version", "2.1.0")
	params.Set("vnp_Command", "querydr")
	params.Set("vnp_TmnCode", g.TmnCode)
	params.Set("vnp_TxnRef", txnRef)
	params.Set("vnp_OrderInfo", "Query transaction")
	params.Set("vnp_TransactionDate", txnDate)
	params.Set("vnp_CreateDate", now.Format("20060102150405"))
	params.Set("vnp_IpAddr", "127.0.0.1")

	// Tạo secure hash
	secureHash := g.createSecureHash(params)
	params.Set("vnp_SecureHash", secureHash)

	// TODO: Implement HTTP call to VNPay API
	// NOTE: API querydr yêu cầu gửi JSON Request qua HTTP POST
	// Cấu trúc hash cho API Query khác (nối chuỗi các trường lại bằng | thay vì &)
	// Bám sát tài liệu API mới nhất của VNPay để hoàn thiện
	return make(map[string]string), nil
}

// createSecureHash tạo HMAC SHA512 hash
func (g *VNPayGateway) createSecureHash(params url.Values) string {
	// Sort keys
	keys := make([]string, 0, len(params))
	for k := range params {
		keys = append(keys, k)
	}
	sort.Strings(keys)

	// 🔴 FIX CRITICAL: VNPay 2.1.0 BẮT BUỘC phải URL Encode
	// Nếu không encode, các giao dịch có dấu cách hoặc tiếng Việt sẽ bị lỗi "Invalid Signature" (Mã 97)
	var hashData []string
	for _, k := range keys {
		value := params.Get(k)
		if value != "" {
			// BẮT BUỘC phải URL Encode theo chuẩn VNPay 2.1.0
			hashData = append(hashData, fmt.Sprintf("%s=%s", k, url.QueryEscape(value)))
		}
	}

	// Join with &
	data := strings.Join(hashData, "&")

	// Debug log
	fmt.Printf("Hash data string: %s\n", data)

	// Create HMAC SHA512
	h := hmac.New(sha512.New, []byte(g.HashSecret))
	h.Write([]byte(data))

	hash := hex.EncodeToString(h.Sum(nil))
	fmt.Printf("Generated hash: %s\n", hash)

	return hash
}

// ParseWebhookResponse parse response từ VNPay webhook
func (g *VNPayGateway) ParseWebhookResponse(params map[string]string) *WebhookResponse {
	return &WebhookResponse{
		TxnRef:          params["vnp_TxnRef"],
		Amount:          params["vnp_Amount"],
		OrderInfo:       params["vnp_OrderInfo"],
		ResponseCode:    params["vnp_ResponseCode"],
		TransactionNo:   params["vnp_TransactionNo"],
		BankCode:        params["vnp_BankCode"],
		PayDate:         params["vnp_PayDate"],
		TransactionStatus: params["vnp_TransactionStatus"],
	}
}

type WebhookResponse struct {
	TxnRef            string
	Amount            string
	OrderInfo         string
	ResponseCode      string
	TransactionNo     string
	BankCode          string
	PayDate           string
	TransactionStatus string
}

// IsSuccess kiểm tra giao dịch thành công
func (r *WebhookResponse) IsSuccess() bool {
	return r.ResponseCode == "00" && r.TransactionStatus == "00"
}

// GetAmount lấy amount từ response (VNPay trả về amount * 100)
func (r *WebhookResponse) GetAmount() decimal.Decimal {
	// 💡 OPTIMIZATION: Cách an toàn hơn với error handling
	amount, err := decimal.NewFromString(r.Amount)
	if err != nil {
		// Log error và trả về 0 để tránh panic
		fmt.Printf("Error parsing amount '%s': %v\n", r.Amount, err)
		return decimal.Zero
	}
	
	// Chia 100 để về VND
	return amount.Div(decimal.NewFromInt(100))
}
