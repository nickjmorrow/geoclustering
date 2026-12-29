import type { Cluster, Clustering } from 'src/api/clustering';
import type { ClustersAt } from 'src/dendrogram';
import { loneColor, swatch } from 'src/palette';

function xmlText(text: string): string {
  return text
    .replaceAll(/[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu, '\u{FFFD}')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

/** My Maps can drop KML folders, so each point carries its own group. */
export function buildKml({ name, places }: Clustering, at: ClustersAt): string {
  const points: string[] = [];
  function add(cluster: Cluster, label: string, fill: string) {
    // KML colors are alpha, blue, green, red.
    const color = 'ff' + fill.slice(5) + fill.slice(3, 5) + fill.slice(1, 3);
    for (const id of cluster.placeIds) {
      const place = places[id];
      if (!place) continue;
      points.push(`<Placemark>
<name>${xmlText(place.name)}</name>
<description>${label}</description>
<Style><IconStyle><color>${color}</color></IconStyle></Style>
<ExtendedData><Data name="Group"><value>${label}</value></Data></ExtendedData>
<Point><coordinates>${place.lng},${place.lat}</coordinates></Point>
</Placemark>`);
    }
  }

  for (const { cluster, colorSlot, number } of at.groups) {
    add(cluster, `Group ${number}`, swatch(colorSlot, 'light').fill);
  }
  for (const cluster of at.lone) add(cluster, 'On their own', loneColor('light'));

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
<name>${xmlText(name)}</name>
${points.join('\n')}
</Document>
</kml>`;
}

export function downloadKml(clustering: Clustering, at: ClustersAt): void {
  const file = new Blob([buildKml(clustering, at)], { type: 'application/vnd.google-earth.kml+xml' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.download = `clusters-${at.groups.length + at.lone.length}.kml`;
  link.href = url;
  link.click();
  // Let the browser start the download before releasing the file.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
