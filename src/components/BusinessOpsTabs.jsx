import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Ban,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  MapPinned,
  Plus,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { SearchBar } from './SearchBar';

function calcKm(lat1, lng1, lat2, lng2) {
  const a1 = Number(lat1);
  const o1 = Number(lng1);
  const a2 = Number(lat2);
  const o2 = Number(lng2);
  if (![a1, o1, a2, o2].every(Number.isFinite)) return null;
  const R = 6371;
  const dLat = ((a2 - a1) * Math.PI) / 180;
  const dLon = ((o2 - o1) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a1 * Math.PI) / 180) *
      Math.cos((a2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return Number((R * (2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)))).toFixed(1));
}

function toIstDateKey(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  } catch {
    return String(iso).slice(0, 10);
  }
}

export function BusinessOpsTabs({
  tab,
  adminTier,
  rides,
  captains,
  profiles,
  onlineTxs,
  payouts,
  incentives,
  campaigns,
  cityPricing,
  manualAssignRide,
  applyCaptainStrike,
  togglePassengerCodBlock,
  createCampaign,
  toggleCampaign,
  deleteCampaign,
  upsertCityPricing,
  toggleCityPricing,
  deleteCityPricing,
}) {
  const [dispatchSearch, setDispatchSearch] = useState('');
  const [fraudSearch, setFraudSearch] = useState('');

  // Campaign form state
  const [campTitle, setCampTitle] = useState('');
  const [campType, setCampType] = useState('daily_quest');
  const [campVeh, setCampVeh] = useState('all');
  const [campTarget, setCampTarget] = useState(5);
  const [campBonus, setCampBonus] = useState(50);
  const [campStartHour, setCampStartHour] = useState(18);
  const [campEndHour, setCampEndHour] = useState(22);

  // City pricing form state
  const [cpCity, setCpCity] = useState('');
  const [cpDistrict, setCpDistrict] = useState('');
  const [cpVeh, setCpVeh] = useState('bike');
  const [cpBase, setCpBase] = useState(12);
  const [cpPerKm, setCpPerKm] = useState(6);
  const [cpFee, setCpFee] = useState(2);
  const [cpComm, setCpComm] = useState(12);
  const [cpPass, setCpPass] = useState(29);

  // GST & Analytics filters
  const [datePreset, setDatePreset] = useState('30d'); // today | 7d | 30d | all | custom
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const searchingRides = useMemo(() => {
    const q = dispatchSearch.trim().toLowerCase();
    return (rides || [])
      .filter((r) => r.status === 'searching')
      .filter((r) => {
        if (!q) return true;
        return (
          (r.ride_code || '').toLowerCase().includes(q) ||
          (r.pickup_address || '').toLowerCase().includes(q) ||
          (r.drop_address || '').toLowerCase().includes(q) ||
          (r.passenger?.phone || '').toLowerCase().includes(q)
        );
      });
  }, [rides, dispatchSearch]);

  const freeCaptains = useMemo(
    () =>
      (captains || []).filter(
        (c) =>
          c.kyc_status === 'approved' &&
          c.duty_status === 'free' &&
          (!c.blocked_until || new Date(c.blocked_until).getTime() <= Date.now())
      ),
    [captains]
  );

  const fraudInsights = useMemo(() => {
    const cutoff24h = Date.now() - 24 * 60 * 60 * 1000;
    const pairMap = new Map();
    for (const r of rides || []) {
      if (!r.captain_id || !r.passenger_id) continue;
      const t = new Date(r.created_at).getTime();
      if (!Number.isFinite(t) || t < cutoff24h) continue;
      const key = `${r.captain_id}__${r.passenger_id}`;
      const existing = pairMap.get(key) || {
        key,
        captain_id: r.captain_id,
        captain_code: r.captains?.captain_code || 'GT',
        captain_name: r.captains?.profiles?.full_name || 'Captain',
        captain_phone: r.captains?.profiles?.phone || '',
        passenger_id: r.passenger_id,
        passenger_name: r.passenger?.full_name || 'Passenger',
        passenger_phone: r.passenger?.phone || '',
        count: 0,
        totalFare: 0,
      };
      existing.count += 1;
      existing.totalFare += Number(r.final_fare || r.estimated_fare || 0);
      pairMap.set(key, existing);
    }
    const repeatPairs = Array.from(pairMap.values())
      .filter((p) => p.count >= 3)
      .sort((a, b) => b.count - a.count);

    const q = fraudSearch.trim().toLowerCase();
    const flaggedCaptains = (captains || [])
      .filter((c) => {
        const hasFlag =
          (c.strike_count || 0) > 0 ||
          (c.cancel_count || 0) >= 2 ||
          (c.reject_count || 0) >= 4 ||
          (c.blocked_until && new Date(c.blocked_until).getTime() > Date.now());
        if (q) {
          return (
            (c.captain_code || '').toLowerCase().includes(q) ||
            (c.profiles?.full_name || '').toLowerCase().includes(q) ||
            (c.profiles?.phone || '').includes(q)
          );
        }
        return hasFlag;
      })
      .sort((a, b) => (b.strike_count || 0) + (b.cancel_count || 0) - ((a.strike_count || 0) + (a.cancel_count || 0)));

    const flaggedPassengers = (profiles || [])
      .filter((p) => p.role !== 'admin')
      .filter((p) => {
        const hasFlag = Boolean(p.cod_blocked) || (p.cancel_count || 0) >= 2 || Number(p.wallet_balance || 0) < 0;
        if (q) {
          return (
            (p.full_name || '').toLowerCase().includes(q) ||
            (p.phone || '').includes(q)
          );
        }
        return hasFlag;
      })
      .sort((a, b) => (b.cancel_count || 0) - (a.cancel_count || 0));

    return { repeatPairs, flaggedCaptains, flaggedPassengers };
  }, [rides, captains, profiles, fraudSearch]);

  const analytics = useMemo(() => {
    const now = new Date();
    const todayKey = toIstDateKey(now.toISOString());
    let fromMs = 0;
    let toMs = Number.POSITIVE_INFINITY;

    if (datePreset === 'today') {
      fromMs = new Date(`${todayKey}T00:00:00+05:30`).getTime();
    } else if (datePreset === '7d') {
      fromMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    } else if (datePreset === '30d') {
      fromMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
    } else if (datePreset === 'custom') {
      if (customFrom) fromMs = new Date(`${customFrom}T00:00:00+05:30`).getTime();
      if (customTo) toMs = new Date(`${customTo}T23:59:59+05:30`).getTime();
    }

    const inRange = (iso) => {
      if (!iso) return false;
      const ms = new Date(iso).getTime();
      return Number.isFinite(ms) && ms >= fromMs && ms <= toMs;
    };

    const rangedRides = (rides || []).filter((r) => inRange(r.created_at));
    const completed = rangedRides.filter((r) => r.status === 'completed');
    const cancelled = rangedRides.filter((r) => r.status === 'cancelled');

    let gmv = 0;
    let commission = 0;
    let nightSum = 0;
    let waitingSum = 0;
    let cancelFeeSum = 0;
    let cashVolume = 0;
    let onlineVolume = 0;

    const byVehicle = {};
    for (const r of completed) {
      const fare = Number(r.final_fare || r.estimated_fare || 0);
      const comm = Number(r.commission_amount || 0);
      const night = Number(r.night_fare || 0);
      const wait = Number(r.waiting_fare || 0);
      gmv += fare;
      commission += comm;
      nightSum += night;
      waitingSum += wait;
      if (r.payment_method === 'cash') cashVolume += fare;
      else onlineVolume += fare;

      const vc = r.vehicle_category || 'bike';
      if (!byVehicle[vc]) {
        byVehicle[vc] = { vehicle: vc, rides: 0, gmv: 0, commission: 0, captainNet: 0 };
      }
      byVehicle[vc].rides += 1;
      byVehicle[vc].gmv += fare;
      byVehicle[vc].commission += comm;
      byVehicle[vc].captainNet += Math.max(0, fare - comm);
    }

    for (const r of cancelled) {
      cancelFeeSum += Number(r.cancellation_fee || 0);
    }

    const rangedIncentives = (incentives || [])
      .filter((i) => inRange(i.created_at))
      .reduce((acc, i) => acc + Number(i.amount || 0), 0);

    const paidPayouts = (payouts || [])
      .filter((p) => p.status === 'paid' && inRange(p.created_at))
      .reduce((acc, p) => acc + Number(p.amount || 0), 0);

    const onlineRecharges = (onlineTxs || [])
      .filter((tx) => tx.status === 'paid' && inRange(tx.created_at))
      .reduce((acc, tx) => acc + Number(tx.amount || 0), 0);

    const estimatedGst18 = Math.round(commission * 0.18 * 100) / 100;
    const netProfitBeforeGst = commission - rangedIncentives;

    return {
      rangedRides,
      completed,
      cancelled,
      gmv,
      commission,
      nightSum,
      waitingSum,
      cancelFeeSum,
      cashVolume,
      onlineVolume,
      rangedIncentives,
      paidPayouts,
      onlineRecharges,
      estimatedGst18,
      netProfitBeforeGst,
      vehicleRows: Object.values(byVehicle).sort((a, b) => b.gmv - a.gmv),
    };
  }, [rides, incentives, payouts, onlineTxs, datePreset, customFrom, customTo]);

  const exportCsv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Date_IST',
      'Ride_Code',
      'Status',
      'Booking_Type',
      'Vehicle',
      'Passenger',
      'Passenger_Phone',
      'Captain_Code',
      'Pickup_Address',
      'Drop_Address',
      'Distance_Km',
      'Payment_Method',
      'Payment_Status',
      'Estimated_Fare',
      'Night_Fare',
      'Waiting_Fare',
      'Final_Fare',
      'Platform_Commission',
      'Cancellation_Fee',
      'Captain_Wallet_Delta',
    ];
    const rows = analytics.rangedRides.map((r) => [
      toIstDateKey(r.created_at),
      r.ride_code || '',
      r.status || '',
      r.booking_type || 'ride',
      r.vehicle_category || '',
      r.passenger?.full_name || '',
      r.passenger?.phone || '',
      r.captains?.captain_code || '',
      r.pickup_address || '',
      r.drop_address || '',
      r.actual_distance_km || r.distance_km || 0,
      r.payment_method || '',
      r.payment_status || '',
      r.estimated_fare || 0,
      r.night_fare || 0,
      r.waiting_fare || 0,
      r.final_fare || 0,
      r.commission_amount || 0,
      r.cancellation_fee || 0,
      r.captain_wallet_delta || 0,
    ]);
    const csv = [headers.map(esc).join(','), ...rows.map((row) => row.map(esc).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `goturant_gst_pnl_${datePreset}_${toIstDateKey(new Date().toISOString())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (tab === 'dispatch_fraud') {
    return (
      <div>
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Radio size={17} color="#dc2626" /> Live Dispatch Rescue Desk ({searchingRides.length} Searching • {freeCaptains.length} Free Captains)
              </h3>
              <small style={{ color: '#6b7280' }}>
                If a passenger has been waiting, pick the nearest Free ON-DUTY Captain and 1-click Assign immediately.
              </small>
            </div>
          </div>
          <SearchBar value={dispatchSearch} onChange={setDispatchSearch} placeholder="Search ride code, pickup/drop, or passenger phone..." />
          {searchingRides.length === 0 ? (
            <div style={{ padding: 14, borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', fontWeight: 600 }}>
              All active ride requests are already matched! 0 rides stuck in searching right now.
            </div>
          ) : (
            searchingRides.map((r) => {
              const waitMins = Math.max(0, Math.round((Date.now() - new Date(r.created_at).getTime()) / 60000));
              const matchingCaps = freeCaptains
                .filter((c) => {
                  if (c.vehicle_category === r.vehicle_category) return true;
                  if (c.allow_lower_cab_tiers === false) return false;
                  if (c.vehicle_category === 'cab' && r.vehicle_category === 'cab_non_ac') return true;
                  if (c.vehicle_category === 'cab_suv' && (r.vehicle_category === 'cab' || r.vehicle_category === 'cab_non_ac')) return true;
                  return false;
                })
                .map((c) => ({
                  ...c,
                  distKm: calcKm(r.pickup_lat, r.pickup_lng, c.current_lat, c.current_lng),
                }))
                .sort((a, b) => (a.distKm ?? 999) - (b.distKm ?? 999))
                .slice(0, 6);
              return (
                <div key={r.id} style={{ border: '1px solid #fde68a', background: '#fffbeb', borderRadius: 12, padding: 14, marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <strong>{r.ride_code}</strong> • <span className="badge badge-yellow">{r.vehicle_category}</span>{' '}
                      {r.booking_type === 'parcel' && <span className="badge badge-gray">PARCEL</span>}
                      <div style={{ fontSize: 13, marginTop: 4 }}>
                        <strong>Passenger:</strong> {r.passenger?.full_name || 'Guest'} ({r.passenger?.phone || '-'}) • Est ₹{r.estimated_fare} ({r.payment_method})
                      </div>
                      <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2 }}>
                        From: {r.pickup_address} → {r.drop_address}
                      </div>
                    </div>
                    <span className="badge badge-red">Waiting {waitMins} min</span>
                  </div>
                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px dashed #fcd34d' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: '#92400e' }}>
                      Nearest Free {r.vehicle_category} Captains ({matchingCaps.length}):
                    </div>
                    {matchingCaps.length === 0 ? (
                      <small style={{ color: '#b91c1c' }}>No Free ON-DUTY {r.vehicle_category} captains online right now.</small>
                    ) : (
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {matchingCaps.map((c) => (
                          <div
                            key={c.id}
                            style={{
                              background: '#fff',
                              border: '1px solid #e5e7eb',
                              borderRadius: 10,
                              padding: '8px 10px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                            }}
                          >
                            <div>
                              <strong style={{ fontSize: 13 }}>{c.captain_code}</strong> • {c.profiles?.full_name || 'Captain'}
                              <div style={{ fontSize: 11, color: '#6b7280' }}>
                                {c.distKm !== null ? `${c.distKm} km away` : 'GPS N/A'} • Wallet ₹{c.prepaid_wallet ?? 0}
                              </div>
                            </div>
                            <button
                              className="btn btn-primary"
                              style={{ padding: '6px 10px', fontSize: 12 }}
                              onClick={() => manualAssignRide(r.id, c.id)}
                            >
                              Assign Now
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="card">
          <h3 style={{ margin: 0, fontSize: 16, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <ShieldAlert size={17} color="#dc2626" /> Anti-Fraud, Self-Booking Loops &amp; COD Block Shield
          </h3>
          <small style={{ color: '#6b7280', display: 'block', marginBottom: 12 }}>
            Automatically detects repeated Captain-Passenger loops (24h), excessive cancellations/rejects, and enforces 24h/7d Cooldown or Cash (COD) Block.
          </small>

          {fraudInsights.repeatPairs.length > 0 && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: 12, marginBottom: 14 }}>
              <strong style={{ color: '#991b1b', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <AlertTriangle size={15} /> Potential Fake/Self-Booking Loops (Same Captain + Passenger &ge; 3 times in 24h)
              </strong>
              {fraudInsights.repeatPairs.map((pair) => (
                <div
                  key={pair.key}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    padding: '6px 0',
                    borderTop: '1px solid #fee2e2',
                    fontSize: 13,
                  }}
                >
                  <div>
                    <strong>{pair.captain_code}</strong> ({pair.captain_name}) &harr; <strong>{pair.passenger_name}</strong> ({pair.passenger_phone}) —{' '}
                    <span className="badge badge-red">{pair.count} rides / ₹{pair.totalFare} in 24h</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-red" style={{ fontSize: 12, padding: '5px 9px' }} onClick={() => applyCaptainStrike(pair.captain_id, 24, 'Suspected self-booking loop')}>
                      24h Cooldown Captain
                    </button>
                    <button className="btn btn-outline" style={{ fontSize: 12, padding: '5px 9px' }} onClick={() => togglePassengerCodBlock(pair.passenger_id, true)}>
                      Block Passenger COD
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <SearchBar value={fraudSearch} onChange={setFraudSearch} placeholder="Search any Captain ID, phone, or Passenger name to inspect/strike/block COD..." />

          <h4 style={{ fontSize: 14, margin: '8px 0' }}>Captains — Strikes, Rejects &amp; Cooldown ({fraudInsights.flaggedCaptains.length})</h4>
          <div style={{ overflowX: 'auto', marginBottom: 16 }}>
            <table>
              <thead>
                <tr>
                  <th>Captain</th>
                  <th>Cancels / Rejects</th>
                  <th>Strikes &amp; Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {fraudInsights.flaggedCaptains.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ color: '#6b7280' }}>No high-risk Captains detected. Search above to manually inspect any Captain.</td>
                  </tr>
                ) : (
                  fraudInsights.flaggedCaptains.map((c) => {
                    const isBlocked = c.blocked_until && new Date(c.blocked_until).getTime() > Date.now();
                    return (
                      <tr key={c.id}>
                        <td>
                          <strong>{c.captain_code}</strong> — {c.profiles?.full_name}
                          <br />
                          <small>{c.profiles?.phone}</small>
                        </td>
                        <td>
                          Cancels: <strong>{c.cancel_count || 0}</strong> • Rejects: <strong>{c.reject_count || 0}</strong>
                        </td>
                        <td>
                          Strikes: <strong>{c.strike_count || 0}</strong>{' '}
                          {isBlocked ? (
                            <span className="badge badge-red">Blocked until {new Date(c.blocked_until).toLocaleString()}</span>
                          ) : (
                            <span className="badge badge-green">Active</span>
                          )}
                          {c.block_reason && <div style={{ fontSize: 11, color: '#991b1b' }}>{c.block_reason}</div>}
                        </td>
                        <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button className="btn btn-outline" style={{ fontSize: 12, padding: '5px 8px' }} onClick={() => applyCaptainStrike(c.id, 24, 'High cancellation/abuse warning')}>
                            Strike + 24h Block
                          </button>
                          <button className="btn btn-red" style={{ fontSize: 12, padding: '5px 8px' }} onClick={() => applyCaptainStrike(c.id, 168, '7-Day Fraud/Abuse Suspension')}>
                            7d Suspend
                          </button>
                          {isBlocked && (
                            <button className="btn btn-green" style={{ fontSize: 12, padding: '5px 8px' }} onClick={() => applyCaptainStrike(c.id, 0, '')}>
                              Unblock
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <h4 style={{ fontSize: 14, margin: '8px 0' }}>Passengers — Late Cancels &amp; Cash (COD) Block ({fraudInsights.flaggedPassengers.length})</h4>
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Passenger</th>
                  <th>Cancels &amp; Wallet</th>
                  <th>Cash (COD) Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {fraudInsights.flaggedPassengers.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ color: '#6b7280' }}>No abusive Passengers flagged. Search above by name or phone to block/unblock COD.</td>
                  </tr>
                ) : (
                  fraudInsights.flaggedPassengers.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.full_name || 'Passenger'}</strong>
                        <br />
                        <small>{p.phone}</small>
                      </td>
                      <td>
                        Cancels: <strong>{p.cancel_count || 0}</strong> • Wallet: <strong style={{ color: (p.wallet_balance || 0) < 0 ? '#dc2626' : '#16a34a' }}>₹{p.wallet_balance || 0}</strong>
                      </td>
                      <td>
                        {p.cod_blocked ? (
                          <span className="badge badge-red">COD Blocked (Online/Wallet Only)</span>
                        ) : (
                          <span className="badge badge-green">Cash Allowed</span>
                        )}
                      </td>
                      <td>
                        <button
                          className={`btn ${p.cod_blocked ? 'btn-green' : 'btn-red'}`}
                          style={{ fontSize: 12, padding: '5px 10px' }}
                          onClick={() => togglePassengerCodBlock(p.id, !p.cod_blocked)}
                        >
                          {p.cod_blocked ? (
                            <>
                              <ShieldCheck size={13} /> Restore Cash
                            </>
                          ) : (
                            <>
                              <Ban size={13} /> Block Cash (COD)
                            </>
                          )}
                        </button>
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

  if (tab === 'quests_city_pricing') {
    const isOwner = adminTier === 'owner';
    const submitCampaign = async (e) => {
      e.preventDefault();
      if (!campTitle.trim()) return;
      await createCampaign({
        title: campTitle.trim(),
        campaign_type: campType,
        vehicle_category: campVeh,
        target_rides: campType === 'daily_quest' ? Math.max(1, Number(campTarget) || 5) : 1,
        bonus_amount: Math.max(1, Number(campBonus) || 20),
        start_hour: Math.min(23, Math.max(0, Number(campStartHour) || 0)),
        end_hour: Math.min(23, Math.max(0, Number(campEndHour) || 23)),
        is_active: true,
      });
      setCampTitle('');
    };

    const submitCityPrice = async (e) => {
      e.preventDefault();
      if (!cpCity.trim()) return;
      await upsertCityPricing({
        city: cpCity.trim(),
        district: cpDistrict.trim() || null,
        vehicle_category: cpVeh,
        base_fare: Math.max(1, Number(cpBase) || 12),
        per_km_rate: Math.max(1, Number(cpPerKm) || 6),
        platform_fee: Math.max(0, Number(cpFee) || 0),
        commission_percent: Math.max(0, Number(cpComm) || 12),
        daily_pass_price: Math.max(1, Number(cpPass) || 29),
        is_active: true,
      });
      setCpCity('');
      setCpDistrict('');
    };

    return (
      <div>
        <div className="card" style={{ marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 16, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <Award size={17} color="#ca8a04" /> Captain Incentive Quests &amp; Peak Hour Bonuses ({campaigns.length})
          </h3>
          <small style={{ color: '#6b7280', display: 'block', marginBottom: 12 }}>
            Automatically credited to Captain Wallet inside <code>complete_ride_and_settle_atomic</code> — no manual payout needed!
          </small>

          <form onSubmit={submitCampaign} className="form-grid" style={{ marginBottom: 14, background: '#fefce8', border: '1px solid #fde68a', padding: 12, borderRadius: 12 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Campaign Title</label>
              <input value={campTitle} onChange={(e) => setCampTitle(e.target.value)} placeholder="e.g. Evening Peak Bonus / 5-Ride Quest" required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Type</label>
              <select value={campType} onChange={(e) => setCampType(e.target.value)}>
                <option value="daily_quest">Daily Quest (Complete N rides)</option>
                <option value="peak_bonus">Peak Hour (+₹ per ride)</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Vehicle</label>
              <select value={campVeh} onChange={(e) => setCampVeh(e.target.value)}>
                <option value="all">All Vehicles</option>
                <option value="bike">Bike</option>
                <option value="e_rickshaw">E-Rickshaw</option>
                <option value="auto">Auto</option>
                <option value="cab_non_ac">Cab Non-AC</option>
                <option value="cab">Cab AC</option>
                <option value="cab_suv">Cab SUV (6-7 Seater)</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Bonus (₹)</label>
              <input type="number" min="1" value={campBonus} onChange={(e) => setCampBonus(e.target.value)} />
            </div>
            {campType === 'daily_quest' ? (
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Target Rides Today</label>
                <input type="number" min="1" value={campTarget} onChange={(e) => setCampTarget(e.target.value)} />
              </div>
            ) : (
              <>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700 }}>Start Hour (IST 0-23)</label>
                  <input type="number" min="0" max="23" value={campStartHour} onChange={(e) => setCampStartHour(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700 }}>End Hour (IST 0-23)</label>
                  <input type="number" min="0" max="23" value={campEndHour} onChange={(e) => setCampEndHour(e.target.value)} />
                </div>
              </>
            )}
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                <Plus size={15} /> Launch Campaign
              </button>
            </div>
          </form>

          {campaigns.length === 0 ? (
            <p style={{ color: '#6b7280', fontSize: 13 }}>No incentive campaigns yet. Create one above to boost Captain supply.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Campaign</th>
                    <th>Rule</th>
                    <th>Bonus</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {campaigns.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.title}</strong>
                        <br />
                        <small>{c.vehicle_category === 'all' ? 'All Vehicles' : c.vehicle_category}</small>
                      </td>
                      <td>
                        {c.campaign_type === 'daily_quest'
                          ? `Daily Quest: Complete ${c.target_rides} rides in IST day`
                          : `Peak Hour: ${String(c.start_hour).padStart(2, '0')}:00 – ${String(c.end_hour).padStart(2, '0')}:00 IST`}
                      </td>
                      <td>
                        <strong style={{ color: '#16a34a' }}>+₹{c.bonus_amount}</strong>
                      </td>
                      <td>
                        <span className={`badge ${c.is_active ? 'badge-green' : 'badge-gray'}`}>
                          {c.is_active ? 'Active' : 'Paused'}
                        </span>
                      </td>
                      <td style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-outline" style={{ fontSize: 12, padding: '5px 9px' }} onClick={() => toggleCampaign(c.id, !c.is_active)}>
                          {c.is_active ? 'Pause' : 'Activate'}
                        </button>
                        <button className="btn btn-red" style={{ fontSize: 12, padding: '5px 9px' }} onClick={() => deleteCampaign(c.id)}>
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ margin: 0, fontSize: 16, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <MapPinned size={17} color="#2563eb" /> City &amp; District-Wise Differential Pricing ({cityPricing.length})
          </h3>
          <small style={{ color: '#6b7280', display: 'block', marginBottom: 12 }}>
            Set higher or discounted fares specifically for cities/districts (e.g., Kanpur vs Auraiya vs Sikandra). Overrides global default rates in Passenger App &amp; Website.
          </small>

          {!isOwner && (
            <div style={{ padding: 10, borderRadius: 10, background: '#fef2f2', color: '#991b1b', fontSize: 13, marginBottom: 12 }}>
              Note: View only for Staff. Only Owner Admin can add or modify city pricing rates.
            </div>
          )}

          {isOwner && (
            <form onSubmit={submitCityPrice} className="form-grid" style={{ marginBottom: 14, background: '#eff6ff', border: '1px solid #bfdbfe', padding: 12, borderRadius: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>City / Town *</label>
                <input value={cpCity} onChange={(e) => setCpCity(e.target.value)} placeholder="e.g. Kanpur, Auraiya, Sikandra" required />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>District (Optional)</label>
                <input value={cpDistrict} onChange={(e) => setCpDistrict(e.target.value)} placeholder="e.g. Kanpur Dehat" />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Vehicle</label>
                <select value={cpVeh} onChange={(e) => setCpVeh(e.target.value)}>
                  <option value="bike">Bike</option>
                  <option value="e_rickshaw">E-Rickshaw</option>
                  <option value="auto">Auto</option>
                  <option value="cab_non_ac">Cab Non-AC</option>
                  <option value="cab">Cab AC</option>
                  <option value="cab_suv">Cab SUV (6-7 Seater)</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Base Fare (₹)</label>
                <input type="number" min="1" value={cpBase} onChange={(e) => setCpBase(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Per KM (₹)</label>
                <input type="number" min="1" value={cpPerKm} onChange={(e) => setCpPerKm(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Booking Fee (₹)</label>
                <input type="number" min="0" value={cpFee} onChange={(e) => setCpFee(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Commission (%)</label>
                <input type="number" min="0" max="50" step="0.5" value={cpComm} onChange={(e) => setCpComm(e.target.value)} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>0% Pass Price (₹)</label>
                <input type="number" min="1" value={cpPass} onChange={(e) => setCpPass(e.target.value)} />
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  <Plus size={15} /> Save City Pricing
                </button>
              </div>
            </form>
          )}

          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>City / District</th>
                  <th>Vehicle</th>
                  <th>Rates</th>
                  <th>Status</th>
                  {isOwner && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {cityPricing.length === 0 ? (
                  <tr>
                    <td colSpan={isOwner ? 5 : 4} style={{ color: '#6b7280' }}>
                      No city-specific overrides configured yet. All cities currently use the global Pricing Rules.
                    </td>
                  </tr>
                ) : (
                  cityPricing.map((cp) => (
                    <tr key={cp.id}>
                      <td>
                        <strong>{cp.city}</strong>
                        {cp.district && <div style={{ fontSize: 12, color: '#6b7280' }}>Dist: {cp.district}</div>}
                      </td>
                      <td>
                        <span className="badge badge-yellow">{cp.vehicle_category}</span>
                      </td>
                      <td>
                        Base ₹{cp.base_fare} + ₹{cp.per_km_rate}/km • Fee ₹{cp.platform_fee} • Comm {cp.commission_percent}% • Pass ₹{cp.daily_pass_price}
                      </td>
                      <td>
                        <span className={`badge ${cp.is_active ? 'badge-green' : 'badge-gray'}`}>
                          {cp.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      {isOwner && (
                        <td style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-outline" style={{ fontSize: 12, padding: '5px 9px' }} onClick={() => toggleCityPricing(cp.id, !cp.is_active)}>
                            {cp.is_active ? 'Disable' : 'Enable'}
                          </button>
                          <button className="btn btn-red" style={{ fontSize: 12, padding: '5px 9px' }} onClick={() => deleteCityPricing(cp.id)}>
                            <Trash2 size={13} />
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
      </div>
    );
  }

  if (tab === 'gst_analytics') {
    return (
      <div>
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
                <FileSpreadsheet size={17} color="#16a34a" /> GST, CA Compliance &amp; Business P&amp;L Reports
              </h3>
              <small style={{ color: '#6b7280' }}>
                Section 9(5) / Commission &amp; GMV accounting across Rides, Night/Waiting Fares, Incentives, and PayU Top-ups.
              </small>
            </div>
            <button className="btn btn-green" onClick={exportCsv}>
              <Download size={15} /> Download CA CSV ({analytics.rangedRides.length} rides)
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
            {[
              { id: 'today', label: 'Today (IST)' },
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' },
              { id: 'all', label: 'All Time' },
              { id: 'custom', label: 'Custom Dates' },
            ].map((p) => (
              <button
                key={p.id}
                className={`btn ${datePreset === p.id ? 'btn-primary' : 'btn-outline'}`}
                style={{ fontSize: 12, padding: '6px 12px' }}
                onClick={() => setDatePreset(p.id)}
              >
                {p.label}
              </button>
            ))}
            {datePreset === 'custom' && (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
                <span>to</span>
                <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
              </div>
            )}
          </div>

          <div className="grid-4" style={{ marginBottom: 16 }}>
            <div className="card" style={{ marginBottom: 0 }}>
              <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Gross Ride Volume (GMV)</div>
              <div className="kpi-value">₹{analytics.gmv.toLocaleString('en-IN')}</div>
              <small>{analytics.completed.length} completed / {analytics.cancelled.length} cancelled</small>
            </div>
            <div className="card" style={{ marginBottom: 0 }}>
              <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Platform Commission Earned</div>
              <div className="kpi-value" style={{ color: '#16a34a' }}>₹{analytics.commission.toLocaleString('en-IN')}</div>
              <small>Est. 18% GST on Comm: ₹{analytics.estimatedGst18}</small>
            </div>
            <div className="card" style={{ marginBottom: 0 }}>
              <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Incentives &amp; Net Profit</div>
              <div className="kpi-value" style={{ color: analytics.netProfitBeforeGst >= 0 ? '#2563eb' : '#dc2626' }}>
                ₹{analytics.netProfitBeforeGst.toLocaleString('en-IN')}
              </div>
              <small>Incentives Paid: ₹{analytics.rangedIncentives} • Cancel Fees: ₹{analytics.cancelFeeSum}</small>
            </div>
            <div className="card" style={{ marginBottom: 0 }}>
              <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Payment Mode Split</div>
              <div className="kpi-value" style={{ fontSize: 18 }}>
                Online ₹{analytics.onlineVolume} • Cash ₹{analytics.cashVolume}
              </div>
              <small>PayU Topups: ₹{analytics.onlineRecharges} • Payouts: ₹{analytics.paidPayouts}</small>
            </div>
          </div>

          {(analytics.nightSum > 0 || analytics.waitingSum > 0) && (
            <div style={{ padding: '8px 12px', borderRadius: 10, background: '#fff7ed', border: '1px solid #fed7aa', color: '#9a3412', fontSize: 13, marginBottom: 14 }}>
              Breakdown extras included in GMV — Night Charges: <strong>₹{analytics.nightSum}</strong> • Waiting Fees: <strong>₹{analytics.waitingSum}</strong>
            </div>
          )}

          <h4 style={{ fontSize: 14, marginBottom: 8 }}>Vehicle Category Breakdown</h4>
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Completed Rides</th>
                  <th>Gross GMV</th>
                  <th>Commission Earned</th>
                  <th>Captain Net Share</th>
                </tr>
              </thead>
              <tbody>
                {analytics.vehicleRows.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ color: '#6b7280' }}>No completed rides in this date range.</td>
                  </tr>
                ) : (
                  analytics.vehicleRows.map((row) => (
                    <tr key={row.vehicle}>
                      <td><span className="badge badge-yellow">{row.vehicle}</span></td>
                      <td>{row.rides}</td>
                      <td>₹{row.gmv.toLocaleString('en-IN')}</td>
                      <td style={{ color: '#16a34a', fontWeight: 700 }}>₹{row.commission.toLocaleString('en-IN')}</td>
                      <td>₹{row.captainNet.toLocaleString('en-IN')}</td>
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

  return null;
}
