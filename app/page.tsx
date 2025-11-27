"use client";

import React, { useState, ChangeEvent } from "react";

type VideoFile = {
  id: string;
  name: string;
  size: number;
  type: string;
  url: string;
};

type SubtitleLine = {
  id: string;
  startMs: number;
  endMs: number;
  text: string;
};

type SubtitleState = {
  video: VideoFile | null;
  status: "idle" | "loading" | "done" | "error";
  errorMessage?: string | null;
  subtitles: SubtitleLine[];
};

const createVideoFile = (file: File): VideoFile => ({
  id: String(Date.now()),
  name: file.name,
  size: file.size,
  type: file.type,
  url: URL.createObjectURL(file),
});

// いまはダミー字幕を返すだけ
async function extractSubtitles(_file: File): Promise<SubtitleLine[]> {
  return [
    { id: "1", startMs: 1000, endMs: 4000, text: "Hello, this is a dummy subtitle." },
    { id: "2", startMs: 5000, endMs: 8000, text: "This is the second subtitle line." },
    { id: "3", startMs: 9000, endMs: 12000, text: "Enjoy testing your MVP!" },
  ];
}

function toSrt(subtitles: SubtitleLine[]): string {
  return subtitles
    .map((line, index) => {
      const toTime = (ms: number) => {
        const totalSeconds = Math.floor(ms / 1000);
        const msPart = ms % 1000;
        const s = totalSeconds % 60;
        const totalMinutes = Math.floor(totalSeconds / 60);
        const m = totalMinutes % 60;
        const h = Math.floor(totalMinutes / 60);
        const pad = (n: number, len: number = 2) => String(n).padStart(len, "0");
        return `${pad(h)}:${pad(m)}:${pad(s)},${pad(msPart, 3)}`;
      };

      return [
        index + 1,
        `${toTime(line.startMs)} --> ${toTime(line.endMs)}`,
        line.text,
        "",
      ].join("\n");
    })
    .join("\n");
}

export default function Home() {
  const [state, setState] = useState<SubtitleState>({
    video: null,
    status: "idle",
    errorMessage: null,
    subtitles: [],
  });

  const handleVideoSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const video = createVideoFile(file);
    setState((prev) => ({
      ...prev,
      video,
      subtitles: [],
      status: "idle",
      errorMessage: null,
    }));
  };

  const handleExtractClick = async () => {
    if (!state.video) {
      setState((prev) => ({
        ...prev,
        errorMessage: "Please select a video file first.",
      }));
      return;
    }

    setState((prev) => ({ ...prev, status: "loading", errorMessage: null }));

    try {
      // 本当はここで state.video から File を渡す想定（今はダミー）
      const subtitles = await extractSubtitles(new File([], state.video.name));
      setState((prev) => ({
        ...prev,
        subtitles,
        status: "done",
      }));
    } catch {
      setState((prev) => ({
        ...prev,
        status: "error",
        errorMessage: "Failed to extract subtitles.",
      }));
    }
  };

  const srtText = state.subtitles.length > 0 ? toSrt(state.subtitles) : "";

    const handleDownloadSrt = () => {
    if (!srtText) return; // 何もなければ何もしない

    const blob = new Blob([srtText], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;

    // 元の動画ファイル名から拡張子を外して .srt にする
    const baseName = state.video
      ? state.video.name.replace(/\.[^/.]+$/, "")
      : "subtitles";
    a.download = `${baseName}.srt`;

    document.body.appendChild(a);
    a.click();
    a.remove();

    URL.revokeObjectURL(url);
  };


  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-8 px-4 py-10">
        <h1 className="text-2xl font-semibold">Video Subtitle Extractor (MVP)</h1>

        {/* 動画アップロード */}
        <section className="space-y-2">
          <label htmlFor="video-upload" className="block text-sm font-medium">
            Video file
          </label>
          <label
            htmlFor="video-upload"
            className="cursor-pointer rounded bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-black dark:hover:bg-zinc-200"
          >
            Select video file
          </label>
          <input
            id="video-upload"
            type="file"
            accept="video/*"
            onChange={handleVideoSelect}
            className="hidden"
          />
          {state.video && (
            <div className="text-xs text-zinc-600 dark:text-zinc-400">
              <div>Name: {state.video.name}</div>
              <div>Size: {(state.video.size / (1024 * 1024)).toFixed(2)} MB</div>
              <div>Type: {state.video.type}</div>
            </div>
          )}
        </section>

        {/* プレビュー */}
        {state.video && (
          <section className="space-y-2">
            <p className="text-sm font-medium">Preview</p>
            <video
              src={state.video.url}
              controls
              className="w-full max-h-80 rounded border border-zinc-200 dark:border-zinc-800"
            />
          </section>
        )}

        {/* 抽出ボタン */}
        <section className="space-y-2">
          <button
            onClick={handleExtractClick}
            disabled={state.status === "loading" || !state.video}
            className="rounded bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-black"
            style={{ display: "block", opacity: 1 }}
          >
            {state.status === "loading"
              ? "Extracting..."
              : "Extract subtitles (dummy)"}
          </button>
          {state.errorMessage && (
            <p className="text-sm text-red-500">{state.errorMessage}</p>
          )}
        </section>

        {/* 字幕リスト */}
        <section className="space-y-2">
          <h2 className="text-sm font-medium">Subtitles (dummy)</h2>
          <ul className="space-y-1 text-sm">
            {state.subtitles.map((line) => (
              <li key={line.id}>
                <span className="font-mono text-xs text-zinc-500">
                  [{line.startMs}ms - {line.endMs}ms]
                </span>{" "}
                {line.text}
              </li>
            ))}
          </ul>
        </section>

               {/* SRT 表示 + ダウンロードボタン */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">SRT Preview</h2>
            <button
              onClick={handleDownloadSrt}
              disabled={!srtText}
              className="inline-flex items-center rounded bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-black"
            >
              Download .srt
            </button>
          </div>

          <textarea
            readOnly
            value={srtText}
            rows={8}
            className="w-full rounded border border-zinc-200 bg-white p-2 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
          />
        </section>

      </main>
    </div>
  );
}
