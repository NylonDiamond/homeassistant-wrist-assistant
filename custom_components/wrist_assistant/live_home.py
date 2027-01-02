"""What a home has, read for the ready-made pages of live tiles.

:class:`Home` takes the plain rows of ``home_areas.home_entities`` (with the
integration each comes from), every state, the areas and floors and the Energy
settings, and answers what ``live_pages.py`` asks: the rooms, the busiest
first; the front door, the thermostat of the whole home, the main bedroom, a
car, the machines that wash, the shopping list. Nothing here knows a page.

Rules that hold for all of it:

- only what a person sees: nothing hidden, disabled, diagnostic or for setup,
  and nothing that Home Assistant only remembers (``restored``);
- one of each: no light group beside its lamps, no second player of one
  speaker, one picture of a camera that gives several;
- the best guess first, then by name. What is offline goes behind what is
  not. Nothing is picked by what is on right now, but for the plugs, where
  what uses the most comes first;
- words in names are read in English, as the table of live tiles reads them.

Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

import re
from collections import defaultdict
from collections.abc import Collection, Iterable, Mapping, Sequence
from functools import cached_property
from typing import Any

from .live_tiles import (
    FACES,
    OUTSIDE_WORDS,
    auto_choice,
    device_class,
    domain_of,
    energy_found,
    face_fits,
    first_face,
    has_word,
    is_numeric,
    name_text,
    plain_words,
    role_found,
)
from .ready_page import MUSIC_ASSISTANT, light_dims, room_rows, short_name
from .starter_page import _area_order, _kind

Row = Mapping[str, Any]

SHADE_CLASSES = frozenset({"awning", "blind", "curtain", "damper", "shade", "shutter", "window"})
# What a routine opens and closes: a damper and a window are not shades to it.
ROUTINE_SHADE_CLASSES = frozenset({"awning", "blind", "curtain", "shade", "shutter"})
GATE_CLASSES = frozenset({"garage", "gate", "door"})
DOOR_CLASSES = frozenset({"door", "opening", "garage_door"})
OPENING_CLASSES = DOOR_CLASSES | {"window"}
AIR_CLASSES = (
    "carbon_dioxide", "pm25", "volatile_organic_compounds", "volatile_organic_compounds_parts", "aqi", "pm10",
)

# A door that is no way into the house (``house.py`` ``_NOT_A_DOOR``).
_NOT_A_DOOR = (
    "fridge", "refrigerator", "freezer", "oven", "dishwasher", "mailbox", "washer", "dryer", "microwave", "cabinet",
)
# A temperature that is not a room's.
_NOT_A_ROOM = (
    "fridge", "refrigerator", "freezer", "oven", "kettle", "stove", "grill", "smoker", "meat", "probe", "cpu", "gpu",
    "processor", "chip", "device", "battery", "water", "boiler", "washer", "dryer", "dishwasher", "server", "router",
    "disk", "plug", "outlet", "phone", "outside", "outdoor", "target", "setpoint", "feels like", "dew point", "flow",
    "printer", "nozzle", "bed", "pool", "spa", "hot tub", "aquarium", "tank", "sauna", "soil",
)

# A room's kind by a word its name has, or starts with; the first that fits.
_ROOM_KINDS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("bath", ("bath", "shower", "toilet", "powder", "wc", "ensuite")),
    ("kitchen", ("kitchen",)),
    ("living", ("living", "family", "lounge", "sitting", "den", "tv", "media", "great")),
    ("bedroom", ("bed", "nursery", "guest", "kid", "master", "primary")),
    ("dining", ("dining",)),
    ("office", ("office", "study")),
    ("hall", ("hall", "entry", "entrance", "foyer", "stair", "landing")),
)
# How many things more than it has a room counts for: the rooms people live
# in come first, unless another one has far more to it.
_ROOM_WEIGHT = {"living": 10, "kitchen": 9, "bedroom": 5, "dining": 3, "office": 3}

# Integrations that are cars and nothing else.
_CAR_PLATFORMS = frozenset(
    {
        "audiconnect", "bmw_connected_drive", "bmw_cardata", "fordpass", "hyundai_kia_connect", "jlrincontrol", "kia_uvo",
        "mbapi2020", "mercedesme", "myskoda", "nissan_connect", "nissan_leaf", "onstar", "onstar2mqtt", "polestar_api",
        "porscheconnect", "psa_car_controller", "renault", "rivian", "smartcar", "stellantis_vehicles", "subaru",
        "tesla_custom", "tesla_fleet", "teslemetry", "tessie", "toyota", "toyota_na", "volkswagencarnet", "volvo",
        "volvooncall", "mazda", "lucid", "vw_id_connect",
    }
)
# How the names of scenes for every room begin. A person had to put them in one.
_WHOLE_HOME = ("whole home ", "whole house ", "entire home ", "entire house ", "all rooms ")
_CAR_WORDS = ("car", "vehicle", "ev", "truck", "suv")
# These have a battery and a place too.
_NOT_A_CAR = ("phone", "iphone", "watch", "tablet", "ipad", "pixel", "galaxy", "bike", "scooter", "tag", "tracker", "airtag")
_PHONE_PLATFORMS = frozenset({"mobile_app", "icloud", "icloud3", "google_find_my", "find_my", "life360", "tile", "wrist_assistant"})

# Words that say nothing without a room in front.
_PLAIN_WORDS = frozenset(
    (
        "light lights lamp lamps shade shades blind blinds curtain curtains window windows door doors lock fan "
        "thermostat climate temperature humidity tv camera speaker sensor contact motion plug outlet switch purifier "
        "humidifier dehumidifier ac heater vacuum player remote valve sprinkler leak smoke pump filter alarm 1 2 3 4 5 6 7 8 9"
    ).split()
)

# Whatever has one of these in its name is never run by one touch: a door, a
# gate, a garage, to unlock and to open, also as an entity id spells them.
_OPENS = (
    "unlock", "open", "garage", "gate", "door", "lock", "disarm", "alarm",
    # German
    "tür", "tuer", "türen", "tueren", "haustur", "garagentur", "tor", "tore", "garagen", "öffnen", "oeffnen", "offnen",
    "aufschließen", "aufschliessen", "aufsperren", "entriegeln", "entsperren",
    # French
    "porte", "portes", "portail", "portillon", "ouvrir", "ouvre", "ouverture", "déverrouiller", "deverrouiller",
    "déverrouillage", "deverrouillage",
    # Spanish
    "puerta", "puertas", "portón", "porton", "verja", "garaje", "cochera", "abrir", "abre", "desbloquear",
    # Italian
    "porta", "portone", "cancello", "cancelletto", "aprire", "apri", "apertura", "sbloccare", "sblocca",
    # Dutch
    "deur", "deuren", "poort", "poorten", "hek", "openen", "ontgrendelen", "ontgrendel",
    # Portuguese
    "portas", "portão", "portao", "garagem", "destrancar",
    # Swedish, Danish and Norwegian
    "dörr", "dörren", "dorr", "dør", "døren", "dor", "port", "porten", "garageport", "garasjeport", "grind", "grinden",
    "låge", "garasje", "öppna", "oppna", "åbn", "åbne", "abne", "åpne", "apne", "lås upp", "las upp", "lås op", "las op",
    "lås opp", "las opp",
    # Polish
    "drzwi", "brama", "bramę", "brame", "bramka", "furtka", "garaż", "garaz", "otwórz", "otworz", "otwieranie", "otwarcie",
    "odblokuj",
)
# A word of German, Dutch, Swedish, Danish or Norwegian that ends in a door or
# a gate: Garagentor, Haustür, Tuinpoort, Ytterdörr, and what opens one. Not a
# motor, a monitor, a ventilator, a projector, an office (kontor) or big (stor).
_OPENS_AT_THE_END = re.compile(
    r"(?:tür|tuer|deur|poort|dörr|dør|öffner|oeffner|opener"
    r"|(?<!mo)(?<!ro)(?<!kon)(?<![aiuc])(?<![aeiou]k)(?<! s)tor) "
)

_STATE_WORDS = ("state", "status", "job", "operation")
# What a timer for food is called.
COOKS = ("dinner", "kitchen", "cooking", "cook", "oven", "pasta", "rice", "egg", "eggs", "pizza", "food", "stove", "tea")
NOT_A_TIMER = ("motion", "light", "lights", "delay", "irrigation", "sprinkler", "automation", "occupancy", "presence")
# The keys of the Energy settings' battery that name a sensor of it: in total, or
# per direction (Home Assistant 2026.12).
_BATTERY_METERS = (
    "stat_energy_from", "stat_energy_to", "stat_rate",
    "stat_energy_from_grid", "stat_energy_from_solar", "stat_energy_to_home", "stat_energy_to_grid",
)


def _name(row: Row) -> str:
    name = row.get("name")
    return name if isinstance(name, str) and name else row["id"]


# The looks of one lock. A door sensor of the same room is this door's only when
# its name says which door it is: the wrong one would say that the house stands
# open. The panel has the same faces and words (``live-home.ts``).
_ONE_LOCK = frozenset({"lock", "bolt", "letin", "streetdoor", "keypins"})
_ANY_DOOR = frozenset(
    ("door", "lock", "smart", "deadbolt", "bolt", "the", "sensor", "contact", "opening", "gate", "garage")
)
# The looks of every lock of the house: one in no room may be a car's.
_EVERY_LOCK = frozenset({"alldoors", "housefront", "doorplan"})
_WORD = re.compile(r"[^\W_]+")

_TELLS_OF_SOMEBODY = ("phone", "iphone", "pixel", "galaxy", "distance", "travel time", "eta")


def _first(rows: Sequence[Row]) -> Row | None:
    return rows[0] if rows else None


def room_kind(name: str) -> str | None:
    """What a room is, by its name: ``living``, ``kitchen``, ``bedroom``,
    ``bath``, ``dining``, ``office``, ``hall`` or None."""
    words = name.casefold().replace("-", " ").split()

    def says(start: str) -> bool:
        if len(start) > 3:
            return any(word.startswith(start) for word in words)
        return any(word in (start, f"{start}s", f"{start}room") for word in words)

    return next((kind for kind, starts in _ROOM_KINDS if any(map(says, starts))), None)


def opens(row: Row) -> bool:
    """Whether its name has to do with a door, a gate or an alarm."""
    text = name_text(row)
    return has_word(text, _OPENS) or _OPENS_AT_THE_END.search(plain_words(text)) is not None


class Home:
    def __init__(
        self,
        rows: Iterable[Mapping[str, Any]],
        states: Mapping[str, Mapping[str, Any]],
        areas: Iterable[Mapping[str, Any]],
        floors: Iterable[Mapping[str, Any]] = (),
        energy: Mapping[str, Any] | None = None,
        book: Mapping[str, Sequence[str]] | None = None,
        hourly: Collection[str] = (),
    ) -> None:
        # The prices of power that change through the day
        # (``prices.async_has_hours``), of those somebody asked about.
        self.hourly = frozenset(hourly)
        # Who is in the family book (by id alone, ``FamilyBook.ids``); None in a
        # home that keeps none.
        self.book = book
        areas = [area for area in areas if isinstance(area.get("id"), str)]
        self.area_names: dict[str, str] = {area["id"]: str(area.get("name") or area["id"]) for area in areas}
        self._area_place = {area_id: at for at, area_id in enumerate(_area_order(floors, areas))}
        self.state_ids: frozenset[str] = frozenset(states)
        every: dict[str, dict[str, Any]] = {}
        for row in rows:
            entity_id = row.get("id")
            if not isinstance(entity_id, str) or "." not in entity_id or entity_id in every:
                continue
            found = states.get(entity_id)
            found = found if isinstance(found, Mapping) else {}
            attributes = found.get("attributes")
            every[entity_id] = {
                **row,
                "name": _name(row),
                "area_id": row.get("area_id") if row.get("area_id") in self.area_names else None,
                "device_class": device_class(row) or None,
                "state": str(found.get("state") or ""),
                "attributes": attributes if isinstance(attributes, Mapping) else {},
            }
        # Every row, for what a tile finds by itself; and what a page may show.
        self.all = list(every.values())
        self.by_id: dict[str, Row] = every
        self.states = states
        shown = [
            row
            for row in self.all
            if _kind(row, (domain_of(row["id"]),)) and row["attributes"].get("restored") is not True
        ]
        shown.sort(key=lambda row: (row["state"] == "unavailable", row["name"].casefold(), row["id"]))
        self._groups: dict[str, list[Row]] = defaultdict(list)
        for row in shown:
            if isinstance(row.get("device_id"), str) and row["device_id"]:
                self._groups[row["device_id"]].append(row)
        self.cars: list[dict[str, Any]] = self._find_cars()
        car_devices = {car["device"] for car in self.cars}
        self.rows = [row for row in shown if row.get("device_id") not in car_devices]
        # The same by domain, each with its place in the order, as a page asks
        # a hundred times; and every row by its area and by its device.
        self._by_domain: dict[str, list[tuple[int, Row]]] = defaultdict(list)
        for at, row in enumerate(self.rows):
            self._by_domain[domain_of(row["id"])].append((at, row))
        self._in_area: dict[str, list[Row]] = defaultdict(list)
        self._on_device: dict[str, list[Row]] = defaultdict(list)
        for row in self.all:
            if row["area_id"]:
                self._in_area[row["area_id"]].append(row)
            if row.get("device_id"):
                self._on_device[row["device_id"]].append(row)
        self.energy = isinstance(energy, Mapping) and bool(energy.get("energy_sources"))
        self.meters = bool(energy.get("device_consumption")) if isinstance(energy, Mapping) else False
        self._energy = energy if isinstance(energy, Mapping) else None
        self._found: dict[tuple[str, str, str | None], list[Row]] = {}
        self._things: dict[str, int] = {
            area_id: len(room_rows(area_id, self.rows, states)) for area_id in self.area_names
        }

    # ── picking ──────────────────────────────────────────────────────────

    def of(self, *domains: str, classes: Collection[str] | None = None, area: str | None = None) -> list[Row]:
        """What the house has of these domains, by name; never a car's."""
        found = [
            one
            for domain in dict.fromkeys(domains)
            for one in self._by_domain.get(domain, ())
            if (classes is None or (one[1]["device_class"] or "") in classes)
            and (area is None or one[1]["area_id"] == area)
        ]
        if len(domains) > 1:
            found.sort(key=lambda one: one[0])
        return [row for _, row in found]

    def guards(self, domain: str, classes: Collection[str] | None = None) -> list[Row]:
        """:meth:`of`, for what may cry for help: also those whose
        integration is not loaded yet, as while Home Assistant starts. They
        come last, and never a car's."""
        cars = {car["device"] for car in self.cars}
        asleep = [
            row
            for row in self.all
            if row["attributes"].get("restored") is True
            and _kind(row, (domain,))
            and (classes is None or (row["device_class"] or "") in classes)
            and row.get("device_id") not in cars
        ]
        return [*self.of(domain, classes=classes), *sorted(asleep, key=lambda row: (row["name"].casefold(), row["id"]))]

    def by_room(self, rows: Iterable[Row]) -> list[Row]:
        """The rows of the busiest room first, those in no room last."""
        place = {area_id: at for at, area_id in enumerate(self.rooms)}
        return sorted(rows, key=lambda row: place.get(row["area_id"], len(place)))

    def places(self, row: Row | None = None, area: str | None = None) -> dict[str, list[Row]]:
        """Where a tile of ``row``, or of a room, looks for its roles
        (``live_tiles.role_found``)."""
        device = row.get("device_id") if row is not None else None
        area = row.get("area_id") if row is not None else area
        return {
            "device": self._on_device.get(device or "", []),
            "area": self._in_area.get(area or "", []),
            "home": self.all,
        }

    def found(self, face: str, role: str, area: str | None = None) -> list[Row]:
        """What a tile with no single entity finds for a role by itself: of
        the room ``area``, or of the whole home. A tile that is to find the
        same later needs no list of its own."""
        key = (face, role, area)
        if key not in self._found:
            ids = self.fills(face, role, self.tile_places(face, area=area))
            self._found[key] = [self.by_id[entity_id] for entity_id in ids if entity_id in self.by_id]
        return self._found[key]

    def tile_places(
        self, face: str, picked: Mapping[str, Any] | None = None, area: str | None = None
    ) -> dict[str, list[Row]]:
        """:meth:`places` for a tile with no single entity, whose own device is
        the one of what was ``picked`` for it, else of the one thing it needs
        (a pet, then the flap on the pet's device)."""
        places = self.places(area=area)
        roles = FACES[face]["with"]
        ids = [
            one if isinstance(one, str) else next(iter(one), None)
            for role in roles
            if role["needed"] and (one := (picked or {}).get(role["role"]))
        ]
        needed = [role["role"] for role in roles if role["needed"] and not role["many"] and "home" in role["find"]]
        if not ids and len(needed) == 1:
            ids = role_found(face, needed[0], {"home": places["home"]})
        for entity_id in ids[:1]:
            device = self.by_id.get(entity_id or "", {}).get("device_id")
            places["device"] = self._on_device.get(device or "", [])
        return places

    def fills(
        self, face: str, role: str, places: Mapping[str, Sequence[Row]], own: Row | None = None
    ) -> list[str]:
        """``live_tiles.role_found`` with what the words of the table cannot
        say, as the panel and the apps do it on the tile itself."""
        if role == "door" and own is not None and face in _ONE_LOCK:
            door = _which_door(own)
            beside = [row for row in places.get("area", ()) if door and door <= _which_door(row)]
            return role_found(face, role, {**places, "area": beside}, own)
        ids = role_found(face, role, places, own, self.energy_ids)
        if face in _EVERY_LOCK:
            return [
                one for one in ids
                if domain_of(one) not in ("lock", "cover") or self.by_id.get(one, {}).get("area_id") is not None
            ]
        return ids

    def energy_ids(self, role: str) -> list[str]:
        """What the Energy settings name for a role (``live_tiles.energy_found``)."""

        def beside(meter: str) -> list[Row]:
            device = self.by_id.get(meter, {}).get("device_id")
            return self._on_device.get(device or "", [])

        return energy_found(role, self._energy, beside)

    @cached_property
    def sources(self) -> frozenset[str]:
        """The kinds of source the Energy settings name: ``grid``, ``solar``,
        ``battery``, ``gas``, ``water``."""
        found = (self._energy or {}).get("energy_sources")
        rows = found if isinstance(found, list) else []
        return frozenset(row["type"] for row in rows if isinstance(row, Mapping) and isinstance(row.get("type"), str))

    @cached_property
    def home_battery(self) -> Row | None:
        """What says how full the battery of the house is: on the device of
        the one in the Energy settings, else one named so."""
        found = (self._energy or {}).get("energy_sources")
        meters = [
            row.get(key)
            for row in (found if isinstance(found, list) else ())
            if isinstance(row, Mapping) and row.get("type") == "battery"
            for key in _BATTERY_METERS
        ]
        devices = {self.by_id[one].get("device_id") for one in meters if isinstance(one, str) and one in self.by_id} - {None, ""}
        rows = [
            row
            for row in self.of("sensor", classes={"battery"})
            if is_numeric(row) and not has_word(name_text(row), ("health", "reserve", "module", "cell"))
        ]
        own = [row for row in rows if row.get("device_id") in devices]
        named = [row for row in rows if has_word(self.text(row), ("powerwall", "home battery", "house battery", "battery storage"))]
        return _first(own or named)

    def text(self, row: Row) -> str:
        """The words a thing is known by: its name, its id, its device's name
        and its room's."""
        return f"{name_text(row)} {row.get('device_name') or ''} {self.area_names.get(row['area_id'] or '', '')}"

    def named(self, *domains: str, words: Collection[str], classes: Collection[str] | None = None) -> list[Row]:
        """What the house has of these domains with one of the words in its
        name, its device's or its room's."""
        return [row for row in self.of(*domains, classes=classes) if has_word(self.text(row), words)]

    # ── rooms ────────────────────────────────────────────────────────────

    def is_outside(self, area_id: str | None) -> bool:
        return area_id is not None and has_word(self.area_names[area_id], OUTSIDE_WORDS)

    def kind_of(self, area_id: str | None) -> str | None:
        return room_kind(self.area_names[area_id]) if area_id is not None else None

    @cached_property
    def rooms(self) -> list[str]:
        """Every area: the busiest first, the ones outside last."""

        def key(area_id: str) -> tuple[Any, ...]:
            weight = _ROOM_WEIGHT.get(self.kind_of(area_id) or "", 0)
            return (
                self.is_outside(area_id),
                -(self._things[area_id] + weight),
                -weight,
                self._area_place[area_id],
            )

        return sorted(self.area_names, key=key)

    def lit_rooms(self) -> list[str]:
        """The rooms with a light in them."""
        lit = {row["area_id"] for row in self.lights()}
        return [area_id for area_id in self.rooms if area_id in lit]

    def rooms_of(self, kind: str) -> list[str]:
        """The rooms of a kind, the best guess first. Of bedrooms the main
        one is first, a child's and a guest's last."""
        rooms = [area_id for area_id in self.rooms if self.kind_of(area_id) == kind and not self.is_outside(area_id)]
        if kind == "bedroom":

            def key(area_id: str) -> int:
                name = self.area_names[area_id]
                if has_word(name, ("master", "main", "primary", "our", "parents")):
                    return 0
                if has_word(name, ("guest", "kid", "kids", "nursery", "spare")):
                    return 3
                return 1 if name.casefold() == "bedroom" else 2

            rooms.sort(key=key)
        return rooms

    def rooms_for(self, *starts: str) -> list[str]:
        """The rooms inside to choose from for a page of one room, the best
        guess first: a room whose name has a word that starts so, one with a
        thing named so, then a bedroom that is not the main one. A room counts
        when it has a light or such a name."""
        lit = set(self.lit_rooms())
        things = {
            row["area_id"]
            for row in self.of("light", "camera", "sensor", "binary_sensor", "number")
            if has_word(name_text(row), starts)
        }
        beds = self.rooms_of("bedroom")[1:]

        def rank(area_id: str) -> int:
            words = self.area_names[area_id].casefold().replace("-", " ").split()
            if any(word.startswith(starts) for word in words):
                return 0
            return 1 if area_id in things else 2 if area_id in beds else 3

        return sorted(
            (area_id for area_id in self.rooms if not self.is_outside(area_id) and (area_id in lit or rank(area_id) < 2)),
            key=rank,
        )

    def label(self, row: Row, in_room: bool = False) -> str:
        """A thing's name without its room in front. Outside its own room's
        page or heading a name that says nothing alone keeps the room:
        "Kitchen Window", but "Left Shade"."""
        room = self.area_names.get(row["area_id"] or "", "")
        short = short_name(row["name"], room)
        if in_room or short == row["name"]:
            return short
        return row["name"] if all(word in _PLAIN_WORDS for word in short.casefold().split()) else short

    # ── lights ───────────────────────────────────────────────────────────

    def lights(self, area: str | None = None) -> list[Row]:
        """Every lamp by name: no group whose lamps are all here too."""
        return [row for row in self._lamps if area is None or row["area_id"] == area]

    @cached_property
    def _lamps(self) -> list[Row]:
        rows = self.of("light")
        ids = {row["id"] for row in rows}

        def is_group(row: Row) -> bool:
            members = row["attributes"].get("entity_id")
            return (
                isinstance(members, (list, tuple, set))
                and bool(members)
                and all(member in ids and member != row["id"] for member in members)
            )

        return [row for row in rows if not is_group(row)]

    def lamps(self, area: str) -> list[Row]:
        """A room's lights for an evening in it: the sofa's first, the one on
        the ceiling last."""

        def key(row: Row) -> int:
            text = name_text(row)
            if has_word(text, ("ceiling", "main", "overhead", "pendant", "chandelier", "fan")):
                return 3
            if has_word(text, ("sofa", "couch", "floor")):
                return 0
            return 1 if has_word(text, ("shelf", "strip", "tv", "lamp", "bias", "backlight", "table")) else 2

        return sorted(self.lights(area), key=lambda row: (not light_dims(row["attributes"]), key(row)))

    def cook_lights(self, area: str) -> list[Row]:
        """A kitchen's lights, those over the work first."""
        words = ("island", "counter", "worktop", "under cabinet", "cabinet", "stove", "sink")
        return sorted(self.lights(area), key=lambda row: not has_word(name_text(row), words))

    def main_light(self, area: str) -> Row | None:
        """The one light that lights a room."""
        return _first(
            sorted(self.lights(area), key=lambda row: not has_word(name_text(row), ("ceiling", "main", "overhead")))
        )

    # ── doors, windows and what is locked ────────────────────────────────

    def locks(self) -> list[Row]:
        """The house's locks, the front door first. One in no room is left
        out when another has one, as Lock Up does: it may be a car's."""
        rows = self.of("lock")
        placed = [row for row in rows if row["area_id"] is not None]
        return sorted(placed or rows, key=_door_rank)

    def gates(self, *classes: str) -> list[Row]:
        """Garage doors, then gates and doors that open by themselves."""
        order = ("garage", "gate", "door")
        rows = self.of("cover", classes=classes or GATE_CLASSES)
        return sorted(rows, key=lambda row: order.index(row["device_class"]))

    def openings(self) -> list[Row]:
        """The sensors on doors and windows: windows first, then doors. One
        that only says what a lock or a garage door says already is not
        there, nor one of a fridge."""
        held = [*self.locks(), *self.gates()]
        said = {row["device_id"] for row in held if row.get("device_id")}
        names = [" ".join(w for w in _words(row) if w not in ("lock", "smart")) for row in held]

        def is_said(row: Row) -> bool:
            if row["device_class"] == "window":
                return False
            text = " ".join(_words(row))
            return row.get("device_id") in said or any(name and (text == name or text.startswith(name + " ")) for name in names)

        rows = [row for row in self.way_in() if not is_said(row)]
        return sorted(rows, key=lambda row: row["device_class"] != "window")

    def way_in(self) -> list[Row]:
        """Every door and window sensor of the house itself."""
        return [
            row
            for row in self.of("binary_sensor", classes=OPENING_CLASSES)
            if not has_word(f"{name_text(row)} {row.get('device_name') or ''}", _NOT_A_DOOR)
        ]

    def not_the_house(self) -> list[str]:
        """The doors and locks a watch over the house never asks about: a
        fridge's, a car's."""
        fine = {row["id"] for row in [*self.way_in(), *self.locks(), *self.gates()]}
        return sorted(
            row["id"]
            for row in self.all
            if row["id"] not in fine
            and (
                domain_of(row["id"]) == "lock"
                or (domain_of(row["id"]) == "binary_sensor" and row["device_class"] in OPENING_CLASSES)
                or (domain_of(row["id"]) == "cover" and row["device_class"] in GATE_CLASSES)
            )
        )

    def shades(self, area: str | None = None, classes: Collection[str] = SHADE_CLASSES) -> list[Row]:
        """Shades, blinds and curtains, and a cover that never said what it
        is, those of the busiest room first."""
        return self.by_room(self.of("cover", classes={*classes, ""}, area=area))

    # ── cameras, players, TVs ────────────────────────────────────────────

    def cameras(self) -> list[Row]:
        """Every camera once: the front door's first, then the drive, the
        yard, the rest outside, then the rooms."""
        robots = {row.get("device_id") for row in self.of("vacuum", "lawn_mower")} - {None}
        best: dict[str, tuple[int, int, Row]] = {}
        for at, row in enumerate(self.of("camera")):
            if row.get("device_id") in robots or has_word(name_text(row), ("map",)):
                continue
            small = has_word(name_text(row), ("sub", "low", "medium", "fluent", "snapshot", "snapshots", "package", "insecure"))
            found = (int(small), at, row)
            key = row.get("device_id") or row["id"]
            if key not in best or found[:2] < best[key][:2]:
                best[key] = found
        rows = [row for *_, row in sorted(best.values(), key=lambda one: one[1])]
        return sorted(rows, key=self._camera_rank)

    def _camera_rank(self, row: Row) -> int:
        text = name_text(row)
        if has_word(text, ("doorbell", "front door")) or row["attributes"].get("device_class") == "doorbell":
            return 0
        if has_word(text, ("front",)):
            return 1
        if has_word(text, ("driveway", "drive", "garage")):
            return 2
        if has_word(text, ("yard", "backyard", "garden", "patio", "back", "side", "porch", "deck", "pool", "gate")):
            return 3
        return 4 if self.is_outside(row["area_id"]) else 5

    def outside_cameras(self) -> list[Row]:
        """The cameras that look around the house, the yard's first."""
        rank = {3: 0, 2: 1, 1: 2, 0: 3, 4: 4}
        rows = [
            row
            for row in self.cameras()
            if self._camera_rank(row) < 5 and (row["area_id"] is None or self.is_outside(row["area_id"]) or self._camera_rank(row) in (0, 1))
        ]
        return sorted(rows, key=lambda row: rank[self._camera_rank(row)])

    def tvs(self) -> list[Row]:
        """The TVs, the living room's first."""
        rows = self.by_room(self.of("media_player", classes={"tv"}))
        return sorted(rows, key=lambda row: (row["state"] == "unavailable", self.kind_of(row["area_id"]) != "living"))

    def tv_remote(self, tv: Row) -> Row | None:
        """The remote that belongs to a TV: of its device, of its name, or
        the only one in its room."""
        remotes = self.of("remote")
        own = [row for row in remotes if row.get("device_id") and row["device_id"] == tv.get("device_id")]
        named = [row for row in remotes if row["id"].split(".", 1)[1] == tv["id"].split(".", 1)[1]]
        near = [row for row in remotes if tv["area_id"] and row["area_id"] == tv["area_id"]]
        return _first(own or named or (near if len(near) == 1 else []))

    def has_keys(self, tv: Row) -> bool:
        """Whether the app has arrows for the TV: a remote, or one it talks
        to without."""
        return self.tv_remote(tv) is not None or tv.get("platform") == "webostv"

    def speaker(self, area: str | None = None) -> Row | None:
        """The speaker of a room, or of the busiest room that has one: Music
        Assistant's before the same one's own."""
        return _first(self.speakers(area))

    def speakers(self, area: str | None = None) -> list[Row]:
        """Every speaker once, those of the busiest room first."""
        return [row for at, row in self._speakers if area is None or at == area]

    @cached_property
    def _speakers(self) -> list[tuple[str | None, Row]]:
        """Each speaker with its room, those that say they are one before a film
        box or a receiver. Music Assistant puts its players in no room, so one
        of the same name as a speaker in just one room is that one."""
        rows = [
            row
            for row in self.of("media_player")
            if row["device_class"] != "tv" and not has_word(row["name"], ("tv",))
        ]
        rows.sort(
            key=lambda row: (
                row["state"] == "unavailable",
                row.get("platform") != MUSIC_ASSISTANT,
                row["area_id"] is None,
                row["device_class"] != "speaker",
            )
        )
        rooms: dict[str, set[str]] = defaultdict(set)
        for row in rows:
            if row["area_id"] is not None:
                rooms[row["name"].casefold()].add(row["area_id"])
        once: dict[tuple[str | None, str], Row] = {}
        for row in rows:
            name = row["name"].casefold()
            at = row["area_id"]
            if at is None and len(rooms[name]) == 1:
                (at,) = rooms[name]
            once.setdefault((at, name), row)
        place = {area_id: at for at, area_id in enumerate(self.rooms)}
        return sorted(((at, row) for (at, _), row in once.items()), key=lambda one: place.get(one[0], len(place)))

    # ── warm, cold and air ───────────────────────────────────────────────

    def climates(self) -> list[Row]:
        """The thermostats, the one for the whole home first."""

        def key(row: Row) -> int:
            text = name_text(row)
            # It warms water, not a room.
            if has_word(text, ("pool", "spa", "hot tub", "jacuzzi", "whirlpool")):
                return 4
            if has_word(text, ("home", "house", "whole home", "main", "central")):
                return 0
            kind = self.kind_of(row["area_id"])
            return {"living": 1, "hall": 2, None: 2}.get(kind, 3)

        return sorted(self.by_room(self.of("climate")), key=key)

    def temperatures(self) -> list[Row]:
        """One for each room inside: the sensor named for it, else its first
        one, else its thermostat. What heats a sauna or a pool is no room's."""
        found = []
        for area_id in self.rooms:
            if self.is_outside(area_id):
                continue
            sensors = [
                row
                for row in self.of("sensor", classes={"temperature"}, area=area_id)
                if not has_word(name_text(row), _NOT_A_ROOM)
            ]
            room = self.area_names[area_id]
            sensors.sort(key=lambda row: short_name(row["name"], room).casefold() not in ("temperature", room.casefold()))
            warms = [row for row in self.of("climate", area=area_id) if not has_word(name_text(row), _NOT_A_ROOM)]
            row = _first(sensors) or _first(warms)
            if row is not None:
                found.append(row)
        return found

    def air(self) -> list[Row]:
        """The air sensors, one of a kind for a room, CO2 first; with none of
        those the first humidity."""
        seen: set[tuple[Any, ...]] = set()
        found = []
        for kind in AIR_CLASSES:
            for row in self.by_room(self.of("sensor", classes={kind})):
                key = (kind, row["area_id"], None if row["area_id"] else row["id"])
                if key not in seen and not self.is_outside(row["area_id"]) and is_numeric(row):
                    seen.add(key)
                    found.append(row)
        damp = [
            row
            for row in self.by_room(self.of("sensor", classes={"humidity"}))
            if not self.is_outside(row["area_id"]) and not has_word(name_text(row), _NOT_A_ROOM)
        ]
        return found or damp[:1]

    def freezer(self) -> Row | None:
        return _first([row for row in self.of("sensor", classes={"temperature"}) if has_word(name_text(row), ("freezer",))])

    # ── the day ──────────────────────────────────────────────────────────

    def weather(self) -> Row | None:
        return _first(
            sorted(
                self.of("weather"),
                key=lambda row: (row["state"] == "unavailable", not has_word(name_text(row), ("home", "forecast home"))),
            )
        )

    def calendars(self) -> list[Row]:
        """The shared one first; holidays, birthdays and bins last."""

        def key(row: Row) -> int:
            text = name_text(row)
            if has_word(text, ("holiday", "holidays", "birthday", "birthdays", "garbage", "waste", "trash", "bins", "week numbers", "contacts")):
                return 2
            return 0 if has_word(text, ("family", "shared", "home", "house", "household")) else 1

        return sorted(self.of("calendar"), key=key)

    def shopping(self) -> Row | None:
        """The shopping list, else the first list there is."""
        return _first(
            sorted(self.of("todo"), key=lambda row: not has_word(name_text(row), ("shopping", "groceries", "grocery", "shopping list")))
        )

    def timers(self) -> list[Row]:
        """The timers a cook sets; those that only serve an automation when
        there are no others. One that runs comes first, then a paused one."""
        rows = sorted(self.of("timer"), key=lambda row: {"active": 0, "paused": 1}.get(row["state"], 2))
        return [row for row in rows if not has_word(name_text(row), NOT_A_TIMER)] or rows

    def cook_timers(self) -> list[Row]:
        """The timers for a kitchen: the one for the pasta before the one that
        says when the children go to bed."""
        rooms = self.rooms_of("kitchen")
        return sorted(self.timers(), key=lambda row: not (row["area_id"] in rooms or has_word(name_text(row), COOKS)))

    def people(self) -> list[Row]:
        return self.of("person")

    def belongings(self, person: Row) -> list[Row]:
        """What tells about one person: the things of the phone they are
        followed with, and those that carry their name and tell of a phone or
        of a way home. Never a car's."""
        trackers = person["attributes"].get("device_trackers")
        phones = {
            self.by_id[one].get("device_id")
            for one in (trackers if isinstance(trackers, (list, tuple)) else ())
            if one in self.by_id
        } - {None, ""}
        first = person["name"].split()[:1]
        return [
            row
            for row in self.rows
            if row.get("device_id") in phones
            or (has_word(name_text(row), first) and has_word(name_text(row), _TELLS_OF_SOMEBODY))
        ]

    def scenes(self, area: str | None) -> list[Row]:
        """The scenes of a room, the usual ones first, without those of the
        whole home unless it has no others; of None those of the whole home,
        else the scenes in no room, else all. None that opens something: a
        tap starts a scene at once."""
        words = ("relax", "bright", "dinner", "movie", "focus", "night")
        same = {"relax": ("relax", "calm", "cozy"), "bright": ("bright", "day"), "dinner": ("dinner", "evening"),
                "movie": ("movie", "film", "cinema"), "focus": ("focus", "work", "read"), "night": ("night", "sleep", "bedtime")}

        def key(row: Row) -> int:
            return next((at for at, word in enumerate(words) if has_word(name_text(row), same[word])), len(words))

        rows = [row for row in self.of("scene") if not opens(row)]
        whole = [row for row in rows if row["name"].casefold().startswith(_WHOLE_HOME)]
        if area is not None:
            rows = [row for row in rows if row["area_id"] == area]
            rows = [row for row in rows if row not in whole] or rows
        else:
            rows = whole or [row for row in rows if row["area_id"] is None] or rows
        return sorted(rows, key=key)

    def date(self, *words: str) -> Row | None:
        """A date somebody set for this: a helper with a day in it."""
        return _first(
            [
                row
                for row in self.of("input_datetime", "date")
                if has_word(name_text(row), words) and first_face(row) == "daysuntil"
            ]
        )

    def leaks(self) -> list[Row]:
        return self.of("binary_sensor", classes={"moisture"})

    # ── plugs and machines ───────────────────────────────────────────────

    def meter(self, switch: Row) -> Row | None:
        """The power sensor of a plug: the only one on its device, or on a
        strip of several the one with the plug's name."""
        device = switch.get("device_id")
        beside = self._groups.get(device, []) if device else []
        meters = [row for row in beside if domain_of(row["id"]) == "sensor" and row["device_class"] == "power"]
        if sum(domain_of(row["id"]) == "switch" for row in beside) > 1:
            meters = [row for row in meters if row["name"].casefold().startswith(switch["name"].casefold())]
        return _first(sorted(meters, key=lambda row: len(row["name"])))

    def plugs(self) -> list[tuple[Row, Row]]:
        """Every plug that measures its power, with its meter: what uses the
        most now first."""
        found = [(row, meter) for row in self.of("switch") if (meter := self.meter(row)) is not None]
        return sorted(found, key=lambda pair: -_watts(pair[1]))

    def coffee(self) -> Row | None:
        rows = [row for row in self.of("switch") if has_word(name_text(row), ("coffee", "espresso", "brewer", "kettle"))]
        return _first(sorted(rows, key=lambda row: not has_word(name_text(row), ("coffee", "espresso", "brewer"))))

    def appliances(self, *types: str) -> list[dict[str, Any]]:
        """The machines of these types (``washer``, ``dryer``, ``dish``,
        ``oven``) in that order: ``type``, ``row`` (what says how far it is),
        ``name`` and whether the type has to be written (``said``)."""
        spots: dict[tuple[str, Any], tuple[int, str, Row]] = {}
        for row in self.of("sensor", "binary_sensor", "switch"):
            beside = f"{row.get('device_name') or ''}" if row.get("device_id") else ""
            text = f"{name_text(row)} {beside}"
            kind = _machine(text)
            if kind is None or kind not in types:
                continue
            power = domain_of(row["id"]) == "switch" and self.meter(row) is not None
            if not face_fits("appliance", row, ("power",) if power else ()):
                continue
            if domain_of(row["id"]) == "sensor" and (row["device_class"] or "enum") not in ("enum", "duration", "timestamp"):
                continue
            if domain_of(row["id"]) == "sensor" and row["device_class"] is None and "unit_of_measurement" in row["attributes"]:
                continue
            score = (
                (4 if has_word(name_text(row), _STATE_WORDS) else 0)
                + (4 if row["device_class"] in ("enum", "running") else 0)
                + (2 if row["device_class"] in ("duration", "timestamp") else 0)
                + (1 if domain_of(row["id"]) == "sensor" else 0)
            )
            spot = (kind, row["area_id"])
            if spot not in spots or score > spots[spot][0]:
                spots[spot] = (score, beside, row)
        found = [
            {"type": kind, "row": row, "device": beside, "said": auto_choice("appliance", "type", row) == kind}
            for (kind, _area), (_score, beside, row) in spots.items()
        ]
        return sorted(found, key=lambda one: (types.index(one["type"]), name_text(one["row"]).casefold()))

    def robots(self) -> list[Row]:
        """The robots: the main floor's vacuum first, the mowers last."""

        def key(row: Row) -> tuple[bool, bool, bool]:
            text = name_text(row)
            return (
                domain_of(row["id"]) == "lawn_mower",
                has_word(text, ("upstairs", "basement", "attic", "second floor")),
                not has_word(text, ("downstairs", "main", "living", "ground floor", "first floor")),
            )

        return sorted(self.of("vacuum", "lawn_mower"), key=key)

    def mowers(self) -> list[Row]:
        return self.of("lawn_mower")

    def valves(self) -> list[Row]:
        """What waters: the water valves, and the switches named so."""
        return [
            *self.of("valve", classes={"water", ""}),
            *(
                row
                for row in self.of("switch")
                if has_word(name_text(row), ("sprinkler", "sprinklers", "irrigation", "watering"))
            ),
        ]

    # ── cars ─────────────────────────────────────────────────────────────

    def _find_cars(self) -> list[dict[str, Any]]:
        """The devices that are cars, by name: a battery or a tank, and
        something only a car has. A phone and a door lock have a battery too,
        so a place or a lock alone is a car only when its integration or its
        name says so."""
        cars = []
        for device, rows in self._groups.items():
            texts = {row["id"]: name_text(row) for row in rows}
            named = f"{rows[0].get('device_name') or ''} {rows[0].get('device_model') or ''}"
            platform = {row.get("platform") for row in rows}
            if platform & _PHONE_PLATFORMS or has_word(named, _NOT_A_CAR):
                continue
            levels = [
                row
                for row in rows
                if domain_of(row["id"]) == "sensor"
                and (row["device_class"] == "battery" or has_word(texts[row["id"]], ("fuel level", "fuel", "battery level", "state of charge")))
                and row["attributes"].get("unit_of_measurement") in ("%", None)
                and not has_word(texts[row["id"]], ("12v", "auxiliary", "key", "tire", "phone", "economy", "consumption", "type"))
            ]
            if not levels:
                continue

            def has(domain: str, *words: str, classes: Collection[str] | None = None, rows: Sequence[Row] = rows) -> bool:
                return any(
                    domain_of(row["id"]) == domain
                    and (not words or has_word(name_text(row), words))
                    and (classes is None or row["device_class"] in classes)
                    for row in rows
                )

            driven = has("sensor", "odometer", "mileage") or has("sensor", "range", classes={"distance"})
            sure = bool(platform & _CAR_PLATFORMS) or has_word(named, _CAR_WORDS)
            if not driven and not (sure and (has("lock") or has("device_tracker"))):
                continue
            levels.sort(key=lambda row: (row["device_class"] != "battery", has_word(texts[row["id"]], ("fuel",))))
            level = levels[0]

            def one(domain: str, avoid: tuple[str, ...] = (), rows: Sequence[Row] = rows) -> Row | None:
                found = [row for row in rows if domain_of(row["id"]) == domain]
                return _first([row for row in found if not has_word(name_text(row), avoid)] or found)

            cabin = one("climate")
            if cabin is None:
                cabin = _first(
                    [
                        row
                        for row in rows
                        if domain_of(row["id"]) == "switch"
                        and has_word(name_text(row), ("climate", "precondition", "preconditioning", "cabin", "air conditioning"))
                    ]
                )
            name = str(rows[0].get("device_name") or "") or level["name"]
            cars.append(
                {
                    "device": device,
                    "name": name,
                    "level": level,
                    "fuel": has_word(texts[level["id"]], ("fuel", "gas", "petrol", "diesel")),
                    "lock": one("lock", ("cable", "charge", "charger", "port")),
                    "cabin": cabin,
                    "place": one("device_tracker", ("destination", "route")) or self._tracker(device),
                }
            )
        return sorted(cars, key=lambda car: (car["name"].casefold(), car["device"]))

    def _tracker(self, device: str) -> Row | None:
        """Where a device is. Home Assistant calls every tracker diagnostic by
        itself, so this one is looked for among those too."""
        found = [
            row
            for row in self.all
            if row.get("device_id") == device
            and domain_of(row["id"]) == "device_tracker"
            and not row.get("hidden")
            and not row.get("disabled")
            and not has_word(name_text(row), ("destination", "route"))
        ]
        return min(found, key=lambda row: (row["state"] == "unavailable", row["name"].casefold(), row["id"]), default=None)


def _which_door(row: Row) -> set[str]:
    """The words of its name that say which door it is: "front" of "Front Door
    Lock", nothing of "Garage Door"."""
    name = row["name"] if row.get("name") != row["id"] else ""
    return set(_WORD.findall(str(name or "").lower())) - _ANY_DOOR


def _words(row: Row) -> list[str]:
    return row["name"].casefold().replace("-", " ").replace("_", " ").split()


def _door_rank(row: Row) -> int:
    text = name_text(row)
    for rank, words in enumerate((("front",), ("main", "entry", "entrance"), ("back", "rear", "patio"))):
        if has_word(text, words):
            return rank
    return 4 if has_word(text, ("shed", "gate", "cabinet", "safe")) else 3


def _watts(row: Row) -> float:
    try:
        watts = float(row["state"])
    except ValueError:
        return 0.0
    if watts != watts:
        return 0.0
    return watts * 1000 if str(row["attributes"].get("unit_of_measurement")).casefold() == "kw" else watts


def _machine(text: str) -> str | None:
    if has_word(text, ("dishwasher", "dishes")):
        return "dish"
    if has_word(text, ("washer", "washing", "washing machine")):
        return "washer"
    if has_word(text, ("dryer",)) and not has_word(text, ("hair dryer",)):
        return "dryer"
    return "oven" if has_word(text, ("oven", "stove")) else None
