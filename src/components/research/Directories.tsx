import { ArrowUpRight } from "lucide-react";
import type { Snapshot } from "@/lib/research/model";
import { number } from "@/lib/research/presentation";

export const joinIndex = "mailto:alex@tryrocket.ai?subject=Join%20the%20Vibe%20Code%20Index";

const directories = [
  {
    name: "Rocket",
    url: "https://tryrocket.ai",
    file: "rocket.png",
    width: 1920,
    height: 671,
    description: "Discoverable apps, app ownership verification and public sale listings.",
    count: (snapshot: Snapshot) => snapshot.metrics.discoverable.value,
    unit: "discoverable apps",
  },
  {
    name: "Launch",
    url: "https://trylaunch.ai",
    file: "launch.png",
    width: 1920,
    height: 573,
    description: "Public product launches and founder submissions.",
    count: (snapshot: Snapshot) => snapshot.metrics.launched.value,
    unit: "launched products",
  },
  {
    name: "Vibe Coded It",
    url: "https://vibecodedit.com",
    file: "vibe-coded-it.webp",
    width: 1920,
    height: 465,
    description: "Builder Wall submissions recorded through Launch and included in its totals.",
    count: (snapshot: Snapshot) => snapshot.directories?.vibeCodedIt ?? null,
    unit: "launches included in Launch",
  },
];

export function Directories({ snapshot }: { snapshot: Snapshot | null }) {
  return (
    <section id="directories" className="research-section" aria-labelledby="directories-heading">
      <h2 id="directories-heading">App Stores/Directories</h2>
      <p>
        The Index draws on Rocket, Launch and Vibe Coded It. Vibe Coded It runs on Launch, so its
        submissions are already included in Launch’s totals.
      </p>
      <ul className="directory-grid">
        {directories.map((directory) => {
          const count = snapshot ? directory.count(snapshot) : null;
          return (
            <li className="directory-entry" key={directory.name}>
              <a href={directory.url} className="directory-logo" aria-label={directory.name}>
                <img
                  src={"/index-sources/" + directory.file}
                  alt={directory.name}
                  width={directory.width}
                  height={directory.height}
                />
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <p>{directory.description}</p>
              {count !== null && (
                <p className="directory-count">
                  {number.format(count)} {directory.unit}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <p className="research-caption">
        Vibe Code, Rocket, Launch and Vibe Coded It share common ownership.
      </p>
      <a className="research-button primary directory-join" href={joinIndex}>
        Join the Index <ArrowUpRight size={16} aria-hidden="true" />
      </a>
    </section>
  );
}
