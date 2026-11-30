package laundry

import (
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	inventoryModels "github.com/pixandco/erp-phrma/internal/inventory/models"
	invoiceModels "github.com/pixandco/erp-phrma/internal/invoicecenter/models"
	"gorm.io/gorm"
)

type laundryAuditRow struct {
	CompanyID    uint64          `gorm:"column:company_id"`
	BranchID     uint64          `gorm:"column:branch_id"`
	UserID       uint64          `gorm:"column:user_id"`
	SoftwareCode string          `gorm:"column:software_code"`
	Action       string          `gorm:"column:action"`
	EntityName   string          `gorm:"column:entity_name"`
	EntityID     uint64          `gorm:"column:entity_id"`
	OldValues    json.RawMessage `gorm:"column:old_values;type:json"`
	NewValues    json.RawMessage `gorm:"column:new_values;type:json"`
	IPAddress    string          `gorm:"column:ip_address"`
	UserAgent    string          `gorm:"column:user_agent"`
	CreatedAt    time.Time       `gorm:"column:created_at"`
}

func (laundryAuditRow) TableName() string {
	return "audit_logs"
}

type OrderMeta struct {
	PaymentMode  string `json:"payment_mode,omitempty"`
	Express      bool   `json:"express,omitempty"`
	AssemblySlot string `json:"assembly_slot,omitempty"`
	RackLocation string `json:"rack_location,omitempty"`
	Notes        string `json:"notes,omitempty"`
}

type ItemMeta struct {
	GarmentType string `json:"garment_type,omitempty"`
	Color       string `json:"color,omitempty"`
	Brand       string `json:"brand,omitempty"`
	DamageNotes string `json:"damage_notes,omitempty"`
	StainNotes  string `json:"stain_notes,omitempty"`
	PhotoURL    string `json:"photo_url,omitempty"`
	PricingUnit string `json:"pricing_unit,omitempty"`
	TagLabel    string `json:"tag_label,omitempty"`
}

type POSItemInput struct {
	ProductID   uint64  `json:"product_id" binding:"required"`
	Quantity    float64 `json:"quantity" binding:"required,gt=0"`
	UnitPrice   float64 `json:"unit_price"`
	GarmentType string  `json:"garment_type"`
	Color       string  `json:"color"`
	Brand       string  `json:"brand"`
	DamageNotes string  `json:"damage_notes"`
	StainNotes  string  `json:"stain_notes"`
	PhotoURL    string  `json:"photo_url"`
	PricingUnit string  `json:"pricing_unit"`
}

type CreatePOSOrderRequest struct {
	CustomerID    uint64         `json:"customer_id" binding:"required"`
	BranchID      uint64         `json:"branch_id"`
	WarehouseID   uint64         `json:"warehouse_id"`
	DueDate       string         `json:"due_date"`
	Express       bool           `json:"express"`
	PaymentMode   string         `json:"payment_mode"`   // PAID, PARTIAL_ADVANCE, PAY_ON_PICKUP, B2B_CREDIT
	PaymentMethod string         `json:"payment_method"` // cash, card, bank_transfer, qr
	AdvanceAmount float64        `json:"advance_amount"`
	Discount      float64        `json:"discount"`
	TaxRate       float64        `json:"tax_rate"`
	Notes         string         `json:"notes"`
	Items         []POSItemInput `json:"items" binding:"required,min=1"`
}

type ScanItemRequest struct {
	Barcode    string `json:"barcode" binding:"required"`
	ToStatus   string `json:"to_status" binding:"required"`
	Station    string `json:"station"`
	ReasonCode string `json:"reason_code"`
	Notes      string `json:"notes"`
}

type CreateManifestRequest struct {
	FromWarehouseID uint64   `json:"from_warehouse_id" binding:"required"`
	ToWarehouseID   uint64   `json:"to_warehouse_id" binding:"required"`
	OrderIDs        []uint64 `json:"order_ids" binding:"required,min=1"`
	DriverNotes     string   `json:"driver_notes"`
}

type AssignRackRequest struct {
	RackLocation string `json:"rack_location" binding:"required"`
	SendAlert    bool   `json:"send_alert"`
}

type PickupSettleRequest struct {
	PaymentMethod string  `json:"payment_method"`
	AmountPaid    float64 `json:"amount_paid"`
	Reference     string  `json:"reference"`
}

func recordAudit(tx *gorm.DB, companyID, branchID, userID uint64, action, entityType string, entityID uint64, oldVal, newVal interface{}) {
	oldBytes, _ := json.Marshal(oldVal)
	newBytes, _ := json.Marshal(newVal)
	_ = tx.Create(&laundryAuditRow{
		CompanyID:    companyID,
		BranchID:     branchID,
		UserID:       userID,
		SoftwareCode: "INVOICE_CENTER",
		Action:       action,
		EntityName:   entityType,
		EntityID:     entityID,
		OldValues:    oldBytes,
		NewValues:    newBytes,
		IPAddress:    "pos-terminal",
		UserAgent:    "erp-laundry-workflow",
		CreatedAt:    time.Now(),
	}).Error
}

