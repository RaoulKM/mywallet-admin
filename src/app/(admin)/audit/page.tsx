"use client";

import { LoadError, Mono, Title } from "@/components/common";
import { DataTable, Json, Pager, type Column } from "@/components/table";
import { useI18n } from "@/i18n/I18nProvider";
import { dateTime } from "@/lib/format";
import type { AuditRow } from "@/lib/types";
import { usePaged } from "@/lib/usePaged";

export default function AuditPage() {
  const { t, locale } = useI18n();
  const list = usePaged<AuditRow>("/admin/audit", {});

  const columns: Column<AuditRow>[] = [
    { key: "date", label: t("common.date"), render: (a) => <span className="whitespace-nowrap text-muted">{dateTime(a.created_at, locale)}</span> },
    { key: "admin", label: t("audit.admin"), render: (a) => <span className="font-semibold">{a.admin?.name ?? "—"}</span> },
    { key: "action", label: t("audit.action"), render: (a) => <Mono>{a.action}</Mono> },
    { key: "target", label: t("audit.target"), render: (a) => (a.target_type ? <Mono>{`${a.target_type} #${a.target_id}`}</Mono> : "—") },
    { key: "data", label: t("audit.data"), className: "max-w-[360px]", render: (a) => (a.data ? <Json value={a.data} /> : "—") },
    { key: "ip", label: t("audit.ip"), render: (a) => <Mono>{a.ip_address ?? "—"}</Mono> },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Title title={t("audit.title")} subtitle={t("audit.subtitle")} />
      {list.error && !list.data ? (
        <LoadError error={list.error} onRetry={list.reload} />
      ) : (
        <>
          <DataTable columns={columns} rows={list.rows} rowKey={(a) => a.id} loading={list.loading} />
          <Pager page={list.page} last={list.last} total={list.total} onPage={list.load} />
        </>
      )}
    </div>
  );
}
