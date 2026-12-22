import { useId } from "react";

export default function CarrierNameField({ name, options = [] }: { name?: string | null; options?: string[] }) {
  const listId = useId();
  return <label>Carrier
    <input name="carrierName" maxLength={150} defaultValue={name || ""} list={listId} autoComplete="off" />
    <datalist id={listId}>{Array.from(new Set(options)).map(value => <option key={value} value={value}/>)}</datalist>
  </label>;
}
