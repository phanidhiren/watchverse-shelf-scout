import { toast } from "sonner";
import { INSTA_HANDLE, INSTA_URL, shareMessage } from "@/lib/brand";

/** "Share WATCHVERSE with friends" card for the Friends tab. */
export default function ShareWatchverse({ empty }: { empty: boolean }) {
  const text = () => shareMessage(window.location.origin);

  async function share() {
    const msg = text();
    if (typeof navigator !== "undefined" && (navigator as any).share) {
      try {
        await (navigator as any).share({ title: "WATCHVERSE", text: msg });
        return;
      } catch (e: any) {
        if (e?.name === "AbortError") return;
      }
    }
    copy();
  }
  function copy() {
    navigator.clipboard?.writeText(text()).then(
      () => toast.success("Message copied — paste it to your friends"),
      () => toast.info(text()),
    );
  }
  function whatsapp() {
    window.open(`https://wa.me/?text=${encodeURIComponent(text())}`, "_blank", "noopener");
  }

  return (
    <section
      className="glass"
      style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "12px" }}
      aria-label="Share WATCHVERSE"
    >
      <h2 className="lbl" style={{ margin: 0, color: "#D4AF37" }}>
        {empty ? "No friends here yet" : "Share WATCHVERSE"}
      </h2>
      <p style={{ margin: 0, fontSize: "13px", color: "#A8B2C1", lineHeight: 1.5 }}>
        {empty
          ? "It's more fun with friends — share WATCHVERSE and compare tastes once they join."
          : "Know someone who'd love it? Send them WATCHVERSE."}
      </p>
      <button className="btn btn-p" onClick={share}>
        Share with friends
      </button>
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <button className="mini ok" onClick={whatsapp}>
          WhatsApp
        </button>
        <button className="mini" onClick={copy}>
          Copy message
        </button>
        {INSTA_HANDLE ? (
          <a className="mini" href={INSTA_URL} target="_blank" rel="noopener noreferrer">
            @{INSTA_HANDLE}
          </a>
        ) : null}
      </div>
    </section>
  );
}
