import { useEffect, useRef } from "react";
import { attachPlayerPortrait } from "./player-portraits.js";

export function PlayerPortrait({ player }: { player: { id: string } }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const portrait = attachPlayerPortrait(image.current!);
    portrait.update(player.id);
    return () => portrait.dispose();
  }, [player.id]);
  return <img ref={image} className="roster-portrait" alt="" hidden />;
}
