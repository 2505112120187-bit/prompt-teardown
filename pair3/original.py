from datetime import date, timedelta
def first_emi_date(disbursed: date) -> date:
    return disbursed + timedelta(days=30)
for d,c in [(date(2026,1,15),'2026-02-15'),(date(2026,1,31),'2026-02-28'),(date(2026,2,15),'-'),(date(2026,12,31),'-'),(date(2026,3,31),'-'),(date(2028,1,30),'-')]:
    print(d, 'claimed', c, 'actual', first_emi_date(d))
