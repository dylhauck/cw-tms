"use client";

import { useId, useRef, useState } from "react";
import { MapPin, X } from "lucide-react";

export default function SavedLocationMap({ title, address, mapAddress, compact=false }: {
  title: string; address: string; mapAddress: string; compact?:boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const mapUrl = "https://maps.google.com/maps?q=" + encodeURIComponent(mapAddress) + "&output=embed";

  function showMap() {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    setOpen(true);
  }

  return <>
    <button type="button" onClick={showMap} aria-haspopup="dialog"
      className={compact?"cw-text-link cw-stop-map":"inline-flex items-center gap-2 rounded-lg border border-[#D8DCD8] bg-white px-4 py-2 text-sm font-bold text-[#0F6B31] transition hover:bg-[#EEF7F1]"}>
      {compact?"View map":<><MapPin size={16} aria-hidden="true"/> Map View</>}
    </button>
    <dialog ref={dialog} aria-labelledby={headingId} onClose={()=>setOpen(false)}
      onClick={event=>{if(event.target===event.currentTarget)dialog.current?.close();}}
      className="fixed inset-0 m-auto max-h-[90vh] w-[92vw] max-w-3xl overflow-y-auto rounded-xl border border-[#D8DCD8] bg-white p-0 text-[#29333c] shadow-xl backdrop:bg-black/40">
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id={headingId} className="flex items-center gap-2 text-lg font-bold"><MapPin size={20} className="shrink-0 text-[#0F6B31]"/> {title} — Map View</h2>
            <p className="mt-2 break-words text-sm text-[#5F6B66]">{address}</p>
          </div>
          <button type="button" onClick={()=>dialog.current?.close()} aria-label="Close map"
            className="rounded-lg border border-[#D8DCD8] p-2 text-[#29333c] hover:bg-[#EEF7F1]"><X size={18}/></button>
        </div>
        <div className="mt-4 overflow-hidden rounded-xl border border-[#D8DCD8] bg-white">
          {open && <iframe title={title + " location map"} src={mapUrl}
            className="block h-[55vh] min-h-[240px] w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />}
        </div>
      </div>
    </dialog>
  </>;
}
