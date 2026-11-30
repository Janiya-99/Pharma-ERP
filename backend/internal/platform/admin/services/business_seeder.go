package services

import (
	"fmt"
	"math/rand"
	"strings"
	"time"

	financeModels "github.com/pixandco/erp-phrma/internal/finance/models"
	inventoryModels "github.com/pixandco/erp-phrma/internal/inventory/models"
	invoiceModels "github.com/pixandco/erp-phrma/internal/invoicecenter/models"
	"github.com/pixandco/erp-phrma/internal/laundry"
	"go.uber.org/zap"
	"gorm.io/gorm"
)

type coaDef struct {
	Code           string
	Name           string
	Classification string
	NormalBalance  string
	IsCash         bool
	IsBank         bool
	IsControl      bool
}

type businessTemplate struct {
	Key            string
	WarehouseNames []string
	CategoryNames  []string
	ProductNames   []string
	CustomerNames  []string
	SupplierNames  []string
	CustomerType   string
	ProductType    string
	COAAccounts    []coaDef
	JournalMemos   []string
}

func normalizeBusinessKey(industry string) string {
	s := strings.ToLower(strings.TrimSpace(industry))
	switch {
	case strings.Contains(s, "laundry") || strings.Contains(s, "dry_clean") || strings.Contains(s, "dry clean") || strings.Contains(s, "wash"):
		return "laundry"
	case strings.Contains(s, "manufactur") || strings.Contains(s, "production"):
		return "manufacturing"
	case strings.Contains(s, "retail") || strings.Contains(s, "commerce"):
		return "retail_ecommerce"
	case strings.Contains(s, "service") || strings.Contains(s, "consult"):
		return "service_consulting"
	case strings.Contains(s, "construct") || strings.Contains(s, "engineer"):
		return "construction_engineering"
	case strings.Contains(s, "health") || strings.Contains(s, "hospital"):
		return "healthcare_hospitality"
	default:
		return "wholesale_distribution"
	}
}

