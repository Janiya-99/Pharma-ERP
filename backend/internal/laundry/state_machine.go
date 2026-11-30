package laundry

import (
	"errors"
	"fmt"
	"strings"
)

// Order-level statuses (stored in sales_orders.order_status, varchar(30))
const (
	OrderStatusReceived           = "RECEIVED"
	OrderStatusInTransitToPlant   = "IN_TRANSIT_TO_PLANT"
	OrderStatusAtPlant            = "AT_PLANT"
	OrderStatusPartiallyAssembled = "PARTIALLY_ASSEMBLED"
	OrderStatusPacked             = "PACKED"
	OrderStatusInTransitToBranch  = "IN_TRANSIT_TO_BRANCH"
	OrderStatusRackedAtBranch     = "RACKED_AT_BRANCH"
	OrderStatusReadyForPickup     = "READY_FOR_PICKUP"
	OrderStatusDelivered          = "DELIVERED"
	OrderStatusCancelled          = "CANCELLED"
)

// Garment Item-level statuses (stored in product_batches.batch_status, varchar(30))
const (
	ItemStatusTagged             = "TAGGED"
	ItemStatusInTransitToPlant   = "IN_TRANSIT_TO_PLANT"
	ItemStatusAtPlant            = "AT_PLANT"
	ItemStatusSorted             = "SORTED"
	ItemStatusPreSpotting        = "PRE_SPOTTING"
	ItemStatusWashing            = "WASHING"
	ItemStatusDryCleaning        = "DRY_CLEANING"
	ItemStatusDrying             = "DRYING"
	ItemStatusFinishing          = "FINISHING"
	ItemStatusFinished           = "FINISHED"
	ItemStatusQCPassed           = "QC_PASSED"
	ItemStatusQCFailed           = "QC_FAILED"
	ItemStatusPacked             = "PACKED"
	ItemStatusInTransitToBranch  = "IN_TRANSIT_TO_BRANCH"
	ItemStatusRackedAtBranch     = "RACKED_AT_BRANCH"
	ItemStatusDelivered          = "DELIVERED"
	ItemStatusDamaged            = "DAMAGED"
	ItemStatusLost               = "LOST"
)

var allowedItemTransitions = map[string][]string{
	ItemStatusTagged:            {ItemStatusInTransitToPlant, ItemStatusSorted, ItemStatusPreSpotting, ItemStatusWashing, ItemStatusDryCleaning, ItemStatusDamaged, ItemStatusLost},
	ItemStatusInTransitToPlant:  {ItemStatusAtPlant, ItemStatusLost},
	ItemStatusAtPlant:           {ItemStatusSorted, ItemStatusPreSpotting, ItemStatusWashing, ItemStatusDryCleaning, ItemStatusDamaged, ItemStatusLost},
	ItemStatusSorted:            {ItemStatusPreSpotting, ItemStatusWashing, ItemStatusDryCleaning, ItemStatusFinishing, ItemStatusDamaged, ItemStatusLost},
	ItemStatusPreSpotting:       {ItemStatusWashing, ItemStatusDryCleaning, ItemStatusDrying, ItemStatusFinishing, ItemStatusDamaged, ItemStatusLost},
	ItemStatusWashing:           {ItemStatusDrying, ItemStatusFinishing, ItemStatusDamaged, ItemStatusLost},
	ItemStatusDryCleaning:       {ItemStatusDrying, ItemStatusFinishing, ItemStatusDamaged, ItemStatusLost},
	ItemStatusDrying:            {ItemStatusFinishing, ItemStatusQCPassed, ItemStatusDamaged, ItemStatusLost},
	ItemStatusFinishing:         {ItemStatusFinished, ItemStatusQCPassed, ItemStatusQCFailed, ItemStatusDamaged, ItemStatusLost},
	ItemStatusFinished:          {ItemStatusQCPassed, ItemStatusQCFailed, ItemStatusDamaged, ItemStatusLost},
	ItemStatusQCPassed:          {ItemStatusPacked, ItemStatusInTransitToBranch, ItemStatusRackedAtBranch, ItemStatusDelivered},
	ItemStatusQCFailed:          {ItemStatusPreSpotting, ItemStatusFinishing, ItemStatusDamaged, ItemStatusLost},
	ItemStatusPacked:            {ItemStatusInTransitToBranch, ItemStatusRackedAtBranch, ItemStatusDelivered, ItemStatusLost},
	ItemStatusInTransitToBranch: {ItemStatusRackedAtBranch, ItemStatusDelivered, ItemStatusLost},
	ItemStatusRackedAtBranch:    {ItemStatusDelivered, ItemStatusLost},
	ItemStatusDamaged:           {ItemStatusPreSpotting, ItemStatusFinishing, ItemStatusQCPassed, ItemStatusDelivered},
	ItemStatusLost:              {},
	ItemStatusDelivered:         {},
}

// ValidateItemTransition enforces the garment-level state machine rules.
func ValidateItemTransition(fromStatus, toStatus, reasonCode string) error {
	from := strings.ToUpper(strings.TrimSpace(fromStatus))
	to := strings.ToUpper(strings.TrimSpace(toStatus))
	if from == "" {
		from = ItemStatusTagged
	}
	if from == to {
		return nil
	}

	allowed, ok := allowedItemTransitions[from]
	if !ok {
		return fmt.Errorf("unknown current item status: %s", from)
	}

	isAllowed := false
	for _, candidate := range allowed {
		if candidate == to {
			isAllowed = true
			break
		}
	}
	if !isAllowed {
		return fmt.Errorf("invalid state transition from %s to %s", from, to)
	}

	// QC rejection or rework/damage/loss requires a reason code
	if to == ItemStatusQCFailed || to == ItemStatusDamaged || to == ItemStatusLost {
		if strings.TrimSpace(reasonCode) == "" {
			return fmt.Errorf("reason_code is required when transitioning to %s", to)
		}
	}
	if from == ItemStatusQCFailed && (to == ItemStatusPreSpotting || to == ItemStatusFinishing) {
		if strings.TrimSpace(reasonCode) == "" {
			return errors.New("reason_code is required when routing QC_FAILED item back to rework")
		}
	}

	return nil
}

// ValidateOrderPackGate enforces Critical Business Rule #1:
// Prevent marking an order PACKED or READY_FOR_PICKUP if any child item is not QC_PASSED (or already PACKED).
func ValidateOrderPackGate(itemStatuses []string) error {
	if len(itemStatuses) == 0 {
		return errors.New("order has no garment items to pack")
	}
	var incomplete []string
	for idx, st := range itemStatuses {
		upper := strings.ToUpper(strings.TrimSpace(st))
		if upper != ItemStatusQCPassed && upper != ItemStatusPacked && upper != ItemStatusRackedAtBranch && upper != ItemStatusDelivered {
			incomplete = append(incomplete, fmt.Sprintf("item#%d(%s)", idx+1, upper))
		}
	}
	if len(incomplete) > 0 {
		return fmt.Errorf("strict assembly gate blocked: %d item(s) not QC_PASSED (%s)", len(incomplete), strings.Join(incomplete, ", "))
	}
	return nil
}

