"""
LangChain tool definitions for the citizen service agent.
Each tool is a callable that the LangGraph agent can invoke.
"""

from langchain_core.tools import tool
from app.tools.benefit_data import (
    get_fpl,
    get_snap_max,
    BENEFIT_INFO,
    MEDICAID_FPL_LIMITS,
    WIC_FPL_LIMIT,
    VA_DISABILITY_RATES,
)


@tool
def check_snap_eligibility(household_size: int, monthly_income: float) -> str:
    """
    Check if a household is eligible for SNAP (food stamps) based on household
    size and gross monthly income. Returns eligibility status, estimated benefit
    amount, required documents, and next steps.

    Args:
        household_size: Number of people in the household (1–20).
        monthly_income: Total gross monthly income of the household in USD.
    """
    annual_income = monthly_income * 12
    fpl = get_fpl(household_size)
    gross_threshold = fpl * 1.30 / 12  # 130% FPL, monthly
    net_threshold = fpl / 12            # 100% FPL, monthly

    info = BENEFIT_INFO["food"]
    max_benefit = get_snap_max(household_size)

    if monthly_income > gross_threshold:
        return (
            f"Based on a household of {household_size} with a gross monthly income of ${monthly_income:,.0f}, "
            f"you likely do NOT meet SNAP's gross income limit of ${gross_threshold:,.0f}/month (130% FPL). "
            f"However, some households with elderly or disabled members may still qualify. "
            f"I recommend applying anyway or consulting your local SNAP office to be sure."
        )

    # Estimate net benefit (simplified: 30% of net income deducted from max allotment)
    estimated_net = max(0, monthly_income - 0.2 * monthly_income)
    estimated_benefit = max(0, max_benefit - int(estimated_net * 0.30))

    docs = "\n  - ".join(info["required_documents"])
    steps = "\n  ".join(f"{i+1}. {s}" for i, s in enumerate(info["next_steps"]))

    return (
        f"✅ **SNAP Eligibility Check**\n\n"
        f"Household size: {household_size} | Monthly income: ${monthly_income:,.0f}\n"
        f"Gross income limit: ${gross_threshold:,.0f}/month — **You appear eligible.**\n\n"
        f"📦 Estimated monthly benefit: **${estimated_benefit}** (actual amount determined by your local office)\n\n"
        f"📄 Required documents:\n  - {docs}\n\n"
        f"🔜 Next steps:\n  {steps}"
    )


@tool
def check_unemployment_eligibility(worked_months: int, reason_for_separation: str) -> str:
    """
    Assess preliminary eligibility for Unemployment Insurance (UI) benefits
    based on recent work history and reason for job separation.

    Args:
        worked_months: Number of months worked in the past 18 months.
        reason_for_separation: Reason for leaving the job (e.g., 'laid off', 'fired', 'quit').
    """
    info = BENEFIT_INFO["unemployment"]
    reason_lower = reason_for_separation.lower()

    # Basic eligibility heuristics
    disqualifying_reasons = ["quit", "resigned", "voluntary", "personal"]
    potentially_eligible_quit = ["hostile work environment", "medical", "illness", "domestic violence", "unsafe"]

    is_disqualified = any(r in reason_lower for r in disqualifying_reasons)
    has_exception = any(r in reason_lower for r in potentially_eligible_quit)

    if worked_months < 6:
        status = (
            "⚠️ You may have **limited eligibility** for UI benefits because you worked fewer than 6 months "
            "in the base period. Eligibility depends on your state's specific wage requirements."
        )
    elif is_disqualified and not has_exception:
        status = (
            "❌ Voluntarily quitting a job typically **disqualifies** you from UI benefits unless there was "
            "good cause (e.g., unsafe working conditions, medical necessity, or domestic violence). "
            "You may still file — a claims examiner will make the final determination."
        )
    else:
        status = (
            f"✅ Based on {worked_months} months of work and your reason for separation, "
            f"you appear **potentially eligible** for Unemployment Insurance benefits."
        )

    docs = "\n  - ".join(info["required_documents"])
    steps = "\n  ".join(f"{i+1}. {s}" for i, s in enumerate(info["next_steps"]))

    return (
        f"**Unemployment Insurance (UI) Eligibility Check**\n\n"
        f"{status}\n\n"
        f"💰 Average benefit: {info['avg_weekly_benefit']}\n"
        f"⏳ Duration: {info['max_duration']}\n\n"
        f"📄 Required documents:\n  - {docs}\n\n"
        f"🔜 Next steps:\n  {steps}"
    )


