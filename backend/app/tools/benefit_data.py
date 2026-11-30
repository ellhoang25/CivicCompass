"""
Benefit eligibility data and lookup tables.
Based on 2024 Federal Poverty Level guidelines and SNAP/HUD thresholds.
"""

# 2024 Federal Poverty Level (FPL) by household size (annual income)
FPL_THRESHOLDS = {
    1: 15060,
    2: 20440,
    3: 25820,
    4: 31200,
    5: 36580,
    6: 41960,
    7: 47340,
    8: 52720,
}
FPL_ADDITIONAL_PERSON = 5380


def get_fpl(household_size: int) -> float:
    if household_size <= 8:
        return FPL_THRESHOLDS.get(household_size, FPL_THRESHOLDS[8])
    return FPL_THRESHOLDS[8] + (household_size - 8) * FPL_ADDITIONAL_PERSON


# SNAP (food stamps) max monthly allotments by household size (FY 2024)
SNAP_MAX_ALLOTMENT = {
    1: 291,
    2: 535,
    3: 766,
    4: 973,
    5: 1155,
    6: 1386,
    7: 1532,
    8: 1751,
}
SNAP_ADDITIONAL_PERSON = 219


def get_snap_max(household_size: int) -> int:
    if household_size <= 8:
        return SNAP_MAX_ALLOTMENT.get(household_size, SNAP_MAX_ALLOTMENT[8])
    return SNAP_MAX_ALLOTMENT[8] + (household_size - 8) * SNAP_ADDITIONAL_PERSON


# ── Medicaid FPL thresholds (2024, as % of FPL) ─────────────────
# Varies by state/category; using federal ACA minimums as a baseline
MEDICAID_FPL_LIMITS = {
    "children":           133,   # up to 133% FPL (ACA minimum; most states higher)
    "pregnant":           138,   # 138% FPL under ACA
    "adults":             138,   # ACA expansion states (38 states + DC)
    "elderly_disabled":   74,    # SSI/Medicare Savings Programs proxy
}

# WIC income limit: 185% FPL
WIC_FPL_LIMIT = 185

# Veterans service-connected disability ratings (% → monthly compensation 2024)
VA_DISABILITY_RATES = {
    10:  175,
    20:  346,
    30:  536,
    40:  772,
    50: 1102,
    60: 1395,
    70: 1759,
    80: 2044,
    90: 2297,
    100: 3737,
}


