import Image from "next/image";
import mark from "./brand-mark.svg";

export function Brand() {
  return <div className="brand">
    <Image className="brand-mark" src={mark} alt="" unoptimized />
    CareFlow
  </div>;
}