@tool
def check_housing_assistance_eligibility(household_size: int, monthly_income: float, state: str) -> str:
    """
    Check if a household qualifies for Section 8 / Housing Choice Voucher program
    assistance based on household size, income, and state.

    Args:
        household_size: Number of people in the household.
        monthly_income: Total gross monthly income in USD.
        state: Two-letter US state code (e.g., 'CA', 'TX').
    """
    info = BENEFIT_INFO["housing"]
    # AMI varies by metro area; we use a simplified national average proxy
    # Actual AMI lookup would require HUD API integration
    national_avg_ami_annual = 90000  # rough national average for a family of 4
    ami_adjusted = national_avg_ami_annual * (household_size / 4) ** 0.5
    threshold_50_pct = ami_adjusted * 0.50 / 12  # 50% AMI monthly
    threshold_30_pct = ami_adjusted * 0.30 / 12  # 30% AMI monthly (priority)

    if monthly_income <= threshold_30_pct:
        priority = "🌟 **Priority applicant** — your income is below 30% AMI, giving you priority status."
    elif monthly_income <= threshold_50_pct:
        priority = "✅ **Eligible** — your income is below 50% AMI, the standard threshold for Section 8."
    else:
        priority = (
            f"⚠️ Your income (${monthly_income:,.0f}/mo) may exceed the 50% AMI limit "
            f"(est. ${threshold_50_pct:,.0f}/mo for state {state.upper()}). "
            f"Actual limits vary by county — contact your local PHA for exact figures."
        )

    docs = "\n  - ".join(info["required_documents"])
    steps = "\n  ".join(f"{i+1}. {s}" for i, s in enumerate(info["next_steps"]))

    return (
        f"**Section 8 / Housing Voucher Eligibility — {state.upper()}**\n\n"
        f"Household: {household_size} people | Income: ${monthly_income:,.0f}/month\n\n"
        f"{priority}\n\n"
        f"📄 Required documents:\n  - {docs}\n\n"
        f"🔜 Next steps:\n  {steps}"
    )


@tool
def get_benefit_overview(benefit_name: str) -> str:
    """
    Retrieve a plain-language overview of a specific government benefit program.
    Use this when the citizen wants to understand what a program is before checking eligibility.

    Args:
        benefit_name: One of 'unemployment', 'housing', or 'food'.
    """
    key = benefit_name.lower().strip()
    # Accept common aliases
    aliases = {
        "food": "food", "snap": "food", "food stamps": "food",
        "unemployment": "unemployment", "ui": "unemployment",
        "housing": "housing", "section 8": "housing", "section8": "housing",
        "medicaid": "medicaid", "health": "medicaid",
        "chip": "chip", "children's health": "chip",
        "wic": "wic", "women infants children": "wic",
        "veterans": "veterans", "va": "veterans", "veteran": "veterans",
    }
    key = aliases.get(key, key)
    if key not in BENEFIT_INFO:
        return (
            f"I don't have information on '{benefit_name}'. "
            f"I can provide overviews for: SNAP (food), Unemployment Insurance, "
            f"Housing (Section 8), Medicaid, CHIP, WIC, and Veterans benefits."
        )
    info = BENEFIT_INFO[key]
    apply_link = f"\n\n🔗 [Apply or learn more]({info['apply_url']})" if "apply_url" in info else ""
    return (
        f"**{info['name']}**\n\n"
        f"{info['description']}\n\n"
        f"📋 Eligibility notes: {info['eligibility_notes']}\n\n"
        f"💡 For a personalized eligibility check, just share your household size and income."
        f"{apply_link}"
    )


