import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Radar, Tag, TrendingUp } from 'lucide-react';
import { SearchBar } from './SearchBar';

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function LiveRadarTab({
  captains,
  rides,
  localPlaces,
  promos,
  campaigns,
  adminTier,
  togglePromo,
  toggleCampaign,
}) {
  const mapDivRef = useRef(null);
  const mapObjRef = useRef(null);
  const layerGroupRef = useRef(null);
  const fittedOnceRef = useRef(false);

  const [search, setSearch] = useState('');
  const [showFree, setShowFree] = useState(true);
  const [showOnRide, setShowOnRide] = useState(true);
  const [showOffline, setShowOffline] = useState(false);
  const [showRides, setShowRides] = useState(true);
  const [showPlaces, setShowPlaces] = useState(true);
  const [leafletMissing, setLeafletMissing] = useState(false);

  const q = search.trim().toLowerCase();

  const filteredCaptains = useMemo(() => {
    return (captains || []).filter((c) => {
      const lat = Number(c.current_lat);
      const lng = Number(c.current_lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
        return false;
      }
      const isFree = c.kyc_status === 'approved' && c.duty_status === 'free';
      const isOnRide = c.duty_status === 'on_ride';
      if (isFree && !showFree) return false;
      if (isOnRide && !showOnRide) return false;
      if (!isFree && !isOnRide && !showOffline) return false;
      if (!q) return true;
      const hay = [
        c.captain_code,
        c.vehicle_category,
        c.vehicle_number,
        c.profiles?.full_name,
        c.profiles?.phone,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [captains, showFree, showOnRide, showOffline, q]);

  const activeRides = useMemo(() => {
    return (rides || []).filter((r) => {
      if (!['searching', 'accepted', 'arriving', 'started'].includes(r.status)) {
        return false;
      }
      if (!showRides) return false;
      if (!q) return true;
      const hay = [
        r.id,
        r.status,
        r.pickup_name,
        r.drop_name,
        r.passenger?.full_name,
        r.passenger?.phone,
        r.captains?.captain_code,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [rides, showRides, q]);

  const visiblePlaces = useMemo(() => {
    if (!showPlaces) return [];
    return (localPlaces || []).filter((p) => {
      const lat = Number(p.lat);
      const lng = Number(p.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
        return false;
      }
      if (!q) return true;
      return `${p.name || ''} ${p.area || ''} ${p.city || ''}`.toLowerCase().includes(q);
    });
  }, [localPlaces, showPlaces, q]);

  const kpis = useMemo(() => {
    const capList = captains || [];
    const freeCount = capList.filter(
      (c) => c.kyc_status === 'approved' && c.duty_status === 'free'
    ).length;
    const onRideCount = capList.filter((c) => c.duty_status === 'on_ride').length;
    const liveRidesCount = (rides || []).filter((r) =>
      ['searching', 'accepted', 'arriving', 'started'].includes(r.status)
    ).length;
    const discountedRides = (rides || []).filter((r) => Number(r.discount_amount || 0) > 0);
    const totalDiscount = discountedRides.reduce(
      (s, r) => s + Number(r.discount_amount || 0),
      0
    );
    const discountedFareVol = discountedRides.reduce(
      (s, r) => s + Number(r.final_fare || r.estimated_fare || 0),
      0
    );
    return {
      freeCount,
      onRideCount,
      liveRidesCount,
      discountedRides,
      totalDiscount,
      discountedFareVol,
      activePromosCount: (promos || []).filter((p) => p.is_active).length,
    };
  }, [captains, rides, promos]);

  const fitBoundsToPoints = () => {
    const L = window.L;
    const map = mapObjRef.current;
    if (!L || !map) return;
    const pts = [];
    for (const c of filteredCaptains) {
      pts.push([Number(c.current_lat), Number(c.current_lng)]);
    }
    for (const r of activeRides) {
      if (Number.isFinite(Number(r.pickup_lat)) && Number.isFinite(Number(r.pickup_lng))) {
        pts.push([Number(r.pickup_lat), Number(r.pickup_lng)]);
      }
      if (Number.isFinite(Number(r.drop_lat)) && Number.isFinite(Number(r.drop_lng))) {
        pts.push([Number(r.drop_lat), Number(r.drop_lng)]);
      }
    }
    for (const p of visiblePlaces) {
      pts.push([Number(p.lat), Number(p.lng)]);
    }
    if (pts.length >= 2) {
      map.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 15 });
    } else if (pts.length === 1) {
      map.setView(pts[0], 14);
    } else {
      map.setView([26.4499, 79.8266], 10);
    }
  };

  useEffect(() => {
    const L = window.L;
    if (!L) {
      setLeafletMissing(true);
      return;
    }
    setLeafletMissing(false);
    if (!mapDivRef.current || mapObjRef.current) return;

    const map = L.map(mapDivRef.current, {
      center: [26.4499, 79.8266],
      zoom: 10,
      zoomControl: true,
    });
    L.tileLayer('https://mt1.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      attribution: 'Google Maps',
    }).addTo(map);
    const group = L.layerGroup().addTo(map);
    mapObjRef.current = map;
    layerGroupRef.current = group;

    return () => {
      try {
        map.remove();
      } catch (_) {}
      mapObjRef.current = null;
      layerGroupRef.current = null;
      fittedOnceRef.current = false;
    };
  }, []);

  useEffect(() => {
    const L = window.L;
    const map = mapObjRef.current;
    const group = layerGroupRef.current;
    if (!L || !map || !group) return;

    group.clearLayers();
    const boundsPts = [];

    for (const p of visiblePlaces) {
      const lat = Number(p.lat);
      const lng = Number(p.lng);
      boundsPts.push([lat, lng]);
      L.circleMarker([lat, lng], {
        radius: 6,
        color: '#5b21b6',
        weight: 2,
        fillColor: '#8b5cf6',
        fillOpacity: 0.85,
      })
        .bindPopup(
          `<div style="font-size:12px"><strong>Popular Zone: ${escapeHtml(p.name)}</strong><br/>${escapeHtml(
            p.area || ''
          )} • ${escapeHtml(p.city || '')}</div>`
        )
        .addTo(group);
    }

    for (const r of activeRides) {
      const pLat = Number(r.pickup_lat);
      const pLng = Number(r.pickup_lng);
      const dLat = Number(r.drop_lat);
      const dLng = Number(r.drop_lng);
      const hasPickup = Number.isFinite(pLat) && Number.isFinite(pLng);
      const hasDrop = Number.isFinite(dLat) && Number.isFinite(dLng);
      if (hasPickup) {
        boundsPts.push([pLat, pLng]);
        const isSearching = r.status === 'searching';
        L.circleMarker([pLat, pLng], {
          radius: 9,
          color: isSearching ? '#92400e' : '#991b1b',
          weight: 2.5,
          fillColor: isSearching ? '#f59e0b' : '#ef4444',
          fillOpacity: 0.92,
        })
          .bindPopup(
            `<div style="font-size:12px"><strong>Ride (${escapeHtml(r.status).toUpperCase()})</strong><br/>Customer: ${escapeHtml(
              r.passenger?.full_name || r.rider_name || 'Passenger'
            )} (${escapeHtml(r.passenger?.phone || r.rider_phone || '')})<br/>${escapeHtml(
              r.pickup_name || ''
            )} → ${escapeHtml(r.drop_name || '')}<br/>Fare: ₹${escapeHtml(
              r.final_fare || r.estimated_fare || 0
            )} ${r.captains?.captain_code ? '• ' + escapeHtml(r.captains.captain_code) : ''}</div>`
          )
          .addTo(group);
      }
      if (hasPickup && hasDrop) {
        boundsPts.push([dLat, dLng]);
        L.polyline(
          [
            [pLat, pLng],
            [dLat, dLng],
          ],
          { color: '#2563eb', weight: 3, dashArray: '6,6', opacity: 0.85 }
        ).addTo(group);
        L.circleMarker([dLat, dLng], {
          radius: 5,
          color: '#1e3a8a',
          weight: 2,
          fillColor: '#2563eb',
          fillOpacity: 0.9,
        })
          .bindPopup(`<div style="font-size:12px"><strong>Drop:</strong> ${escapeHtml(r.drop_name || '')}</div>`)
          .addTo(group);
      }
    }

    for (const c of filteredCaptains) {
      const lat = Number(c.current_lat);
      const lng = Number(c.current_lng);
      boundsPts.push([lat, lng]);
      const isFree = c.kyc_status === 'approved' && c.duty_status === 'free';
      const isOnRide = c.duty_status === 'on_ride';
      const fill = isOnRide ? '#2563eb' : isFree ? '#16a34a' : '#6b7280';
      const stroke = isOnRide ? '#1e3a8a' : isFree ? '#065f46' : '#374151';
      L.circleMarker([lat, lng], {
        radius: isOnRide || isFree ? 8 : 6,
        color: stroke,
        weight: 2.5,
        fillColor: fill,
        fillOpacity: 0.95,
      })
        .bindPopup(
          `<div style="font-size:12px"><strong>${escapeHtml(c.captain_code || 'Captain')} (${escapeHtml(
            c.duty_status || 'offline'
          ).toUpperCase()})</strong><br/>${escapeHtml(c.profiles?.full_name || 'Captain')} • ${escapeHtml(
            c.profiles?.phone || ''
          )}<br/>${escapeHtml(c.vehicle_category || '')} ${escapeHtml(c.vehicle_number || '')}<br/>Wallet: ₹${escapeHtml(
            c.wallet_balance ?? 0
          )} • ★ ${escapeHtml(c.rating ?? 4.9)}</div>`
        )
        .addTo(group);
    }

    if (!fittedOnceRef.current && boundsPts.length > 0) {
      fittedOnceRef.current = true;
      if (boundsPts.length >= 2) {
        map.fitBounds(L.latLngBounds(boundsPts), { padding: [36, 36], maxZoom: 15 });
      } else {
        map.setView(boundsPts[0], 14);
      }
    }
  }, [filteredCaptains, activeRides, visiblePlaces]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* KPI Strip */}
      <div className="grid-4">
        <div className="card">
          <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Free Captains (GPS)</div>
          <div className="kpi-value" style={{ color: '#16a34a' }}>{kpis.freeCount}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>On-Ride Captains</div>
          <div className="kpi-value" style={{ color: '#2563eb' }}>{kpis.onRideCount}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Live Rides (Active/Search)</div>
          <div className="kpi-value" style={{ color: '#d97706' }}>{kpis.liveRidesCount}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Promo Subsidy Given</div>
          <div className="kpi-value" style={{ color: '#7c3aed' }}>
            ₹{kpis.totalDiscount}
          </div>
          <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
            {kpis.discountedRides.length} discounted rides • {kpis.activePromosCount} active codes
          </div>
        </div>
      </div>

      {/* Live Fleet Radar Map */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Radar size={18} color="#2563eb" />
            <h3 style={{ margin: 0 }}>Live Operations Map Radar (Google Street Tiles)</h3>
          </div>
          <button
            type="button"
            className="btn"
            style={{ background: '#111827', color: '#fff', fontSize: 12, padding: '6px 12px' }}
            onClick={fitBoundsToPoints}
          >
            <Crosshair size={14} /> Fit Active Fleet
          </button>
        </div>

        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Filter radar markers by GT ID, Captain name/phone, area or ride..."
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <label className="badge badge-green" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <input type="checkbox" checked={showFree} onChange={(e) => setShowFree(e.target.checked)} />
            Free Captains ({filteredCaptains.filter((c) => c.kyc_status === 'approved' && c.duty_status === 'free').length})
          </label>
          <label className="badge" style={{ background: '#dbeafe', color: '#1e40af', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <input type="checkbox" checked={showOnRide} onChange={(e) => setShowOnRide(e.target.checked)} />
            On-Ride ({filteredCaptains.filter((c) => c.duty_status === 'on_ride').length})
          </label>
          <label className="badge" style={{ background: '#f3f4f6', color: '#374151', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <input type="checkbox" checked={showOffline} onChange={(e) => setShowOffline(e.target.checked)} />
            Offline Captains
          </label>
          <label className="badge badge-yellow" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <input type="checkbox" checked={showRides} onChange={(e) => setShowRides(e.target.checked)} />
            Live Rides &amp; Routes ({activeRides.length})
          </label>
          <label className="badge" style={{ background: '#ede9fe', color: '#5b21b6', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <input type="checkbox" checked={showPlaces} onChange={(e) => setShowPlaces(e.target.checked)} />
            Demand Zones ({visiblePlaces.length})
          </label>
        </div>

        {leafletMissing ? (
          <div style={{ padding: 24, textAlign: 'center', background: '#fef2f2', color: '#991b1b', borderRadius: 12 }}>
            Map library failed to load from CDN. Check internet connection and refresh the page.
          </div>
        ) : (
          <div
            ref={mapDivRef}
            style={{
              width: '100%',
              height: 440,
              borderRadius: 14,
              border: '1px solid #e5e7eb',
              overflow: 'hidden',
              background: '#f3f4f6',
            }}
          />
        )}
      </div>

      {/* Promo Code & Campaign Analytics */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Tag size={18} color="#7c3aed" />
          <h3 style={{ margin: 0 }}>Promo Codes &amp; Incentive Campaign Analytics</h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          <div>
            <h4 style={{ marginTop: 0, marginBottom: 8 }}>Promo Codes ({(promos || []).length})</h4>
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount</th>
                  <th>Status</th>
                  {adminTier === 'owner' && <th>Control</th>}
                </tr>
              </thead>
              <tbody>
                {(promos || []).length === 0 ? (
                  <tr>
                    <td colSpan={adminTier === 'owner' ? 4 : 3} style={{ color: '#6b7280' }}>
                      No promo codes configured. Add codes in Owner Vault.
                    </td>
                  </tr>
                ) : (
                  (promos || []).map((pr) => (
                    <tr key={pr.code}>
                      <td><strong>{pr.code}</strong></td>
                      <td>{pr.discount_percent}% (Max ₹{pr.max_discount})</td>
                      <td>
                        <span className={`badge ${pr.is_active ? 'badge-green' : 'badge-red'}`}>
                          {pr.is_active ? 'Active' : 'Paused'}
                        </span>
                      </td>
                      {adminTier === 'owner' && (
                        <td>
                          <button
                            type="button"
                            className={`btn ${pr.is_active ? 'btn-red' : 'btn-green'}`}
                            style={{ fontSize: 11, padding: '4px 10px' }}
                            onClick={() => togglePromo(pr.code, pr.is_active)}
                          >
                            {pr.is_active ? 'Pause' : 'Enable'}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div>
            <h4 style={{ marginTop: 0, marginBottom: 8 }}>Captain Quest &amp; Peak Bonus Campaigns ({(campaigns || []).length})</h4>
            <table>
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Bonus</th>
                  <th>Status</th>
                  {adminTier === 'owner' && <th>Control</th>}
                </tr>
              </thead>
              <tbody>
                {(campaigns || []).length === 0 ? (
                  <tr>
                    <td colSpan={adminTier === 'owner' ? 4 : 3} style={{ color: '#6b7280' }}>
                      No incentive campaigns created yet. Manage campaigns in Quests &amp; City Pricing.
                    </td>
                  </tr>
                ) : (
                  (campaigns || []).map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.title}</strong>
                        <br />
                        <small style={{ color: '#6b7280' }}>
                          {c.vehicle_category || 'all'} • {c.campaign_type === 'daily_quest' ? `${c.target_rides} rides/day` : `${c.start_hour}:00-${c.end_hour}:00`}
                        </small>
                      </td>
                      <td><strong style={{ color: '#16a34a' }}>+₹{c.bonus_amount}</strong></td>
                      <td>
                        <span className={`badge ${c.is_active ? 'badge-green' : 'badge-red'}`}>
                          {c.is_active ? 'Live' : 'Paused'}
                        </span>
                      </td>
                      {adminTier === 'owner' && (
                        <td>
                          <button
                            type="button"
                            className={`btn ${c.is_active ? 'btn-red' : 'btn-green'}`}
                            style={{ fontSize: 11, padding: '4px 10px' }}
                            onClick={() => toggleCampaign(c.id, !c.is_active)}
                          >
                            {c.is_active ? 'Pause' : 'Enable'}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <TrendingUp size={16} color="#16a34a" />
            <h4 style={{ margin: 0 }}>
              Recent Promo-Discounted Rides ({kpis.discountedRides.length} trips • Net Fare ₹{kpis.discountedFareVol})
            </h4>
          </div>
          <table>
            <thead>
              <tr>
                <th>Passenger</th>
                <th>Trip Route</th>
                <th>Discount Saved</th>
                <th>Final Fare</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {kpis.discountedRides.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ color: '#6b7280' }}>No promo-discounted rides recorded in recent history.</td>
                </tr>
              ) : (
                kpis.discountedRides.slice(0, 12).map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.passenger?.full_name || r.rider_name || 'Passenger'}</strong>
                      <br />
                      <small>{r.passenger?.phone || ''}</small>
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {r.pickup_name} → {r.drop_name}
                    </td>
                    <td><strong style={{ color: '#7c3aed' }}>-₹{r.discount_amount}</strong></td>
                    <td><strong>₹{r.final_fare || r.estimated_fare || 0}</strong></td>
                    <td>
                      <span className={`badge ${r.status === 'completed' ? 'badge-green' : 'badge-yellow'}`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
