/**
 * BACnet Heat Pump Card
 * ---------------------
 * A live view of a heat pump production plant, built from the entities of a
 * single BACnet installation ("Production chauffage et refroidissement"
 * sub-device created by the integration from the Siemens plant tree):
 *
 *   - a production synoptic: every heat pump (state, compressor, water in /
 *     out, power), the hot and chilled water buffer tanks and the main supply
 *     / return to the consumers;
 *   - the refrigerant circuit of one heat pump (compressor, water exchanger,
 *     expansion valve, air coil) with its temperatures; the high and low
 *     pressure sides swap with the heating / cooling mode;
 *   - the operating mode, setpoints and per-machine commands, writable in a
 *     two-step dialog (enter, then confirm) so nothing is written by accident;
 *   - every remaining point of the installation under "Other points".
 *
 * Only what the installation really exposes is drawn: a plant reduced to the
 * points of its heat pumps shows the machines alone, tanks and consumer pipes
 * appear once their points are added to Home Assistant.
 *
 * Point recognition follows the Siemens ABT libraries (HCGen21x/22x,
 * ChHpu25) and the usual Modbus heat pump mappings: the language-independent
 * short name first (last segment of the BACnet object-name, e.g.
 * `...'Hpu1'TEauSor`), the friendly label as a fallback. Anything can be
 * forced with the `points` option.
 *
 * Card configuration:
 *
 *   type: custom:bacnet-heat-pump-card
 *   device: 1f0c...                # HA device id of the installation
 *   title: "Production PAC"        # optional, defaults to the device name
 *   outside_temp: sensor.t_ext     # optional, auto-detected otherwise
 *   sections: [synoptic, cycle, settings, others]   # optional
 *   points:                        # optional role -> entity overrides
 *     spTHw: number.consigne_eau_chaude      # plant role
 *     hp1.tOut: sensor.pac_1_sortie_eau      # role of heat pump 1
 *     hotTank.prSpT: number.consigne_ballon  # role of a buffer tank
 */

const HP_SECTIONS = ["synoptic", "cycle", "settings", "others"];

const HP_I18N = {
  fr: {
    title: "Pompes à chaleur",
    hint: "Choisissez l'installation (appareil BACnet) de production à afficher, par exemple :",
    noPoints: "Aucune entité BACnet trouvée pour cet appareil.",
    production: "Production",
    cycle: "Circuit frigorifique",
    cycleNone: "Aucune température du circuit frigorifique n'est remontée pour cette machine.",
    noHp: "Aucune pompe à chaleur reconnue parmi les points de cette installation.",
    hp: "PAC",
    hotWater: "Eau chaude",
    chilledWater: "Eau glacée",
    supply: "DÉPART",
    ret: "RETOUR",
    outlet: "SORTIE",
    inlet: "ENTRÉE",
    outletW: "SORTIE EAU",
    inletW: "ENTRÉE EAU",
    setpoint: "Cons.",
    on: "Marche",
    off: "Arrêt",
    heating: "Chauffage",
    cooling: "Froid",
    defrost: "Dégivrage",
    fault: "Défaut",
    plant: "Installation",
    mode: "Régime",
    profile: "Profil",
    outside: "T° ext.",
    ext: "Ext.",
    heatReq: "Demande chaud",
    coolReq: "Demande froid",
    stage: "Étage",
    manifold: "Collecteur et commutation chaud / froid",
    compressor: "Compresseur",
    waterPump: "Pompe à eau",
    expValve: "Détendeur",
    exchanger: "Échangeur à eau",
    discharge: "REFOULEMENT",
    suction: "ASPIRATION",
    condensing: "Cond.",
    liquid: "LIQUIDE",
    coil: "BATTERIE",
    air: "AIR EXTÉRIEUR",
    operation: "Fonctionnement de l'installation",
    others: "Autres points",
    current: "Valeur actuelle",
    next: "Suivant",
    back: "Retour",
    cancel: "Annuler",
    write: "Écrire",
    history: "Historique",
    confirm: "Confirmer l'écriture sur l'automate :",
    written: "Écrit.",
    invalid: "Valeur invalide.",
    unchanged: "Aucune modification.",
    readOnly: "lecture seule",
    edDevice: "Installation (appareil)",
    edPick: "— Choisir une installation —",
    edTitle: "Titre",
    edOutside: "Entité de température extérieure (optionnel)",
    edSections: "Sections affichées",
    edNone: "Aucun appareil BACnet trouvé. Ajoutez d'abord des points à l'intégration BACnet.",
    secSynoptic: "Synoptique",
    secCycle: "Circuit frigorifique",
    secSettings: "Réglages",
    secOthers: "Autres points",
  },
  en: {
    title: "Heat pumps",
    hint: "Pick the production installation (BACnet device) to display, for example:",
    noPoints: "No BACnet entity found for this device.",
    production: "Production",
    cycle: "Refrigerant circuit",
    cycleNone: "No refrigerant circuit temperature is available for this machine.",
    noHp: "No heat pump recognised among the points of this installation.",
    hp: "HP",
    hotWater: "Hot water",
    chilledWater: "Chilled water",
    supply: "SUPPLY",
    ret: "RETURN",
    outlet: "OUTLET",
    inlet: "INLET",
    outletW: "WATER OUT",
    inletW: "WATER IN",
    setpoint: "Setp.",
    on: "On",
    off: "Off",
    heating: "Heating",
    cooling: "Cooling",
    defrost: "Defrost",
    fault: "Fault",
    plant: "Plant",
    mode: "Mode",
    profile: "Profile",
    outside: "Outside",
    ext: "Out.",
    heatReq: "Heat request",
    coolReq: "Cooling request",
    stage: "Stage",
    manifold: "Header and heating / cooling changeover",
    compressor: "Compressor",
    waterPump: "Water pump",
    expValve: "Expansion valve",
    exchanger: "Water heat exchanger",
    discharge: "DISCHARGE",
    suction: "SUCTION",
    condensing: "Cond.",
    liquid: "LIQUID",
    coil: "COIL",
    air: "OUTSIDE AIR",
    operation: "Plant operation",
    others: "Other points",
    current: "Current value",
    next: "Next",
    back: "Back",
    cancel: "Cancel",
    write: "Write",
    history: "History",
    confirm: "Confirm the write to the controller:",
    written: "Written.",
    invalid: "Invalid value.",
    unchanged: "Nothing to change.",
    readOnly: "read only",
    edDevice: "Installation (device)",
    edPick: "— Select an installation —",
    edTitle: "Title",
    edOutside: "Outside temperature entity (optional)",
    edSections: "Displayed sections",
    edNone: "No BACnet device found. Add points to the BACnet integration first.",
    secSynoptic: "Synoptic",
    secCycle: "Refrigerant circuit",
    secSettings: "Settings",
    secOthers: "Other points",
  },
};