func GetPOSCatalog(db *gorm.DB, companyID uint64) (map[string]interface{}, error) {
	var products []inventoryModels.Product
	if err := db.Preload("ProductCategory").Preload("BaseUnit").
		Where("company_id = ? AND status = ?", companyID, "active").
		Order("product_name ASC").Find(&products).Error; err != nil {
		return nil, err
	}

	// Fetch latest selling price per product from product_batches
	type priceRow struct {
		ProductID    uint64  `json:"product_id"`
		SellingPrice float64 `json:"selling_price"`
	}
	var prices []priceRow
	db.Model(&inventoryModels.ProductBatch{}).
		Select("product_id, MAX(selling_price) as selling_price").
		Where("company_id = ?", companyID).
		Group("product_id").Scan(&prices)
	priceMap := make(map[uint64]float64, len(prices))
	for _, p := range prices {
		priceMap[p.ProductID] = p.SellingPrice
	}

	type catalogItem struct {
		ID           uint64  `json:"id"`
		ProductCode  string  `json:"product_code"`
		ProductName  string  `json:"product_name"`
		ProductType  string  `json:"product_type"`
		CategoryName string  `json:"category_name"`
		UnitCode     string  `json:"unit_code"`
		UnitName     string  `json:"unit_name"`
		Price        float64 `json:"price"`
	}
	catalog := make([]catalogItem, 0, len(products))
	for _, p := range products {
		catName := "General"
		if p.ProductCategory != nil && p.ProductCategory.CategoryName != "" {
			catName = p.ProductCategory.CategoryName
		}
		unitCode := "PCS"
		unitName := "Piece"
		if p.BaseUnit != nil {
			if p.BaseUnit.UnitCode != "" {
				unitCode = p.BaseUnit.UnitCode
			}
			if p.BaseUnit.UnitName != "" {
				unitName = p.BaseUnit.UnitName
			}
		}
		price := priceMap[p.ID]
		if price <= 0 {
			price = 450.00
		}
		catalog = append(catalog, catalogItem{
			ID:           p.ID,
			ProductCode:  p.ProductCode,
			ProductName:  p.ProductName,
			ProductType:  p.ProductType,
			CategoryName: catName,
			UnitCode:     unitCode,
			UnitName:     unitName,
			Price:        price,
		})
	}

	var customers []invoiceModels.Customer
	db.Where("company_id = ? AND status = ?", companyID, "active").Order("customer_name ASC").Limit(200).Find(&customers)

	var warehouses []inventoryModels.Warehouse
	db.Where("company_id = ? AND status = ?", companyID, "active").Find(&warehouses)

	var locations []inventoryModels.WarehouseLocation
	db.Where("company_id = ? AND status = ?", companyID, "active").Find(&locations)

	return map[string]interface{}{
		"products":   catalog,
		"customers":  customers,
		"warehouses": warehouses,
		"locations":  locations,
	}, nil
}