@tool
def check_medicaid_eligibility(household_size: int, monthly_income: float, category: str) -> str:
    """
    Check if a person qualifies for Medicaid health coverage based on household size,
    income, and eligibility category.

    Args:
        household_size: Number of people in the household.
        monthly_income: Total gross monthly household income in USD.
        category: Applicant category — one of: 'adults', 'children', 'pregnant', 'elderly_disabled'.
    """
    info = BENEFIT_INFO["medicaid"]
    cat = category.lower().strip()

    fpl_pct = MEDICAID_FPL_LIMITS.get(cat, MEDICAID_FPL_LIMITS["adults"])
    fpl_annual = get_fpl(household_size)
    threshold_monthly = fpl_annual * (fpl_pct / 100) / 12

    if monthly_income <= threshold_monthly:
        status = (
            f"✅ **Likely eligible for Medicaid** — your income (${monthly_income:,.0f}/mo) is at or below "
            f"{fpl_pct}% FPL (${threshold_monthly:,.0f}/mo) for a household of {household_size}."
        )
    else:
        status = (
            f"⚠️ Your income (${monthly_income:,.0f}/mo) may exceed the Medicaid limit of "
            f"${threshold_monthly:,.0f}/mo ({fpl_pct}% FPL) for the '{cat}' category. "
            f"Many states have higher limits — check your state's Medicaid portal to confirm."
        )

    docs = "\n  - ".join(info["required_documents"])
    steps = "\n  ".join(f"{i+1}. {s}" for i, s in enumerate(info["next_steps"]))

    return (
        f"**Medicaid Eligibility Check**\n\n"
        f"Category: {cat.title()} | Household: {household_size} | Income: ${monthly_income:,.0f}/mo\n\n"
        f"{status}\n\n"
        f"📄 Required documents:\n  - {docs}\n\n"
        f"🔜 Next steps:\n  {steps}\n\n"
        f"🔗 [Apply at healthcare.gov]({info['apply_url']})"
    )


@tool
def check_chip_eligibility(number_of_children: int, household_size: int, monthly_income: float) -> str:
    """
    Check if children in a household qualify for CHIP (Children's Health Insurance Program).

    Args:
        number_of_children: Number of uninsured children under age 19 in the household.
        household_size: Total number of people in the household.
        monthly_income: Total gross monthly household income in USD.
    """
    info = BENEFIT_INFO["chip"]
    fpl_annual = get_fpl(household_size)
    # CHIP threshold: typically 200% FPL federally; most states go higher
    threshold_200_monthly = fpl_annual * 2.00 / 12
    threshold_300_monthly = fpl_annual * 3.00 / 12

    if monthly_income <= threshold_200_monthly:
        status = (
            f"✅ **Very likely eligible for CHIP** — your income is below 200% FPL "
            f"(${threshold_200_monthly:,.0f}/mo). Your {number_of_children} child(ren) should qualify."
        )
    elif monthly_income <= threshold_300_monthly:
        status = (
            f"✅ **Likely eligible for CHIP** — your income is below 300% FPL "
            f"(${threshold_300_monthly:,.0f}/mo). Many states cover up to this level. "
            f"Check your specific state's limit."
        )
    else:
        status = (
            f"⚠️ Your income (${monthly_income:,.0f}/mo) may exceed CHIP limits in your state. "
            f"Some states have higher thresholds — apply anyway to get an official determination."
        )

    docs = "\n  - ".join(info["required_documents"])
    steps = "\n  ".join(f"{i+1}. {s}" for i, s in enumerate(info["next_steps"]))

    return (
        f"**CHIP Eligibility Check**\n\n"
        f"Children: {number_of_children} | Household: {household_size} | Income: ${monthly_income:,.0f}/mo\n\n"
        f"{status}\n\n"
        f"💰 Benefit: {info['avg_benefit']}\n\n"
        f"📄 Required documents:\n  - {docs}\n\n"
        f"🔜 Next steps:\n  {steps}\n\n"
        f"🔗 [Apply at healthcare.gov]({info['apply_url']})"
    )