func getBusinessTemplate(industry string) businessTemplate {
	key := normalizeBusinessKey(industry)
	switch key {
	case "laundry":
		return businessTemplate{
			Key:            "laundry",
			WarehouseNames: []string{"Central Processing Plant", "Colombo 03 Retail Counter", "Nugegoda Drop-off Branch"},
			CategoryNames:  []string{"Dry Cleaning", "Wash & Fold", "Steam Press", "Carpets & Curtains", "Detergents & Solvents"},
			ProductNames: []string{
				"Dry Clean - Men's 2pc Suit", "Dry Clean - Men's Shirt", "Dry Clean - Silk Saree",
				"Dry Clean - Blazer / Coat", "Dry Clean - Evening Gown", "Dry Clean - Winter Jacket",
				"Wash & Fold - Regular (Per KG)", "Wash & Fold - Bedding & Linen (Per KG)", "Wash & Iron - Casual Shirt",
				"Wash & Iron - Trousers / Denim", "Steam Press Only - Shirt", "Steam Press Only - Saree",
				"Steam Press Only - Trouser", "Carpet Deep Clean (Per Sq.Ft)", "Curtain Wash & Press (Per Sq.Ft)",
				"Comforter / Duvet King Wash", "Wedding Dress Preservation", "Leather & Suede Jacket Clean",
				"Sneaker / Shoe Deep Clean", "Soft Toy Sanitization", "Stain Removal Pre-Spot Treatment",
				"Express Same-Day Surcharge", "Eco-Solvent Hydrocarbon 20L", "Enzyme Laundry Detergent 25L",
				"Polybag & Hanger Pack (100s)",
			},
			CustomerNames: []string{
				"Cinnamon Grand Hotel (B2B)", "Galle Face Hotel (B2B)", "Kingsbury Corporate Suites (B2B)",
				"Nawaloka Hospital Linen (B2B)", "Lanka Hospitals Ward Care (B2B)", "Shangri-La Residences (B2B)",
				"Amaya Resorts & Spa (B2B)", "Jetwing City Colombo (B2B)", "Kasun Perera",
				"Dilani Jayawardena", "Rohan Wickramasinghe", "Nimali Fernando",
				"Tharindu Silva", "Ayesha De Mel", "Pradeep Kumara",
				"Sanduni Rajapaksha", "Nuwan Bandara", "Chathuri Gunawardena",
				"Malith Senanayake", "Hashini Karunaratne", "Dinuka Rathnayake",
				"Kavindi Wijesinghe", "Suresh Mendis", "Ishara Ranasinghe",
				"Ravindu Herath",
			},
			SupplierNames: []string{
				"Seitz Chemical Solutions", "Kreussler Textile Care", "Ecolab Commercial Laundry",
				"Diversey Industrial Detergents", "Electrolux Laundry Parts", "Girbau Plant Supplies",
				"Lanka Polybag & Packaging", "Ceylon Hanger & Tag Co", "HydroSolvent Distributors",
				"ProPress Steam Supplies", "Avery Dennison Tagging", "WashTech Boiler Chemicals",
				"Star Textile Stain Removers", "Metro Fleet Van Services", "Apex Water Softeners",
			},
			CustomerType: "retail",
			ProductType:  "laundry_service",
			COAAccounts: []coaDef{
				{"101001", "Counter Cash Float", "Cash and Cash Equivalents", "Debit", true, false, false},
				{"101002", "Laundry Merchant Bank", "Cash and Cash Equivalents", "Debit", false, true, false},
				{"121001", "Detergent & Packaging Store", "Inventory", "Debit", false, false, true},
				{"151001", "Plant Washers & Dryers", "Property Plant and Equipment", "Debit", false, false, false},
				{"201001", "Chemical Supplier Payables", "Trade Payables", "Credit", false, false, true},
				{"401001", "Dry Cleaning & Laundry Revenue", "Sales Revenue", "Credit", false, false, false},
				{"401002", "Express Surcharge Revenue", "Sales Revenue", "Credit", false, false, false},
				{"501001", "Solvent & Detergent Cost", "Cost of Goods Sold", "Debit", false, false, false},
				{"501002", "Plant Steam, Water & Power", "Operating Expenses", "Debit", false, false, false},
			},
			JournalMemos: []string{
				"Monthly eco-solvent & detergent replenishment",
				"Central plant boiler & steam press maintenance",
				"B2B hotel linen contract monthly settlement",
				"Retail branch pickup van fuel & route expense",
				"Customer garment damage claim adjustment",
			},
		}
	case "manufacturing":
		return businessTemplate{
			Key:            "manufacturing",
			WarehouseNames: []string{"Raw Material Store", "Assembly Line Bay A", "Finished Goods Warehouse"},
			CategoryNames:  []string{"Raw Materials", "Sub-Assemblies", "Finished Goods", "Packaging & Consumables"},
			ProductNames: []string{
				"Industrial Steel Sheet 2mm", "Precision Aluminum Housing", "Copper Winding Coil 50m",
				"CNC Machined Shaft", "High-Torque Servo Motor", "Control PCB Module v4",
				"Polymer Gasket Kit", "Hydraulic Valve Assembly", "Powder Coat Resin 25kg",
				"Heavy-Duty Bearing Set", "Stainless Fastener Pack", "Automated Conveyor Belt",
				"Thermal Sensor Unit", "Power Supply 48V 20A", "Anodized Frame Kit",
				"Finished Generator 10kVA", "Finished Compressor Unit", "Finished Pump Assembly",
				"Laser-Cut Enclosure", "Gearbox Sub-Assembly", "Quality Sealant 5L",
				"Welding Electrode Box", "Packaging Carton Heavy", "Safety Guard Panel",
				"Finished Control Cabinet",
			},
			CustomerNames: []string{
				"Apex Industrial Distributors", "Metro Plant Machinery Ltd", "Lanka Engineering Buyers",
				"Ceylon Hardware Syndicate", "Southern Factory Supplies", "NorthStar Equipment Co",
				"Prime Assembly Partners", "Eastern Heavy Industries", "Kandy Industrial Hub",
				"Galle Marine & Engineering", "Colombo Power Systems", "Delta Manufacturing Buyers",
				"Omega Industrial Mart", "Titan Machinery Corp", "Horizon Plant Solutions",
				"National Infrastructure Supply", "Pacific Trade & Plant", "Vertex Industrial Group",
				"Summit Hardware Wholesale", "Atlas Mechanical Traders", "United Factory Outlets",
				"Crest Industrial Partners", "Vanguard Engineering Supply", "Beacon Machinery Ltd",
				"Crown Industrial Distributors",
			},
			SupplierNames: []string{
				"Global Steel & Alloys", "Nippon Precision Motors", "TechBoard Electronics",
				"PolymerChem Industries", "EuroBearings Co", "Pacific Raw Metals",
				"Sinotech Components", "Lanka Packaging Works", "Precision Fasteners Ltd",
				"Alpha Hydraulic Parts", "Metro Chemical Resins", "Atlas Tooling Corp",
				"Prime Copper & Wire", "Kobe Automation Parts", "Star Industrial Coatings",
			},
			CustomerType: "distributor",
			ProductType:  "raw_material",
			COAAccounts: []coaDef{
				{"101001", "Factory Operating Cash", "Cash and Cash Equivalents", "Debit", true, false, false},
				{"101002", "Plant Payroll Bank", "Cash and Cash Equivalents", "Debit", false, true, false},
				{"121001", "Raw Materials Inventory", "Inventory", "Debit", false, false, true},
				{"121002", "Work-in-Progress (WIP)", "Inventory", "Debit", false, false, false},
				{"121003", "Finished Goods Inventory", "Inventory", "Debit", false, false, false},
				{"151001", "CNC & Assembly Machinery", "Property Plant and Equipment", "Debit", false, false, false},
				{"201001", "Raw Material Suppliers Payable", "Trade Payables", "Credit", false, false, true},
				{"401001", "Manufactured Goods Sales", "Sales Revenue", "Credit", false, false, false},
				{"501001", "Direct Raw Material Cost", "Cost of Goods Sold", "Debit", false, false, false},
				{"501002", "Direct Factory Labor", "Operating Expenses", "Debit", false, false, false},
				{"501003", "Factory Power & Overhead", "Operating Expenses", "Debit", false, false, false},
			},
			JournalMemos: []string{
				"Raw material issue to Assembly Line A",
				"WIP transfer to Finished Goods",
				"Monthly factory machine depreciation & overhead",
				"Direct production labor payroll allocation",
				"Quality control batch inspection expense",
			},
		}

	case "retail_ecommerce":
		return businessTemplate{
			Key:            "retail_ecommerce",
			WarehouseNames: []string{"Flagship Store Floor", "E-Commerce Fulfillment Hub", "City Mall Outlet"},
			CategoryNames:  []string{"Electronics & Gadgets", "Apparel & Lifestyle", "Home & Living", "Accessories"},
			ProductNames: []string{
				"Wireless Noise-Cancel Headphones", "Smart Fitness Watch Pro", "Ergonomic Desk Lamp",
				"Mechanical Keyboard RGB", "USB-C Fast Charger 65W", "Cotton Oxford Shirt",
				"Lightweight Running Sneakers", "Canvas Weekender Bag", "Stainless Insulated Flask",
				"Minimalist Leather Wallet", "Bluetooth Portable Speaker", "4K Webcam Studio",
				"Ceramic Pour-Over Set", "Bamboo Laptop Stand", "Polarized Sunglasses",
				"Smart Home Plug 2-Pack", "Organic Cotton Hoodie", "Travel Tech Organizer",
				"Aromatherapy Diffuser", "Yoga Mat Pro Grip", "Wireless Charging Pad",
				"LED Strip Ambient Kit", "Insulated Lunch Box", "Screen Cleaning Kit",
				"Gift Card Bundle LKR 5000",
			},
			CustomerNames: []string{
				"Kasun Perera", "Nimali Fernando", "Dilshan Jayawardena", "Tharushi Silva",
				"Amal Wickramasinghe", "Sanduni Ratnayake", "Roshan De Silva", "Kavindi Gunasekara",
				"ShehanBandara", "Ishara Senanayake", "Chathura Wijesinghe", "Malithi Rodrigo",
				"Nuwan Jayasinghe", "Dinithi Herath", "Sahan Karunaratne", "Piumi Rajapaksa",
				"Lahiru Mendis", "Hasini Peiris", "Gayan Fonseka", "oshadi Samarasinghe",
				"Online VIP Club", "Corporate Gift Account", "Mall Walk-in POS",
				"Mobile App Express", "Loyalty Gold Tier",
			},
			SupplierNames: []string{
				"TechWave Imports", "UrbanStyle Apparel", "HomeCraft Distributors",
				"Lanka Gadget Hub", "SilkRoute Textiles", "EcoLiving Goods",
				"Pixel Electronics", "Metro Fashion Wholesale", "Prime Packaging Co",
				"Swift Courier Fulfillment", "Apex Audio Supply", "Nova Lifestyle Brands",
				"Ceylon Craft Makers", "Global Direct Imports", "Star Retail Vendors",
			},
			CustomerType: "retail",
			ProductType:  "retail_sku",
			COAAccounts: []coaDef{
				{"101001", "POS Store Cash Drawer", "Cash and Cash Equivalents", "Debit", true, false, false},
				{"101002", "Online Payment Gateway Clearing", "Cash and Cash Equivalents", "Debit", false, true, false},
				{"121001", "Retail Merchandise Stock", "Inventory", "Debit", false, false, true},
				{"221001", "Customer Loyalty Points Liability", "Accrued Expenses", "Credit", false, false, false},
				{"401001", "In-Store POS Sales", "Sales Revenue", "Credit", false, false, false},
				{"401002", "Online E-Commerce Sales", "Sales Revenue", "Credit", false, false, false},
				{"501001", "Retail Cost of Goods Sold", "Cost of Goods Sold", "Debit", false, false, false},
				{"501002", "Marketplace & Gateway Fees", "Operating Expenses", "Debit", false, false, false},
				{"501003", "Store Rent & Utilities", "Operating Expenses", "Debit", false, false, false},
			},
			JournalMemos: []string{
				"Daily POS cash & card settlement",
				"E-commerce payment gateway payout",
				"Omnichannel store stock replenishment",
				"Digital marketing & ad spend",
				"Storefront rent & POS terminal fee",
			},
		}

	case "service_consulting":
		return businessTemplate{
			Key:            "service_consulting",
			WarehouseNames: []string{"Colombo Advisory Office", "Digital Delivery Center", "Client Site Operations"},
			CategoryNames:  []string{"Strategy & Advisory", "IT & Cloud Consulting", "Audit & Tax", "Managed Retainers"},
			ProductNames: []string{
				"Executive Strategy Workshop (Day)", "ERP Implementation Consulting (Hr)",
				"Cloud Architecture Review", "Cybersecurity Penetration Audit",
				"Monthly Managed IT Retainer", "Financial Due Diligence Package",
				"HR Transformation Advisory", "Custom Software Sprint (Week)",
				"Tax Compliance & Filing Service", "Data Analytics Dashboard Build",
				"ISO 27001 Readiness Assessment", "Business Process Re-engineering",
				"Change Management Coaching", "Legal & Regulatory Review",
				"Staff Augmentation - Senior Dev", "Staff Augmentation - QA Lead",
				"DevOps CI/CD Pipeline Setup", "Quarterly Board Advisory",
				"UX Research & Usability Audit", "Brand & Digital Strategy",
				"Supply Chain Optimization Study", "Disaster Recovery Drill",
				"API Integration Milestone", "Annual Support SLA",
				"Training & Enablement Bootcamp",
			},
			CustomerNames: []string{
				"Ceylon National Bank", "Lanka Telecom Enterprise", "Serendib Holdings PLC",
				"Oceanic Shipping Group", "Highland Tea Estates", "Metro Insurance Corp",
				"Apex FinTech Solutions", "Colombo Port Logistics", "Emerald Hotels Group",
				"Vertex Healthcare Network", "SunPower Renewables", "Delta Retail Chain",
				"Horizon Aviation Services", "Atlas Construction PLC", "Prime Media Network",
				"Kandy Heritage Resorts", "National Grid Authority", "Pacific Apparel Exports",
				"Beacon Logistics Ltd", "Crown Beverage Group", "United Agro Industries",
				"Summit Capital Partners", "Vanguard Pharma Ltd", "Nova Manufacturing PLC",
				"Crest Commercial Bank",
			},
			SupplierNames: []string{
				"CloudHost Enterprise", "Associate Legal Partners", "Freelance Tech Network",
				"Global Research Insights", "Executive Travel Desk", "Workspace Coworking",
				"SaaS Productivity Suite", "Independent Audit Associates", "Media & Print Studio",
				"Training Venue Partners", "Security Lab Tools", "DataFeed Subscriptions",
				"Tax Advisory Guild", "Design Contractor Collective", "Telco Fiber Links",
			},
			CustomerType: "corporate",
			ProductType:  "service",
			COAAccounts: []coaDef{
				{"101001", "Practice Operating Bank", "Cash and Cash Equivalents", "Debit", false, true, false},
				{"111001", "Unbilled Consulting WIP", "Trade Receivables", "Debit", false, false, false},
				{"221001", "Client Retainer Deposits", "Accrued Expenses", "Credit", false, false, false},
				{"401001", "Advisory & Consulting Fees", "Sales Revenue", "Credit", false, false, false},
				{"401002", "Managed Retainer Revenue", "Sales Revenue", "Credit", false, false, false},
				{"501001", "Consultant & Staff Payroll", "Operating Expenses", "Debit", false, false, false},
				{"501002", "Subcontractor & Associate Fees", "Operating Expenses", "Debit", false, false, false},
				{"501003", "Travel & Client Expense", "Operating Expenses", "Debit", false, false, false},
			},
			JournalMemos: []string{
				"Monthly consultant billable hours accrual",
				"Client retainer milestone recognition",
				"Subcontractor specialist invoice posting",
				"Project travel & client workshop expense",
				"Software license & cloud tooling allocation",
			},
		}

	case "construction_engineering":
		return businessTemplate{
			Key:            "construction_engineering",
			WarehouseNames: []string{"Central Equipment Yard", "Highway Site Depot", "City Tower Job Site"},
			CategoryNames:  []string{"Structural Materials", "Heavy Equipment", "Electrical & MEP", "Safety & Site Gear"},
			ProductNames: []string{
				"Portland Cement 50kg Bag", "TMT Steel Rebar 16mm (Ton)", "Ready-Mix Concrete Grade 30 (m3)",
				"Excavator Rental (Day)", "Tower Crane Operation (Week)", "Structural I-Beam 6m",
				"PVC Conduit & Piping Bundle", "Industrial Switchgear Panel", "Waterproofing Membrane Roll",
				"Scaffolding Frame Set", "Asphalt Paving Mix (Ton)", "Concrete Vibrator Unit",
				"Site Generator 50kVA Rental", "Safety Harness & Helmet Kit", "HVAC Ducting Section",
				"Aluminum Curtain Wall Panel", "Ceramic Floor Tile Pallet", "Foundation Pile Driving",
				"Survey & Laser Level Kit", "Solar Streetlight Assembly", "Bridge Expansion Joint",
				"Drainage Precast Culvert", "Fire Suppression Sprinkler Kit", "Earthmoving Dump Truck (Day)",
				"MEP Commissioning Package",
			},
			CustomerNames: []string{
				"Metro Urban Development", "National Road Authority", "Skyline Towers Pvt Ltd",
				"Harbor Expansion Consortium", "GreenValley Housing Corp", "Ceylon Industrial Parks",
				"Central Hospital Wing Project", "Pacific Resort Builders", "Southern Expressway JV",
				"Colombo Waterfront Trust", "Apex Commercial Plaza", "Highland Hydro Project",
				"Kandy Cultural Complex", "Delta Logistics Park", "Eastern Bridge Works",
				"Vertex Tech Campus", "Summit Residential Estates", "Atlas Energy Substation",
				"Crown Mall Developers", "United Municipal Council", "Beacon Port Terminal",
				"Nova University Campus", "Horizon Airport Expansion", "Crest Mixed Development",
				"Vanguard Civic Works",
			},
			SupplierNames: []string{
				"Lanka Cement & Aggregates", "SteelCorp Rolling Mills", "HeavyPlant Rentals Ltd",
				"MegaMix Concrete", "VoltMEP Engineering", "SafeSite Equipment Co",
				"Formwork & Scaffold Supply", "Asphalt & Bitumen Traders", "HydroPump Machinery",
				"GlassTech Facades", "Cable & Conduit Works", "GeoSurvey Instruments",
				"EarthWorks Subcontractors", "CraneMaster Logistics", "BuildChem Adhesives",
			},
			CustomerType: "project_owner",
			ProductType:  "construction_material",
			COAAccounts: []coaDef{
				{"101001", "Project Escrow Bank", "Cash and Cash Equivalents", "Debit", false, true, false},
				{"111001", "Progress Billing Receivables", "Trade Receivables", "Debit", false, false, true},
				{"111002", "Contract Retention Receivables", "Trade Receivables", "Debit", false, false, false},
				{"121001", "Site Materials & Yard Stock", "Inventory", "Debit", false, false, true},
				{"151001", "Heavy Construction Equipment", "Property Plant and Equipment", "Debit", false, false, false},
				{"201001", "Subcontractor Payables", "Trade Payables", "Credit", false, false, true},
				{"401001", "Progress Valuation Revenue", "Sales Revenue", "Credit", false, false, false},
				{"501001", "Direct Site Materials Cost", "Cost of Goods Sold", "Debit", false, false, false},
				{"501002", "Equipment Rental & Fuel", "Operating Expenses", "Debit", false, false, false},
			},
			JournalMemos: []string{
				"Progress billing valuation certificate #",
				"Heavy equipment yard rental allocation",
				"Subcontractor milestone certification",
				"Bulk rebar & concrete delivery to site",
				"Site safety & permit compliance fee",
			},
		}

	case "healthcare_hospitality":
		return businessTemplate{
			Key:            "healthcare_hospitality",
			WarehouseNames: []string{"Central Medical Store", "Cold-Chain & Perishables Room", "Ward & Guest Supply Bay"},
			CategoryNames:  []string{"Clinical Consumables", "Pharmaceuticals", "Perishable F&B", "Guest & Ward Amenities"},
			ProductNames: []string{
				"Sterile Surgical Gloves (Box)", "IV Infusion Set 500ml", "Paracetamol IV 100ml Vial",
				"Amoxicillin 500mg Strip", "Insulin Cold-Chain Pen", "Oxygen Mask & Tubing",
				"Diagnostic Rapid Test Kit", "Disinfectant Solution 5L", "N95 Respirator Box",
				"Patient Monitoring Electrodes", "Fresh Organic Produce Crate", "Chilled Dairy & Milk Pack",
				"Hospitality Linen Set", "Sterile Gauze & Bandage Roll", "Syringe 5ml Pack (100)",
				"Sanitizer Gel 1L Dispenser", "Dietary Supplement Pack", "Guest Room Amenity Kit",
				"Lab Reagent Cartridge", "Wheelchair Maintenance Kit", "First Aid Trauma Pack",
				"Frozen Protein Supply 10kg", "Coffee & Beverage Service Pack", "ECG Thermal Paper Roll",
				"Biomedical Waste Bin 50L",
			},
			CustomerNames: []string{
				"Nawaloka Care Wing", "Lanka Wellness Resort", "Asiri Outpatient Clinic",
				"Ceylon Grand Hotel", "Metro Dental & Diagnostics", "Colombo Heart Center",
				"Galle Beachfront Villa", "Kandy Hilltop Sanatorium", "Apex Corporate Wellness",
				"Southern Maternity Clinic", "Highland Eco Lodge", "City Trauma & Urgent Care",
				"Emerald Spa & Suites", "National Blood & Lab Unit", "Pacific Medical Travelers",
				"Beacon Senior Care", "Summit Diagnostics Lab", "Atlas Rehab Center",
				"Crown Banquet & Suites", "United Eye Hospital", "Delta Family Practice",
				"Horizon Pediatric Ward", "Vanguard Health Insurance", "Nova Fertility Clinic",
				"Crest Hospitality Group",
			},
			SupplierNames: []string{
				"MedEquip Cold-Chain", "BioPharma Supplies", "FreshHarvest Perishables",
				"SterileCare Imports", "Lanka Linen & Hospitality", "DiagnoTech Labs",
				"PureOxygen Medical", "Gourmet Pantry Wholesale", "SafeWaste Solutions",
				"Apex Surgical Instruments", "ColdStor Logistics", "VitalDrugs Distributors",
				"CleanRoom Hygiene", "Metro Kitchens Supply", "CareTech Biomedical",
			},
			CustomerType: "healthcare",
			ProductType:  "medical_supply",
			COAAccounts: []coaDef{
				{"101001", "Facility Reception Cash", "Cash and Cash Equivalents", "Debit", true, false, false},
				{"101002", "Insurance & Card Settlement Bank", "Cash and Cash Equivalents", "Debit", false, true, false},
				{"121001", "Medical & Perishable Stock", "Inventory", "Debit", false, false, true},
				{"151001", "Clinical & Kitchen Equipment", "Property Plant and Equipment", "Debit", false, false, false},
				{"401001", "Patient & Guest Service Revenue", "Sales Revenue", "Credit", false, false, false},
				{"501001", "Medical & Perishable Supplies Cost", "Cost of Goods Sold", "Debit", false, false, false},
				{"501002", "Regulatory & Safety Compliance", "Operating Expenses", "Debit", false, false, false},
				{"501003", "Staff Shift & Nursing Payroll", "Operating Expenses", "Debit", false, false, false},
			},
			JournalMemos: []string{
				"Cold-chain perishable supply intake",
				"Clinical equipment preventive maintenance",
				"Insurance & patient billing settlement",
				"Regulatory compliance & hygiene audit",
				"Ward & hospitality shift payroll",
			},
		}

	default: // wholesale_distribution
		return businessTemplate{
			Key:            "wholesale_distribution",
			WarehouseNames: []string{"Main WMS Distribution Hub", "Cold-Chain Dispatch Bay", "Regional Transit Depot"},
			CategoryNames:  []string{"Fast-Moving Goods", "Pharmaceutical Bulk", "Beverage & Pantry", "Packaging & Pallets"},
			ProductNames: []string{
				"Amoxicillin 500mg Case (100)", "Paracetamol 500mg Carton", "Azithromycin 250mg Bulk",
				"Vitamin C Effervescent Tray", "Electrolyte Oral Salts Box", "Antiseptic Liquid 500ml Case",
				"Bottled Mineral Water Pallet", "Energy Drink 24-Pack", "Surgical Mask Bulk Carton",
				"Hand Wash Refill 5L Case", "Multivitamin Syrup Case", "Cough Suppressant 100ml Tray",
				"Insulin Vial Cold Pack", "Blood Pressure Monitor Unit", "Nebulizer Compressor Case",
				"Glucose Test Strips Box", "First Aid Kit Wholesale", "Baby Care Lotion Case",
				"Protein Powder Tub Carton", "Herbal Tea Export Box", "Olive Oil 1L Case",
				"Instant Coffee Bulk Pack", "Stretch Wrap Pallet Roll", "Barcode Thermal Labels",
				"Shipping Carton Master Pack",
			},
			CustomerNames: []string{
				"CityCare Pharmacy Chain", "Metro Supermart Ltd", "Lanka Meds Wholesale",
				"Kandy Central Dispensary", "Galle Coast Traders", "Southern Pharmacy Network",
				"Colombo Health Mart", "NorthStar Retail Group", "Apex Drug House",
				"Prime Grocers Syndicate", "Eastern Valley Mart", "Highland Medical Store",
				"Delta Supermarket Chain", "Omega Pharma Retailers", "Titan Wholesale Buyers",
				"Horizon Care Pharmacies", "Atlas Regional Dealers", "United Marts PLC",
				"Summit Healthcare Supply", "Beacon Trading Co", "Crown Retail Outlets",
				"Vanguard Pharmacy Hub", "Nova Distribution Partners", "Crest City Stores",
				"Royal Drug & Mart",
			},
			SupplierNames: []string{
				"MedCore Pharmaceuticals", "Global Freight Imports", "Lanka Agro & Beverage",
				"BioHealth Labs", "Pacific Trade Vendors", "EuroMed Distributors",
				"Apex Packaging & Pallets", "SwiftLine Cargo", "Prime Chemical & Care",
				"Metro Bulk Suppliers", "Nova Healthcare Exports", "Starline Manufacturing",
				"Atlas Cold-Chain Freight", "Ceylon Pharma Works", "Delta Consumer Goods",
			},
			CustomerType: "pharmacy",
			ProductType:  "medicine",
			COAAccounts: []coaDef{
				{"101001", "Distribution Cash Vault", "Cash and Cash Equivalents", "Debit", true, false, false},
				{"101002", "Wholesale Settlement Bank", "Cash and Cash Equivalents", "Debit", false, true, false},
				{"121001", "WMS Bulk Warehouse Stock", "Inventory", "Debit", false, false, true},
				{"151001", "Delivery Fleet & Forklifts", "Property Plant and Equipment", "Debit", false, false, false},
				{"201001", "Vendor Contract Payables", "Trade Payables", "Credit", false, false, true},
				{"401001", "Wholesale Distribution Sales", "Sales Revenue", "Credit", false, false, false},
				{"501001", "Wholesale Cost of Goods Sold", "Cost of Goods Sold", "Debit", false, false, false},
				{"501002", "Freight & Delivery Route Cost", "Operating Expenses", "Debit", false, false, false},
			},
			JournalMemos: []string{
				"Inbound container freight & customs clearing",
				"Delivery route fleet fuel & maintenance",
				"Vendor contract volume rebate accrual",
				"WMS inter-depot stock transfer",
				"Monthly wholesale warehouse lease",
			},
		}
	}
}

