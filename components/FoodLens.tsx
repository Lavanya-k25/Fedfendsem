import React, { useRef, useState, useCallback } from 'react';
import { analyzeFoodImage } from '../services/geminiService';
import { FoodEntry } from '../types';

interface FoodLensProps {
  onAnalyzeComplete: (entry: FoodEntry) => void;
  onCancel: () => void;
}

const FoodLens: React.FC<FoodLensProps> = ({ onAnalyzeComplete, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  // Start Camera
  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Unable to access camera. Please allow permissions.");
    }
  };

  React.useEffect(() => {
    startCamera();
    return () => {
      // Cleanup stream
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const captureAndAnalyze = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const context = canvasRef.current.getContext('2d');
    if (!context) return;

    // Set canvas dimensions to match video
    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;

    // Draw video frame to canvas
    context.drawImage(videoRef.current, 0, 0);

    // Convert to base64
    const imageDataUrl = canvasRef.current.toDataURL('image/jpeg', 0.8);
    setCapturedImage(imageDataUrl);
    
    // Stop stream to freeze UI
    if (stream) stream.getTracks().forEach(track => track.stop());

    setIsAnalyzing(true);
    
    try {
      // Remove header from base64 string
      const base64Data = imageDataUrl.split(',')[1];
      
      const result = await analyzeFoodImage(base64Data, 'image/jpeg');
      
      const newEntry: FoodEntry = {
        id: Date.now().toString(),
        name: result.name || 'Unknown Food',
        timestamp: Date.now(),
        macros: result.macros || { calories: 0, protein: 0, carbs: 0, fat: 0 },
        imageUrl: imageDataUrl,
        confidenceScore: result.confidenceScore || 50,
        analysis: result.analysis || 'Analysis complete.',
      };

      onAnalyzeComplete(newEntry);
    } catch (err) {
      setError("Failed to analyze image. Please try again.");
      setIsAnalyzing(false);
      startCamera(); // Restart camera
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Hidden Canvas for Capture */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Header */}
      <div className="absolute top-0 left-0 right-0 p-4 z-10 flex justify-between items-center bg-gradient-to-b from-black/70 to-transparent">
        <button onClick={onCancel} className="text-white p-2">
          <i className="fa-solid fa-xmark text-2xl"></i>
        </button>
        <h3 className="text-white font-semibold">Food Lens AI</h3>
        <div className="w-8"></div>
      </div>

      {/* Camera View */}
      <div className="flex-1 relative bg-gray-900 flex items-center justify-center overflow-hidden">
        {capturedImage ? (
           <img src={capturedImage} className="w-full h-full object-cover opacity-50" alt="Captured" />
        ) : (
           <video 
             ref={videoRef} 
             autoPlay 
             playsInline 
             muted 
             className="w-full h-full object-cover"
           />
        )}
        
        {/* Scanning Overlay */}
        {!capturedImage && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-64 h-64 border-2 border-primary/50 rounded-2xl relative">
                    <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-primary -mt-0.5 -ml-0.5"></div>
                    <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-primary -mt-0.5 -mr-0.5"></div>
                    <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-primary -mb-0.5 -ml-0.5"></div>
                    <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-primary -mb-0.5 -mr-0.5"></div>
                    <div className="w-full h-0.5 bg-primary/80 absolute top-1/2 animate-scan"></div>
                </div>
            </div>
        )}

        {/* Loading State */}
        {isAnalyzing && (
            <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
                <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-white font-semibold text-lg animate-pulse">Analyzing Structure...</p>
                <p className="text-gray-400 text-sm">Estimating nutrient density</p>
            </div>
        )}

        {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-30 p-6 text-center">
                <i className="fa-solid fa-triangle-exclamation text-4xl text-red-500 mb-4"></i>
                <p className="text-white mb-4">{error}</p>
                <button 
                  onClick={() => { setError(null); startCamera(); }}
                  className="bg-white text-black px-6 py-2 rounded-full font-bold"
                >
                    Try Again
                </button>
            </div>
        )}
      </div>

      {/* Controls */}
      {!isAnalyzing && !capturedImage && (
        <div className="bg-black p-8 flex justify-center items-center pb-12">
          <button 
            onClick={captureAndAnalyze}
            className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center group"
          >
            <div className="w-16 h-16 bg-white rounded-full transition-all group-hover:scale-90 group-active:scale-75"></div>
          </button>
        </div>
      )}
    </div>
  );
};

export default FoodLens;