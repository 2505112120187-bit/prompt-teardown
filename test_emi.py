import unittest
from datetime import date
from emi import first_emi_date as f
class T(unittest.TestCase):
    def test_cases(self):
        for d, e in [((2026,1,15),(2026,2,15)), ((2026,1,31),(2026,2,28)), ((2028,1,31),(2028,2,29)),
                     ((2026,12,31),(2027,1,31)), ((2026,3,31),(2026,4,30)), ((2026,2,28),(2026,3,28)),
                     ((2028,2,29),(2028,3,29)), ((2026,11,30),(2026,12,30)), ((2026,1,1),(2026,2,1))]:
            self.assertEqual(f(date(*d)), date(*e), d)
    def test_always_next_month_and_never_past_day(self):
        from datetime import timedelta
        d = date(2026,1,1)
        while d < date(2031,1,1):
            r = f(d); self.assertEqual((r.year*12+r.month) - (d.year*12+d.month), 1); self.assertLessEqual(r.day, d.day); d += timedelta(days=1)
unittest.main(verbosity=0)