// SeedBusinessDataForCompany seeds business-specific Chart of Accounts, Financial Years (2023-2026),
// Products, Customers, Suppliers, Batches, Stock Balances, 180+ Sales Invoices, 120+ Receipts,
// and 160+ Journal Entries (550+ primary records total) for a newly created tenant company.
func SeedBusinessDataForCompany(
	db *gorm.DB,
	companyID uint64,
	branchID uint64,
	userID uint64,
	industry string,
	logger *zap.Logger,
) error {
	tpl := getBusinessTemplate(industry)
	rng := rand.New(rand.NewSource(int64(companyID)*1000 + time.Now().UnixNano()))

	logger.Info("Seeding business-specific dataset (2023-2026)",
		zap.Uint64("company_id", companyID),
		zap.String("business_type", tpl.Key),
	)

	// 1. Seed Business-Specific Chart of Accounts
	getClassID := func(name string) uint64 {
		var cls financeModels.AccountClassification
		if err := db.Where("company_id = ? AND name = ?", companyID, name).First(&cls).Error; err == nil {
			return cls.ID
		}
		var fallback financeModels.AccountClassification
		db.Where("company_id = ?", companyID).First(&fallback)
		return fallback.ID
	}

	var coaIDs []uint64
	var bankAccID, cashAccID, revAccID, payAccID uint64
	coaByCode := make(map[string]uint64)

	allDefs := append([]coaDef{}, tpl.COAAccounts...)
	allDefs = append(allDefs,
		coaDef{"111001", "Customer Receivables", "Trade Receivables", "Debit", false, false, true},
		coaDef{"211001", "Customer Advance Deposits", "Current Liabilities", "Credit", false, false, false},
		coaDef{"221001", "Output Tax / VAT Payable", "Current Liabilities", "Credit", false, false, false},
		coaDef{"402001", "Sales Discounts & Rebates", "Sales Revenue", "Debit", false, false, false},
	)

	for _, acc := range allDefs {
		clsID := getClassID(acc.Classification)
		var existing financeModels.ChartOfAccount
		if err := db.Where("company_id = ? AND account_code = ?", companyID, acc.Code).First(&existing).Error; err != nil {
			coa := financeModels.ChartOfAccount{
				CompanyID:               companyID,
				AccountCode:             acc.Code,
				AccountName:             acc.Name,
				AccountClassificationID: clsID,
				AccountLevel:            1,
				NormalBalance:           acc.NormalBalance,
				IsCashAccount:           acc.IsCash,
				IsBankAccount:           acc.IsBank,
				IsControlAccount:        acc.IsControl,
				Status:                  "active",
			}
			if err := db.Create(&coa).Error; err == nil {
				coaIDs = append(coaIDs, coa.ID)
				coaByCode[acc.Code] = coa.ID
				if acc.IsBank && bankAccID == 0 {
					bankAccID = coa.ID
				}
				if acc.IsCash && cashAccID == 0 {
					cashAccID = coa.ID
				}
			}
		} else {
			coaIDs = append(coaIDs, existing.ID)
			coaByCode[acc.Code] = existing.ID
			if existing.IsBankAccount && bankAccID == 0 {
				bankAccID = existing.ID
			}
			if existing.IsCashAccount && cashAccID == 0 {
				cashAccID = existing.ID
			}
		}
	}
	if len(coaIDs) < 2 {
		var allCOA []financeModels.ChartOfAccount
		db.Where("company_id = ?", companyID).Find(&allCOA)
		for _, a := range allCOA {
			coaIDs = append(coaIDs, a.ID)
			coaByCode[a.AccountCode] = a.ID
			if a.IsBankAccount && bankAccID == 0 {
				bankAccID = a.ID
			}
			if a.IsCashAccount && cashAccID == 0 {
				cashAccID = a.ID
			}
		}
	}

	// Auto-configure Invoice Center Finance Settings using business-specific COA accounts
	revAccID = coaByCode["401001"]
	if revAccID == 0 && len(coaIDs) > 0 {
		revAccID = coaIDs[0]
	}
	arAccID := coaByCode["111001"]
	if arAccID == 0 {
		arAccID = revAccID
	}
	payAccID = coaByCode["201001"]
	if payAccID == 0 {
		payAccID = arAccID
	}
	if cashAccID == 0 {
		cashAccID = coaByCode["101001"]
	}
	if bankAccID == 0 {
		bankAccID = coaByCode["101002"]
	}
	discAccID := coaByCode["402001"]
	if discAccID == 0 {
		discAccID = revAccID
	}
	taxAccID := coaByCode["221001"]
	if taxAccID == 0 {
		taxAccID = payAccID
	}
	advAccID := coaByCode["211001"]
	if advAccID == 0 {
		advAccID = payAccID
	}

	var existingFinSet int64
	db.Model(&invoiceModels.InvoiceCenterFinanceSetting{}).Where("company_id = ? AND is_active = ?", companyID, true).Count(&existingFinSet)
	if existingFinSet == 0 && arAccID > 0 && revAccID > 0 {
		_ = db.Create(&invoiceModels.InvoiceCenterFinanceSetting{
			CompanyID:                     companyID,
			AccountsReceivableAccountID:   arAccID,
			SalesRevenueAccountID:         revAccID,
			SalesDiscountAccountID:        &discAccID,
			OutputTaxAccountID:            &taxAccID,
			CreditNoteAdjustmentAccountID: revAccID,
			DebitNoteIncomeAccountID:      revAccID,
			CashAccountID:                 &cashAccID,
			BankTransferAccountID:         &bankAccID,
			ChequeClearingAccountID:       &bankAccID,
			CardClearingAccountID:         &bankAccID,
			OnlinePaymentAccountID:        &bankAccID,
			OtherReceiptAccountID:         &cashAccID,
			CustomerAdvanceAccountID:      &advAccID,
			IsActive:                      true,
			CreatedBy:                     &userID,
		}).Error
	}

	// 2. Seed Financial Years 2023..2026 & 48 Accounting Periods
	type periodRef struct {
		FYID     uint64
		PeriodID uint64
		Start    time.Time
	}
	var allPeriods []periodRef
	for yr := 2023; yr <= 2026; yr++ {
		fyName := fmt.Sprintf("FY %d", yr)
		fyStart := time.Date(yr, 1, 1, 0, 0, 0, 0, time.UTC)
		fyEnd := time.Date(yr, 12, 31, 23, 59, 59, 0, time.UTC)
		fy := financeModels.FinancialYear{
			CompanyID: companyID,
			YearName:  fyName,
			StartDate: fyStart,
			EndDate:   fyEnd,
			IsActive:  yr == 2026,
			IsClosed:  yr < 2026,
			Status:    "active",
		}
		db.Where("company_id = ? AND year_name = ?", companyID, fyName).FirstOrCreate(&fy)

		for m := time.January; m <= time.December; m++ {
			pStart := time.Date(yr, m, 1, 0, 0, 0, 0, time.UTC)
			pEnd := pStart.AddDate(0, 1, -1)
			pName := pStart.Format("January 2006")
			ap := financeModels.AccountingPeriod{
				CompanyID:       companyID,
				FinancialYearID: fy.ID,
				PeriodName:      pName,
				StartDate:       pStart,
				EndDate:         pEnd,
				IsClosed:        yr < 2026,
				Status:          "active",
			}
			db.Where("company_id = ? AND financial_year_id = ? AND period_name = ?", companyID, fy.ID, pName).FirstOrCreate(&ap)
			allPeriods = append(allPeriods, periodRef{FYID: fy.ID, PeriodID: ap.ID, Start: pStart})
		}
	}

	// 3. Seed Warehouses
	var warehouseID uint64
	for i, wName := range tpl.WarehouseNames {
		wCode := fmt.Sprintf("WH-%02d", i+1)
		wh := inventoryModels.Warehouse{
			CompanyID:     companyID,
			BranchID:      branchID,
			WarehouseCode: wCode,
			WarehouseName: wName,
			WarehouseType: "main",
			IsDefault:     i == 0,
			Status:        "active",
		}
		db.Where("company_id = ? AND warehouse_code = ?", companyID, wCode).FirstOrCreate(&wh)
		if i == 0 {
			warehouseID = wh.ID
		}
	}

	// 4. Base Unit & Business Categories
	var baseUnit inventoryModels.ProductUnit
	if err := db.Where("company_id = ?", companyID).First(&baseUnit).Error; err != nil {
		baseUnit = inventoryModels.ProductUnit{
			CompanyID: companyID,
			UnitCode:  "UNIT",
			UnitName:  "Unit",
			Status:    "active",
		}
		db.Create(&baseUnit)
	}

	var categoryIDs []uint64
	for i, cName := range tpl.CategoryNames {
		cCode := fmt.Sprintf("CAT-%02d", i+1)
		cat := inventoryModels.ProductCategory{
			CompanyID:    companyID,
			CategoryCode: cCode,
			CategoryName: cName,
			Status:       "active",
		}
		db.Where("company_id = ? AND category_code = ?", companyID, cCode).FirstOrCreate(&cat)
		categoryIDs = append(categoryIDs, cat.ID)
	}

	// 5. Seed 15 Suppliers
	var supplierIDs []uint64
	for i, sName := range tpl.SupplierNames {
		sCode := fmt.Sprintf("SUP-%03d", i+1)
		sup := inventoryModels.Supplier{
			CompanyID:        companyID,
			SupplierCode:     sCode,
			SupplierName:     sName,
			ContactPerson:    fmt.Sprintf("Account Manager %d", i+1),
			ContactNumber:    fmt.Sprintf("+94 11 2%06d", 100000+i*37),
			Email:            fmt.Sprintf("supply%d@%s.example.com", i+1, tpl.Key),
			PaymentTermsDays: 30,
			Status:           "active",
		}
		db.Where("company_id = ? AND supplier_code = ?", companyID, sCode).FirstOrCreate(&sup)
		supplierIDs = append(supplierIDs, sup.ID)
	}

	// 6. Seed 25 Products + 50 Batches + 50 Stock Balances
	var productIDs []uint64
	var batchIDs []uint64
	for i, pName := range tpl.ProductNames {
		pCode := fmt.Sprintf("%s-%03d", strings.ToUpper(tpl.Key[:3]), i+1)
		catID := categoryIDs[i%len(categoryIDs)]
		prod := inventoryModels.Product{
			CompanyID:              companyID,
			ProductCode:            pCode,
			ProductName:            pName,
			ProductCategoryID:      &catID,
			BaseUnitID:             baseUnit.ID,
			ProductType:            tpl.ProductType,
			RequiresBatchTracking:  true,
			RequiresExpiryTracking: tpl.Key == "wholesale_distribution" || tpl.Key == "healthcare_hospitality" || tpl.Key == "retail_ecommerce",
			ReorderLevel:           25,
			ReorderQuantity:        100,
			Status:                 "active",
		}
		db.Where("company_id = ? AND product_code = ?", companyID, pCode).FirstOrCreate(&prod)
		productIDs = append(productIDs, prod.ID)

		// 2 batches per product = 50 batches + 50 stock balances
		for b := 1; b <= 2; b++ {
			bNum := fmt.Sprintf("B-%d-%02d-%d", 2023+(i%4), i+1, b)
			mfg := time.Date(2023+(i%3), time.Month((i%12)+1), 10, 0, 0, 0, 0, time.UTC)
			exp := mfg.AddDate(2, 6, 0)
			supID := supplierIDs[(i+b)%len(supplierIDs)]
			cost := float64(450 + (i*175)%3500)
			sell := cost * 1.28

			batch := inventoryModels.ProductBatch{
				CompanyID:       companyID,
				ProductID:       prod.ID,
				BatchNumber:     bNum,
				ManufactureDate: &mfg,
				ExpiryDate:      &exp,
				SupplierID:      &supID,
				PurchaseRate:    cost,
				SellingPrice:    sell,
				MRP:             sell * 1.1,
				BatchStatus:     "active",
			}
			db.Where("company_id = ? AND product_id = ? AND batch_number = ?", companyID, prod.ID, bNum).FirstOrCreate(&batch)
			batchIDs = append(batchIDs, batch.ID)

			qty := float64(60 + rng.Intn(240))
			sb := inventoryModels.StockBalance{
				CompanyID:         companyID,
				BranchID:          branchID,
				WarehouseID:       warehouseID,
				ProductID:         prod.ID,
				ProductBatchID:    &batch.ID,
				QuantityOnHand:    qty,
				QuantityAvailable: qty,
				AverageCost:       cost,
				StockValue:        qty * cost,
			}
			db.Where("company_id = ? AND branch_id = ? AND warehouse_id = ? AND product_id = ? AND product_batch_id = ?",
				companyID, branchID, warehouseID, prod.ID, batch.ID).FirstOrCreate(&sb)
		}
	}

	// 7. Seed 25 Customers
	var customerIDs []uint64
	for i, cName := range tpl.CustomerNames {
		cCode := fmt.Sprintf("CUST-%03d", i+1)
		cust := invoiceModels.Customer{
			CompanyID:            companyID,
			CustomerCode:         cCode,
			CustomerName:         cName,
			CustomerType:         tpl.CustomerType,
			PrimaryContactPerson: fmt.Sprintf("Contact %d", i+1),
			PrimaryContactNumber: fmt.Sprintf("+94 77 %07d", 1000000+i*123),
			PrimaryEmail:         fmt.Sprintf("client%d@%s.example.com", i+1, tpl.Key),
			CreditLimit:          500000,
			CreditDays:           30,
			Status:               "active",
		}
		db.Where("company_id = ? AND customer_code = ?", companyID, cCode).FirstOrCreate(&cust)
		customerIDs = append(customerIDs, cust.ID)
	}

	// 8. Seed 180 Sales Invoices + 360 Lines spanning Jan 2023 – Nov 2026
	var invoiceCount int64
	db.Model(&invoiceModels.SalesInvoice{}).Where("company_id = ?", companyID).Count(&invoiceCount)
	if invoiceCount == 0 && len(customerIDs) > 0 && len(productIDs) > 0 {
		for idx := 0; idx < 180; idx++ {
			// Spread evenly across 47 months from Jan 2023 to Nov 2026
			pIdx := idx % 47
			pRef := allPeriods[pIdx]
			day := 1 + (idx*3)%27
			invDate := pRef.Start.AddDate(0, 0, day)
			dueDate := invDate.AddDate(0, 0, 30)
			custID := customerIDs[idx%len(customerIDs)]

			qty1 := float64(2 + (idx % 12))
			price1 := float64(850 + ((idx * 137) % 4500))
			qty2 := float64(1 + (idx % 8))
			price2 := float64(1200 + ((idx * 193) % 5200))

			subTotal := qty1*price1 + qty2*price2
			tax := subTotal * 0.08
			total := subTotal + tax

			isPaid := idx < 145
			paidAmt := 0.0
			balAmt := total
			payStatus := "unpaid"
			if isPaid {
				paidAmt = total
				balAmt = 0
				payStatus = "paid"
			} else if idx%2 == 0 {
				paidAmt = total * 0.5
				balAmt = total - paidAmt
				payStatus = "partial"
			}

			invNum := fmt.Sprintf("INV-%d-%04d", invDate.Year(), idx+1)
			inv := invoiceModels.SalesInvoice{
				CompanyID:          companyID,
				BranchID:           branchID,
				CustomerID:         custID,
				WarehouseID:        warehouseID,
				FinancialYearID:    &pRef.FYID,
				AccountingPeriodID: &pRef.PeriodID,
				InvoiceNumber:      invNum,
				InvoiceDate:        invDate,
				DueDate:            &dueDate,
				Remarks:            fmt.Sprintf("%s transaction (%d)", tpl.Key, invDate.Year()),
				SubtotalAmount:     subTotal,
				TaxAmount:          tax,
				TotalAmount:        total,
				PaidAmount:         paidAmt,
				BalanceAmount:      balAmt,
				ApprovalStatus:     "approved",
				ApprovedBy:         &userID,
				ApprovedAt:         &invDate,
				PostedStatus:       "posted",
				PostedBy:           &userID,
				PostedAt:           &invDate,
				PaymentStatus:      payStatus,
				Status:             "active",
				CreatedBy:          &userID,
			}
			if err := db.Create(&inv).Error; err == nil {
				p1 := productIDs[idx%len(productIDs)]
				p2 := productIDs[(idx+5)%len(productIDs)]
				b1 := batchIDs[(idx*2)%len(batchIDs)]
				b2 := batchIDs[((idx+5)*2)%len(batchIDs)]
				lines := []invoiceModels.SalesInvoiceLine{
					{
						SalesInvoiceID: inv.ID,
						ProductID:      p1,
						ProductBatchID: &b1,
						Quantity:       qty1,
						UnitPrice:      price1,
						LineTotal:      qty1 * price1,
						LineOrder:      1,
					},
					{
						SalesInvoiceID: inv.ID,
						ProductID:      p2,
						ProductBatchID: &b2,
						Quantity:       qty2,
						UnitPrice:      price2,
						LineTotal:      qty2 * price2,
						LineOrder:      2,
					},
				}
				db.Create(&lines)
			}
		}
	}

	// 9. Seed 120 Customer Receipts spanning 2023 – 2026
	var receiptCount int64
	db.Model(&invoiceModels.CustomerReceipt{}).Where("company_id = ?", companyID).Count(&receiptCount)
	if receiptCount == 0 && len(customerIDs) > 0 {
		methods := []string{"bank_transfer", "cash", "cheque", "card"}
		for idx := 0; idx < 120; idx++ {
			pRef := allPeriods[idx%47]
			recDate := pRef.Start.AddDate(0, 0, 2+(idx*2)%25)
			amt := float64(12000 + ((idx * 1750) % 95000))
			var bAcc *uint64
			if bankAccID != 0 {
				bAcc = &bankAccID
			}
			rec := invoiceModels.CustomerReceipt{
				CompanyID:          companyID,
				BranchID:           branchID,
				CustomerID:         customerIDs[idx%len(customerIDs)],
				FinancialYearID:    &pRef.FYID,
				AccountingPeriodID: &pRef.PeriodID,
				ReceiptNumber:      fmt.Sprintf("RCP-%d-%04d", recDate.Year(), idx+1),
				ReceiptDate:        recDate,
				PaymentMethod:      methods[idx%len(methods)],
				BankAccountID:      bAcc,
				ReceivedAmount:     amt,
				AllocatedAmount:    amt,
				UnallocatedAmount:  0,
				ApprovalStatus:     "approved",
				ApprovedBy:         &userID,
				ApprovedAt:         &recDate,
				PostedStatus:       "posted",
				PostedBy:           &userID,
				PostedAt:           &recDate,
				Status:             "active",
				ReceiptStatus:      "active",
				CreatedBy:          &userID,
			}
			db.Create(&rec)
		}
	}

	// 10. Seed 160 Posted Journal Entries + 320 Lines spanning 2023 – 2026
	var jeCount int64
	db.Model(&financeModels.JournalEntry{}).Where("company_id = ?", companyID).Count(&jeCount)
	if jeCount == 0 && len(coaIDs) >= 2 {
		for idx := 0; idx < 160; idx++ {
			pRef := allPeriods[idx%47]
			jDate := pRef.Start.AddDate(0, 0, 1+(idx*5)%26)
			amt := float64(5000 + ((idx * 2300) % 120000))
			memo := tpl.JournalMemos[idx%len(tpl.JournalMemos)]
			je := financeModels.JournalEntry{
				CompanyID:          companyID,
				BranchID:           branchID,
				FinancialYearID:    pRef.FYID,
				AccountingPeriodID: pRef.PeriodID,
				JournalNumber:      fmt.Sprintf("JV-%d-%04d", jDate.Year(), idx+1),
				JournalDate:        jDate,
				ReferenceNumber:    fmt.Sprintf("REF-%d-%03d", jDate.Year(), idx+1),
				Description:        fmt.Sprintf("%s (%s)", memo, jDate.Format("Jan 2006")),
				TotalDebit:         amt,
				TotalCredit:        amt,
				ApprovalStatus:     "approved",
				ApprovedBy:         &userID,
				ApprovedAt:         &jDate,
				PostedStatus:       "posted",
				PostedBy:           &userID,
				PostedAt:           &jDate,
				Status:             "active",
				CreatedBy:          &userID,
			}
			if err := db.Create(&je).Error; err == nil {
				drAcc := coaIDs[idx%len(coaIDs)]
				crAcc := coaIDs[(idx+1)%len(coaIDs)]
				lines := []financeModels.JournalEntryLine{
					{
						JournalEntryID:  je.ID,
						AccountID:       drAcc,
						LineDescription: memo + " (Dr)",
						DebitAmount:     amt,
						CreditAmount:    0,
						LineOrder:       1,
					},
					{
						JournalEntryID:  je.ID,
						AccountID:       crAcc,
						LineDescription: memo + " (Cr)",
						DebitAmount:     0,
						CreditAmount:    amt,
						LineOrder:       2,
					},
				}
				db.Create(&lines)
			}
		}
	}

	if tpl.Key == "laundry" {
		if err := laundry.SeedLaundryHistory(db, companyID, branchID, userID, logger); err != nil {
			logger.Warn("Laundry history seeder warning", zap.Error(err))
		}
	}

	logger.Info("Business-specific dataset seeded successfully",
		zap.Uint64("company_id", companyID),
		zap.String("business_type", tpl.Key),
	)
	return nil
}

