"use client";

import { PlayIcon } from "lucide-react";
import Link from "next/link";
import { AboutIntro, AboutPortraits } from "@/components/about-albums";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";

const CHANNEL_URL =
  "https://music.youtube.com/channel/UCzQU5dNY4FN-y4C_w5YLTWA";

export function AboutContent() {
  const { dict } = useI18n();
  const text = dict.about;
  const details = [
    { id: "story", label: text.story, content: text.storyPlaceholder },
    { id: "process", label: text.process, content: text.processPlaceholder },
    { id: "contact", label: text.contact, content: text.contactPlaceholder },
  ];

  return (
    <main className="page about">
      <div>
        <h1>{text.heading}</h1>
        <AboutIntro />

        <dl className="my-8 flex flex-col gap-6">
          {details.map(({ id, label, content }) => (
            <div key={id}>
              <dt className="font-heading font-semibold">{label}</dt>
              <dd className="text-muted-foreground">{content}</dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-wrap gap-2">
          <Button
            size="touch"
            className="max-md:px-4"
            nativeButton={false}
            render={
              <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" />
            }
          >
            <PlayIcon data-icon="inline-start" fill="currentColor" />
            {text.listen}
          </Button>
          <Button
            variant="outline"
            size="touch"
            className="max-md:px-4"
            nativeButton={false}
            render={<Link href="/characters" />}
          >
            {text.meetCharacters}
          </Button>
        </div>
      </div>

      <AboutPortraits />
    </main>
  );
}
