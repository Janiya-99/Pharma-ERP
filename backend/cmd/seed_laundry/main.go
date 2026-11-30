package main

import (
	"fmt"

	"github.com/pixandco/erp-phrma/internal/config"
	"github.com/pixandco/erp-phrma/internal/database"
	"github.com/pixandco/erp-phrma/internal/platform/admin/services"
	platformModels "github.com/pixandco/erp-phrma/internal/platform/models"
	"go.uber.org/zap"
)

func main() {
	logger, _ := zap.NewDevelopment()
	defer logger.Sync()

	cfg, err := config.Load()
	if err != nil {
		logger.Fatal("Failed to load config", zap.Error(err))
	}

	platformDB, err := database.NewPlatformDB(&cfg.PlatformDB, logger)
	if err != nil {
		logger.Fatal("Failed to connect to platform DB", zap.Error(err))
	}

	companyCode := "SPARKLE01"
	var existing platformModels.TenantCompany
	if err := platformDB.Where("company_code = ?", companyCode).First(&existing).Error; err == nil && existing.ID > 0 {
		fmt.Printf("Company %s already exists (DB: %s, Industry: %s)\n", existing.CompanyCode, existing.DatabaseName, existing.Industry)
		return
	}

	req := services.CompanyCreationRequest{
		CompanyCode:        companyCode,
		CompanyName:        "SparkleWash & DryCleaners Ltd",
		LegalName:          "SparkleWash & DryCleaners (Pvt) Ltd",
		RegistrationNumber: "PV-88412",
		TaxNumber:          "VAT-114902300",
		Industry:           "laundry",
		CompanyEmail:       "ops@sparklewash.lk",
		CompanyPhone:       "+94 11 268 4400",
		Country:            "Sri Lanka",
		Timezone:           "Asia/Colombo",
		SubscriptionPlanID: 1,
		Modules:            []string{"CONTROL_CENTER", "FINANCE", "INVENTORY", "INVOICE_CENTER", "COMPLIANCE_CENTER"},
		FirstUser: services.FirstUserRequest{
			Name:              "Nadeesha Jayawardena",
			Email:             "admin@sparklewash.lk",
			Phone:             "+94 77 450 9911",
			TemporaryPassword: "Password@123",
		},
		BillingProfile: services.BillingProfileRequest{
			BillingName:    "SparkleWash & DryCleaners (Pvt) Ltd",
			BillingEmail:   "accounts@sparklewash.lk",
			BillingPhone:   "+94 11 268 4400",
			BillingAddress: "42 Galle Road, Colombo 03",
			BillingCity:    "Colombo",
			BillingCountry: "Sri Lanka",
			Currency:       "LKR",
		},
	}

	created, err := services.CreateTenantCompany(platformDB, req, logger, 1)
	if err != nil {
		logger.Fatal("Failed to create SparkleWash laundry company", zap.Error(err))
	}

	fmt.Printf("Successfully provisioned Laundry ERP Company: %s (%s) | DB: %s\n", created.CompanyName, created.CompanyCode, created.DatabaseName)
}

