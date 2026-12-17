import Arcade from "./ArcadeGame";
import type { MiniGameProps } from "./registry";
export default function Game(props: MiniGameProps) {
  return <Arcade {...props} mode="shooter" />;
}
