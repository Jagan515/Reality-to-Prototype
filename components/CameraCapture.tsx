import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, Upload, AlertCircle, ArrowRight, X, Layers } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (images: string[]) => void;
  onCancel: () => void;
}

export const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [capturedImages, setCapturedImages] = useState<string[]>([]);

  useEffect(() => {
    const startCamera = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("Camera access error:", err);
        setError("Unable to access camera. Please allow permissions or use 'Upload' below.");
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCapture = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        setCapturedImages(prev => [...prev, imageData]);
      }
    }
  }, []);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setCapturedImages(prev => [...prev, result]);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFinish = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    onCapture(capturedImages);
  };

  const getViewLabel = (index: number) => {
    switch(index) {
      case 0: return "Front View";
      case 1: return "Side View";
      case 2: return "Top View";
      default: return `View ${index + 1}`;
    }
  };

  const getNextInstruction = () => {
    if (capturedImages.length === 0) return "Capture Front View";
    if (capturedImages.length === 1) return "Rotate 90° for Side View";
    if (capturedImages.length === 2) return "Capture Top View (Optional)";
    return "Maximum views reached";
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full bg-cyber-900 relative">
      <div className="absolute top-4 left-4 z-10">
         <button 
           onClick={onCancel}
           className="text-cyber-text hover:text-white bg-cyber-800 px-4 py-2 rounded-lg border border-cyber-700 backdrop-blur-sm"
         >
           Back
         </button>
      </div>

      <div className="relative w-full h-full max-w-md max-h-[80vh] flex flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-cyber-700 bg-black">
        {error ? (
          <div className="text-red-400 p-6 text-center flex flex-col items-center gap-2">
            <AlertCircle className="w-8 h-8" />
            <p>{error}</p>
          </div>
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover opacity-80"
          />
        )}
        <canvas ref={canvasRef} className="hidden" />
        
        {/* Overlay Guide */}
        {!error && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
             <div className="border-2 border-cyber-accent/30 w-64 h-64 rounded-xl flex items-center justify-center mb-12">
               <div className="w-2 h-2 bg-cyber-accent rounded-full opacity-50"></div>
             </div>
             
             {/* Onion Skinning: Show previous image ghost */}
             {capturedImages.length > 0 && (
                <div className="absolute top-4 right-4 w-24 h-24 border border-cyber-700 rounded-lg overflow-hidden opacity-50">
                    <img src={capturedImages[capturedImages.length - 1]} alt="Previous" className="w-full h-full object-cover" />
                </div>
             )}
          </div>
        )}

        {/* Status Badge */}
        <div className="absolute top-4 flex items-center gap-2 z-20">
           <div className="bg-black/60 backdrop-blur px-3 py-1 rounded-full border border-cyber-accent/30 text-cyber-accent text-xs uppercase tracking-widest font-mono">
             {getNextInstruction()}
           </div>
        </div>

        {/* Controls */}
        <div className="absolute bottom-8 left-0 right-0 flex flex-col gap-4 z-20 items-center w-full px-8">
           
           {/* Thumbnails */}
           {capturedImages.length > 0 && (
             <div className="flex gap-2 mb-2">
                {capturedImages.map((img, idx) => (
                  <div key={idx} className="w-12 h-12 rounded border border-cyber-success/50 overflow-hidden relative group">
                    <img src={img} alt={`View ${idx}`} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-[8px] text-white font-mono opacity-0 group-hover:opacity-100">
                      {getViewLabel(idx).split(' ')[0]}
                    </div>
                  </div>
                ))}
             </div>
           )}

           <div className="flex justify-between items-center w-full max-w-sm">
             <input 
               type="file" 
               ref={fileInputRef} 
               className="hidden" 
               accept="image/*"
               onChange={handleFileUpload}
             />
             <button
               onClick={() => fileInputRef.current?.click()}
               className="flex flex-col items-center gap-1 text-cyber-text/60 hover:text-cyber-accent transition-colors"
               disabled={capturedImages.length >= 3}
             >
               <div className="p-3 bg-cyber-800/80 rounded-full border border-cyber-700 backdrop-blur-sm hover:border-cyber-accent transition-colors">
                 <Upload className="w-6 h-6" />
               </div>
             </button>

             {!error && capturedImages.length < 3 && (
               <button
                onClick={handleCapture}
                className="group relative flex items-center justify-center w-20 h-20 rounded-full bg-cyber-accent hover:bg-white transition-all duration-300 shadow-[0_0_25px_rgba(0,240,255,0.4)]"
                aria-label="Capture Photo"
              >
                <Camera className="w-8 h-8 text-black group-hover:scale-110 transition-transform" />
              </button>
             )}
             
             <button 
               onClick={handleFinish}
               disabled={capturedImages.length === 0}
               className={`flex flex-col items-center gap-1 transition-colors ${capturedImages.length === 0 ? 'text-cyber-text/30 cursor-not-allowed' : 'text-cyber-success hover:text-white'}`}
             >
                <div className={`p-3 rounded-full border backdrop-blur-sm transition-colors ${capturedImages.length === 0 ? 'bg-cyber-800/50 border-cyber-800' : 'bg-cyber-success/20 border-cyber-success'}`}>
                   <ArrowRight className="w-6 h-6" />
                </div>
                <span className="text-xs font-mono">
                  {capturedImages.length > 0 ? "Finish" : "Waiting"}
                </span>
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};