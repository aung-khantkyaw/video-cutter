"use client";

import React, { useState, useRef } from "react";
import { Segment } from "@/lib/types";
import { ts2s } from "@/lib/utils";
import BasicTab from "@/components/BasicTab";
import EnhancedTab from "@/components/EnhancedTab";

export default function VideoCutter() {
  const [activeTab, setActiveTab] = useState<"basic" | "enhanced">("basic");

  const [file, setFile] = useState<File | null>(null);
  const [uploadedFilename, setUploadedFilename] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [segments, setSegments] = useState<Segment[]>([]);
  const [nextId, setNextId] = useState(1);
  const [formFrom, setFormFrom] = useState("");
  const [formTo, setFormTo] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [segErr, setSegErr] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [exportLog, setExportLog] = useState<string[]>([]);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setVideoUrl(URL.createObjectURL(selectedFile));
    setIsUploading(true);

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.filename) {
        setUploadedFilename(data.filename);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  const validateForm = () => {
    const re = /^\d{2}:\d{2}:\d{2}$/;
    const f = formFrom.trim();
    const t = formTo.trim();

    if (!f || !re.test(f)) { setSegErr("From must be HH:MM:SS"); return false; }
    if (!t || !re.test(t)) { setSegErr("To must be HH:MM:SS"); return false; }
    if (ts2s(f) >= ts2s(t)) { setSegErr("From must be earlier than To"); return false; }

    setSegErr(null);
    return true;
  };

  const handleAddSegment = () => {
    if (!validateForm()) return;
    if (editingId !== null) {
      setSegments(segments.map((s) => s.id === editingId ? { id: s.id, from: formFrom.trim(), to: formTo.trim() } : s));
      setEditingId(null);
    } else {
      setSegments([...segments, { id: nextId, from: formFrom.trim(), to: formTo.trim() }]);
      setNextId(nextId + 1);
    }
    setFormFrom("");
    setFormTo("");
  };

  const handleEdit = (seg: Segment) => {
    setEditingId(seg.id);
    setFormFrom(seg.from);
    setFormTo(seg.to);
    setSegErr(null);
  };

  const handleDelete = (id: number) => {
    setSegments(segments.filter((s) => s.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setFormFrom("");
      setFormTo("");
      setSegErr(null);
    }
  };

  const handleExport = async () => {
    if (!uploadedFilename || segments.length === 0) return;
    setIsExporting(true);
    setExportLog(["Processing started on server..."]);
    setDownloadUrl(null);

    try {
      const response = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: uploadedFilename, segments }),
      });
      const data = await response.json();
      if (data.downloadUrl) {
        setExportLog((prev) => [...prev, `Done! Output ready.`]);
        setDownloadUrl(data.downloadUrl);
        window.location.href = data.downloadUrl;
      } else {
        setExportLog((prev) => [...prev, `Error: ${data.error}`]);
      }
    } catch (err) {
      console.error(err);
      setExportLog((prev) => [...prev, `Network error occurred.`]);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="shell">
      <input
        type="file"
        accept="video/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        style={{ display: "none" }}
      />

      <div className="topbar">
        <div>
          <div className="logo">[ VideoCut ]</div>
          <div className="logo-sub">Feature 24 wireframe · Next.js + FFmpeg</div>
        </div>
        <div className="topbar-right">
          <span className="wf-tag">FFmpeg: installed</span>
          <span className="wf-tag">Next.js 14</span>
        </div>
      </div>

      <div className="feat-tabs">
        <div className={`feat-tab ${activeTab === "basic" ? "active" : ""}`} onClick={() => setActiveTab("basic")}>
          01 · Basic features
        </div>
        <div className={`feat-tab ${activeTab === "enhanced" ? "active" : ""}`} onClick={() => setActiveTab("enhanced")}>
          02 · Enhanced features
        </div>
      </div>

      <div className="feat-panel active">
        {activeTab === "basic" ? (
          <BasicTab
            file={file}
            uploadedFilename={uploadedFilename}
            videoUrl={videoUrl}
            isUploading={isUploading}
            handleUploadClick={handleUploadClick}
            segments={segments}
            formFrom={formFrom}
            formTo={formTo}
            setFormFrom={setFormFrom}
            setFormTo={setFormTo}
            segErr={segErr}
            editingId={editingId}
            handleAddSegment={handleAddSegment}
            handleEdit={handleEdit}
            handleDelete={handleDelete}
            isExporting={isExporting}
            exportLog={exportLog}
            downloadUrl={downloadUrl}
            handleExport={handleExport}
            setEditingId={setEditingId}
            setSegErr={setSegErr}
          />
        ) : (
          <EnhancedTab
            videoUrl={videoUrl}
            uploadedFilename={uploadedFilename}
            segments={segments}
            setSegments={setSegments}
            nextId={nextId}
            setNextId={setNextId}
            handleDelete={handleDelete}
            isExporting={isExporting}
            handleExport={handleExport}
          />
        )}
      </div>
    </div>
  );
}