// Role -> Siemens / Modbus short names, then label patterns (matched on the
// accent-less, lower-cased friendly name). Short names win; labels only rescue
// points whose short name is unknown, so a project in another language still
// binds. `rw` marks what the card offers to write: everything else a role
// claims is a status or a value computed by the controller, shown read-only
// even though Siemens publishes it as a writable object type.
const HP_PLANT = {
  pltSta: { sn: ["PltSta"], re: /^etat d'installation$/ },
  prOpMod: { sn: ["PrOpMod"], re: /mode de fonctionnement actuel|regime actuel/ },
  rsn: { sn: ["RsnPrOpMod"], re: /raison du mode de fonctionnement/ },
  opModMan: { sn: ["OpModMan"], re: /selection manu mode fonct|mode de fonctionnement manuel/, rw: true },
  sched: { sn: ["Sched"], re: /^(programme horaire|ph)$/ },
  ack: { sn: ["Ack"], re: /^acquittement$/, rw: true },
  prfMan: { sn: ["PrfMan"], re: /selection manuelle du profil/, rw: true },
  prPrf: { sn: ["PrPrf"], re: /^profil actuel$/ },
  hwSide: { sn: ["HwSideSta"], re: /^etat, cote eau chaude$/ },
  chwSide: { sn: ["ChwSideSta"], re: /^etat, cote eau glacee$/ },
  reqSt2: { sn: ["ReqSt2"], re: /^demande etage 2$/ },
  spTHw: { sn: ["SpTHw"], re: /^consigne temperature eau chaude$/, rw: true },
  prSpTHw: { sn: ["PrSpTHw"], re: /consigne actuelle.*eau chaude/ },
  diffHw: { sn: ["DiffSpTHwGen"], re: /consigne diff.*eau chaude/, rw: true },
  hReq: { sn: ["HReq"], re: /^demande chaud$/ },
  spHReq: { sn: ["SpHReq"], re: /consigne pour demande de chauffage/ },
  tFlHw: { sn: ["TMnFlCnsHw", "TMnFl"], re: /depart princip.*eau chaude/ },
  tRtHw: { sn: ["TMnRtCnsHw", "TMnRt"], re: /ret(our)? princip.*eau chaude/ },
  spTChw: { sn: ["SpTChw"], re: /^consigne temperature eau glacee$/, rw: true },
  prSpTChw: { sn: ["PrSpTChw"], re: /consigne actuelle.*eau glacee/ },
  diffChw: { sn: ["DiffSpTChwGen"], re: /consigne diff.*eau glacee/, rw: true },
  cReq: { sn: ["CReq"], re: /^demande froid$/ },
  spCReq: { sn: ["SpCReq"], re: /consigne pour demande (de )?rafraichissement/ },
  tFlChw: { sn: ["TMnFlCnsChw"], re: /depart princip.*eau glacee/ },
  tRtChw: { sn: ["TMnRtCnsChw"], re: /ret(our)? princip.*eau glacee/ },
};

const HP_GEN = {
  onOff: { sn: ["CmdMarArr"], re: /^commande marche\/arret$/, rw: true },
  chOvr: { sn: ["CmdChOvr"], re: /^commande changeover/, rw: true },
  prOpMod: { sn: ["PrOpMod"], re: /mode de fonctionnement actuel/ },
  unitSta: { sn: ["UnitSta"], re: /^etat unite/ },
  cmd: { sn: ["Cmd"], re: /^commande$/ },
  fb: { sn: ["Fb"], re: /^retour$/ },
  htgClg: { sn: ["HtgClgMod"], re: /^mode chauffage\/rafraichissement$/ },
  spT: { sn: ["SpT"], re: /^consigne de temperature$/ },
  prSpT: { sn: ["PrSpT"], re: /^consigne de temperature actuelle$/ },
  cmp: { sn: ["Cmp"], re: /^compresseur$/ },
  freq: { sn: ["FreqCmp"], re: /frequence compresseur/ },
  pwr: { sn: ["PrPwr"], re: /^puissance actuelle$/ },
  pump: { sn: ["PpeEau"], re: /^pompe a eau$/ },
  flow: { sn: ["CtrlDebit"], re: /^controleur de debit$/ },
  defrost: { sn: ["Degiv"], re: /^degivrage en cours$/ },
  dfrSta: { sn: ["DfrSta"], re: /^etat degivrage$/ },
  tOut: { sn: ["TEauSor", "TFl"], re: /^temperature (de )?sortie (d')?eau$/ },
  tIn: { sn: ["TEauEnt", "TRt"], re: /^temperature (d')?entree (d')?eau$/ },
  tExt: { sn: ["TExt", "TOa"], re: /^temperature exterieure$/ },
  tDis: { sn: ["TRefoul"], re: /^temperature (de )?refoulement/ },
  tSuc: { sn: ["TAspi"], re: /^temperature (d')?aspiration/ },
  tCond: { sn: ["TCond"], re: /^temperature de condensation/ },
  tLiq: { sn: ["TLiq"], re: /^temperature ligne liquide/ },
  tCoil: { sn: ["TDegiv"], re: /^temperature degivrage/ },
  comm: { sn: ["PrphDev"], re: /^appareil peripherique$/ },
  diag: { sn: ["Diag"], re: /^diagnostics$/ },
  flt: { sn: ["Flt"], re: /^defaut$/ },
  rst: { sn: ["CmdRstDef"], re: /^acquittement des defauts$/, rw: true },
};

const HP_TANK = {
  t: { sn: ["TTnk", "TStk", "T"], re: /^temperature( du ballon)?$/ },
  prSpT: { sn: ["PrSpT"], re: /^consigne de temperature actuelle$/ },
  req1: { sn: ["ReqSt1"], re: /^demande etage 1$/ },
  req2: { sn: ["ReqSt2"], re: /^demande etage 2$/ },
};

const HP_KNOWN_SN = new Set(
  [].concat(
    ...[HP_PLANT, HP_GEN, HP_TANK].map((table) =>
      [].concat(...Object.values(table).map((r) => r.sn))
    )
  )
);

// A heat pump is a level of the plant tree: `Hpu1`, `ChHpu2`, `PAC(Hpu1)`...
const HP_GEN_SN = /(?:^|\()((?:Ch)?Hpu|Hp|PAC|Pac|Chlr|Ch)(\d*)\)?$/;
const HP_GEN_LABEL =
  /(pompe a chaleur|\bpac\b|heat ?pump|warmepumpe|groupe froid|chiller|kaltemaschine)\s*(\d+)?/;
const HP_TANK_SN = /^(Hw|Chw|H|C)?(Stk|Tnk|BufStk|Buf)/;
const HP_TANK_LABEL = /ballon|tampon|buffer|speicher|storage/;
const HP_COLD_LABEL = /glac|froid|chill|cool|kalt/;

const HP_OFF_RE =
  /^(off|0|false|inactive|inactif|arr[eê]t|aus|stop|ferm[ée]e?|closed)$/i;
const HP_NORMAL_RE =
  /^(off|0|false|normal|ok|inactive|inactif|aucun|none|no|non)$/i;
const HP_COOL_RE = /froid|refroid|rafra|cool|k[uü]hl/i;
const HP_HEAT_RE = /chaud|chauff|heat|heiz/i;
const HP_FAULT_RE = /protection|defaut|fault|alarm|storung/;
const HP_WRITABLE = ["number", "input_number", "select", "input_select", "switch", "input_boolean"];
// BACnet unit names Home Assistant is handed verbatim by the integration.
const HP_UNITS = {
  hertz: "Hz",
  kilohertz: "kHz",
  "degrees-celsius": "°C",
  "degrees-kelvin": "K",
  kilowatts: "kW",
  watts: "W",
  percent: "%",
  "no-units": "",
};

function hpEsc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function hpNorm(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[‘’]/g, "'")
    .toLowerCase()
    .trim();
}

class BacnetHeatPumpCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._signature = null;
    this._dlg = null;
    this._note = null;
    this._openOthers = false;
    this._selGen = null;
    this._onKey = (ev) => {
      if (!this._dlg) return;
      if (ev.key === "Escape") this._closeDialog();
      // Enter on a focused button already clicks it: advancing here as well
      // would jump straight from the entry step to the write.
      const target = ev.composedPath()[0];
      const onButton = target instanceof Element && target.tagName === "BUTTON";
      if (ev.key === "Enter" && !onButton) this._dialogAdvance();
    };
  }

  // ---- Lovelace API --------------------------------------------------------

  setConfig(config) {
    // Never throw on an incomplete config: the card picker instantiates the
    // card with a stub and a throw leaves its preview spinning.
    this._config = { ...(config || {}) };
    const wanted = Array.isArray(this._config.sections)
      ? this._config.sections.filter((s) => HP_SECTIONS.includes(s))
      : [];
    this._sections = wanted.length ? wanted : HP_SECTIONS;
    this._signature = null;
    this._entityIds = null;
    this._renderShell();
    this._refresh();
  }

  set hass(hass) {
    this._hass = hass;
    this._refresh();
  }

  getCardSize() {
    return 10;
  }

  static getConfigElement() {
    return document.createElement("bacnet-heat-pump-card-editor");
  }

  static getStubConfig(hass) {
    const devices = hpBacnetDevices(hass);
    const plant = devices.find((d) =>
      /production|pompe.*chaleur|\bpac\b|heat ?pump|w[aä]rmepumpe|chiller/i.test(d.name)
    );
    return plant ? { device: plant.id } : {};
  }

  connectedCallback() {
    window.addEventListener("keydown", this._onKey);
  }

  disconnectedCallback() {
    window.removeEventListener("keydown", this._onKey);
  }

  // ---- helpers -------------------------------------------------------------

  _t(key) {
    const lang = String((this._hass && this._hass.language) || "en").slice(0, 2);
    return (HP_I18N[lang] || HP_I18N.en)[key] || HP_I18N.en[key] || key;
  }

  _fmtNum(value, digits) {
    const lang = (this._hass && this._hass.language) || "en";
    try {
      return new Intl.NumberFormat(lang, {
        maximumFractionDigits: digits == null ? 1 : digits,
      }).format(value);
    } catch (err) {
      return String(Math.round(value * 10) / 10);
    }
  }

  /** Entity ids of the configured installation (cached per registry object). */
  _deviceEntityIds() {
    const hass = this._hass;
    if (this._entityIds && this._entitiesRef === hass.entities) {
      return this._entityIds;
    }
    const ids = [];
    for (const entry of Object.values(hass.entities || {})) {
      if (entry.device_id === this._config.device) ids.push(entry.entity_id);
    }
    this._entitiesRef = hass.entities;
    this._entityIds = ids;
    this._outsideAuto = undefined;
    return ids;
  }

  /** Outside temperature lives at site level, outside the plant's device. */
  _outsideEntityId(address) {
    if (this._config.outside_temp) return this._config.outside_temp;
    if (this._outsideAuto !== undefined) return this._outsideAuto;
    let found = null;
    for (const [entityId, st] of Object.entries(this._hass.states)) {
      const a = st.attributes || {};
      if (!a.object_id || (address && a.device_address !== address)) continue;
      const sn = String(a.object_name || "").split("'").pop();
      const path = a.bacnet_path || [];
      const leaf = hpNorm(path.length ? path[path.length - 1] : a.friendly_name);
      if (sn === "TOaEff" || sn === "TOa" ||
          /^temperature exterieure( effective)?$/.test(leaf)) {
        found = entityId;
        if (sn === "TOa") break;
      }
    }
    this._outsideAuto = found;
    return found;
  }

  _point(entityId) {
    const st = this._hass.states[entityId];
    if (!st) return null;
    const a = st.attributes || {};
    const path = Array.isArray(a.bacnet_path) ? a.bacnet_path : [];
    let leaf = path.length ? path[path.length - 1] : a.friendly_name || entityId;
    const parent = path.length > 1 ? path[path.length - 2] : "";
    const chain = a.object_name ? String(a.object_name).split("'") : [];
    let sn = chain.length ? chain[chain.length - 1] : null;
    const psn = chain.length > 1 ? chain[chain.length - 2] : "";
    // Multi-sensor tanks index their points: `T(1)` / "Température (1)".
    let idx = null;
    const m = /\((\d+)\)\s*$/.exec(sn || leaf);
    if (m) {
      idx = Number(m[1]);
      if (sn) sn = sn.replace(/\s*\(\d+\)\s*$/, "");
    }
    // A raw Modbus status documents its codes in its label:
    // "Etat unité (1=Froid 2=Chauffage 8=Arrêt)". Show the text, not the code.
    let enumMap = null;
    const codes = /\(([^()]*\d+\s*=[^()]*)\)\s*$/.exec(leaf);
    if (codes) {
      enumMap = {};
      codes[1].replace(/(\d+)\s*=\s*([^\d=]+?)(?=\s*\d+\s*=|$)/g, (all, code, text) => {
        enumMap[code] = text.replace(/[\s,;/|]+$/, "");
        return all;
      });
      leaf = leaf.slice(0, codes.index).trim() || leaf;
    }
    // Levels of the plant tree between the installation and the point.
    const eqIdx = a.equipment ? path.indexOf(a.equipment) : -1;
    const aligned = chain.length === path.length && path.length > 0;
    const midPath = path.slice(eqIdx + 1, -1);
    const midChain = aligned ? chain.slice(eqIdx + 1, -1) : chain.slice(0, -1);
    let gen = null;
    let tank = null;
    midChain.forEach((seg, i) => {
      const g = !gen && HP_GEN_SN.exec(seg);
      if (g) gen = { n: g[2] ? Number(g[2]) : 0, label: aligned ? midPath[i] : null };
      if (!tank && HP_TANK_SN.test(seg)) {
        tank = { cold: /^(Chw|C)(Stk|Tnk|Buf)/.test(seg), label: aligned ? midPath[i] : null };
      }
    });
    midPath.forEach((seg) => {
      const norm = hpNorm(seg);
      const g = !gen && HP_GEN_LABEL.exec(norm);
      if (g) gen = { n: g[2] ? Number(g[2]) : 0, label: seg };
      if (!tank && HP_TANK_LABEL.test(norm)) {
        tank = { cold: HP_COLD_LABEL.test(norm), label: seg };
      }
    });
    const domain = entityId.split(".")[0];
    const avail = st.state !== "unavailable" && st.state !== "unknown";
    const n = avail ? Number(st.state) : NaN;
    let unit = String(a.unit_of_measurement || "");
    if (unit in HP_UNITS) unit = HP_UNITS[unit];
    else if (/^\d+$/.test(unit)) unit = ""; // unit code unknown to the stack
    return {
      id: entityId,
      st,
      a,
      domain,
      leaf,
      norm: hpNorm(leaf),
      parent,
      pnorm: hpNorm(parent),
      group: midPath.join(" · "),
      sn,
      psn,
      idx,
      gen,
      tank,
      enumMap,
      avail,
      val: avail && st.state !== "" && Number.isFinite(n) ? n : null,
      unit,
      writable: HP_WRITABLE.includes(domain),
      used: false,
    };
  }

  _dis(p) {
    if (!p) return "";
    if (!p.avail) return "—";
    const state = p.st.state;
    if (state === "on" || state === "off") {
      const text = state === "on" ? p.a.active_text : p.a.inactive_text;
      if (text) return String(text);
      return this._t(state);
    }
    if (p.val != null) {
      if (p.enumMap) {
        const text = p.enumMap[String(Math.round(p.val))];
        if (text) return text;
      }
      const digits = p.unit ? 1 : 2;
      return this._fmtNum(p.val, digits) + (p.unit ? " " + p.unit : "");
    }
    return String(state);
  }

  _isOn(p) {
    if (!p || !p.avail) return false;
    if (p.val != null) return p.val !== 0;
    return !HP_OFF_RE.test(p.st.state);
  }

  /** A status away from its rest state: a fault contact, "Défaut & alarme"... */
  _isAbnormal(p) {
    if (!p || !p.avail) return false;
    const state = p.st.state;
    if (state === "on") return true;
    if (state === "off") return false;
    if (p.val != null) return p.val !== 0;
    // Multi-state: the first text is the rest state ("Normal", "Opérationnel").
    const texts = p.a.options || p.a.state_text;
    if (Array.isArray(texts) && texts.length) return state !== String(texts[0]);
    return !HP_NORMAL_RE.test(state);
  }

  // ---- classification ------------------------------------------------------

  _classify() {
    const overrides = this._config.points || {};
    // A point that left the controller (or the selection) lingers in Home
    // Assistant as a `restored` placeholder: a name without any BACnet data,
    // which must not be taken for the live point that replaced it.
    const pts = this._deviceEntityIds()
      .map((id) => this._point(id))
      .filter((p) => p && !p.a.restored);
    const forced = {};
    for (const [key, entityId] of Object.entries(overrides)) {
      let p = pts.find((x) => x.id === entityId);
      if (!p) p = this._point(entityId);
      if (p) {
        p.used = true;
        forced[key] = p;
      }
    }
    // A role finder over a pool of points; `prefix` scopes the overrides
    // ("hp1.", "hotTank.").
    const finder = (pool, table, prefix) => (key, extra) => {
      const def = table[key];
      const settle = (p) => {
        if (p) {
          p.used = true;
          if (!def.rw) p.writable = false;
        }
        return p || null;
      };
      if (forced[prefix + key]) return settle(forced[prefix + key]);
      const ok = extra || (() => true);
      // A point that answers wins over a dead one with the same name.
      const take = (pred) => {
        const fits = (p) => !p.used && pred(p) && ok(p);
        return settle(pool.find((p) => p.avail && fits(p)) || pool.find(fits));
      };
      return (
        take((p) => def.sn.includes(p.sn)) ||
        (def.re ? take((p) => !HP_KNOWN_SN.has(p.sn) && def.re.test(p.norm)) : null)
      );
    };

    // ---- heat pumps: one per `Hpu<n>` level of the tree --------------------
    const byGen = new Map();
    for (const p of pts) {
      if (!p.gen) continue;
      if (!byGen.has(p.gen.n)) byGen.set(p.gen.n, { n: p.gen.n, pool: [], name: null });
      const g = byGen.get(p.gen.n);
      g.pool.push(p);
      // "Pompe à chaleur 1" rather than "PAC 1 (Pompe à chaleur 1)".
      const label = p.gen.label;
      if (label && (!g.name || label.length < g.name.length)) g.name = label;
    }
    const buildGen = (g, table) => {
      const role = finder(g.pool, table, `hp${g.n || 1}.`);
      for (const key of Object.keys(HP_GEN)) g[key] = role(key);
      g.faults = g.pool.filter((p) => !p.used && p.domain === "binary_sensor" &&
        (/^(Def|Flt|Alm)/.test(p.sn || "") || HP_FAULT_RE.test(p.norm)));
      g.faults.forEach((p) => (p.used = true));
      const live = [g.cmp, g.fb].filter((p) => p && p.avail);
      g.running = live.length
        ? live.some((p) => this._isOn(p))
        : !!((g.freq && g.freq.val > 0) || (g.pwr && g.pwr.val > 0));
      const modeOf = (p) => {
        if (!p || !p.avail) return null;
        const text = this._dis(p);
        if (HP_COOL_RE.test(text)) return "cold";
        return HP_HEAT_RE.test(text) ? "hot" : null;
      };
      // What the machine reports first, then what it is asked to do.
      g.mode = modeOf(g.unitSta) || modeOf(g.htgClg) || modeOf(g.chOvr) || "hot";
      g.defrosting = this._isOn(g.defrost) || this._isOn(g.dfrSta);
      g.fault = this._isAbnormal(g.flt) || this._isAbnormal(g.comm) ||
        g.faults.some((p) => this._isAbnormal(p));
      g.state = g.fault ? "fault"
        : g.defrosting ? "defrost"
        : g.running ? (g.mode === "cold" ? "cooling" : "heating")
        : "off";
      g.hasCycle = !!(g.tDis || g.tSuc || g.tCond || g.tLiq || g.tCoil);
      return g;
    };
    let gens = [...byGen.values()].sort((a, b) => a.n - b.n).map((g) => buildGen(g, HP_GEN));
    gens.forEach((g, i) => {
      if (!g.n) g.n = i + 1;
      g.key = String(g.n);
      g.short = `${this._t("hp")} ${g.n}`;
      if (!g.name) g.name = g.short;
    });

    // ---- buffer tanks ------------------------------------------------------
    const tanks = {};
    for (const p of pts) {
      if (!p.tank || p.gen) continue;
      const side = p.tank.cold ? "cold" : "hot";
      if (!tanks[side]) tanks[side] = { pool: [], name: p.tank.label };
      tanks[side].pool.push(p);
    }
    for (const [side, tank] of Object.entries(tanks)) {
      const role = finder(tank.pool, HP_TANK, `${side}Tank.`);
      tank.temps = [];
      // A forced sensor is returned on every call: take it once.
      for (let p; (p = role("t")) && !tank.temps.includes(p); ) tank.temps.push(p);
      tank.temps.sort((a, b) => (a.idx == null ? 0 : a.idx) - (b.idx == null ? 0 : b.idx));
      tank.temps = tank.temps.slice(0, 4);
      tank.prSpT = role("prSpT");
      tank.req1 = role("req1");
      tank.req2 = role("req2");
      [tank.prSpT, tank.req1, tank.req2].filter(Boolean).forEach((p) => (p.ctx = true));
    }

    // ---- plant level -------------------------------------------------------
    const rest = pts.filter((p) => !p.gen && !p.tank);
    const plant = finder(rest, HP_PLANT, "");
    const pl = {};
    for (const key of Object.keys(HP_PLANT)) pl[key] = plant(key);
    // An installation that is the heat pump itself has no `Hpu` level: its
    // machine points hang straight under the device.
    if (!gens.length) {
      const g = buildGen({ n: 1, pool: rest, name: null }, HP_GEN);
      if (Object.keys(HP_GEN).some((key) => g[key]) || g.faults.length) {
        g.key = "1";
        g.short = `${this._t("hp")} 1`;
        g.name = g.short;
        gens = [g];
      }
    }
    const side = (kind, tFl, tRt) => {
      const tank = tanks[kind] || null;
      if (!tank && !tFl && !tRt) return null;
      return {
        kind, tank, tFl, tRt,
        active: gens.some((g) => g.running && g.mode === kind),
      };
    };
    const sides = [side("hot", pl.tFlHw, pl.tRtHw), side("cold", pl.tFlChw, pl.tRtChw)]
      .filter(Boolean);

    let tOa = null;
    const address = pts.length ? pts[0].a.device_address : null;
    const outside = this._outsideEntityId(address);
    if (outside) tOa = this._point(outside);
    if (!tOa) tOa = (gens.find((g) => g.tExt) || {}).tExt || null;

    const list = (title, rows) => ({ title, rows: rows.filter(Boolean) });
    const lists = [];
    lists.push(
      list(this._t("operation"), [
        pl.opModMan, pl.prOpMod, pl.rsn, pl.sched, pl.ack, pl.prfMan, pl.prPrf,
        pl.hwSide, pl.chwSide, pl.reqSt2,
      ])
    );
    const tankRows = (t) => (t ? [t.prSpT, t.req1, t.req2] : []);
    lists.push(
      list(this._t("hotWater"), [
        pl.spTHw, pl.prSpTHw, pl.diffHw, pl.hReq, pl.spHReq,
      ].concat(tankRows(tanks.hot)))
    );
    lists.push(
      list(this._t("chilledWater"), [
        pl.spTChw, pl.prSpTChw, pl.diffChw, pl.cReq, pl.spCReq,
      ].concat(tankRows(tanks.cold)))
    );
    for (const g of gens) {
      lists.push(
        list(g.name, [
          g.onOff, g.chOvr, g.prOpMod, g.unitSta, g.cmd, g.fb, g.htgClg, g.spT,
          g.prSpT, g.pump, g.flow, g.defrost, g.dfrSta, g.comm, g.diag,
        ].concat(g.faults, [g.flt, g.rst]))
      );
    }

    const others = pts
      .filter((p) => !p.used)
      .sort((a, b) =>
        (a.group + "\u0000" + a.leaf).localeCompare(b.group + "\u0000" + b.leaf)
      );
    const sel = gens.find((g) => g.key === this._selGen) || gens[0] || null;
    return {
      gens, sides, pl, tOa, sel,
      lists: lists.filter((l) => l.rows.length),
      others, count: pts.length,
    };
  }

  // ---- rendering -----------------------------------------------------------

  _renderShell() {
    this.shadowRoot.innerHTML = `
      <style>${HP_STYLE}</style>
      <ha-card>
        <div id="body"></div>
        <div id="dlg"></div>
      </ha-card>`;
    const body = this.shadowRoot.getElementById("body");
    body.addEventListener("click", (ev) => this._onBodyClick(ev));
    this.shadowRoot
      .getElementById("dlg")
      .addEventListener("click", (ev) => this._onDialogClick(ev));
  }

  _refresh() {
    const body = this.shadowRoot.getElementById("body");
    if (!body || !this._hass) return;
    if (!this._config.device) {
      if (this._signature !== "unconfigured") {
        this._signature = "unconfigured";
        body.innerHTML = `
          <div class="head"><h2>${hpEsc(this._config.title || this._t("title"))}</h2></div>
          <div class="note">${hpEsc(this._t("hint"))}</div>
          <pre class="code">type: custom:bacnet-heat-pump-card
device: &lt;device id&gt;</pre>`;
      }
      return;
    }
    // Re-render only when one of the plant's states actually changed: hass is
    // reassigned on every state change of the whole instance.
    const ids = this._deviceEntityIds();
    const outside = this._config.outside_temp || this._outsideAuto || "";
    const states = this._hass.states;
    let signature = this._hass.language + "|" + this._openOthers + "|" + this._selGen + "|";
    const forced = Object.values(this._config.points || {});
    for (const id of ids.concat(outside ? [outside] : [], forced)) {
      const st = states[id];
      signature += id + "=" + (st ? st.state : "?") + ";";
    }
    if (signature === this._signature) return;
    this._signature = signature;
    this._model = this._classify();
    body.innerHTML = this._renderBody(this._model);
  }

  _renderBody(m) {
    const device = (this._hass.devices || {})[this._config.device];
    const title =
      this._config.title ||
      (device && (device.name_by_user || device.name)) ||
      this._t("title");
    if (!m.count) {
      return `<div class="head"><h2>${hpEsc(title)}</h2></div>
        <div class="note">${hpEsc(this._t("noPoints"))}</div>`;
    }
    const chips = [];
    const chip = (label, p, cls) => {
      if (!p) return;
      chips.push(
        `<button class="chip ${cls || ""}" data-pt="${hpEsc(p.id)}">
           <span class="chip-k">${hpEsc(label)}</span>${hpEsc(this._dis(p))}
         </button>`
      );
    };
    chip(this._t("plant"), m.pl.pltSta, this._isAbnormal(m.pl.pltSta) ? "alarm" : "");
    chip(this._t("mode"), m.pl.prOpMod);
    chip(this._t("profile"), m.pl.prPrf);
    chip(this._t("outside"), m.tOa);
    if (this._isOn(m.pl.hReq)) chip(this._t("heatReq"), m.pl.hReq, "heat");
    if (this._isOn(m.pl.cReq)) chip(this._t("coolReq"), m.pl.cReq, "cool");

    const show = (s) => this._sections.includes(s);
    const top = [];
    if (show("synoptic")) {
      top.push(`<section class="box"><h3>${hpEsc(this._t("production"))}</h3>${
        m.gens.length || m.sides.length
          ? this._renderSynoptic(m)
          : `<div class="note">${hpEsc(this._t("noHp"))}</div>`
      }</section>`);
    }
    if (show("cycle") && m.gens.length) {
      const toggle = m.gens.length > 1
        ? `<div class="seg mini">${m.gens.map((g) =>
            `<button data-act="gen" data-v="${hpEsc(g.key)}" class="${g === m.sel ? "sel" : ""}">${hpEsc(g.short)}</button>`
          ).join("")}</div>`
        : "";
      top.push(`<section class="box fill"><div class="box-h"><h3>${hpEsc(this._t("cycle"))}</h3>${toggle}</div>${this._renderCycle(m.sel)}</section>`);
    }
    const lists = show("settings")
      ? m.lists.map((l) => this._renderList(l.title, l.rows)).join("")
      : "";
    let others = "";
    if (show("others") && m.others.length) {
      let rows = "";
      if (this._openOthers) {
        let group = null;
        for (const p of m.others) {
          if (p.group !== group) {
            group = p.group;
            if (group) rows += `<div class="sep">${hpEsc(group)}</div>`;
          }
          rows += this._renderRow(p);
        }
      }
      others = `<section class="box wide">
        <button class="fold" data-act="others" aria-expanded="${this._openOthers}">
          <span class="caret ${this._openOthers ? "open" : ""}">▸</span>
          ${hpEsc(this._t("others"))} <span class="count">${m.others.length}</span>
        </button>${rows ? `<div class="others">${rows}</div>` : ""}
      </section>`;
    }
    const note = this._note
      ? `<div class="note ${this._note.kind}">${hpEsc(this._note.text)}</div>`
      : "";
    return `
      <div class="head"><h2>${hpEsc(title)}</h2><div class="chips">${chips.join("")}</div></div>
      ${note}
      ${top.length ? `<div class="grid top">${top.join("")}</div>` : ""}
      ${lists ? `<div class="grid">${lists}</div>` : ""}
      ${others}`;
  }

  _renderList(title, rows) {
    return `<section class="box"><h3>${hpEsc(title)}</h3>${rows
      .map((p) => this._renderRow(p))
      .join("")}</section>`;
  }

  _renderRow(p) {
    const alarm = p.domain === "binary_sensor" && p.st.state === "on" &&
      HP_FAULT_RE.test(p.norm);
    return `<button class="row ${p.writable ? "rw" : ""} ${p.avail ? "" : "stale"} ${alarm ? "alarm" : ""}"
        data-pt="${hpEsc(p.id)}" title="${hpEsc(p.group ? p.group + " · " + p.leaf : p.leaf)}">
        <span class="row-k">${hpEsc(p.ctx && p.parent && p.parent !== p.a.equipment ? p.parent + " · " + p.leaf : p.leaf)}</span>
        <span class="row-v">${hpEsc(this._dis(p))}${p.writable ? '<span class="pen">✎</span>' : ""}</span>
      </button>`;
  }

  _stateLabel(g) {
    return this._t(g.state);
  }

  /** Fan of an air-source machine: a ring and four blades. */
  _fan(cx, cy, r) {
    const blade = `M${cx} ${cy} C${cx + r * 0.15} ${cy - r * 0.5} ${cx + r * 0.7} ${cy - r * 0.7} ${cx + r * 0.22} ${cy - r * 0.86} C${cx - r * 0.2} ${cy - r * 0.78} ${cx - r * 0.14} ${cy - r * 0.38} ${cx} ${cy} Z`;
    return `<g class="fan">
      <circle cx="${cx}" cy="${cy}" r="${r}" class="fan-ring"/>
      ${[0, 90, 180, 270].map((deg) =>
        `<path d="${blade}" transform="rotate(${deg} ${cx} ${cy})" class="blade"/>`
      ).join("")}
      <circle cx="${cx}" cy="${cy}" r="${Math.max(1.8, r * 0.13)}" class="hub"/>
    </g>`;
  }

  /** Compressor symbol; the two lines converge towards the discharge. */
  _compressor(cx, cy, r, g, flip) {
    const p = g.cmp || g.fb || g.freq;
    const tip = `${this._t("compressor")}${p ? " : " + this._dis(p) : ""}`;
    return `<g class="cmp ${g.running ? "on" : "off"}" ${p ? `data-pt="${hpEsc(p.id)}"` : ""}
        ${flip ? `transform="translate(${2 * cx} 0) scale(-1 1)"` : ""}>
      <title>${hpEsc(tip)}</title>
      <circle cx="${cx}" cy="${cy}" r="${r}" class="cmp-body"/>
      <path d="M${cx - r * 0.62} ${cy - r * 0.78} L${cx + r * 0.95} ${cy - r * 0.3} M${cx - r * 0.62} ${cy + r * 0.78} L${cx + r * 0.95} ${cy + r * 0.3}" class="cmp-sym"/>
    </g>`;
  }

  _renderSynoptic(m) {
    const gens = m.gens.slice(0, 4);
    const sides = m.sides;
    const n = gens.length;
    const W = Math.max(360, 20 + 170 * n);
    const gx = (i) => (W - 170 * n) / 2 + 85 + 170 * i;
    const sideX = (j) => (sides.length === 1 ? W / 2 : W / 2 + (j ? 85 : -85));
    const off = 20; // half the gap between a supply pipe and its return
    const f = (v) => Math.round(v * 10) / 10;
    const bubble = (x, y, w, label, p, cls) => {
      if (!p) return "";
      return `<g class="bub ${cls || ""} ${p.avail ? "" : "stale"}" data-pt="${hpEsc(p.id)}">
        <title>${hpEsc(p.leaf)}</title>
        <rect x="${f(x)}" y="${y}" width="${w}" height="34" rx="6"/>
        <text x="${f(x + w / 2)}" y="${y + 13}" class="bub-k">${hpEsc(label)}</text>
        <text x="${f(x + w / 2)}" y="${y + 28}" class="bub-v">${hpEsc(this._dis(p))}</text>
      </g>`;
    };

    // Vertical bands, top to bottom: consumers, tanks, header, stubs, machines.
    const anyCons = sides.some((s) => s.tFl || s.tRt);
    const anyTank = sides.some((s) => s.tank);
    let y = sides.length ? 20 : 6;
    const yCons = y;
    if (sides.length) y += anyCons ? 56 : 18;
    const yTank = y;
    if (anyTank) y += 116;
    else if (sides.length) y += 10;
    const yHead = y;
    const header = sides.length > 0 && (n > 1 || sides.length > 1);
    if (header) y += 14;
    const yStub = y;
    y += n ? 46 : 0;
    const yUnit = y;
    const H = yUnit + (n ? 98 : 8);

    let svg = "";
    // ---- consumer side: one column per medium ------------------------------
    sides.forEach((s, j) => {
      const cx = sideX(j);
      const top = anyCons ? yCons + 34 : yCons + 4;
      const flow = s.active
        ? `<path d="M${cx - off} ${yHead} V${top}" class="flow"/><path d="M${cx + off} ${top} V${yHead}" class="flow"/>`
        : "";
      let tank = "";
      if (s.tank) {
        const t = s.tank;
        const rows = t.temps.length + (t.prSpT ? 1 : 0);
        const rowY = (k) => f(yTank + (90 * (k + 1)) / (rows + 1) + 4);
        const big = t.temps.length === 1;
        tank = `<g class="tank"><title>${hpEsc(t.name || "")}</title>
          <rect x="${cx - 42}" y="${yTank}" width="84" height="90" rx="16"/></g>` +
          t.temps.map((p, k) =>
            `<text x="${cx}" y="${rowY(k)}" class="tank-v ${big ? "big" : ""} ${p.avail ? "" : "stale"}" data-pt="${hpEsc(p.id)}"><title>${hpEsc(p.leaf)}${p.idx != null ? " (" + p.idx + ")" : ""}</title>${hpEsc(this._dis(p))}</text>`
          ).join("") +
          (t.prSpT
            ? `<text x="${cx}" y="${rowY(t.temps.length)}" class="tank-sp ${t.prSpT.avail ? "" : "stale"}" data-pt="${hpEsc(t.prSpT.id)}"><title>${hpEsc(t.prSpT.leaf)}</title>${hpEsc(this._t("setpoint"))} ${hpEsc(this._dis(t.prSpT))}</text>`
            : "") +
          [t.req1, t.req2].map((p, k) =>
            p
              ? `<g class="req ${this._isOn(p) ? "on" : ""}" data-pt="${hpEsc(p.id)}">
                   <title>${hpEsc(p.leaf)} : ${hpEsc(this._dis(p))}</title>
                   <circle cx="${cx + 56}" cy="${yTank + 34 + k * 22}" r="8"/>
                   <text x="${cx + 56}" y="${yTank + 37.5 + k * 22}">${k + 1}</text>
                 </g>`
              : ""
          ).join("");
      }
      svg += `<g class="side ${s.kind}">
        <text x="${cx}" y="12" class="zone">${hpEsc(this._t(s.kind === "cold" ? "chilledWater" : "hotWater").toUpperCase())}</text>
        <path d="M${cx - off} ${yHead} V${top}" class="pipe sup"/>
        <path d="M${cx + off} ${top} V${yHead}" class="pipe ret"/>
        ${flow}
        ${anyCons && (s.tFl || s.tRt) ? "" : `
          <path d="M${cx - off - 7} ${top + 12} H${cx - off + 7} L${cx - off} ${top} Z" class="arrow"/>
          <path d="M${cx + off - 7} ${top} H${cx + off + 7} L${cx + off} ${top + 12} Z" class="arrow"/>`}
        ${tank}
        ${bubble(cx - 76, yCons, 72, this._t("supply"), s.tFl, "sup")}
        ${bubble(cx + 4, yCons, 72, this._t("ret"), s.tRt, "ret")}
      </g>`;
    });

    // ---- heat pumps --------------------------------------------------------
    gens.forEach((g, i) => {
      const cx = gx(i);
      const ux = cx - 78;
      const top = sides.length ? yStub : yStub + 4;
      const flow = g.running
        ? `<path d="M${cx - off} ${yUnit} V${top}" class="flow"/><path d="M${cx + off} ${top} V${yUnit}" class="flow"/>`
        : "";
      const pump = g.pump
        ? `<g class="pump ${this._isOn(g.pump) ? "on" : "off"}" data-pt="${hpEsc(g.pump.id)}">
             <title>${hpEsc(g.pump.leaf)} : ${hpEsc(this._dis(g.pump))}</title>
             <circle cx="${cx + off}" cy="${yStub + 23}" r="9" class="pump-body"/>
             <path class="dir" d="M${cx + off - 5} ${yStub + 20} H${cx + off + 5} L${cx + off} ${yStub + 28} Z"/>
           </g>`
        : `<path d="M${cx + off - 7} ${yStub + 17} H${cx + off + 7} L${cx + off} ${yStub + 29} Z" class="arrow"/>`;
      const value = (p, yy, title) =>
        p
          ? `<text x="${ux + 92}" y="${yy}" class="unit-v ${p.avail ? "" : "stale"}" data-pt="${hpEsc(p.id)}"><title>${hpEsc(title || p.leaf)}</title>${hpEsc(this._dis(p))}</text>`
          : "";
      svg += `<g class="gen ${g.mode} ${g.state}">
        <path d="M${cx - off} ${yUnit} V${top}" class="pipe sup"/>
        <path d="M${cx + off} ${top} V${yUnit}" class="pipe ret"/>
        ${flow}
        ${sides.length ? "" : `<path d="M${cx - off - 7} ${top + 12} H${cx - off + 7} L${cx - off} ${top} Z" class="arrow"/>`}
        ${pump}
        ${bubble(cx - 82, yStub + 6, 54, this._t("outlet"), g.tOut, "sup small")}
        ${bubble(cx + 32, yStub + 6, 52, this._t("inlet"), g.tIn, "ret small")}
        <g class="unit ${g === m.sel && n > 1 ? "sel" : ""}" data-act="gen" data-v="${hpEsc(g.key)}">
          <title>${hpEsc(g.name)} — ${hpEsc(this._stateLabel(g))}</title>
          <rect x="${ux}" y="${yUnit}" width="156" height="90" rx="10" class="unit-box"/>
          <text x="${ux + 10}" y="${yUnit + 18}" class="unit-t">${hpEsc(g.short)}</text>
          <rect x="${ux + 78}" y="${yUnit + 6}" width="70" height="17" rx="8.5" class="pill"/>
          <text x="${ux + 113}" y="${yUnit + 18}" class="pill-t">${hpEsc(this._stateLabel(g))}</text>
          ${this._fan(ux + 26, yUnit + 52, 15)}
        </g>
        ${this._compressor(ux + 66, yUnit + 52, 13, g, false)}
        ${value(g.freq, yUnit + 49, this._t("compressor"))}
        ${value(g.pwr, yUnit + 65)}
        ${g.tExt
          ? `<text x="${ux + 10}" y="${yUnit + 83}" class="unit-s ${g.tExt.avail ? "" : "stale"}" data-pt="${hpEsc(g.tExt.id)}"><title>${hpEsc(g.tExt.leaf)}</title>${hpEsc(this._t("ext"))} ${hpEsc(this._dis(g.tExt))}</text>`
          : ""}
      </g>`;
    });

    // The header hides how the machines are switched between the two media:
    // the changeover valves are not known to the card.
    const bar = header
      ? `<rect x="14" y="${yHead}" width="${W - 28}" height="14" rx="7" class="header"><title>${hpEsc(this._t("manifold"))}</title></rect>`
      : "";
    return `
      <svg class="syn" viewBox="0 0 ${W} ${H}" role="img" aria-label="${hpEsc(this._t("production"))}">
        ${svg}
        ${bar}
      </svg>`;
  }

  /** Refrigerant circuit of one machine; the pressure sides follow its mode. */
  _renderCycle(g) {
    if (!g || !g.hasCycle) {
      return `<div class="note">${hpEsc(this._t("cycleNone"))}</div>`;
    }
    const W = 460, H = 300;
    const xL = 120, xR = 330, yT = 78, yB = 226, xC = 225;
    const cold = g.mode === "cold";
    // The four legs of the loop, written in the direction the refrigerant
    // flows in heating mode: compressor > water exchanger > expansion valve >
    // air coil > compressor. Cooling runs the same loop backwards.
    const legs = {
      tr: [[xC + 18, yT], [xR, yT], [xR, 110]],
      br: [[xR, 194], [xR, yB], [xC + 12, yB]],
      bl: [[xC - 12, yB], [xL, yB], [xL, 194]],
      tl: [[xL, 110], [xL, yT], [xC - 18, yT]],
    };
    const d = (key) => {
      const pts = cold ? legs[key].slice().reverse() : legs[key];
      return pts.map((pt, i) => `${i ? "L" : "M"}${pt[0]} ${pt[1]}`).join(" ");
    };
    // High pressure from the compressor to the expansion valve, through the
    // exchanger that condenses: the water one when heating, the coil when
    // cooling.
    const high = cold ? ["tl", "bl"] : ["tr", "br"];
    const live = g.running ? "live" : "";
    const leg = (key) => {
      const cls = high.includes(key) ? "hi" : "lo";
      return `<path d="${d(key)}" class="rf ${cls} ${live}"/>` +
        (g.running ? `<path d="${d(key)}" class="flow thin"/>` : "");
    };
    const hiX = cold ? (xL + xC - 18) / 2 : (xC + 18 + xR) / 2;
    const loX = cold ? (xC + 18 + xR) / 2 : (xL + xC - 18) / 2;
    const tag = (x, yy, key, p, cls) =>
      p
        ? `<g class="tag ${cls || ""} ${p.avail ? "" : "stale"}" data-pt="${hpEsc(p.id)}">
             <title>${hpEsc(p.leaf)}</title>
             <text x="${x}" y="${yy}" class="tag-k">${hpEsc(key)}</text>
             <text x="${x}" y="${yy + 15}" class="tag-v">${hpEsc(this._dis(p))}</text>
           </g>`
        : "";
    const bubble = (yy, label, p, cls) =>
      p
        ? `<g class="bub ${cls} ${p.avail ? "" : "stale"}" data-pt="${hpEsc(p.id)}">
             <title>${hpEsc(p.leaf)}</title>
             <rect x="378" y="${yy}" width="76" height="34" rx="6"/>
             <text x="416" y="${yy + 13}" class="bub-k">${hpEsc(label)}</text>
             <text x="416" y="${yy + 28}" class="bub-v">${hpEsc(this._dis(p))}</text>
           </g>`
        : "";
    const zig = [];
    for (let k = 0; k <= 6; k++) zig.push(`${xL + (k % 2 ? 9 : -9)} ${118 + k * 11.3}`);
    return `
      <svg class="cycle ${g.mode} ${g.state}" viewBox="0 36 ${W} ${H - 66}" role="img" aria-label="${hpEsc(this._t("cycle"))}">
        ${leg("tr")}${leg("br")}${leg("bl")}${leg("tl")}
        <g class="water">
          <path d="M${xR + 16} 130 H378" class="pipe sup thin"/>
          <path d="M378 174 H${xR + 16}" class="pipe ret thin"/>
          ${g.running ? `<path d="M${xR + 16} 130 H378" class="flow thin"/><path d="M378 174 H${xR + 16}" class="flow thin"/>` : ""}
        </g>
        <g class="exch"><title>${hpEsc(this._t("exchanger"))}</title>
          <rect x="${xR - 16}" y="110" width="32" height="84" rx="4"/>
          <path d="M${xR - 16} 124 L${xR + 16} 138 M${xR - 16} 145 L${xR + 16} 159 M${xR - 16} 166 L${xR + 16} 180"/>
        </g>
        <g class="exch"><title>${hpEsc(this._t("coil"))}</title>
          <rect x="${xL - 16}" y="110" width="32" height="84" rx="4"/>
          <path d="M${zig.join(" L")}" class="zig"/>
        </g>
        ${this._fan(58, 140, 20)}
        <g class="xv"><title>${hpEsc(this._t("expValve"))}</title>
          <path d="M${xC - 12} ${yB - 8} L${xC} ${yB} L${xC - 12} ${yB + 8} Z M${xC + 12} ${yB - 8} L${xC} ${yB} L${xC + 12} ${yB + 8} Z"/>
        </g>
        ${this._compressor(xC, yT, 18, g, cold)}
        ${g.freq
          ? `<text x="${xC}" y="${yT + 36}" class="cy-v ${g.freq.avail ? "" : "stale"}" data-pt="${hpEsc(g.freq.id)}"><title>${hpEsc(g.freq.leaf)}</title>${hpEsc(this._dis(g.freq))}</text>`
          : ""}
        <text x="${xC}" y="150" class="cy-state">${hpEsc(this._stateLabel(g))}</text>
        ${g.pwr
          ? `<text x="${xC}" y="170" class="cy-v ${g.pwr.avail ? "" : "stale"}" data-pt="${hpEsc(g.pwr.id)}"><title>${hpEsc(g.pwr.leaf)}</title>${hpEsc(this._dis(g.pwr))}</text>`
          : ""}
        ${tag(hiX, yT - 30, this._t("discharge"), g.tDis, "hi")}
        ${tag(loX, yT - 30, this._t("suction"), g.tSuc, "lo")}
        ${g.tCond
          ? `<text x="${hiX}" y="${yT + 17}" class="cy-s ${g.tCond.avail ? "" : "stale"}" data-pt="${hpEsc(g.tCond.id)}"><title>${hpEsc(g.tCond.leaf)}</title>${hpEsc(this._t("condensing"))} ${hpEsc(this._dis(g.tCond))}</text>`
          : ""}
        ${tag(hiX, yB + 19, this._t("liquid"), g.tLiq, "hi")}
        ${tag(58, 180, this._t("air"), g.tExt)}
        ${tag(58, 222, this._t("coil"), g.tCoil)}
        ${bubble(113, this._t("outletW"), g.tOut, "sup")}
        ${bubble(157, this._t("inletW"), g.tIn, "ret")}
      </svg>`;
  }

  // ---- interaction ---------------------------------------------------------

  _findPoint(entityId) {
    // Read-only roles are settled by the classification: reuse its points.
    const m = this._model;
    if (m) {
      const all = [m.tOa].concat(
        ...m.lists.map((l) => l.rows),
        m.others,
        ...m.sides.map((s) => [s.tFl, s.tRt].concat(
          s.tank ? s.tank.temps.concat([s.tank.prSpT, s.tank.req1, s.tank.req2]) : []
        )),
        ...m.gens.map((g) => Object.keys(HP_GEN).map((key) => g[key])),
        Object.values(m.pl)
      );
      const known = all.find((p) => p && p.id === entityId);
      if (known) return known;
    }
    return this._point(entityId);
  }

  _moreInfo(entityId) {
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        detail: { entityId },
        bubbles: true,
        composed: true,
      })
    );
  }

  _onBodyClick(ev) {
    const path = ev.composedPath();
    for (const el of path) {
      if (!(el instanceof Element)) continue;
      if (el.id === "body") break;
      if (el.dataset.act === "others") {
        this._openOthers = !this._openOthers;
        this._refresh();
        return;
      }
      if (el.dataset.act === "gen") {
        this._selGen = el.dataset.v;
        this._refresh();
        return;
      }
      if (el.dataset.pt) {
        const p = this._findPoint(el.dataset.pt);
        if (!p) return;
        if (p.writable && p.avail) this._openPoint(p);
        else this._moreInfo(p.id);
        return;
      }
    }
  }

  _openPoint(p) {
    const field = { p, label: p.leaf, value: "" };
    if (p.domain === "switch" || p.domain === "input_boolean") {
      field.kind = "bool";
      field.value = p.st.state === "on" ? "on" : "off";
    } else if (Array.isArray(p.a.options)) {
      field.kind = "enum";
      field.value = p.st.state;
    } else {
      field.kind = "num";
      field.value = p.val == null ? "" : String(p.val);
    }
    this._dlg = { title: p.leaf, sub: p.group, fields: [field], step: 1, error: null };
    this._note = null;
    this._renderDialog(true);
  }

  _closeDialog() {
    this._dlg = null;
    this._renderDialog();
  }

  _optionLabel(field, value) {
    if (field.kind === "bool") {
      const text = value === "on" ? field.p.a.active_text : field.p.a.inactive_text;
      return text ? String(text) : this._t(value);
    }
    if (field.kind === "num") {
      const n = Number(String(value).replace(",", "."));
      return this._fmtNum(n, 2) + (field.p.unit ? " " + field.p.unit : "");
    }
    return String(value);
  }

  /** Read the inputs into the dialog model; returns the fields to write. */
  _collectChanges() {
    const dlg = this._dlg;
    const root = this.shadowRoot.getElementById("dlg");
    const changes = [];
    dlg.error = null;
    dlg.fields.forEach((field, i) => {
      const input = root.querySelector(`[data-field="${i}"]`);
      if (input) field.value = input.value;
      if (!field.p.writable || !field.p.avail && field.kind !== "num") return;
      if (field.kind === "num") {
        const text = String(field.value).trim().replace(",", ".");
        if (text === "" && field.p.val == null) return;
        const n = Number(text);
        if (text === "" || !Number.isFinite(n)) {
          dlg.error = this._t("invalid");
          return;
        }
        if (n !== field.p.val) changes.push({ field, value: n });
      } else if (field.value !== field.p.st.state) {
        changes.push({ field, value: field.value });
      }
    });
    if (!dlg.error && !changes.length) dlg.error = this._t("unchanged");
    return dlg.error ? null : changes;
  }

  _dialogAdvance() {
    const dlg = this._dlg;
    if (!dlg || dlg.busy) return;
    if (dlg.step === 1) {
      const changes = this._collectChanges();
      if (changes) {
        dlg.changes = changes;
        dlg.step = 2;
      }
      this._renderDialog();
    } else {
      this._write();
    }
  }

  async _write() {
    const dlg = this._dlg;
    dlg.busy = true;
    dlg.error = null;
    this._renderDialog();
    try {
      for (const { field, value } of dlg.changes) {
        const entity_id = field.p.id;
        const domain = field.p.domain;
        if (field.kind === "bool") {
          await this._hass.callService(domain, value === "on" ? "turn_on" : "turn_off", { entity_id });
        } else if (field.kind === "enum") {
          await this._hass.callService(domain, "select_option", { entity_id, option: value });
        } else {
          await this._hass.callService(domain, "set_value", { entity_id, value });
        }
      }
      this._dlg = null;
      this._note = { kind: "ok", text: `« ${dlg.title} » : ${this._t("written")}` };
      this._signature = null;
      this._renderDialog();
      this._refresh();
      setTimeout(() => {
        this._note = null;
        this._signature = null;
        this._refresh();
      }, 4000);
    } catch (err) {
      dlg.busy = false;
      dlg.error = (err && err.message) || String(err);
      this._renderDialog();
    }
  }

  _onDialogClick(ev) {
    for (const el of ev.composedPath()) {
      if (!(el instanceof Element)) continue;
      const act = el.dataset.act;
      if (!act) continue;
      if (act === "close") this._closeDialog();
      else if (act === "next") this._dialogAdvance();
      else if (act === "back") {
        this._dlg.step = 1;
        this._dlg.error = null;
        this._renderDialog();
      } else if (act === "history") {
        const id = el.dataset.id;
        this._closeDialog();
        this._moreInfo(id);
      } else if (act === "bool") {
        const field = this._dlg.fields[Number(el.dataset.i)];
        field.value = el.dataset.v;
        this._renderDialog();
      }
      return;
    }
  }

  _renderDialog(focus) {
    const root = this.shadowRoot.getElementById("dlg");
    if (!root) return;
    const dlg = this._dlg;
    if (!dlg) {
      root.innerHTML = "";
      return;
    }
    let content = "";
    if (dlg.step === 1) {
      content = dlg.fields.map((field, i) => {
        const p = field.p;
        const locked = !p.writable;
        let input;
        if (field.kind === "bool") {
          input = `<div class="seg">${["off", "on"].map((v) =>
            `<button data-act="bool" data-i="${i}" data-v="${v}" class="${field.value === v ? "sel" : ""}">${hpEsc(this._optionLabel(field, v))}</button>`
          ).join("")}</div><input type="hidden" data-field="${i}" value="${hpEsc(field.value)}"/>`;
        } else if (field.kind === "enum") {
          input = `<select data-field="${i}">${p.a.options.map((o) =>
            `<option value="${hpEsc(o)}" ${o === field.value ? "selected" : ""}>${hpEsc(o)}</option>`
          ).join("")}</select>`;
        } else {
          input = `<div class="num"><input data-field="${i}" type="text" inputmode="decimal"
            value="${hpEsc(field.value)}" ${locked ? "disabled" : ""}/>
            <span>${hpEsc(p.unit)}</span></div>`;
        }
        return `<div class="field">
          <label>${hpEsc(field.label)}${locked ? ` <em>(${hpEsc(this._t("readOnly"))})</em>` : ""}</label>
          <div class="cur">${hpEsc(this._t("current"))} : <b>${hpEsc(this._dis(p))}</b>
            <button class="link" data-act="history" data-id="${hpEsc(p.id)}">${hpEsc(this._t("history"))}</button></div>
          ${input}
        </div>`;
      }).join("");
    } else {
      content = `<div class="confirm">${hpEsc(this._t("confirm"))}</div>` +
        dlg.changes.map(({ field, value }) => `
          <div class="change">
            <span>${hpEsc(field.p.leaf)}</span>
            <span><s>${hpEsc(this._dis(field.p))}</s> → <b>${hpEsc(this._optionLabel(field, field.kind === "num" ? String(value) : value))}</b></span>
          </div>`).join("");
    }
    root.innerHTML = `
      <div class="backdrop" data-act="close"></div>
      <div class="modal" role="dialog" aria-modal="true">
        <div class="modal-h">
          <div><div class="modal-t">${hpEsc(dlg.title)}</div>
          ${dlg.sub ? `<div class="modal-s">${hpEsc(dlg.sub)}</div>` : ""}</div>
          <button class="x" data-act="close" aria-label="${hpEsc(this._t("cancel"))}">✕</button>
        </div>
        <div class="modal-b">${content}
          ${dlg.error ? `<div class="note err">${hpEsc(dlg.error)}</div>` : ""}
        </div>
        <div class="modal-f">
          ${dlg.step === 2
            ? `<button class="btn" data-act="back" ${dlg.busy ? "disabled" : ""}>${hpEsc(this._t("back"))}</button>`
            : `<button class="btn" data-act="close">${hpEsc(this._t("cancel"))}</button>`}
          <button class="btn primary ${dlg.step === 2 ? "warn" : ""}" data-act="next" ${dlg.busy ? "disabled" : ""}>
            ${hpEsc(this._t(dlg.step === 2 ? "write" : "next"))}</button>
        </div>
      </div>`;
    if (focus) {
      const first = root.querySelector("input:not([disabled]):not([type=hidden]), select");
      if (first) {
        first.focus();
        if (first.select) first.select();
      }
    }
  }
}

