import pytest

from app.services.estimator import estimate


def test_estimate_with_skein_and_price():
    e = estimate(144, "worsted", yards_per_skein=100, price_per_skein=5.0, waste_buffer=0.15)
    assert e["yards_needed"] == 13.25  # 144 * 0.08 * 1.15
    assert e["skeins_needed"] == 1
    assert e["total_cost"] == 5.0


def test_skeins_round_up():
    e = estimate(2000, "worsted", yards_per_skein=100, price_per_skein=4.0)
    assert e["skeins_needed"] == 2 and e["total_cost"] == 8.0


def test_without_yarn_row_returns_yards_only():
    e = estimate(144, "Worsted")
    assert e["skeins_needed"] is None and e["total_cost"] is None


def test_unknown_weight_raises():
    with pytest.raises(ValueError):
        estimate(100, "mystery")
