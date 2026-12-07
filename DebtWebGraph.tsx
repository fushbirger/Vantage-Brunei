"use client";

import { useMemo, useState } from "react";
import { GitBranch, Layers, UserCheck, X } from "lucide-react";
import { formatBnd } from "@/lib/currency";
import { RAIL_LABELS } from "@/lib/display";
import type { PaymentProfile } from "@/lib/types";

interface MemberNode {
  userId: string;
  name: string;
  username: string;
  avatarColor: string;
  phone: string | null;
}

interface TransferEdge {
  from: string;
  to: string;
  amountCents: number;
  fromName: string;
  toName: string;
}

interface ExpenseItem {
  id: string;
  title: string;
  payerId: string;
  amountBndCents: number;
  splits: { userId: string; amountBndCents: number }[];
}

interface DebtWebGraphProps {
  groupId: string;
  groupName: string;
  currentUserId: string;
  members: MemberNode[];
  transfers: TransferEdge[];
  expenses: ExpenseItem[];
  profiles: Record<string, PaymentProfile | null>;
}

export function DebtWebGraph({
  groupId,
  currentUserId,
  members,
  transfers,
  expenses,
  profiles,
}: DebtWebGraphProps) {
  const [selectedExpenseId, setSelectedExpenseId] = useState<string>("all");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [activeBranch, setActiveBranch] = useState<TransferEdge | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const activeEdges: TransferEdge[] = useMemo(() => {
    if (selectedExpenseId === "all") return transfers;

    const exp = expenses.find((e) => e.id === selectedExpenseId);
    if (!exp) return [];

    const payer = members.find((m) => m.userId === exp.payerId);
    if (!payer) return [];

    return exp.splits
      .filter((s) => s.userId !== exp.payerId && s.amountBndCents > 0)
      .map((s) => {
        const debtor = members.find((m) => m.userId === s.userId);
        return {
          from: s.userId,
          to: exp.payerId,
          amountCents: s.amountBndCents,
          fromName: debtor?.name ?? "Member",
          toName: payer.name,
        };
      });
  }, [selectedExpenseId, transfers, expenses, members]);

  const nodePositions = useMemo(() => {
    const cx = 180;
    const cy = 155;
    const radius = members.length <= 3 ? 95 : 112;
    const map = new Map<string, { x: number; y: number }>();

    members.forEach((m, i) => {
      const angle = (2 * Math.PI * i) / members.length - Math.PI / 2;
      map.set(m.userId, {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
      });
    });
    return map;
  }, [members]);

  const maxAmount = Math.max(
    1,
    ...activeEdges.map((edge) => edge.amountCents),
  );

  async function handleQuickSettle(edge: TransferEdge) {
    setSubmitting(true);
    setDoneMessage(null);
    try {
      const profile = profiles[edge.to];
      const res = await fetch(`/api/groups/${groupId}/settlements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromUser: edge.from,
          toUser: edge.to,
          amountBndCents: edge.amountCents,
          rail: profile?.preferredRail ?? "tarus",
          note:
            selectedExpenseId === "all"
              ? "Settled via branch web"
              : `For ${expenses.find((e) => e.id === selectedExpenseId)?.title ?? "expense"}`,
        }),
      });
      if (res.ok) {
        setDoneMessage(`Marked ${formatBnd(edge.amountCents)} paid to ${edge.toName}`);
        setActiveBranch(null);
        window.location.reload();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-green-700" /> Debt branch web
        </h2>
        <span className="text-[11px] font-semibold text-muted">
          Tap a person or branch to inspect
        </span>
      </div>

      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            setSelectedExpenseId("all");
            setActiveBranch(null);
          }}
          className={`shrink-0 px-3 py-1.5 text-xs font-bold transition ${
            selectedExpenseId === "all"
              ? "bg-green-700 text-white"
              : "border border-line bg-white text-neutral-700 hover:bg-neutral-50"
          }`}
        >
          <Layers className="mr-1 inline h-3 w-3" /> All group debts
        </button>
        {expenses.map((exp) => (
          <button
            key={exp.id}
            type="button"
            onClick={() => {
              setSelectedExpenseId(exp.id);
              setActiveBranch(null);
            }}
            className={`shrink-0 px-3 py-1.5 text-xs font-semibold transition ${
              selectedExpenseId === exp.id
                ? "bg-green-700 text-white"
                : "border border-line bg-white text-neutral-700 hover:bg-neutral-50"
            }`}
          >
            {exp.title}
          </button>
        ))}
      </div>

      <div className="relative mt-3 overflow-hidden border border-line bg-neutral-50/70">
        <svg
          viewBox="0 0 360 310"
          className="h-[300px] w-full select-none touch-manipulation"
        >
          <defs>
            <marker
              id="arrow-green"
              markerWidth="8"
              markerHeight="8"
              refX="22"
              refY="4"
              orient="auto"
            >
              <path d="M0,1 L7,4 L0,7 Z" fill="#15803d" />
            </marker>
            <marker
              id="arrow-red"
              markerWidth="8"
              markerHeight="8"
              refX="22"
              refY="4"
              orient="auto"
            >
              <path d="M0,1 L7,4 L0,7 Z" fill="#dc2626" />
            </marker>
            <marker
              id="arrow-muted"
              markerWidth="8"
              markerHeight="8"
              refX="22"
              refY="4"
              orient="auto"
            >
              <path d="M0,1 L7,4 L0,7 Z" fill="#737373" />
            </marker>
          </defs>

          {activeEdges.map((edge) => {
            const p1 = nodePositions.get(edge.from);
            const p2 = nodePositions.get(edge.to);
            if (!p1 || !p2) return null;

            const isMyOutgoing = edge.from === currentUserId;
            const isMyIncoming = edge.to === currentUserId;
            const isHighlighted =
              !selectedUserId ||
              edge.from === selectedUserId ||
              edge.to === selectedUserId;

            const mx = (p1.x + p2.x) / 2 - (p2.y - p1.y) * 0.12;
            const my = (p1.y + p2.y) / 2 + (p2.x - p1.x) * 0.12;
            const strokeWidth = 1.6 + (edge.amountCents / maxAmount) * 2.8;

            const strokeColor = isMyOutgoing
              ? "#dc2626"
              : isMyIncoming
                ? "#15803d"
                : "#737373";
            const markerId = isMyOutgoing
              ? "url(#arrow-red)"
              : isMyIncoming
                ? "url(#arrow-green)"
                : "url(#arrow-muted)";

            return (
              <g
                key={`${edge.from}-${edge.to}`}
                onClick={() => setActiveBranch(edge)}
                className="cursor-pointer"
                style={{ opacity: isHighlighted ? 1 : 0.2 }}
              >
                <path
                  d={`M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  markerEnd={markerId}
                />
                <rect
                  x={mx - 27}
                  y={my - 9}
                  width="54"
                  height="18"
                  rx="2"
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth="1"
                />
                <text
                  x={mx}
                  y={my + 3}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  fill={strokeColor}
                >
                  {formatBnd(edge.amountCents).replace("BND ", "")}
                </text>
              </g>
            );
          })}

          {members.map((member) => {
            const pos = nodePositions.get(member.userId);
            if (!pos) return null;
            const isSelected = selectedUserId === member.userId;
            const isMe = member.userId === currentUserId;

            return (
              <g
                key={member.userId}
                onClick={() =>
                  setSelectedUserId(isSelected ? null : member.userId)
                }
                className="cursor-pointer"
              >
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={isSelected ? 22 : 19}
                  fill={member.avatarColor || "#15803d"}
                  stroke={isSelected ? "#111827" : "#ffffff"}
                  strokeWidth={isSelected ? 3 : 2}
                />
                <text
                  x={pos.x}
                  y={pos.y + 4}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="#ffffff"
                >
                  {member.name.slice(0, 1).toUpperCase()}
                </text>
                <text
                  x={pos.x}
                  y={pos.y + 32}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight={isMe ? "800" : "600"}
                  fill="#171717"
                >
                  {isMe ? `${member.name} (You)` : member.name}
                </text>
              </g>
            );
          })}
        </svg>

        {activeEdges.length === 0 && (
          <div className="absolute inset-0 grid place-items-center bg-white/80 text-xs font-semibold text-muted">
            No active debt branches for this filter.
          </div>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-4 bg-red-600" /> You owe
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-4 bg-green-700" /> Owed to you
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-4 bg-neutral-500" /> Between others
        </span>
      </div>

      {doneMessage && (
        <p className="mt-3 bg-green-50 px-3 py-2 text-xs font-bold text-green-800">
          {doneMessage}
        </p>
      )}

      {activeBranch && (
        <div className="mt-3 border border-green-700 bg-green-50/50 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-neutral-900">
                {activeBranch.fromName} → {activeBranch.toName}
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-green-800">
                {formatBnd(activeBranch.amountCents)}
              </p>
              {profiles[activeBranch.to]?.tarusProxy && (
                <p className="mt-0.5 text-[11px] text-muted">
                  {RAIL_LABELS[profiles[activeBranch.to]!.preferredRail]}:{" "}
                  <span className="font-bold text-neutral-800">
                    {profiles[activeBranch.to]!.tarusProxy}
                  </span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveBranch(null)}
              className="p-1 text-muted hover:text-black"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {activeBranch.from === currentUserId && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleQuickSettle(activeBranch)}
              className="btn-primary mt-3 w-full text-xs"
            >
              <UserCheck className="mr-1.5 inline h-3.5 w-3.5" />
              {submitting
                ? "Recording..."
                : `Mark ${formatBnd(activeBranch.amountCents)} as paid`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
