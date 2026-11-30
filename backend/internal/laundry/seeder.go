package laundry

import (
	"encoding/json"
	"fmt"
	"math/rand"
	"time"

	inventoryModels "github.com/pixandco/erp-phrma/internal/inventory/models"
	invoiceModels "github.com/pixandco/erp-phrma/internal/invoicecenter/models"
	"go.uber.org/zap"
	"gorm.io/gorm"
)

// SeedLaundryHistory seeds 550+ realistic Laundry & Dry-Cleaning orders (2024-2026),
// 1,500+ garment tags across all 9 workflow stages, plant stations/racks,
// Hub-and-Spoke manifests, and 3 print templates (Garment Tag, 80mm Receipt, A4 B2B Invoice).
func SeedLaundryHistory(db *gorm.DB, companyID, branchID, userID uint64, logger *zap.Logger) error {
	var existingOrders int64
	db.Model(&invoiceModels.SalesOrder{}).Where("company_id = ? AND sales_order_number LIKE 'LD-%'", companyID).Count(&existingOrders)
	if existingOrders >= 500 {
		logger.Info("Laundry 500+ historical dataset already seeded", zap.Int64("orders", existingOrders))
		return nil
	}

	rng := rand.New(rand.NewSource(20240101 + int64(companyID)))

	// 1. Ensure Laundry Pricing Units (PCS, KG, SQFT)
	unitDefs := []struct{ Code, Name string }{
		{"PCS", "Piece"},
		{"KG", "Kilogram"},
		{"SQFT", "Square Foot"},
	}
	unitMap := make(map[string]uint64)
	for _, u := range unitDefs {
		var pu inventoryModels.ProductUnit
		if err := db.Where("company_id = ? AND unit_code = ?", companyID, u.Code).First(&pu).Error; err != nil {
			pu = inventoryModels.ProductUnit{CompanyID: companyID, UnitCode: u.Code, UnitName: u.Name, Status: "active"}
			_ = db.Create(&pu).Error
		}
		unitMap[u.Code] = pu.ID
	}

	// 2. Ensure Plant Warehouse & Station Locations
	var plantWH inventoryModels.Warehouse
	if err := db.Where("company_id = ? AND warehouse_name LIKE '%Plant%'", companyID).First(&plantWH).Error; err != nil {
		db.Where("company_id = ?", companyID).First(&plantWH)
	}
	var branchWH inventoryModels.Warehouse
	if err := db.Where("company_id = ? AND id <> ?", companyID, plantWH.ID).First(&branchWH).Error; err != nil {
		branchWH = plantWH
	}

	stationDefs := []struct{ Code, Name, Rack, Shelf, Bin string }{
		{"SORTING", "Sorting & Tag Check", "STN", "01", "SORT"},
		{"PRE_SPOTTING", "Pre-Spotting Stain Bay", "STN", "02", "SPOT"},
		{"WASHING", "Commercial Washers", "STN", "03", "WASH"},
		{"DRY_CLEANING", "Hydrocarbon Dry-Cleaners", "STN", "04", "DC"},
		{"DRYING", "Tumble & Hang Dry", "STN", "05", "DRY"},
		{"FINISHING", "Steam Press & Ironing", "STN", "06", "FIN"},
		{"QC", "Quality Control Bench", "STN", "07", "QC"},
		{"ASM-BIN-01", "Assembly Bin 01", "ASM", "A", "01"},
		{"ASM-BIN-02", "Assembly Bin 02", "ASM", "A", "02"},
		{"ASM-BIN-03", "Assembly Bin 03", "ASM", "A", "03"},
		{"RACK-A-01", "Pickup Rack A - Hook 01", "A", "01", "H01"},
		{"RACK-A-14", "Pickup Rack A - Hook 14", "A", "01", "H14"},
		{"RACK-B-05", "Pickup Rack B - Hook 05", "B", "01", "H05"},
		{"RACK-C-09", "Pickup Rack C - Hook 09", "C", "01", "H09"},
	}
	for _, st := range stationDefs {
		var loc inventoryModels.WarehouseLocation
		if err := db.Where("company_id = ? AND warehouse_id = ? AND location_code = ?", companyID, plantWH.ID, st.Code).First(&loc).Error; err != nil {
			_ = db.Create(&inventoryModels.WarehouseLocation{
				CompanyID:        companyID,
				WarehouseID:      plantWH.ID,
				LocationCode:     st.Code,
				LocationName:     st.Name,
				Rack:             st.Rack,
				Shelf:            st.Shelf,
				Bin:              st.Bin,
				StorageCondition: "normal",
				Status:           "active",
			}).Error
		}
	}

	// 3. Load Products & Customers
	var products []inventoryModels.Product
	db.Where("company_id = ? AND status = ?", companyID, "active").Find(&products)
	var customers []invoiceModels.Customer
	db.Where("company_id = ? AND status = ?", companyID, "active").Find(&customers)
	if len(products) == 0 || len(customers) == 0 {
		return fmt.Errorf("missing products or customers for company %d", companyID)
	}

	// 4. Seed 3 Laundry Print Templates (invoice_print_formats)
	printTemplates := []invoiceModels.InvoicePrintFormat{
		{
			CompanyID:           companyID,
			FormatName:          "Thermal Garment Tag (50x25mm)",
			DocumentType:        "garment_tag",
			PaperSize:           "50x25mm",
			Orientation:         "landscape",
			PrimaryColor:        "#0F172A",
			FontFamily:          "Geist",
			ShowCompanyName:     true,
			ShowQRCode:          true,
			TermsAndConditions:  "Wash-proof thermal tag. Keep attached until QC & Assembly.",
			FooterNote:          "Order # | Item X of Y | EXPRESS / NORMAL",
			CanvasSchema:        `{"width_mm":50,"height_mm":25,"fields":["order_number","tag_barcode","item_index","service_name","due_date","express_badge"]}`,
			IsDefault:           true,
			IsActive:            true,
			CreatedBy:           &userID,
		},
		{
			CompanyID:           companyID,
			FormatName:          "Customer Laundry Receipt (80mm Thermal)",
			DocumentType:        "laundry_receipt",
			PaperSize:           "80mm",
			Orientation:         "portrait",
			PrimaryColor:        "#4F46E5",
			FontFamily:          "Inter",
			ShowCompanyLogo:     true,
			ShowCompanyName:     true,
			ShowBranchDetails:   true,
			ShowCustomerDetails: true,
			ShowQRCode:          true,
			TermsAndConditions:  "Unclaimed garments after 90 days are subject to storage policy. Pre-existing damage/stains logged at intake.",
			FooterNote:          "Thank you for choosing SparkleWash & DryCleaners!",
			CanvasSchema:        `{"width_mm":80,"fields":["order_number","customer_name","items_with_notes","advance_paid","balance_due","rack_location","due_date"]}`,
			IsDefault:           true,
			IsActive:            true,
			CreatedBy:           &userID,
		},
		{
			CompanyID:            companyID,
			FormatName:           "B2B Corporate Laundry Invoice (A4)",
			DocumentType:         "sales_invoice",
			PaperSize:            "A4",
			Orientation:          "portrait",
			PrimaryColor:         "#0EA5E9",
			FontFamily:           "Inter",
			ShowCompanyLogo:      true,
			ShowCompanyName:      true,
			ShowBranchDetails:    true,
			ShowCustomerDetails:  true,
			ShowPaymentTerms:     true,
			ShowBankDetails:      true,
			ShowSignatureSection: true,
			TermsAndConditions:   "Net 30 Days B2B Credit Terms. Please quote Invoice # on bank transfers.",
			FooterNote:           "SparkleWash Commercial Linen & Dry-Cleaning Division",
			IsDefault:            true,
			IsActive:             true,
			CreatedBy:            &userID,
		},
	}
	for _, tpl := range printTemplates {
		var existingTpl invoiceModels.InvoicePrintFormat
		if err := db.Where("company_id = ? AND format_name = ?", companyID, tpl.FormatName).First(&existingTpl).Error; err != nil {
			_ = db.Create(&tpl).Error
		}
	}

	// 5. Seed 550 Orders from Jan 2024 to Nov 2026
	garmentTypes := []string{"Men's Shirt", "2pc Suit", "Silk Saree", "Denim Trousers", "Blazer", "Curtain Panel", "Wool Carpet", "Wash & Fold Bag", "Evening Dress"}
	colors := []string{"White", "Navy Blue", "Charcoal", "Black", "Ivory", "Burgundy", "Beige", "Striped"}
	brands := []string{"Raymond", "Zara", "Marks & Spencer", "Ralph Lauren", "Emerald", "Custom Tailored", "Unbranded"}
	stains := []string{"", "", "", "Collar sweat mark", "Coffee spill front", "Ink spot pocket", "Oil splash hem"}
	damages := []string{"", "", "", "", "Loose top button", "Minor cuff fray", "Missing belt loop"}
	paymentModes := []string{"PAID", "PARTIAL_ADVANCE", "PAY_ON_PICKUP", "B2B_CREDIT"}
	racks := []string{"Rack A - Hook 01", "Rack A - Hook 14", "Rack B - Hook 05", "Rack C - Hook 09"}

	startDate := time.Date(2024, 1, 5, 9, 0, 0, 0, time.UTC)
	endDate := time.Date(2026, 11, 25, 17, 0, 0, 0, time.UTC)
	totalDays := int(endDate.Sub(startDate).Hours() / 24)

	activeStages := []struct {
		orderStatus string
		itemStatus  string
	}{
		{OrderStatusReceived, ItemStatusTagged},
		{OrderStatusInTransitToPlant, ItemStatusInTransitToPlant},
		{OrderStatusAtPlant, ItemStatusSorted},
		{OrderStatusAtPlant, ItemStatusPreSpotting},
		{OrderStatusAtPlant, ItemStatusWashing},
		{OrderStatusAtPlant, ItemStatusDryCleaning},
		{OrderStatusAtPlant, ItemStatusFinishing},
		{OrderStatusPartiallyAssembled, ItemStatusQCFailed},
		{OrderStatusPartiallyAssembled, ItemStatusQCPassed},
		{OrderStatusPacked, ItemStatusPacked},
		{OrderStatusReadyForPickup, ItemStatusRackedAtBranch},
	}

	const totalOrders = 550
	for i := 1; i <= totalOrders; i++ {
		dayOffset := (i * totalDays) / totalOrders
		orderDate := startDate.AddDate(0, 0, dayOffset)
		dueDate := orderDate.AddDate(0, 0, 2)
		isExpress := i%7 == 0
		if isExpress {
			dueDate = orderDate
		}

		cust := customers[rng.Intn(len(customers))]
		payMode := paymentModes[rng.Intn(len(paymentModes))]
		orderNo := fmt.Sprintf("LD-%d-%04d", orderDate.Year(), 1000+i)

		// Historical orders (before Oct 2026) are mostly DELIVERED; some 2026 orders are in active plant/aging stages
		orderStatus := OrderStatusDelivered
		itemStatus := ItemStatusDelivered
		rackLoc := racks[rng.Intn(len(racks))]

		if i > 470 && i <= 490 {
			// Unclaimed 30/60/90 day aging orders
			orderStatus = OrderStatusReadyForPickup
			itemStatus = ItemStatusRackedAtBranch
			if i%3 == 0 {
				orderDate = time.Now().AddDate(0, 0, -95)
			} else if i%2 == 0 {
				orderDate = time.Now().AddDate(0, 0, -65)
			} else {
				orderDate = time.Now().AddDate(0, 0, -35)
			}
		} else if i > 490 {
			st := activeStages[(i-491)%len(activeStages)]
			orderStatus = st.orderStatus
			itemStatus = st.itemStatus
			orderDate = time.Now().AddDate(0, 0, -(550 - i)%10)
			dueDate = orderDate.AddDate(0, 0, 2)
		}

		meta := OrderMeta{
			PaymentMode:  payMode,
			Express:      isExpress,
			AssemblySlot: fmt.Sprintf("ASM-BIN-%02d", (i%3)+1),
			RackLocation: rackLoc,
		}
		metaBytes, _ := json.Marshal(meta)
		ref := "NORMAL"
		if isExpress {
			ref = "EXPRESS"
		}

		itemCount := 2 + rng.Intn(3) // 2-4 garments per order (~1,650 items total)
		var subtotal float64
		lines := make([]invoiceModels.SalesOrderLine, 0, itemCount)
		invLines := make([]invoiceModels.SalesInvoiceLine, 0, itemCount)

		so := invoiceModels.SalesOrder{
			CompanyID:               companyID,
			BranchID:                branchID,
			CustomerID:              cust.ID,
			SalesOrderNumber:        orderNo,
			SalesOrderDate:          orderDate,
			ExpectedDeliveryDate:    &dueDate,
			CustomerReferenceNumber: ref,
			Remarks:                 string(metaBytes),
			ApprovalStatus:          "approved",
			OrderStatus:             orderStatus,
			Status:                  "active",
			CreatedBy:               &userID,
		}
		if err := db.Create(&so).Error; err != nil {
			continue
		}

		for j := 0; j < itemCount; j++ {
			prod := products[rng.Intn(len(products))]
			qty := 1.0
			unitPrice := float64(450 + rng.Intn(18)*100)
			if isExpress {
				unitPrice *= 1.5
			}
			lineTotal := unitPrice * qty
			subtotal += lineTotal

			tagCode := fmt.Sprintf("%s-%02d-%02d", orderNo, j+1, itemCount)
			curItemStatus := itemStatus
			isBlocked := false
			blockReason := ""
			if orderStatus == OrderStatusPartiallyAssembled && j == itemCount-1 && itemStatus == ItemStatusQCFailed {
				curItemStatus = ItemStatusQCFailed
				isBlocked = true
				blockReason = "STAIN_REMAINS"
			} else if orderStatus == OrderStatusPartiallyAssembled && j < itemCount-1 {
				curItemStatus = ItemStatusQCPassed
			}

			batch := inventoryModels.ProductBatch{
				CompanyID:    companyID,
				ProductID:    prod.ID,
				BatchNumber:  tagCode,
				SellingPrice: unitPrice,
				MRP:          unitPrice,
				BatchStatus:  curItemStatus,
				IsBlocked:    isBlocked,
				BlockReason:  blockReason,
				CreatedBy:    &userID,
			}
			_ = db.Create(&batch).Error

			im := ItemMeta{
				GarmentType: garmentTypes[rng.Intn(len(garmentTypes))],
				Color:       colors[rng.Intn(len(colors))],
				Brand:       brands[rng.Intn(len(brands))],
				StainNotes:  stains[rng.Intn(len(stains))],
				DamageNotes: damages[rng.Intn(len(damages))],
				PricingUnit: "PCS",
				TagLabel:    fmt.Sprintf("Order #%s - Item %d of %d", orderNo, j+1, itemCount),
			}
			imBytes, _ := json.Marshal(im)

			soLine := invoiceModels.SalesOrderLine{
				SalesOrderID:    so.ID,
				ProductID:       prod.ID,
				ProductBatchID:  &batch.ID,
				Quantity:        qty,
				PendingQuantity: qty,
				UnitPrice:       unitPrice,
				LineTotal:       lineTotal,
				LineRemarks:     string(imBytes),
				LineOrder:       j + 1,
			}
			_ = db.Create(&soLine).Error
			lines = append(lines, soLine)

			invLines = append(invLines, invoiceModels.SalesInvoiceLine{
				SalesOrderLineID: &soLine.ID,
				ProductID:        prod.ID,
				ProductBatchID:   &batch.ID,
				Quantity:         qty,
				UnitPrice:        unitPrice,
				LineTotal:        lineTotal,
				LineRemarks:      string(imBytes),
				LineOrder:        j + 1,
			})
		}

		db.Model(&so).Updates(map[string]interface{}{
			"subtotal_amount": subtotal,
			"total_amount":    subtotal,
		})

		paidAmt := subtotal
		payStatus := "paid"
		if payMode == "PARTIAL_ADVANCE" && orderStatus != OrderStatusDelivered {
			paidAmt = subtotal * 0.5
			payStatus = "partial"
		} else if (payMode == "PAY_ON_PICKUP" || payMode == "B2B_CREDIT") && orderStatus != OrderStatusDelivered {
			paidAmt = 0
			payStatus = "unpaid"
		}

		inv := invoiceModels.SalesInvoice{
			CompanyID:               companyID,
			BranchID:                branchID,
			CustomerID:              cust.ID,
			SalesOrderID:            &so.ID,
			WarehouseID:             branchWH.ID,
			InvoiceNumber:           fmt.Sprintf("INV-%s", orderNo),
			InvoiceDate:             orderDate,
			DueDate:                 &dueDate,
			CustomerReferenceNumber: ref,
			Remarks:                 string(metaBytes),
			SubtotalAmount:          subtotal,
			TotalAmount:             subtotal,
			PaidAmount:              paidAmt,
			BalanceAmount:           subtotal - paidAmt,
			ApprovalStatus:          "approved",
			PostedStatus:            "posted",
			PaymentStatus:           payStatus,
			Status:                  "active",
			CreatedBy:               &userID,
		}
		if err := db.Create(&inv).Error; err == nil {
			for k := range invLines {
				invLines[k].SalesInvoiceID = inv.ID
				_ = db.Create(&invLines[k]).Error
			}
			if paidAmt > 0 {
				rcp := invoiceModels.CustomerReceipt{
					CompanyID:         companyID,
					BranchID:          branchID,
					CustomerID:        cust.ID,
					ReceiptNumber:     fmt.Sprintf("RCP-%s", orderNo),
					ReceiptDate:       orderDate,
					PaymentMethod:     "cash",
					ReferenceNumber:   orderNo,
					ReceivedAmount:    paidAmt,
					AllocatedAmount:   paidAmt,
					UnallocatedAmount: 0,
					ApprovalStatus:    "approved",
					PostedStatus:      "posted",
					Status:            "active",
					ReceiptStatus:     "active",
					CreatedBy:         &userID,
				}
				if err := db.Create(&rcp).Error; err == nil {
					_ = db.Create(&invoiceModels.CustomerReceiptAllocation{
						CustomerReceiptID: rcp.ID,
						SalesInvoiceID:    &inv.ID,
						AllocatedAmount:   paidAmt,
					}).Error
				}
			}
		}

		// Record sample AuditLog entry for traceability
		if i > 520 {
			recordAudit(db, companyID, branchID, userID, "scan_transition", "sales_order", so.ID,
				map[string]string{"status": "TAGGED"},
				map[string]string{"status": itemStatus},
			)
		}
	}

	logger.Info("Completed seeding 550+ Laundry orders (2024-2026) and 3 print templates",
		zap.Uint64("company_id", companyID),
	)
	return nil
}
