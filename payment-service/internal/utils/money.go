package utils

import (
	"github.com/shopspring/decimal"
)

// RoundUp làm tròn lên (dùng cho số tiền phải trả)
func RoundUp(amount decimal.Decimal) decimal.Decimal {
	return amount.Ceil()
}

// RoundDown làm tròn xuống (dùng cho credit/refund)
func RoundDown(amount decimal.Decimal) decimal.Decimal {
	return amount.Floor()
}

// ToVND converts decimal to VND (no decimal places)
func ToVND(amount decimal.Decimal) int64 {
	return amount.IntPart()
}

// FromVND converts int64 VND to decimal
func FromVND(amount int64) decimal.Decimal {
	return decimal.NewFromInt(amount)
}

// CalculateProration tính proration cho upgrade/downgrade
func CalculateProration(oldPrice, newPrice decimal.Decimal, remainingDays, totalDays int) decimal.Decimal {
	if totalDays == 0 {
		return decimal.Zero
	}

	unusedRatio := decimal.NewFromInt(int64(remainingDays)).Div(decimal.NewFromInt(int64(totalDays)))
	credit := oldPrice.Mul(unusedRatio)
	
	// Làm tròn xuống credit
	credit = RoundDown(credit)
	
	// Tính số tiền phải trả
	charge := newPrice.Sub(credit)
	
	// Làm tròn lên charge
	return RoundUp(charge)
}

// CalculateDowngradeCredit tính credit khi downgrade
func CalculateDowngradeCredit(oldPrice decimal.Decimal, remainingDays, totalDays int) decimal.Decimal {
	if totalDays == 0 {
		return decimal.Zero
	}

	unusedRatio := decimal.NewFromInt(int64(remainingDays)).Div(decimal.NewFromInt(int64(totalDays)))
	credit := oldPrice.Mul(unusedRatio)
	
	// Làm tròn xuống credit
	return RoundDown(credit)
}

// CalculateUsagePercentage tính % thời gian đã sử dụng
func CalculateUsagePercentage(usedDays, totalDays int) decimal.Decimal {
	if totalDays == 0 {
		return decimal.Zero
	}

	return decimal.NewFromInt(int64(usedDays)).Div(decimal.NewFromInt(int64(totalDays))).Mul(decimal.NewFromInt(100))
}
