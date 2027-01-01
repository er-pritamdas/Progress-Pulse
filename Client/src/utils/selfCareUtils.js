// Shared helpers for Self Care activity parsing, formatting, and historical option merging

const isLegacyPositionalString = (raw, settingsList = []) => {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "0" || trimmed.includes(",")) return false;
  if (settingsList.includes(trimmed)) return false;

  // Contains underscore(s) -> definitely legacy positional format (e.g. "B_W", "___")
  if (trimmed.includes("_")) return true;

  // Exact length > 1 matching settingsList and every character matches the positional initial
  if (settingsList.length > 1 && trimmed.length === settingsList.length) {
    return trimmed.split("").every((ch, idx) => {
      const expected = settingsList[idx]?.[0]?.toUpperCase();
      return ch === "_" || (expected && ch.toUpperCase() === expected);
    });
  }

  return false;
};

/**
 * Parse `entry.selfcare` into an array of full activity names.
 * Supports both new comma-separated full names and legacy positional initials.
 */
export const parseSelfCareValue = (rawSelfCare, settingsSelfCareList = []) => {
  if (!rawSelfCare) return [];
  const raw = String(rawSelfCare).trim();
  if (!raw || raw === "0" || /^_+$/.test(raw)) return [];

  if (isLegacyPositionalString(raw, settingsSelfCareList)) {
    const matched = [];
    for (let i = 0; i < settingsSelfCareList.length && i < raw.length; i++) {
      const name = settingsSelfCareList[i];
      const expected = name?.[0]?.toUpperCase();
      if (expected && raw[i].toUpperCase() === expected) {
        matched.push(name);
      }
    }
    return matched;
  }

  const seen = new Set();
  const result = [];
  raw.split(",").forEach((part) => {
    const cleaned = part.trim();
    if (cleaned && cleaned !== "0" && !/^_+$/.test(cleaned) && !seen.has(cleaned)) {
      seen.add(cleaned);
      result.push(cleaned);
    }
  });
  return result;
};

/**
 * Format an array of full activity names into a clean DB string.
 */
export const formatSelfCareValue = (activities = []) => {
  const seen = new Set();
  const cleaned = [];
  (activities || []).forEach((item) => {
    const name = String(item || "").trim();
    if (name && !seen.has(name)) {
      seen.add(name);
      cleaned.push(name);
    }
  });
  return cleaned.join(", ");
};

/**
 * Options to display when editing a specific row:
 * - Current settings.selfcare options
 * - Plus any historical activities already logged on this specific row (if removed from settings later)
 */
export const getSelfCareOptionsForEntry = (rawSelfCare, settingsSelfCareList = []) => {
  const current = (settingsSelfCareList || []).filter(Boolean);
  const logged = parseSelfCareValue(rawSelfCare, current);
  const merged = [...current];
  logged.forEach((act) => {
    if (!merged.includes(act)) {
      merged.push(act);
    }
  });
  return merged;
};

/**
 * Union of current settings.selfcare and all historical self-care activities
 * logged across habitData (used in HabitDashboard & column filters).
 */
export const getAllSelfCareActivities = (habitData = [], settingsSelfCareList = []) => {
  const seen = new Set();
  const merged = [];

  (settingsSelfCareList || []).forEach((act) => {
    const cleaned = String(act || "").trim();
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      merged.push(cleaned);
    }
  });

  (habitData || []).forEach((entry) => {
    const parsed = parseSelfCareValue(entry?.selfcare, settingsSelfCareList);
    parsed.forEach((act) => {
      if (!seen.has(act)) {
        seen.add(act);
        merged.push(act);
      }
    });
  });

  return merged;
};
