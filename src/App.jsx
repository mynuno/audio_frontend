import React, { useState } from "react";
import Recorder from "./components/Recorder";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

function App() {
  const [analysis, setAnalysis] = useState(null);

  return (
    <div className="bg-gray-100 text-gray-800 min-h-screen">
      <header className="w-full bg-white shadow-md fixed top-0 left-0 z-10">
        <div className="w-[90%] max-w-[1600px] mx-auto flex justify-between items-center py-4 px-10">
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">
            Audio Analyzer
          </h1>
        </div>
      </header>

      <main className="pt-24 flex justify-center">
        <div className="w-[90%] max-w-[1600px] flex gap-12 px-10">
          <section className="flex-1 flex flex-col gap-8 items-start">
            <Recorder onFinish={(data) => setAnalysis(data)} />

            <div className="w-full bg-white shadow-md rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-3">분석 결과</h3>

              {!analysis ? (
                <p className="text-gray-400">
                  녹음 또는 파일 업로드 후 자동으로 분석됩니다.
                </p>
              ) : (
                <>
                  <div className="text-gray-700 text-base space-y-1">
                    <p>⏱ 길이: {analysis.duration}초</p>
                    <p>🔊 RMS: {analysis.rms}</p>
                    <p>🎵 평균 음높이: {analysis.mean_pitch} Hz</p>
                    <p className="mt-2 text-green-600 font-medium">
                      {analysis.summary}
                    </p>
                  </div>

                  {analysis.waveform && (
                    <div className="mt-6">
                      <h4 className="text-md font-semibold mb-2">📊 Waveform</h4>
                      <ResponsiveContainer width="100%" height={200}>
                        <LineChart
                          data={analysis.waveform.map((v, i) => ({
                            index: i,
                            value: v,
                          }))}
                          margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="index" hide />
                          <YAxis domain={[0, Math.max(...analysis.waveform)]} />
                          <Tooltip />
                          <Line
                            type="monotone"
                            dataKey="value"
                            stroke="#3b82f6"
                            dot={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;
