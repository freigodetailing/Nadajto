import { describe, it, expect } from 'vitest';
import { buildSpatialPointGroups } from '../../src/services/pointGrouping';
import type { ParcelPoint } from '../../src/types/parcel';

function makePoint(overrides: Partial<ParcelPoint> & Pick<ParcelPoint, 'id' | 'carrier' | 'code' | 'lat' | 'lng'>): ParcelPoint {
  return {
    name: `Punkt ${overrides.code}`,
    kind: overrides.carrier === 'inpost' ? 'automat' : 'punkt_partnerski',
    street: 'Roździeńskiego',
    buildingNumber: '98',
    postalCode: '40-203',
    city: 'Katowice',
    openingHours: '24/7',
    canSend: true,
    canCollect: true,
    is247: overrides.carrier === 'inpost',
    cardPayment: true,
    labelFree: true,
    source: 'official_api',
    updatedAt: '2026-11-30T12:00:00.000Z',
    ...overrides,
  };
}

describe('buildSpatialPointGroups', () => {
  it('scala punkty różnych przewoźników leżące w promieniu 22m w jeden punkt zbiorczy', () => {
    const orlen = makePoint({
      id: 'orlen:230748',
      carrier: 'orlen',
      code: '230748',
      lat: 50.2589,
      lng: 19.0194,
      is247: true,
    });
    const dhl = makePoint({
      id: 'dhl:135810',
      carrier: 'dhl',
      code: '135810',
      // ok. 11 metrów od punktu ORLEN
      lat: 50.25899,
      lng: 19.01948,
      is247: false,
    });
    const inpostFar = makePoint({
      id: 'inpost:KAT87M',
      carrier: 'inpost',
      code: 'KAT87M',
      // ok. 50 metrów dalej — osobny punkt
      lat: 50.2589,
      lng: 19.02015,
      is247: true,
    });

    const index = buildSpatialPointGroups([orlen, dhl, inpostFar]);

    expect(index.groups).toHaveLength(2);

    const multiGroup = index.groupByPointId.get('orlen:230748');
    expect(multiGroup).toBeDefined();
    expect(multiGroup?.isMultiCarrier).toBe(true);
    expect(multiGroup?.carriers).toEqual(['dhl', 'orlen']);
    expect(multiGroup?.carrierKey).toBe('dhl_orlen');
    expect(multiGroup?.points.map((p) => p.id)).toEqual(['dhl:135810', 'orlen:230748']);

    expect(index.groupByPointId.get('dhl:135810')?.groupId).toBe(multiGroup?.groupId);
    expect(index.byPointId.get('orlen:230748')).toHaveLength(2);

    const singleGroup = index.groupByPointId.get('inpost:KAT87M');
    expect(singleGroup?.isMultiCarrier).toBe(false);
    expect(singleGroup?.carriers).toEqual(['inpost']);
    expect(index.byPointId.get('inpost:KAT87M')).toHaveLength(1);
  });

  it('grupuje blisko siebie punkty tego samego przewoźnika bez oznaczania jako punkt wieloprzewoźnikowy', () => {
    const p1 = makePoint({
      id: 'inpost:A1',
      carrier: 'inpost',
      code: 'A1',
      lat: 52.2297,
      lng: 21.0122,
      is247: false,
    });
    const p2 = makePoint({
      id: 'inpost:A2',
      carrier: 'inpost',
      code: 'A2',
      lat: 52.22972,
      lng: 21.01224,
      is247: true,
    });

    const index = buildSpatialPointGroups([p1, p2]);
    expect(index.groups).toHaveLength(1);
    expect(index.groups[0].isMultiCarrier).toBe(false);
    expect(index.groups[0].carriers).toEqual(['inpost']);
    expect(index.groups[0].primaryPoint.id).toBe('inpost:A2');
    expect(index.byPointId.get('inpost:A1')).toHaveLength(2);
  });
});