func CreatePOSOrder(db *gorm.DB, companyID, branchID, userID uint64, req CreatePOSOrderRequest) (map[string]interface{}, error) {
	if req.BranchID > 0 {
		branchID = req.BranchID
	}
	warehouseID := req.WarehouseID
	if warehouseID == 0 {
		var wh inventoryModels.Warehouse
		if err := db.Where("company_id = ? AND branch_id = ?", companyID, branchID).First(&wh).Error; err != nil {
			db.Where("company_id = ?", companyID).First(&wh)
		}
		warehouseID = wh.ID
	}
	if warehouseID == 0 {
		return nil, errors.New("no active warehouse/branch found for company")
	}

	var dueDate time.Time
	if req.DueDate != "" {
		if parsed, err := time.Parse("2006-01-02", req.DueDate); err == nil {
			dueDate = parsed
		}
	}
	if dueDate.IsZero() {
		if req.Express {
			dueDate = time.Now()
		} else {
			dueDate = time.Now().AddDate(0, 0, 2)
		}
	}

	paymentMode := strings.ToUpper(strings.TrimSpace(req.PaymentMode))
	if paymentMode == "" {
		paymentMode = "PAY_ON_PICKUP"
	}

	orderNumber := fmt.Sprintf("ORD-%d", time.Now().UnixMilli()%10000000)
	meta := OrderMeta{
		PaymentMode: paymentMode,
		Express:     req.Express,
		Notes:       req.Notes,
	}
	metaBytes, _ := json.Marshal(meta)
	ref := "NORMAL"
	if req.Express {
		ref = "EXPRESS"
	}

	var subtotal float64
	multiplier := 1.0
	if req.Express {
		multiplier = 1.5
	}

	type preparedItem struct {
		input     POSItemInput
		unitPrice float64
		lineTotal float64
	}
	prepared := make([]preparedItem, 0, len(req.Items))
	for _, it := range req.Items {
		up := it.UnitPrice
		if up <= 0 {
			var b inventoryModels.ProductBatch
			if err := db.Where("company_id = ? AND product_id = ?", companyID, it.ProductID).Order("id DESC").First(&b).Error; err == nil && b.SellingPrice > 0 {
				up = b.SellingPrice
			} else {
				up = 500
			}
		}
		effectivePrice := up * multiplier
		lt := effectivePrice * it.Quantity
		subtotal += lt
		prepared = append(prepared, preparedItem{input: it, unitPrice: effectivePrice, lineTotal: lt})
	}

	taxAmount := (subtotal - req.Discount) * (req.TaxRate / 100.0)
	if taxAmount < 0 {
		taxAmount = 0
	}
	totalAmount := subtotal - req.Discount + taxAmount
	if totalAmount < 0 {
		totalAmount = 0
	}

	var createdOrder invoiceModels.SalesOrder
	var createdTags []map[string]interface{}

	err := db.Transaction(func(tx *gorm.DB) error {
		createdOrder = invoiceModels.SalesOrder{
			CompanyID:               companyID,
			BranchID:                branchID,
			CustomerID:              req.CustomerID,
			SalesOrderNumber:        orderNumber,
			SalesOrderDate:          time.Now(),
			ExpectedDeliveryDate:    &dueDate,
			CustomerReferenceNumber: ref,
			Remarks:                 string(metaBytes),
			SubtotalAmount:          subtotal,
			DiscountAmount:          req.Discount,
			TaxAmount:               taxAmount,
			TotalAmount:             totalAmount,
			ApprovalStatus:          "approved",
			OrderStatus:             OrderStatusReceived,
			Status:                  "active",
			CreatedBy:               &userID,
		}
		if err := tx.Create(&createdOrder).Error; err != nil {
			return err
		}

		totalItems := len(prepared)
		invLines := make([]invoiceModels.SalesInvoiceLine, 0, totalItems)

		for idx, p := range prepared {
			tagCode := fmt.Sprintf("%s-%02d-%02d", orderNumber, idx+1, totalItems)
			tagLabel := fmt.Sprintf("Order #%s - Item %d of %d", orderNumber, idx+1, totalItems)

			batch := inventoryModels.ProductBatch{
				CompanyID:    companyID,
				ProductID:    p.input.ProductID,
				BatchNumber:  tagCode,
				SellingPrice: p.unitPrice,
				MRP:          p.unitPrice,
				BatchStatus:  ItemStatusTagged,
				IsBlocked:    false,
				CreatedBy:    &userID,
			}
			if err := tx.Create(&batch).Error; err != nil {
				return err
			}

			_ = tx.Create(&inventoryModels.ProductBarcode{
				CompanyID:   companyID,
				ProductID:   p.input.ProductID,
				Barcode:     tagCode,
				BarcodeType: "garment_tag",
				Status:      "active",
				CreatedBy:   &userID,
			}).Error

			itemMeta := ItemMeta{
				GarmentType: p.input.GarmentType,
				Color:       p.input.Color,
				Brand:       p.input.Brand,
				DamageNotes: p.input.DamageNotes,
				StainNotes:  p.input.StainNotes,
				PhotoURL:    p.input.PhotoURL,
				PricingUnit: p.input.PricingUnit,
				TagLabel:    tagLabel,
			}
			itemMetaBytes, _ := json.Marshal(itemMeta)

			soLine := invoiceModels.SalesOrderLine{
				SalesOrderID:    createdOrder.ID,
				ProductID:       p.input.ProductID,
				ProductBatchID:  &batch.ID,
				Quantity:        p.input.Quantity,
				PendingQuantity: p.input.Quantity,
				UnitPrice:       p.unitPrice,
				LineTotal:       p.lineTotal,
				LineRemarks:     string(itemMetaBytes),
				LineOrder:       idx + 1,
			}
			if err := tx.Create(&soLine).Error; err != nil {
				return err
			}

			invLines = append(invLines, invoiceModels.SalesInvoiceLine{
				SalesOrderLineID: &soLine.ID,
				ProductID:        p.input.ProductID,
				ProductBatchID:   &batch.ID,
				Quantity:         p.input.Quantity,
				UnitPrice:        p.unitPrice,
				LineTotal:        p.lineTotal,
				LineRemarks:      string(itemMetaBytes),
				LineOrder:        idx + 1,
			})

			createdTags = append(createdTags, map[string]interface{}{
				"batch_id":    batch.ID,
				"barcode":     tagCode,
				"tag_label":   tagLabel,
				"status":      ItemStatusTagged,
				"unit_price":  p.unitPrice,
				"line_total":  p.lineTotal,
				"item_meta":   itemMeta,
			})

			recordAudit(tx, companyID, branchID, userID, "intake_tag", "order_item", batch.ID,
				map[string]string{"status": ""},
				map[string]interface{}{"status": ItemStatusTagged, "barcode": tagCode, "order_id": createdOrder.ID},
			)
		}

		// Create SalesInvoice for billing & settlement
		paidAmt := 0.0
		payStatus := "unpaid"
		if paymentMode == "PAID" {
			paidAmt = totalAmount
			payStatus = "paid"
		} else if paymentMode == "PARTIAL_ADVANCE" && req.AdvanceAmount > 0 {
			paidAmt = req.AdvanceAmount
			if paidAmt >= totalAmount {
				paidAmt = totalAmount
				payStatus = "paid"
			} else {
				payStatus = "partial"
			}
		}

		inv := invoiceModels.SalesInvoice{
			CompanyID:               companyID,
			BranchID:                branchID,
			CustomerID:              req.CustomerID,
			SalesOrderID:            &createdOrder.ID,
			WarehouseID:             warehouseID,
			InvoiceNumber:           fmt.Sprintf("INV-%s", strings.TrimPrefix(orderNumber, "ORD-")),
			InvoiceDate:             time.Now(),
			DueDate:                 &dueDate,
			CustomerReferenceNumber: ref,
			Remarks:                 string(metaBytes),
			SubtotalAmount:          subtotal,
			DiscountAmount:          req.Discount,
			TaxAmount:               taxAmount,
			TotalAmount:             totalAmount,
			PaidAmount:              paidAmt,
			BalanceAmount:           totalAmount - paidAmt,
			ApprovalStatus:          "approved",
			PostedStatus:            "posted",
			PaymentStatus:           payStatus,
			Status:                  "active",
			CreatedBy:               &userID,
		}
		if err := tx.Create(&inv).Error; err != nil {
			return err
		}
		for i := range invLines {
			invLines[i].SalesInvoiceID = inv.ID
			if err := tx.Create(&invLines[i]).Error; err != nil {
				return err
			}
		}

		if paidAmt > 0 {
			pm := req.PaymentMethod
			if pm == "" {
				pm = "cash"
			}
			rcp := invoiceModels.CustomerReceipt{
				CompanyID:         companyID,
				BranchID:          branchID,
				CustomerID:        req.CustomerID,
				ReceiptNumber:     fmt.Sprintf("RCP-%s", strings.TrimPrefix(orderNumber, "ORD-")),
				ReceiptDate:       time.Now(),
				PaymentMethod:     pm,
				ReferenceNumber:   orderNumber,
				ReceivedAmount:    paidAmt,
				AllocatedAmount:   paidAmt,
				UnallocatedAmount: 0,
				ApprovalStatus:    "approved",
				PostedStatus:      "posted",
				Status:            "active",
				ReceiptStatus:     "active",
				CreatedBy:         &userID,
			}
			if err := tx.Create(&rcp).Error; err != nil {
				return err
			}
			_ = tx.Create(&invoiceModels.CustomerReceiptAllocation{
				CustomerReceiptID: rcp.ID,
				SalesInvoiceID:    &inv.ID,
				AllocatedAmount:   paidAmt,
			}).Error
		}

		return nil
	})
	if err != nil {
		return nil, err
	}

	return map[string]interface{}{
		"order": createdOrder,
		"tags":  createdTags,
	}, nil
}

