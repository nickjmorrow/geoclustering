import { describe, expect, it } from 'vitest';
import { buildHierarchy, clustersAt } from 'src/dendrogram';
import { buildKml } from 'src/kml';
import { makeClustering } from 'src/testing';

const clustering = makeClustering(
  [
    [40, -74],
    [40.01, -74.01],
    [41, -73],
    [42, -72],
  ],
  [
    [1, 0],
    [2, 3],
    [4, 5],
  ],
);
const hierarchy = buildHierarchy(clustering);

describe('buildKml', () => {
  it('uses the current group numbers, walking order and KML longitude-first coordinates', () => {
    const kml = buildKml(clustering, clustersAt(hierarchy, 2));
    expect(kml).toContain('<kml xmlns="http://www.opengis.net/kml/2.2">');
    const points = kml.split('<Placemark>').slice(1);
    expect(points).toHaveLength(4);
    expect(points[0]).toContain('<name>Place 1</name>');
    expect(points[0]).toContain('<color>ffd6782a</color>');
    expect(points[0]).toContain('<coordinates>-74.01,40.01</coordinates>');
    expect(points[1]).toContain('<name>Place 0</name>');
    expect(points[1]).toContain('<value>Group 1</value>');
    expect(points[2]).toContain('<value>Group 2</value>');
    expect(points[3]).toContain('<value>Group 2</value>');
  });

  it('includes lone places and reflects changes to the slider', () => {
    const kml = buildKml(clustering, clustersAt(hierarchy, 3));
    expect(kml.match(/<Placemark>/g)).toHaveLength(4);
    expect(kml.match(/<value>On their own<\/value>/g)).toHaveLength(2);
    expect(kml).not.toContain('Group 2');
    expect(buildKml(clustering, clustersAt(hierarchy, 4))).not.toContain('Group 1');
    expect(buildKml(clustering, clustersAt(hierarchy, 1))).not.toContain('On their own');
  });

  it('writes dataset and place names as XML text, including non-Latin names', () => {
    const data = makeClustering([[0, 0]], []);
    data.name = 'A & B <trip>';
    data.places[0] = { id: 0, lat: 0, lng: 0, name: '東京 & <park> 🗼\u{0}' };
    const kml = buildKml(data, clustersAt(buildHierarchy(data), 1));
    expect(kml).toContain('<name>A &amp; B &lt;trip&gt;</name>');
    expect(kml).toContain('<name>東京 &amp; &lt;park&gt; 🗼');
    expect(kml).not.toContain('\u{0}');
  });
});
