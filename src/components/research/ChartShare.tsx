import { useState } from "react";
import { ArrowDownToLine, ExternalLink, Image, Link2 } from "lucide-react";
import { socialIconClass, socialPlatforms } from "@/components/SocialShare";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Platform = (typeof socialPlatforms)[number][0];
type ChartImage = { imagePath: string } | { downloadImage: () => void };

export function ChartShareIcons({
  title,
  url,
  ...image
}: { title: string; url: string } & ChartImage) {
  return (
    <div
      role="group"
      aria-label={`Share ${title}`}
      className="my-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:my-5 sm:gap-x-4"
    >
      <span className="text-lg font-semibold">Share this:</span>
      {socialPlatforms.map(([platform, Icon]) => (
        <Dialog key={platform}>
          <DialogTrigger
            type="button"
            aria-label={`Share ${title} on ${platform}`}
            title={`Share ${title} on ${platform}`}
            className={cn(socialIconClass, "h-12 w-12 sm:h-12 sm:w-12")}
          >
            <Icon className="size-6" />
          </DialogTrigger>
          <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
            <ChartShareInstructions title={title} url={url} platform={platform} image={image} />
          </DialogContent>
        </Dialog>
      ))}
    </div>
  );
}

function ChartShareInstructions({
  title,
  url,
  platform,
  image,
}: {
  title: string;
  url: string;
  platform: Platform;
  image: ChartImage;
}) {
  const [imageStatus, setImageStatus] = useState("");
  const [linkStatus, setLinkStatus] = useState("");
  const [showLink, setShowLink] = useState(false);
  const caption = encodeURIComponent(title + " | Vibe Code Index");
  const composer = {
    X: `https://x.com/intent/tweet?text=${caption}`,
    Reddit: `https://www.reddit.com/submit/?title=${caption}`,
    LinkedIn: "https://www.linkedin.com/feed/",
  }[platform];
  const response = platform === "X" ? "reply" : "comment";

  async function copyImage(imagePath: string) {
    try {
      if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
        throw new Error("Image clipboard unavailable");
      }
      await navigator.clipboard.write([
        new ClipboardItem({
          "image/png": fetch(imagePath).then((res) => {
            if (!res.ok) throw new Error("Image unavailable");
            return res.blob();
          }),
        }),
      ]);
      setImageStatus("Image copied. Paste it into your post.");
    } catch {
      setImageStatus("Use Download PNG to attach the chart.");
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setShowLink(false);
      setLinkStatus(`Link copied. Paste it into the first ${response}.`);
    } catch {
      setShowLink(true);
      setLinkStatus(`Copy the link below for the first ${response}.`);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Share on {platform}</DialogTitle>
        <DialogDescription>{title} · Vibe Code Index</DialogDescription>
      </DialogHeader>
      <ol className="space-y-4">
        <li className="space-y-2">
          <h3 className="text-sm font-semibold">1. Post the chart image</h3>
          <p className="text-sm text-muted-foreground">
            {platform === "Reddit"
              ? "Choose a community that allows image posts and attach the PNG."
              : "Start a post and attach the chart PNG."}
          </p>
          <div className="flex flex-wrap gap-2">
            {"imagePath" in image ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void copyImage(image.imagePath)}
                >
                  <Image aria-hidden="true" /> Copy image
                </Button>
                <Button asChild variant="outline">
                  <a href={image.imagePath}>
                    <ArrowDownToLine aria-hidden="true" /> Download PNG
                  </a>
                </Button>
              </>
            ) : (
              <Button type="button" variant="outline" onClick={image.downloadImage}>
                <ArrowDownToLine aria-hidden="true" /> Download PNG
              </Button>
            )}
            <Button asChild>
              <a href={composer} target="_blank" rel="noreferrer">
                Open {platform} <ExternalLink aria-hidden="true" />
              </a>
            </Button>
          </div>
          <p role="status" className="text-sm text-muted-foreground empty:hidden">
            {imageStatus}
          </p>
        </li>
        <li className="space-y-2 border-t border-border pt-4">
          <h3 className="text-sm font-semibold">2. Add the link in the first {response}</h3>
          <Button type="button" variant="outline" onClick={() => void copyLink()}>
            <Link2 aria-hidden="true" /> Copy link
          </Button>
          <p role="status" className="text-sm text-muted-foreground empty:hidden">
            {linkStatus}
          </p>
          {showLink && (
            <input
              aria-label="Chart link"
              className="w-full rounded-button border border-border px-3 py-2 text-sm"
              value={url}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
            />
          )}
        </li>
      </ol>
    </>
  );
}