func ListOrders(db *gorm.DB, companyID uint64, statusFilter, search string, expressOnly bool) ([]map[string]interface{}, error) {
	q := db.Preload("Customer").Preload("Lines").
		Where("company_id = ?", companyID)
	if statusFilter != "" && statusFilter != "ALL" {
		q = q.Where("order_status = ?", statusFilter)
	}
	if expressOnly {
		q = q.Where("customer_reference_number = ?", "EXPRESS")
	}
	if search != "" {
		like := "%" + search + "%"
		q = q.Where("sales_order_number LIKE ? OR remarks LIKE ?", like, like)
	}

	var orders []invoiceModels.SalesOrder
	if err := q.Order("id DESC").Limit(150).Find(&orders).Error; err != nil {
		return nil, err
	}

	// Collect all batch IDs to load item statuses
	var batchIDs []uint64
	var orderIDs []uint64
	for _, o := range orders {
		orderIDs = append(orderIDs, o.ID)
		for _, l := range o.Lines {
			if l.ProductBatchID != nil {
				batchIDs = append(batchIDs, *l.ProductBatchID)
			}
		}
	}

	batchMap := make(map[uint64]inventoryModels.ProductBatch)
	if len(batchIDs) > 0 {
		var batches []inventoryModels.ProductBatch
		db.Preload("Product").Where("id IN ?", batchIDs).Find(&batches)
		for _, b := range batches {
			batchMap[b.ID] = b
		}
	}

	invMap := make(map[uint64]invoiceModels.SalesInvoice)
	if len(orderIDs) > 0 {
		var invs []invoiceModels.SalesInvoice
		db.Where("sales_order_id IN ?", orderIDs).Find(&invs)
		for _, inv := range invs {
			if inv.SalesOrderID != nil {
				invMap[*inv.SalesOrderID] = inv
			}
		}
	}

	result := make([]map[string]interface{}, 0, len(orders))
	for _, o := range orders {
		var meta OrderMeta
		_ = json.Unmarshal([]byte(o.Remarks), &meta)

		items := make([]map[string]interface{}, 0, len(o.Lines))
		qcPassedCount := 0
		for _, l := range o.Lines {
			var im ItemMeta
			_ = json.Unmarshal([]byte(l.LineRemarks), &im)
			var batch inventoryModels.ProductBatch
			if l.ProductBatchID != nil {
				batch = batchMap[*l.ProductBatchID]
			}
			if batch.BatchStatus == ItemStatusQCPassed || batch.BatchStatus == ItemStatusPacked || batch.BatchStatus == ItemStatusRackedAtBranch || batch.BatchStatus == ItemStatusDelivered {
				qcPassedCount++
			}
			productName := ""
			if batch.Product != nil {
				productName = batch.Product.ProductName
			}
			items = append(items, map[string]interface{}{
				"line_id":      l.ID,
				"batch_id":     batch.ID,
				"barcode":      batch.BatchNumber,
				"status":       batch.BatchStatus,
				"is_blocked":   batch.IsBlocked,
				"block_reason": batch.BlockReason,
				"product_name": productName,
				"quantity":     l.Quantity,
				"unit_price":   l.UnitPrice,
				"line_total":   l.LineTotal,
				"meta":         im,
			})
		}

		inv := invMap[o.ID]
		result = append(result, map[string]interface{}{
			"id":                o.ID,
			"order_number":      o.SalesOrderNumber,
			"order_date":        o.SalesOrderDate,
			"due_date":          o.ExpectedDeliveryDate,
			"order_status":      o.OrderStatus,
			"express":           o.CustomerReferenceNumber == "EXPRESS" || meta.Express,
			"meta":              meta,
			"customer":          o.Customer,
			"total_amount":      o.TotalAmount,
			"paid_amount":       inv.PaidAmount,
			"balance_amount":    inv.BalanceAmount,
			"payment_status":    inv.PaymentStatus,
			"item_count":        len(items),
			"qc_passed_count":   qcPassedCount,
			"items":             items,
		})
	}
	return result, nil
}

