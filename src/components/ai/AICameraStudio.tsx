import React, { useState, useRef, useEffect } from 'react';
import { useParking } from '../../context/ParkingContext';
import { CCTVCamera, AIZone } from '../../types';
import {
  Cpu,
  Camera,
  Play,
  Pause,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Radio,
  Car,
  Sparkles,
  RefreshCw,
  Eye,
  Sliders,
  Maximize2
} from 'lucide-react';

export const AICameraStudio: React.FC = () => {
  const { cameras, simulateAITrigger, saveCameraZones } = useParking();

  const [selectedCameraId, setSelectedCameraId] = useState<string>(cameras[0]?.id || 'cam-aeon1-b1-bay-a');
  const [isLiveStream, setIsLiveStream] = useState<boolean>(true);
  const [isDrawingMode, setIsDrawingMode] = useState<boolean>(false);
  const [drawingPoints, setDrawingPoints] = useState<{ x: number; y: number }[]>([]);
  const [newSpaceNumber, setNewSpaceNumber] = useState<string>('A16');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [detectionLogs, setDetectionLogs] = useState<string[]>([
    '[11:42:01] YOLOv8s-parking loaded: 25 FPS stream synchronized.',
    '[11:42:04] Space A14: Vehicle classified as SUV (confidence 0.99) -> OCCUPIED',
    '[11:42:05] Space A12: IoU 0.02 (< threshold 0.35) -> AVAILABLE',
    '[11:42:05] Space A13: IoU 0.01 (< threshold 0.35) -> AVAILABLE',
    '[11:42:06] Space A15: IoU 0.00 -> AVAILABLE',
    '[11:42:08] WebSocket broadcast: Payload dispatched to Driver Map Client.'
  ]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentCamera = cameras.find((c) => c.id === selectedCameraId) || cameras[0];

  // Draw overlay on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentCamera) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = currentCamera.presetImage;

      img.onerror = () => {
        // Fallback to local generated asset
        img.src = '/src/assets/images/shopping_mall_parking_1793253327173.jpg';
      };

      img.onload = () => {
        // Set canvas dimensions based on parent container width
        const containerWidth = canvas.parentElement?.clientWidth || 800;
        canvas.width = containerWidth;
        canvas.height = (containerWidth * 9) / 16; // 16:9 aspect ratio

        const width = canvas.width;
        const height = canvas.height;

        // Draw camera image
        ctx.drawImage(img, 0, 0, width, height);

        // Draw scanline grid effect for CCTV aesthetic
        ctx.strokeStyle = 'rgba(0, 255, 120, 0.05)';
        ctx.lineWidth = 1;
        for (let y = 0; y < height; y += 8) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        // Draw configured AI zones
        currentCamera.zones.forEach((zone) => {
          const isOccupied = zone.status === 'occupied';
          const isSelected = selectedZoneId === zone.id;

          const strokeColor = isOccupied ? 'rgba(239, 68, 68, 0.9)' : 'rgba(16, 185, 129, 0.9)';
          const fillColor = isOccupied ? 'rgba(239, 68, 68, 0.25)' : 'rgba(16, 185, 129, 0.2)';

          ctx.beginPath();
          zone.points.forEach((pt, idx) => {
            const px = pt.x * width;
            const py = pt.y * height;
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.closePath();

          ctx.fillStyle = fillColor;
          ctx.fill();

          ctx.strokeStyle = strokeColor;
          ctx.lineWidth = isSelected ? 3 : 2;
          ctx.stroke();

          // Draw corner points
          zone.points.forEach((pt) => {
            const px = pt.x * width;
            const py = pt.y * height;
            ctx.beginPath();
            ctx.arc(px, py, 4, 0, Math.PI * 2);
            ctx.fillStyle = strokeColor;
            ctx.fill();
          });

          // Draw space label tag
          const firstPt = zone.points[0];
          if (firstPt) {
            const tagX = firstPt.x * width;
            const tagY = firstPt.y * height - 8;

            ctx.fillStyle = isOccupied ? 'rgba(239, 68, 68, 0.9)' : 'rgba(16, 185, 129, 0.9)';
            ctx.beginPath();
            ctx.roundRect(tagX, Math.max(0, tagY - 14), 85, 18, 4);
            ctx.fill();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 10px monospace';
            ctx.fillText(
              `${zone.spaceNumber} · ${isOccupied ? 'OCCUPIED' : 'AVAIL'}`,
              tagX + 4,
              Math.max(12, tagY - 1)
            );

            if (isOccupied && zone.detectedVehicleType) {
              ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
              ctx.beginPath();
              ctx.roundRect(tagX, Math.max(18, tagY + 6), 85, 14, 4);
              ctx.fill();
              ctx.fillStyle = '#FDE047';
              ctx.font = '9px monospace';
              ctx.fillText(`${zone.detectedVehicleType} (99%)`, tagX + 4, Math.max(29, tagY + 17));
            }
          }
        });

        // Draw currently active drawing points if in drawing mode
        if (drawingPoints.length > 0) {
          ctx.strokeStyle = '#3B82F6';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          drawingPoints.forEach((pt, i) => {
            const px = pt.x * width;
            const py = pt.y * height;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          if (drawingPoints.length === 4) {
            ctx.closePath();
            ctx.fillStyle = 'rgba(59, 130, 246, 0.25)';
            ctx.fill();
          }
          ctx.stroke();
          ctx.setLineDash([]);

          drawingPoints.forEach((pt, i) => {
            const px = pt.x * width;
            const py = pt.y * height;
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fillStyle = '#3B82F6';
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 9px sans-serif';
            ctx.fillText((i + 1).toString(), px - 3, py + 3);
          });
        }

        // Draw CCTV Timestamp overlay in corner
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.beginPath();
        ctx.roundRect(10, 10, 290, 24, 6);
        ctx.fill();
        ctx.fillStyle = '#10B981';
        ctx.font = '11px monospace';
        ctx.fillText(
          `● LIVE [${currentCamera.fps} FPS] | ${new Date().toLocaleTimeString()} | YOLOv8s`,
          18,
          26
        );
      };
    };

    render();

    const handleResize = () => {
      render();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [currentCamera, selectedZoneId, drawingPoints, isLiveStream]);

  // Handle Canvas click when drawing polygon zones
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingMode || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    
    // Correct normalized coordinate calculation based on rendered CSS bounding client rect
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    const newPts = [...drawingPoints, { x, y }];
    setDrawingPoints(newPts);

    if (newPts.length === 4) {
      // Completed 4-point polygon!
      const newZone: AIZone = {
        id: `zone-${Date.now()}`,
        cameraId: currentCamera.id,
        spaceId: `space-${newSpaceNumber.toLowerCase()}`,
        spaceNumber: newSpaceNumber,
        points: newPts,
        status: 'available',
        confidence: 0.97,
        lastUpdated: 'Just now'
      };

      saveCameraZones(currentCamera.id, [...currentCamera.zones, newZone]);
      setDrawingPoints([]);
      setIsDrawingMode(false);
      logEvent(`Configured new AI Zone for Space ${newSpaceNumber} (4 polygon vertices saved)`);
    }
  };

  const logEvent = (msg: string) => {
    const time = new Date().toLocaleTimeString();
    setDetectionLogs((prev) => [`[${time}] ${msg}`, ...prev.slice(0, 14)]);
  };

  // Car Arrival trigger simulation
  const handleTriggerArrival = (spaceNumber: string) => {
    simulateAITrigger(currentCamera.id, spaceNumber, 'occupied', '2BL-7788 PP');
    logEvent(`CAR ARRIVED in Space ${spaceNumber}: Vehicle Bounding Box detected (YOLOv8 IoU > 0.72). Set to OCCUPIED.`);
  };

  // Car Departure trigger simulation
  const handleTriggerDeparture = (spaceNumber: string) => {
    simulateAITrigger(currentCamera.id, spaceNumber, 'available');
    logEvent(`CAR DEPARTED from Space ${spaceNumber}: Zone clear (IoU < 0.10). Marked space AVAILABLE.`);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 bg-slate-900 text-slate-100 min-h-[calc(100vh-4rem)]">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  AI Camera Computer Vision Studio
                </h1>
                <span className="text-[11px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Radio className="w-3 h-3 animate-pulse" /> Edge YOLOv8 Live
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Define 4-point polygon zones per parking space. Real-time car detection pushes instant updates to driver maps.
              </p>
            </div>
          </div>
        </div>

        {/* Camera Selector */}
        <div className="flex items-center gap-2">
          <select
            value={selectedCameraId}
            onChange={(e) => {
              setSelectedCameraId(e.target.value);
              setDrawingPoints([]);
              setIsDrawingMode(false);
            }}
            className="bg-slate-800 text-xs text-white px-3 py-2 rounded-xl border border-slate-700 outline-none cursor-pointer"
          >
            {cameras.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Grid: Stream & Canvas on left, Controls on right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stream Canvas (2 columns on large screen) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-950 rounded-3xl border border-slate-800 p-2 sm:p-4 shadow-2xl relative overflow-hidden">
            {/* Camera Info Toolbar */}
            <div className="flex items-center justify-between px-2 py-1 mb-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-blue-400" />
                <span className="font-semibold text-white">{currentCamera.name}</span>
                <span>·</span>
                <span>{currentCamera.location}</span>
              </div>
              <div className="flex items-center gap-3 font-mono text-[11px]">
                <span>{currentCamera.resolution}</span>
                <span className="text-emerald-400">● 25 FPS</span>
              </div>
            </div>

            {/* Interactive Canvas */}
            <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-black flex items-center justify-center">
              <canvas
                ref={canvasRef}
                onClick={handleCanvasClick}
                className={`w-full h-auto block select-none ${
                  isDrawingMode ? 'cursor-crosshair' : 'cursor-default'
                }`}
              />

              {/* Drawing Prompt Banner */}
              {isDrawingMode && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-blue-600/90 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-xl border border-blue-400 flex items-center gap-2 animate-bounce">
                  <span>
                    Click 4 corners on the parking space to define zone for Space {newSpaceNumber} (
                    {drawingPoints.length}/4 points)
                  </span>
                  <button
                    onClick={() => {
                      setIsDrawingMode(false);
                      setDrawingPoints([]);
                    }}
                    className="ml-2 bg-blue-800 px-2 py-0.5 rounded text-[10px]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {/* Canvas Bottom Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mt-3 px-2 pt-2 border-t border-slate-800/80">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400">Polygon Zone Calibration:</span>
                {!isDrawingMode ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newSpaceNumber}
                      onChange={(e) => setNewSpaceNumber(e.target.value.toUpperCase())}
                      placeholder="Space #"
                      className="w-16 px-2 py-1 bg-slate-800 border border-slate-700 rounded-lg text-xs font-mono text-center font-bold text-white"
                    />
                    <button
                      onClick={() => {
                        setIsDrawingMode(true);
                        setDrawingPoints([]);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Draw New Space Zone</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-blue-400 font-semibold">
                    Drawing in progress: Click 4 corners ({drawingPoints.length} of 4 points set)
                  </span>
                )}
              </div>

              {/* Quick simulation car trigger buttons */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">Quick Test:</span>
                <button
                  onClick={() => handleTriggerArrival('A12')}
                  className="px-2.5 py-1 rounded-lg bg-rose-600/30 hover:bg-rose-600/50 text-rose-300 text-xs font-bold border border-rose-500/30 transition cursor-pointer"
                >
                  Park Car in A12
                </button>
                <button
                  onClick={() => handleTriggerDeparture('A12')}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 text-xs font-bold border border-emerald-500/30 transition cursor-pointer"
                >
                  Car Leaves A12
                </button>
              </div>
            </div>
          </div>

          {/* Real-time Detection Telemetry Logs */}
          <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-300 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-blue-400" />
                Live Edge AI Inference Logs (WebSocket Stream)
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Channel: ws://spc-ai/stream</span>
            </div>
            <div className="bg-slate-900/90 rounded-xl p-3 font-mono text-[11px] space-y-1 text-slate-300 h-28 overflow-y-auto">
              {detectionLogs.map((log, i) => (
                <div key={i} className="leading-tight">
                  <span className="text-slate-500">{log.slice(0, 10)}</span>
                  <span
                    className={
                      log.includes('OCCUPIED')
                        ? 'text-rose-400'
                        : log.includes('AVAILABLE')
                        ? 'text-emerald-400'
                        : 'text-blue-300'
                    }
                  >
                    {log.slice(10)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Active Zones List & Calibration */}
        <div className="space-y-4">
          <div className="bg-slate-950 rounded-3xl p-5 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-blue-400" />
                  Space Zones ({currentCamera.zones.length})
                </h3>
                <p className="text-xs text-slate-400">Configured polygons on this stream</p>
              </div>
            </div>

            {/* List of Zones */}
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {currentCamera.zones.map((zone) => {
                const isOcc = zone.status === 'occupied';
                return (
                  <div
                    key={zone.id}
                    onClick={() => setSelectedZoneId(zone.id)}
                    className={`p-3 rounded-2xl border transition flex flex-col gap-2 cursor-pointer ${
                      selectedZoneId === zone.id
                        ? 'border-blue-500 bg-blue-950/30'
                        : 'border-slate-800 bg-slate-900/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-white text-sm">
                          Space {zone.spaceNumber}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isOcc
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}
                        >
                          {zone.status.toUpperCase()}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {(zone.confidence * 100).toFixed(0)}% AI
                      </span>
                    </div>

                    {isOcc && (
                      <div className="text-[11px] text-slate-400 bg-slate-950/60 p-2 rounded-lg space-y-0.5 font-mono">
                        <div>Vehicle: {zone.detectedVehicleType || 'Sedan / SUV'}</div>
                        {zone.plateDetected && <div>ALPR: {zone.plateDetected}</div>}
                      </div>
                    )}

                    {/* Zone interactive toggle */}
                    <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-800">
                      {isOcc ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTriggerDeparture(zone.spaceNumber);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30 text-xs font-semibold transition cursor-pointer"
                        >
                          Mark Free (Car Left)
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTriggerArrival(zone.spaceNumber);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-600/20 text-rose-300 hover:bg-rose-600/30 text-xs font-semibold transition cursor-pointer"
                        >
                          Mark Occupied (Car Parked)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI Architecture Note Card */}
          <div className="bg-slate-800/40 rounded-2xl p-4 border border-slate-800 text-xs space-y-2 text-slate-400">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span>Edge AI Computer Vision Stack</span>
            </div>
            <p className="leading-relaxed">
              In production, the RTSP camera streams pass through a lightweight edge YOLOv8 model running on NVIDIA Jetson or cloud inference workers. Point-in-polygon & IoU overlap algorithms determine space occupancy in real time, triggering immediate WebSocket updates across driver apps.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