@tool
def check_wic_eligibility(applicant_category: str, household_size: int, monthly_income: float) -> str:
    """
    Check if someone qualifies for WIC (Women, Infants, and Children) nutrition benefits.

    Args:
        applicant_category: One of 'pregnant', 'postpartum', 'breastfeeding', 'infant', 'child'.
        household_size: Number of people in the household.
        monthly_income: Total gross monthly household income in USD.
    """
    info = BENEFIT_INFO["wic"]
    cat = applicant_category.lower().strip()
    valid_categories = {"pregnant", "postpartum", "breastfeeding", "infant", "child"}

    fpl_annual = get_fpl(household_size)
    threshold_monthly = fpl_annual * (WIC_FPL_LIMIT / 100) / 12

    if cat not in valid_categories:
        return (
            f"I need a valid category to check WIC eligibility. "
            f"Please specify one of: {', '.join(sorted(valid_categories))}."
        )

    if monthly_income <= threshold_monthly:
        status = (
            f"✅ **Likely eligible for WIC** — your income (${monthly_income:,.0f}/mo) is at or below "
            f"{WIC_FPL_LIMIT}% FPL (${threshold_monthly:,.0f}/mo threshold for a household of {household_size})."
        )
    else:
        status = (
            f"⚠️ Your income (${monthly_income:,.0f}/mo) exceeds the WIC income limit of "
            f"${threshold_monthly:,.0f}/mo ({WIC_FPL_LIMIT}% FPL). "
            f"However, if you already receive Medicaid, SNAP, or TANF, you may be automatically income-eligible."
        )

    docs = "\n  - ".join(info["required_documents"])
    steps = "\n  ".join(f"{i+1}. {s}" for i, s in enumerate(info["next_steps"]))

    return (
        f"**WIC Eligibility Check**\n\n"
        f"Category: {cat.title()} | Household: {household_size} | Income: ${monthly_income:,.0f}/mo\n\n"
        f"{status}\n\n"
        f"📦 Average benefit: {info['avg_benefit']}\n\n"
        f"📄 Required documents:\n  - {docs}\n\n"
        f"🔜 Next steps:\n  {steps}\n\n"
        f"🔗 [Find your local WIC office]({info['apply_url']})"
    )


@tool
def check_veterans_benefits(service_years: float, discharge_type: str, has_disability: bool, disability_rating: int = 0) -> str:
    """
    Check what VA benefits a veteran may be eligible for based on service history,
    discharge type, and disability status.

    Args:
        service_years: Total years of active military service.
        discharge_type: Type of discharge — one of: 'honorable', 'general', 'other_than_honorable', 'dishonorable'.
        has_disability: True if the veteran has a service-connected disability.
        disability_rating: VA disability rating percentage (0, 10, 20, ... 100). Only used if has_disability is True.
    """
    info = BENEFIT_INFO["veterans"]
    discharge = discharge_type.lower().strip()

    if discharge == "dishonorable":
        return (
            "❌ Veterans with a **dishonorable discharge** are generally not eligible for most VA benefits. "
            "However, you may be able to apply for a discharge upgrade. Visit va.gov/discharge-upgrade-instructions/ for more information."
        )

    benefits = []

    # VA Health Care: 2+ years active service or specific criteria
    if service_years >= 2 or discharge in ("honorable", "general"):
        benefits.append("🏥 **VA Health Care** — eligible to enroll at your local VA Medical Center")

    # Disability Compensation
    if has_disability and disability_rating > 0:
        valid_ratings = sorted(VA_DISABILITY_RATES.keys())
        # Round down to nearest valid rating
        applicable_rating = max(r for r in valid_ratings if r <= disability_rating) if disability_rating >= 10 else 0
        if applicable_rating > 0:
            monthly_amount = VA_DISABILITY_RATES[applicable_rating]
            benefits.append(
                f"💰 **VA Disability Compensation** — at {applicable_rating}% rating: "
                f"approx. **${monthly_amount:,}/month** (tax-free)"
            )
    elif has_disability:
        benefits.append("💰 **VA Disability Compensation** — file a claim at va.gov/disability to get rated")

    # Education (GI Bill): typically 90+ days active service
    if service_years >= 0.25:
        benefits.append("🎓 **GI Bill Education Benefits** — up to 36 months of education/training coverage")

    # Home Loan Guarantee
    if service_years >= 0.5 or discharge == "honorable":
        benefits.append("🏠 **VA Home Loan Guarantee** — no down payment required for eligible veterans")

    # Pension (needs-based, low-income veterans)
    benefits.append("💼 **Veterans Pension** — needs-based monthly payments for wartime veterans with limited income")

    benefits_text = "\n".join(f"  - {b}" for b in benefits)
    docs = "\n  - ".join(info["required_documents"])
    steps = "\n  ".join(f"{i+1}. {s}" for i, s in enumerate(info["next_steps"]))

    return (
        f"**Veterans Benefits Eligibility**\n\n"
        f"Service: {service_years} years | Discharge: {discharge.title()} | "
        f"Disability: {'Yes (' + str(disability_rating) + '%)' if has_disability else 'No'}\n\n"
        f"✅ You may be eligible for:\n{benefits_text}\n\n"
        f"📄 Required documents:\n  - {docs}\n\n"
        f"🔜 Next steps:\n  {steps}\n\n"
        f"🔗 [Apply at VA.gov]({info['apply_url']})"
    )


