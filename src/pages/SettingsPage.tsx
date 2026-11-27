import { AudioLines, Download, Music2, RotateCcw, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { contentVersion, words } from "../data/words";
import { useApp } from "../lib/app-state";
import { PageHeader } from "../components/Ui";

export function SettingsPage() {
  const {
    state,
    setSpeechEnabled,
    setSoundEnabled,
    resetProgress,
    exportSnapshot,
    importSnapshot
  } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  const downloadSnapshot = () => {
    const blob = new Blob([exportSnapshot()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `词途进度-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (file: File) => {
    try {
      importSnapshot(await file.text());
      setMessage("进度已导入。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "导入失败。");
    }
  };

  const handleReset = async () => {
    if (!window.confirm("确定重置全部学习进度吗？此操作无法撤销。")) return;
    await resetProgress();
    setMessage("学习进度已重置。");
  };

  return (
    <div className="page settings-page">
      <PageHeader
        eyebrow="LOCAL FIRST"
        title="设置与数据"
        description="所有进度默认只保存在本设备。建议定期导出备份。"
      />

      <div className="settings-stack">
        <section className="panel setting-row">
          <div className="setting-icon">
            <AudioLines size={21} />
          </div>
          <div>
            <strong>单词发音</strong>
            <p>优先播放随应用打包的 Microsoft Aria 神经自然语音，不再依赖手机系统 TTS。</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={state.settings.speechEnabled}
              onChange={(event) => setSpeechEnabled(event.target.checked)}
            />
            <span />
          </label>
        </section>

        <section className="panel setting-row">
          <div className="setting-icon">
            <Music2 size={21} />
          </div>
          <div>
            <strong>交互音效</strong>
            <p>点击、答对和答错时播放对应的本地音效。</p>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={state.settings.soundEnabled}
              onChange={(event) => setSoundEnabled(event.target.checked)}
            />
            <span />
          </label>
        </section>

        <section className="panel settings-card">
          <span className="eyebrow">BACKUP</span>
          <h2>备份与恢复</h2>
          <p>导出文件包含学习进度、错词、设置和未完成练习。</p>
          <div className="button-row">
            <button type="button" className="button button-primary" onClick={downloadSnapshot}>
              <Download size={17} />
              导出进度
            </button>
            <button
              type="button"
              className="button button-ghost"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={17} />
              导入进度
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handleImport(file);
                event.target.value = "";
              }}
            />
          </div>
        </section>

        <section className="panel settings-card danger-zone">
          <span className="eyebrow">RESET</span>
          <h2>重置学习进度</h2>
          <p>词库不会被删除，只会清空本机的学习记录。</p>
          <button type="button" className="button button-danger" onClick={handleReset}>
            <RotateCcw size={17} />
            重置全部进度
          </button>
        </section>

        <section className="about-card">
          <div>
            <span>词库版本</span>
            <strong>{contentVersion}</strong>
          </div>
          <div>
            <span>词条数量</span>
            <strong>{words.length}</strong>
          </div>
          <div>
            <span>数据范围</span>
            <strong>2023—24 · 57卷</strong>
          </div>
        </section>

        {message ? <div className="toast inline-toast">{message}</div> : null}
      </div>
    </div>
  );
}
