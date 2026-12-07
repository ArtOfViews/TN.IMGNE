(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.TN_SHIPPING = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const ORIGIN = {
    city: "Kota Gorontalo",
    district: "Kec. Kota Timur",
    province: "Gorontalo",
    postal_code: "96115",
    label: "Kec. Kota Timur, Kota Gorontalo, Gorontalo",
  };

  // Indonesian provinces mapped to realistic shipping zones from Kota Gorontalo.
  const PROVINCE_ZONES = [
    { name: "Gorontalo", zone: "gorontalo" },
    { name: "Sulawesi Utara", zone: "sulawesi_near" },
    { name: "Sulawesi Tengah", zone: "sulawesi_near" },
    { name: "Sulawesi Selatan", zone: "sulawesi_far" },
    { name: "Sulawesi Barat", zone: "sulawesi_far" },
    { name: "Sulawesi Tenggara", zone: "sulawesi_far" },
    { name: "DKI Jakarta", zone: "jabodetabek_jabar" },
    { name: "Banten", zone: "jabodetabek_jabar" },
    { name: "Jawa Barat", zone: "jabodetabek_jabar" },
    { name: "Jawa Tengah", zone: "jawa_bali" },
    { name: "DI Yogyakarta", zone: "jawa_bali" },
    { name: "Jawa Timur", zone: "jawa_bali" },
    { name: "Bali", zone: "jawa_bali" },
    { name: "Kalimantan Timur", zone: "kalimantan_nusa" },
    { name: "Kalimantan Selatan", zone: "kalimantan_nusa" },
    { name: "Kalimantan Tengah", zone: "kalimantan_nusa" },
    { name: "Kalimantan Barat", zone: "kalimantan_nusa" },
    { name: "Kalimantan Utara", zone: "kalimantan_nusa" },
    { name: "Nusa Tenggara Barat", zone: "kalimantan_nusa" },
    { name: "Nusa Tenggara Timur", zone: "kalimantan_nusa" },
    { name: "Sumatera Utara", zone: "sumatera" },
    { name: "Sumatera Barat", zone: "sumatera" },
    { name: "Riau", zone: "sumatera" },
    { name: "Kepulauan Riau", zone: "sumatera" },
    { name: "Jambi", zone: "sumatera" },
    { name: "Sumatera Selatan", zone: "sumatera" },
    { name: "Bengkulu", zone: "sumatera" },
    { name: "Lampung", zone: "sumatera" },
    { name: "Kepulauan Bangka Belitung", zone: "sumatera" },
    { name: "Aceh", zone: "sumatera" },
    { name: "Maluku", zone: "east" },
    { name: "Maluku Utara", zone: "east" },
    { name: "Papua", zone: "east" },
    { name: "Papua Barat", zone: "east" },
    { name: "Papua Barat Daya", zone: "east" },
    { name: "Papua Selatan", zone: "east" },
    { name: "Papua Tengah", zone: "east" },
    { name: "Papua Pegunungan", zone: "east" },
  ];

  // Realistic J&T and JNE rates from Kota Gorontalo (per kg for Reguler/Express;
  // Cargo uses a 10 kg minimum base charge + extra per kg above 10 kg).
  const ZONE_RATES = {
    gorontalo_city: {
      JNT: {
        REGULER: { perKg: 10000, eta: "1-2 hari", label: "J&T EZ (Reguler)" },
        EXPRESS: { perKg: 16000, eta: "1 hari", label: "J&T Super (Express)" },
        CARGO: { base10: 55000, extraKg: 4500, eta: "2-3 hari", label: "J&T Cargo (Min. 10 kg)" },
      },
      JNE: {
        REGULER: { perKg: 11000, eta: "1-2 hari", label: "JNE REG (Reguler)" },
        EXPRESS: { perKg: 18000, eta: "1 hari", label: "JNE YES (Express)" },
        CARGO: { base10: 60000, extraKg: 5000, eta: "2-3 hari", label: "JNE JTR (Cargo)" },
      },
    },
    gorontalo: {
      JNT: {
        REGULER: { perKg: 15000, eta: "2-3 hari", label: "J&T EZ (Reguler)" },
        EXPRESS: { perKg: 24000, eta: "1-2 hari", label: "J&T Super (Express)" },
        CARGO: { base10: 65000, extraKg: 5500, eta: "2-4 hari", label: "J&T Cargo (Min. 10 kg)" },
      },
      JNE: {
        REGULER: { perKg: 16000, eta: "2-3 hari", label: "JNE REG (Reguler)" },
        EXPRESS: { perKg: 26000, eta: "1-2 hari", label: "JNE YES (Express)" },
        CARGO: { base10: 70000, extraKg: 6000, eta: "2-4 hari", label: "JNE JTR (Cargo)" },
      },
    },
    sulawesi_near: {
      JNT: {
        REGULER: { perKg: 22000, eta: "2-4 hari", label: "J&T EZ (Reguler)" },
        EXPRESS: { perKg: 34000, eta: "1-2 hari", label: "J&T Super (Express)" },
        CARGO: { base10: 85000, extraKg: 7000, eta: "3-5 hari", label: "J&T Cargo (Min. 10 kg)" },
      },
      JNE: {
        REGULER: { perKg: 24000, eta: "2-4 hari", label: "JNE REG (Reguler)" },
        EXPRESS: { perKg: 36000, eta: "1-2 hari", label: "JNE YES (Express)" },
        CARGO: { base10: 90000, extraKg: 7500, eta: "3-5 hari", label: "JNE JTR (Cargo)" },
      },
    },
    sulawesi_far: {
      JNT: {
        REGULER: { perKg: 28000, eta: "3-5 hari", label: "J&T EZ (Reguler)" },
        EXPRESS: { perKg: 42000, eta: "2-3 hari", label: "J&T Super (Express)" },
        CARGO: { base10: 95000, extraKg: 8000, eta: "4-6 hari", label: "J&T Cargo (Min. 10 kg)" },
      },
      JNE: {
        REGULER: { perKg: 30000, eta: "3-5 hari", label: "JNE REG (Reguler)" },
        EXPRESS: { perKg: 45000, eta: "2-3 hari", label: "JNE YES (Express)" },
        CARGO: { base10: 105000, extraKg: 8500, eta: "4-6 hari", label: "JNE JTR (Cargo)" },
      },
    },
    jabodetabek_jabar: {
      JNT: {
        REGULER: { perKg: 45000, eta: "4-6 hari", label: "J&T EZ (Reguler)" },
        EXPRESS: { perKg: 65000, eta: "2-3 hari", label: "J&T Super (Express)" },
        CARGO: { base10: 145000, extraKg: 12500, eta: "6-9 hari", label: "J&T Cargo (Min. 10 kg)" },
      },
      JNE: {
        REGULER: { perKg: 48000, eta: "4-6 hari", label: "JNE REG (Reguler)" },
        EXPRESS: { perKg: 68000, eta: "2-3 hari", label: "JNE YES (Express)" },
        CARGO: { base10: 155000, extraKg: 13000, eta: "6-9 hari", label: "JNE JTR (Cargo)" },
      },
    },
    jawa_bali: {
      JNT: {
        REGULER: { perKg: 52000, eta: "5-7 hari", label: "J&T EZ (Reguler)" },
        EXPRESS: { perKg: 74000, eta: "2-4 hari", label: "J&T Super (Express)" },
        CARGO: { base10: 165000, extraKg: 14000, eta: "7-10 hari", label: "J&T Cargo (Min. 10 kg)" },
      },
      JNE: {
        REGULER: { perKg: 55000, eta: "5-7 hari", label: "JNE REG (Reguler)" },
        EXPRESS: { perKg: 78000, eta: "2-4 hari", label: "JNE YES (Express)" },
        CARGO: { base10: 175000, extraKg: 14500, eta: "7-10 hari", label: "JNE JTR (Cargo)" },
      },
    },
    kalimantan_nusa: {
      JNT: {
        REGULER: { perKg: 54000, eta: "5-8 hari", label: "J&T EZ (Reguler)" },
        EXPRESS: { perKg: 78000, eta: "3-4 hari", label: "J&T Super (Express)" },
        CARGO: { base10: 175000, extraKg: 15000, eta: "7-12 hari", label: "J&T Cargo (Min. 10 kg)" },
      },
      JNE: {
        REGULER: { perKg: 58000, eta: "5-8 hari", label: "JNE REG (Reguler)" },
        EXPRESS: { perKg: 82000, eta: "3-4 hari", label: "JNE YES (Express)" },
        CARGO: { base10: 185000, extraKg: 15500, eta: "7-12 hari", label: "JNE JTR (Cargo)" },
      },
    },
    sumatera: {
      JNT: {
        REGULER: { perKg: 52000, eta: "6-8 hari", label: "J&T EZ (Reguler)" },
        EXPRESS: { perKg: 76000, eta: "3-5 hari", label: "J&T Super (Express)" },
        CARGO: { base10: 185000, extraKg: 16000, eta: "8-12 hari", label: "J&T Cargo (Min. 10 kg)" },
      },
      JNE: {
        REGULER: { perKg: 56000, eta: "6-8 hari", label: "JNE REG (Reguler)" },
        EXPRESS: { perKg: 80000, eta: "3-5 hari", label: "JNE YES (Express)" },
        CARGO: { base10: 195000, extraKg: 17000, eta: "8-12 hari", label: "JNE JTR (Cargo)" },
      },
    },
    east: {
      JNT: {
        REGULER: { perKg: 72000, eta: "6-9 hari", label: "J&T EZ (Reguler)" },
        EXPRESS: { perKg: 105000, eta: "3-5 hari", label: "J&T Super (Express)" },
        CARGO: { base10: 235000, extraKg: 21000, eta: "9-14 hari", label: "J&T Cargo (Min. 10 kg)" },
      },
      JNE: {
        REGULER: { perKg: 76000, eta: "6-9 hari", label: "JNE REG (Reguler)" },
        EXPRESS: { perKg: 112000, eta: "3-5 hari", label: "JNE YES (Express)" },
        CARGO: { base10: 250000, extraKg: 22000, eta: "9-14 hari", label: "JNE JTR (Cargo)" },
      },
    },
  };

  const HUB_KEYWORDS = [
    "jakarta", "bogor", "depok", "tangerang", "bekasi", "bandung", "cimahi",
    "cirebon", "semarang", "solo", "surakarta", "yogyakarta", "jogja", "sleman",
    "surabaya", "sidoarjo", "malang", "denpasar", "badung", "medan", "binjai",
    "pekanbaru", "padang", "palembang", "bandar lampung", "lampung", "batam",
    "jambi", "bengkulu", "pangkal pinang", "banda aceh", "aceh", "balikpapan",
    "samarinda", "banjarmasin", "banjarbaru", "pontianak", "tarakan", "palangkaraya",
    "makassar", "parepare", "manado", "bitung", "tomohon", "palu", "kendari",
    "mamuju", "gorontalo", "mataram", "kupang", "ambon", "ternate", "jayapura",
    "sorong", "manokwari", "merauke", "timika", "serang", "cilegon"
  ];

  function estimateItemGrams(item) {
    const name = String(item?.name || "").toLowerCase();
    if (name.includes("hoodie") || name.includes("jacket") || name.includes("crewneck") || name.includes("sweater")) {
      return 650;
    }
    if (name.includes("cap") || name.includes("hat") || name.includes("beanie") || name.includes("tote")) {
      return 220;
    }
    return 300;
  }

  function calculateWeightKg(items) {
    const grams = (items || []).reduce((sum, item) => {
      const qty = Math.max(1, Math.floor(Number(item?.quantity || item?.qty || 1)));
      return sum + estimateItemGrams(item) * qty;
    }, 0);
    return Math.max(1, Math.ceil(grams / 1000));
  }

  function resolveZone(province, city, postalCode) {
    const prov = String(province || "").trim().toLowerCase();
    const cityNorm = String(city || "").trim().toLowerCase();
    const zip = String(postalCode || "").replace(/\D/g, "");

    let baseZone = null;
    const matchedProv = PROVINCE_ZONES.find(p => p.name.toLowerCase() === prov);
    if (matchedProv) {
      baseZone = matchedProv.zone;
    } else if (zip.length >= 2) {
      const p2 = Number(zip.slice(0, 2));
      if (p2 === 96) baseZone = "gorontalo";
      else if (p2 === 94 || p2 === 95) baseZone = "sulawesi_near";
      else if (p2 >= 90 && p2 <= 93) baseZone = "sulawesi_far";
      else if (p2 >= 10 && p2 <= 17 || p2 === 40 || p2 === 41 || p2 === 45 || p2 === 46) baseZone = "jabodetabek_jabar";
      else if (p2 >= 50 && p2 <= 69 || p2 === 80 || p2 === 81 || p2 === 82) baseZone = "jawa_bali";
      else if (p2 >= 70 && p2 <= 87) baseZone = "kalimantan_nusa";
      else if (p2 >= 20 && p2 <= 39) baseZone = "sumatera";
      else if (p2 >= 97 && p2 <= 99) baseZone = "east";
    }

    if (!baseZone) baseZone = "jabodetabek_jabar";

    if (baseZone === "gorontalo") {
      const isKotaGto =
        (cityNorm.includes("kota gorontalo") || cityNorm.includes("kota timur") || cityNorm.includes("kota barat") || cityNorm.includes("kota selatan") || cityNorm.includes("kota utara") || cityNorm.includes("sipatana") || cityNorm.includes("dungingi") || cityNorm.includes("hulonthalangi") || cityNorm.includes("dumbo raya") || zip.startsWith("961")) &&
        !cityNorm.includes("kabupaten");
      return {
        zone: isKotaGto ? "gorontalo_city" : "gorontalo",
        isOuterArea: false,
      };
    }

    const isHub = !cityNorm || HUB_KEYWORDS.some(k => cityNorm.includes(k));
    return {
      zone: baseZone,
      isOuterArea: !isHub,
    };
  }

  function calculateShipping({ courier, service, province, city, postal_code, items }) {
    const c = String(courier || "JNT").toUpperCase();
    const s = String(service || "REGULER").toUpperCase();
    const weightKg = calculateWeightKg(items);

    if (c === "PICKUP") {
      return {
        courier: "PICKUP",
        service: "PICKUP",
        weightKg,
        cost: 0,
        eta: "Siap diambil hari ini",
        label: "Self Pickup — Kota Timur, Kota Gorontalo",
        methodCode: "PICKUP - KOTA GORONTALO",
      };
    }

    if (c !== "JNT" && c !== "JNE") {
      throw new Error("Unsupported courier. Choose J&T, JNE, or Self Pickup");
    }
    if (s !== "REGULER" && s !== "EXPRESS" && s !== "CARGO") {
      throw new Error("Unsupported shipping service. Choose Reguler, Express, or Cargo");
    }

    const { zone, isOuterArea } = resolveZone(province, city, postal_code);
    const zoneTable = ZONE_RATES[zone] || ZONE_RATES.jabodetabek_jabar;
    const rule = zoneTable[c][s];

    let cost = 0;
    if (s === "CARGO") {
      const extraKg = Math.max(0, weightKg - 10);
      cost = rule.base10 + extraKg * rule.extraKg + (isOuterArea ? 15000 : 0);
    } else {
      const outerPerKg = isOuterArea ? (s === "EXPRESS" ? 7000 : 5000) : 0;
      cost = (rule.perKg + outerPerKg) * weightKg;
    }

    return {
      courier: c,
      service: s,
      weightKg,
      cost,
      eta: rule.eta,
      label: `${rule.label} (${weightKg} kg · Est. ${rule.eta})`,
      methodCode: `${c === "JNT" ? "J&T" : "JNE"} ${s} (${weightKg} kg)`,
    };
  }

  return {
    ORIGIN,
    PROVINCE_ZONES,
    calculateWeightKg,
    calculateShipping,
  };
});
