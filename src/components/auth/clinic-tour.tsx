"use client";

import { ChevronLeft, ChevronRight, ClipboardList, HeartPulse, Stethoscope, Pill, Receipt, DoorOpen } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const stops = [
  ["Reception", "The front desk checks you in and gives you a queue number.", ClipboardList],
  ["Triage", "A nurse records your vital signs and sets your priority.", HeartPulse],
  ["Consultation", "Your doctor reviews the notes and orders any tests or medicine.", Stethoscope],
  ["Pharmacy", "The pharmacist checks your allergies and fills your prescription.", Pill],
  ["Billing", "The cashier reviews your charges and records your payment.", Receipt],
  ["Discharge", "Your visit closes and you leave with your follow-up plan.", DoorOpen],
] as const;

export function ClinicMap({ stop, onSelect, counts }: {
  stop: number;
  onSelect: (index: number) => void;
  counts?: number[];
}) {
  const map = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof import("./clinic-scene").mountClinic>>(null);
  const initialStop = useRef(stop);

  useEffect(() => {
    const element = map.current!;
    let closed = false;
    import("./clinic-scene").then(({ mountClinic }) => {
      if (!closed) scene.current = mountClinic(element, initialStop.current);
    }).catch(() => {
      // The station buttons also work as a flat directory without WebGL.
      element.classList.remove("has-model");
    });
    return () => {
      closed = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    initialStop.current = stop;
    scene.current?.select(stop);
  }, [stop]);

  return (
      <div ref={map} className="clinic-map">
        <canvas aria-hidden="true" />
        {stops.map(([label, , Icon], index) => (
          <button key={label} className="map-pin" aria-label={counts ? `${label}, ${counts[index]} ${counts[index] === 1 ? "visit" : "visits"}` : `Stop ${index + 1} of 6, ${label}`}
            aria-pressed={stop === index} onClick={() => onSelect(index)}>
            <span>{index + 1}</span><Icon aria-hidden="true" /><b>{label}</b>
            {counts && <strong>{counts[index]}</strong>}
          </button>
        ))}
      </div>
  );
}

export function ClinicTour() {
  const [stop, setStop] = useState(0);
  const select = (index: number) => setStop((index + stops.length) % stops.length);
  return (
    <section className="clinic-tour" aria-label="Follow a sample visit">
      <ClinicMap stop={stop} onSelect={select} />
      <div className="tour-guide">
        <button aria-label="Previous stop" onClick={() => select(stop - 1)}><ChevronLeft size={21} /></button>
        <div aria-live="polite" aria-atomic="true">
          <h2><span className="mono">0{stop + 1} / 06</span>{stops[stop][0]}</h2>
          <p>{stops[stop][1]}</p>
        </div>
        <button aria-label="Next stop" onClick={() => select(stop + 1)}><ChevronRight size={21} /></button>
      </div>
    </section>
  );
}