func ScanItem(db *gorm.DB, companyID, branchID, userID uint64, req ScanItemRequest) (map[string]interface{}, error) {
	var batch inventoryModels.ProductBatch
	if err := db.Where("company_id = ? AND batch_number = ?", companyID, strings.TrimSpace(req.Barcode)).First(&batch).Error; err != nil {
		return nil, fmt.Errorf("garment tag not found: %s", req.Barcode)
	}

	toStatus := strings.ToUpper(strings.TrimSpace(req.ToStatus))
	if err := ValidateItemTransition(batch.BatchStatus, toStatus, req.ReasonCode); err != nil {
		return nil, err
	}

	fromStatus := batch.BatchStatus
	err := db.Transaction(func(tx *gorm.DB) error {
		updates := map[string]interface{}{
			"batch_status": toStatus,
			"updated_by":   userID,
		}
		if toStatus == ItemStatusQCFailed || toStatus == ItemStatusDamaged || toStatus == ItemStatusLost {
			updates["is_blocked"] = true
			updates["block_reason"] = req.ReasonCode
		} else {
			updates["is_blocked"] = false
			updates["block_reason"] = ""
		}

		if err := tx.Model(&batch).Updates(updates).Error; err != nil {
			return err
		}

		// Sync parent order status when items enter plant processing
		var line invoiceModels.SalesOrderLine
		if err := tx.Where("product_batch_id = ?", batch.ID).First(&line).Error; err == nil {
			if toStatus == ItemStatusAtPlant || toStatus == ItemStatusSorted {
				tx.Model(&invoiceModels.SalesOrder{}).
					Where("id = ? AND order_status IN ?", line.SalesOrderID, []string{OrderStatusReceived, OrderStatusInTransitToPlant}).
					Update("order_status", OrderStatusAtPlant)
			}
			if toStatus == ItemStatusQCPassed {
				// Check if all items are QC_PASSED or partially assembled
				var allLines []invoiceModels.SalesOrderLine
				tx.Where("sales_order_id = ?", line.SalesOrderID).Find(&allLines)
				var bIDs []uint64
				for _, al := range allLines {
					if al.ProductBatchID != nil {
						bIDs = append(bIDs, *al.ProductBatchID)
					}
				}
				var batches []inventoryModels.ProductBatch
				tx.Where("id IN ?", bIDs).Find(&batches)
				statuses := make([]string, 0, len(batches))
				for _, b := range batches {
					if b.ID == batch.ID {
						statuses = append(statuses, toStatus)
					} else {
						statuses = append(statuses, b.BatchStatus)
					}
				}
				if err := ValidateOrderPackGate(statuses); err != nil {
					tx.Model(&invoiceModels.SalesOrder{}).
						Where("id = ? AND order_status NOT IN ?", line.SalesOrderID, []string{OrderStatusPacked, OrderStatusReadyForPickup, OrderStatusDelivered}).
						Update("order_status", OrderStatusPartiallyAssembled)
				}
			}
		}

		recordAudit(tx, companyID, branchID, userID, "scan_transition", "order_item", batch.ID,
			map[string]string{"from_status": fromStatus},
			map[string]string{"to_status": toStatus, "station": req.Station, "reason_code": req.ReasonCode, "notes": req.Notes, "barcode": batch.BatchNumber},
		)
		return nil
	})
	if err != nil {
		return nil, err
	}

	batch.BatchStatus = toStatus
	return map[string]interface{}{
		"barcode":     batch.BatchNumber,
		"from_status": fromStatus,
		"to_status":   toStatus,
		"station":     req.Station,
		"batch":       batch,
	}, nil
}

func PackOrder(db *gorm.DB, companyID, branchID, userID, orderID uint64, assemblySlot string) (map[string]interface{}, error) {
	var order invoiceModels.SalesOrder
	if err := db.Preload("Lines").Where("company_id = ? AND id = ?", companyID, orderID).First(&order).Error; err != nil {
		return nil, errors.New("order not found")
	}

	var bIDs []uint64
	for _, l := range order.Lines {
		if l.ProductBatchID != nil {
			bIDs = append(bIDs, *l.ProductBatchID)
		}
	}
	var batches []inventoryModels.ProductBatch
	if len(bIDs) > 0 {
		db.Where("id IN ?", bIDs).Find(&batches)
	}

	statuses := make([]string, 0, len(batches))
	for _, b := range batches {
		statuses = append(statuses, b.BatchStatus)
	}

	if err := ValidateOrderPackGate(statuses); err != nil {
		return nil, err
	}

	var meta OrderMeta
	_ = json.Unmarshal([]byte(order.Remarks), &meta)
	if assemblySlot != "" {
		meta.AssemblySlot = assemblySlot
	}
	metaBytes, _ := json.Marshal(meta)

	err := db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&order).Updates(map[string]interface{}{
			"order_status": OrderStatusPacked,
			"remarks":      string(metaBytes),
			"updated_by":   userID,
		}).Error; err != nil {
			return err
		}
		if len(bIDs) > 0 {
			if err := tx.Model(&inventoryModels.ProductBatch{}).
				Where("id IN ?", bIDs).
				Update("batch_status", ItemStatusPacked).Error; err != nil {
				return err
			}
		}
		recordAudit(tx, companyID, branchID, userID, "pack_order", "sales_order", order.ID,
			map[string]string{"order_status": order.OrderStatus},
			map[string]string{"order_status": OrderStatusPacked, "assembly_slot": meta.AssemblySlot},
		)
		return nil
	})
	if err != nil {
		return nil, err
	}

	return map[string]interface{}{
		"order_id":      order.ID,
		"order_number":  order.SalesOrderNumber,
		"order_status":  OrderStatusPacked,
		"assembly_slot": meta.AssemblySlot,
	}, nil
}

func AssignRack(db *gorm.DB, companyID, branchID, userID, orderID uint64, req AssignRackRequest) (map[string]interface{}, error) {
	var order invoiceModels.SalesOrder
	if err := db.Preload("Customer").Preload("Lines").Where("company_id = ? AND id = ?", companyID, orderID).First(&order).Error; err != nil {
		return nil, errors.New("order not found")
	}

	var bIDs []uint64
	for _, l := range order.Lines {
		if l.ProductBatchID != nil {
			bIDs = append(bIDs, *l.ProductBatchID)
		}
	}
	var batches []inventoryModels.ProductBatch
	if len(bIDs) > 0 {
		db.Where("id IN ?", bIDs).Find(&batches)
	}
	statuses := make([]string, 0, len(batches))
	for _, b := range batches {
		statuses = append(statuses, b.BatchStatus)
	}
	if err := ValidateOrderPackGate(statuses); err != nil {
		return nil, err
	}

	var meta OrderMeta
	_ = json.Unmarshal([]byte(order.Remarks), &meta)
	meta.RackLocation = req.RackLocation
	metaBytes, _ := json.Marshal(meta)

	err := db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&order).Updates(map[string]interface{}{
			"order_status": OrderStatusReadyForPickup,
			"remarks":      string(metaBytes),
			"updated_by":   userID,
		}).Error; err != nil {
			return err
		}
		if len(bIDs) > 0 {
			tx.Model(&inventoryModels.ProductBatch{}).Where("id IN ?", bIDs).Update("batch_status", ItemStatusRackedAtBranch)
		}
		recordAudit(tx, companyID, branchID, userID, "assign_rack_notify", "sales_order", order.ID,
			map[string]string{"order_status": order.OrderStatus},
			map[string]interface{}{
				"order_status":  OrderStatusReadyForPickup,
				"rack_location": req.RackLocation,
				"alert_sent":    req.SendAlert,
				"customer":      order.Customer.CustomerName,
			},
		)
		return nil
	})
	if err != nil {
		return nil, err
	}

	return map[string]interface{}{
		"order_id":      order.ID,
		"order_number":  order.SalesOrderNumber,
		"order_status":  OrderStatusReadyForPickup,
		"rack_location": req.RackLocation,
		"alert_sent":    true,
	}, nil
}