@tool
def find_local_resources(state: str, zip_code: str = "", category: str = "") -> str:
    """
    Find local community resources, nonprofit organizations, and government offices
    near a given state or ZIP code. Returns a list of relevant local resources and
    official portals for the specified location.

    Args:
        state: Two-letter US state code (e.g., 'CA', 'TX', 'NY'). Required.
        zip_code: Optional 5-digit ZIP code for more specific local results.
        category: Optional category filter — one of: 'food', 'housing', 'health',
                  'employment', 'utility', 'emergency'. Leave blank for all categories.
    """
    state = state.upper().strip()
    zip_code = zip_code.strip()
    category = category.lower().strip()

    # State-level program portals
    state_portals: dict[str, dict] = {
        "CA": {
            "name": "California",
            "benefits_portal": "https://www.benefitscal.com/",
            "snap": "CalFresh — https://www.getcalfresh.org/ | Phone: 1-877-847-3663",
            "medicaid": "Medi-Cal — https://www.dhcs.ca.gov/ | Phone: 1-800-541-5555",
            "housing": "CA Housing Is Key — https://housing.ca.gov/ | Phone: 1-833-430-2122",
            "unemployment": "CA EDD — https://edd.ca.gov/ | Phone: 1-800-300-5616",
            "utility": "CA LIHEAP/HEAP — https://www.csd.ca.gov/ | Phone: 1-866-675-6623",
            "211": "https://www.211la.org/ (LA) or https://www.211sf.org/ (Bay Area)",
        },
        "TX": {
            "name": "Texas",
            "benefits_portal": "https://www.yourtexasbenefits.com/",
            "snap": "TX SNAP (Lone Star Card) — https://www.yourtexasbenefits.com/ | Phone: 2-1-1",
            "medicaid": "TX Medicaid — https://www.hhs.texas.gov/medicaid | Phone: 2-1-1",
            "housing": "TX Dept of Housing — https://www.tdhca.state.tx.us/ | Phone: 1-800-525-0657",
            "unemployment": "TX Workforce Commission — https://www.twc.texas.gov/ | Phone: 1-800-939-6631",
            "utility": "TX LIHEAP — https://www.hhs.texas.gov/liheap | Phone: 2-1-1",
            "211": "https://www.211texas.org/",
        },
        "NY": {
            "name": "New York",
            "benefits_portal": "https://mybenefits.ny.gov/",
            "snap": "NY SNAP — https://mybenefits.ny.gov/ | Phone: 1-800-342-3009",
            "medicaid": "NY Medicaid — https://www.health.ny.gov/medicaid | Phone: 1-800-541-2831",
            "housing": "NY ERAP — https://otda.ny.gov/ERAP/ | Phone: 1-844-691-7368",
            "unemployment": "NY DOL — https://dol.ny.gov/unemployment | Phone: 1-888-209-8124",
            "utility": "NY HEAP — https://otda.ny.gov/programs/heap/ | Phone: 1-800-342-3009",
            "211": "https://www.211nys.org/",
        },
        "FL": {
            "name": "Florida",
            "benefits_portal": "https://www.myflorida.com/accessflorida/",
            "snap": "FL ACCESS — https://www.myflorida.com/accessflorida/ | Phone: 1-866-762-2237",
            "medicaid": "FL Medicaid — https://www.myflorida.com/accessflorida/ | Phone: 1-866-762-2237",
            "housing": "FL Housing Finance Corp — https://www.floridahousing.org/ | Phone: 1-800-601-3534",
            "unemployment": "FL DEO — https://connect.myflorida.com/ | Phone: 1-833-352-7759",
            "utility": "FL LIHEAP — https://www.myflorida.com/accessflorida/ | Phone: 1-866-762-2237",
            "211": "https://www.211.org/ (dial 2-1-1)",
        },
        "IL": {
            "name": "Illinois",
            "benefits_portal": "https://abe.illinois.gov/",
            "snap": "IL SNAP — https://abe.illinois.gov/ | Phone: 1-800-843-6154",
            "medicaid": "IL Medicaid — https://abe.illinois.gov/ | Phone: 1-800-843-6154",
            "housing": "IL Housing Development Authority — https://www.ihda.org/ | Phone: 1-312-836-5200",
            "unemployment": "IL IDES — https://www2.illinois.gov/ides | Phone: 1-800-244-5631",
            "utility": "IL LIHEAP — https://www.illinois.gov/liheap | Phone: 1-800-843-6154",
            "211": "https://www.illinios211.org/",
        },
        "PA": {
            "name": "Pennsylvania",
            "benefits_portal": "https://www.compass.state.pa.us/",
            "snap": "PA SNAP — https://www.compass.state.pa.us/ | Phone: 1-800-692-7462",
            "medicaid": "PA Medicaid — https://www.compass.state.pa.us/ | Phone: 1-800-692-7462",
            "housing": "PA Housing Finance Agency — https://www.phfa.org/ | Phone: 1-855-827-3466",
            "unemployment": "PA UC — https://www.uc.pa.gov/ | Phone: 1-888-313-7284",
            "utility": "PA LIHEAP — https://www.compass.state.pa.us/ | Phone: 1-800-692-7462",
            "211": "https://www.pa211.org/",
        },
        "OH": {
            "name": "Ohio",
            "benefits_portal": "https://benefits.ohio.gov/",
            "snap": "OH SNAP — https://benefits.ohio.gov/ | Phone: 1-844-640-6446",
            "medicaid": "OH Medicaid — https://medicaid.ohio.gov/ | Phone: 1-800-324-8680",
            "housing": "OH Housing Finance Agency — https://www.ohiohome.org/ | Phone: 1-888-362-6432",
            "unemployment": "OH Job & Family Services — https://unemployment.ohio.gov/ | Phone: 1-877-644-6562",
            "utility": "OH HEAP — https://benefits.ohio.gov/ | Phone: 1-800-282-0880",
            "211": "https://www.211.org/ (dial 2-1-1)",
        },
        "GA": {
            "name": "Georgia",
            "benefits_portal": "https://gateway.ga.gov/",
            "snap": "GA SNAP — https://gateway.ga.gov/ | Phone: 1-877-423-4746",
            "medicaid": "GA Medicaid — https://medicaid.georgia.gov/ | Phone: 1-800-869-1150",
            "housing": "GA DCA — https://www.dca.ga.gov/ | Phone: 1-800-359-4663",
            "unemployment": "GA DOL — https://dol.georgia.gov/ | Phone: 1-404-232-3001",
            "utility": "GA LIHEAP — https://gateway.ga.gov/ | Phone: 1-877-423-4746",
            "211": "https://www.211.org/ (dial 2-1-1)",
        },
        "WA": {
            "name": "Washington",
            "benefits_portal": "https://www.washingtonconnection.org/",
            "snap": "WA Basic Food (SNAP) — https://www.washingtonconnection.org/ | Phone: 1-877-501-2233",
            "medicaid": "WA Apple Health (Medicaid) — https://www.hca.wa.gov/ | Phone: 1-800-562-3022",
            "housing": "WA Commerce — https://www.commerce.wa.gov/ | Phone: 1-360-725-4000",
            "unemployment": "WA ESD — https://esd.wa.gov/ | Phone: 1-800-318-6022",
            "utility": "WA LIHEAP — https://www.commerce.wa.gov/liheap | Phone: 1-800-443-4571",
            "211": "https://wa211.org/",
        },
        "AZ": {
            "name": "Arizona",
            "benefits_portal": "https://healthearizonaplus.gov/",
            "snap": "AZ SNAP — https://healthearizonaplus.gov/ | Phone: 1-855-HEA-PLUS",
            "medicaid": "AZ AHCCCS — https://www.azahcccs.gov/ | Phone: 1-800-654-8713",
            "housing": "AZ Dept of Housing — https://housing.az.gov/ | Phone: 1-602-771-1000",
            "unemployment": "AZ DES — https://des.az.gov/ | Phone: 1-877-600-2722",
            "utility": "AZ LIHEAP — https://des.az.gov/ | Phone: 1-800-582-5706",
            "211": "https://www.211arizona.org/",
        },
        "MI": {
            "name": "Michigan",
            "benefits_portal": "https://mibridges.michigan.gov/",
            "snap": "MI Food Assistance — https://mibridges.michigan.gov/ | Phone: 1-888-642-7434",
            "medicaid": "MI Medicaid — https://www.michigan.gov/mdhhs | Phone: 1-855-275-6424",
            "housing": "MI State Housing Development Auth — https://www.michigan.gov/mshda | Phone: 1-517-373-8370",
            "unemployment": "MI UIA — https://www.michigan.gov/uia | Phone: 1-866-500-0017",
            "utility": "MI LIHEAP — https://mibridges.michigan.gov/ | Phone: 1-888-642-7434",
            "211": "https://www.mi211.org/",
        },
    }

    info = state_portals.get(state)

    # Category-specific keys
    cat_map = {
        "food": "snap", "snap": "snap",
        "housing": "housing", "rent": "housing",
        "health": "medicaid", "medicaid": "medicaid", "healthcare": "medicaid",
        "employment": "unemployment", "unemployment": "unemployment",
        "utility": "utility", "utilities": "utility", "energy": "utility",
    }
    cat_key = cat_map.get(category) if category else None

    if info:
        name = info["name"]
        portal = info["benefits_portal"]
        helpline_211 = info["211"]

        if cat_key and cat_key in info:
            # Category-specific response
            category_label = category.title() or cat_key.title()
            resource_line = info[cat_key]
            return (
                f"**{name} — {category_label} Assistance**\n\n"
                f"📌 {resource_line}\n\n"
                f"🌐 Main benefits portal: {portal}\n"
                f"📞 2-1-1 Helpline: {helpline_211}\n"
                f"🆘 Or dial **2-1-1** from any phone for free local referrals"
                + (f"\n\n📮 ZIP code noted: {zip_code} — use the portal above to find the nearest office." if zip_code else "")
            )
        else:
            # All categories
            lines = []
            for k, label in [("snap","🍽️ Food/SNAP"),("housing","🏠 Housing"),("medicaid","🏥 Health/Medicaid"),
                              ("unemployment","💼 Unemployment"),("utility","⚡ Utilities")]:
                if k in info:
                    lines.append(f"{label}: {info[k]}")
            programs_text = "\n".join(lines)
            return (
                f"**Local Resources for {name}**\n\n"
                f"🌐 Benefits portal: {portal}\n\n"
                f"{programs_text}\n\n"
                f"📞 2-1-1 Helpline: {helpline_211}\n"
                f"🆘 Or dial **2-1-1** from any phone for free local referrals"
                + (f"\n\n📮 ZIP code noted: {zip_code} — use the portals above to find the nearest office." if zip_code else "")
            )
    else:
        # Generic fallback for unlisted states
        zip_line = f" (ZIP: {zip_code})" if zip_code else ""
        cat_line = f" for {category}" if category else ""
        return (
            f"**Finding Resources in {state}{zip_line}{cat_line}**\n\n"
            f"I don't have a dedicated portal listing for {state} yet, but here are reliable nationwide resources:\n\n"
            f"🌐 **Benefits.gov** — https://www.benefits.gov/\n"
            f"📞 **2-1-1** — Dial 2-1-1 from any phone for free local referrals (food, shelter, utilities, health)\n"
            f"🌐 **211.org** — https://www.211.org/\n"
            f"🌐 **USA.gov State & Local Resources** — https://www.usa.gov/state-social-services\n"
            f"🌐 **Feeding America** (food) — https://www.feedingamerica.org/find-your-local-foodbank\n"
            f"🌐 **FindHelp.org** — https://www.findhelp.org/ (search by ZIP for any service)\n\n"
            f"💡 Tip: Visit **FindHelp.org** and enter your ZIP code for a comprehensive local directory."
        )
