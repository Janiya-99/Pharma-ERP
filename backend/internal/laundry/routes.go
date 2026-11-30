package laundry

import "github.com/gin-gonic/gin"

// SetupRoutes registers all Laundry & POS endpoints under /api/v1/laundry.
func SetupRoutes(rg *gin.RouterGroup) {
	rg.GET("/pos/catalog", HandleGetPOSCatalog)
	rg.POST("/pos/orders", HandleCreatePOSOrder)

	rg.GET("/orders", HandleListOrders)
	rg.POST("/scan", HandleScanItem)
	rg.POST("/orders/:id/pack", HandlePackOrder)
	rg.POST("/orders/:id/rack", HandleAssignRack)
	rg.POST("/orders/:id/pickup", HandlePickupSettle)

	rg.GET("/manifests", HandleListManifests)
	rg.POST("/manifests", HandleCreateManifest)
	rg.POST("/manifests/:id/receive", HandleReceiveManifest)

	rg.GET("/aging", HandleUnclaimedAging)
	rg.GET("/racks", HandleListRacks)
}