/** BACnet installations known to Home Assistant: [{id, name}]. */
function hpBacnetDevices(hass) {
  if (!hass || !hass.entities || !hass.devices) return [];
  const ids = new Set();
  for (const entry of Object.values(hass.entities)) {
    if (entry.platform === "bacnet" && entry.device_id) ids.add(entry.device_id);
  }
  const out = [];
  for (const id of ids) {
    const device = hass.devices[id];
    if (!device) continue;
    const area = device.area_id && hass.areas && hass.areas[device.area_id];
    const name = device.name_by_user || device.name || id;
    out.push({ id, name, label: area ? `${name} — ${area.name}` : name });
  }
  return out.sort((a, b) => a.label.localeCompare(b.label));
}

const HP_STYLE = `
  :host { display: block; --hp-hot: #e2453c; --hp-cold: #3f8fe0; --hp-cold2: #8ec3f5;
    --hp-on: #28bf66; --hp-sp: #9d4edd; --hp-warn: #e08a00; }
  ha-card { padding: 16px; }
  .head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 12px; }
  h2 { margin: 0; font-size: 1.15rem; font-weight: 600; margin-right: auto; }
  h3 { margin: 0 0 8px; font-size: 0.8rem; font-weight: 700; letter-spacing: .03em;
    text-transform: uppercase; color: var(--secondary-text-color, #727272); }
  button { font: inherit; color: inherit; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { border: 1px solid var(--divider-color, #e0e0e0); background: transparent; border-radius: 100px;
    padding: 3px 10px; font-size: 0.8rem; cursor: pointer; }
  .chip-k { color: var(--secondary-text-color, #727272); margin-right: 6px; }
  .chip.alarm { border-color: var(--error-color, #d72339); color: var(--error-color, #d72339); font-weight: 600; }
  .chip.cool { border-color: var(--hp-cold); }
  .chip.heat { border-color: var(--hp-hot); }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 12px; margin-bottom: 12px; }
  .box { border: 1px solid var(--divider-color, #e0e0e0); border-radius: 10px; padding: 12px; min-width: 0; }
  .box.wide { padding: 4px 12px; }
  .box.fill { display: flex; flex-direction: column; }
  .box.fill svg { margin: auto; }
  .note { font-size: 0.85rem; color: var(--secondary-text-color, #727272); margin: 4px 0 10px; }
  .note.ok { color: var(--success-color, #1c703f); }
  .note.err { color: var(--error-color, #d72339); margin: 10px 0 0; }
  .code { margin: 0; padding: 10px 12px; border-radius: 8px; font-size: 0.78rem;
    background: var(--secondary-background-color, #f5f5f5); white-space: pre-wrap; }

  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; width: 100%;
    border: none; background: transparent; text-align: left; padding: 6px 4px; cursor: pointer;
    border-top: 1px solid var(--divider-color, #eee); font-size: 0.88rem; }
  h3 + .row, .sep + .row { border-top: none; }
  .row:hover { background: var(--secondary-background-color, #f5f5f5); }
  .row-k { color: var(--secondary-text-color, #727272); min-width: 0; }
  .row-v { font-weight: 600; text-align: right; white-space: nowrap; }
  .row.rw .row-v { color: var(--primary-color, #03a9f4); }
  .row.stale .row-v { color: var(--disabled-text-color, #9e9e9e); font-weight: 400; }
  .row.alarm .row-v { color: var(--error-color, #d72339); }
  .pen { margin-left: 6px; font-weight: 400; opacity: .7; }
  .sep { font-size: 0.72rem; font-weight: 700; color: var(--secondary-text-color, #727272);
    margin: 10px 0 2px; text-transform: uppercase; letter-spacing: .03em; }
  .fold { display: flex; align-items: center; gap: 8px; width: 100%; border: none; background: transparent;
    padding: 8px 0; cursor: pointer; font-size: 0.88rem; font-weight: 600; text-align: left; }
  .caret { display: inline-block; transition: transform .15s; }
  .caret.open { transform: rotate(90deg); }
  .count { color: var(--secondary-text-color, #727272); font-weight: 400; }
  .others { columns: 300px; column-gap: 24px; padding-bottom: 8px; }
  .others .row, .others .sep { break-inside: avoid; }

  svg { display: block; width: 100%; height: auto; margin: 0 auto; }
  svg.syn { max-height: 440px; }
  svg.cycle { max-height: 340px; }
  svg text { font-family: inherit; fill: var(--primary-text-color, #212121); }
  [data-pt], [data-act] { cursor: pointer; }
  .zone { font-size: 9px; font-weight: 700; letter-spacing: .08em; text-anchor: middle;
    fill: var(--secondary-text-color, #727272); }
  /* Supply and return colours follow the medium: hot water, chilled water,
     or the mode a machine is in. */
  .side.hot, .gen.hot, .cycle.hot { --sup: var(--hp-hot); --ret: var(--hp-cold); }
  .side.cold, .gen.cold, .cycle.cold { --sup: var(--hp-cold); --ret: var(--hp-cold2); }
  .pipe { fill: none; stroke-width: 8; stroke-linejoin: round; }
  .pipe.thin { stroke-width: 6; }
  .pipe.sup { stroke: var(--sup); }
  .pipe.ret { stroke: var(--ret); }
  .flow { fill: none; stroke: #fff; stroke-opacity: .65; stroke-width: 2.5; stroke-linecap: round;
    stroke-dasharray: 1 15; animation: hp-flow 1.1s linear infinite; }
  .flow.thin { stroke-width: 2; }
  @keyframes hp-flow { to { stroke-dashoffset: -16; } }
  .arrow { fill: var(--primary-text-color, #212121); opacity: .75; }
  .header { fill: var(--secondary-background-color, #f5f5f5); stroke: var(--secondary-text-color, #727272); stroke-width: 1.5; }
  .tank rect { fill: var(--card-background-color, #fff); stroke: var(--sup); stroke-width: 2; }
  .tank-v { font-size: 11px; font-weight: 700; text-anchor: middle; }
  .tank-v.big { font-size: 15px; }
  .tank-sp { font-size: 10px; font-weight: 600; text-anchor: middle; fill: var(--hp-sp); }
  .req circle { fill: var(--card-background-color, #fff); stroke: var(--secondary-text-color, #727272); stroke-width: 1.3; }
  .req text { font-size: 9.5px; font-weight: 700; text-anchor: middle; fill: var(--secondary-text-color, #727272); }
  .req.on circle { fill: var(--sup); stroke: var(--sup); }
  .req.on text { fill: #fff; }
  .pump-body { fill: var(--card-background-color, #fff); stroke: var(--primary-text-color, #212121); stroke-width: 1.6; }
  /* The triangle is the pump symbol's flow direction: it never moves. A
     running pump is told by its green body. */
  .pump .dir { fill: var(--secondary-text-color, #727272); }
  .pump.on .pump-body { fill: var(--hp-on); }
  .pump.on .dir { fill: #fff; }
  .end { text-anchor: end; }
  .bub rect { fill: var(--card-background-color, #fff); stroke: var(--divider-color, #bdbdbd); stroke-width: 1.2; }
  .bub.sup rect { stroke: var(--sup); }
  .bub.ret rect { stroke: var(--ret); }
  .bub-k { font-size: 8.5px; font-weight: 700; letter-spacing: .08em; text-anchor: middle;
    fill: var(--secondary-text-color, #727272); }
  .bub-v { font-size: 13px; font-weight: 700; text-anchor: middle; }
  .bub.small .bub-v { font-size: 11.5px; }
  .stale, .bub.stale .bub-v, .tag.stale .tag-v { fill: var(--disabled-text-color, #9e9e9e); }

  .unit-box { fill: var(--card-background-color, #fff); stroke: var(--secondary-text-color, #727272); stroke-width: 1.5; }
  .unit.sel .unit-box { stroke: var(--primary-text-color, #212121); stroke-width: 2.4; }
  .gen.fault .unit-box { stroke: var(--error-color, #d72339); stroke-width: 2.6; }
  .unit-t { font-size: 12px; font-weight: 700; }
  .unit-v { font-size: 12px; font-weight: 700; }
  .unit-s { font-size: 9.5px; fill: var(--secondary-text-color, #727272); }
  .pill { fill: var(--secondary-background-color, #f0f0f0); stroke: var(--divider-color, #bdbdbd); stroke-width: 1; }
  .pill-t { font-size: 9.5px; font-weight: 700; text-anchor: middle; fill: var(--secondary-text-color, #727272); }
  .gen.heating .pill { fill: var(--hp-hot); stroke: var(--hp-hot); }
  .gen.cooling .pill { fill: var(--hp-cold); stroke: var(--hp-cold); }
  .gen.defrost .pill { fill: var(--hp-warn); stroke: var(--hp-warn); }
  .gen.fault .pill { fill: var(--error-color, #d72339); stroke: var(--error-color, #d72339); }
  .gen.heating .pill-t, .gen.cooling .pill-t, .gen.defrost .pill-t, .gen.fault .pill-t { fill: #fff; }
  .fan-ring { fill: none; stroke: var(--secondary-text-color, #727272); stroke-width: 1.4; }
  .blade { fill: var(--secondary-text-color, #727272); opacity: .55; }
  .hub { fill: var(--secondary-text-color, #727272); }
  .cmp-body { fill: var(--card-background-color, #fff); stroke: var(--primary-text-color, #212121); stroke-width: 1.6; }
  .cmp-sym { fill: none; stroke: var(--primary-text-color, #212121); stroke-width: 1.6; stroke-linecap: round; }
  .cmp.on .cmp-body { fill: var(--hp-on); }
  .cmp.on .cmp-sym { stroke: #fff; }

  /* Refrigerant circuit: grey at rest, red on the high pressure side and
     blue on the low pressure side while the compressor runs. */
  .rf { fill: none; stroke-width: 5; stroke-linejoin: round; stroke: var(--secondary-text-color, #727272); opacity: .45; }
  .rf.live { opacity: 1; }
  .rf.live.hi { stroke: var(--hp-hot); }
  .rf.live.lo { stroke: var(--hp-cold); }
  .exch rect { fill: var(--card-background-color, #fff); stroke: var(--primary-text-color, #212121); stroke-width: 1.6; }
  .exch path { fill: none; stroke: var(--secondary-text-color, #727272); stroke-width: 1.3; }
  .xv path { fill: var(--card-background-color, #fff); stroke: var(--primary-text-color, #212121); stroke-width: 1.6; stroke-linejoin: round; }
  .tag-k { font-size: 8.5px; font-weight: 700; letter-spacing: .08em; text-anchor: middle;
    fill: var(--secondary-text-color, #727272); }
  .tag-v { font-size: 13px; font-weight: 700; text-anchor: middle; }
  .cy-v { font-size: 12px; font-weight: 700; text-anchor: middle; }
  .cy-s { font-size: 10px; text-anchor: middle; fill: var(--secondary-text-color, #727272); }
  .cy-state { font-size: 15px; font-weight: 700; text-anchor: middle; fill: var(--secondary-text-color, #727272); }
  .cycle.heating .cy-state { fill: var(--hp-hot); }
  .cycle.cooling .cy-state { fill: var(--hp-cold); }
  .cycle.defrost .cy-state { fill: var(--hp-warn); }
  .cycle.fault .cy-state { fill: var(--error-color, #d72339); }

  .backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.4); z-index: 100; }
  .modal { position: fixed; z-index: 101; left: 50%; top: 50%; transform: translate(-50%, -50%);
    width: min(400px, calc(100vw - 32px)); max-height: calc(100vh - 32px); overflow: auto;
    background: var(--card-background-color, #fff); color: var(--primary-text-color, #212121);
    border-radius: 12px; box-shadow: 0 12px 40px rgba(0,0,0,.35); }
  .modal-h { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: 16px 16px 8px; }
  .modal-t { font-size: 1rem; font-weight: 600; }
  .modal-s { font-size: 0.78rem; color: var(--secondary-text-color, #727272); margin-top: 2px; }
  .x { border: none; background: transparent; cursor: pointer; font-size: 1rem; padding: 4px 8px; }
  .modal-b { padding: 4px 16px 12px; }
  .modal-f { display: flex; justify-content: flex-end; gap: 8px; padding: 8px 16px 16px; }
  .field { margin-top: 12px; }
  .field label { display: block; font-size: 0.82rem; font-weight: 600; margin-bottom: 2px; }
  .field em { font-weight: 400; color: var(--secondary-text-color, #727272); }
  .cur { font-size: 0.78rem; color: var(--secondary-text-color, #727272); margin-bottom: 6px; }
  .link { border: none; background: transparent; cursor: pointer; padding: 0 0 0 8px;
    color: var(--primary-color, #03a9f4); font-size: 0.78rem; text-decoration: underline; }
  .num { display: flex; align-items: center; gap: 8px; }
  .modal input[type=text], .modal select { width: 100%; box-sizing: border-box; padding: 9px 10px; font: inherit;
    border: 1px solid var(--divider-color, #bdbdbd); border-radius: 8px;
    background: var(--card-background-color, #fff); color: var(--primary-text-color, #212121); }
  .modal input:disabled { opacity: .55; }
  .seg { display: flex; gap: 8px; }
  .box-h { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
  .box-h h3 { margin: 0; }
  .seg.mini { gap: 4px; }
  .seg.mini button { flex: none; padding: 3px 10px; font-size: 0.78rem; border-radius: 100px; }
  .seg button { flex: 1; padding: 9px; border-radius: 8px; cursor: pointer;
    border: 1px solid var(--divider-color, #bdbdbd); background: transparent; }
  .seg button.sel { border-color: var(--primary-color, #03a9f4); background: var(--primary-color, #03a9f4); color: #fff; font-weight: 600; }
  .confirm { font-size: 0.88rem; margin: 8px 0; }
  .change { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; font-size: 0.88rem;
    border-top: 1px solid var(--divider-color, #eee); }
  .change s { color: var(--secondary-text-color, #727272); }
  .btn { border: 1px solid var(--divider-color, #bdbdbd); background: transparent; border-radius: 8px;
    padding: 7px 16px; cursor: pointer; font-size: 0.88rem; font-weight: 600; }
  .btn.primary { border-color: var(--primary-color, #03a9f4); background: var(--primary-color, #03a9f4); color: #fff; }
  .btn.primary.warn { border-color: var(--warning-color, #c75300); background: var(--warning-color, #c75300); }
  .btn:disabled { opacity: .5; cursor: default; }
  :is(button, [data-pt], [data-act]):focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 1px; }
  @media (prefers-reduced-motion: reduce) { .flow { animation: none; } }
`;

