import { ImageResponse } from "next/og";

export const alt =
  "SIWES Placements — verified SIWES placements for Nigerian students. Students never pay for placement.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          backgroundColor: "#14532d",
          color: "#ffffff",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "20px",
            fontSize: 40,
            fontWeight: 700,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 72,
              height: 72,
              borderRadius: 16,
              backgroundColor: "#ffffff",
              color: "#14532d",
              fontSize: 44,
            }}
          >
            S
          </div>
          SIWES Placements
        </div>
        <div
          style={{
            marginTop: 48,
            fontSize: 64,
            fontWeight: 700,
            lineHeight: 1.15,
            maxWidth: 980,
          }}
        >
          Verified SIWES placements for Nigerian students
        </div>
        <div style={{ marginTop: 32, fontSize: 34, color: "#bbf7d0" }}>
          Apply with your documents. Track to acceptance. Students never pay.
        </div>
      </div>
    ),
    size,
  );
}
