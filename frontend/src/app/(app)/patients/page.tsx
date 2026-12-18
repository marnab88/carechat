"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { ErrorNote, inputCls, Loading, PageHeader, Panel, useApi } from "@/components/ui";
import type { Paginated, Patient } from "@/lib/types";

export default function PatientsPage() {
  const [search, setSearch] = useState("");
  const { data, error, loading, reload } = useApi<Paginated<Patient>>(`/patients${search ? `?search=${encodeURIComponent(search)}` : ""}`);

  return (
    <>
      <PageHeader title="Patients" subtitle={data ? `${data.total} patients` : undefined} />
      <label className="relative mb-4 block max-w-md">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500" />
        <input className={`${inputCls} pl-10`} placeholder="Search name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>
      {loading && !data ? <Loading /> : error && !data ? <ErrorNote message={error} onRetry={reload} /> : (
        <Panel className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[14px]">
            <thead className="border-b border-ink-100 text-[12px] text-ink-500">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-3 py-3 font-medium">Age / gender</th>
                <th className="px-3 py-3 font-medium">WhatsApp</th>
                <th className="px-3 py-3 font-medium">Visits</th>
                <th className="px-3 py-3 font-medium">Messages</th>
                <th className="px-5 py-3 font-medium">No-shows</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {data?.data.map((p) => (
                <tr key={p.id} className="hover:bg-paper">
                  <td className="px-5 py-3 font-medium">{p.name}</td>
                  <td className="px-3 py-3 text-ink-700">{p.age ?? "—"}{p.gender ? ` · ${p.gender}` : ""}</td>
                  <td className="px-3 py-3 tabular text-ink-700">{p.contact?.phone ? `+${p.contact.phone}` : "—"}</td>
                  <td className="px-3 py-3 tabular">{p.visits ?? 0}</td>
                  <td className="px-3 py-3">
                    {p.contact?.opt_in_status === "opted_in" ? <span className="text-[12px] font-medium text-pulse-700">Consent given</span>
                      : p.contact?.opt_in_status === "opted_out" ? <span className="text-[12px] text-coral-600">Opted out</span>
                      : <span className="text-[12px] text-ink-500">Not asked yet</span>}
                  </td>
                  <td className="px-5 py-3 tabular">{p.contact?.no_show_count ?? 0}</td>
                </tr>
              ))}
              {data?.data.length === 0 && <tr><td colSpan={6} className="px-5 py-14 text-center text-ink-500">No patients found.</td></tr>}
            </tbody>
          </table>
        </Panel>
      )}
    </>
  );
}
