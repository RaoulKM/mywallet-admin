"use client";

import { useState } from "react";
import { LoadError, Mono, SearchInput, Select, Title } from "@/components/common";
import { MoMoOpCard } from "@/components/MoMoOps";
import { DataTable, Drawer, FilterBar, Pager, Section, type Column } from "@/components/table";
import { cx, StatusBadge, Toggle } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { dateTime } from "@/lib/format";
import type { MoMoLog, MoMoOperation } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { useDebounced, usePaged } from "@/lib/usePaged";

export default function MoMoLogPage() {
  const { t, locale } = useI18n();
  const [q, setQ] = useState("");
  const [product, setProduct] = useState("");
  const [errorsOnly, setErrorsOnly] = useState(false);
  const dq = useDebounced(q);
  const list = usePaged<MoMoLog>("/admin/momo/logs", { q: dq, product, errors_only: errorsOnly ? 1 : undefined });
  const [opId, setOpId] = useState<number | null>(null);

  const columns: Column<MoMoLog>[] = [
    { key: "date", label: t("common.date"), render: (l) => <span className="whitespace-nowrap text-muted">{dateTime(l.created_at, locale)}</span> },
    { key: "product", label: t("momo.product"), render: (l) => (l.product === "collection" ? t("momo.collection") : t("momo.disbursement")) },
    {
      key: "call",
      label: t("momo.method"),
      render: (l) => (
        <span className="flex flex-col">
          <span className="font-semibold">
            {l.method} <span className="font-normal text-muted">· {l.direction === "callback" ? t("momo.callback") : t("momo.outbound")}</span>
          </span>
          <Mono>{l.endpoint}</Mono>
        </span>
      ),
    },
    {
      key: "http",
      label: t("momo.httpStatus"),
      render: (l) => (
        <span
          className={cx(
            "rounded-md px-1.5 py-0.5 text-[12.5px] font-bold",
            l.response_status && l.response_status < 400 ? "bg-brand-soft text-brand" : "bg-danger-soft text-danger",
          )}
        >
          {l.response_status ?? "—"}
        </span>
      ),
    },
    {
      key: "duration",
      label: t("momo.duration"),
      align: "right",
      render: (l) => <span className="num text-muted">{l.duration_ms !== null ? `${l.duration_ms} ms` : "—"}</span>,
    },
    {
      key: "op",
      label: t("momo.operation"),
      render: (l) =>
        l.operation ? (
          <span className="flex flex-col items-start gap-1">
            <Mono>{l.operation.external_id}</Mono>
            <StatusBadge status={l.operation.status} />
          </span>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Title title={t("momo.title")} subtitle={t("momo.subtitle")} />
      <FilterBar>
        <SearchInput value={q} onChange={setQ} placeholder={t("momo.searchPlaceholder")} />
        <Select
          label={t("momo.product")}
          value={product}
          onChange={setProduct}
          options={[
            { value: "", label: t("common.all") },
            { value: "collection", label: t("momo.collection") },
            { value: "disbursement", label: t("momo.disbursement") },
          ]}
        />
        <div className="flex h-11 items-center rounded-xl border-[1.5px] border-line bg-white px-3">
          <Toggle checked={errorsOnly} onChange={setErrorsOnly} label={t("momo.errorsOnly")} />
        </div>
      </FilterBar>
      {list.error && !list.data ? (
        <LoadError error={list.error} onRetry={list.reload} />
      ) : (
        <>
          <DataTable columns={columns} rows={list.rows} rowKey={(l) => l.id} onRowClick={(l) => setOpId(l.momo_operation_id)} loading={list.loading} />
          <Pager page={list.page} last={list.last} total={list.total} onPage={list.load} />
        </>
      )}
      {opId !== null && <OperationDrawer id={opId} onClose={() => setOpId(null)} />}
    </div>
  );
}

function OperationDrawer({ id, onClose }: { id: number; onClose: () => void }) {
  const { t } = useI18n();
  const { data, error, reload } = useApi<MoMoOperation>(`/admin/momo/operations/${id}`);
  return (
    <Drawer open onClose={onClose} title={t("momo.operation")}>
      {error && !data ? <LoadError error={error} onRetry={reload} /> : null}
      {!data && !error && <p className="text-muted">{t("common.loading")}</p>}
      {data && (
        <Section title={data.external_id}>
          <MoMoOpCard op={data} defaultOpen />
        </Section>
      )}
    </Drawer>
  );
}
