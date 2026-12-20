// ── Datenstand der BTV-Berichte und nächster Briefing-Lauf ──────────────────
// Wird vom automatischen Briefing-Lauf (scripts/briefing-run.mjs) geschrieben —
// nach jedem Einlesen der Spielberichte. Die App zeigt beides im ⋯-Menü.
// Von Hand nur anfassen, wenn der Automat nicht läuft.

export interface DataStand {
  /** Zeitpunkt des letzten Einlesens der BTV-Berichte (ISO, mit Zeitzone) */
  crawledAt: string;
  /** Was eingelesen wurde, z. B. "7 Gruppen der Winterrunde 2026/27" */
  scope: string;
  /** Nächster geplanter Lauf, oder null wenn keine TCP-Begegnung ansteht */
  nextRun: { at: string; reason: string } | null;
}

export const DATA_STAND: DataStand = {
  crawledAt: "2026-12-20T15:15:15+01:00",
  scope: "Herren 40, Herren 50, Herren 30, Herren 30 II, Damen, Damen 40, Damen 50 (Winter 2026/27)",
  nextRun: {"at":"2026-12-22T01:00:00+01:00","reason":"Ergebnis 3 Tage nach Herren 40 – MTTC Iphitos München (19.12.)"},
};
