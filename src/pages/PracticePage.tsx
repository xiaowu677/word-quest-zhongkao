import {
  ArrowRight,
  GripHorizontal,
  Headphones,
  Link2,
  ListChecks,
  TextQuote
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { GameMode } from "../types";
import { useApp } from "../lib/app-state";
import { PageHeader } from "../components/Ui";

const modes: Array<{
  mode: GameMode;
  title: string;
  description: string;
  tag: string;
  icon: typeof ListChecks;
}> = [
  {
    mode: "choice",
    title: "词义四选一",
    description: "英中双向随机出题，快速建立词义反应。",
    tag: "核心",
    icon: ListChecks
  },
  {
    mode: "match",
    title: "中英闪配",
    description: "5组词义卡片配对，适合热身和重新激活。",
    tag: "热身",
    icon: GripHorizontal
  },
  {
    mode: "listening",
    title: "听音辨词",
    description: "听设备朗读，在四个单词中辨出目标词。",
    tag: "听辨",
    icon: Headphones
  },
  {
    mode: "cloze",
    title: "例句补词",
    description: "用已验证例句训练语境中的词义判断。",
    tag: "语境",
    icon: TextQuote
  },
  {
    mode: "collocation",
    title: "搭配速配",
    description: "根据单词选择常见搭配，强化固定用法。",
    tag: "用法",
    icon: Link2
  }
];

export function PracticePage() {
  const navigate = useNavigate();
  const { ready, startPracticeSession } = useApp();
  const [chapterIndex, setChapterIndex] = useState(0);

  const start = (mode: GameMode) => {
    startPracticeSession({ chapterIndex, mode });
    navigate("/session");
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="FREE MODE"
        title="选一种练习"
        description="自由练习不会替代今日任务，但每一次有效作答都会进入进度系统。"
        action={
          <label className="select-label">
            <span>章节</span>
            <select
              value={chapterIndex}
              onChange={(event) => setChapterIndex(Number(event.target.value))}
            >
              {Array.from({ length: 10 }, (_, index) => (
                <option key={index} value={index}>
                  第 {index + 1} 章
                </option>
              ))}
            </select>
          </label>
        }
      />
      <p className="mobile-scroll-hint">共5种练习，向下滑动可查看全部</p>

      <div className="mode-grid">
        {modes.map(({ mode, title, description, tag, icon: Icon }) => (
          <article className={`mode-card mode-${mode}`} key={mode}>
            <div className="mode-icon">
              <Icon size={25} />
            </div>
            <span className="mode-tag">{tag}</span>
            <h2>{title}</h2>
            <p>{description}</p>
            <button
              type="button"
              className="button button-ghost button-full"
              onClick={() => start(mode)}
              disabled={!ready}
            >
              {ready ? "开始练习" : "准备中"}
              <ArrowRight size={17} />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
