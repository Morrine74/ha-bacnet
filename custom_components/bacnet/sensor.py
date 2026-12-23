"""Sensor platform for BACnet (read-only analog/multi-state inputs)."""

from __future__ import annotations

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from . import BACnetConfigEntry
from .const import ANALOG_TYPES, MULTI_STATE_TYPES, SCHEDULE, WRITABLE_TYPES
from .entity import BACnetEntity
from .units import map_unit


async def async_setup_entry(
    hass: HomeAssistant,
    entry: BACnetConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up BACnet sensors from a config entry."""
    coordinator = entry.runtime_data.coordinator
    entities: list[SensorEntity] = []
    for device, point in coordinator.iter_points():
        is_analog = point.object_type in ANALOG_TYPES
        is_multistate = point.object_type in MULTI_STATE_TYPES
        # Read-only numeric points become sensors. Writable ones are handled by
        # number/switch/select platforms instead.
        if (is_analog or is_multistate) and point.object_type not in WRITABLE_TYPES:
            entities.append(BACnetSensor(coordinator, device, point))
        elif point.object_type == SCHEDULE:
            entities.append(BACnetScheduleSensor(coordinator, device, point))
    async_add_entities(entities)


class BACnetSensor(BACnetEntity, SensorEntity):
    """A read-only BACnet analog or multi-state input."""

    def __init__(self, coordinator, device, point) -> None:
        """Resolve the engineering unit and device class from BACnet metadata."""
        super().__init__(coordinator, device, point)
        unit, device_class = map_unit(point.units)
        self._attr_native_unit_of_measurement = unit
        self._attr_device_class = device_class

    @property
    def native_value(self):
        """Return the present value."""
        value = self.native_raw_value
        if value is None:
            return None
        if self._point.object_type in ANALOG_TYPES:
            try:
                return round(float(value), 3)
            except (TypeError, ValueError):
                return value
        # Multi-state inputs: map the 1-based index to its state-text label.
        if self._point.object_type in MULTI_STATE_TYPES and self._point.state_text:
            try:
                pos = int(value) - 1
            except (TypeError, ValueError):
                return value
            if 0 <= pos < len(self._point.state_text):
                return self._point.state_text[pos]
        return value

    @property
    def state_class(self) -> SensorStateClass | None:
        """Analog inputs are measurements, except energy meter indexes.

        An energy value (kWh, Wh, MWh) is the running index of a meter: Home
        Assistant only builds the sum statistics the Energy dashboard needs
        for a total, and rejects a "measurement" of device class energy.
        """
        if self._point.object_type in ANALOG_TYPES:
            if self._attr_device_class == SensorDeviceClass.ENERGY:
                return SensorStateClass.TOTAL_INCREASING
            return SensorStateClass.MEASUREMENT
        return None


class BACnetScheduleSensor(BACnetEntity, SensorEntity):
    """A BACnet Schedule object, exposed via its current active value.

    The state is the schedule's present value (the value currently in effect).
    The graphical schedule card edits the same object directly by its
    ``device_address`` and ``object_id``.
    """

    _attr_icon = "mdi:calendar-clock"

    @property
    def native_value(self):
        """Return the schedule's present (active) value.

        When discovery resolved display texts from the schedule's member
        objects, the raw value is mapped to its label (state-text is 1-based;
        binary members use active/inactive-text).
        """
        value = self.native_raw_value
        if value is None:
            return None
        if self._point.state_text:
            try:
                pos = int(value) - 1
            except (TypeError, ValueError):
                return value
            if 0 <= pos < len(self._point.state_text):
                return self._point.state_text[pos]
            return value
        if self._point.active_text or self._point.inactive_text:
            try:
                active = bool(int(value))
            except (TypeError, ValueError):
                return value
            text = (
                self._point.active_text
                if active
                else self._point.inactive_text
            )
            return text if text is not None else value
        return value

