"use client";

import { useState } from "react";
import { ClinicCalendarClient } from "./ClinicCalendarClient";
import { ReservationsList } from "./ReservationsList";

type WorkingHoursDay = { open: string; close: string };

export function PanelKalendarzClient({
  clinicSlug,
  staffId,
  noOrderDays = [],
  workingHours = null,
}: {
  clinicSlug: string;
  cosmoStaffId?: number | null;
  staffId?: string;
  noOrderDays?: string[];
  workingHours?: WorkingHoursDay[] | null;
}) {
  const [listRefreshKey, setListRefreshKey] = useState(0);
  const staffIdParam = staffId ?? undefined;

  return (
    <>
      <div className="mt-8">
        <ClinicCalendarClient
          clinicSlug={clinicSlug}
          staffIdParam={staffIdParam}
          noOrderDays={noOrderDays}
          workingHours={workingHours}
          onAfterUpdate={() => setListRefreshKey((k) => k + 1)}
        />
      </div>
      <div className="mt-8">
        <ReservationsList
          clinicSlug={clinicSlug}
          staffIdParam={staffIdParam}
          refreshTrigger={listRefreshKey}
        />
      </div>
    </>
  );
}
