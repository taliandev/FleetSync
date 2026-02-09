package models

// Role constants
const (
	RoleAdmin            = "admin"              // System Admin - platform level
	RoleCompanyAdmin     = "company_admin"      // Company Admin / Business Owner
	RoleDispatcher       = "dispatcher"         // Dispatcher / Transport Planner
	RoleWarehouseManager = "warehouse_manager"  // Warehouse Manager
	RoleDriver           = "driver"             // Driver
)

// IsValidRole checks if a role is valid
func IsValidRole(role string) bool {
	validRoles := map[string]bool{
		RoleAdmin:            true,
		RoleCompanyAdmin:     true,
		RoleDispatcher:       true,
		RoleWarehouseManager: true,
		RoleDriver:           true,
	}
	return validRoles[role]
}

// RolePermissions defines what each role can do
var RolePermissions = map[string]map[string][]string{
	RoleAdmin: {
		"companies": {"create", "read", "update", "delete"},
		"users":     {"create", "read", "update", "delete"},
		"*":         {"*"}, // Full access
	},
	RoleCompanyAdmin: {
		"companies":  {"read", "update"},
		"users":      {"create", "read", "update", "delete"},
		"warehouses": {"create", "read", "update", "delete"},
		"vehicles":   {"create", "read", "update", "delete"},
		"trips":      {"read"},
		"reports":    {"read"},
		"products":   {"create", "read", "update", "delete"},
	},
	RoleDispatcher: {
		"trips":     {"create", "read", "update"},
		"vehicles":  {"read"},
		"drivers":   {"read"},
		"routes":    {"create", "read", "update"},
		"incidents": {"create", "read", "update"},
		"tracking":  {"read"},
		"cargo":     {"read", "update"},
	},
	RoleWarehouseManager: {
		"warehouses":      {"read"},
		"inventory":       {"create", "read", "update", "delete"},
		"stock_movements": {"create", "read"},
		"products":        {"read"},
		"cargo":           {"create", "read"},
		"zones":           {"create", "read", "update", "delete"},
	},
	RoleDriver: {
		"trips":     {"read", "update"},
		"tracking":  {"create"},
		"pod":       {"create"},
		"incidents": {"create"},
	},
}

// CanAccess checks if a role can perform an action on a resource
func CanAccess(role, resource, action string) bool {
	permissions, exists := RolePermissions[role]
	if !exists {
		return false
	}

	// Check for wildcard permission (admin)
	if wildcardActions, hasWildcard := permissions["*"]; hasWildcard {
		for _, a := range wildcardActions {
			if a == "*" {
				return true
			}
		}
	}

	// Check specific resource permission
	actions, hasResource := permissions[resource]
	if !hasResource {
		return false
	}

	for _, a := range actions {
		if a == action || a == "*" {
			return true
		}
	}

	return false
}

// GetRoleDisplayName returns user-friendly role name
func GetRoleDisplayName(role string) string {
	displayNames := map[string]string{
		RoleAdmin:            "System Administrator",
		RoleCompanyAdmin:     "Company Administrator",
		RoleDispatcher:       "Dispatcher",
		RoleWarehouseManager: "Warehouse Manager",
		RoleDriver:           "Driver",
	}
	if name, exists := displayNames[role]; exists {
		return name
	}
	return role
}

// GetRoleDescription returns role description
func GetRoleDescription(role string) string {
	descriptions := map[string]string{
		RoleAdmin:            "Full system access, manages platform and all companies",
		RoleCompanyAdmin:     "Manages company operations, users, and resources",
		RoleDispatcher:       "Plans and coordinates transport operations",
		RoleWarehouseManager: "Manages warehouse inventory and operations",
		RoleDriver:           "Executes deliveries and updates trip status",
	}
	if desc, exists := descriptions[role]; exists {
		return desc
	}
	return ""
}
