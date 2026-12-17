import connector from "@/system/brand-os.connectors.json";

/** VS-CONNECTOR: straight shaft and filled vector head, in canonical CSS pixels. */
export function BrandConnector({ open = false }: { open?: boolean }) {
  if (open) {
    return <svg className="brand-connector" data-connector={connector.id} data-open="true" width="16" height="12" viewBox="0 0 16 12" aria-hidden="true" focusable="false">
      <path d="M0.75 6H14.5M10 1.5L14.5 6L10 10.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>;
  }
  const { stroke, head_len: headLength, head_w: headWidth, min_shaft: shaft, clearance } = connector.px;
  const width = shaft + headLength + clearance * 2;
  const height = headWidth + clearance * 2;
  const start = clearance;
  const join = start + shaft;
  const center = height / 2;
  return <svg className="brand-connector" data-connector={connector.id} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
    <path d={`M${start} ${center}H${join}`} fill="none" stroke="currentColor" strokeWidth={stroke}/>
    <path d={`M${join} ${center - headWidth / 2}L${join + headLength} ${center}L${join} ${center + headWidth / 2}Z`} fill="currentColor"/>
  </svg>;
}
