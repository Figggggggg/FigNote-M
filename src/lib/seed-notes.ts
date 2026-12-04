/**
 * 种子笔记：首次访问（本地无记录）时写入，覆盖置顶、多标签、中英文与较长文本。
 *
 * 时间以调用时刻为基准往前推，保证排序稳定且列表里的“相对时间”可读。
 * 重置示例数据复用同一份生成逻辑，保证种子数据唯一来源。
 */

import { createNoteId, type Note } from "./notes";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export function createSeedNotes(now: Date = new Date()): Note[] {
  const at = (offsetMs: number) => new Date(now.getTime() - offsetMs).toISOString();

  return [
    {
      id: createNoteId(),
      title: "周会要点：Stage 2 范围确认",
      content: [
        "本周聚焦记事本核心功能，范围收敛在本地可运行的最小闭环：",
        "1. 笔记 CRUD + 防抖自动保存；",
        "2. 搜索、标签筛选、置顶排序；",
        "3. 空 / 加载 / 错误三状态齐全。",
        "",
        "明确不做：富文本、附件上传、多端同步与账号体系。",
        "下一步：实现完成后交给质量审查小队做 e2e 与黑盒验收。",
      ].join("\n"),
      tags: ["工作", "会议"],
      pinned: true,
      createdAt: at(30 * HOUR),
      updatedAt: at(26 * HOUR),
    },
    {
      id: createNoteId(),
      title: "Grocery list",
      content:
        "Oat milk, brown rice, tomatoes, Greek yogurt, coffee beans.\nRemember to check the fridge before leaving.",
      tags: ["生活", "english"],
      pinned: false,
      createdAt: at(2 * HOUR),
      updatedAt: at(2 * HOUR),
    },
    {
      id: createNoteId(),
      title: "阅读笔记 · 《Web 可用性》",
      content: [
        "可用性不是装饰，而是让用户在第一次使用时就能完成任务。",
        "",
        "摘录：”不要问用户想要什么，观察他们在做什么。“",
        "启发：搜索框要即时反馈；空状态必须给出下一步动作；错误提示要说明发生了什么、可以怎么恢复。",
        "落地：本 Demo 的搜索、筛选与错误恢复入口都围绕这三点设计。",
      ].join("\n"),
      tags: ["阅读", "设计"],
      pinned: false,
      createdAt: at(3 * 24 * HOUR),
      updatedAt: at(5 * MINUTE),
    },
    {
      id: createNoteId(),
      title: "灵感碎片",
      content:
        "把笔记按“最近修改”排在最上面，比按创建时间更符合人的记忆方式。\n置顶则是给长期任务留的固定位置。",
      tags: ["灵感"],
      pinned: false,
      createdAt: at(5 * 24 * HOUR),
      updatedAt: at(3 * 24 * HOUR),
    },
  ];
}
