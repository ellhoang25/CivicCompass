"""
Unit tests for citizen tools — no LLM calls required.
"""
import pytest
from app.tools.citizen_tools import (
    check_snap_eligibility,
    check_unemployment_eligibility,
    check_housing_assistance_eligibility,
    get_benefit_overview,
)


def invoke(tool, **kwargs):
    """Helper to call a @tool-decorated function synchronously."""
    return tool.invoke(kwargs)


class TestSnapEligibility:
    def test_eligible_household(self):
        result = invoke(check_snap_eligibility, household_size=3, monthly_income=2000)
        assert "eligible" in result.lower() or "✅" in result

    def test_ineligible_high_income(self):
        result = invoke(check_snap_eligibility, household_size=1, monthly_income=5000)
        assert "not" in result.lower() or "do not" in result.lower()

    def test_includes_documents(self):
        result = invoke(check_snap_eligibility, household_size=2, monthly_income=1500)
        assert "document" in result.lower()

    def test_includes_next_steps(self):
        result = invoke(check_snap_eligibility, household_size=2, monthly_income=1500)
        assert "next step" in result.lower() or "apply" in result.lower()


class TestUnemploymentEligibility:
    def test_laid_off_eligible(self):
        result = invoke(check_unemployment_eligibility, worked_months=12, reason_for_separation="laid off")
        assert "eligible" in result.lower()

    def test_quit_disqualified(self):
        result = invoke(check_unemployment_eligibility, worked_months=12, reason_for_separation="quit")
        assert "disqualif" in result.lower() or "voluntar" in result.lower()

    def test_short_tenure_warning(self):
        result = invoke(check_unemployment_eligibility, worked_months=3, reason_for_separation="laid off")
        assert "limited" in result.lower() or "fewer" in result.lower()

    def test_includes_documents(self):
        result = invoke(check_unemployment_eligibility, worked_months=12, reason_for_separation="layoff")
        assert "social security" in result.lower()


class TestHousingEligibility:
    def test_low_income_priority(self):
        result = invoke(check_housing_assistance_eligibility, household_size=4, monthly_income=1500, state="CA")
        assert "priority" in result.lower() or "eligible" in result.lower()

    def test_high_income_warning(self):
        result = invoke(check_housing_assistance_eligibility, household_size=2, monthly_income=10000, state="TX")
        assert "may exceed" in result.lower() or "⚠️" in result

    def test_state_shown(self):
        result = invoke(check_housing_assistance_eligibility, household_size=3, monthly_income=2000, state="ny")
        assert "NY" in result


class TestBenefitOverview:
    def test_snap_overview(self):
        result = invoke(get_benefit_overview, benefit_name="food")
        assert "SNAP" in result

    def test_unemployment_overview(self):
        result = invoke(get_benefit_overview, benefit_name="unemployment")
        assert "Unemployment" in result

    def test_housing_overview(self):
        result = invoke(get_benefit_overview, benefit_name="housing")
        assert "Section 8" in result or "Housing" in result

    def test_unknown_benefit(self):
        result = invoke(get_benefit_overview, benefit_name="dental")
        assert "don't have information" in result
