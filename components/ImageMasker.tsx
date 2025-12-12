import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Check, RotateCcw, Brush, Scissors, Undo2 } from 'lucide-react';

// Fabric.js is loaded via CDN in index.html
declare const fabric: any;

interface ImageMaskerProps {
  imageData: string;
  onProcess: (maskedImageData: string) => void;
  onCancel: () => void;
}

export const ImageMasker: React.FC<ImageMaskerProps> = ({ imageData, onProcess, onCancel }) => {
  const canvasEl = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<any>(null);
  const [brushSize, setBrushSize] = useState(30);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    if (!canvasEl.current || !containerRef.current) return;

    // Initialize Fabric Canvas
    const canvas = new fabric.Canvas(canvasEl.current, {
      isDrawingMode: true,
      backgroundColor: 'rgba(0,0,0,0.5)', // Dim background to highlight image
    });

    // Load Image
    fabric.Image.fromURL(imageData, (img: any) => {
      // Calculate aspect ratio to fit container
      const containerWidth = containerRef.current!.clientWidth;
      const containerHeight = containerRef.current!.clientHeight;
      const scale = Math.min(containerWidth / img.width, containerHeight / img.height);
      
      canvas.setWidth(img.width * scale);
      canvas.setHeight(img.height * scale);
      
      img.scale(scale);
      canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas));
    });

    // Configure Brush
    canvas.freeDrawingBrush = new fabric.PencilBrush(canvas);
    canvas.freeDrawingBrush.color = 'rgba(0, 240, 255, 0.5)'; // Cyber accent
    canvas.freeDrawingBrush.width = brushSize;

    // History tracking
    canvas.on('path:created', () => {
       setHistory(prev => [...prev, 'draw']); 
    });

    setFabricCanvas(canvas);

    return () => {
      canvas.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (fabricCanvas) {
      fabricCanvas.freeDrawingBrush.width = brushSize;
    }
  }, [brushSize, fabricCanvas]);

  const handleUndo = () => {
    if (!fabricCanvas) return;
    const objects = fabricCanvas.getObjects();
    if (objects.length > 0) {
      fabricCanvas.remove(objects[objects.length - 1]);
      setHistory(prev => prev.slice(0, -1));
    }
  };

  const handleClear = () => {
    if (fabricCanvas) {
      fabricCanvas.clear();
      // Reload image background
      fabric.Image.fromURL(imageData, (img: any) => {
         const scale = fabricCanvas.width! / img.width;
         img.scale(scale);
         fabricCanvas.setBackgroundImage(img, fabricCanvas.renderAll.bind(fabricCanvas));
      });
      setHistory([]);
    }
  };

  const handleProcess = () => {
    if (!fabricCanvas) return;

    // 1. Create a temporary canvas for the mask
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = fabricCanvas.width!;
    maskCanvas.height = fabricCanvas.height!;
    const maskCtx = maskCanvas.getContext('2d');
    if (!maskCtx) return;

    // 2. Prepare paths for masking
    const pathObjects = fabricCanvas.getObjects();
    
    if (pathObjects.length === 0) {
        // Fallback: If no mask drawn, use full image (assume user skipped)
        onProcess(imageData);
        return;
    }

    maskCtx.fillStyle = 'transparent';
    maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
    
    // Isolate the drawing layer
    const bg = fabricCanvas.backgroundImage;
    fabricCanvas.backgroundImage = null;
    fabricCanvas.backgroundColor = 'transparent';
    
    // Change all paths to solid black (for opacity mask)
    pathObjects.forEach((obj: any) => {
        obj.stroke = '#000000';
        obj.opacity = 1;
    });
    fabricCanvas.renderAll();
    
    // Get the mask data
    const maskDataUrl = fabricCanvas.toDataURL();
    
    // 3. Composite
    const originalImg = new Image();
    originalImg.src = imageData;
    
    const maskImg = new Image();
    maskImg.src = maskDataUrl;
    
    Promise.all([
        new Promise(resolve => originalImg.onload = resolve),
        new Promise(resolve => maskImg.onload = resolve)
    ]).then(() => {
        const finalCanvas = document.createElement('canvas');
        finalCanvas.width = fabricCanvas.width!;
        finalCanvas.height = fabricCanvas.height!;
        const ctx = finalCanvas.getContext('2d')!;
        
        // Draw Mask
        ctx.drawImage(maskImg, 0, 0);
        
        // Composite Source Image IN the Mask
        ctx.globalCompositeOperation = 'source-in';
        ctx.drawImage(originalImg, 0, 0, finalCanvas.width, finalCanvas.height);
        
        // 4. Auto-Crop
        const trimmedData = trimCanvas(finalCanvas);
        onProcess(trimmedData);
    });
  };

  // Helper to crop transparent pixels
  const trimCanvas = (c: HTMLCanvasElement) => {
    const ctx = c.getContext('2d')!;
    const pixels = ctx.getImageData(0, 0, c.width, c.height);
    const l = pixels.data.length;
    let i, x, y, bound = { top: -1, left: -1, right: -1, bottom: -1 };
    
    for (i = 0; i < l; i += 4) {
      if (pixels.data[i + 3] !== 0) {
        x = (i / 4) % c.width;
        y = ~~((i / 4) / c.width);
  
        if (bound.top === -1) bound.top = y;
        if (bound.left === -1) bound.left = x;
        else if (x < bound.left) bound.left = x;
        if (x > bound.right) bound.right = x;
        if (y > bound.bottom) bound.bottom = y;
      }
    }
    
    if (bound.top === -1) return c.toDataURL(); // Empty
    
    const trimHeight = bound.bottom - bound.top + 1;
    const trimWidth = bound.right - bound.left + 1;
    const trimmed = document.createElement('canvas');
    trimmed.width = trimWidth;
    trimmed.height = trimHeight;
    trimmed.getContext('2d')!.drawImage(c, bound.left, bound.top, trimWidth, trimHeight, 0, 0, trimWidth, trimHeight);
    return trimmed.toDataURL();
  };

  return (
    <div className="flex flex-col h-full w-full bg-cyber-900">
       {/* Toolbar */}
       <div className="flex items-center justify-between p-4 bg-cyber-800 border-b border-cyber-700">
          <button onClick={onCancel} className="text-cyber-text hover:text-white flex items-center gap-2 text-sm">
             <RotateCcw className="w-4 h-4" /> Reset
          </button>
          <div className="text-white font-bold flex items-center gap-2">
             <Scissors className="w-4 h-4 text-cyber-accent" />
             Shade Object
          </div>
          <button 
             onClick={handleProcess} 
             className="bg-cyber-accent text-black px-4 py-2 rounded font-bold hover:bg-white transition-colors flex items-center gap-2 shadow-[0_0_15px_rgba(0,240,255,0.3)]"
          >
             <Check className="w-4 h-4" /> Done
          </button>
       </div>

       {/* Canvas Area */}
       <div ref={containerRef} className="flex-1 relative bg-[url('https://transparenttextures.com/patterns/stardust.png')] bg-gray-900 overflow-hidden flex items-center justify-center p-4">
          <canvas ref={canvasEl} />
       </div>

       {/* Tools Footer */}
       <div className="p-4 bg-cyber-800 border-t border-cyber-700 flex items-center justify-center gap-6 md:gap-8">
          <button 
             onClick={handleUndo}
             className="p-3 rounded-full bg-cyber-700 hover:bg-cyber-600 text-cyber-text hover:text-white border border-cyber-600 transition-colors disabled:opacity-50"
             title="Undo"
             disabled={history.length === 0}
          >
             <Undo2 className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-3 bg-cyber-900/50 px-4 py-2 rounded-full border border-cyber-700">
             <Brush className="w-5 h-5 text-cyber-accent" />
             <input 
               type="range" 
               min="5" 
               max="80" 
               value={brushSize} 
               onChange={(e) => setBrushSize(parseInt(e.target.value))} 
               className="w-24 md:w-32 accent-cyber-accent cursor-pointer"
             />
          </div>

          <button 
             onClick={handleClear}
             className="p-3 rounded-full bg-cyber-700 hover:bg-red-900/50 text-cyber-text hover:text-red-400 border border-cyber-600 transition-colors"
             title="Clear All"
          >
             <Eraser className="w-5 h-5" />
          </button>
       </div>
    </div>
  );
};