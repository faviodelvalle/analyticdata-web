import unittest
from normalize import normalize

def row(sid="a",**kwargs):
    r={"source_id":sid,"fixture_id":"DEMO-F","participant_id":"DEMO-T1","period":"1H","minute":6,"value":12.5}
    r.update(kwargs);return r

def run(rows):
    return normalize(rows,allowed_fixture="DEMO-F",allowed_participants={"DEMO-T1","DEMO-T2"},received_at="2026-12-19T12:00:00Z")

class TestNormalize(unittest.TestCase):
    def test_zero_and_value(self):
        points,issues=run([row(value=0),row("b",value=12.5)])
        self.assertEqual([p.value for p in points],[0.0,12.5]);self.assertEqual(issues,[])
    def test_null(self):
        points,issues=run([row(value=None)])
        self.assertEqual(points,[]);self.assertEqual(issues,[("a","invalid_value")])
    def test_invalid(self):
        points,issues=run([row("a",value=float("nan")),row("b",value=True),row("c",value=-2),row("d",value=float("inf"))])
        self.assertFalse(points);self.assertEqual(len(issues),4)
    def test_wrong_fixture(self):
        self.assertEqual(run([row(fixture_id="OTHER")])[1],[("a","mapping_unverified")])
    def test_wrong_team(self):
        self.assertEqual(run([row(participant_id="UNKNOWN")])[1],[("a","mapping_unverified")])
    def test_unknown_period(self):
        self.assertEqual(run([row(period=None)])[1],[("a","time_unverified")])
    def test_negative_minute(self):
        self.assertEqual(run([row(minute=-1)])[1],[("a","time_unverified")])
    def test_duplicate(self):
        points,issues=run([row(),row()]);self.assertEqual(len(points),1);self.assertFalse(issues)
    def test_revision_conflict(self):
        points,issues=run([row(),row(value=15.0),row()]);self.assertFalse(points);self.assertEqual(issues,[("a","conflicting_revision"),("a","unresolved_conflict")])
    def test_added_and_period_distinct(self):
        points,issues=run([row("a",period="2H",minute=47),row("b",period="1H",minute=47)])
        self.assertEqual([p.period for p in points],["1H","2H"]);self.assertFalse(issues)
    def test_empty(self):self.assertEqual(run([]),([],[]))
    def test_bad_record(self):self.assertEqual(run([None]),([], [("","invalid_record")]))
if __name__=="__main__": unittest.main()
