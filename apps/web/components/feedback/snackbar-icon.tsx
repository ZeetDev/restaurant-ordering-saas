import Image from "next/image";

/** User-selected Fluent Color icons, bundled locally alongside their MIT license. */
export function SnackbarIcon({ name }: { name: string }) {
  return (
    <Image src={`/icons/fluent-color/${name}.svg`} alt="" width={24} height={24} unoptimized />
  );
}
