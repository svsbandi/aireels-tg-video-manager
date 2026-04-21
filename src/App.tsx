import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { 
  Video, 
  Edit3, 
  MoveHorizontal, 
  HardDrive, 
  Search, 
  Save, 
  AlertCircle 
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface VideoFile {
  path: String;
  name: String;
  prompt: String;
}

function App() {
  const [videos, setVideos] = useState<VideoFile[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<VideoFile | null>(null);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [currentDrive, setCurrentDrive] = useState("D:\\");

  const fetchVideos = async (dir: string) => {
    setLoading(true);
    try {
      const result: VideoFile[] = await invoke("scan_videos", { dir });
      setVideos(result);
      setStatus({ type: "success", message: `Found ${result.length} videos` });
    } catch (err) {
      console.error(err);
      setStatus({ type: "error", message: "Failed to scan drive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos(currentDrive);
  }, [currentDrive]);

  const handleSave = async () => {
    if (!selectedVideo) return;
    try {
      await invoke("save_metadata", { path: selectedVideo.path, prompt });
      setStatus({ type: "success", message: "Metadata saved!" });
      // Update local state
      setVideos(videos.map(v => v.path === selectedVideo.path ? { ...v, prompt } : v));
    } catch (err) {
      setStatus({ type: "error", message: "Failed to save" });
    }
  };

  const handleMove = async (toDrive: string) => {
    if (!selectedVideo) return;
    try {
      await invoke("move_video", { 
        src: selectedVideo.path, 
        destDrive: toDrive 
      });
      setStatus({ type: "success", message: `Moved to ${toDrive}:` });
      setVideos(videos.filter(v => v.path !== selectedVideo.path));
      setSelectedVideo(null);
    } catch (err) {
      setStatus({ type: "error", message: "Transfer failed" });
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="glass-panel sidebar">
        <div className="brand">AIreels TG</div>
        
        <div className="nav-section">
          <p style={{ color: 'var(--text-dim)', fontSize: '0.75rem', marginBottom: '12px', textTransform: 'uppercase' }}>Library</p>
          <div className={`nav-item ${currentDrive === 'D:\\' ? 'active' : ''}`} onClick={() => setCurrentDrive('D:\\')}>
            <HardDrive size={18} />
            <span>Seagate (D:)</span>
          </div>
          <div className={`nav-item ${currentDrive === 'C:\\AIreels_TG' ? 'active' : ''}`} onClick={() => setCurrentDrive('C:\\AIreels_TG')}>
            <HardDrive size={18} />
            <span>System (C:)</span>
          </div>
        </div>

        <div style={{ marginTop: 'auto' }}>
          <div className="nav-item">
            <AlertCircle size={18} />
            <span style={{ fontSize: '0.8rem' }}>{status.message || "Ready"}</span>
          </div>
        </div>
      </aside>

      {/* Main Gallery */}
      <main className="glass-panel main-content">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2>Video Assets</h2>
          <div style={{ position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
            <input 
              type="text" 
              placeholder="Search assets..." 
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)', padding: '8px 12px 8px 40px', borderRadius: '10px', color: 'white' }}
            />
          </div>
        </header>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '40px' }}>Scanning Drive...</div>
        ) : (
          <div className="video-grid">
            {videos.map((video) => (
              <motion.div 
                key={video.path.toString()}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`video-card ${selectedVideo?.path === video.path ? 'active' : ''}`}
                onClick={() => {
                  setSelectedVideo(video);
                  setPrompt(video.prompt.toString());
                }}
                style={{ borderColor: selectedVideo?.path === video.path ? 'var(--primary-glow)' : '' }}
              >
                <div className="video-thumbnail">
                  <Video size={40} strokeWidth={1} />
                </div>
                <div className="video-info">
                  <div className="video-name">{video.name}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                    {video.prompt ? "Prompt Ready" : "No Prompt"}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      {/* Editor Panel */}
      <AnimatePresence>
        {selectedVideo && (
          <motion.aside 
            initial={{ x: 300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 300, opacity: 0 }}
            className="glass-panel detail-panel"
          >
            <div className="editor-title">
              <Edit3 size={18} style={{ marginRight: '8px' }} />
              Metadata Editor
            </div>
            
            <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '12px' }}>
              Editing: {selectedVideo.name}
            </p>

            <textarea 
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Paste your AI prompt logic here..."
            />

            <button className="btn" onClick={handleSave} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <Save size={18} />
              Save Metadata
            </button>

            <div style={{ marginTop: '30px', borderTop: '1px solid var(--glass-border)', paddingTop: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '0.9rem' }}>
                <MoveHorizontal size={18} />
                Quick Transfer
              </div>
              <button 
                className="btn btn-secondary" 
                onClick={() => handleMove(currentDrive === 'D:\\' ? 'C' : 'D')}
                style={{ width: '100%' }}
              >
                Move to {currentDrive === 'D:\\' ? 'System (C:)' : 'Seagate (D:)'}
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