func PickupAndSettle(db *gorm.DB, companyID, branchID, userID, orderID uint64, req PickupSettleRequest) (map[string]interface{}, error) {
	var order invoiceModels.SalesOrder
	if err := db.Preload("Lines").Where("company_id = ? AND id = ?", companyID, orderID).First(&order).Error; err != nil {
		return nil, errors.New("order not found")
	}

	var inv invoiceModels.SalesInvoice
	db.Where("company_id = ? AND sales_order_id = ?", companyID, order.ID).First(&inv)

	err := db.Transaction(func(tx *gorm.DB) error {
		if req.AmountPaid > 0 && inv.ID > 0 {
			pm := req.PaymentMethod
			if pm == "" {
				pm = "cash"
			}
			rcp := invoiceModels.CustomerReceipt{
				CompanyID:         companyID,
				BranchID:          branchID,
				CustomerID:        order.CustomerID,
				ReceiptNumber:     fmt.Sprintf("RCP-PK-%d", time.Now().UnixMilli()%10000000),
				ReceiptDate:       time.Now(),
				PaymentMethod:     pm,
				ReferenceNumber:   req.Reference,
				ReceivedAmount:    req.AmountPaid,
				AllocatedAmount:   req.AmountPaid,
				UnallocatedAmount: 0,
				ApprovalStatus:    "approved",
				PostedStatus:      "posted",
				Status:            "active",
				ReceiptStatus:     "active",
				CreatedBy:         &userID,
			}
			if err := tx.Create(&rcp).Error; err != nil {
				return err
			}
			_ = tx.Create(&invoiceModels.CustomerReceiptAllocation{
				CustomerReceiptID: rcp.ID,
				SalesInvoiceID:    &inv.ID,
				AllocatedAmount:   req.AmountPaid,
			}).Error

			newPaid := inv.PaidAmount + req.AmountPaid
			newBal := inv.TotalAmount - newPaid
			if newBal < 0 {
				newBal = 0
			}
			pStatus := "partial"
			if newBal <= 0.01 {
				pStatus = "paid"
			}
			tx.Model(&inv).Updates(map[string]interface{}{
				"paid_amount":    newPaid,
				"balance_amount": newBal,
				"payment_status": pStatus,
			})
		}

		now := time.Now()
		tx.Model(&order).Updates(map[string]interface{}{
			"order_status": OrderStatusDelivered,
			"closed_by":    userID,
			"closed_at":    &now,
		})

		var bIDs []uint64
		for _, l := range order.Lines {
			if l.ProductBatchID != nil {
				bIDs = append(bIDs, *l.ProductBatchID)
			}
		}
		if len(bIDs) > 0 {
			tx.Model(&inventoryModels.ProductBatch{}).Where("id IN ?", bIDs).Update("batch_status", ItemStatusDelivered)
		}

		recordAudit(tx, companyID, branchID, userID, "pickup_deliver", "sales_order", order.ID,
			map[string]string{"order_status": order.OrderStatus},
			map[string]interface{}{"order_status": OrderStatusDelivered, "amount_paid": req.AmountPaid},
		)
		return nil
	})
	if err != nil {
		return nil, err
	}

	return map[string]interface{}{
		"order_id":     order.ID,
		"order_status": OrderStatusDelivered,
	}, nil
}

func CreateManifest(db *gorm.DB, companyID, branchID, userID uint64, req CreateManifestRequest) (map[string]interface{}, error) {
	var orders []invoiceModels.SalesOrder
	if err := db.Preload("Lines").Where("company_id = ? AND id IN ?", companyID, req.OrderIDs).Find(&orders).Error; err != nil || len(orders) == 0 {
		return nil, errors.New("no matching orders found for manifest")
	}

	transferNo := fmt.Sprintf("MNF-%d", time.Now().UnixMilli()%10000000)
	var transfer inventoryModels.StockTransfer

	err := db.Transaction(func(tx *gorm.DB) error {
		transfer = inventoryModels.StockTransfer{
			CompanyID:       companyID,
			BranchID:        branchID,
			FromWarehouseID: req.FromWarehouseID,
			ToWarehouseID:   req.ToWarehouseID,
			TransferNumber:  transferNo,
			TransferDate:    time.Now(),
			ReferenceNumber: fmt.Sprintf("%d orders", len(orders)),
			Remarks:         req.DriverNotes,
			ApprovalStatus:  "approved",
			PostedStatus:    "unposted", // unposted = IN_TRANSIT
			Status:          "active",
			CreatedBy:       userID,
		}
		if err := tx.Create(&transfer).Error; err != nil {
			return err
		}

		lineOrder := 1
		var totalQty float64
		for _, o := range orders {
			tx.Model(&o).Update("order_status", OrderStatusInTransitToPlant)
			for _, l := range o.Lines {
				totalQty += l.Quantity
				_ = tx.Create(&inventoryModels.StockTransferLine{
					StockTransferID: transfer.ID,
					ProductID:       l.ProductID,
					ProductBatchID:  l.ProductBatchID,
					Quantity:        l.Quantity,
					UnitCost:        l.UnitPrice,
					TotalCost:       l.LineTotal,
					LineRemarks:     o.SalesOrderNumber,
					LineOrder:       lineOrder,
				}).Error
				lineOrder++
				if l.ProductBatchID != nil {
					tx.Model(&inventoryModels.ProductBatch{}).Where("id = ?", *l.ProductBatchID).Update("batch_status", ItemStatusInTransitToPlant)
				}
			}
		}
		tx.Model(&transfer).Update("total_quantity", totalQty)
		return nil
	})
	if err != nil {
		return nil, err
	}

	return map[string]interface{}{"manifest": transfer}, nil
}

