/**
 * Command center — placeholder boot page for Milestone A.
 * The real dashboard (map, tick-rule, gate queue, feed) is ported from
 * `erulia-command-center.html` in Milestone E, reading live from Supabase.
 */
export default function CommandCenterPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.75rem",
        padding: "2rem",
        textAlign: "center",
      }}
    >
      <span
        style={{
          fontSize: "0.75rem",
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          color: "#5cf2b6",
        }}
      >
        Erulia Agent Ops
      </span>
      <h1 style={{ margin: 0, fontSize: "1.75rem", fontWeight: 600 }}>
        Command center — scaffold online
      </h1>
      <p style={{ margin: 0, color: "#9aa4b2", maxWidth: "36rem" }}>
        Milestone A complete. Next: apply the Supabase schema (Milestone B),
        then wire the Ledger worker and this dashboard to live data.
      </p>
    </main>
  );
}
