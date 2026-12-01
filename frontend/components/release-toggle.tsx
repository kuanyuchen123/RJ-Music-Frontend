"use client";

import { useI18n } from "@/components/i18n-provider";
import {
  useAlbumSelection,
  useCatalog,
  type ReleaseView,
} from "@/components/music-provider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

/** Albums | Singles. Hidden when there's only one kind to show. */
export function ReleaseToggle() {
  const { dict } = useI18n();
  const { views } = useCatalog();
  const { view, setView } = useAlbumSelection();
  if (views.albums.length === 0 || views.singles.length === 0) return null;

  return (
    <ToggleGroup
      variant="tab"
      size="touch"
      spacing={1}
      className="release-toggle mx-auto"
      aria-label={dict.music.releaseType}
      value={[view]}
      onValueChange={(value) => {
        // Pressing the current one gives an empty list. Keep it selected.
        const next = value[0] as ReleaseView | undefined;
        if (next) setView(next);
      }}
    >
      <ToggleGroupItem value="albums">{dict.music.albums}</ToggleGroupItem>
      <ToggleGroupItem value="singles">{dict.music.singles}</ToggleGroupItem>
    </ToggleGroup>
  );
}