BENEFIT_INFO = {
    "unemployment": {
        "name": "Unemployment Insurance (UI)",
        "federal_threshold_pct": None,  # State-based, no FPL threshold
        "description": "Temporary financial assistance for workers who lost their job through no fault of their own.",
        "eligibility_notes": "Must have worked and earned a minimum amount in the base period, be actively seeking work, and be available for work.",
        "required_documents": [
            "Social Security Number (SSN)",
            "Driver's license or state-issued ID",
            "Employment history (last 18 months)",
            "Employer name and address",
            "Last day of work and reason for separation",
            "Bank account information for direct deposit",
        ],
        "next_steps": [
            "File your claim online at your state's Department of Labor website",
            "Complete weekly or biweekly certifications to continue receiving benefits",
            "Report any earnings or job offers while claiming",
            "Attend any required reemployment appointments",
        ],
        "avg_weekly_benefit": "$400–$500 (varies by state and prior wages)",
        "max_duration": "Up to 26 weeks in most states",
    },
    "housing": {
        "name": "Housing Choice Voucher Program (Section 8)",
        "federal_threshold_pct": 50,  # 50% of Area Median Income
        "description": "Federal rental assistance program helping low-income families, the elderly, and disabled individuals afford safe housing.",
        "eligibility_notes": "Income must be at or below 50% of the Area Median Income (AMI) in your area. Priority often given to those below 30% AMI.",
        "required_documents": [
            "Birth certificates for all household members",
            "Social Security cards for all household members",
            "Photo ID for adult household members",
            "Proof of income (pay stubs, tax returns, benefit letters)",
            "Bank statements (last 3 months)",
            "Current lease or proof of residency",
        ],
        "next_steps": [
            "Contact your local Public Housing Authority (PHA)",
            "Apply to the waiting list (may take months to years)",
            "Notify PHA of any changes in income or family composition",
            "Once voucher is issued, find an eligible rental unit",
        ],
        "avg_benefit": "Covers difference between 30% of household income and fair market rent",
        "max_duration": "Ongoing while eligible",
    },
    "food": {
        "name": "SNAP (Supplemental Nutrition Assistance Program)",
        "federal_threshold_pct": 130,  # 130% of FPL for gross income
        "description": "Federal nutrition assistance program providing monthly benefits to buy food at authorized retailers.",
        "eligibility_notes": "Gross monthly income must be at or below 130% of the Federal Poverty Level. Net income must be at or below 100% FPL.",
        "required_documents": [
            "Proof of identity (driver's license, passport, or state ID)",
            "Social Security Number",
            "Proof of residency (utility bill, lease agreement)",
            "Proof of income for all household members",
            "Proof of expenses (rent, utilities, childcare, medical costs)",
            "Immigration status documents (if applicable)",
        ],
        "next_steps": [
            "Apply online at your state's SNAP portal or visit your local SNAP office",
            "Complete an interview (phone or in-person)",
            "Provide required verification documents",
            "If approved, benefits are loaded onto an EBT card monthly",
        ],
        "avg_benefit": "Varies by household size and income",
        "max_duration": "Ongoing while eligible; must recertify periodically",
    },
    "medicaid": {
        "name": "Medicaid",
        "description": "Free or low-cost health coverage for low-income adults, children, pregnant women, elderly adults, and people with disabilities.",
        "eligibility_notes": "Income limits vary by state and household category. Under the ACA, most adults up to 138% FPL qualify in expansion states.",
        "required_documents": [
            "Proof of identity (driver's license or state ID)",
            "Social Security Number",
            "Proof of residency",
            "Proof of income (pay stubs, tax returns, benefit letters)",
            "Immigration status documents (if applicable)",
            "Proof of disability (if applying on disability basis)",
        ],
        "next_steps": [
            "Apply at healthcare.gov or your state's Medicaid portal",
            "You can also apply in person at your local Medicaid or SNAP office",
            "Coverage can start the first day of the month you apply",
            "Renew your coverage annually",
        ],
        "avg_benefit": "Full medical coverage — no or low premiums, copays, and deductibles",
        "max_duration": "Ongoing while eligible; must renew annually",
        "apply_url": "https://www.healthcare.gov/medicaid-chip/getting-medicaid-chip/",
    },
    "chip": {
        "name": "Children's Health Insurance Program (CHIP)",
        "description": "Low-cost health coverage for children in families that earn too much to qualify for Medicaid but cannot afford private insurance.",
        "eligibility_notes": "Available for children under 19. Income limits typically 200–300% FPL depending on state.",
        "required_documents": [
            "Child's birth certificate",
            "Social Security Number for child",
            "Proof of residency",
            "Proof of household income",
            "Proof of citizenship or immigration status",
        ],
        "next_steps": [
            "Apply at healthcare.gov or your state's CHIP portal",
            "Coverage can begin immediately upon approval",
            "Annual renewal required",
        ],
        "avg_benefit": "Comprehensive health coverage with low premiums (under $50/month in most states)",
        "max_duration": "Until child turns 19, while income-eligible",
        "apply_url": "https://www.healthcare.gov/medicaid-chip/childrens-health-insurance-program/",
    },
    "wic": {
        "name": "WIC (Women, Infants, and Children)",
        "description": "Federal nutrition program providing healthy food, nutrition education, breastfeeding support, and healthcare referrals.",
        "eligibility_notes": "Available to pregnant women, postpartum women (up to 6 months), breastfeeding women (up to 1 year), infants (up to 1 year), and children up to age 5. Income limit is 185% FPL.",
        "required_documents": [
            "Proof of identity",
            "Proof of residency",
            "Proof of income or participation in Medicaid/SNAP/TANF",
            "Proof of pregnancy or child's birth certificate",
            "Medical records or doctor referral (sometimes requested)",
        ],
        "next_steps": [
            "Find your local WIC agency at fns.usda.gov/wic/contact-wic",
            "Schedule an appointment for a nutrition assessment",
            "Receive WIC food benefits (EBT-style card or vouchers)",
            "Recertify every 6–12 months depending on category",
        ],
        "avg_benefit": "$50–$100/month in food benefits plus nutrition services",
        "max_duration": "Until child turns 5 (varies by category)",
        "apply_url": "https://www.fns.usda.gov/wic/wic-how-apply",
    },
    "veterans": {
        "name": "Veterans Benefits (VA)",
        "description": "A range of federal benefits for veterans including health care, disability compensation, education (GI Bill), home loans, and pension programs.",
        "eligibility_notes": "Must have served in active military, naval, or air service and have been discharged under conditions other than dishonorable.",
        "required_documents": [
            "DD-214 (Certificate of Release or Discharge from Active Duty)",
            "Social Security Number",
            "Proof of identity",
            "Medical records (for disability claims)",
            "Service records",
            "Financial information (for pension/needs-based benefits)",
        ],
        "next_steps": [
            "Create or log into your VA.gov account at va.gov",
            "File a disability claim online at va.gov/disability",
            "Apply for VA health care at va.gov/health-care",
            "Contact your local VA Regional Office for assistance",
            "Consider connecting with a Veterans Service Organization (VSO) for free help",
        ],
        "avg_benefit": "Varies widely: $175–$3,737+/month for disability; free/low-cost VA health care",
        "max_duration": "Lifetime for most benefits while eligibility criteria are met",
        "apply_url": "https://www.va.gov/apply-for-benefits/",
    },
}
