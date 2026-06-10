import React, { useState, useRef, useEffect } from "react";
import { Segment } from "@/lib/types";
import { formatTime, durLabel } from "@/lib/utils";

interface EnhancedTabProps {
  videoUrl: string | null;
  uploadedFilename: string | null;
  segments: Segment[];
  setSegments: React.Dispatch<React.SetStateAction<Segment[]>>;
  nextId: number;
  setNextId: React.Dispatch<React.SetStateAction<number>>;
  handleDelete: (id: number) => void;
  isExporting: boolean;
  handleExport: () => void;
}

const timeToSeconds = (timeStr: string) => {
  const parts = timeStr.split(":").map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
};

export default function EnhancedTab(props: EnhancedTabProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [isLoadingThumbs, setIsLoadingThumbs] = useState(false);

  const [duration, setDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);

  const [inPct, setInPct] = useState<number>(0);
  const [outPct, setOutPct] = useState<number>(100);
  const [draggingMarker, setDraggingMarker] = useState<"in" | "out" | null>(
    null,
  );

  const inTime =
    duration > 0 ? formatTime((inPct / 100) * duration) : "00:00:00";
  const outTime =
    duration > 0 ? formatTime((outPct / 100) * duration) : "00:00:00";

  useEffect(() => {
    const fetchThumbnails = async (filename: string) => {
      setIsLoadingThumbs(true);
      try {
        const res = await fetch("/api/thumbnails", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename }),
        });
        const data = await res.json();
        if (data.thumbnails) setThumbnails(data.thumbnails);
      } catch (err) {
        console.error("Failed to load thumbnails:", err);
      } finally {
        setIsLoadingThumbs(false);
      }
    };

    if (props.uploadedFilename) {
      fetchThumbnails(props.uploadedFilename);
    }
  }, [props.uploadedFilename]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!draggingMarker || !timelineRef.current) return;
      const rect = timelineRef.current.getBoundingClientRect();
      let pct = ((e.clientX - rect.left) / rect.width) * 100;
      pct = Math.max(0, Math.min(100, pct));

      if (draggingMarker === "in") {
        setInPct(Math.min(pct, outPct - 1));
      } else {
        setOutPct(Math.max(pct, inPct + 1));
      }
    };

    const handleMouseUp = () => setDraggingMarker(null);

    if (draggingMarker) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [draggingMarker, inPct, outPct]);

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      setOutPct(100);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
  };

  const handleTimelineClick = (e: React.MouseEvent) => {
    if (!timelineRef.current || duration === 0) return;
    if ((e.target as HTMLElement).classList.contains("tl-marker")) return;

    const rect = timelineRef.current.getBoundingClientRect();
    const pct = Math.max(
      0,
      Math.min(100, ((e.clientX - rect.left) / rect.width) * 100),
    );
    if (videoRef.current) {
      videoRef.current.currentTime = (pct / 100) * duration;
    }
  };

  const handleMarkIn = () => {
    if (duration > 0) {
      const pct = (currentTime / duration) * 100;
      setInPct(Math.min(pct, outPct - 1));
    }
  };

  const handleMarkOut = () => {
    if (duration > 0) {
      const pct = (currentTime / duration) * 100;
      setOutPct(Math.max(pct, inPct + 1));
    }
  };

  const handleAddSegment = () => {
    props.setSegments([
      ...props.segments,
      { id: props.nextId, from: inTime, to: outTime },
    ]);
    props.setNextId(props.nextId + 1);
    setOutPct(100);
  };

  const playheadPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="layout">
      <div>
        <div className="wf-label">Video playback (Enhanced)</div>
        {props.videoUrl ? (
          <video
            ref={videoRef}
            src={props.videoUrl}
            controls
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            style={{
              width: "100%",
              borderRadius: 4,
              border: "2px solid #b0b0b0",
              background: "#000",
              aspectRatio: "16/9",
            }}
          />
        ) : (
          <div className="player-skeleton visible">
            <div className="player-screen">
              <div className="player-play-box">▶</div>
            </div>
            <p style={{ textAlign: "center", padding: 10, color: "#767676" }}>
              Upload a video first in Basic Tab
            </p>
          </div>
        )}

        <div className="wf-label" style={{ marginTop: 16 }}>
          Scene keyframes — click to seek{" "}
          <span className="wf-anno">→ POST /api/thumbnails</span>
        </div>
        <div className="thumbs-strip-wrap wf-block">
          <div className="wf-block-hdr">
            <span>Scene thumbnails</span>
            {isLoadingThumbs && (
              <span style={{ fontSize: 11, color: "#767676" }}>
                Generating...
              </span>
            )}
          </div>
          <div className="thumbs-container">
            {thumbnails.length === 0 && !isLoadingThumbs ? (
              <div style={{ padding: 10, fontSize: 12, color: "#767676" }}>
                No thumbnails.
              </div>
            ) : (
              thumbnails.map((url, i) => {
                const thumbTime = i * 10;
                return (
                  <div
                    key={i}
                    className="thumb"
                    onClick={() => {
                      if (videoRef.current)
                        videoRef.current.currentTime = thumbTime;
                    }}
                    style={{
                      cursor: "pointer",
                      flexShrink: 0,
                      border: "2px solid #b0b0b0",
                      borderRadius: 4,
                      overflow: "hidden",
                    }}
                  >
                    <div
                      className="thumb-img"
                      style={{
                        width: 80,
                        height: 45,
                        background: "#d8d8d8",
                        backgroundImage: `url(${url})`,
                        backgroundSize: "cover",
                      }}
                    ></div>
                    <div
                      className="thumb-ts"
                      style={{
                        background: "#e8e8e8",
                        textAlign: "center",
                        fontSize: 8,
                        fontFamily: "monospace",
                        padding: "2px 0",
                      }}
                    >
                      {formatTime(thumbTime)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="wf-label" style={{ marginTop: 14 }}>
          Timeline — drag markers or use Mark In / Mark Out buttons
        </div>
        <div className="timeline-wrap wf-block">
          <div className="wf-block-hdr">
            <span>Timeline</span>
            <span style={{ fontSize: 10, color: "#767676" }}>
              total: {formatTime(duration)}
            </span>
          </div>
          <div className="timeline-inner" style={{ padding: 14 }}>
            <div
              className="tl-bar-outer"
              id="tl-bar"
              ref={timelineRef}
              onClick={handleTimelineClick}
              style={{
                position: "relative",
                height: 48,
                background: "#e8e8e8",
                border: "2px solid #b0b0b0",
                borderRadius: 4,
                marginBottom: 14,
                cursor: "crosshair",
                overflow: "visible",
              }}
            >
              <div
                className="tl-ticks"
                style={{
                  position: "absolute",
                  top: 6,
                  left: 0,
                  right: 0,
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "0 8px",
                  pointerEvents: "none",
                }}
              >
                <span
                  className="tl-tick"
                  style={{
                    fontSize: 8,
                    fontFamily: "monospace",
                    color: "#767676",
                  }}
                >
                  00:00
                </span>
                <span
                  className="tl-tick"
                  style={{
                    fontSize: 8,
                    fontFamily: "monospace",
                    color: "#767676",
                  }}
                >
                  {formatTime(duration * 0.25)}
                </span>
                <span
                  className="tl-tick"
                  style={{
                    fontSize: 8,
                    fontFamily: "monospace",
                    color: "#767676",
                  }}
                >
                  {formatTime(duration * 0.5)}
                </span>
                <span
                  className="tl-tick"
                  style={{
                    fontSize: 8,
                    fontFamily: "monospace",
                    color: "#767676",
                  }}
                >
                  {formatTime(duration * 0.75)}
                </span>
                <span
                  className="tl-tick"
                  style={{
                    fontSize: 8,
                    fontFamily: "monospace",
                    color: "#767676",
                  }}
                >
                  {formatTime(duration)}
                </span>
              </div>

              {duration > 0 &&
                props.segments.map((seg) => {
                  const startPct = (timeToSeconds(seg.from) / duration) * 100;
                  const endPct = (timeToSeconds(seg.to) / duration) * 100;
                  return (
                    <div
                      key={seg.id}
                      className="tl-seg-region"
                      title={`${seg.from} → ${seg.to}`}
                      style={{
                        position: "absolute",
                        top: 22,
                        height: 14,
                        background: "rgba(0,0,0,0.12)",
                        border: "1px solid rgba(0,0,0,0.3)",
                        borderRadius: 2,
                        left: `${startPct}%`,
                        width: `${endPct - startPct}%`,
                      }}
                    />
                  );
                })}

              <div
                className="tl-marker in"
                onMouseDown={() => setDraggingMarker("in")}
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  width: 3,
                  background: "#2a7a2a",
                  cursor: "ew-resize",
                  zIndex: 3,
                  left: `${inPct}%`,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    bottom: -16,
                    left: "50%",
                    transform: "translateX(-50%)",
                    fontSize: 8,
                    fontFamily: "monospace",
                    fontWeight: "bold",
                    color: "#444",
                  }}
                >
                  IN
                </div>
              </div>
              <div
                className="tl-marker out"
                onMouseDown={() => setDraggingMarker("out")}
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  width: 3,
                  background: "#cc3333",
                  cursor: "ew-resize",
                  zIndex: 3,
                  left: `${outPct}%`,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    bottom: -16,
                    left: "50%",
                    transform: "translateX(-50%)",
                    fontSize: 8,
                    fontFamily: "monospace",
                    fontWeight: "bold",
                    color: "#444",
                  }}
                >
                  OUT
                </div>
              </div>

              <div
                className="tl-playhead"
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  width: 2,
                  background: "#333",
                  zIndex: 4,
                  pointerEvents: "none",
                  left: `${playheadPct}%`,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: -5,
                    left: "50%",
                    transform: "translateX(-50%)",
                    width: 0,
                    height: 0,
                    borderLeft: "5px solid transparent",
                    borderRight: "5px solid transparent",
                    borderTop: "6px solid #333",
                  }}
                ></div>
              </div>
            </div>

            <div
              className="tl-ctrl-row"
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <button
                className="wf-btn"
                style={{
                  padding: "6px 14px",
                  background: "#e8e8e8",
                  borderRadius: 4,
                  fontWeight: "bold",
                }}
                onClick={handleMarkIn}
              >
                ◀ Mark In
              </button>
              <button
                className="wf-btn"
                style={{
                  padding: "6px 14px",
                  background: "#e8e8e8",
                  borderRadius: 4,
                  fontWeight: "bold",
                }}
                onClick={handleMarkOut}
              >
                Mark Out ▶
              </button>
              <button
                className="wf-btn primary"
                style={{
                  padding: "6px 14px",
                  background: "#333",
                  color: "#fff",
                  border: "none",
                  borderRadius: 4,
                  fontWeight: "bold",
                  cursor: "pointer",
                }}
                onClick={handleAddSegment}
              >
                + Add segment
              </button>
              <div
                className="tl-marker-info"
                style={{
                  marginLeft: "auto",
                  fontFamily: "monospace",
                  fontSize: 10,
                  color: "#767676",
                }}
              >
                In{" "}
                <span style={{ color: "#444", fontWeight: "bold" }}>
                  {inTime}
                </span>{" "}
                → Out{" "}
                <span style={{ color: "#444", fontWeight: "bold" }}>
                  {outTime}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="wf-label">Segment list (Enhanced)</div>
        <div className="wf-block">
          <div className="wf-block-hdr">
            <span>Segments</span>
            <span className="badge">
              {props.segments.length} segment
              {props.segments.length !== 1 ? "s" : ""}
            </span>
          </div>
          <div className="seg-form">
            <div
              className="seg-form-row"
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
                marginBottom: 10,
              }}
            >
              <div className="seg-field">
                <div className="wf-label">From</div>
                <input
                  className="seg-input"
                  readOnly
                  type="text"
                  value={inTime}
                  style={{
                    padding: "7px 10px",
                    fontFamily: "monospace",
                    border: "1px solid #b0b0b0",
                    borderRadius: 4,
                    width: "100%",
                  }}
                />
              </div>
              <div className="seg-field">
                <div className="wf-label">To</div>
                <input
                  className="seg-input"
                  readOnly
                  type="text"
                  value={outTime}
                  style={{
                    padding: "7px 10px",
                    fontFamily: "monospace",
                    border: "1px solid #b0b0b0",
                    borderRadius: 4,
                    width: "100%",
                  }}
                />
              </div>
            </div>
          </div>
          <div
            className="seg-list"
            style={{ maxHeight: 240, overflowY: "auto" }}
          >
            {props.segments.length === 0 ? (
              <div
                className="seg-empty"
                style={{
                  padding: 20,
                  textAlign: "center",
                  color: "#767676",
                  fontSize: 11,
                  border: "1px dashed #d0d0d0",
                  margin: 12,
                }}
              >
                No segments yet.
              </div>
            ) : (
              props.segments.map((seg, i) => (
                <div
                  key={seg.id}
                  className="seg-item"
                  style={{
                    display: "flex",
                    gap: 10,
                    padding: "9px 14px",
                    borderBottom: "1px solid #d0d0d0",
                    alignItems: "center",
                  }}
                >
                  <div
                    className="seg-num"
                    style={{
                      width: 20,
                      height: 20,
                      border: "1px solid #b0b0b0",
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 10,
                      fontWeight: "bold",
                    }}
                  >
                    {i + 1}
                  </div>
                  <div
                    className="seg-times"
                    style={{
                      flex: 1,
                      fontFamily: "monospace",
                      fontSize: 11,
                      display: "flex",
                      gap: 5,
                      alignItems: "center",
                    }}
                  >
                    <span>{seg.from}</span>
                    <span className="arrow" style={{ color: "#767676" }}>
                      →
                    </span>
                    <span>{seg.to}</span>
                    <span
                      className="seg-dur"
                      style={{ fontSize: 9, color: "#767676" }}
                    >
                      {durLabel(seg.from, seg.to)}
                    </span>
                  </div>
                  <div className="seg-actions">
                    <button
                      className="icon-btn"
                      style={{
                        cursor: "pointer",
                        background: "none",
                        border: "1px solid #b0b0b0",
                        borderRadius: 3,
                      }}
                      onClick={() => props.handleDelete(seg.id)}
                    >
                      🗑
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
          <div
            className="export-section"
            style={{ padding: 14, borderTop: "2px solid #b0b0b0" }}
          >
            <button
              className={`export-btn-wf ${props.isExporting ? "processing" : ""}`}
              disabled={
                !props.uploadedFilename ||
                props.segments.length === 0 ||
                props.isExporting
              }
              onClick={props.handleExport}
              style={{
                width: "100%",
                padding: 10,
                background: "#333",
                color: "#fff",
                border: "none",
                borderRadius: 4,
                fontWeight: "bold",
                cursor: props.segments.length === 0 ? "not-allowed" : "pointer",
              }}
            >
              {props.isExporting
                ? "Processing..."
                : `Export video (${props.segments.length} segments)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