func ReceiveManifest(db *gorm.DB, companyID, branchID, userID, transferID uint64) (map[string]interface{}, error) {
	var transfer inventoryModels.StockTransfer
	if err := db.Preload("Lines").Where("company_id = ? AND id = ?", companyID, transferID).First(&transfer).Error; err != nil {
		return nil, errors.New("manifest not found")
	}

	err := db.Transaction(func(tx *gorm.DB) error {
		now := time.Now()
		tx.Model(&transfer).Updates(map[string]interface{}{
			"posted_status": "posted",
			"posted_by":     userID,
			"posted_at":     &now,
		})

		var bIDs []uint64
		orderNos := make(map[string]bool)
		for _, l := range transfer.Lines {
			if l.ProductBatchID != nil {
				bIDs = append(bIDs, *l.ProductBatchID)
			}
			if l.LineRemarks != "" {
				orderNos[l.LineRemarks] = true
			}
		}
		if len(bIDs) > 0 {
			tx.Model(&inventoryModels.ProductBatch{}).Where("id IN ?", bIDs).Update("batch_status", ItemStatusAtPlant)
		}
		for ordNo := range orderNos {
			tx.Model(&invoiceModels.SalesOrder{}).Where("company_id = ? AND sales_order_number = ?", companyID, ordNo).Update("order_status", OrderStatusAtPlant)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return map[string]interface{}{"manifest_id": transfer.ID, "status": "AT_PLANT"}, nil
}

func ListManifests(db *gorm.DB, companyID uint64) ([]inventoryModels.StockTransfer, error) {
	var manifests []inventoryModels.StockTransfer
	err := db.Preload("FromWarehouse").Preload("ToWarehouse").Preload("Lines").
		Where("company_id = ?", companyID).Order("id DESC").Limit(50).Find(&manifests).Error
	return manifests, err
}

func GetUnclaimedAging(db *gorm.DB, companyID uint64) (map[string]interface{}, error) {
	var orders []invoiceModels.SalesOrder
	db.Preload("Customer").
		Where("company_id = ? AND order_status IN ?", companyID, []string{OrderStatusReadyForPickup, OrderStatusRackedAtBranch, OrderStatusPacked}).
		Order("sales_order_date ASC").Find(&orders)

	now := time.Now()
	bucket30 := make([]map[string]interface{}, 0)
	bucket60 := make([]map[string]interface{}, 0)
	bucket90 := make([]map[string]interface{}, 0)

	for _, o := range orders {
		days := int(now.Sub(o.SalesOrderDate).Hours() / 24)
		var meta OrderMeta
		_ = json.Unmarshal([]byte(o.Remarks), &meta)
		row := map[string]interface{}{
			"id":            o.ID,
			"order_number":  o.SalesOrderNumber,
			"order_date":    o.SalesOrderDate,
			"days_unclaimed": days,
			"rack_location": meta.RackLocation,
			"customer":      o.Customer,
			"total_amount":  o.TotalAmount,
			"order_status":  o.OrderStatus,
		}
		switch {
		case days >= 90:
			bucket90 = append(bucket90, row)
		case days >= 60:
			bucket60 = append(bucket60, row)
		case days >= 30:
			bucket30 = append(bucket30, row)
		}
	}

	return map[string]interface{}{
		"days_30_plus": bucket30,
		"days_60_plus": bucket60,
		"days_90_plus": bucket90,
	}, nil
}

func ListRacks(db *gorm.DB, companyID uint64) ([]map[string]interface{}, error) {
	var locs []inventoryModels.WarehouseLocation
	if err := db.Where("company_id = ? AND status = ? AND (location_code LIKE 'RACK%' OR (rack <> '' AND rack <> 'STN' AND rack <> 'ASM'))", companyID, "active").
		Order("location_code ASC").Find(&locs).Error; err != nil {
		return nil, err
	}

	// Find currently occupied racks from active READY_FOR_PICKUP / RACKED_AT_BRANCH orders
	var activeOrders []invoiceModels.SalesOrder
	db.Where("company_id = ? AND order_status IN ?", companyID, []string{OrderStatusReadyForPickup, OrderStatusRackedAtBranch}).
		Find(&activeOrders)

	occupiedBy := make(map[string]string)
	for _, o := range activeOrders {
		var meta OrderMeta
		if err := json.Unmarshal([]byte(o.Remarks), &meta); err == nil && meta.RackLocation != "" {
			occupiedBy[strings.ToLower(strings.TrimSpace(meta.RackLocation))] = o.SalesOrderNumber
		}
	}

	result := make([]map[string]interface{}, 0, len(locs))
	for _, l := range locs {
		occOrder := occupiedBy[strings.ToLower(strings.TrimSpace(l.LocationCode))]
		if occOrder == "" {
			occOrder = occupiedBy[strings.ToLower(strings.TrimSpace(l.LocationName))]
		}
		result = append(result, map[string]interface{}{
			"id":            l.ID,
			"location_code": l.LocationCode,
			"location_name": l.LocationName,
			"rack":          l.Rack,
			"shelf":         l.Shelf,
			"bin":           l.Bin,
			"is_free":       occOrder == "",
			"occupied_by":   occOrder,
		})
	}
	return result, nil
}
