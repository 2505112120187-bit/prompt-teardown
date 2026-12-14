import calendar
from datetime import date

def first_emi_date(disbursed: date) -> date:
    """Same day next month; if that day doesn't exist, the last day of next month."""
    y, m = disbursed.year + disbursed.month // 12, disbursed.month % 12 + 1
    return date(y, m, min(disbursed.day, calendar.monthrange(y, m)[1]))
