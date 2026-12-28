import React, { useState } from 'react';
import {
  Lock,
  Shield,
  Sliders,
  KeyRound,
  Gift,
  Smartphone,
  Users,
  Zap,
  Globe,
  CheckCircle2,
} from 'lucide-react';

const VEHICLE_LABELS = {
  bike: 'Bike / Low-Speed E-Scooter',
  e_rickshaw: 'E-Rickshaw',
  auto: 'Auto Rickshaw',
  cab_non_ac: 'Cab Non-AC (Economy 4S)',
  cab: 'Cab AC (Mini / Sedan)',
  cab_suv: 'Cab SUV (6-7 Seater)',
};

export function OwnerVault({
  pricing,
  updatePricingField,
  toggleSubscriptionMode,
  toggleParcelMode,
  promos,
  addPromo,
  togglePromo,
  newPromoCode,
  setNewPromoCode,
  newPromoDiscount,
  setNewPromoDiscount,
  newPromoMax,
  setNewPromoMax,
  settingsForm,
  setSettingsForm,
  saveOwnerSettings,
  secretStatus,
  secretInputs,
  setSecretInputs,
  supabaseUrl,
  adminUsers,
  updateAdminTier,
  createStaffProfile,
}) {
  const [subTab, setSubTab] = useState('pricing'); // pricing | bank_keys | referral_updates | team
  const [staffPhone, setStaffPhone] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffTier, setStaffTier] = useState('staff');

  const updateField = (key, val) => setSettingsForm((prev) => ({ ...prev, [key]: val }));
  const updateSecret = (key, val) => setSecretInputs((prev) => ({ ...prev, [key]: val }));
  const webhookUrl = supabaseUrl
    ? `${supabaseUrl.replace(/\/$/, '')}/functions/v1/payment-webhook`
    : 'Connect Supabase URL first';

  const statusTag = (st) =>
    st?.configured ? (
      <span className="badge badge-green" style={{ marginLeft: 6 }}>
        <CheckCircle2 size={11} /> Saved ({st.hint})
      </span>
    ) : (
      <span className="badge badge-yellow" style={{ marginLeft: 6 }}>
        Not Set
      </span>
    );

  return (
    <div>
      <div
        className="card"
        style={{
          background: '#18181b',
          color: '#fff',
          borderColor: '#ffc107',
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Lock size={20} color="#ffc107" />
          <div>
            <strong style={{ color: '#ffc107' }}>OWNER SECURITY VAULT (V7)</strong>
            <div style={{ fontSize: 12, color: '#d4d4d8' }}>
              Locked for Office Staff — Only Owner controls Bank, Dual Cashfree/RazorpayX Gateway Keys, Auto-Payout Switch, Surge, Limits &amp; Mappls.
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            className={`btn ${subTab === 'pricing' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setSubTab('pricing')}
          >
            <Sliders size={14} /> Pricing, Limits &amp; Surge
          </button>
          <button
            className={`btn ${subTab === 'bank_keys' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setSubTab('bank_keys')}
          >
            <KeyRound size={14} /> Gateway Keys, Contact &amp; Mappls
          </button>
          <button
            className={`btn ${subTab === 'referral_updates' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setSubTab('referral_updates')}
          >
            <Gift size={14} /> Referral &amp; OTA Updates
          </button>
          <button
            className={`btn ${subTab === 'team' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setSubTab('team')}
          >
            <Users size={14} /> Office Team Roles
          </button>
        </div>
      </div>

      {subTab === 'pricing' && (
        <div>
          {/* Global Peak Surge Master Switch (Default OFF = Zero Surge) */}
          <form className="card" onSubmit={saveOwnerSettings} style={{ borderLeft: '4px solid #ef4444', marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h3 style={{ fontSize: 16, marginBottom: 4 }}>
                  <Zap size={16} /> Peak Demand &amp; Surge Master Switch (Default: OFF / Zero Surge)
                </h3>
                <div style={{ fontSize: 12, color: '#6b7280' }}>
                  Keep OFF for Zero Surge launch advantage. Turn ON to show live 1.2x–1.8x multipliers in Captain Demand Map &amp; Peak Fares.
                </div>
              </div>
              <button
                type="button"
                className={`btn ${settingsForm.surge_enabled ? 'btn-red' : 'btn-green'}`}
                onClick={() => updateField('surge_enabled', !settingsForm.surge_enabled)}
              >
                {settingsForm.surge_enabled ? 'Peak Surge: ON (Active)' : 'Zero Surge: OFF (Customer Friendly)'}
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginTop: 12 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>Max Peak Surge Multiplier (1.0 - 2.0)</label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="2.5"
                  className="input"
                  value={settingsForm.max_surge_multiplier ?? 1.5}
                  onChange={(e) => updateField('max_surge_multiplier', Number(e.target.value) || 1.0)}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>Hotspot Demand Threshold (Pending Orders)</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  className="input"
                  value={settingsForm.surge_demand_threshold ?? 3}
                  onChange={(e) => updateField('surge_demand_threshold', Number(e.target.value) || 3)}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Save Surge Control
                </button>
              </div>
            </div>
          </form>

          <form
            onSubmit={saveOwnerSettings}
            style={{
              background: '#fff7ed',
              border: '1px solid #fed7aa',
              borderRadius: 12,
              padding: 14,
              marginBottom: 18,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
              <div>
                <h4 style={{ margin: 0, fontSize: 15, color: '#9a3412' }}>
                  Night Charges, Pickup Waiting Fee &amp; Cancellation Penalty
                </h4>
                <small style={{ color: '#9a3412' }}>
                  Rapido-style late-night multiplier (IST hours), pickup wait-time charge, and late-cancel split to Captain.
                </small>
              </div>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, cursor: 'pointer', color: '#9a3412' }}>
                  <input
                    type="checkbox"
                    checked={!!settingsForm.night_charge_enabled}
                    onChange={(e) => setSettingsForm((s) => ({ ...s, night_charge_enabled: e.target.checked }))}
                    style={{ width: 16, height: 16 }}
                  />
                  Night Charge
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, cursor: 'pointer', color: '#9a3412' }}>
                  <input
                    type="checkbox"
                    checked={!!settingsForm.cancel_fee_enabled}
                    onChange={(e) => setSettingsForm((s) => ({ ...s, cancel_fee_enabled: e.target.checked }))}
                    style={{ width: 16, height: 16 }}
                  />
                  Cancel Penalty
                </label>
              </div>
            </div>
            <div className="form-grid">
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Night Start Hour (IST 0-23)</label>
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={settingsForm.night_start_hour ?? 23}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, night_start_hour: e.target.value }))}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Night End Hour (IST 0-23)</label>
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={settingsForm.night_end_hour ?? 5}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, night_end_hour: e.target.value }))}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Night Extra (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={settingsForm.night_extra_percent ?? 20}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, night_extra_percent: e.target.value }))}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Free Pickup Wait (min)</label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={settingsForm.waiting_free_minutes ?? 3}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, waiting_free_minutes: e.target.value }))}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Waiting Charge (₹/min)</label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={settingsForm.waiting_charge_per_min ?? 2}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, waiting_charge_per_min: e.target.value }))}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Cancel Penalty (₹)</label>
                <input
                  type="number"
                  min="0"
                  max="200"
                  value={settingsForm.cancel_fee_amount ?? 15}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, cancel_fee_amount: e.target.value }))}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700 }}>Captain Share on Cancel (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={settingsForm.cancel_captain_share_percent ?? 50}
                  onChange={(e) => setSettingsForm((s) => ({ ...s, cancel_captain_share_percent: e.target.value }))}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Save Night, Wait &amp; Cancel Rules
                </button>
              </div>
            </div>
          </form>

          <h3 style={{ marginBottom: 10, fontSize: 16 }}>
            Per-KM Rates, Distance Caps &amp; Parcel Pricing by Vehicle
          </h3>
          <div className="grid-2">
            {pricing.map((p) => (
              <div key={p.vehicle_category} className="card" style={{ borderLeft: '4px solid #ffc107' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 6 }}>
                  <div>
                    <strong style={{ fontSize: 16 }}>
                      {VEHICLE_LABELS[p.vehicle_category] || p.vehicle_category.toUpperCase()}
                    </strong>
                    <div style={{ fontSize: 11, color: '#6b7280' }}>Key: {p.vehicle_category}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className={`btn ${p.subscription_mode_enabled ? 'btn-green' : 'btn-outline'}`}
                      onClick={() => toggleSubscriptionMode(p.vehicle_category)}
                    >
                      Pass: {p.subscription_mode_enabled ? 'ON' : 'OFF'}
                    </button>
                    <button
                      className={`btn ${p.parcel_enabled ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => toggleParcelMode(p.vehicle_category)}
                    >
                      Parcel: {p.parcel_enabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Base Fare (₹)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.base_fare}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'base_fare', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Per-KM Rate (₹/km)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.per_km_rate}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'per_km_rate', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Company Commission (%)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.commission_percent}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'commission_percent', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Platform Fee (₹)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.platform_fee}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'platform_fee', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Max Pickup Radius (km)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      max="50"
                      className="input"
                      value={p.max_pickup_radius_km ?? 4}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'max_pickup_radius_km', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Max Trip Distance Cap (km)</label>
                    <input
                      type="number"
                      min="2"
                      max="1500"
                      className="input"
                      value={p.max_trip_distance_km ?? 50}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'max_trip_distance_km', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Daily 0% Pass Price (₹)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.daily_pass_price}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'daily_pass_price', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Vehicle Surge Multiplier</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="2.5"
                      className="input"
                      value={p.surge_multiplier}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'surge_multiplier', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Parcel Base Fare (₹)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.parcel_base_fare ?? 20}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'parcel_base_fare', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Parcel Per-KM Rate (₹)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.parcel_per_km ?? 8}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'parcel_per_km', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Parcel Max Weight (kg)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.parcel_max_weight_kg ?? 15}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'parcel_max_weight_kg', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ marginTop: 14 }}>
            <h3 style={{ marginBottom: 10, fontSize: 16 }}>Promo Coupons</h3>
            <form onSubmit={addPromo} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
              <input
                className="input"
                style={{ width: 170, marginTop: 0 }}
                placeholder="Code (e.g. HOLI25)"
                value={newPromoCode}
                onChange={(e) => setNewPromoCode(e.target.value)}
              />
              <input
                type="number"
                className="input"
                style={{ width: 100, marginTop: 0 }}
                placeholder="% Off"
                value={newPromoDiscount}
                onChange={(e) => setNewPromoDiscount(e.target.value)}
              />
              <input
                type="number"
                className="input"
                style={{ width: 120, marginTop: 0 }}
                placeholder="Max ₹ Off"
                value={newPromoMax}
                onChange={(e) => setNewPromoMax(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">Add Coupon</button>
            </form>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {promos.map((pr) => (
                <button
                  key={pr.code}
                  className={`btn ${pr.is_active ? 'btn-green' : 'btn-outline'}`}
                  onClick={() => togglePromo(pr.code, pr.is_active)}
                >
                  {pr.code} ({pr.discount_percent}% up to ₹{pr.max_discount}) — {pr.is_active ? 'ACTIVE' : 'PAUSED'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'bank_keys' && (
        <form className="card" onSubmit={saveOwnerSettings}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14, padding: 12, background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
            <div>
              <strong style={{ fontSize: 15 }}>Global Auto-Payout Master Switch (All Captains)</strong>
              <div style={{ fontSize: 12, color: '#64748b' }}>
                When ON, Captain withdrawals transfer automatically via Cashfree Payouts or RazorpayX (unless individually Held). Max 2 payouts/24h always enforced.
              </div>
            </div>
            <button
              type="button"
              className={`btn ${settingsForm.global_auto_payout_enabled ? 'btn-green' : 'btn-red'}`}
              onClick={() => updateField('global_auto_payout_enabled', !settingsForm.global_auto_payout_enabled)}
            >
              {settingsForm.global_auto_payout_enabled ? 'GLOBAL AUTO-PAYOUT: ON' : 'GLOBAL AUTO-PAYOUT: OFF (HOLD)'}
            </button>
          </div>

          <h3 style={{ marginBottom: 10, fontSize: 16 }}>
            <Shield size={16} /> Business Profile, Contact Us (Synced Across Apps &amp; Website) &amp; Company Bank
          </h3>
          <div className="grid-2">
            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Company Display Name</label>
              <input
                className="input"
                value={settingsForm.company_name || ''}
                onChange={(e) => updateField('company_name', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Owner Security &amp; Recovery Email</label>
              <input
                type="email"
                className="input"
                placeholder="owner@goturant.dpdns.org"
                value={settingsForm.owner_email || ''}
                onChange={(e) => updateField('owner_email', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Support Email (Shown in Apps, Website &amp; Help)</label>
              <input
                type="email"
                className="input"
                placeholder="support@goturant.dpdns.org"
                value={settingsForm.support_email || 'support@goturant.dpdns.org'}
                onChange={(e) => updateField('support_email', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Support Contact Number (Live Across Apps &amp; Web)</label>
              <input
                className="input"
                placeholder="+919236780472"
                value={settingsForm.support_phone || '+919236780472'}
                onChange={(e) => updateField('support_phone', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Registered Office Address (Live Across Apps &amp; Web)</label>
              <input
                className="input"
                value={settingsForm.office_address || 'Faridapur, Kasolar, Kanpur Dehat, 209715, Uttar Pradesh'}
                onChange={(e) => updateField('office_address', e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Company Merchant UPI ID (Fallback QR)</label>
              <input
                className="input"
                placeholder="goturant@okicici"
                value={settingsForm.company_upi_id || ''}
                onChange={(e) => updateField('company_upi_id', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Captain Negative Credit Limit (-₹)</label>
              <input
                type="number"
                className="input"
                min="0"
                value={settingsForm.captain_credit_limit ?? 100}
                onChange={(e) => updateField('captain_credit_limit', Math.max(0, Number(e.target.value) || 0))}
              />
              <small style={{ color: '#6b7280', fontSize: 11 }}>
                Captains can go ON DUTY from ₹0 down to -₹{settingsForm.captain_credit_limit ?? 100} (blocked past limit until recharged).
              </small>

              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Captain Withdrawal Reserve Lock (₹)</label>
              <input
                type="number"
                className="input"
                min="0"
                value={settingsForm.min_captain_wallet ?? 0}
                onChange={(e) => updateField('min_captain_wallet', Math.max(0, Number(e.target.value) || 0))}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Company Bank Account Holder</label>
              <input
                className="input"
                value={settingsForm.company_bank_holder || ''}
                onChange={(e) => updateField('company_bank_holder', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Company Bank Account Number</label>
              <input
                className="input"
                value={settingsForm.company_bank_account || ''}
                onChange={(e) => updateField('company_bank_account', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Company Bank IFSC Code</label>
              <input
                className="input"
                value={settingsForm.company_bank_ifsc || ''}
                onChange={(e) => updateField('company_bank_ifsc', e.target.value.toUpperCase())}
              />
            </div>
          </div>

          <hr style={{ margin: '18px 0', borderColor: '#e5e7eb' }} />
          <h3 style={{ marginBottom: 8, fontSize: 16 }}>
            <KeyRound size={16} /> Dual Payment Gateway Switch (Cashfree ↔ Razorpay / RazorpayX — Zero APK Rebuild Needed!)
          </h3>
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: 10, marginBottom: 12, fontSize: 12 }}>
            <strong>Webhook URL (Paste in Cashfree OR Razorpay Dashboard):</strong> <code>{webhookUrl}</code>
            <div style={{ marginTop: 4, color: '#1e40af' }}>
              Note: Secret Keys are stored strictly in a server-only private vault via Edge Function (never readable by Passenger/Captain apps). Leave a secret box blank to keep its existing saved secret.
            </div>
          </div>

          <div className="grid-2" style={{ marginBottom: 12 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Active Payment &amp; Payout Gateway</label>
              <select
                className="input"
                value={settingsForm.active_payment_gateway || 'manual'}
                onChange={(e) => updateField('active_payment_gateway', e.target.value)}
              >
                <option value="manual">Manual / Gateway KYC Pending (Temporary Mode)</option>
                <option value="cashfree">Cashfree (Payment Gateway + Cashfree Payouts V2)</option>
                <option value="razorpay">Razorpay (Payment Links + RazorpayX Payouts)</option>
                <option value="payu">PayU (Payment Gateway + Payment Links)</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Gateway Mode / Environment</label>
              <select
                className="input"
                value={settingsForm.payment_env || 'sandbox'}
                onChange={(e) => updateField('payment_env', e.target.value)}
              >
                <option value="sandbox">Sandbox / Test Mode</option>
                <option value="production">Live / Production Money</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="card" style={{ marginBottom: 0, background: '#fafafa' }}>
              <strong style={{ fontSize: 14 }}>Cashfree Credentials (PG + Payouts)</strong>
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>Cashfree App ID (PG)</label>
              <input
                className="input"
                placeholder="TEST... or live App ID"
                value={secretInputs.cashfree_app_id ?? settingsForm.cashfree_app_id ?? ''}
                onChange={(e) => {
                  updateSecret('cashfree_app_id', e.target.value);
                  updateField('cashfree_app_id', e.target.value);
                }}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>
                Cashfree Secret Key (PG) {statusTag(secretStatus?.cashfree_secret_key)}
              </label>
              <input
                type="password"
                className="input"
                placeholder="Paste new Cashfree Secret Key..."
                value={secretInputs.cashfree_secret_key || ''}
                onChange={(e) => updateSecret('cashfree_secret_key', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>
                Cashfree Webhook Secret {statusTag(secretStatus?.cashfree_webhook_secret)}
              </label>
              <input
                type="password"
                className="input"
                placeholder="Optional if separate webhook secret..."
                value={secretInputs.cashfree_webhook_secret || ''}
                onChange={(e) => updateSecret('cashfree_webhook_secret', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>Cashfree Payouts Client ID (if different)</label>
              <input
                className="input"
                placeholder="Optional Payouts Client ID..."
                value={secretInputs.cashfree_payout_client_id ?? secretStatus?.cashfree_payout_client_id ?? ''}
                onChange={(e) => updateSecret('cashfree_payout_client_id', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>
                Cashfree Payouts Secret {statusTag(secretStatus?.cashfree_payout_client_secret)}
              </label>
              <input
                type="password"
                className="input"
                placeholder="Paste Cashfree Payouts Secret..."
                value={secretInputs.cashfree_payout_client_secret || ''}
                onChange={(e) => updateSecret('cashfree_payout_client_secret', e.target.value)}
              />
            </div>

            <div className="card" style={{ marginBottom: 0, background: '#fafafa' }}>
              <strong style={{ fontSize: 14 }}>Razorpay &amp; RazorpayX Fallback Credentials</strong>
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>Razorpay Key ID</label>
              <input
                className="input"
                placeholder="rzp_live_..."
                value={secretInputs.razorpay_key_id ?? settingsForm.razorpay_key_id ?? ''}
                onChange={(e) => {
                  updateSecret('razorpay_key_id', e.target.value);
                  updateField('razorpay_key_id', e.target.value);
                }}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>
                Razorpay Key Secret {statusTag(secretStatus?.razorpay_key_secret)}
              </label>
              <input
                type="password"
                className="input"
                placeholder="Paste Razorpay Key Secret..."
                value={secretInputs.razorpay_key_secret || ''}
                onChange={(e) => updateSecret('razorpay_key_secret', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>
                Razorpay Webhook Secret {statusTag(secretStatus?.razorpay_webhook_secret)}
              </label>
              <input
                type="password"
                className="input"
                placeholder="Paste Razorpay Webhook Secret..."
                value={secretInputs.razorpay_webhook_secret || ''}
                onChange={(e) => updateSecret('razorpay_webhook_secret', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>
                RazorpayX Source Account Number {statusTag(secretStatus?.razorpayx_account_number)}
              </label>
              <input
                type="password"
                className="input"
                placeholder="For Instant RazorpayX Payouts..."
                value={secretInputs.razorpayx_account_number || ''}
                onChange={(e) => updateSecret('razorpayx_account_number', e.target.value)}
              />
            </div>
          </div>

          <div className="card" style={{ marginTop: 12, marginBottom: 0, background: '#fafafa' }}>
            <strong style={{ fontSize: 14 }}>PayU India Credentials (Hosted Checkout + Payment Links)</strong>
            <div style={{ fontSize: 11, color: '#4b5563', marginTop: 4, marginBottom: 8 }}>
              Enter your PayU <strong>Merchant Key &amp; Salt</strong> (works with Hosted Checkout + instant Verify API). Optionally also paste <strong>MID + Client ID + Client Secret</strong> (from PayU &quot;Get Client Details&quot;) for direct Payment Links.
            </div>
            <div className="grid-2">
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>PayU Merchant Key (API Key)</label>
                <input
                  className="input"
                  placeholder="Paste PayU Merchant Key..."
                  value={secretInputs.payu_merchant_key ?? settingsForm.payu_merchant_key ?? secretStatus?.payu_merchant_key ?? ''}
                  onChange={(e) => {
                    updateSecret('payu_merchant_key', e.target.value);
                    updateField('payu_merchant_key', e.target.value);
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>
                  PayU Merchant Salt (32-bit v1) {statusTag(secretStatus?.payu_merchant_salt)}
                </label>
                <input
                  type="password"
                  className="input"
                  placeholder="Paste PayU Merchant Salt..."
                  value={secretInputs.payu_merchant_salt || ''}
                  onChange={(e) => updateSecret('payu_merchant_salt', e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>PayU Merchant ID (MID — Optional for Links)</label>
                <input
                  className="input"
                  placeholder="e.g. 8812345..."
                  value={secretInputs.payu_merchant_id ?? secretStatus?.payu_merchant_id ?? ''}
                  onChange={(e) => updateSecret('payu_merchant_id', e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>
                  PayU Client ID (Get Client Details) {statusTag(secretStatus?.payu_client_id)}
                </label>
                <input
                  className="input"
                  placeholder="Optional PayU OAuth Client ID..."
                  value={secretInputs.payu_client_id || ''}
                  onChange={(e) => updateSecret('payu_client_id', e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>
                  PayU Client Secret {statusTag(secretStatus?.payu_client_secret)}
                </label>
                <input
                  type="password"
                  className="input"
                  placeholder="Optional PayU OAuth Client Secret..."
                  value={secretInputs.payu_client_secret || ''}
                  onChange={(e) => updateSecret('payu_client_secret', e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>PayU Webhook URL (Paste in PayU Developer → Webhooks)</label>
                <input
                  className="input"
                  readOnly
                  value="https://gmcfxpskfzyedtatkygw.supabase.co/functions/v1/payment-webhook"
                  onClick={(e) => e.target.select()}
                />
              </div>
            </div>
          </div>

          <hr style={{ margin: '18px 0', borderColor: '#e5e7eb' }} />
          <h3 style={{ marginBottom: 8, fontSize: 16 }}>
            <Globe size={16} /> Hybrid Mappls (MapmyIndia) + Google + OSM Auto-Fallback
          </h3>
          <div className="grid-2">
            <div>
              <label style={{ fontSize: 11, fontWeight: 700 }}>
                Mappls Static Key (Cloud Console — Recommended) {statusTag(secretStatus?.mappls_static_key)}
              </label>
              <input
                type="password"
                className="input"
                placeholder="Paste Mappls Static Key (XXXX-XXXX-XXXX-XXXX)..."
                value={secretInputs.mappls_static_key || ''}
                onChange={(e) => updateSecret('mappls_static_key', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>
                Mappls OAuth Client ID (Optional) {statusTag(secretStatus?.mappls_client_id)}
              </label>
              <input
                className="input"
                placeholder="Optional OAuth Client ID..."
                value={secretInputs.mappls_client_id || ''}
                onChange={(e) => updateSecret('mappls_client_id', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>
                Mappls OAuth Client Secret (Optional) {statusTag(secretStatus?.mappls_client_secret)}
              </label>
              <input
                type="password"
                className="input"
                placeholder="Optional OAuth Client Secret..."
                value={secretInputs.mappls_client_secret || ''}
                onChange={(e) => updateSecret('mappls_client_secret', e.target.value)}
              />
            </div>
            <div>
              <label style={{ fontSize: 11, fontWeight: 700 }}>Mappls Fallback REST Key (Public / Optional)</label>
              <input
                className="input"
                placeholder="Leave blank if using Static Key Vault above..."
                value={settingsForm.mappls_rest_key || ''}
                onChange={(e) => updateField('mappls_rest_key', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>Google Maps / Places API Key (Optional)</label>
              <input
                className="input"
                placeholder="AIzaSy..."
                value={settingsForm.google_places_api_key || ''}
                onChange={(e) => updateField('google_places_api_key', e.target.value)}
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12, fontWeight: 700 }}>
                <input
                  type="checkbox"
                  checked={Boolean(settingsForm.mappls_enabled)}
                  onChange={(e) => updateField('mappls_enabled', e.target.checked)}
                />
                Enable Mappls Search &amp; Routing (Auto-falls back to OSM if disabled or exhausted)
              </label>
            </div>
          </div>

          <div className="card" style={{ marginTop: 14, background: '#fafafa', border: '1px solid #e4e4e7' }}>
            <h4 style={{ marginBottom: 6, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Zap size={15} /> GoTurant AI Assistant &amp; Safe BGV Hook (Zero Forced Paid APIs)
            </h4>
            <p className="muted" style={{ fontSize: 12, marginBottom: 10 }}>
              GoTurant AI works <strong>₹0 Free</strong> out of the box (checks live wallet, pending PayU links, safety tips &amp; fare answers automatically). Add an optional Gemini or OpenAI key anytime for conversational replies, and optionally connect an authorized KYC/PCC BGV API later.
            </p>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, fontSize: 12, fontWeight: 700 }}>
              <input
                type="checkbox"
                checked={settingsForm.ai_assistant_enabled !== false}
                onChange={(e) => updateField('ai_assistant_enabled', e.target.checked)}
              />
              Enable GoTurant AI Assistant in Passenger &amp; Captain Apps
            </label>
            <div className="grid-2">
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>
                  Optional Google Gemini API Key {statusTag(secretStatus?.ai_gemini_api_key)}
                </label>
                <input
                  type="password"
                  className="input"
                  placeholder="AIza... (Optional — free key from aistudio.google.com/apikey)"
                  value={secretInputs.ai_gemini_api_key ?? ''}
                  onChange={(e) => updateSecret('ai_gemini_api_key', e.target.value)}
                />
                <div style={{ fontSize: 10.5, color: '#6b7280', marginTop: 3 }}>
                  Built-in GoTurant AI answers all app/account queries at ₹0; add a free key from aistudio.google.com/apikey for open-topic AI chat.
                </div>
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>
                  Optional OpenAI API Key {statusTag(secretStatus?.ai_openai_api_key)}
                </label>
                <input
                  type="password"
                  className="input"
                  placeholder="sk-... (Optional backup LLM)"
                  value={secretInputs.ai_openai_api_key ?? ''}
                  onChange={(e) => updateSecret('ai_openai_api_key', e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>
                  Captain KYC / Background Verification Mode
                </label>
                <select
                  className="input"
                  value={secretInputs.bgv_provider ?? secretStatus?.bgv_provider ?? 'manual'}
                  onChange={(e) => updateSecret('bgv_provider', e.target.value)}
                >
                  <option value="manual">Safe Manual + Optional PCC + Self-Declaration (Recommended)</option>
                  <option value="idfy">IDfy Enterprise BGV API (Optional Future)</option>
                  <option value="surepass">Surepass Court/PCC API (Optional Future)</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 700 }}>
                  Optional Authorized BGV API Key {statusTag(secretStatus?.bgv_api_key)}
                </label>
                <input
                  type="password"
                  className="input"
                  placeholder="Paste API key only if upgrading to paid BGV..."
                  value={secretInputs.bgv_api_key ?? ''}
                  onChange={(e) => updateSecret('bgv_api_key', e.target.value)}
                />
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ marginTop: 16 }}>
            Save All Gateway Secrets, Contact Info, AI &amp; Mappls Config Live
          </button>
        </form>
      )}

      {subTab === 'referral_updates' && (
        <form className="card" onSubmit={saveOwnerSettings}>
          <div className="grid-2">
            <div>
              <h3 style={{ marginBottom: 10, fontSize: 16 }}>
                <Gift size={16} /> Custom Referral Bonus Rules (Editable Anytime)
              </h3>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Required Completed Rides to Unlock Referral Bonus (1 or 2)</label>
              <input
                type="number"
                min="1"
                max="10"
                className="input"
                value={settingsForm.referral_required_rides ?? 2}
                onChange={(e) => updateField('referral_required_rides', Number(e.target.value) || 1)}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Passenger Referral Bonus (Added to Passenger Wallet ₹)</label>
              <input
                type="number"
                min="0"
                className="input"
                value={settingsForm.referral_bonus_amount ?? 50}
                onChange={(e) => updateField('referral_bonus_amount', Number(e.target.value) || 0)}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Captain Referral Bonus (Added to Captain Wallet ₹)</label>
              <input
                type="number"
                min="0"
                className="input"
                value={settingsForm.captain_referral_bonus ?? 100}
                onChange={(e) => updateField('captain_referral_bonus', Number(e.target.value) || 0)}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Official Website Booking URL</label>
              <input
                className="input"
                value={settingsForm.web_booking_url || 'https://goturant.dpdns.org'}
                onChange={(e) => updateField('web_booking_url', e.target.value)}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                <h3 style={{ margin: 0, fontSize: 16 }}>
                  <Smartphone size={16} /> In-App OTA Self-Update Control (1–100% Downloader)
                </h3>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ fontSize: 11, padding: '5px 10px' }}
                  onClick={() =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      passenger_latest_version: '2.0.18',
                      passenger_min_version_code: 20,
                      passenger_apk_url:
                        'https://github.com/Charul89/goturant-passenger/releases/download/v2.0.18/goturant-passenger-2.0.18.apk',
                      captain_latest_version: '2.0.16',
                      captain_min_version_code: 18,
                      captain_apk_url:
                        'https://github.com/Charul89/goturant-captain/releases/download/v2.0.16/goturant-captain-2.0.16.apk',
                    }))
                  }
                >
                  Reset Latest APK Links (2.0.18 / 2.0.16)
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11, fontWeight: 700 }}>Passenger Latest Version</label>
                  <input
                    className="input"
                    placeholder="2.0.3"
                    value={settingsForm.passenger_latest_version ?? ''}
                    onChange={(e) => updateField('passenger_latest_version', e.target.value)}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11, fontWeight: 700 }}>Passenger Version Code (Build #)</label>
                  <input
                    type="number"
                    className="input"
                    placeholder="5"
                    value={settingsForm.passenger_min_version_code ?? ''}
                    onChange={(e) =>
                      updateField('passenger_min_version_code', e.target.value === '' ? '' : Number(e.target.value))
                    }
                  />
                </div>
              </div>
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>Passenger Direct APK Download URL (.apk)</label>
              <input
                className="input"
                placeholder="https://github.com/Charul89/goturant-passenger/releases/download/v2.0.3/goturant-passenger-2.0.3.apk"
                value={settingsForm.passenger_apk_url ?? ''}
                onChange={(e) => updateField('passenger_apk_url', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>Passenger Release Notes (What's New)</label>
              <input
                className="input"
                value={settingsForm.passenger_release_notes ?? ''}
                onChange={(e) => updateField('passenger_release_notes', e.target.value)}
              />
              <div style={{ height: 10 }} />
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11, fontWeight: 700 }}>Captain Latest Version</label>
                  <input
                    className="input"
                    placeholder="2.0.3"
                    value={settingsForm.captain_latest_version ?? ''}
                    onChange={(e) => updateField('captain_latest_version', e.target.value)}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11, fontWeight: 700 }}>Captain Version Code</label>
                  <input
                    type="number"
                    className="input"
                    placeholder="5"
                    value={settingsForm.captain_min_version_code ?? ''}
                    onChange={(e) =>
                      updateField('captain_min_version_code', e.target.value === '' ? '' : Number(e.target.value))
                    }
                  />
                </div>
              </div>
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>Captain Direct APK Download URL (.apk)</label>
              <input
                className="input"
                placeholder="https://github.com/Charul89/goturant-captain/releases/download/v2.0.3/goturant-captain-2.0.3.apk"
                value={settingsForm.captain_apk_url ?? ''}
                onChange={(e) => updateField('captain_apk_url', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>Captain Release Notes</label>
              <input
                className="input"
                value={settingsForm.captain_release_notes ?? ''}
                onChange={(e) => updateField('captain_release_notes', e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 16 }}>
            Save Referral &amp; App Update Config
          </button>
        </form>
      )}

      {subTab === 'team' && (
        <div className="grid-2">
          <form
            className="card"
            onSubmit={async (e) => {
              e.preventDefault();
              await createStaffProfile({
                phone: staffPhone,
                fullName: staffName,
                email: staffEmail,
                adminTier: staffTier,
              });
              setStaffPhone('');
              setStaffName('');
              setStaffEmail('');
            }}
          >
            <h3 style={{ marginBottom: 8, fontSize: 16 }}>Add / Assign Office Staff Member</h3>
            <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10 }}>
              1. Create user in Supabase Auth (Email+Password). 2. Register their email &amp; phone below with <strong>staff</strong> tier so Bank/Pricing/Keys remain locked.
            </p>
            <label style={{ fontSize: 12, fontWeight: 700 }}>Staff Full Name</label>
            <input className="input" required value={staffName} onChange={(e) => setStaffName(e.target.value)} />
            <div style={{ height: 8 }} />
            <label style={{ fontSize: 12, fontWeight: 700 }}>Staff Login Email (Must match Supabase Auth)</label>
            <input type="email" className="input" required value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} />
            <div style={{ height: 8 }} />
            <label style={{ fontSize: 12, fontWeight: 700 }}>Staff Mobile</label>
            <input className="input" required value={staffPhone} onChange={(e) => setStaffPhone(e.target.value)} />
            <div style={{ height: 8 }} />
            <label style={{ fontSize: 12, fontWeight: 700 }}>Access Role</label>
            <select className="input" value={staffTier} onChange={(e) => setStaffTier(e.target.value)}>
              <option value="staff">Office Staff (KYC, History, Support Only)</option>
              <option value="owner">Co-Owner (Full Vault Access)</option>
            </select>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>Save Admin Team Member</button>
          </form>

          <div className="card">
            <h3 style={{ marginBottom: 10, fontSize: 16 }}>Admin Panel Access List ({adminUsers.length})</h3>
            {adminUsers.map((u) => (
              <div
                key={u.id}
                style={{
                  padding: '10px 0',
                  borderBottom: '1px solid #e5e7eb',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div>
                  <strong>{u.full_name || 'Admin'}</strong> ({u.admin_tier || 'owner'})
                  <div style={{ fontSize: 12, color: '#6b7280' }}>{u.email || u.phone}</div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => updateAdminTier(u.id, u.admin_tier === 'owner' ? 'staff' : 'owner')}
                  >
                    Switch to {u.admin_tier === 'owner' ? 'Staff' : 'Owner'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