// Guard against double definition (the versioned ?v= URL may load the module
// more than once).
if (!customElements.get("bacnet-heat-pump-card")) {
  customElements.define("bacnet-heat-pump-card", BacnetHeatPumpCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "bacnet-heat-pump-card",
    name: "BACnet Heat Pump Card",
    description:
      "Heat pump production overview: machines, buffer tanks, refrigerant circuit, setpoints and operating mode of a BACnet installation.",
    preview: false,
    documentationURL: "https://github.com/Morrine74/ha-bacnet",
  });
}

// ---------------------------------------------------------------------------
// Visual editor: pick the installation, title, outside temperature, sections.
// ---------------------------------------------------------------------------

class BacnetHeatPumpCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
  }

  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    // The device list only depends on the registries: do not rebuild the form
    // (and lose focus) on every state change.
    if (first || this._devicesRef !== hass.devices) this._render();
  }

  _t(key) {
    const lang = String((this._hass && this._hass.language) || "en").slice(0, 2);
    return (HP_I18N[lang] || HP_I18N.en)[key] || key;
  }

  _emit(patch) {
    const config = { ...this._config, ...patch };
    for (const key of Object.keys(config)) {
      if (config[key] === "" || config[key] == null) delete config[key];
    }
    this._config = config;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config },
        bubbles: true,
        composed: true,
      })
    );
  }

  _render() {
    if (!this._hass) return;
    this._devicesRef = this._hass.devices;
    const devices = hpBacnetDevices(this._hass);
    const selected = this._config.device || "";
    const sections = Array.isArray(this._config.sections) && this._config.sections.length
      ? this._config.sections
      : HP_SECTIONS;
    const secLabel = { synoptic: "secSynoptic", cycle: "secCycle", settings: "secSettings", others: "secOthers" };
    const temps = Object.keys(this._hass.states)
      .filter((id) => id.startsWith("sensor.") &&
        /°C|°F|K/.test((this._hass.states[id].attributes || {}).unit_of_measurement || ""))
      .sort();
    this.shadowRoot.innerHTML = `
      <style>
        .ed { display: flex; flex-direction: column; gap: 12px; padding: 4px 0; }
        label { font-size: 0.8rem; color: var(--secondary-text-color, #666); display: block; margin-bottom: 4px; }
        select, input[type=text] { width: 100%; box-sizing: border-box; padding: 8px;
          border: 1px solid var(--divider-color, #ccc); border-radius: 6px;
          background: var(--card-background-color, #fff);
          color: var(--primary-text-color, #212121); font-size: 0.9rem; }
        .checks { display: flex; flex-wrap: wrap; gap: 6px 16px; }
        .checks label { display: inline-flex; align-items: center; gap: 6px; margin: 0;
          color: var(--primary-text-color, #212121); font-size: 0.88rem; }
        .ed-note { font-size: 0.78rem; color: var(--warning-color, #b8860b);
          background: var(--secondary-background-color, #faf7ec); padding: 8px 10px; border-radius: 6px; }
      </style>
      <div class="ed">
        ${devices.length ? "" : `<div class="ed-note">${hpEsc(this._t("edNone"))}</div>`}
        <div>
          <label>${hpEsc(this._t("edDevice"))}</label>
          <select id="device">
            <option value="">${hpEsc(this._t("edPick"))}</option>
            ${devices.map((d) =>
              `<option value="${hpEsc(d.id)}" ${d.id === selected ? "selected" : ""}>${hpEsc(d.label)}</option>`
            ).join("")}
          </select>
        </div>
        <div>
          <label>${hpEsc(this._t("edTitle"))}</label>
          <input id="title" type="text" value="${hpEsc(this._config.title || "")}"/>
        </div>
        <div>
          <label>${hpEsc(this._t("edOutside"))}</label>
          <input id="outside" type="text" list="temps" value="${hpEsc(this._config.outside_temp || "")}"/>
          <datalist id="temps">${temps.map((id) => `<option value="${hpEsc(id)}"></option>`).join("")}</datalist>
        </div>
        <div>
          <label>${hpEsc(this._t("edSections"))}</label>
          <div class="checks">${HP_SECTIONS.map((s) =>
            `<label><input type="checkbox" data-sec="${s}" ${sections.includes(s) ? "checked" : ""}/>${hpEsc(this._t(secLabel[s]))}</label>`
          ).join("")}</div>
        </div>
      </div>`;
    const $ = (id) => this.shadowRoot.getElementById(id);
    $("device").addEventListener("change", (ev) => this._emit({ device: ev.target.value }));
    $("title").addEventListener("change", (ev) => this._emit({ title: ev.target.value }));
    $("outside").addEventListener("change", (ev) => this._emit({ outside_temp: ev.target.value.trim() }));
    this.shadowRoot.querySelectorAll("[data-sec]").forEach((box) =>
      box.addEventListener("change", () => {
        const chosen = [...this.shadowRoot.querySelectorAll("[data-sec]")]
          .filter((b) => b.checked)
          .map((b) => b.dataset.sec);
        // All sections = the default: keep the YAML clean.
        this._emit({ sections: chosen.length === HP_SECTIONS.length ? null : chosen });
      })
    );
  }
}

if (!customElements.get("bacnet-heat-pump-card-editor")) {
  customElements.define("bacnet-heat-pump-card-editor", BacnetHeatPumpCardEditor);
}
