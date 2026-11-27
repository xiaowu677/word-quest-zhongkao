import { CloudDownload, CloudOff } from "lucide-react";
import { useEffect, useState } from "react";
import type { WordAudioPackProgress } from "../lib/audio-pack";

interface AudioPackStatusProps {
  progress: WordAudioPackProgress;
}

export function AudioPackStatus({ progress }: AudioPackStatusProps) {
  const [showReady, setShowReady] = useState(false);

  useEffect(() => {
    if (progress.status !== "ready") return;
    setShowReady(true);
    const timer = window.setTimeout(() => setShowReady(false), 3500);
    return () => window.clearTimeout(timer);
  }, [progress.status]);

  if (progress.status === "downloading") {
    const percent =
      progress.total > 0
        ? Math.round((progress.completed / progress.total) * 100)
        : 0;
    return (
      <div className="audio-pack-status" role="status">
        <CloudDownload size={18} />
        <div>
          <span>离线语音包下载中 {percent}%</span>
          <small>
            {progress.completed}/{progress.total}，可先正常练习
          </small>
        </div>
      </div>
    );
  }

  if (progress.status === "error") {
    return (
      <div className="audio-pack-status error" role="status">
        <CloudOff size={18} />
        <div>
          <span>离线语音包下载中断</span>
          <small>发音将按需加载，下次打开会继续下载。</small>
        </div>
      </div>
    );
  }

  if (progress.status === "ready" && showReady) {
    return (
      <div className="audio-pack-status ready" role="status">
        <CloudDownload size={18} />
        <div>
          <span>离线语音已就绪</span>
          <small>{progress.total} 个单词音频已缓存</small>
        </div>
      </div>
    );
  }

  return null;
}
