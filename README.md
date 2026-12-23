# BACnet for Home Assistant

A modern, **HACS-installable** Home Assistant integration for the
[BACnet](http://www.bacnet.org/) building-automation protocol, built on the
asyncio-native [`bacpypes3`](https://github.com/JoelBender/BACpypes3) stack.

This integration aims to go further than existing community BACnet bridges by
exposing not just simple read/write of points, but also **Change-Of-Value (COV)
push updates**, **Trend Logs**, **Schedules**, and **alarms/events** — directly
inside Home Assistant.

> ⚠️ **Status: early (v0.1.0).** The core (discovery, read/write, COV, services)
> is implemented. Trend/Schedule/Alarm support is exposed through services and
> is being progressively surfaced as native entities and a graphical schedule
> card. Contributions and testing on real hardware are very welcome.

## Features

| Capability | Status | How it surfaces |
|------------|:------:|-----------------|
| Device discovery (Who-Is / I-Am) | ✅ | Config flow + `bacnet.who_is` service |
| Object discovery (object-list) | ✅ | Config flow point picker |
| Read points (ReadProperty) | ✅ | Sensors / polling coordinator |
| Batched polling (ReadPropertyMultiple) | ✅ | Automatic, with per-point fallback |
| Write points (WriteProperty + priority array) | ✅ | `number`, `switch`, `select` entities |
| Change-Of-Value subscriptions (COV) | ✅ | Push updates (`local_push`) |
| BACnet/IP | ✅ | Native |
| Foreign Device / BBMD registration | ✅ | Optional in setup |
| Trend Logs | 🧪 | `bacnet.read_trend_log` service |
| Schedules (weekly/exception) | 🧪 | `bacnet.read_schedule` / `bacnet.write_schedule` |
| Graphical schedule editor | ✅ | Bundled Lovelace card (auto-registered) |
| Energy dashboard | ✅ | Meter indexes (kWh, Wh, MWh analog inputs) are `total_increasing` energy sensors |
| Heating circuit overview | ✅ | Bundled Lovelace card (auto-registered) |
| Heat pump production overview | ✅ | Bundled Lovelace card (auto-registered) |
| Alarms & events | 🧪 | `bacnet.acknowledge_alarm` service |
| BACnet MS/TP (serial) | ⛔ | Planned |

Legend: ✅ done · 🧪 via services · 🛠️ in progress · ⛔ planned

## Installation (HACS)

1. In HACS, add this repository as a **custom repository** (category:
   *Integration*).
2. Install **BACnet**.
3. Restart Home Assistant.
4. Go to **Settings → Devices & Services → Add Integration → BACnet**.

### Manual installation

Copy `custom_components/bacnet` into your Home Assistant `config/custom_components`
directory and restart.

## Configuration

The integration is configured entirely through the UI (Config Flow):

1. **Setup** — provide the local interface in CIDR notation
   (e.g. `192.168.1.10/24`), a local device instance number, and optionally a
   BBMD address for foreign-device registration across subnets.
2. **Options → Discover and add a device** — runs a Who-Is, lists answering
   devices, then reads their object-list so you can pick which points to expose.
   On Siemens controllers the picker groups points into one collapsible section
   per installation (Production de chaleur, CTA, …) with short,
   installation-relative names; tick points across as many sections as you like
   and validate everything in one go.
3. For each point you can enable **COV** (push updates) and set a default
   **write priority** (1–16).
4. **Options → Change a device's IP address** — when a controller moves to
   another address, update it here instead of removing and re-adding the
   device. Entities and their history are kept (they are keyed by the
   device instance). The new address is checked with a directed Who-Is
   unless you untick the verification.

Points map to Home Assistant entities as follows:

| BACnet object | Entity |
|---------------|--------|
| analog-input, multi-state-input | `sensor` |
| binary-input | `binary_sensor` |
| analog-output, analog-value | `number` |
| binary-output, binary-value | `switch` |
| multi-state-output, multi-state-value | `select` |

### Polling & availability

Each poll cycle batches all the points of a device into a few
**ReadPropertyMultiple** requests (instead of one ReadProperty round-trip per
point). Devices that reject the RPM service automatically fall back to
per-point reads. COV points are polled too: pushes stay authoritative between
polls, while the poll recovers from missed notifications.

A point that fails to read keeps its last known value for a couple of cycles
(riding out one-off timeouts), then its entity is marked **unavailable** until
the device answers again — stale values are never shown indefinitely.

## Services

- `bacnet.read_property` — read any property of any object (returns a response).
- `bacnet.write_property` — write any property, optionally at a priority.
- `bacnet.who_is` — discover devices (returns a response).
- `bacnet.read_schedule` / `bacnet.write_schedule` — work with Schedule objects.
- `bacnet.read_trend_log` — fetch recent Trend Log records (returns a response).
- `bacnet.acknowledge_alarm` — acknowledge an object's event state.

Example:

```yaml
action: bacnet.write_property
data:
  device_address: "192.168.1.50"
  object_id: "analog-value,2"
  property: present-value
  value: 21.5
  priority: 8
```

## Graphical schedule editor (Lovelace card)

A custom Lovelace card renders a BACnet `schedule` object as an interactive
**days × hours** grid with a soft pastel palette.

- **Columns** = the 7 days of the week
- **Rows** = the hours of the day (15 / 30 / 60 min resolution)
- **Left click / drag** (or **tap / drag** on touch screens) = paint the
  selected state
- **Right click / long-press** = context menu (set a state, clear slot,
  **delete segment**, fill the day, copy/paste a day)
- **Save** writes the grid back through `bacnet.write_schedule`, then reads it
  back so "In sync" reflects what the device actually stored
- **Hatched cells** = BACnet *no action*: the device falls back to its
  `schedule-default` value; they are written back as `Null` entries so a
  read-modify-write round trip never changes the device's relinquish behavior
- **Labels come from the device**: a `schedule` object has no state texts of
  its own, so the integration follows its
  `list-of-object-property-references` to the first member object and uses its
  `state-text` (multi-state) or `active`/`inactive-text` (binary) — in the
  card's palette *and* as the schedule sensor's displayed state. Siemens plant
  schedules list no member: their labels are then taken from the operating
  mode next to the schedule in the plant tree (`…'Sched` → `…'PrOpMod`). An
  explicit `states:` card config overrides this.

> **About writing:** a BACnet `weekly-schedule` is a `BACnetARRAY[7] of
> DailySchedule`, and controllers expect the **whole week** to be written at
> once (as you can confirm on a Wireshark capture). The integration therefore
> always builds and sends all seven days as properly typed `DailySchedule`
> objects. Entry values are typed (`Real`, `Unsigned`, `Enumerated`, …) and a
> controller rejects entries of the wrong type, so the type is always the
> device's own: that of its `schedule-default`, else of the entries it already
> holds. The `value_type` option / card config is only a hint for a schedule
> that reveals nothing (`Null` default and an empty week).

### Install the card

The card ships **inside** the integration and is registered automatically: once
the BACnet integration is set up, Home Assistant serves the card and loads it as
a frontend module — **no Lovelace resource to add manually**. Just add the card
to a dashboard:

```yaml
type: custom:bacnet-schedule-card
device_address: "192.168.1.50"
object_id: "schedule,1"
title: "AHU-1 Occupancy"
resolution: 30            # minutes per slot: 15 / 30 / 60
states:                   # optional - omit to use the device's own state texts
  - { label: "Occupied",   value: 1, color: "#BFE3C0" }
  - { label: "Standby",    value: 2, color: "#FCE1B6" }
  - { label: "Unoccupied", value: 0, color: "#E3EAF2" }
```

## Heating circuit card (Lovelace card)

A second bundled card shows one heating (or heating/cooling) circuit at a
glance, from the entities of a single installation — the sub-device the
integration creates per Siemens installation (*Circuit de chauffage*, …):

- **Hydraulic synoptic** — supply / return pipes, mixing valve position,
  single or twin pump (running, stopped, fault), supply / return temperatures
  and the current supply setpoint. Colours swap when the circuit is cooling.
- **Heating curve** — drawn between its two ends (base and high outside
  temperature), with the min / max supply limits and the current operating
  point (outside temperature → supply setpoint). Click an end to change its
  two coordinates. The inflexion point is computed by the controller: it is
  shown read-only, and only when it lies between the two ends.
  The numbered curve block (`TOa1HCrv` / `SpTFl1HCrv` … `TOa4HCrv` /
  `SpTFl4HCrv`) is drawn as a polyline through its points P1 to P4, each of
  them editable.
  A heating/cooling circuit has one curve per supply chain (hot water,
  chilled water): each is drawn on its own, with a Heating / Cooling toggle.
- **Settings** — operating mode, room setpoints, heating limits, curve
  settings. Writable values (`number`, `select`, `switch` entities) open a
  **two-step dialog**: enter the value, then confirm the write. Read-only
  values open the entity's history.
- **Other points** — every remaining point of the installation, folded.

Points are recognised the way Siemens ABT libraries (HtgCr21x/22x,
HCcr21x/22x) name them: by the **short name** at the end of the BACnet
object-name (`…'HCrv'TOaDsgn`, `…'Pu'Cmd`), which does not depend on the
project language, then by the French friendly label as a fallback. The short
names come from the `object_name` entity attribute, stored when points are
selected — **re-run “Discover and add a device” once** on devices configured
before v0.11.0 to get it. Any role can also be forced by hand.

```yaml
type: custom:bacnet-heating-circuit-card
device: 0123456789abcdef          # HA device id of the installation
title: "Circuit radiateurs"       # optional - defaults to the device name
outside_temp: sensor.t_exterieure # optional - auto-detected on the controller
sections: [synoptic, curve, settings, others]   # optional
points:                           # optional role -> entity overrides
  tFl: sensor.temperature_de_depart
  tRt: sensor.temperature_au_retour
  valve: number.position
```

The visual editor lists the BACnet installations, so the device id never has
to be typed. Roles accepted under `points`: `tFl`, `tRt`, `spTFl`, `valve`,
`cmd1`, `cmd2`, `tOa`, `hc`, `sfty`, `opModMan`, `prOpMod`, `pltSta`, the
setpoints `spCmf` / `spPcf` / `spEco` / `spPrt`, the limits `limCmf` /
`limEco`, and the curve `xBase` / `yBase` / `xBp` / `yBp` / `xHi` / `yHi` /
`x3` / `y3` / `x4` / `y4` (numbered curve) / `yMin` / `yMax` / `expRad`.

## Heat pump card (Lovelace card)

A third bundled card shows a heat pump production plant, from the entities of
a single installation (*Production chauffage et refroidissement*, …):

- **Production synoptic** — every heat pump (off, heating, cooling, defrost,
  fault; compressor frequency, power, water outlet / inlet, water pump), the
  hot and chilled water buffer tanks (1 to 4 sensors, current setpoint, charge
  request stages) and the main supply / return to the consumers. Only what
  the installation exposes is drawn: with the points of the machines alone,
  the card shows the machines alone.
- **Refrigerant circuit** — compressor, water exchanger, expansion valve and
  air coil of one machine, with the discharge, suction, condensing, liquid
  line and coil temperatures. The high and low pressure sides swap with the
  heating / cooling mode. A toggle (or a click on a machine) picks the heat
  pump.
- **Settings** — plant operation, hot / chilled water setpoints and requests,
  then one list per heat pump (commands, states, protections). Only the
  operator values open the **two-step write dialog**: manual mode, profile
  selection, water setpoints and their differentials, acknowledgements, and
  each machine's on/off, changeover and fault reset commands. States and
  values computed by the controller are read-only and open their history.
- **Other points** — every remaining point of the installation, folded.

Heat pumps are the `Hpu1`, `Hpu2`, … levels of the plant tree (Siemens
HCGen21x/22x), tanks its `HwStk` / `ChwStk` levels. Points are bound by the
**short name** at the end of the BACnet object-name — the ABT ones
(`…'RfCrtExtCtl'Cmd`, `'Flt`, `'PrPwr`, `…'SenSpCtl'SpTHw`) and the usual
names of a Modbus-mapped machine (`TEauSor`, `TEauEnt`, `FreqCmp`, `Cmp`,
`TRefoul`, `TAspi`, `TCond`, `TLiq`, `TDegiv`, `DefHP`, `DefBP`, …) — then by
the French friendly label. A raw status whose label documents its codes
(`Etat unité (1=Froid 2=Chauffage 8=Arrêt)`) is shown as text.

```yaml
type: custom:bacnet-heat-pump-card
device: 0123456789abcdef          # HA device id of the installation
title: "Production PAC"           # optional - defaults to the device name
outside_temp: sensor.t_exterieure # optional - auto-detected on the controller
sections: [synoptic, cycle, settings, others]   # optional
points:                           # optional role -> entity overrides
  spTHw: number.consigne_eau_chaude          # plant role
  hp1.tOut: sensor.pac_1_sortie_eau          # role of heat pump 1
  hotTank.prSpT: number.consigne_ballon      # hotTank. / coldTank.
```

Machine roles (`hp<n>.`): `onOff`, `chOvr`, `rst`, `cmp`, `freq`, `pwr`,
`pump`, `flow`, `defrost`, `unitSta`, `htgClg`, `flt`, `comm`, the water
temperatures `tOut` / `tIn`, and the circuit temperatures `tExt` / `tDis` /
`tSuc` / `tCond` / `tLiq` / `tCoil`. Tank roles: `t`, `prSpT`, `req1`,
`req2`. Plant roles: `opModMan`, `prOpMod`, `pltSta`, `prPrf`, `prfMan`,
`spTHw`, `spTChw`, `diffHw`, `diffChw`, `hReq`, `cReq`, `tFlHw`, `tRtHw`,
`tFlChw`, `tRtChw`.

## Development

```bash
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements_test.txt
pytest
```

## License

[MIT](LICENSE)
