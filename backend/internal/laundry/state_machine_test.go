package laundry

import "testing"

func TestValidateItemTransition(t *testing.T) {
	if err := ValidateItemTransition(ItemStatusTagged, ItemStatusSorted, ""); err != nil {
		t.Fatalf("expected TAGGED -> SORTED to succeed, got %v", err)
	}
	if err := ValidateItemTransition(ItemStatusTagged, ItemStatusInTransitToPlant, ""); err != nil {
		t.Fatalf("expected TAGGED -> IN_TRANSIT_TO_PLANT to succeed, got %v", err)
	}
	if err := ValidateItemTransition(ItemStatusTagged, ItemStatusDelivered, ""); err == nil {
		t.Fatal("expected TAGGED -> DELIVERED to be rejected")
	}
	if err := ValidateItemTransition(ItemStatusFinished, ItemStatusQCFailed, ""); err == nil {
		t.Fatal("expected FINISHED -> QC_FAILED without reason_code to be rejected")
	}
	if err := ValidateItemTransition(ItemStatusFinished, ItemStatusQCFailed, "STAIN_REMAINS"); err != nil {
		t.Fatalf("expected FINISHED -> QC_FAILED with reason_code to succeed, got %v", err)
	}
	if err := ValidateItemTransition(ItemStatusQCFailed, ItemStatusPreSpotting, "INK_SPOT"); err != nil {
		t.Fatalf("expected QC_FAILED -> PRE_SPOTTING with reason_code to succeed, got %v", err)
	}
}

func TestValidateOrderPackGate(t *testing.T) {
	if err := ValidateOrderPackGate([]string{ItemStatusQCPassed, ItemStatusQCPassed}); err != nil {
		t.Fatalf("expected all QC_PASSED to pass gate, got %v", err)
	}
	if err := ValidateOrderPackGate([]string{ItemStatusQCPassed, ItemStatusWashing}); err == nil {
		t.Fatal("expected WASHING item to block assembly gate")
	}
	if err := ValidateOrderPackGate([]string{ItemStatusQCPassed, ItemStatusQCFailed}); err == nil {
		t.Fatal("expected QC_FAILED item to block assembly gate")
	}
}

