package dto

type LoginResponse struct {
	Token           string        `json:"token"`
	User            UserDTO       `json:"user"`
	Company         CompanyDTO    `json:"company"`
	ActiveBranch    BranchDTO     `json:"active_branch"`
	ActiveSoftware  SoftwareDTO   `json:"active_software"`
	Branches        []BranchDTO   `json:"branches"`
	SoftwareModules []SoftwareDTO `json:"software_modules"`
	Permissions     []string      `json:"permissions"`
}

type UserDTO struct {
	ID              uint64 `json:"id"`
	Name            string `json:"name"`
	Email           string `json:"email"`
	UserType        string `json:"user_type"`
	AvatarURL           string `json:"avatar_url"`
	ProfileImageURL     string `json:"profile_image_url"`
	ForcePasswordChange bool   `json:"force_password_change"`
	TwoFactorEnabled    bool   `json:"two_factor_enabled"`
}

type CompanyDTO struct {
	ID          uint64 `json:"id"`
	CompanyCode string `json:"company_code"`
	CompanyName string `json:"company_name"`
	Industry    string `json:"industry"`
	LogoURL     string `json:"logo_url"`
}

type BranchDTO struct {
	ID         uint64 `json:"id"`
	BranchCode string `json:"branch_code"`
	BranchName string `json:"branch_name"`
}

type SoftwareDTO struct {
	SoftwareCode string `json:"software_code"`
	SoftwareName string `json:"software_name"`
}
