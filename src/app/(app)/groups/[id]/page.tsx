import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  Handshake,
  Receipt,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { Avatar, AvatarStack } from "@/components/Avatar";
import { AddExpenseButton } from "@/components/AddExpenseButton";
import { CreatePoolButton } from "@/components/CreatePoolButton";
import { CreateRecurringBillButton } from "@/components/CreateRecurringBillButton";
import { CreateRepaymentButton } from "@/components/CreateRepaymentButton";
import { ExpenseConfirmButtons } from "@/components/ExpenseConfirmButtons";
import { GroupSettingsCard } from "@/components/GroupSettingsCard";
import {
  CancelInviteButton,
  InviteMembersButton,
} from "@/components/InviteMembersButton";
import { PledgeButton } from "@/components/PledgeButton";
import { RecurringBillToggle } from "@/components/RecurringBillToggle";
import { RepaymentCard } from "@/components/RepaymentCard";
import { ShareWhatsAppButton } from "@/components/ShareWhatsAppButton";
import {
  formatBnd,
  formatOriginal,
  formatPosition,
  pct,
} from "@/lib/currency";
import { daysUntil, formatDate, formatShortDate, relativeTime } from "@/lib/dates";
import {
  categoryFor,
  KIND_LABELS,
  RAIL_LABELS,
  SPLIT_RULE_LABELS,
} from "@/lib/display";
import { confirmationProgress } from "@/lib/confirmation";
import { getConnectedUsers } from "@/lib/collab";
import { getGroup, getGroupLedger } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";
import { buildShareSummary } from "@/lib/wa";
import type { ExpenseWithSplits } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const group = getGroup(id);
  return { title: group?.name ?? "Group" };
}

