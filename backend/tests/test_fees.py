from app.domain.fees import first_due_month, monthly_fee, months_between, next_month


def schedule(fee, start, end=None, created_at="2026-01-01", id=1):
    return {"id": id, "monthly_fee": fee, "effective_from_month": start,
            "effective_to_month": end, "created_at": created_at}


def test_next_month_rolls_over_year():
    assert next_month("2026-09") == "2026-10"
    assert next_month("2026-12") == "2027-01"


def test_months_between_is_inclusive_and_empty_when_reversed():
    assert months_between("2026-11", "2027-02") == ["2026-11", "2026-12", "2027-01", "2027-02"]
    assert months_between("2026-03", "2026-02") == []


def test_default_fee_when_no_schedule_covers_the_month():
    assert monthly_fee([], "2026-01") == 200_000
    assert monthly_fee([schedule(50_000, "2026-03", "2026-04")], "2026-05") == 200_000


def test_latest_matching_schedule_wins():
    schedules = [schedule(100_000, "2026-01"), schedule(150_000, "2026-06", id=2)]
    assert monthly_fee(schedules, "2026-05") == 100_000
    assert monthly_fee(schedules, "2026-06") == 150_000


def test_same_start_month_uses_most_recently_created():
    schedules = [schedule(150_000, "2026-01", created_at="2026-02-01", id=2),
                 schedule(100_000, "2026-01", created_at="2026-01-01", id=1)]
    assert monthly_fee(schedules, "2026-03") == 150_000


def test_zero_fee_is_respected():
    assert monthly_fee([schedule(0, "2026-01")], "2026-01") == 0


def test_first_due_month_is_the_earliest_record():
    schedules = [schedule(1, "2026-06"), schedule(1, "2026-04")]
    assert first_due_month([], schedules, 2027) == "2026-04"
    assert first_due_month(["2026-05", "2026-02"], schedules, 2027) == "2026-02"


def test_first_due_month_without_any_record_is_january():
    assert first_due_month([], [], 2027) == "2027-01"
