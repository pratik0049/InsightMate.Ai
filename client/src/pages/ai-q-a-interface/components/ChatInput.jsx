import React, { useState, useRef, useEffect } from 'react';
import { Upload, Send, Mic, MicOff, Loader2 } from 'lucide-react';
import * as Papa from 'papaparse';

const ChatInput = ({ 
  onSendMessage, 
  onFileUpload, 
  isLoading, 
  fileName 
}) => {
  const [inputValue, setInputValue] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [finalTranscript, setFinalTranscript] = useState('');
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyzerRef = useRef(null);
  const animationFrameRef = useRef(null);
  const recognitionRef = useRef(null);
  const recordingIntervalRef = useRef(null);
  const streamRef = useRef(null);
  const onSendMessageRef = useRef(onSendMessage);

  // Initialize Web Speech API
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.language = 'en-US';

      recognitionRef.current.onstart = () => {
        setIsRecording(true);
        setRecordingTime(0);
        setFinalTranscript('');
        setInputValue('');
      };

      recognitionRef.current.onresult = (event) => {
        let interimTranscript = '';
        let newFinalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;

          if (event.results[i].isFinal) {
            newFinalTranscript += transcript + ' ';
          } else {
            interimTranscript += transcript;
          }
        }

        // Update final transcript
        if (newFinalTranscript) {
          setFinalTranscript(prev => prev + newFinalTranscript);
        }

        // Update input with both final and interim
        if (newFinalTranscript) {
          setInputValue(newFinalTranscript + interimTranscript);
        } else {
          setInputValue(finalTranscript + '|' + interimTranscript);
        }
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
        setIsProcessing(false);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
        setRecordingTime(0);
        setVoiceLevel(0);
        
        if (recordingIntervalRef.current) {
          clearInterval(recordingIntervalRef.current);
        }
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }

        // Auto-send the transcribed message
        if (finalTranscript.trim()) {
          setTimeout(() => {
            onSendMessageRef.current(finalTranscript.trim());
            setInputValue('');
            setFinalTranscript('');
          }, 300);
        }
      };
    }

    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [finalTranscript]);

  // Update ref when onSendMessage changes
  useEffect(() => {
    onSendMessageRef.current = onSendMessage;
  }, [onSendMessage]);

  // Voice visualization
  const visualizeAudio = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      analyzerRef.current = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyzerRef.current);
      analyzerRef.current.fftSize = 256;

      const updateLevel = () => {
        if (!analyzerRef.current) return;
        const dataArray = new Uint8Array(analyzerRef.current.frequencyBinCount);
        analyzerRef.current.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setVoiceLevel(Math.min(100, (average / 255) * 150));
        animationFrameRef.current = requestAnimationFrame(updateLevel);
      };
      
      updateLevel();
    } catch (err) {
      console.error('Error accessing microphone:', err);
    }
  };

  const startRecording = async () => {
    try {
      setIsProcessing(true);
      await visualizeAudio();
      
      // Start speech recognition
      if (recognitionRef.current) {
        recognitionRef.current.start();
      }

      // Timer for recording duration
      let seconds = 0;
      recordingIntervalRef.current = setInterval(() => {
        seconds++;
        setRecordingTime(seconds);
      }, 1000);
    } catch (err) {
      console.error('Error starting recording:', err);
      setIsProcessing(false);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    setIsProcessing(false);
    
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
    }

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
    }

    setVoiceLevel(0);
    setRecordingTime(0);
  };

  const handleMicClick = () => {
    if (isRecording) {
      stopRecording();
    } else {
      // Clear previous transcripts
      setFinalTranscript('');
      setInputValue('');
      startRecording();
    }
  };

  const handleSend = () => {
    // Get clean text (remove interim marker)
    const cleanText = inputValue.split('|')[0].trim();
    if (!cleanText || isLoading) return;
    onSendMessage(cleanText);
    setInputValue('');
    setFinalTranscript('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    onFileUpload(file);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="border-t border-emerald-500/20 bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 backdrop-blur-md p-6 shadow-xl shadow-emerald-500/10">
      <div className="max-w-3xl mx-auto">
        {/* Voice Recording Indicator */}
        {isRecording && (
          <div className="mb-4 p-4 bg-gradient-to-r from-red-600/20 to-red-700/20 rounded-lg border border-red-500/50 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></div>
                <span className="text-sm font-semibold text-red-300">🎤 Recording...</span>
                <span className="text-sm text-red-400 font-mono">{formatTime(recordingTime)}</span>
              </div>
              <div className="text-xs text-red-400">👂 Listening to your voice...</div>
            </div>
            
            {/* Voice Level Visualizer */}
            <div className="flex items-center space-x-1 h-8 mb-3">
              {[...Array(20)].map((_, i) => (
                <div
                  key={i}
                  className="flex-1 bg-gradient-to-t from-red-500 to-red-400 rounded-sm transition-all duration-75"
                  style={{
                    height: `${Math.max(
                      4,
                      ((voiceLevel / 100) * 28 * (0.5 + Math.sin(i * 0.5) * 0.5))
                    )}px`,
                  }}
                ></div>
              ))}
            </div>

            {/* Transcription Display */}
            {inputValue && (
              <div className="p-3 bg-slate-900/60 rounded-lg border border-emerald-500/20">
                <p className="text-sm text-gray-300 font-medium">
                  📝 You said:
                </p>
                <p className="text-sm text-gray-200 mt-2">
                  {inputValue.split('|')[0]}
                  {inputValue.split('|')[1] && (
                    <span className="text-emerald-400 italic ml-1">{inputValue.split('|')[1]}</span>
                  )}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center space-x-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="relative flex-1">
            <textarea
              value={inputValue.split('|')[0]}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="💬 Ask anything about your data..."
              className="w-full h-14 bg-gradient-to-r from-slate-800/80 to-slate-900/80 border border-emerald-500/30 hover:border-emerald-500/50 focus:border-emerald-500/70 rounded-full px-12 py-3 resize-none outline-none text-gray-100 placeholder-gray-500 transition-all duration-200 shadow-lg shadow-emerald-500/10 focus:shadow-emerald-500/30"
              style={{ maxHeight: '200px' }}
              disabled={isLoading || isRecording}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isRecording}
              className="absolute left-3 top-1/2 transform -translate-y-1/2 p-2 bg-gradient-to-r from-cyan-600/20 to-cyan-500/20 hover:from-cyan-600/40 hover:to-cyan-500/40 disabled:opacity-50 rounded-full transition-all duration-200 border border-cyan-500/30 hover:border-cyan-500/70 text-cyan-400 hover:text-cyan-300 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 transform hover:scale-110 active:scale-95 disabled:cursor-not-allowed"
              title="Upload CSV or Excel file"
            >
              <Upload className="w-5 h-5" />
            </button>
          </div>
          
          <button
            onClick={handleMicClick}
            disabled={isLoading}
            className={`p-3 rounded-full transition-all duration-200 border shadow-lg transform active:scale-95 disabled:cursor-not-allowed ${
              isRecording 
                ? 'bg-gradient-to-r from-red-600 to-red-700 border-red-500 animate-pulse shadow-red-500/50 hover:from-red-700 hover:to-red-800 hover:scale-110' 
                : 'bg-gradient-to-r from-slate-800/80 to-slate-900/80 border-emerald-500/30 hover:border-emerald-500/50 text-emerald-400 hover:text-emerald-300 shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:scale-110 disabled:opacity-50'
            }`}
            title={isRecording ? 'Stop recording' : 'Start voice input'}
          >
            {isRecording ? (
              <MicOff className="w-5 h-5 animate-bounce" />
            ) : isProcessing ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
          </button>
          
          <button
            onClick={handleSend}
            disabled={!inputValue.split('|')[0].trim() || isLoading || isRecording}
            className="p-3 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-full transition-all duration-200 shadow-lg shadow-emerald-500/40 hover:shadow-emerald-500/60 transform hover:scale-110 active:scale-95"
            title="Send message (or stop recording to auto-send)"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin text-white" />
            ) : isRecording ? (
              <svg className="w-5 h-5 text-white animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
              </svg>
            ) : (
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
              </svg>
            )}
          </button>
        </div>
        
        {fileName && (
          <div className="mt-3 text-sm text-gray-400 flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 rounded-lg border border-emerald-500/20 w-fit">
            <span>📎</span>
            <span>Active dataset:</span>
            <span className="text-emerald-400 font-semibold">{fileName}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatInput;