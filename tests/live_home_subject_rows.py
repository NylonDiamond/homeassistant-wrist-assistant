"""The house of the six pages of ``live_pages_subjects.py``: that of the nineteen
before them (``live_home_pages_rows.py``) with a team, a grill, a baby's room
that has all of it, a rack and a printer. Beside each stands what is easily
taken for it: a second team, the cat's weight, a tank of oil, the grill's own
switch, a gate in the garden and AdGuard's other switches."""

from __future__ import annotations

from typing import Any

from live_home_pages_rows import PAGE_AREAS, PERCENT, PLAYS, pages_home
from live_home_rows import thing

SUBJECT_AREAS = [*PAGE_AREAS, {"id": "patio", "name": "Patio", "floor_id": None}]
# Two children, a baby and two medicines, as ``FamilyBook.ids`` answers.
BOOK = {"kids": ["kidmia22", "kidleo22"], "babies": ["babynoa2"], "medicines": ["medvitd2", "medomeg2"]}
EMPTY_BOOK: dict[str, list[str]] = {"kids": [], "babies": [], "medicines": []}

COLOR = {"supported_color_modes": ["hs"], "brightness": 200, "color_mode": "hs", "hs_color": [186, 88]}
_WARM = {"supported_color_modes": ["color_temp"], "brightness": 160}
_SMOKER = {"device_id": "d_smoker", "device_name": "Smoker"}
_BOTTLE = {"device_id": "d_bottle", "device_name": "Propane Scale"}
_SCALE = {"device_id": "d_litter", "device_name": "Litter-Robot 4"}
_SUGAR = {"device_id": "d_sugar", "device_name": "Dexcom"}
_RACK = {"device_id": "d_rack", "device_name": "Rack Plug"}
_HOLE = {"device_id": "d_hole", "device_name": "Pi-hole"}
_GUARD = {"device_id": "d_guard", "device_name": "AdGuard Home"}
_INKS = {"device_id": "d_ink", "device_name": "OfficeJet Pro"}
_FAHRENHEIT = {"unit_of_measurement": "°F"}


def game(key: str, name: str, state: str, date: str, **more: Any) -> tuple[dict[str, Any], dict[str, Any]]:
    """A team as the Team Tracker integration tells of it."""
    attributes = {
        "team_abbr": key[:3].upper(), "opponent_abbr": "HAR", "date": date, "team_score": "21", "opponent_score": "17",
        "team_colors": ["#0c7f8f", "#f0b429"], "sport": "football", "clock": "8:42 - 3rd", "quarter": 3, **more,
    }
    return thing(f"sensor.{key}", name, None, state, attributes, platform="teamtracker")


def _cpu(key: str, name: str, percent: str) -> tuple[dict[str, Any], dict[str, Any]]:
    device = {"device_id": f"d_{key}", "device_name": name}
    return thing(f"sensor.{key}_cpu", f"{name} CPU Usage", None, percent, dict(PERCENT), **device)


SUBJECTS = [
    # the game: this team plays now, the other one on Sunday
    game("comets", "Comets", "IN", "2026-12-29T01:15Z"),
    game("owls", "Owls", "PRE", "2027-01-03T18:00Z", sport="soccer"),
    *(thing(f"light.shelf_{at}", f"Shelf {at}", "living_room", attributes=dict(COLOR)) for at in range(1, 4)),
    thing("todo.snacks", "Snacks", None, "3"),
    # the cookout
    *(thing(f"sensor.smoker_probe_{at}", f"Smoker Probe {at}", "patio", now, dict(_FAHRENHEIT), device_class="temperature", **_SMOKER)
      for at, now in ((1, "188"), (2, "165"), (3, "141"), (4, "120"))),
    thing("sensor.smoker_temperature", "Smoker Temperature", "patio", "250", dict(_FAHRENHEIT), device_class="temperature", **_SMOKER),
    thing("switch.smoker", "Smoker Power", "patio", "on", **_SMOKER),
    thing("timer.grill", "Grill Timer", None, "active"),
    thing("sensor.propane_level", "Propane Tank Level", "patio", "46", dict(PERCENT), **_BOTTLE),
    thing("sensor.propane_weight", "Propane Tank Weight", "patio", "9", {"unit_of_measurement": "lb"}, device_class="weight", **_BOTTLE),
    thing("sensor.oil_tank", "Heating Oil Tank", None, "62", dict(PERCENT)),
    *(thing(f"light.patio_{at}", f"Patio String {at}", "patio", attributes=dict(_WARM)) for at in (1, 2, 3)),
    thing("media_player.patio", "Patio", "patio", "playing", {"supported_features": 4 + 512 + 2048 + 131072}, device_class="speaker"),
    thing("cover.patio_gate", "Patio Gate", "patio", "closed", device_class="gate"),
    # the family
    thing("calendar.mia", "Mia", None, "off"),
    thing("calendar.leo", "Leo", None, "off"),
    thing("calendar.birthdays", "Birthdays", None, "off"),
    # health
    thing("sensor.glucose", "Dexcom Glucose Value", None, "124", {"unit_of_measurement": "mg/dL"}, **_SUGAR),
    thing("sensor.cat_weight", "Cat Weight", None, "9.4", {"unit_of_measurement": "lb"}, device_class="weight", **_SCALE),
    # the lab
    _cpu("proxmox", "Proxmox", "34"), _cpu("nas", "NAS", "12"),
    thing("sensor.rack_power", "Rack Power", None, "184", {"unit_of_measurement": "W"}, device_class="power", **_RACK),
    thing("switch.pi_hole", "Pi-hole", None, "on", **_HOLE),
    thing("sensor.pi_hole_share", "Pi-hole Ads Percentage Blocked Today", None, "18.4", dict(PERCENT), **_HOLE),
    thing("switch.adguard_parental", "AdGuard Home Parental Control", None, "off", **_GUARD),
    *(thing(f"sensor.ink_{key}", f"OfficeJet Pro {key.title()} Ink", "office", now, dict(PERCENT), **_INKS)
      for key, now in (("black", "71"), ("cyan", "44"), ("magenta", "12"), ("yellow", "60"))),
]
# The rest of the baby's room: the house before has its camera, lamps and shade.
NURSERY = [
    thing("climate.crib", "Nursery Thermostat", "nursery", "heat", {"supported_features": 1}),
    thing("media_player.crib", "Nursery Speaker", "nursery", "idle", dict(PLAYS), device_class="speaker"),
]


def subjects_home(without: tuple[str, ...] = ()) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    """The rows and the states, in the order Home Assistant lists them."""
    rows, states = pages_home(without)
    have = {row["id"] for row in rows}
    more = [pair for pair in [*SUBJECTS, *NURSERY] if pair[0]["id"] not in without and pair[0]["id"] not in have]
    rows = sorted([*rows, *(dict(row) for row, _ in more)], key=lambda row: (row["name"].casefold(), row["id"]))
    return rows, {**states, **{row["id"]: state for row, state in more}}