function ExpenseRow({
  expense,
  currentUserId,
}: {
  expense: ExpenseWithSplits;
  currentUserId: string;
}) {
  const category = categoryFor(expense.category);
  const mySplit = expense.splits.find((split) => split.userId === currentUserId);
  const myConfirmation = expense.confirmations.find(
    (confirmation) => confirmation.userId === currentUserId,
  );
  const progress = confirmationProgress(
    expense.confirmations.map((confirmation) => confirmation.status),
  );
  const waitingOnMe = expense.status === "pending" && myConfirmation?.status === "pending";
  const iWroteIt = expense.createdBy === currentUserId;

  return (
    <details className="group card-flat overflow-hidden transition">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-3.5 sm:p-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-bold sm:text-[15px]">
              {expense.title}
            </span>
            {expense.receiptData && (
              <Receipt className="h-3.5 w-3.5 shrink-0 text-green-600" />
            )}
            {expense.status === "pending" && (
              <span
                className={`pill shrink-0 ${
                  waitingOnMe ? "bg-red-50 text-red-600" : "bg-neutral-300/60 text-black/80"
                }`}
              >
                <Clock className="h-3 w-3" />
                {waitingOnMe
                  ? "needs you"
                  : `${progress.confirmed}/${progress.total} yes`}
              </span>
            )}
            {expense.status === "rejected" && (
              <span className="pill shrink-0 bg-red-50 text-red-600">rejected</span>
            )}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
            <span>Paid by {expense.paidBy === currentUserId ? "you" : expense.payerName}</span>
            <span className="opacity-40">·</span>
            <span>{formatShortDate(expense.spentAt)}</span>
            <span className="opacity-40">·</span>
            <span>{category.label}</span>
            <span className="opacity-40">·</span>
            <span>{SPLIT_RULE_LABELS[expense.splitRule]}</span>
          </span>
        </span>
        <span className="text-right">
          <span className="block text-sm font-bold tabular-nums sm:text-base">
            {formatBnd(expense.amountBndCents)}
          </span>
          {mySplit && (
            <span className="block text-[11px] font-semibold text-muted">
              your share {formatBnd(mySplit.amountBndCents)}
            </span>
          )}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted transition group-open:rotate-180" />
      </summary>

      <div className="border-t border-line/80 bg-white/40 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-none bg-white p-3">
            <p className="stat-label">Paid by</p>
            <div className="mt-1.5 flex items-center gap-2">
              <Avatar name={expense.payerName} color={expense.payerColor} size="xs" />
              <span className="text-sm font-bold">{expense.payerName}</span>
            </div>
          </div>
          <div className="rounded-none bg-white p-3">
            <p className="stat-label">Original entry</p>
            <p className="mt-1 text-sm font-bold">
              {expense.currency === "BND"
                ? formatBnd(expense.amountBndCents)
                : `${formatOriginal(expense.amountCents, expense.currency)} @ ${expense.fxRateToBnd}`}
            </p>
            <p className="text-[11px] text-muted">
              {formatDate(expense.spentAt)}
            </p>
          </div>
        </div>

        <p className="stat-label mt-4">Split</p>
        <div className="mt-1.5 divide-soft rounded-none border border-line bg-white">
          {expense.splits.map((split) => (
            <div
              key={split.id}
              className="flex items-center gap-2.5 px-3 py-2.5"
            >
              <Avatar name={split.userName} color={split.userColor} size="xs" />
              <span className="flex-1 text-sm font-semibold">
                {split.userName}
                {split.userId === currentUserId && (
                  <span className="ml-1 text-xs font-normal text-muted">you</span>
                )}
              </span>
              {split.percent != null && (
                <span className="chip">{split.percent}%</span>
              )}
              {split.shareUnits != null && (
                <span className="chip">{split.shareUnits} shares</span>
              )}
              <span className="text-sm font-bold tabular-nums">
                {formatBnd(split.amountBndCents)}
              </span>
            </div>
          ))}
        </div>

        {expense.status !== "confirmed" && (
          <div className="mt-4 rounded-none border border-neutral-300/60 bg-neutral-100/40 p-3">
            <p className="stat-label">
              {expense.status === "pending"
                ? "Not on the ledger until everyone confirms"
                : "Rejected — not in anyone's balance"}
            </p>
            <p className="mt-1 text-xs text-muted">
              Added by {iWroteIt ? "you" : (expense.creatorName ?? "someone")}
              {expense.createdBy === expense.paidBy ? "" : ` for ${expense.payerName}`}.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {expense.confirmations.map((confirmation) => (
                <span
                  key={confirmation.userId}
                  className={`chip ${
                    confirmation.status === "confirmed"
                      ? "chip-active"
                      : confirmation.status === "rejected"
                        ? "border-red-600/40 text-red-600"
                        : ""
                  }`}
                >
                  {confirmation.status === "confirmed"
                    ? "✓"
                    : confirmation.status === "rejected"
                      ? "✕"
                      : "…"}{" "}
                  {confirmation.userId === currentUserId ? "You" : confirmation.userName}
                </span>
              ))}
            </div>
            {(waitingOnMe || iWroteIt) && (
              <div className="mt-3">
                <ExpenseConfirmButtons
                  expenseId={expense.id}
                  mode={waitingOnMe ? "answer" : "withdraw"}
                  compact
                />
              </div>
            )}
          </div>
        )}

        {expense.items.length > 0 && (
          <>
            <p className="stat-label mt-4">Items</p>
            <div className="mt-1.5 divide-soft rounded-none border border-line bg-white">
              {expense.items.map((item, index) => (
                <div
                  key={`${item.name}-${index}`}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                >
                  <span className="text-muted">{item.name}</span>
                  <span className="font-semibold tabular-nums">
                    {formatOriginal(item.amountCents, expense.currency)}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        {expense.notes && (
          <p className="mt-3 rounded-none bg-neutral-100/60 px-3 py-2.5 text-xs leading-relaxed text-black/75">
            {expense.notes}
          </p>
        )}

        {expense.receiptData && (
          <a
            href={expense.receiptData}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-green-700"
          >
            <Receipt className="h-3.5 w-3.5" /> View receipt photo
          </a>
        )}
      </div>
    </details>
  );
}

export default async function GroupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const ledger = getGroupLedger(id);
  if (!ledger) notFound();
  if (!ledger.members.some((member) => member.userId === user.id)) notFound();

  const myBalance =
    ledger.balances.find((balance) => balance.userId === user.id)?.amountCents ??
    0;
  const pending = ledger.settlements.filter(
    (settlement) => settlement.status === "pending",
  );
  const pendingForMe = pending.filter(
    (settlement) => settlement.toUser === user.id,
  );
  const myTransfers = ledger.transfers.filter(
    (transfer) => transfer.from === user.id || transfer.to === user.id,
  );
  const shareText = buildShareSummary({
    group: ledger.group,
    members: ledger.members,
    expenses: ledger.expenses,
    balances: ledger.balances,
    transfers: ledger.transfers,
  });
  const myRole = ledger.members.find((member) => member.userId === user.id)?.role;
  const isOwner = myRole === "owner";
  const inGroup = new Set([
    ...ledger.members.map((member) => member.userId),
    ...ledger.invited.map((member) => member.userId),
  ]);
  const inviteCandidates = isOwner
    ? getConnectedUsers(user.id)
        .filter((person) => !inGroup.has(person.id))
        .map((person) => ({
          id: person.id,
          name: person.name,
          username: person.username,
          avatarColor: person.avatarColor,
        }))
    : [];
  const waitingOnMeCount = ledger.pendingExpenses.filter((expense) =>
    expense.confirmations.some(
      (c) => c.userId === user.id && c.status === "pending",
    ),
  ).length;
    const isPoolFocus =
    ledger.group.kind === "gift" ||
    (ledger.pools.length > 0 &&
      ledger.expenses.length === 0 &&
      ledger.repayments.length === 0);

  const poolsSection = (
    <section className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="section-title flex items-center gap-2">
            <Target className="h-4 w-4 text-green-700" /> Money pools
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Open contributions, capped at the goal — no cash held here
          </p>
        </div>
        <CreatePoolButton groupId={ledger.group.id} />
      </div>

      <div className="mt-4 space-y-4">
        {ledger.pools.map((pool) => {
          const progress = pct(pool.pledgedCents, pool.goalBndCents);
          const myContributions = pool.pledges.filter(
            (pledge) => pledge.userId === user.id,
          );
          const myContributedCents = myContributions.reduce(
            (sum, pledge) => sum + pledge.amountBndCents,
            0,
          );
          return (
            <div
              key={pool.id}
              className="rounded-none border border-line bg-white p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">{pool.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    by {pool.createdByName}
                    {pool.deadline ? ` · ${daysUntil(pool.deadline)}` : ""}
                  </p>
                </div>
                <span
                  className={`pill ${
                    pool.fulfilled
                      ? "bg-green-100 text-green-800"
                      : "bg-neutral-100 text-black/75"
                  }`}
                >
                  {pool.fulfilled ? "Fulfilled" : `${Math.round(progress)}%`}
                </span>
              </div>

              <div className="mt-3 h-2.5 overflow-hidden rounded-none bg-neutral-200">
                <div
                  className="h-full rounded-none bg-green-600"
                  style={{ width: `${Math.min(100, progress)}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold">
                <span className="tabular-nums text-green-800">
                  {formatBnd(pool.pledgedCents)} contributed
                </span>
                <span className="tabular-nums text-muted">
                  of {formatBnd(pool.goalBndCents)}
                </span>
              </div>

              {!pool.fulfilled && (
                <p className="mt-1 text-[11px] text-muted">
                  {formatBnd(pool.remainingCents)} left to reach the cap.
                </p>
              )}

              {pool.receivedCents > 0 && (
                <p className="mt-1 text-[11px] text-muted">
                  {formatBnd(pool.receivedCents)} already handed over offline
                </p>
              )}

              {pool.note && (
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  {pool.note}
                </p>
              )}

              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <AvatarStack
                    members={Array.from(
                      new Map(
                        pool.pledges.map((pledge) => [
                          pledge.userId,
                          {
                            userId: pledge.userId,
                            name: pledge.userName,
                            avatarColor: pledge.userColor,
                          },
                        ]),
                      ).values(),
                    )}
                    max={4}
                  />
                  <span className="text-[11px] font-semibold text-muted">
                    {pool.contributorCount} contributor
                    {pool.contributorCount === 1 ? "" : "s"}
                  </span>
                </div>
                <PledgeButton
                  poolId={pool.id}
                  poolTitle={pool.title}
                  remainingCents={pool.remainingCents}
                  fulfilled={pool.fulfilled}
                  myContributedCents={myContributedCents}
                />
              </div>

              {pool.pledges.length > 0 && (
                <div className="mt-2 space-y-1">
                  {pool.pledges.slice(0, 4).map((pledge) => (
                    <p
                      key={pledge.id}
                      className="flex items-center justify-between rounded-none bg-white/60 px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="font-semibold">
                        {pledge.userId === user.id ? "You" : pledge.userName}
                        <span className="ml-1 font-normal text-muted">
                          {pledge.status === "received"
                            ? "· handed over"
                            : "· pledged"}
                        </span>
                      </span>
                      <span className="font-bold tabular-nums text-green-800">
                        {formatBnd(pledge.amountBndCents)}
                      </span>
                    </p>
                  ))}
                  {pool.pledges.length > 4 && (
                    <p className="px-1 text-[10px] text-muted">
                      +{pool.pledges.length - 4} more contributions
                    </p>
                  )}
                </div>
              )}

              {myContributedCents > 0 && (
                <p className="mt-2 rounded-none bg-green-50 px-2.5 py-1.5 text-[11px] font-semibold text-green-800">
                  You have contributed {formatBnd(myContributedCents)} in total.
                </p>
              )}
            </div>
          );
        })}
        {ledger.pools.length === 0 && (
          <div className="rounded-none border border-dashed border-line px-4 py-5 text-center">
            <p className="text-xs text-muted">
              Pool a gift, a photo book, or a shared deposit without moving
              money into Vantage.
            </p>
          </div>
        )}
      </div>
    </section>
  );

  const expensesSection = (
    <section>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="section-title flex items-center gap-2">
            <Receipt className="h-4 w-4 text-green-700" /> Expenses
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            {ledger.expenses.length} entr
            {ledger.expenses.length === 1 ? "y" : "ies"}
            {ledger.expenses.length > 0 ? " · tap to expand" : ""}
          </p>
        </div>
        <AddExpenseButton
          groupId={ledger.group.id}
          currentUserId={user.id}
          requireConfirmation={Boolean(ledger.group.requireConfirmation)}
          members={ledger.members.map((member) => ({
            userId: member.userId,
            name: member.name,
            username: member.username,
            avatarColor: member.avatarColor,
          }))}
        />
      </div>

      {ledger.expenses.length > 0 && (
        <div className="space-y-2.5">
          {ledger.expenses.map((expense) => (
            <ExpenseRow
              key={expense.id}
              expense={expense}
              currentUserId={user.id}
            />
          ))}
        </div>
      )}
    </section>
  );
    return (
    <div className="space-y-4">
      <Link
        href="/groups"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-muted transition hover:text-green-800"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All groups
      </Link>

      <header className="card p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold">{ledger.group.name}</h1>
              <span className="pill bg-green-50 text-green-800">
                {KIND_LABELS[ledger.group.kind]}
              </span>
            </div>
            {ledger.group.description && (
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
                {ledger.group.description}
              </p>
            )}
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <AvatarStack members={ledger.members} />
              <span className="text-xs font-semibold text-muted">
                {ledger.members.length} members · started{" "}
                {relativeTime(ledger.group.createdAt)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isPoolFocus && (
              <AddExpenseButton
                groupId={ledger.group.id}
                currentUserId={user.id}
                requireConfirmation={Boolean(ledger.group.requireConfirmation)}
                members={ledger.members.map((member) => ({
                  userId: member.userId,
                  name: member.name,
                  username: member.username,
                  avatarColor: member.avatarColor,
                }))}
              />
            )}
            <Link
              href={`/groups/${ledger.group.id}/settle`}
              className="btn-secondary"
            >
              <Handshake className="h-4 w-4" /> Settle up
            </Link>
            <ShareWhatsAppButton text={shareText} compact label="Share" />
          </div>
        </div>
      </header>

      {!isPoolFocus && (
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="stat">
            <p className="stat-label">Total logged</p>
            <p className="stat-value">{formatBnd(ledger.totalCents)}</p>
          </div>
          <div className="stat">
            <p className="stat-label">Your position</p>
            <p
              className={`stat-value ${
                myBalance > 0
                  ? "text-green-700"
                  : myBalance < 0
                    ? "text-red-600"
                    : ""
              }`}
            >
              {myBalance === 0 ? "Square" : formatPosition(myBalance)}
            </p>
          </div>
          <div className="stat">
            <p className="stat-label">Settle with</p>
            <p className="stat-value">{ledger.transfers.length} transfers</p>
          </div>
          <div className="stat">
            <p className="stat-label">Pools</p>
            <p className="stat-value">{ledger.pools.length}</p>
          </div>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 space-y-5">
          {isPoolFocus && poolsSection}

          {(ledger.pendingExpenses.length > 0 ||
            ledger.rejectedExpenses.length > 0) && (
            <section className="rounded-none border border-neutral-300/60 bg-neutral-100/30 p-4 sm:p-5">
              <h2 className="section-title flex items-center gap-2">
                <Clock className="h-4 w-4 text-neutral-500" /> Waiting for
                confirmation
              </h2>
              <p className="mt-1 text-xs text-muted">
                {waitingOnMeCount > 0
                  ? `${waitingOnMeCount} need${waitingOnMeCount === 1 ? "s" : ""} your yes. `
                  : ""}
                These are not in anyone&apos;s balance until everyone they touch
                has confirmed.
              </p>
              <div className="mt-3 space-y-2.5">
                {[...ledger.pendingExpenses, ...ledger.rejectedExpenses].map(
                  (expense) => (
                    <ExpenseRow
                      key={expense.id}
                      expense={expense}
                      currentUserId={user.id}
                    />
                  ),
                )}
              </div>
            </section>
          )}

          {ledger.transfers.length > 0 || pending.length > 0 ? (
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line/80 px-5 py-4">
                <div>
                  <h2 className="section-title flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-green-700" /> Settle up
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    {ledger.transfers.length} direct transfer
                    {ledger.transfers.length === 1 ? "" : "s"} nets every pair
                  </p>
                </div>
                <Link
                  href={`/groups/${ledger.group.id}/settle`}
                  className="btn-ghost text-xs"
                >
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {ledger.transfers.length > 0 && (
                <div className="divide-soft">
                  {ledger.transfers.slice(0, 4).map((transfer) => {
                    const isMine =
                      transfer.from === user.id || transfer.to === user.id;
                    return (
                      <div
                        key={`${transfer.from}-${transfer.to}`}
                        className={`flex items-center gap-3 px-5 py-3 ${isMine ? "bg-green-50/40" : ""}`}
                      >
                        <Avatar
                          name={transfer.fromName}
                          color={transfer.fromColor}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">
                            {transfer.fromName}
                            <span className="mx-1.5 text-muted">→</span>
                            {transfer.toName}
                          </p>
                          <p className="text-[11px] text-muted">
                            {transfer.from === user.id
                              ? "you pay"
                              : transfer.to === user.id
                                ? "you receive"
                                : "between members"}
                          </p>
                        </div>
                        <span className="text-sm font-bold tabular-nums">
                          {formatBnd(transfer.amountCents)}
                        </span>
                        {isMine && (
                          <Link
                            href={`/groups/${ledger.group.id}/settle`}
                            className="btn-ghost hidden text-[11px] sm:inline-flex"
                          >
                            {transfer.from === user.id ? "Pay" : "Collect"}
                          </Link>
                        )}
                      </div>
                    );
                  })}
                  {ledger.transfers.length > 4 && (
                    <p className="px-5 py-3 text-xs font-semibold text-muted">
                      +{ledger.transfers.length - 4} more on the settle-up page
                    </p>
                  )}
                </div>
              )}

              {myTransfers.length > 0 && (
                <div className="border-t border-line/80 bg-white px-5 py-3">
                  <p className="text-xs font-semibold text-muted">
                    For you:{" "}
                    {myTransfers
                      .map((transfer) =>
                        transfer.from === user.id
                          ? `pay ${transfer.toName} ${formatBnd(transfer.amountCents)}`
                          : `collect ${formatBnd(transfer.amountCents)} from ${transfer.fromName}`,
                      )
                      .join(" · ")}
                  </p>
                </div>
              )}

              {pending.length > 0 && (
                <div className="border-t border-neutral-300/50 bg-neutral-100/50 px-5 py-3">
                  <p className="text-xs font-semibold text-black/75">
                    ⏳ {pending.length} payment
                    {pending.length === 1 ? "" : "s"} awaiting confirmation
                    {pendingForMe.length > 0 && (
                      <Link
                        href={`/groups/${ledger.group.id}/settle`}
                        className="ml-1 font-bold text-green-800 underline underline-offset-2"
                      >
                        Confirm {pendingForMe.length === 1 ? "it" : "them"}
                      </Link>
                    )}
                  </p>
                </div>
              )}
            </section>
          ) : (
            <div className="card flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-green-700" />
                <p className="text-xs font-semibold">
                  Everyone is square · {formatBnd(ledger.totalCents)} logged
                </p>
              </div>
              <Link
                href={`/groups/${ledger.group.id}/settle`}
                className="text-xs font-bold text-green-700"
              >
                Details
              </Link>
            </div>
      )}
{!isPoolFocus && expensesSection}
                    {ledger.repayments.length > 0 ? (
            <section>
              <div className="mb-3 flex items-end justify-between gap-3">
                <div>
                  <h2 className="section-title flex items-center gap-2">
                    <Handshake className="h-4 w-4 text-green-700" /> Repayments
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Open contributions or an equal split, capped at the target
                  </p>
                </div>
                <CreateRepaymentButton
                  groupId={ledger.group.id}
                  members={ledger.members.map((member) => ({
                    userId: member.userId,
                    name: member.name,
                    avatarColor: member.avatarColor,
                  }))}
                />
              </div>

              <div className="space-y-2.5">
                {ledger.repayments.map((repayment) => (
                  <RepaymentCard
                    key={repayment.id}
                    repayment={repayment}
                    currentUserId={user.id}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <div className="min-w-0 space-y-4">
          {!isPoolFocus && poolsSection}

          {isPoolFocus && <div className="card p-4">{expensesSection}</div>}

          {ledger.repayments.length === 0 && (
            <div className="card flex items-center justify-between gap-3 p-4">
              <div>
                <h2 className="text-sm font-bold">Repayments</h2>
                <p className="text-[11px] text-muted">
                  Collect toward a single target
                </p>
              </div>
              <CreateRepaymentButton
                groupId={ledger.group.id}
                members={ledger.members.map((member) => ({
                  userId: member.userId,
                  name: member.name,
                  avatarColor: member.avatarColor,
                }))}
              />
            </div>
          )}

          {ledger.recurringBills.length > 0 ? (
            <section className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="section-title flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-green-700" /> Monthly
                    bills
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Auto-posted from database dates
                  </p>
                </div>
                <CreateRecurringBillButton
                  groupId={ledger.group.id}
                  currentUserId={user.id}
                  members={ledger.members.map((member) => ({
                    userId: member.userId,
                    name: member.name,
                    avatarColor: member.avatarColor,
                  }))}
                />
              </div>

              <div className="mt-4 space-y-2">
                {ledger.recurringBills.map((bill) => (
                  <div
                    key={bill.id}
                    className="flex items-center gap-2 rounded-none border border-line bg-white p-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">
                        {bill.title}
                        {!bill.active && (
                          <span className="ml-1.5 pill bg-white text-muted">
                            Paused
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {formatBnd(bill.amountBndCents)} · day {bill.dayOfMonth}{" "}
                        ·{" "}
                        {bill.active
                          ? `next ${formatDate(bill.nextRunAt)}`
                          : "not posting"}
                      </p>
                    </div>
                    <RecurringBillToggle
                      billId={bill.id}
                      active={bill.active === 1}
                      canManage={bill.createdBy === user.id}
                    />
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <div className="card flex items-center justify-between gap-3 p-4">
              <div>
                <h2 className="text-sm font-bold">Monthly bills</h2>
                <p className="text-[11px] text-muted">
                  Auto-post recurring bills
                </p>
              </div>
              <CreateRecurringBillButton
                groupId={ledger.group.id}
                currentUserId={user.id}
                members={ledger.members.map((member) => ({
                  userId: member.userId,
                  name: member.name,
                  avatarColor: member.avatarColor,
                }))}
              />
            </div>
          )}

          {ledger.settlements.length > 0 && (
            <section className="card p-5">
              <h2 className="section-title flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-green-700" /> Recent
                payments
              </h2>
              <div className="mt-3">
                {ledger.settlements.slice(0, 5).map((settlement) => (
                  <div
                    key={settlement.id}
                    className="flex items-center gap-2.5 border-b border-line/70 py-2.5 last:border-0"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">
                        {settlement.fromName} → {settlement.toName}
                      </p>
                      <p className="text-[11px] text-muted">
                        {formatDate(settlement.createdAt)} ·{" "}
                        {RAIL_LABELS[settlement.rail]}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold tabular-nums">
                        {formatBnd(settlement.amountBndCents)}
                      </p>
                      <p
                        className={`text-[10px] font-bold ${
                          settlement.status === "completed"
                            ? "text-green-700"
                            : settlement.status === "pending"
                              ? "text-neutral-500"
                              : "text-red-600"
                        }`}
                      >
                        {settlement.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <details className="card p-4">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-bold [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2">
                <UsersRound className="h-4 w-4 text-green-700" /> Members &
                settings ({ledger.members.length})
              </span>
              <ChevronDown className="h-4 w-4 text-muted" />
            </summary>

            <div className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <p className="stat-label">Members</p>
                  {isOwner && (
                    <InviteMembersButton
                      groupId={ledger.group.id}
                      candidates={inviteCandidates}
                    />
                  )}
                </div>
                <div className="mt-2 divide-soft">
                  {ledger.members.map((member) => {
                    const balance =
                      ledger.balances.find(
                        (entry) => entry.userId === member.userId,
                      )?.amountCents ?? 0;
                    return (
                      <div
                        key={member.userId}
                        className="flex items-center gap-2.5 py-2.5"
                      >
                        <Avatar
                          name={member.name}
                          color={member.avatarColor}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">
                            {member.name}
                            {member.userId === user.id && (
                              <span className="ml-1 text-xs font-normal text-muted">
                                you
                              </span>
                            )}
                          </p>
                          <p className="truncate text-[11px] text-muted">
                            @{member.username}
                            {member.role === "owner" ? " · owner" : ""}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-bold tabular-nums ${
                            balance > 0
                              ? "text-green-700"
                              : balance < 0
                                ? "text-red-600"
                                : "text-muted"
                          }`}
                        >
                          {balance === 0 ? "square" : formatPosition(balance)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {ledger.invited.length > 0 && (
                  <div className="mt-3 border-t border-line/80 pt-3">
            

AI Mode
All
Images
Videos
News
Maps
Shopping
Books
Flights
Finance
The group page can be significantly shortened by hiding unused features based on the group type, consolidating duplicate status indicators, and moving settings to a secondary tab.
Since this group is tagged as a Gift pool ("Kak Siti's Gift"), displaying every bill-splitting module creates heavy vertical scroll fatigue. Here is how to streamline the layout:
1. Tailor Sections by Group Type
Hide irrelevant modules: A "Gift" group does not need Repayments, Monthly bills, or standard Expenses front and center. Move these behind an "Add other..." menu or hide them unless toggled on in group settings.
Lead with the active module: Because there is an active Money Pool, place the Money pools card directly under the header summary instead of burying it halfway down the scroll.
2. Remove Redundant Status Cards
Merge "Settle up" sections: Currently, "Settle up" appears three separate times—as a top button, a full card saying "No one owes anyone", and a "Recent payments" card with a "Settle-up & payment routing" link at the bottom. Combine these into one compact banner that only expands when balances aren't square.
Eliminate duplicate Pool summaries: The Pool progress card near the bottom repeats the exact "BND 55.00 to go" info already shown inside the Money pools card. Remove the extra progress card.
Trim the 2x2 KPI grid: When Total logged is BND 0.00 and Settle with is 0 transfers, replace the 4-box grid with a single slim status bar (e.g., Position: Square • 1 Active Pool).
3. Move Admin & Member Lists to Tabs
Relocate Members and Confirmation: Move the Members list and the Confirmation toggle into a dedicated Settings or Members sub-tab (or a gear icon in the group header). Users rarely need to view member handles or change group rules on every visit.
Suggested Streamlined Order
Header: Group name, tag, member avatars, and quick action buttons (+ Contribute, Share, Settings ⚙️).
Primary Card: Money Pools (active goal, progress bar, and contributor list).
Secondary Accordion: Expenses & Balances (collapsed into a single slim row reading "Everyone is square • + Add expense").
AI responses may include mistakes. Learn more




The live link is behind a Vercel authentication wall, so I cannot inspect the deployed page or its underlying code directly. However, based on the screenshots from your previous message and the GitHub repository (fushbirger/Vantage-Brunei) shown in your sixth screenshot, here is how you can implement the shortened layout in your Next.js codebase:
1. Conditionally Render by Group Type
Check your group object's category/tag (e.g., group.type === 'gift') to prioritize relevant components and hide unused ones by default:
Show first: Render the <MoneyPools /> component right below the header when group.type === 'gift' or when pools.length > 0 and expenses.length === 0.
Hide empty modules: Wrap <Repayments />, <MonthlyBills />, and <Expenses /> in a collapsible <details> block or a "Show more tools" toggle when they have 0 entries.
2. Remove Duplicate Components
In your groups/[id]/page.tsx (or equivalent route file):
Delete the standalone Pool progress card near the bottom, as <MoneyPools /> already renders the progress bar, target (BND 200.00), and remaining amount (BND 55.00).
Consolidate the Settle-Up UI: Keep the top Settle up button, and only render the full Settle up and Recent payments cards when transfers.length > 0 or payments.length > 0.
3. Move Settings & Members into a Drawer or Tab
Move <MembersList /> and the <ConfirmationToggle /> out of the main scroll flow and into a modal/drawer triggered by a Settings (⚙️) or Members (4) button in the top group card.
If you paste the code for your group page component (e.g., page.tsx), I can rewrite it directly to implement this cleaner layout.
AI responses may include mistakes. Learn more




I can see your repository structure (src/app/(app)/groups/) and data model (groups.kind), though individual sub-files in GitHub aren't indexed for direct browsing.
Based on your exact project architecture from the README.md, you already have a kind field on your groups table (trip, dinner, gift, home, other). You can use group.kind inside src/app/(app)/groups/[id]/page.tsx to drastically cut down the page length without losing any functionality:

1. Reorder & Filter Sections by group.kind
In your group dashboard server component (src/app/(app)/groups/[id]/page.tsx):
When group.kind === 'gift' (or whenever pools.length > 0 && expenses.length === 0):
Render <PoolsSection /> first, directly under the top header card.
Hide <RepaymentsSection /> and <RecurringBillsSection /> unless they already have active rows (repayments.length > 0 or recurringBills.length > 0).
Collapse <ExpensesSection /> into a single-line summary bar (No expenses yet • + Add expense) instead of rendering the full empty-state box.
2. Cut Duplicate UI Elements on the Dashboard
Delete the bottom Pool progress card: Your <PoolsSection /> already renders the progress bar, BND 145.00 contributed of BND 200.00, and BND 55.00 left to reach the cap. Removing the duplicate Pool progress card near the bottom saves ~150px of vertical height immediately.
Condense the 4-box KPI grid (Total logged, Your position, Settle with, Pools): When totalLogged === 0 && transfers.length === 0, replace the 2×2 grid with a single slim status pill row (e.g., Square • 1 active pool), or omit it entirely since the active pool card below already shows the total contributed.
Auto-collapse Settle up and Recent payments: Only render the full Settle up card when transfers.length > 0, and only render Recent payments when settlements.length > 0.
3. Move Members and Confirmation into a Tab or Drawer
Instead of stacking Members and the requireConfirmation owner switch at the bottom of the scroll:
Add a lightweight two-tab switcher at the top of the group dashboard (Overview | Members & Rules (4)), or open them in a client modal/drawer when tapping the 4 members badge in the header.
Because src/app/(app)/groups/[id]/page.tsx is a Next.js Server Component, you can even use URL search params (?tab=overview vs ?tab=members) so tab switching works cleanly without converting the whole page into a client component.

If you paste the contents of src/app/(app)/groups/[id]/page.tsx, I can give you the exact refactored code ready to drop in.
AI responses may include mistakes. Learn more




Yes, you can make the sub-files readable by opening the raw GitHub URLs directly in your browser (or pasting the code/raw links here).
Because GitHub repositories load file trees dynamically via JavaScript, automated web viewers only capture the main repository landing page (README.md) rather than clicking through folders.
Here are the easiest ways to give me access to the specific files:
Share https://githubusercontent.com links: Open the file you want me to read on GitHub, tap the Raw button, and paste that direct URL here (for example: https://githubusercontent.com).
Paste the file contents directly: Copy the code from src/app/(app)/groups/[id]/page.tsx (or any component in src/components/) and paste it into the chat.
Which specific file or component (such as groups/[id]/page.tsx) would you like to inspect or shorten first?
AI responses may include mistakes. Learn more




Tap the src folder in the file list (the fourth item down, right below legacy-prototype), or tap the Go to file button near the top right.
From your current GitHub screen, follow this exact path to open the group dashboard file:
Tap src (next to the blue folder icon).
Tap app.
Tap (app).
Tap groups.
Tap [id] (or whichever group folder is inside groups).
Tap page.tsx.
Once the code loads, tap the Raw button at the top right of the file viewer and copy the URL from your browser's address bar.
(Shortcut: Tapping Go to file near the green <> Code button lets you type groups to jump straight to page.tsx without clicking through every folder.)
Once you open page.tsx and tap Raw, paste the link here so I can read it and shorten the layout for you.
AI responses may include mistakes. Learn more




Note: The file you shared is the SettlePage (src/app/(app)/groups/[id]/settle/page.tsx) rather than the main group dashboard (src/app/(app)/groups/[id]/page.tsx) shown in your initial screenshots. However, SettlePage also has significant vertical bloat—especially when everyone is square or has few transfers—that can be trimmed right away.
Key Cuts to Shorten SettlePage
Hide <DebtWebGraph /> when there are no active transfers: Rendering a visual debt graph when ledger.transfers.length === 0 takes up prime screen space to display an empty state. Only render it when ledger.transfers.length > 0.
Collapse empty Payment history and Payment details:
Only show Payment history when history.length > 0 (or wrap it in a <details> block).
Since SettleDebtCard already displays the creditor's payment details (QR/proxy/Pocket link) on each active transfer, wrap the full member Payment details list in a <details> accordion so it doesn't push Net positions off-screen.
Remove the redundant Last activity card at the bottom: There is already a ← {ledger.group.name} back link at the very top of the page, making the bottom Back to group dashboard card unnecessary.
Simplify the 3-column stat bar when pendingClaims.length === 0: Hide the Awaiting counter unless there are actual pending claims (pendingClaims.length > 0), switching to a cleaner 2-column grid (Your position and Group total).
Refactored SettlePage (Drop-in Replacement)
tsx
  return (
    <div className="space-y-5">
      <Link
        href={`/groups/${ledger.group.id}`}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-muted transition hover:text-green-800"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> {ledger.group.name}
      </Link>

      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold text-green-700">
            {ledger.group.name}
          </p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-semibold">
            <Handshake className="h-7 w-7 text-green-700" /> Settle up
          </h1>
        </div>
        <ShareWhatsAppButton text={shareText} compact label="Share summary" />
      </header>

      <section
        className={`grid gap-2.5 ${
          pendingClaims.length > 0 ? "grid-cols-3" : "grid-cols-2"
        }`}
      >
        <div className="stat">
          <p className="stat-label">Your position</p>
          <p
            className={`stat-value ${
              myBalance > 0
                ? "text-green-700"
                : myBalance < 0
                  ? "text-red-600"
                  : ""
            }`}
          >
            {myBalance === 0 ? "Square" : formatPosition(myBalance)}
          </p>
        </div>
        <div className="stat">
          <p className="stat-label">Group total</p>
          <p className="stat-value">{formatBnd(outstanding)}</p>
        </div>
        {pendingClaims.length > 0 && (
          <div className="stat">
            <p className="stat-label">Awaiting</p>
            <p className="stat-value">{pendingClaims.length}</p>
          </div>
        )}
      </section>

      {ledger.transfers.length > 0 && (
        <DebtWebGraph
          groupId={ledger.group.id}
          groupName={ledger.group.name}
          currentUserId={user.id}
          members={ledger.members.map((m) => ({
            userId: m.userId,
            name: m.name,
            username: m.username,
            avatarColor: m.avatarColor,
            phone: m.phone,
          }))}
          transfers={ledger.transfers.map((t) => ({
            from: t.from,
            to: t.to,
            amountCents: t.amountCents,
            fromName: t.fromName,
            toName: t.toName,
          }))}
          expenses={ledger.expenses.map((e) => ({
            id: e.id,
            title: e.title,
            payerId: e.payerId,
            amountBndCents: e.amountBndCents,
            splits: e.splits.map((s) => ({
              userId: s.userId,
              amountBndCents: s.amountBndCents,
            })),
          }))}
          profiles={profilesRecord}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        <div className="min-w-0 space-y-5">
          {pendingClaims.length > 0 && (
            <section>
              <h2 className="section-title mb-2.5 flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-neutral-500" /> Awaiting
                confirmation
              </h2>
              <div className="space-y-2.5">
                {pendingClaims.map((settlement) => (
                  <SettlementClaimCard
                    key={settlement.id}
                    settlement={settlement}
                    currentUserId={user.id}
                  />
                ))}
              </div>
            </section>
          )}

          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="section-title flex items-center gap-2">
                <Scale className="h-4 w-4 text-green-700" /> Your transfers
              </h2>
              {myTransfers.length > 0 && (
                <span className="chip chip-active">
                  {myTransfers.length} active
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              {myTransfers.map(renderTransferCard)}

              {myTransfers.length === 0 && (
                <div className="card flex items-center gap-3 px-4 py-4">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-green-700" />
                  <p className="text-sm font-semibold">You are square</p>
                </div>
              )}
            </div>

            {otherTransfers.length > 0 && (
              <details className="mt-4 border border-line bg-white p-3.5">
                <summary className="cursor-pointer text-xs font-bold text-muted">
                  Show other group transfers ({otherTransfers.length})
                </summary>
                <div className="mt-3 space-y-2.5">
                  {otherTransfers.map(renderTransferCard)}
                </div>
              </details>
            )}
          </section>

          {history.length > 0 && (
            <section className="card p-5">
              <h2 className="section-title flex items-center gap-2">
                <CircleDollarSign className="h-4 w-4 text-green-700" /> Payment
                history
              </h2>
              <div className="mt-3 divide-soft">
                {history.map((settlement) => (
                  <div key={settlement.id} className="py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        name={settlement.fromName}
                        color={settlement.fromColor}
                        size="xs"
                      />
                      <p className="min-w-0 flex-1 truncate text-xs font-semibold">
                        {settlement.fromName} → {settlement.toName}
                      </p>
                      <span className="text-xs font-bold tabular-nums">
                        {formatBnd(settlement.amountBndCents)}
                      </span>
                      <span
                        className={`pill ${
                          settlement.status === "completed"
                            ? "bg-green-100 text-green-800"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {settlement.status === "completed"
                          ? "Completed"
                          : "Rejected"}
                      </span>
                    </div>
                    <p className="mt-1 pl-9 text-[11px] text-muted">
                      {formatDateTime(settlement.createdAt)} ·{" "}
                      {RAIL_LABELS[settlement.rail]}
                      {settlement.note ? ` · “${settlement.note}”` : ""}
                    </p>
                    {settlement.proofData && (
                      <a
                        href={settlement.proofData}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-9 text-[11px] font-bold text-green-700"
                      >
                        View proof
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          <section className="card p-5">
            <h2 className="section-title">Net positions</h2>
            <div className="mt-3 divide-soft">
              {ledger.balances.map((balance) => (
                <div
                  key={balance.userId}
                  className="flex items-center gap-2.5 py-2.5"
                >
                  <Avatar
                    name={balance.name}
                    color={balance.avatarColor}
                    size="xs"
                  />
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold">
                    {balance.name}
                  </span>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      balance.amountCents > 0
                        ? "text-green-700"
                        : balance.amountCents < 0
                          ? "text-red-600"
                          : "text-muted"
                    }`}
                  >
                    {balance.amountCents === 0
                      ? "square"
                      : formatPosition(balance.amountCents)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <details className="card p-4">
            <summary className="flex cursor-pointer items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-green-700" /> Member payment
                rails ({ledger.members.length})
              </span>
              <Link
                href="/account"
                className="text-[11px] font-bold text-green-700"
              >
                Edit mine
              </Link>
            </summary>
            <div className="mt-3 space-y-2">
              {ledger.members.map((member) => {
                const profile = profileMap.get(member.userId);
                return (
                  <div
                    key={member.userId}
                    className="flex items-center gap-2.5 border border-line bg-white p-2.5"
                  >
                    <Avatar
                      name={member.name}
                      color={member.avatarColor}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">{member.name}</p>
                      <p className="truncate text-[11px] text-muted">
                        {profile
                          ? RAIL_LABELS[profile.preferredRail]
                          : "No rail saved"}
   {profile?.tarusProxy ? ` · ${profile.tarusProxy}` : ""}
{profile?.tarusQrData && (
QR
)}

);
})}
);
