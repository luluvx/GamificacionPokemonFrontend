import { getTypeColor } from "../services/typeService";

interface TypeBadgeProps {
  type: string | { id: number; name: string };
}

export function TypeBadge({ type }: TypeBadgeProps) {
  const typeName = typeof type === "string" ? type : type?.name || "";
  const color = getTypeColor(typeName);
  return (
    <span
      className="px-3 py-1 rounded-full text-white text-xs font-bold uppercase shadow-inner"
      style={{ backgroundColor: color }}
    >
      {typeName}
    </span>
  );
}
