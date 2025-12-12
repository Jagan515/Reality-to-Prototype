import React, { useState, useCallback } from 'react';
import { Camera, Box, Code, Layers, Terminal, Cpu, Loader2, ArrowRight, RefreshCcw } from 'lucide-react';
import { CameraCapture } from './components/CameraCapture';
import { ImageMasker } from './components/ImageMasker';
import { ThreeScene } from './components/ThreeScene';
import { CodeBlock } from './components/CodeBlock';
import { analyzeObject } from './services/geminiService';
import { AppState, ScannedObjectData } from './types';

function App() {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [scanData, setScanData] = useState<ScannedObjectData | null>(null);
  const [rawImages, setRawImages] = useState<string[]>([]);
  const [maskedFrontImage, setMaskedFrontImage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'spec' | 'usage'>('spec');

  const handleStartScan = () => {
    setAppState(AppState.CAMERA);
    setScanData(null);
    setRawImages([]);
    setMaskedFrontImage(null);
    setActiveTab('spec');
  };

  const handleImagesCaptured = useCallback((images: string[]) => {
    setRawImages(images);
    setAppState(AppState.MASKING);
  }, []);

  const handleMaskProcessed = useCallback(async (processedImage: string) => {
    setMaskedFrontImage(processedImage);
    setAppState(AppState.ANALYZING);

    try {
      // Pass the masked front view + any additional raw side/top views
      const imagesToAnalyze = [processedImage, ...rawImages.slice(1)];
      const result = await analyzeObject(imagesToAnalyze);
      setScanData(result);
      setAppState(AppState.RESULT);
    } catch (error) {
      console.error(error);
      setAppState(AppState.ERROR);
    }
  }, [rawImages]);

  const handleReset = () => {
    setAppState(AppState.IDLE);
    setScanData(null);
    setRawImages([]);
    setMaskedFrontImage(null);
  };

  const handleRetry = () => {
    setAppState(AppState.CAMERA);
  };

  // Render content based on state
  const renderContent = () => {
    switch (appState) {
      case AppState.IDLE:
        return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6 animate-in fade-in zoom-in duration-500">
            <div className="w-24 h-24 bg-cyber-800 rounded-full flex items-center justify-center mb-8 border border-cyber-secondary shadow-[0_0_30px_rgba(112,0,255,0.3)]">
              <Box className="w-12 h-12 text-cyber-accent" />
            </div>
            <h1 className="text-4xl md:text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyber-accent to-cyber-secondary mb-4">
              Reality to Prototype
            </h1>
            <p className="text-xl text-cyber-text/70 max-w-2xl mb-12">
              Scan objects, remove background clutter, and generate high-fidelity digital twins with Gemini AI. Supports Multi-View and 2D Detection.
            </p>
            <button
              onClick={handleStartScan}
              className="group flex items-center gap-3 px-8 py-4 bg-cyber-accent text-black font-bold rounded-lg hover:bg-white transition-all duration-300 shadow-[0_0_20px_rgba(0,240,255,0.4)]"
            >
              <Camera className="w-5 h-5" />
              Start Scanning
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        );

      case AppState.CAMERA:
        return (
          <div className="w-full h-[80vh] md:h-full bg-black rounded-2xl overflow-hidden shadow-2xl border border-cyber-700">
            <CameraCapture onCapture={handleImagesCaptured} onCancel={handleReset} />
          </div>
        );

      case AppState.MASKING:
        if (rawImages.length === 0) return null;
        return (
          <div className="w-full h-[80vh] md:h-full bg-black rounded-2xl overflow-hidden shadow-2xl border border-cyber-700 flex flex-col">
            <div className="bg-cyber-900 p-3 text-center text-sm text-cyber-text/60 border-b border-cyber-800">
               Step 2: Paint over the FRONT view to isolate it. (Other views are used for reference).
            </div>
            <ImageMasker 
               imageData={rawImages[0]} 
               onProcess={handleMaskProcessed} 
               onCancel={handleRetry} 
            />
          </div>
        );

      case AppState.ANALYZING:
        return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6">
            <div className="relative">
              <div className="absolute inset-0 bg-cyber-accent/20 blur-xl rounded-full animate-pulse"></div>
              <Cpu className="w-20 h-20 text-cyber-accent relative z-10 animate-bounce" />
            </div>
            <h2 className="text-2xl font-bold mt-8 text-white">Synthesizing {rawImages.length > 1 ? 'Multi-View' : 'Single-View'} Geometry...</h2>
            <div className="flex flex-col gap-2 mt-4 text-cyber-text/60 font-mono text-sm">
              <span className="animate-pulse delay-75">Checking dimensionality (2D vs 3D)...</span>
              <span className="animate-pulse delay-150">Stitching geometric features...</span>
              <span className="animate-pulse delay-300">Calculating material properties...</span>
            </div>
            <Loader2 className="w-8 h-8 text-cyber-secondary animate-spin mt-8" />
          </div>
        );

      case AppState.ERROR:
        return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6">
            <div className="w-20 h-20 bg-red-900/30 rounded-full flex items-center justify-center mb-6 border border-red-500">
              <Box className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Analysis Failed</h2>
            <p className="text-cyber-text/60 max-w-md mb-8">
              We couldn't identify the object or generate a valid 3D model.
            </p>
            <div className="flex gap-4">
              <button
                onClick={handleReset}
                className="px-6 py-2 rounded-lg border border-cyber-700 hover:bg-cyber-800 transition-colors"
              >
                Home
              </button>
              <button
                onClick={handleRetry}
                className="px-6 py-2 rounded-lg bg-cyber-accent text-black font-bold hover:bg-white transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        );

      case AppState.RESULT:
        if (!scanData) return null;
        return (
          <div className="flex flex-col lg:flex-row h-full gap-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
            {/* Left: 3D View */}
            <div className="flex-1 min-h-[50vh] lg:h-auto flex flex-col gap-4">
              <div className="relative flex-1 rounded-2xl overflow-hidden border border-cyber-700 bg-cyber-800 shadow-2xl">
                 <div className="absolute top-4 left-4 z-10 bg-black/60 backdrop-blur px-3 py-1 rounded border border-cyber-accent/30 text-cyber-accent text-xs font-mono uppercase tracking-widest flex items-center gap-2">
                   <span>Digital Twin</span>
                   {scanData.is2D && <span className="text-cyber-secondary border-l border-white/20 pl-2">2D Mode</span>}
                 </div>
                 <ThreeScene shapes={scanData.shapes} textureImage={maskedFrontImage} />
              </div>
              
              {/* Captured Image Thumbnail */}
              <div className="h-24 bg-cyber-800 rounded-xl border border-cyber-700 p-2 flex items-center gap-4">
                <div className="h-full aspect-square rounded-lg overflow-hidden border border-cyber-700 bg-black relative">
                   {maskedFrontImage && <img src={maskedFrontImage} alt="Processed" className="w-full h-full object-contain" />}
                   <div className="absolute inset-0 border border-cyber-accent/30 pointer-events-none"></div>
                </div>
                <div>
                   <div className="text-xs text-cyber-text/50 uppercase font-mono">Input Source</div>
                   <div className="font-bold text-white line-clamp-1">{scanData.name}</div>
                   <div className="text-xs text-cyber-accent">
                     {scanData.is2D ? 'Flat Surface Detected' : `${scanData.shapes.length} primitives • ${rawImages.length} Views Used`}
                   </div>
                </div>
                <div className="ml-auto">
                   <button onClick={handleStartScan} className="p-2 hover:bg-cyber-700 rounded-lg transition-colors" title="New Scan">
                     <RefreshCcw className="w-5 h-5 text-cyber-text/70" />
                   </button>
                </div>
              </div>
            </div>

            {/* Right: Code & Details */}
            <div className="lg:w-1/3 flex flex-col bg-cyber-800/50 backdrop-blur rounded-2xl border border-cyber-700 overflow-hidden">
              <div className="flex border-b border-cyber-700">
                <button 
                  onClick={() => setActiveTab('spec')}
                  className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${activeTab === 'spec' ? 'text-cyber-accent bg-cyber-700/50 border-b-2 border-cyber-accent' : 'text-cyber-text/50 hover:text-white'}`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <Code className="w-4 h-4" /> Specification
                  </div>
                </button>
                <button 
                  onClick={() => setActiveTab('usage')}
                  className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${activeTab === 'usage' ? 'text-cyber-accent bg-cyber-700/50 border-b-2 border-cyber-accent' : 'text-cyber-text/50 hover:text-white'}`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <Terminal className="w-4 h-4" /> Usage
                  </div>
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {activeTab === 'spec' ? (
                  <>
                    <div>
                      <h3 className="text-sm font-bold text-cyber-accent uppercase tracking-wider mb-2">AI Reasoning</h3>
                      <p className="text-sm text-cyber-text/80 leading-relaxed bg-cyber-900/50 p-3 rounded-lg border border-cyber-700/50">
                        {scanData.explanation}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-bold text-cyber-accent uppercase tracking-wider">Three.js Code</h3>
                      </div>
                      <CodeBlock code={scanData.threeJsCode} />
                    </div>
                  </>
                ) : (
                  <>
                     <div className="bg-cyber-secondary/10 border border-cyber-secondary/30 p-4 rounded-lg mb-6">
                        <h3 className="font-bold text-cyber-secondary flex items-center gap-2 mb-2">
                           <Layers className="w-4 h-4" />
                           Prototype Extensions
                        </h3>
                        <p className="text-xs text-cyber-text/80">
                           These generated snippets show how to extend your {scanData.name} model for production use cases.
                        </p>
                     </div>
                     {scanData.usageExamples?.map((example, idx) => (
                        <div key={idx} className="mb-8">
                           <h3 className="text-sm font-bold text-white mb-1">{example.title}</h3>
                           <p className="text-xs text-cyber-text/60 mb-2">{example.description}</p>
                           <CodeBlock code={example.code} />
                        </div>
                     ))}
                  </>
                )}
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-cyber-900 text-cyber-text font-sans selection:bg-cyber-secondary selection:text-white">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-cyber-900/80 backdrop-blur-md border-b border-cyber-800 z-50 flex items-center px-6 justify-between">
        <div className="flex items-center gap-2 cursor-pointer" onClick={handleReset}>
          <Box className="w-6 h-6 text-cyber-accent" />
          <span className="font-bold text-lg tracking-tight text-white">Reality<span className="text-cyber-secondary">2</span>Proto</span>
        </div>
        <div className="flex gap-4">
           {appState !== AppState.IDLE && (
             <button onClick={handleReset} className="text-sm text-cyber-text/70 hover:text-white transition-colors">
               Home
             </button>
           )}
        </div>
      </header>

      {/* Main Layout */}
      <main className="pt-20 pb-6 px-4 md:px-6 max-w-7xl mx-auto h-screen flex flex-col">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;