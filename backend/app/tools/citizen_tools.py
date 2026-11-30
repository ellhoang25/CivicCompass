"""
LangChain tool definitions for the citizen service agent.
Each tool is a callable that the LangGraph agent can invoke.
"""

from langchain_core.tools import tool
from app.tools.benefit_data import (
    get_fpl,
    get_snap_max,
    BENEFIT_INFO,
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
    if key not in BENEFIT_INFO:
        return (
            f"I don't have information on '{benefit_name}'. "
            f"I can provide overviews for: unemployment insurance, housing assistance (Section 8), "
            f"and food assistance (SNAP)."
        )
    info = BENEFIT_INFO[key]
    return (
        f"**{info['name']}**\n\n"
        f"{info['description']}\n\n"
        f"📋 Eligibility notes: {info['eligibility_notes']}\n\n"
        f"💡 For a personalized eligibility check, just share your household size and income."
    )
