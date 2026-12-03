"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import type { AlbumDraft } from "@rj-music/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  ComboboxContent,
  ComboboxInput,
  ComboboxList,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { albumsQuery } from "@/lib/admin-queries";

type Genre = NonNullable<AlbumDraft["genre"]>;

/**
 * Suggests genres you've used before, but you can type anything. Combobox only
 * allows choices from its list, so this uses Autocomplete with the same design.
 */
export function GenreField({
  id,
  value,
  invalid,
  onChange,
}: {
  id: string;
  value: string;
  invalid?: boolean;
  /** Includes the Chinese name if this genre has been used before. */
  onChange: (genreEn: string, genreZh?: string) => void;
}) {
  // Without this, the list matches the text area inside the field's border.
  const anchor = useComboboxAnchor();
  // Suggestions are optional, so a problem loading them isn't shown.
  const { data: albums } = useQuery(albumsQuery);
  const genres = useMemo(() => {
    const unique = new Map<string, Genre>();
    for (const { draft } of albums ?? [])
      if (draft.genre) unique.set(draft.genre.en, draft.genre);
    return unique;
  }, [albums]);

  return (
    <Autocomplete.Root
      items={[...genres.keys()]}
      value={value}
      openOnInputClick
      onValueChange={(genreEn) =>
        onChange(genreEn, genres.get(genreEn)?.["zh-Hant"])
      }
    >
      <div ref={anchor}>
        <ComboboxInput
          id={id}
          className="h-11 [&>input]:h-full"
          maxLength={200}
          showTrigger={false}
          aria-invalid={invalid}
        />
      </div>
      {genres.size > 0 && (
        <ComboboxContent anchor={anchor} className="data-empty:hidden">
          <ComboboxList>
            {(genre: string) => (
              <Autocomplete.Item
                key={genre}
                value={genre}
                className="flex min-h-11 cursor-default items-center rounded-md px-2.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
              >
                {genre}
              </Autocomplete.Item>
            )}
          </ComboboxList>
        </ComboboxContent>
      )}
    </Autocomplete.Root>
  );
}
