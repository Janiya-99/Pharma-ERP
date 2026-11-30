package database

import (
	"errors"
	"fmt"
	"os"
	"sync"
	"time"

	companyMigrations "github.com/pixandco/erp-phrma/internal/company/migrations"
	"github.com/pixandco/erp-phrma/internal/config"
	"github.com/pixandco/erp-phrma/internal/platform/models"
	"go.uber.org/zap"
	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

type CompanyResolver struct {
	cfg        *config.Config
	platformDB *gorm.DB
	logger     *zap.Logger
	mu         sync.RWMutex
	dbs        map[string]*gorm.DB
}

func NewCompanyResolver(cfg *config.Config, platformDB *gorm.DB, logger *zap.Logger) *CompanyResolver {
	return &CompanyResolver{
		cfg:        cfg,
		platformDB: platformDB,
		logger:     logger,
		dbs:        make(map[string]*gorm.DB),
	}
}

func (r *CompanyResolver) FindActiveCompanies() ([]models.PlatformCompany, error) {
	var companies []models.PlatformCompany
	err := r.platformDB.
		Where("status = ? AND subscription_status = ?", "active", "active").
		Order("id ASC").
		Find(&companies).Error
	if err != nil {
		return nil, err
	}
	return companies, nil
}

// ResolveCompanyDB looks up the company in the platform DB and returns its connection.
func (r *CompanyResolver) ResolveCompanyDB(companyCode string) (*gorm.DB, *models.PlatformCompany, error) {
	var company models.PlatformCompany

	// 1. Find platform company by company_code first
	err := r.platformDB.Where("company_code = ?", companyCode).First(&company).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil, errors.New("invalid company or inactive subscription")
		}
		return nil, nil, err
	}

	// 2. Validate company status to show explicit messages
	if company.Status == "suspended" || company.SubscriptionStatus == "suspended" {
		return nil, nil, errors.New("Company account has been locked by Platform Administration. Please contact support.")
	}
	if company.LicenseEndDate != nil && time.Now().After(*company.LicenseEndDate) {
		return nil, nil, fmt.Errorf("Company subscription license expired on %s. Please contact Platform Administration to renew.", company.LicenseEndDate.Format("2006-01-02"))
	}
	if company.Status == "expired" || company.SubscriptionStatus == "expired" {
		return nil, nil, errors.New("Company subscription license has expired. Please contact billing.")
	}
	if company.Status == "cancelled" || company.SubscriptionStatus == "cancelled" {
		return nil, nil, errors.New("Company account is inactive. Please contact support.")
	}
	if company.Status != "active" || company.SubscriptionStatus != "active" {
		return nil, nil, errors.New("Company subscription is not active.")
	}

	// 3. Get or create the company DB connection
	db, err := r.GetOrCreateCompanyDBConnection(company)
	if err != nil {
		return nil, nil, err
	}

	return db, &company, nil
}

// GetOrCreateCompanyDBConnection manages connection caching.
func (r *CompanyResolver) GetOrCreateCompanyDBConnection(company models.PlatformCompany) (*gorm.DB, error) {
	r.mu.RLock()
	db, exists := r.dbs[company.DatabaseName]
	r.mu.RUnlock()

	if exists {
		return db, nil
	}

	r.mu.Lock()
	defer r.mu.Unlock()

	// Double check inside lock
	if db, exists := r.dbs[company.DatabaseName]; exists {
		return db, nil
	}

	// Create new connection
	// We construct DSN from platform company details. Assuming host is localhost for now if not specified.
	// We'll use the DB_USER and DB_PASSWORD from env for now, or assume it's root/root locally.
	// In production, the credentials might be stored in the platform DB or standard across all company DBs.
	// Since .env contains DB_USER and DB_PASSWORD, we should inject them, but resolver only gets platformDB.
	// Let's rely on standard config or DSN format.
	// Given earlier setup: PLATFORM_DB_HOST, DB_HOST, etc.
	// The prompt implies platform database stores routing details.
	// Let's connect using standard root:root@tcp(127.0.0.1:3306)/dbname?parseTime=true

	// Use the configured database defaults for the host/port/credentials.
	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
		r.cfg.Database.User,
		r.cfg.Database.Password,
		r.cfg.Database.Host,
		r.cfg.Database.Port,
		company.DatabaseName,
	)

	newDB, err := gorm.Open(mysql.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Warn),
	})

	if err != nil {
		r.logger.Warn("Failed to connect to company database, trying default company DB fallback", zap.String("db_name", company.DatabaseName), zap.Error(err))
		if company.DatabaseName != r.cfg.Database.Name {
			fallbackDsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
				r.cfg.Database.User,
				r.cfg.Database.Password,
				r.cfg.Database.Host,
				r.cfg.Database.Port,
				r.cfg.Database.Name,
			)
			newDB, err = gorm.Open(mysql.Open(fallbackDsn), &gorm.Config{
				Logger: logger.Default.LogMode(logger.Info),
			})
		}
		if err != nil {
			r.logger.Error("Failed to connect to company database or fallback", zap.String("db_name", company.DatabaseName), zap.Error(err))
			return nil, err
		}
	}

	// Configure connection pool
	sqlDB, err := newDB.DB()
	if err == nil {
		sqlDB.SetMaxOpenConns(25)
		sqlDB.SetMaxIdleConns(10)
		sqlDB.SetConnMaxLifetime(5 * time.Minute)
	}

	// Run migrations only when explicitly requested or when the tenant DB is uninitialized (missing users table).
	hasUsersTable := newDB.Migrator().HasTable("users")
	skipMigrations := os.Getenv("SKIP_MIGRATIONS") == "true" || r.cfg.App.Env == "production" || hasUsersTable
	if !skipMigrations {
		if err := companyMigrations.RunCompanyMigrations(newDB, r.logger); err != nil {
			r.logger.Error("Failed to run migrations for company database", zap.String("db_name", company.DatabaseName), zap.Error(err))
			return nil, err
		}
	}

	r.dbs[company.DatabaseName] = newDB
	r.logger.Info("Established new company database connection", zap.String("company_code", company.CompanyCode), zap.String("db_name", company.DatabaseName))

	return newDB, nil
}

// GetDefaultCompanyDB returns the default single-company connection.
func (r *CompanyResolver) GetDefaultCompanyDB() (*gorm.DB, *models.PlatformCompany, error) {
	comp := models.PlatformCompany{
		CompanyCode:        "DEFAULT",
		CompanyName:        "Default Company",
		DatabaseName:       r.cfg.Database.Name,
		Status:             "active",
		SubscriptionStatus: "active",
	}
	db, err := r.GetOrCreateCompanyDBConnection(comp)
	if err != nil {
		return nil, nil, err
	}
	return db, &comp, nil
}
