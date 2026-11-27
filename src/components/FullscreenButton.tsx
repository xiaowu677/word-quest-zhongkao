import { Maximize2, Minimize2 } from "lucide-react";
import { useEffect, useState } from "react";

export function FullscreenButton({ compact = false }: { compact?: boolean }) {
  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== "undefined" &&
      document.fullscreenElement === document.documentElement
  );
  const supported =
    typeof document !== "undefined" &&
    typeof document.documentElement.requestFullscreen === "function";

  useEffect(() => {
    const update = () => {
      setIsFullscreen(document.fullscreenElement === document.documentElement);
    };
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  const toggle = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch (error) {
      console.error("Unable to change fullscreen state", error);
    }
  };

  const label = isFullscreen ? "退出全屏" : "进入全屏";

  return (
    <button
      type="button"
      className={`fullscreen-button${compact ? " compact" : ""}`}
      onClick={toggle}
      disabled={!supported}
      aria-label={label}
      aria-pressed={isFullscreen}
      title={supported ? label : "当前浏览器不支持全屏"}
    >
      {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
      {compact ? null : <span>{isFullscreen ? "退出全屏" : "全屏"}</span>}
    </button>
  );
}
