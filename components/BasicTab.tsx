import React from "react";
import { Segment } from "@/lib/types";
import { durLabel } from "@/lib/utils";

interface BasicTabProps {
  file: File | null;
  uploadedFilename: string | null;
  videoUrl: string | null;
  isUploading: boolean;
  handleUploadClick: () => void;
  segments: Segment[];
  formFrom: string;
  formTo: string;
  setFormFrom: (val: string) => void;
  setFormTo: (val: string) => void;
  segErr: string | null;
  editingId: number | null;
  handleAddSegment: () => void;
  handleEdit: (seg: Segment) => void;
  handleDelete: (id: number) => void;
  isExporting: boolean;
  exportLog: string[];
  downloadUrl: string | null;
  handleExport: () => void;
  setEditingId: (id: number | null) => void;
  setSegErr: (err: string | null) => void;
}

export default function BasicTab(props: BasicTabProps) {
  return (
    <div className="layout">
      <div>
        <div className="wf-label">
          1. Upload video file <span className="wf-anno">→ POST /api/upload</span>
        </div>
        <div
          className={`upload-zone ${props.file ? "active" : ""}`}
          onClick={props.handleUploadClick}
        >
          <div className="upload-icon-box">
            <svg viewBox="0 0 24 24" strokeWidth="1.5">
              <path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5-5 5 5M12 5v11" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h3>{props.file ? props.file.name : "Drop video file here or click to browse"}</h3>
          <p>{props.isUploading ? "Uploading to /tmp..." : "Accepts MP4 · MOV · MKV · any resolution"}</p>
          {props.uploadedFilename && (
            <div className="upload-success" style={{ display: "inline-block" }}>
              ✓ {props.uploadedFilename} saved to /tmp/video-cutter/
            </div>
          )}
        </div>

        <div className="wf-label" style={{ marginTop: 14 }}>
          2. Video playback <span className="wf-anno">← URL.createObjectURL(file)</span>
        </div>
        {props.videoUrl ? (
          <video
            src={props.videoUrl}
            controls
            style={{ width: "100%", marginTop: 14, borderRadius: 4, border: "2px solid #b0b0b0", background: "#000", aspectRatio: "16/9" }}
          />
        ) : (
          <div className="player-skeleton visible">
            <div className="player-screen"><div className="player-play-box">▶</div></div>
            <div className="player-controls">
              <div className="ctrl-box">▶</div>
              <span className="ctrl-time">00:00</span>
              <div className="progress-rail"><div className="progress-thumb"></div></div>
              <span className="ctrl-time">00:00</span>
            </div>
          </div>
        )}

        <div className="arch-box">
          <div className="arch-title">API pipeline</div>
          <div className="arch-route">
            <span>POST /api/upload</span> → saves file to /tmp/video-cutter/ → returns {"{"} filename {"}"}<br />
            <span>POST /api/export</span> → cut() × N segments → concat() → returns {"{"} downloadUrl {"}"}<br />
            <span>GET /api/download</span> → streams file as Content-Disposition: attachment
          </div>
          <code>
            ffmpeg -ss [from] -to [to] -i input.mp4 -c copy seg_N.mp4<br />
            ffmpeg -f concat -safe 0 -i list.txt -c copy output.mp4
          </code>
        </div>
      </div>

      <div>
        <div className="wf-label">
          3. Segment list & 4. Export <span className="wf-anno">← todo-list pattern</span>
        </div>
        <div className="wf-block">
          <div className="wf-block-hdr">
            <span>Segments</span>
            <span className="badge">
              {props.segments.length} segment{props.segments.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="seg-form">
            <div className="seg-form-row">
              <div className="seg-field">
                <div className="wf-label">From (HH:MM:SS)</div>
                <input
                  className={`seg-input ${props.segErr?.includes("From") ? "err" : ""}`}
                  value={props.formFrom}
                  onChange={(e) => props.setFormFrom(e.target.value)}
                  placeholder="00:00:00"
                  maxLength={8}
                />
              </div>
              <div className="seg-field">
                <div className="wf-label">To (HH:MM:SS)</div>
                <input
                  className={`seg-input ${props.segErr?.includes("To") ? "err" : ""}`}
                  value={props.formTo}
                  onChange={(e) => props.setFormTo(e.target.value)}
                  placeholder="00:00:30"
                  maxLength={8}
                />
              </div>
            </div>
            {props.segErr && <div className="seg-err">{props.segErr}</div>}
            <div className="btn-row">
              <button className="wf-btn primary" onClick={props.handleAddSegment}>
                {props.editingId !== null ? "Update segment" : "Add segment"}
              </button>
              {props.editingId !== null && (
                <button
                  className="wf-btn ghost"
                  onClick={() => {
                    props.setEditingId(null);
                    props.setFormFrom("");
                    props.setFormTo("");
                    props.setSegErr(null);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          <div className="seg-list">
            {props.segments.length === 0 ? (
              <div className="seg-empty">No segments yet.<br />Add a from → to range above.</div>
            ) : (
              props.segments.map((seg, i) => (
                <div key={seg.id} className={`seg-item ${props.editingId === seg.id ? "editing" : ""}`}>
                  <div className="seg-num">{i + 1}</div>
                  <div className="seg-times">
                    <span>{seg.from}</span><span className="arrow">→</span><span>{seg.to}</span>
                    <span className="seg-dur">{durLabel(seg.from, seg.to)}</span>
                  </div>
                  <div className="seg-actions">
                    <button className="icon-btn" onClick={() => props.handleEdit(seg)}>✎</button>
                    <button className="icon-btn" onClick={() => props.handleDelete(seg.id)}>🗑</button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="export-section">
            <div className="wf-label" style={{ marginBottom: 8 }}>
              Export <span className="wf-anno">→ POST /api/export</span>
            </div>
            <button
              className={`export-btn-wf ${props.isExporting ? "processing" : ""}`}
              disabled={!props.uploadedFilename || props.segments.length === 0 || props.isExporting}
              onClick={props.handleExport}
            >
              {props.isExporting ? "Processing…" : "Export video"}
            </button>

            {props.exportLog.length > 0 && (
              <div className="proc-log visible">
                {props.exportLog.map((log, idx) => <div key={idx} className="proc">{log}</div>)}
              </div>
            )}

            {props.downloadUrl && (
              <div className="download-strip visible" onClick={() => (window.location.href = props.downloadUrl!)}>
                ⬇ Download Output
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}