import React, { useEffect, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import RecordPlugin from "wavesurfer.js/dist/plugins/record.esm.js";
import { FaPlay, FaStop, FaDownload, FaFileUpload } from "react-icons/fa";

function Recorder({ onFinish }) {
  const waveformRef = useRef(null);
  const [waveSurfer, setWaveSurfer] = useState(null);
  const [recordPlugin, setRecordPlugin] = useState(null);

  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [cleanAudioUrl, setCleanAudioUrl] = useState(null);
  const timerRef = useRef(null);

  // ✅ WaveSurfer + RecordPlugin 초기화
  useEffect(() => {
    const ws = WaveSurfer.create({
      container: waveformRef.current,
      waveColor: "#a5b4fc",
      progressColor: "#4f46e5",
      cursorColor: "#111827",
      height: 180,
    });

    const rec = ws.registerPlugin(RecordPlugin.create({ scrollingWaveform: true }));
    setWaveSurfer(ws);
    setRecordPlugin(rec);

    // 녹음 시간 갱신
    rec.on("record-progress", (t) => setElapsed(Math.floor(t / 1000)));

    // 녹음 종료
    rec.on("record-end", (blob) => {
      const url = URL.createObjectURL(blob);
      ws.load(url);
      setIsRecording(false);
      setElapsed(0);
      // 딜레이 후 분석 시작
      setTimeout(() => {
        setAudioUrl(url);
        setAudioBlob(blob);
        handleAnalyze(blob);
      }, 200);
    });

    // 재생 관련 이벤트
    ws.on("audioprocess", () => setCurrentTime(ws.getCurrentTime()));
    ws.on("ready", () => setDuration(ws.getDuration()));
    ws.on("finish", () => setIsPlaying(false));

    return () => ws.destroy();
  }, []);

  // 🎧 오디오 분석 (잡음제거 + 다운로드)
  const handleAnalyze = async (blob) => {
    if (!blob) return;
    setIsAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append("file", blob, "recording.webm");

      const res = await fetch("https://audio-backend-6hbo.onrender.com/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      console.log("🔍 백엔드 응답:", data);

      if (data.error) throw new Error(data.error);

      // ✅ 잡음 제거된 파일(Base64 → Blob)s
      if (data.clean_audio_b64) {
        const cleanBlob = new Blob(
          [Uint8Array.from(atob(data.clean_audio_b64), (c) => c.charCodeAt(0))],
          { type: "audio/wav" }
        );
        const cleanUrl = URL.createObjectURL(cleanBlob);
        setCleanAudioUrl(cleanUrl);
      }

      if (onFinish) onFinish(data);
    } catch (err) {
      alert("분석 중 오류 발생 ❌");
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 타이머 관리
  const startTimer = () => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setElapsed((t) => t + 1), 1000);
  };
  const stopTimer = () => clearInterval(timerRef.current);

  const formatTime = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  // 🎤 녹음 시작 (덮어쓰기 가능)
  const handleStart = async () => {
    try {
      if (waveSurfer) waveSurfer.empty(); // 기존 파형 비우기
      await recordPlugin.startRecording();
      setIsRecording(true);
      setAudioUrl(null);
      setAudioBlob(null);
      setCleanAudioUrl(null);
      setElapsed(0);
      startTimer();
    } catch {
      alert("🎤 마이크 권한을 허용해주세요.");
    }
  };

  // 🎤 녹음 정지
  const handleStop = () => {
    recordPlugin.stopRecording();
    stopTimer();
  };

  // 🎵 재생 / 일시정지
  const togglePlay = () => {
    if (!waveSurfer) return;
    if (isPlaying) {
      waveSurfer.pause();
      setIsPlaying(false);
    } else {
      waveSurfer.play();
      setIsPlaying(true);
    }
  };

  // 📁 파일 업로드
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    setAudioBlob(file);
    waveSurfer.load(url);
    // 자동 분석
    setTimeout(() => handleAnalyze(file), 400);
  };

  return (
    <div className="flex flex-col items-center bg-gray-50 py-10 w-full">
      <div className="bg-white shadow-xl rounded-2xl p-8 w-full max-w-[1400px]">
        <h1 className="text-2xl font-bold text-gray-800 mb-6 text-center">
          🎙 오디오 녹음기
        </h1>

        <div ref={waveformRef} className="w-full bg-gray-100 rounded-md" />

        {/* 녹음 시간 */}
        {isRecording && (
          <div className="text-center mt-3 text-lg font-mono text-gray-700">
            ⏺ {formatTime(elapsed)}
          </div>
        )}

        {/* 분석 중 표시 */}
        {isAnalyzing && (
          <div className="text-center mt-3 text-lg text-blue-600 font-semibold">
            🔍 오디오 분석 및 잡음 제거 중...
          </div>
        )}

        {/* 재생/정지 + 시간 표시 */}
        {audioUrl && (
          <div className="flex justify-center items-center gap-5 mt-5">
            <button
              onClick={togglePlay}
              className="text-2xl text-blue-600 hover:scale-110 transition"
            >
              {isPlaying ? <FaStop /> : <FaPlay />}
            </button>
            <span className="font-mono text-gray-700 text-lg">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
        )}

        {/* 잡음 제거된 파일 다운로드 */}
        {cleanAudioUrl && (
          <div className="text-center mt-6">
            <a
              href={cleanAudioUrl}
              download="clean_audio.wav"
              className="inline-flex items-center gap-2 bg-green-500 text-white px-6 py-3 rounded-lg hover:bg-green-600 transition"
            >
              <FaDownload /> 잡음 제거된 오디오 다운로드
            </a>
          </div>
        )}

        {/* 버튼 */}
        <div className="flex justify-center gap-4 mt-8 flex-wrap">
          {!isRecording && !audioUrl && (
            <>
              <button
                onClick={handleStart}
                className="bg-red-500 text-white px-6 py-3 rounded-lg text-lg hover:bg-red-600"
              >
                녹음 시작
              </button>
              <label className="bg-gray-300 text-gray-800 px-6 py-3 rounded-lg text-lg hover:bg-gray-400 cursor-pointer flex items-center gap-2">
                <FaFileUpload /> 파일 불러오기
                <input type="file" accept="audio/*" hidden onChange={handleFileSelect} />
              </label>
            </>
          )}

          {isRecording && (
            <button
              onClick={handleStop}
              className="bg-gray-700 text-white px-6 py-3 rounded-lg text-lg hover:bg-gray-800"
            >
              녹음 정지
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default Recorder;
