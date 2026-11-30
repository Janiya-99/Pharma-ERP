package laundry

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func getCtx(c *gin.Context) (*gorm.DB, uint64, uint64, uint64, bool) {
	dbVal, ok := c.Get("companyDB")
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "company database context missing"})
		return nil, 0, 0, 0, false
	}
	db, ok := dbVal.(*gorm.DB)
	if !ok || db == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "invalid company database"})
		return nil, 0, 0, 0, false
	}
	toUint64 := func(key string) uint64 {
		v, exists := c.Get(key)
		if !exists || v == nil {
			return 0
		}
		switch t := v.(type) {
		case uint64:
			return t
		case uint:
			return uint64(t)
		case int:
			return uint64(t)
		default:
			return 0
		}
	}
	return db, toUint64("company_id"), toUint64("branch_id"), toUint64("user_id"), true
}

func HandleGetPOSCatalog(c *gin.Context) {
	db, companyID, _, _, ok := getCtx(c)
	if !ok {
		return
	}
	data, err := GetPOSCatalog(db, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": data})
}

func HandleCreatePOSOrder(c *gin.Context) {
	db, companyID, branchID, userID, ok := getCtx(c)
	if !ok {
		return
	}
	var req CreatePOSOrderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	res, err := CreatePOSOrder(db, companyID, branchID, userID, req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"success": true, "data": res})
}

func HandleListOrders(c *gin.Context) {
	db, companyID, _, _, ok := getCtx(c)
	if !ok {
		return
	}
	status := c.Query("status")
	search := c.Query("search")
	expressOnly := c.Query("express") == "true"
	orders, err := ListOrders(db, companyID, status, search, expressOnly)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": orders})
}

func HandleScanItem(c *gin.Context) {
	db, companyID, branchID, userID, ok := getCtx(c)
	if !ok {
		return
	}
	var req ScanItemRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	res, err := ScanItem(db, companyID, branchID, userID, req)
	if err != nil {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": res})
}

func HandlePackOrder(c *gin.Context) {
	db, companyID, branchID, userID, ok := getCtx(c)
	if !ok {
		return
	}
	orderID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid order id"})
		return
	}
	var body struct {
		AssemblySlot string `json:"assembly_slot"`
	}
	_ = c.ShouldBindJSON(&body)
	res, err := PackOrder(db, companyID, branchID, userID, orderID, body.AssemblySlot)
	if err != nil {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": res})
}

func HandleAssignRack(c *gin.Context) {
	db, companyID, branchID, userID, ok := getCtx(c)
	if !ok {
		return
	}
	orderID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid order id"})
		return
	}
	var req AssignRackRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	res, err := AssignRack(db, companyID, branchID, userID, orderID, req)
	if err != nil {
		c.JSON(http.StatusUnprocessableEntity, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": res})
}

func HandlePickupSettle(c *gin.Context) {
	db, companyID, branchID, userID, ok := getCtx(c)
	if !ok {
		return
	}
	orderID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid order id"})
		return
	}
	var req PickupSettleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	res, err := PickupAndSettle(db, companyID, branchID, userID, orderID, req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": res})
}

func HandleListManifests(c *gin.Context) {
	db, companyID, _, _, ok := getCtx(c)
	if !ok {
		return
	}
	manifests, err := ListManifests(db, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": manifests})
}

func HandleCreateManifest(c *gin.Context) {
	db, companyID, branchID, userID, ok := getCtx(c)
	if !ok {
		return
	}
	var req CreateManifestRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	res, err := CreateManifest(db, companyID, branchID, userID, req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"success": true, "data": res})
}

func HandleReceiveManifest(c *gin.Context) {
	db, companyID, branchID, userID, ok := getCtx(c)
	if !ok {
		return
	}
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid manifest id"})
		return
	}
	res, err := ReceiveManifest(db, companyID, branchID, userID, id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": res})
}

func HandleUnclaimedAging(c *gin.Context) {
	db, companyID, _, _, ok := getCtx(c)
	if !ok {
		return
	}
	res, err := GetUnclaimedAging(db, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": res})
}

func HandleListRacks(c *gin.Context) {
	db, companyID, _, _, ok := getCtx(c)
	if !ok {
		return
	}
	racks, err := ListRacks(db, companyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": racks})
}

