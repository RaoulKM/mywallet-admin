"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { dateTime, money, n, phone } from "@/lib/format";
import type { MoMoOperation } from "@/lib/types";
import { IconChevron } from "./icons";
import { Json } from "./table";
import { cx, Row, StatusBadge } from "./ui";
import { Mono } from "./common";

/** One MoMo operation with its API calls, expandable. */
export function MoMoOpCard({ op, defaultOpen }: { op: MoMoOperation; defaultOpen?: boolean }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="rounded-2xl border border-line">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[14px] font-semibold">
            {op.product === "collection" ? t("momo.collection") : t("momo.disbursement")} · {op.kind} · {t("momo.attempt")} {op.attempt}
          </span>
          <span className="text-[12px] text-muted">
            {phone(op.msisdn)} · {money(n(op.amount), locale, op.currency)} · {dateTime(op.created_at, locale)}
          </span>
        </span>
        <StatusBadge status={op.status} />
        <IconChevron size={16} className={cx("text-muted transition-transform", open && "rotate-90")} />
      </button>
      {open && (
        <div className="border-t border-line px-4 py-2">
          <Row label={t("momo.referenceId")}>
            <Mono>{op.reference_id}</Mono>
          </Row>
          <Row label={t("momo.externalId")}>
            <Mono>{op.external_id}</Mono>
          </Row>
          {op.financial_transaction_id && (
            <Row label={t("momo.financialId")}>
              <Mono>{op.financial_transaction_id}</Mono>
            </Row>
          )}
          {op.reason && <Row label={t("common.reason")}>{op.reason}</Row>}
          <Row label={t("momo.polls")}>{op.poll_count}</Row>
          {op.logs && op.logs.length > 0 && (
            <div className="flex flex-col gap-3 py-2">
              <span className="text-[12px] font-bold tracking-wide text-muted uppercase">{t("momo.calls")}</span>
              {op.logs.map((l) => (
                <div key={l.id} className="flex flex-col gap-1.5 rounded-xl bg-field p-3">
                  <span className="flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="font-bold">{l.method}</span>
                    <Mono>{l.endpoint}</Mono>
                    <span
                      className={cx(
                        "rounded-md px-1.5 py-0.5 text-[12px] font-bold",
                        l.response_status && l.response_status < 400 ? "bg-brand-soft text-brand" : "bg-danger-soft text-danger",
                      )}
                    >
                      {l.response_status ?? "—"}
                    </span>
                    {l.duration_ms !== null && <span className="text-muted">{l.duration_ms} ms</span>}
                    <span className="text-muted">· {l.direction === "callback" ? t("momo.callback") : t("momo.outbound")}</span>
                  </span>
                  <span className="text-[12px] font-semibold text-muted">{t("momo.request")}</span>
                  <Json value={l.request_body} />
                  <span className="text-[12px] font-semibold text-muted">{t("momo.response")}</span>
                  <Json value={l.response_body} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
