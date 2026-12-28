import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BadgeCheck,
  Bell,
  CalendarClock,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  Database,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  History,
  KeyRound,
  LifeBuoy,
  Lock,
  LogOut,
  MapPin,
  Package,
  Phone,
  Radio,
  Receipt,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserX,
  Users,
  Wallet,
  XCircle,
  Repeat,
} from 'lucide-react';
import { createSupabaseClient, getStoredSupabaseConfig } from './supabaseClient';
import { SearchBar } from './components/SearchBar';
import { OwnerVault } from './components/OwnerVault';
import { BusinessOpsTabs } from './components/BusinessOpsTabs';
import { LiveRadarTab } from './components/LiveRadarTab';

function calcKmBetween(lat1, lng1, lat2, lng2) {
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

function formatOfflineDuration(iso) {
  if (!iso) return 'Unknown';
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days >= 1) return `${days}d ${hours % 24}h offline`;
  if (hours >= 1) return `${hours}h ${mins % 60}m offline`;
  return `${mins}m offline`;
}

export default function App() {
  const [supabase, setSupabase] = useState(() => createSupabaseClient());
  const [cfgUrl, setCfgUrl] = useState(() => getStoredSupabaseConfig().url);
  const [cfgKey, setCfgKey] = useState(() => getStoredSupabaseConfig().key);

  const [session, setSession] = useState(null);
  const [adminTier, setAdminTier] = useState('staff'); // 'owner' | 'staff'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newOwnerPass, setNewOwnerPass] = useState('');

  const [lang, setLang] = useState('en');
  const [tab, setTab] = useState('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [bannerMsg, setBannerMsg] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState(null);

  // Searches & Filters per tab
  const [overviewSearch, setOverviewSearch] = useState('');
  const [kycSearch, setKycSearch] = useState('');
  const [kycFilter, setKycFilter] = useState('all');
  const [vcSearch, setVcSearch] = useState('');
  const [paySearch, setPaySearch] = useState('');
  const [onlinePaySearch, setOnlinePaySearch] = useState('');
  const [onlinePayFilter, setOnlinePayFilter] = useState('all');
  const [verifyingOrderRef, setVerifyingOrderRef] = useState('');
  const [regionSearch, setRegionSearch] = useState('');
  const [geoLookup, setGeoLookup] = useState(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerFilter, setLedgerFilter] = useState('all');
  const [inactiveSearch, setInactiveSearch] = useState('');
  const [inactiveHours, setInactiveHours] = useState(48); // 24 | 48 | 168 | 720
  const [incompleteSearch, setIncompleteSearch] = useState('');
  const [capHistSearch, setCapHistSearch] = useState('');
  const [passHistSearch, setPassHistSearch] = useState('');
  const [placeSearch, setPlaceSearch] = useState('');
  const [supportSearch, setSupportSearch] = useState('');

  // Database datasets
  const [profiles, setProfiles] = useState([]);
  const [captains, setCaptains] = useState([]);
  const [pricing, setPricing] = useState([]);
  const [rides, setRides] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [topups, setTopups] = useState([]);
  const [vehicleChanges, setVehicleChanges] = useState([]);
  const [promos, setPromos] = useState([]);
  const [localPlaces, setLocalPlaces] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [walletLedger, setWalletLedger] = useState([]);
  const [onlineTxs, setOnlineTxs] = useState([]);
  const [serviceRegions, setServiceRegions] = useState([]);
  const [incentives, setIncentives] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [cityPricing, setCityPricing] = useState([]);
  const [regLevel, setRegLevel] = useState('village');
  const [regState, setRegState] = useState('Uttar Pradesh');
  const [regDistrict, setRegDistrict] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regVillage, setRegVillage] = useState('');
  const [regPincode, setRegPincode] = useState('');
  const [regLat, setRegLat] = useState('');
  const [regLng, setRegLng] = useState('');
  const [regRadius, setRegRadius] = useState('8');
  const [regAllowed, setRegAllowed] = useState(false);
  const [regBlockedVehs, setRegBlockedVehs] = useState([]);
  const [regBanReason, setRegBanReason] = useState('');
  const [settingsForm, setSettingsForm] = useState({ company_name: 'GoTurant' });
  const settingsDirtyRef = useRef(false);
  const handleSettingsChange = useCallback((updater) => {
    settingsDirtyRef.current = true;
    setSettingsForm(updater);
  }, []);

  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoDiscount, setNewPromoDiscount] = useState(15);
  const [newPromoMax, setNewPromoMax] = useState(30);

  const [placeName, setPlaceName] = useState('');
  const [placeArea, setPlaceArea] = useState('');
  const [placeCity, setPlaceCity] = useState('Auraiya');
  const [placeLat, setPlaceLat] = useState('');
  const [placeLng, setPlaceLng] = useState('');
  const [placePopular, setPlacePopular] = useState(false);

  // V7 States: Payout Filter, Private Secrets Status, Telegram-style Broadcasts
  const [payoutFilter, setPayoutFilter] = useState('all'); // all | pending | failed_hold | processing | paid | rejected
  const [secretStatus, setSecretStatus] = useState({});
  const [secretInputs, setSecretInputs] = useState({});
  const [broadcasts, setBroadcasts] = useState([]);
  const [bcTitle, setBcTitle] = useState('');
  const [bcBody, setBcBody] = useState('');
  const [bcTarget, setBcTarget] = useState('captain');
  const [bcPhone, setBcPhone] = useState('');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  const resolveAdminTier = useCallback(
    async (nextSession) => {
      if (!supabase || !nextSession?.user) {
        setAdminTier('staff');
        return;
      }
      const userEmail = (nextSession.user.email || '').trim().toLowerCase();
      const [profRes, setRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, role, admin_tier, email')
          .or(`id.eq.${nextSession.user.id},email.eq.${userEmail}`)
          .limit(1)
          .maybeSingle(),
        supabase.from('app_settings').select('owner_email').eq('id', 1).maybeSingle(),
      ]);

      const ownerEmail = (setRes.data?.owner_email || '').trim().toLowerCase();
      const p = profRes.data;
      if (
        (ownerEmail && ownerEmail === userEmail) ||
        p?.admin_tier === 'owner' ||
        (p?.role === 'admin' && p?.admin_tier === 'none')
      ) {
        setAdminTier('owner');
      } else {
        setAdminTier('staff');
      }
    },
    [supabase]
  );

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session || null);
      if (data.session) resolveAdminTier(data.session);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession((prev) => {
        if (!nextSession) return null;
        if (prev?.user?.id === nextSession.user?.id && event === 'TOKEN_REFRESHED') return prev;
        return nextSession;
      });
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      }
      if (nextSession && event !== 'TOKEN_REFRESHED') resolveAdminTier(nextSession);
    });
    return () => subscription.unsubscribe();
  }, [supabase, resolveAdminTier]);

  const sessionUserId = session?.user?.id || '';

  const loadAllData = useCallback(async (forceResetSettings = false) => {
    if (!supabase || !sessionUserId) return;
    setLoadingData(true);
    try {
      const [
        profRes,
        capRes,
        priceRes,
        rideRes,
        sosRes,
        payRes,
        topupRes,
        vcRes,
        promoRes,
        settingsRes,
        placesRes,
        ticketsRes,
        bcRes,
        ledgerRes,
        onlineTxRes,
        regRes,
        incRes,
        campRes,
        cityPriceRes,
      ] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(500),
        supabase
          .from('captains')
          .select('*, profiles:profile_id(id, full_name, phone, referral_code, created_at, onboarding_stage)')
          .order('updated_at', { ascending: false }),
        supabase.from('pricing_rules').select('*').order('vehicle_category'),
        supabase
          .from('rides')
          .select(
            '*, captains:captain_id(captain_code, vehicle_number, profiles:profile_id(full_name, phone)), passenger:passenger_id(full_name, phone)'
          )
          .order('created_at', { ascending: false })
          .limit(300),
        supabase.from('sos_alerts').select('*').order('created_at', { ascending: false }).limit(30),
        supabase
          .from('payout_requests')
          .select('*, captains:captain_id(captain_code, vehicle_number, auto_payout_override, profiles:profile_id(full_name, phone))')
          .order('created_at', { ascending: false }),
        supabase
          .from('wallet_topup_requests')
          .select('*, profiles:profile_id(full_name, phone), captains:captain_id(captain_code)')
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('vehicle_change_requests')
          .select('*, captains:captain_id(captain_code, vehicle_category, vehicle_number, vehicle_model, profiles:profile_id(full_name, phone))')
          .order('created_at', { ascending: false }),
        supabase.from('promo_codes').select('*').order('code'),
        supabase.from('app_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('local_places').select('*').order('created_at', { ascending: false }),
        supabase.from('support_tickets').select('*').order('created_at', { ascending: false }),
        supabase.from('broadcast_notifications').select('*').order('created_at', { ascending: false }).limit(50),
        supabase
          .from('captain_wallet_transactions')
          .select('*, captains:captain_id(captain_code, vehicle_category, profiles:profile_id(full_name, phone))')
          .order('created_at', { ascending: false })
          .limit(300),
        supabase
          .from('payment_transactions')
          .select('*, profiles:profile_id(full_name, phone), captains:captain_id(captain_code)')
          .order('created_at', { ascending: false })
          .limit(200),
        supabase
          .from('service_regions')
          .select('*')
          .order('updated_at', { ascending: false }),
        supabase
          .from('incentive_transactions')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(300),
        supabase
          .from('incentive_campaigns')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('city_pricing_rules')
          .select('*')
          .order('city', { ascending: true }),
      ]);

      if (profRes.data) setProfiles(profRes.data);
      if (capRes.data) setCaptains(capRes.data);
      if (priceRes.data) setPricing(priceRes.data);
      if (rideRes.data) setRides(rideRes.data);
      if (sosRes.data) setSosAlerts(sosRes.data);
      if (payRes.data) setPayouts(payRes.data);
      if (topupRes.data) setTopups(topupRes.data);
      if (vcRes.data) setVehicleChanges(vcRes.data);
      if (promoRes.data) setPromos(promoRes.data);
      if (placesRes.data) setLocalPlaces(placesRes.data);
      if (ticketsRes.data) setTickets(ticketsRes.data);
      if (settingsRes.data && (!settingsDirtyRef.current || forceResetSettings)) {
        setSettingsForm(settingsRes.data);
        settingsDirtyRef.current = false;
      }
      if (bcRes.data) setBroadcasts(bcRes.data);
      if (ledgerRes.data) setWalletLedger(ledgerRes.data);
      if (onlineTxRes.data) setOnlineTxs(onlineTxRes.data);
      if (regRes.data) setServiceRegions(regRes.data);
      if (incRes?.data) setIncentives(incRes.data);
      if (campRes?.data) setCampaigns(campRes.data);
      if (cityPriceRes?.data) setCityPricing(cityPriceRes.data);

      try {
        const secRes = await supabase.functions.invoke('owner-secrets', {
          body: { action: 'get_status' },
        });
        if (secRes?.data?.ok && secRes.data.status) {
          setSecretStatus(secRes.data.status);
        }
      } catch (_) {}
    } finally {
      setLoadingData(false);
    }
  }, [supabase, sessionUserId]);

  useEffect(() => {
    if (!supabase || !sessionUserId) return;
    loadAllData(false);

    const channel = supabase
      .channel('admin-realtime-v6')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rides' }, () => loadAllData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'captains' }, () => loadAllData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sos_alerts' }, () => loadAllData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payout_requests' }, () => loadAllData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicle_change_requests' }, () => loadAllData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wallet_topup_requests' }, () => loadAllData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'captain_wallet_transactions' }, () => loadAllData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payment_transactions' }, () => loadAllData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_regions' }, () => loadAllData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'incentive_campaigns' }, () => loadAllData(false))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'city_pricing_rules' }, () => loadAllData(false))
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, sessionUserId, loadAllData]);

  const handleSaveSupabaseConfig = (e) => {
    e.preventDefault();
    localStorage.setItem('goturant_supabase_url', cfgUrl.trim());
    localStorage.setItem('goturant_supabase_key', cfgKey.trim());
    setSupabase(createSupabaseClient());
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthError('');
    setAuthInfo('');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setAuthError(error.message);
      setAuthLoading(false);
      return;
    }
    const cleanEmail = (data.user.email || '').trim().toLowerCase();
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, admin_tier')
      .or(`id.eq.${data.user.id},email.eq.${cleanEmail}`)
      .limit(1)
      .maybeSingle();

    if (profile && profile.role !== 'admin') {
      await supabase.auth.signOut();
      setAuthError('Access denied: this account does not have admin role.');
    }
    setAuthLoading(false);
  };

  const handleOwnerForgotPassword = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthError('');
    setAuthInfo('');
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setAuthError('Enter the Owner registered email address.');
      setAuthLoading(false);
      return;
    }
    const { data: eligible, error: rpcErr } = await supabase.rpc('check_owner_reset_eligible', {
      p_email: cleanEmail,
    });
    if (rpcErr || eligible !== true) {
      setAuthError(
        'Forgot Password is locked exclusively for the verified Owner Email. Office Staff must ask the Owner to reset access.'
      );
      setAuthLoading(false);
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: window.location.origin,
    });
    if (error) setAuthError(error.message);
    else setAuthInfo('Owner password recovery link sent strictly to your verified Owner email inbox.');
    setAuthLoading(false);
  };

  const handleSetNewPassword = async (e) => {
    e.preventDefault();
    if (!supabase || newOwnerPass.length < 6) {
      setBannerMsg('New password must be at least 6 characters.');
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newOwnerPass });
    if (error) setBannerMsg(error.message);
    else {
      setRecoveryMode(false);
      setNewOwnerPass('');
      setBannerMsg('Owner password updated securely!');
    }
  };

  const handleLogout = async () => {
    if (!window.confirm('Logout of GoTurant Office Admin Panel?')) return;
    if (supabase) await supabase.auth.signOut();
    setSession(null);
  };

  const approveKyc = async (captainRow, status) => {
    if (!supabase) return;
    const reason = status === 'rejected' ? window.prompt('Enter rejection reason:') || 'Invalid documents' : '';
    const updatePayload = {
      kyc_status: status,
      rejection_reason: reason,
      ...(status === 'approved' ? { kyc_step: 'submitted' } : { duty_status: 'offline' }),
    };
    const { error } = await supabase.from('captains').update(updatePayload).eq('id', captainRow.id);
    if (!error && captainRow.profile_id) {
      await supabase
        .from('profiles')
        .update({
          ...(status === 'approved' ? { role: 'captain' } : {}),
          onboarding_stage: status === 'approved' ? 'approved' : 'kyc_submitted',
        })
        .eq('id', captainRow.profile_id);
    }
    if (error) setBannerMsg(error.message);
    else loadAllData();
  };

  const updateCaptainPayoutOverride = async (captainId, nextOverride) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('captains')
      .update({ auto_payout_override: nextOverride, updated_at: new Date().toISOString() })
      .eq('id', captainId);
    if (error) setBannerMsg(error.message);
    else {
      setBannerMsg(`Updated Captain Auto-Payout override to ${nextOverride.toUpperCase()}.`);
      loadAllData();
    }
  };

  const updateCaptainBgv = async (captainId, nextBgv) => {
    if (!supabase) return;
    const notes = nextBgv === 'flagged'
      ? (window.prompt('Enter compliance / document issue note:') || 'Flagged during Admin review')
      : nextBgv === 'pcc_verified'
        ? 'Police Verification Certificate (PCC) checked'
        : nextBgv === 'clear'
          ? 'KYC compliance verified clean'
          : '';
    const { error } = await supabase
      .from('captains')
      .update({ bgv_status: nextBgv, bgv_notes: notes, updated_at: new Date().toISOString() })
      .eq('id', captainId);
    if (error) setBannerMsg(error.message);
    else {
      setBannerMsg(`Updated Captain compliance status to ${nextBgv.toUpperCase()}.`);
      loadAllData();
    }
  };

  const verifyOnlineTxNow = async (orderRef) => {
    if (!supabase || !orderRef) return;
    setVerifyingOrderRef(orderRef);
    try {
      const { data, error } = await supabase.functions.invoke('verify-payment-order', {
        body: { order_ref: orderRef },
      });
      if (error) {
        setBannerMsg(`Verify failed for ${orderRef}: ${error.message}`);
      } else if (data?.paid) {
        setBannerMsg(`Order ${orderRef} VERIFIED PAID & Wallet/Ride synced live!`);
      } else {
        setBannerMsg(`Order ${orderRef} gateway status: ${data?.status || 'pending'}`);
      }
      await loadAllData();
    } finally {
      setVerifyingOrderRef('');
    }
  };

  const addServiceRegionRule = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    if (!regState.trim() && !regCity.trim() && !regVillage.trim() && !regDistrict.trim() && !regPincode.trim()) {
      setBannerMsg('Enter at least State, District, City, Village, or Pincode.');
      return;
    }
    const latNum = regLat.trim() ? parseFloat(regLat) : null;
    const lngNum = regLng.trim() ? parseFloat(regLng) : null;
    const { error } = await supabase.from('service_regions').insert({
      region_level: regLevel,
      state: regState.trim(),
      district: regDistrict.trim(),
      city: regCity.trim(),
      village_area: regVillage.trim(),
      pincode: regPincode.trim(),
      lat: Number.isNaN(latNum) ? null : latNum,
      lng: Number.isNaN(lngNum) ? null : lngNum,
      radius_km: Math.max(0.5, Number(regRadius) || 8),
      is_allowed: regAllowed,
      blocked_vehicles: regBlockedVehs,
      ban_reason: regAllowed ? '' : (regBanReason.trim() || 'Service restricted in this area due to local regulatory guidelines.'),
    });
    if (error) setBannerMsg(error.message);
    else {
      setBannerMsg('Service region / area permission rule saved live!');
      setRegDistrict('');
      setRegCity('');
      setRegVillage('');
      setRegPincode('');
      setRegLat('');
      setRegLng('');
      setRegBanReason('');
      setRegBlockedVehs([]);
      loadAllData();
    }
  };

  const toggleServiceRegionAllowed = async (row) => {
    if (!supabase) return;
    const nextAllowed = !row.is_allowed;
    let nextReason = row.ban_reason || '';
    if (!nextAllowed) {
      nextReason = window.prompt('Enter ban / restriction notice shown to users in this area:', row.ban_reason || 'Service temporarily restricted in this area due to regulatory guidelines.') || 'Service temporarily restricted in this area.';
    }
    const { error } = await supabase
      .from('service_regions')
      .update({
        is_allowed: nextAllowed,
        ban_reason: nextAllowed ? '' : nextReason,
        updated_at: new Date().toISOString(),
      })
      .eq('id', row.id);
    if (error) setBannerMsg(error.message);
    else {
      setBannerMsg(`Region updated: ${nextAllowed ? 'ALLOWED' : 'BANNED'}`);
      loadAllData();
    }
  };

  const deleteServiceRegionRule = async (id) => {
    if (!supabase) return;
    await supabase.from('service_regions').delete().eq('id', id);
    loadAllData();
  };

  const resolveGeoQuery = useCallback(async (rawQuery, applyToForm = false) => {
    const clean = String(rawQuery || '').trim();
    if (clean.length < 3) {
      setGeoLookup(null);
      setGeoError('');
      return;
    }
    setGeoLoading(true);
    setGeoError('');
    try {
      let state = '';
      let district = '';
      let city = '';
      let village = '';
      let pincode = '';
      let villages = [];
      let lat = null;
      let lng = null;

      if (/^\d{6}$/.test(clean)) {
        pincode = clean;
        try {
          const pRes = await fetch(`https://api.postalpincode.in/pincode/${clean}`);
          const pData = await pRes.json();
          const row = Array.isArray(pData) ? pData[0] : null;
          if (row?.Status === 'Success' && Array.isArray(row.PostOffice) && row.PostOffice.length > 0) {
            const firstPo = row.PostOffice[0];
            state = String(firstPo.State || '').trim();
            district = String(firstPo.District || '').trim();
            city = String(firstPo.Block || firstPo.District || '').trim();
            village = String(firstPo.Name || '').trim();
            villages = Array.from(
              new Set(
                row.PostOffice.flatMap((po) => [po.Name, po.Block, po.District])
                  .map((v) => String(v || '').trim())
                  .filter(Boolean)
              )
            );
          }
        } catch (_) {}
      }

      const nomQuery = district ? `${district}, ${state || 'India'}` : `${clean}, India`;
      try {
        const nRes = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(nomQuery)}&format=jsonv2&addressdetails=1&countrycodes=in&limit=4`
        );
        const nArr = await nRes.json();
        const top = Array.isArray(nArr) && nArr.length > 0 ? nArr[0] : null;
        if (top) {
          lat = Number(top.lat);
          lng = Number(top.lon);
          const a = top.address || {};
          if (!state) state = String(a.state || '').trim();
          if (!district) district = String(a.state_district || a.county || '').trim();
          if (!city) city = String(a.city || a.town || a.county || top.name || '').trim();
          if (!village) village = String(a.village || a.suburb || a.town || '').trim();
          if (!pincode) pincode = String(a.postcode || '').trim();
        }
      } catch (_) {}

      if (villages.length === 0 && !/^\d+$/.test(clean) && clean.length >= 4) {
        try {
          const poRes = await fetch(`https://api.postalpincode.in/postoffice/${encodeURIComponent(clean)}`);
          const poData = await poRes.json();
          const poRow = Array.isArray(poData) ? poData[0] : null;
          if (poRow?.Status === 'Success' && Array.isArray(poRow.PostOffice)) {
            villages = poRow.PostOffice.slice(0, 12).map((p) => `${p.Name} (${p.Pincode})`);
            if (!district && poRow.PostOffice[0]?.District) district = poRow.PostOffice[0].District;
            if (!state && poRow.PostOffice[0]?.State) state = poRow.PostOffice[0].State;
          }
        } catch (_) {}
      }

      if (!district && !city && !state && lat === null) {
        setGeoLookup(null);
        setGeoError(`"${clean}" ke liye koi exact pincode ya area nahi mila — spelling ya nearby city try karein.`);
      } else {
        const result = {
          query: clean.toLowerCase(),
          title: villages.length > 0 ? `${pincode || clean} — ${villages.slice(0, 4).join(', ')}` : clean,
          state,
          district,
          city,
          village,
          pincode,
          villages,
          lat,
          lng,
        };
        setGeoLookup(result);
        if (applyToForm) {
          if (state) setRegState(state);
          if (district) setRegDistrict(district);
          if (city) setRegCity(city);
          if (village) setRegVillage(village);
          if (pincode) setRegPincode(pincode);
          if (lat !== null && lng !== null) {
            setRegLat(lat.toFixed(4));
            setRegLng(lng.toFixed(4));
          }
        }
      }
    } catch (_) {
      setGeoError('Geo lookup unavailable right now.');
    } finally {
      setGeoLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab !== 'regions') return;
    const clean = regionSearch.trim();
    if (clean.length < 3) {
      setGeoLookup(null);
      setGeoError('');
      return;
    }
    const t = setTimeout(() => {
      resolveGeoQuery(clean, false);
    }, 550);
    return () => clearTimeout(t);
  }, [tab, regionSearch, resolveGeoQuery]);

  const reviewVehicleChange = async (reqId, status) => {
    if (!supabase) return;
    const note = status === 'rejected' ? window.prompt('Rejection reason:') || 'Invalid vehicle documents' : 'Approved';
    const { error } = await supabase.rpc('review_vehicle_change_request', {
      p_req_id: reqId,
      p_status: status,
      p_note: note,
    });
    if (error) setBannerMsg(error.message);
    else {
      setBannerMsg(`Vehicle Change Request ${status.toUpperCase()}.`);
      loadAllData();
    }
  };

  const reviewTopup = async (reqId, status) => {
    if (!supabase) return;
    const note = status === 'rejected' ? window.prompt('Rejection reason:') || 'UTR not received in bank' : 'Verified';
    const { error } = await supabase.rpc('review_wallet_topup', {
      p_req_id: reqId,
      p_status: status,
      p_note: note,
    });
    if (error) setBannerMsg(error.message);
    else {
      setBannerMsg(`Top-Up Request ${status.toUpperCase()}.`);
      loadAllData();
    }
  };

  const markPayoutStatus = async (id, status) => {
    if (!supabase) return;
    const { error } = await supabase.rpc('review_payout_request', {
      p_payout_id: id,
      p_status: status,
    });
    if (error) setBannerMsg(error.message);
    else loadAllData();
  };

  const retryAutoPayout = async (payoutId) => {
    if (!supabase) return;
    const res = await supabase.functions.invoke('process-payout', {
      body: { payout_id: payoutId, force_retry: true },
    });
    if (res?.error) {
      setBannerMsg(`Retry error: ${res.error.message}`);
    } else if (res?.data && !res.data.ok) {
      setBannerMsg(`Auto-Payout Failed: ${res.data.error || res.data.reason || 'Unknown API error'}`);
    } else {
      setBannerMsg(`Auto-Payout triggered (${res?.data?.status || 'processing'})!`);
    }
    loadAllData();
  };

  const toggleParcelMode = async (vehicleCategory) => {
    if (!supabase || adminTier !== 'owner') return;
    const target = pricing.find((p) => p.vehicle_category === vehicleCategory);
    if (!target) return;
    await supabase
      .from('pricing_rules')
      .update({ parcel_enabled: !target.parcel_enabled, updated_at: new Date().toISOString() })
      .eq('vehicle_category', vehicleCategory);
    loadAllData();
  };

  const updatePricingField = async (vehicleCategory, field, value) => {
    if (!supabase || adminTier !== 'owner') return;
    const numeric = Number(value);
    setPricing((prev) =>
      prev.map((p) => (p.vehicle_category === vehicleCategory ? { ...p, [field]: numeric } : p))
    );
    await supabase
      .from('pricing_rules')
      .update({ [field]: numeric, updated_at: new Date().toISOString() })
      .eq('vehicle_category', vehicleCategory);
  };

  const toggleSubscriptionMode = async (vehicleCategory) => {
    if (!supabase || adminTier !== 'owner') return;
    const target = pricing.find((p) => p.vehicle_category === vehicleCategory);
    if (!target) return;
    await supabase
      .from('pricing_rules')
      .update({ subscription_mode_enabled: !target.subscription_mode_enabled, updated_at: new Date().toISOString() })
      .eq('vehicle_category', vehicleCategory);
    loadAllData();
  };

  const addPromo = async (e) => {
    e.preventDefault();
    if (!supabase || adminTier !== 'owner') return;
    const clean = newPromoCode.trim().toUpperCase();
    if (!clean) return;
    await supabase.from('promo_codes').upsert({
      code: clean,
      discount_percent: Number(newPromoDiscount) || 10,
      max_discount: Number(newPromoMax) || 30,
      is_active: true,
    });
    setNewPromoCode('');
    loadAllData();
  };

  const togglePromo = async (code, currentActive) => {
    if (!supabase || adminTier !== 'owner') return;
    await supabase.from('promo_codes').update({ is_active: !currentActive }).eq('code', code);
    loadAllData();
  };

  const saveOwnerSettings = async (e) => {
    e.preventDefault();
    if (!supabase || adminTier !== 'owner') {
      setBannerMsg('Owner access required.');
      return;
    }
    const cleanPayload = {
      id: 1,
      ...settingsForm,
      min_captain_wallet: Number.isFinite(Number(settingsForm.min_captain_wallet))
        ? Math.max(0, Number(settingsForm.min_captain_wallet))
        : 0,
      captain_credit_limit: Number.isFinite(Number(settingsForm.captain_credit_limit))
        ? Math.max(0, Number(settingsForm.captain_credit_limit))
        : 100,
      referral_required_rides: Math.max(1, Number(settingsForm.referral_required_rides) || 1),
      referral_bonus_amount: Number(settingsForm.referral_bonus_amount) || 0,
      captain_referral_bonus: Number(settingsForm.captain_referral_bonus) || 0,
      max_surge_multiplier: Math.max(1, Number(settingsForm.max_surge_multiplier) || 1),
      surge_demand_threshold: Math.max(1, Number(settingsForm.surge_demand_threshold) || 3),
      night_charge_enabled: Boolean(settingsForm.night_charge_enabled),
      night_start_hour: Math.min(23, Math.max(0, Number(settingsForm.night_start_hour ?? 23))),
      night_end_hour: Math.min(23, Math.max(0, Number(settingsForm.night_end_hour ?? 5))),
      night_extra_percent: Math.max(0, Number(settingsForm.night_extra_percent ?? 20)),
      waiting_free_minutes: Math.max(0, Number(settingsForm.waiting_free_minutes ?? 3)),
      waiting_charge_per_min: Math.max(0, Number(settingsForm.waiting_charge_per_min ?? 2)),
      cancel_fee_enabled: Boolean(settingsForm.cancel_fee_enabled),
      cancel_fee_amount: Math.max(0, Number(settingsForm.cancel_fee_amount ?? 15)),
      cancel_captain_share_percent: Math.min(100, Math.max(0, Number(settingsForm.cancel_captain_share_percent ?? 50))),
      passenger_latest_version: String(settingsForm.passenger_latest_version || '2.0.18').trim(),
      passenger_min_version_code: Math.max(1, Number(settingsForm.passenger_min_version_code) || 20),
      passenger_apk_url: String(settingsForm.passenger_apk_url || '').trim(),
      captain_latest_version: String(settingsForm.captain_latest_version || '2.0.16').trim(),
      captain_min_version_code: Math.max(1, Number(settingsForm.captain_min_version_code) || 18),
      captain_apk_url: String(settingsForm.captain_apk_url || '').trim(),
      updated_at: new Date().toISOString(),
    };
    const { data: savedRow, error } = await supabase
      .from('app_settings')
      .upsert(cleanPayload)
      .select('*')
      .single();
    if (error) {
      setBannerMsg(`Save failed: ${error.message}`);
      return;
    }
    if (savedRow) {
      settingsDirtyRef.current = false;
      setSettingsForm(savedRow);
    }
    let secretNote = '';
    if (Object.values(secretInputs).some((v) => typeof v === 'string' && v.trim() !== '')) {
      const secRes = await supabase.functions.invoke('owner-secrets', {
        body: { action: 'save_secrets', ...secretInputs },
      });
      if (secRes?.error || !secRes?.data?.ok) {
        secretNote = ` (Warning saving private secrets: ${secRes?.data?.error || secRes?.error?.message})`;
      } else {
        setSecretInputs({});
        secretNote = ' + Encrypted Gateway & Mappls Secrets Vaulted!';
      }
    }
    setBannerMsg(
      `All Owner Settings saved live (Passenger v${savedRow?.passenger_latest_version || cleanPayload.passenger_latest_version}+${savedRow?.passenger_min_version_code || cleanPayload.passenger_min_version_code}, Captain v${savedRow?.captain_latest_version || cleanPayload.captain_latest_version}+${savedRow?.captain_min_version_code || cleanPayload.captain_min_version_code})${secretNote}`
    );
    loadAllData(true);
  };

  const manualAssignRide = async (rideId, captainId) => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('admin_manual_assign_ride', {
      p_ride_id: rideId,
      p_captain_id: captainId,
    });
    if (error) {
      setBannerMsg(`Manual assign error: ${error.message}`);
      return;
    }
    if (data && data !== 'OK') {
      setBannerMsg(String(data));
      return;
    }
    setBannerMsg('Rescue Desk: Captain manually assigned to ride!');
    loadAllData(false);
  };

  const applyCaptainStrike = async (captainId, hours, reason) => {
    if (!supabase) return;
    const target = captains.find((c) => c.id === captainId);
    const isUnblock = Number(hours) <= 0;
    const nextStrikes = isUnblock ? 0 : (target?.strike_count || 0) + 1;
    const blockedUntil = isUnblock ? null : new Date(Date.now() + Number(hours) * 3600 * 1000).toISOString();
    const { error } = await supabase
      .from('captains')
      .update({
        strike_count: nextStrikes,
        blocked_until: blockedUntil,
        block_reason: isUnblock ? null : reason || 'Policy violation cooldown',
        duty_status: isUnblock ? target?.duty_status || 'offline' : 'offline',
        updated_at: new Date().toISOString(),
      })
      .eq('id', captainId);
    if (error) {
      setBannerMsg(`Strike update error: ${error.message}`);
      return;
    }
    setBannerMsg(isUnblock ? 'Captain unblocked and strikes cleared.' : `Captain placed on ${hours}h cooldown (Strike #${nextStrikes}).`);
    loadAllData(false);
  };

  const togglePassengerCodBlock = async (profileId, block) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('profiles')
      .update({ cod_blocked: Boolean(block) })
      .eq('id', profileId);
    if (error) {
      setBannerMsg(`COD toggle error: ${error.message}`);
      return;
    }
    setBannerMsg(block ? 'Passenger blocked from Cash (COD) rides — Online/Wallet only.' : 'Passenger Cash (COD) booking restored.');
    loadAllData(false);
  };

  const createCampaign = async (payload) => {
    if (!supabase) return;
    const { error } = await supabase.from('incentive_campaigns').insert(payload);
    if (error) setBannerMsg(`Campaign error: ${error.message}`);
    else {
      setBannerMsg(`Incentive campaign "${payload.title}" launched!`);
      loadAllData(false);
    }
  };

  const toggleCampaign = async (id, isActive) => {
    if (!supabase) return;
    await supabase.from('incentive_campaigns').update({ is_active: isActive }).eq('id', id);
    loadAllData(false);
  };

  const deleteCampaign = async (id) => {
    if (!supabase) return;
    await supabase.from('incentive_campaigns').delete().eq('id', id);
    loadAllData(false);
  };

  const upsertCityPricing = async (payload) => {
    if (!supabase || adminTier !== 'owner') {
      setBannerMsg('Owner access required.');
      return;
    }
    const existing = cityPricing.find(
      (cp) =>
        cp.city.trim().toLowerCase() === payload.city.trim().toLowerCase() &&
        (cp.district || '').trim().toLowerCase() === (payload.district || '').trim().toLowerCase() &&
        cp.vehicle_category === payload.vehicle_category
    );
    const res = existing
      ? await supabase.from('city_pricing_rules').update(payload).eq('id', existing.id)
      : await supabase.from('city_pricing_rules').insert(payload);
    if (res.error) setBannerMsg(`City pricing error: ${res.error.message}`);
    else {
      setBannerMsg(`Saved pricing override for ${payload.city} (${payload.vehicle_category}).`);
      loadAllData(false);
    }
  };

  const toggleCityPricing = async (id, isActive) => {
    if (!supabase || adminTier !== 'owner') return;
    await supabase.from('city_pricing_rules').update({ is_active: isActive }).eq('id', id);
    loadAllData(false);
  };

  const deleteCityPricing = async (id) => {
    if (!supabase || adminTier !== 'owner') return;
    await supabase.from('city_pricing_rules').delete().eq('id', id);
    loadAllData(false);
  };

  const handleSendBroadcast = async (e) => {
    e.preventDefault();
    if (!supabase || !bcTitle.trim() || !bcBody.trim()) return;
    setSendingBroadcast(true);
    try {
      const res = await supabase.functions.invoke('send-broadcast', {
        body: {
          title: bcTitle.trim(),
          body: bcBody.trim(),
          target_role: bcTarget,
          target_phone: bcTarget === 'single' ? bcPhone.trim() : '',
        },
      });
      if (res?.error || !res?.data?.ok) {
        setBannerMsg(res?.data?.error || res?.error?.message || 'Broadcast failed');
      } else {
        setBannerMsg('Telegram-style notification broadcast sent to target users!');
        setBcTitle('');
        setBcBody('');
        setBcPhone('');
        loadAllData();
      }
    } finally {
      setSendingBroadcast(false);
    }
  };

  const updateAdminTier = async (profileId, nextTier) => {
    if (!supabase || adminTier !== 'owner') return;
    await supabase.from('profiles').update({ admin_tier: nextTier }).eq('id', profileId);
    loadAllData();
  };

  const createStaffProfile = async ({ phone, fullName, email: stEmail, adminTier: tier }) => {
    if (!supabase || adminTier !== 'owner') return;
    const { error } = await supabase.from('profiles').upsert(
      {
        phone: phone.trim(),
        full_name: fullName.trim(),
        email: stEmail.trim().toLowerCase(),
        role: 'admin',
        admin_tier: tier,
      },
      { onConflict: 'phone' }
    );
    setBannerMsg(error ? error.message : `Saved ${fullName} as ${tier}.`);
    loadAllData();
  };

  const resolveSos = async (id) => {
    if (!supabase) return;
    await supabase.from('sos_alerts').update({ status: 'resolved' }).eq('id', id);
    loadAllData();
  };

  const addLocalPlace = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    const latNum = parseFloat(placeLat);
    const lngNum = parseFloat(placeLng);
    if (!placeName.trim() || Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      setBannerMsg('Enter valid Place Name, Latitude, and Longitude.');
      return;
    }
    const { error } = await supabase.from('local_places').insert({
      name: placeName.trim(),
      area: placeArea.trim(),
      city: placeCity.trim() || 'Auraiya',
      lat: latNum,
      lng: lngNum,
      is_popular: placePopular,
    });
    if (error) setBannerMsg(error.message);
    else {
      setPlaceName('');
      setPlaceArea('');
      setPlaceLat('');
      setPlaceLng('');
      setPlacePopular(false);
      loadAllData();
    }
  };

  const deleteLocalPlace = async (id) => {
    if (!supabase) return;
    await supabase.from('local_places').delete().eq('id', id);
    loadAllData();
  };

  const resolveTicket = async (id) => {
    if (!supabase) return;
    const note = window.prompt('Admin resolution note:') || 'Resolved by Office Support';
    await supabase.from('support_tickets').update({ status: 'resolved', admin_note: note }).eq('id', id);
    loadAllData();
  };

  // Derived Datasets
  const captainProfileIds = useMemo(() => new Set(captains.map((c) => c.profile_id)), [captains]);

  const incompleteCaptains = useMemo(() => {
    const q = incompleteSearch.trim().toLowerCase();
    const byProfileId = new Map();

    // 1. Captains rows that started step-by-step KYC checkpoints (even if they reused a Passenger phone!)
    for (const c of captains) {
      const step = c.kyc_step || '';
      const hasSubmittedDocs = Boolean(c.aadhaar_photo_url && c.vehicle_photo_url);
      if (c.kyc_status !== 'approved' && step !== 'submitted' && !hasSubmittedDocs) {
        const pid = c.profile_id;
        byProfileId.set(pid, {
          id: pid,
          full_name: c.kyc_full_name || c.profiles?.full_name || '',
          phone: c.profiles?.phone || '',
          dob: c.kyc_dob || c.dob || '',
          city: c.kyc_city || c.city || '',
          onboarding_stage: step || c.profiles?.onboarding_stage || 'started',
          created_at: c.profiles?.created_at || c.updated_at,
        });
      }
    }

    // 2. Profiles with role = 'captain' or Captain onboarding stages that have no Captain row yet
    for (const p of profiles) {
      const pid = p.id;
      if (captainProfileIds.has(pid) || byProfileId.has(pid)) continue;
      const isCapStage = ['personal_done', 'aadhaar_done', 'dl_vehicle_pending'].includes(
        p.onboarding_stage || ''
      );
      if (p.role !== 'captain' && !isCapStage) continue;
      byProfileId.set(pid, {
        id: pid,
        full_name: p.full_name || '',
        phone: p.phone || '',
        dob: '',
        city: '',
        onboarding_stage: p.onboarding_stage || 'started',
        created_at: p.created_at,
      });
    }

    const combined = Array.from(byProfileId.values());
    if (!q) return combined;
    return combined.filter(
      (p) =>
        (p.full_name || '').toLowerCase().includes(q) ||
        (p.phone || '').toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q) ||
        (p.onboarding_stage || '').toLowerCase().includes(q)
    );
  }, [profiles, captains, captainProfileIds, incompleteSearch]);

  const inactiveCaptains = useMemo(() => {
    const q = inactiveSearch.trim().toLowerCase();
    const minMs = inactiveHours * 3600 * 1000;
    return captains.filter((c) => {
      if (c.kyc_status !== 'approved' || c.duty_status !== 'offline') return false;
      const lastIso = c.last_online_at || c.updated_at || c.profiles?.created_at;
      const diffMs = lastIso ? Date.now() - new Date(lastIso).getTime() : 0;
      if (diffMs < minMs) return false;
      if (!q) return true;
      return (
        (c.captain_code || '').toLowerCase().includes(q) ||
        (c.profiles?.phone || '').toLowerCase().includes(q) ||
        (c.profiles?.full_name || '').toLowerCase().includes(q) ||
        (c.vehicle_number || '').toLowerCase().includes(q)
      );
    });
  }, [captains, inactiveHours, inactiveSearch]);

  const adminUsers = useMemo(
    () => profiles.filter((p) => p.role === 'admin'),
    [profiles]
  );

  const passengersList = useMemo(() => {
    const q = passHistSearch.trim().toLowerCase();
    return profiles
      .filter((p) => p.role === 'passenger')
      .filter((p) => {
        if (!q) return true;
        return (
          (p.phone || '').toLowerCase().includes(q) ||
          (p.full_name || '').toLowerCase().includes(q) ||
          (p.referral_code || '').toLowerCase().includes(q)
        );
      });
  }, [profiles, passHistSearch]);

  if (!supabase) {
    return (
      <div className="login-shell">
        <form className="login-card" onSubmit={handleSaveSupabaseConfig}>
          <div className="brand-pill">
            <Database size={16} /> Connect Supabase Backend
          </div>
          <h2 style={{ fontSize: 21, fontWeight: 900, marginBottom: 8 }}>GoTurant Office Admin</h2>
          <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 14 }}>
            Enter your live Supabase Project URL &amp; Anon Key.
          </p>
          <label style={{ fontSize: 12, fontWeight: 700 }}>Supabase Project URL</label>
          <input
            className="input"
            required
            placeholder="https://xxxxx.supabase.co"
            value={cfgUrl}
            onChange={(e) => setCfgUrl(e.target.value)}
          />
          <div style={{ height: 12 }} />
          <label style={{ fontSize: 12, fontWeight: 700 }}>Supabase Anon Public Key</label>
          <input
            className="input"
            required
            placeholder="eyJhbGciOiJIUzI1NiIs..."
            value={cfgKey}
            onChange={(e) => setCfgKey(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 16, padding: 12 }}>
            Connect Live Database
          </button>
        </form>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="login-shell">
        <form className="login-card" onSubmit={forgotMode ? handleOwnerForgotPassword : handleLogin}>
          <div className="brand-pill">
            <Car size={16} /> GoTurant Office Admin
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 6 }}>
            {forgotMode ? 'Owner Password Recovery' : 'Admin & Staff Sign In'}
          </h2>
          <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 16 }}>
            {forgotMode
              ? 'Restricted strictly to the verified Owner Email inbox for security.'
              : 'Sign in with your Supabase Auth email & password.'}
          </p>
          <label style={{ fontSize: 12, fontWeight: 700 }}>Email Address</label>
          <input
            type="email"
            required
            className="input"
            placeholder="admin@goturant.dpdns.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {!forgotMode && (
            <>
              <div style={{ height: 12 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Password</label>
              <input
                type="password"
                required
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </>
          )}
          {authError && (
            <p style={{ color: '#dc2626', fontSize: 12, fontWeight: 700, marginTop: 8 }}>{authError}</p>
          )}
          {authInfo && (
            <p style={{ color: '#16a34a', fontSize: 12, fontWeight: 700, marginTop: 8 }}>{authInfo}</p>
          )}
          <button
            type="submit"
            disabled={authLoading}
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 16, padding: 12 }}
          >
            {authLoading
              ? 'Please wait...'
              : forgotMode
              ? 'Send Reset Link to Owner Email'
              : 'Sign In to Office Panel'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ width: '100%', marginTop: 10 }}
            onClick={() => {
              setForgotMode(!forgotMode);
              setAuthError('');
              setAuthInfo('');
            }}
          >
            <KeyRound size={14} /> {forgotMode ? 'Back to Sign In' : 'Owner Forgot Password?'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ width: '100%', marginTop: 8 }}
            onClick={() => {
              localStorage.removeItem('goturant_supabase_url');
              localStorage.removeItem('goturant_supabase_key');
              setSupabase(null);
            }}
          >
            Change Supabase Project Config
          </button>
        </form>
      </div>
    );
  }

  const freeCaptains = captains.filter((c) => c.kyc_status === 'approved' && c.duty_status === 'free').length;
  const onRideCaptains = captains.filter((c) => c.duty_status === 'on_ride').length;
  const pendingKyc = captains.filter((c) => c.kyc_status === 'pending').length;
  const pendingVc = vehicleChanges.filter((v) => v.status === 'pending').length;
  const pendingPayments =
    payouts.filter((p) => ['pending', 'failed', 'hold'].includes(p.status)).length +
    topups.filter((t) => t.status === 'pending').length;
  const failedHoldCount = payouts.filter((p) => ['failed', 'hold'].includes(p.status)).length;
  const parcelOrders = rides.filter((r) => r.booking_type === 'parcel');
  const scheduledRides = rides.filter((r) => r.is_scheduled || (r.scheduled_for && r.status !== 'completed'));
  const activeSos = sosAlerts.filter((s) => s.status === 'active');
  const completedRides = rides.filter((r) => r.status === 'completed');
  const totalCommission = completedRides.reduce((sum, r) => sum + (r.commission_amount || 0), 0);
  const totalRevenue = completedRides.reduce((sum, r) => sum + (r.final_fare || 0), 0);

  return (
    <div>
      <header className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ background: '#ffc107', color: '#18181b', padding: '6px 12px', borderRadius: 10, fontWeight: 900 }}>
            {settingsForm.company_name || 'GoTurant'}
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15 }}>
              {lang === 'hi' ? 'ऑफिस एडमिन पैनल' : 'GoTurant Office Dashboard'} •{' '}
              <span className={`badge ${adminTier === 'owner' ? 'badge-green' : 'badge-yellow'}`}>
                {adminTier === 'owner' ? 'OWNER FULL ACCESS' : 'OFFICE STAFF'}
              </span>
            </div>
            <div style={{ fontSize: 11, color: '#86efac' }}>● Connected Live ({session.user?.email})</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-outline" onClick={loadAllData} disabled={loadingData}>
            <RefreshCw size={14} /> {loadingData ? 'Syncing...' : 'Refresh'}
          </button>
          <button className="btn btn-outline" onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}>
            {lang === 'en' ? 'EN | हिं' : 'हिं | EN'}
          </button>
          <button className="btn btn-red" onClick={handleLogout}>
            <LogOut size={15} /> {lang === 'hi' ? 'लॉगआउट' : 'Logout'}
          </button>
        </div>
      </header>

      <main className="container">
        {recoveryMode && adminTier === 'owner' && (
          <form className="card" style={{ borderColor: '#2563eb' }} onSubmit={handleSetNewPassword}>
            <strong>Set New Owner Password</strong>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <input
                type="password"
                className="input"
                style={{ marginTop: 0 }}
                placeholder="Enter new strong password"
                value={newOwnerPass}
                onChange={(e) => setNewOwnerPass(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">Update Password</button>
            </div>
          </form>
        )}

        {bannerMsg && (
          <div className="card" style={{ background: '#ecfdf5', borderColor: '#16a34a' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>{bannerMsg}</span>
              <button className="btn btn-outline" onClick={() => setBannerMsg('')}>Close</button>
            </div>
          </div>
        )}

        {activeSos.map((alert) => (
          <div key={alert.id} className="sos-banner">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#991b1b', fontWeight: 800 }}>
                <ShieldAlert size={20} />
                <span>SOS EMERGENCY — {alert.triggered_by_role.toUpperCase()} ({alert.triggered_by_phone})</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <a
                  className="btn btn-outline"
                  href={`https://www.openstreetmap.org/?mlat=${alert.lat}&mlon=${alert.lng}#map=16/${alert.lat}/${alert.lng}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Live Map <ExternalLink size={13} />
                </a>
                <button className="btn btn-red" onClick={() => resolveSos(alert.id)}>Mark Resolved</button>
              </div>
            </div>
          </div>
        ))}

        {/* Separate Dedicated Navigation Tabs */}
        <div className="tabs">
          <button className={`tab-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
            <Activity size={15} /> Live Fleet
          </button>
          <button className={`tab-btn ${tab === 'live_radar' ? 'active' : ''}`} onClick={() => setTab('live_radar')}>
            <MapPin size={15} /> Live Map Radar
          </button>
          <button className={`tab-btn ${tab === 'kyc' ? 'active' : ''}`} onClick={() => setTab('kyc')}>
            <BadgeCheck size={15} /> Captain KYC ({pendingKyc})
          </button>
          <button className={`tab-btn ${tab === 'vehicle_changes' ? 'active' : ''}`} onClick={() => setTab('vehicle_changes')}>
            <Repeat size={15} /> Vehicle Changes ({pendingVc})
          </button>
          <button className={`tab-btn ${tab === 'payments' ? 'active' : ''}`} onClick={() => setTab('payments')}>
            <Wallet size={15} /> Payments &amp; Payouts ({pendingPayments})
          </button>
          <button className={`tab-btn ${tab === 'online_payments' ? 'active' : ''}`} onClick={() => setTab('online_payments')}>
            <CreditCard size={15} /> Online Orders ({onlineTxs.filter((t) => t.status === 'created').length})
          </button>
          <button className={`tab-btn ${tab === 'wallet_ledger' ? 'active' : ''}`} onClick={() => setTab('wallet_ledger')}>
            <Receipt size={15} /> Commission &amp; Wallet Ledger ({walletLedger.length})
          </button>
          <button className={`tab-btn ${tab === 'regions' ? 'active' : ''}`} onClick={() => setTab('regions')}>
            <Globe size={15} /> Regions, Bans &amp; Village Search ({serviceRegions.filter((r) => !r.is_allowed).length})
          </button>
          <button className={`tab-btn ${tab === 'dispatch_fraud' ? 'active' : ''}`} onClick={() => setTab('dispatch_fraud')}>
            <Radio size={15} /> Rescue &amp; Anti-Fraud ({rides.filter((r) => r.status === 'searching').length})
          </button>
          <button className={`tab-btn ${tab === 'quests_city_pricing' ? 'active' : ''}`} onClick={() => setTab('quests_city_pricing')}>
            <Award size={15} /> Quests &amp; City Pricing ({campaigns.filter((c) => c.is_active).length})
          </button>
          <button className={`tab-btn ${tab === 'gst_analytics' ? 'active' : ''}`} onClick={() => setTab('gst_analytics')}>
            <FileSpreadsheet size={15} /> GST &amp; P&amp;L Reports
          </button>
          <button className={`tab-btn ${tab === 'parcels' ? 'active' : ''}`} onClick={() => setTab('parcels')}>
            <Package size={15} /> Parcels ({parcelOrders.length}) &amp; Scheduled ({scheduledRides.length})
          </button>
          <button className={`tab-btn ${tab === 'broadcasts' ? 'active' : ''}`} onClick={() => setTab('broadcasts')}>
            <Bell size={15} /> Push Broadcasts
          </button>
          <button className={`tab-btn ${tab === 'inactive' ? 'active' : ''}`} onClick={() => setTab('inactive')}>
            <Clock size={15} /> Inactive Captains
          </button>
          <button className={`tab-btn ${tab === 'incomplete' ? 'active' : ''}`} onClick={() => setTab('incomplete')}>
            <UserX size={15} /> Incomplete Accounts ({incompleteCaptains.length})
          </button>
          <button className={`tab-btn ${tab === 'captain_history' ? 'active' : ''}`} onClick={() => setTab('captain_history')}>
            <History size={15} /> Captain History
          </button>
          <button className={`tab-btn ${tab === 'passenger_history' ? 'active' : ''}`} onClick={() => setTab('passenger_history')}>
            <UserCheck size={15} /> Passenger History
          </button>
          <button className={`tab-btn ${tab === 'places' ? 'active' : ''}`} onClick={() => setTab('places')}>
            <MapPin size={15} /> Places ({localPlaces.length})
          </button>
          <button className={`tab-btn ${tab === 'support' ? 'active' : ''}`} onClick={() => setTab('support')}>
            <LifeBuoy size={15} /> Support &amp; Feedback ({tickets.filter((t) => t.status === 'open').length})
          </button>
          {adminTier === 'owner' && (
            <button className={`tab-btn ${tab === 'owner_vault' ? 'active' : ''}`} onClick={() => setTab('owner_vault')}>
              <Lock size={15} /> Owner Vault
            </button>
          )}
        </div>

        {/* 1. LIVE FLEET & RIDES */}
        {tab === 'overview' && (
          <>
            <div className="grid-4">
              <div className="card">
                <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Completed Ride Volume</div>
                <div className="kpi-value">₹{totalRevenue}</div>
              </div>
              <div className="card">
                <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Platform Commission</div>
                <div className="kpi-value" style={{ color: '#16a34a' }}>₹{totalCommission}</div>
              </div>
              <div className="card">
                <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Free ON-DUTY Captains</div>
                <div className="kpi-value" style={{ color: '#2563eb' }}>{freeCaptains}</div>
              </div>
              <div className="card">
                <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Busy ON-RIDE Captains</div>
                <div className="kpi-value" style={{ color: '#f59e0b' }}>{onRideCaptains}</div>
              </div>
            </div>

            <SearchBar value={overviewSearch} onChange={setOverviewSearch} />

            <div className="card">
              <h3 style={{ marginBottom: 10, fontSize: 16 }}>Captain Live Fleet</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID / Captain</th>
                      <th>Vehicle</th>
                      <th>Availability</th>
                      <th>Wallet</th>
                      <th>Total Earned</th>
                    </tr>
                  </thead>
                  <tbody>
                    {captains
                      .filter((c) => {
                        const q = overviewSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          (c.captain_code || '').toLowerCase().includes(q) ||
                          (c.profiles?.full_name || '').toLowerCase().includes(q) ||
                          (c.profiles?.phone || '').toLowerCase().includes(q) ||
                          (c.vehicle_number || '').toLowerCase().includes(q) ||
                          (c.city || '').toLowerCase().includes(q) ||
                          (c.district || '').toLowerCase().includes(q) ||
                          (c.village_area || '').toLowerCase().includes(q) ||
                          (c.pincode || '').toLowerCase().includes(q) ||
                          (c.state || '').toLowerCase().includes(q)
                        );
                      })
                      .map((c) => (
                        <tr key={c.id}>
                          <td>
                            <span className="badge badge-yellow">{c.captain_code || 'GT-NEW'}</span>{' '}
                            <strong>{c.profiles?.full_name || 'Captain'}</strong>
                            <div style={{ fontSize: 11, color: '#6b7280' }}>{c.profiles?.phone || '-'}</div>
                          </td>
                          <td>{c.vehicle_category.toUpperCase()} • {c.vehicle_number}</td>
                          <td>
                            <span className={`badge ${c.duty_status === 'free' ? 'badge-green' : c.duty_status === 'on_ride' ? 'badge-yellow' : 'badge-gray'}`}>
                              {c.duty_status}
                            </span>
                          </td>
                          <td>₹{c.prepaid_wallet}</td>
                          <td style={{ color: '#16a34a', fontWeight: 800 }}>₹{c.total_earnings || 0}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* 2. CAPTAIN KYC */}
        {tab === 'kyc' && (
          <div className="card">
            <h3 style={{ marginBottom: 10, fontSize: 16 }}>
              <Users size={16} /> Captain KYC Verification Desk
            </h3>
            <SearchBar value={kycSearch} onChange={setKycSearch} placeholder="Search Captain ID (GT-1001), Phone, Name or Vehicle..." />
            <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
              {['all', 'pending', 'approved', 'rejected'].map((st) => (
                <button
                  key={st}
                  className={`btn ${kycFilter === st ? 'btn-dark' : 'btn-outline'}`}
                  onClick={() => setKycFilter(st)}
                >
                  {st.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="grid-2">
              {captains
                .filter((c) => (kycFilter === 'all' ? true : c.kyc_status === kycFilter))
                .filter((c) => {
                  const q = kycSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    (c.captain_code || '').toLowerCase().includes(q) ||
                    (c.profiles?.full_name || '').toLowerCase().includes(q) ||
                    (c.profiles?.phone || '').toLowerCase().includes(q) ||
                    (c.vehicle_number || '').toLowerCase().includes(q) ||
                    (c.city || '').toLowerCase().includes(q) ||
                    (c.district || '').toLowerCase().includes(q) ||
                    (c.village_area || '').toLowerCase().includes(q) ||
                    (c.pincode || '').toLowerCase().includes(q) ||
                    (c.state || '').toLowerCase().includes(q)
                  );
                })
                .map((c) => (
                  <div key={c.id} className="card" style={{ marginBottom: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <span className="badge badge-yellow">{c.captain_code || 'GT-NEW'}</span>{' '}
                        <strong>{c.profiles?.full_name || 'Captain'}</strong>
                      </div>
                      <span className={`badge ${c.kyc_status === 'approved' ? 'badge-green' : c.kyc_status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>
                        {c.kyc_status}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                      {c.profiles?.phone} • DOB: {c.dob || '-'} • Area: {[c.village_area, c.city, c.district, c.state, c.pincode].filter(Boolean).join(', ') || '-'} • {c.vehicle_category} • {c.vehicle_model} ({c.vehicle_number})
                    </div>
                    {c.is_low_speed_ev && (
                      <div style={{ marginTop: 6 }}>
                        <span className="badge badge-green">Low-Speed E-Scooter (No Plate)</span> • Chassis: <strong>{c.chassis_number}</strong>
                      </div>
                    )}
                    <div style={{ marginTop: 10, fontSize: 13, background: '#f9fafb', padding: 10, borderRadius: 10 }}>
                      <div>Aadhaar: <strong>{c.aadhaar_number}</strong></div>
                      <div>Father&apos;s Name: <strong>{c.father_name || '-'}</strong> • Thana: <strong>{c.police_station || '-'}</strong> • Self-Decl: <strong>{c.self_declaration_accepted ? '✓ Signed' : '—'}</strong></div>
                      <div>
                        Compliance / PCC:{' '}
                        <span className={`badge ${c.bgv_status === 'pcc_verified' || c.bgv_status === 'clear' ? 'badge-green' : c.bgv_status === 'flagged' ? 'badge-red' : 'badge-yellow'}`}>
                          {String(c.bgv_status || 'not_checked').replace(/_/g, ' ').toUpperCase()}
                        </span>
                        {c.bgv_notes ? <span style={{ fontSize: 11, color: '#4b5563', marginLeft: 6 }}>({c.bgv_notes})</span> : null}
                      </div>
                      <div>DL: <strong>{c.dl_number || 'Not req (EV)'}</strong> • RC: <strong>{c.rc_number || 'Not req (EV)'}</strong></div>
                      <div>Bank: <strong>{c.bank_account_number ? `${c.account_holder_name || ''} • ${c.bank_account_number} (${c.ifsc_code})` : '-'}</strong></div>
                      <div>UPI: <strong>{c.upi_id || '-'}</strong></div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: 8, marginTop: 10 }}>
                      {[
                        ['Photo', c.profile_photo_url],
                        ['Aadhaar F', c.aadhaar_photo_url],
                        ['Aadhaar B', c.aadhaar_back_url],
                        ['DL F', c.dl_photo_url],
                        ['DL B', c.dl_back_url],
                        ['RC F', c.rc_photo_url],
                        ['RC B', c.rc_back_url],
                        ['Vehicle', c.vehicle_photo_url],
                        ['PCC (Opt)', c.pcc_doc_url],
                      ]
                        .filter(([, url]) => Boolean(url))
                        .map(([label, url]) => (
                          <div
                            key={label}
                            onClick={() => setPreviewPhoto({ label, url })}
                            style={{ cursor: 'pointer', border: '1px solid #e5e7eb', borderRadius: 10, padding: 4, textAlign: 'center' }}
                          >
                            <img src={url} alt={label} style={{ width: '100%', height: 60, objectFit: 'cover', borderRadius: 6 }} />
                            <div style={{ fontSize: 11, fontWeight: 700, marginTop: 4 }}>{label}</div>
                          </div>
                        ))}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                      <button className="btn btn-green" onClick={() => approveKyc(c, 'approved')}>
                        <CheckCircle2 size={14} /> Approve KYC
                      </button>
                      <button className="btn btn-red" onClick={() => approveKyc(c, 'rejected')}>
                        <XCircle size={14} /> Reject
                      </button>
                      <select
                        className="input"
                        style={{ width: 'auto', marginTop: 0, padding: '6px 10px', fontSize: 12 }}
                        value={c.bgv_status || 'not_checked'}
                        onChange={(e) => updateCaptainBgv(c.id, e.target.value)}
                      >
                        <option value="not_checked">Compliance: Pending</option>
                        <option value="clear">Compliance: Clear</option>
                        <option value="pcc_verified">Compliance: PCC Verified ✓</option>
                        <option value="flagged">Compliance: Flag Issue</option>
                      </select>
                      <select
                        className="input"
                        style={{ width: 'auto', marginTop: 0, padding: '6px 10px', fontSize: 12 }}
                        value={c.auto_payout_override || 'inherit'}
                        onChange={(e) => updateCaptainPayoutOverride(c.id, e.target.value)}
                      >
                        <option value="inherit">Auto-Payout: Inherit Global</option>
                        <option value="allow">Auto-Payout: FORCE ALLOW</option>
                        <option value="hold">Auto-Payout: HOLD (Manual)</option>
                      </select>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 3. VEHICLE CHANGE REQUESTS (ACCEPT / REJECT) */}
        {tab === 'vehicle_changes' && (
          <div className="card">
            <h3 style={{ marginBottom: 10, fontSize: 16 }}>Captain Vehicle Change Requests</h3>
            <SearchBar value={vcSearch} onChange={setVcSearch} placeholder="Search Captain ID, phone, vehicle number..." />
            {vehicleChanges.length === 0 ? (
              <p style={{ color: '#6b7280', fontSize: 13 }}>No vehicle change requests yet.</p>
            ) : (
              <div className="grid-2">
                {vehicleChanges
                  .filter((vc) => {
                    const q = vcSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (vc.captains?.captain_code || '').toLowerCase().includes(q) ||
                      (vc.captains?.profiles?.phone || '').toLowerCase().includes(q) ||
                      (vc.new_number || '').toLowerCase().includes(q)
                    );
                  })
                  .map((vc) => (
                    <div key={vc.id} className="card" style={{ marginBottom: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{vc.captains?.captain_code} • {vc.captains?.profiles?.full_name || 'Captain'}</strong>
                        <span className={`badge ${vc.status === 'approved' ? 'badge-green' : vc.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>
                          {vc.status}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                        Old: {vc.captains?.vehicle_category} ({vc.captains?.vehicle_number}) → <strong>New: {vc.new_category} • {vc.new_model} ({vc.new_number})</strong>
                      </div>
                      {vc.is_low_speed_ev && <div style={{ fontSize: 12, marginTop: 4 }}>Low-Speed EV • Chassis: {vc.chassis_number}</div>}
                      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                        {[
                          ['New Vehicle', vc.vehicle_photo_url],
                          ['RC Front', vc.rc_front_url],
                          ['RC Back', vc.rc_back_url],
                        ]
                          .filter(([, u]) => Boolean(u))
                          .map(([lbl, url]) => (
                            <img
                              key={lbl}
                              src={url}
                              alt={lbl}
                              onClick={() => setPreviewPhoto({ label: lbl, url })}
                              style={{ width: 84, height: 64, objectFit: 'cover', borderRadius: 8, cursor: 'pointer', border: '1px solid #e5e7eb' }}
                            />
                          ))}
                      </div>
                      {vc.status === 'pending' && (
                        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                          <button className="btn btn-green" onClick={() => reviewVehicleChange(vc.id, 'approved')}>
                            <CheckCircle2 size={14} /> Accept Change
                          </button>
                          <button className="btn btn-red" onClick={() => reviewVehicleChange(vc.id, 'rejected')}>
                            <XCircle size={14} /> Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* 4. PAYMENTS & WITHDRAWALS */}
        {tab === 'payments' && (
          <>
            <SearchBar value={paySearch} onChange={setPaySearch} placeholder="Search by Captain ID, Phone, UPI, Bank A/C or UTR..." />
            <div className="card" style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <strong>Global Auto-Payout Status: </strong>
                <span className={`badge ${settingsForm.global_auto_payout_enabled ? 'badge-green' : 'badge-yellow'}`}>
                  {settingsForm.global_auto_payout_enabled ? 'AUTO ON' : 'MANUAL / HOLD'}
                </span>
                {' • '}
                <strong>Active Gateway: </strong>
                <span className="badge badge-yellow">{String(settingsForm.active_payment_gateway || 'manual').toUpperCase()}</span>
                {failedHoldCount > 0 && (
                  <span className="badge badge-red" style={{ marginLeft: 8 }}>
                    {failedHoldCount} Failed / Hold Payouts Need Attention
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[
                  ['all', 'All'],
                  ['failed_hold', `Failed / Hold (${failedHoldCount})`],
                  ['pending', 'Pending'],
                  ['processing', 'Processing'],
                  ['paid', 'Paid'],
                  ['rejected', 'Rejected'],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    className={`btn ${payoutFilter === k ? 'btn-dark' : 'btn-outline'}`}
                    onClick={() => setPayoutFilter(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <h3 style={{ marginBottom: 10, fontSize: 16 }}>Captain Withdrawal Payouts (24h Max 2 Enforced)</h3>
                {payouts
                  .filter((p) => {
                    if (payoutFilter === 'failed_hold') return p.status === 'failed' || p.status === 'hold';
                    if (payoutFilter !== 'all') return p.status === payoutFilter;
                    return true;
                  })
                  .filter((p) => {
                    const q = paySearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (p.captains?.captain_code || '').toLowerCase().includes(q) ||
                      (p.captains?.profiles?.phone || '').toLowerCase().includes(q) ||
                      (p.upi_id || '').toLowerCase().includes(q) ||
                      (p.bank_account_number || '').toLowerCase().includes(q) ||
                      (p.failure_reason || '').toLowerCase().includes(q)
                    );
                  })
                  .map((p) => (
                    <div key={p.id} style={{ padding: '10px 0', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <strong>₹{p.amount}</strong> → {p.bank_account_number ? `Bank A/C ${p.bank_account_number} (${p.ifsc_code})` : p.upi_id}
                        <div style={{ fontSize: 12, color: '#6b7280' }}>
                          {p.captains?.captain_code} • {p.captains?.profiles?.full_name || 'Captain'} ({p.captains?.profiles?.phone}) • {new Date(p.created_at).toLocaleString()}
                        </div>
                        <div style={{ fontSize: 11, color: '#4b5563', marginTop: 2 }}>
                          Mode: <strong>{String(p.payout_mode || 'manual').toUpperCase()}</strong>
                          {p.gateway_name ? ` (${p.gateway_name})` : ''}
                          {p.gateway_transfer_id ? ` • Ref: ${p.gateway_transfer_id}` : ''}
                        </div>
                        {p.failure_reason && (
                          <div style={{ fontSize: 11, color: '#dc2626', fontWeight: 700, marginTop: 2 }}>
                            Reason: {p.failure_reason}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className={`badge ${p.status === 'paid' ? 'badge-green' : ['pending', 'processing'].includes(p.status) ? 'badge-yellow' : 'badge-red'}`}>
                          {p.status}
                        </span>
                        {['pending', 'failed', 'hold', 'processing'].includes(p.status) && (
                          <>
                            <button className="btn btn-primary" onClick={() => retryAutoPayout(p.id)}>
                              Retry Auto-Payout
                            </button>
                            <button className="btn btn-green" onClick={() => markPayoutStatus(p.id, 'paid')}>
                              Manual Paid
                            </button>
                            <button className="btn btn-red" onClick={() => markPayoutStatus(p.id, 'rejected')}>
                              Reject (Refund)
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
              </div>

              <div className="card">
                <h3 style={{ marginBottom: 10, fontSize: 16 }}>Real Wallet Top-Up UTR Verification</h3>
                {topups.length === 0 ? (
                  <p style={{ color: '#6b7280', fontSize: 13 }}>No pending UPI UTR submissions.</p>
                ) : (
                  topups
                    .filter((t) => {
                      const q = paySearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (t.utr_number || '').toLowerCase().includes(q) ||
                        (t.profiles?.phone || '').toLowerCase().includes(q) ||
                        (t.captains?.captain_code || '').toLowerCase().includes(q)
                      );
                    })
                    .map((t) => (
                      <div key={t.id} style={{ padding: '10px 0', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <div>
                          <strong>₹{t.amount}</strong> • UTR: <strong>{t.utr_number}</strong>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>
                            {t.user_role.toUpperCase()} {t.captains?.captain_code ? `(${t.captains.captain_code})` : ''} • {t.profiles?.full_name || 'User'} ({t.profiles?.phone})
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <span className={`badge ${t.status === 'approved' ? 'badge-green' : t.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>{t.status}</span>
                          {t.status === 'pending' && (
                            <>
                              <button className="btn btn-green" onClick={() => reviewTopup(t.id, 'approved')}>Approve</button>
                              <button className="btn btn-red" onClick={() => reviewTopup(t.id, 'rejected')}>Reject</button>
                            </>
                          )}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          </>
        )}

        {/* 4B. DEDICATED COMMISSION & CAPTAIN WALLET LEDGER */}
        {tab === 'wallet_ledger' && (() => {
          const creditLimitVal = Number(settingsForm.captain_credit_limit ?? 100);
          const negCaptains = captains.filter((c) => Number(c.prepaid_wallet ?? 0) < 0);
          const overLimitCaptains = captains.filter((c) => Number(c.prepaid_wallet ?? 0) < -creditLimitVal);
          const totalCommissionDeducted = walletLedger
            .filter((x) => x.category === 'ride_commission')
            .reduce((s, x) => s + Number(x.amount || 0), 0);
          const totalRecharges = walletLedger
            .filter((x) => x.category === 'wallet_recharge')
            .reduce((s, x) => s + Number(x.amount || 0), 0);
          const filteredLedger = walletLedger.filter((x) => {
            if (ledgerFilter !== 'all' && x.category !== ledgerFilter) return false;
            const q = ledgerSearch.trim().toLowerCase();
            if (!q) return true;
            return (
              (x.captains?.captain_code || '').toLowerCase().includes(q) ||
              (x.captains?.profiles?.full_name || '').toLowerCase().includes(q) ||
              (x.captains?.profiles?.phone || '').toLowerCase().includes(q) ||
              (x.title || '').toLowerCase().includes(q) ||
              (x.reason || '').toLowerCase().includes(q)
            );
          });
          return (
            <>
              <div className="grid-4">
                <div className="card">
                  <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Commission Deducted (Ledger)</div>
                  <div className="kpi-value" style={{ color: '#dc2626' }}>₹{totalCommissionDeducted}</div>
                </div>
                <div className="card">
                  <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Captain Recharges</div>
                  <div className="kpi-value" style={{ color: '#16a34a' }}>₹{totalRecharges}</div>
                </div>
                <div className="card">
                  <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Negative Balance Captains</div>
                  <div className="kpi-value" style={{ color: '#d97706' }}>{negCaptains.length}</div>
                </div>
                <div className="card">
                  <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Blocked Over Credit Limit (-₹{creditLimitVal})</div>
                  <div className="kpi-value" style={{ color: '#dc2626' }}>{overLimitCaptains.length}</div>
                </div>
              </div>

              <div className="card">
                <h3 style={{ marginBottom: 8, fontSize: 16 }}>
                  <Receipt size={16} /> Commission &amp; Wallet Ledger ({filteredLedger.length})
                </h3>
                <SearchBar
                  value={ledgerSearch}
                  onChange={setLedgerSearch}
                  placeholder="Search Captain ID (GT-...), name, phone, Ride code, or deduction reason..."
                />
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                  {[
                    ['all', 'All'],
                    ['ride_commission', 'Cash Commission'],
                    ['online_ride_credit', 'Online Credits'],
                    ['pass_waiver', '0% Pass Waivers'],
                    ['daily_pass', 'Daily Pass'],
                    ['wallet_recharge', 'Wallet Recharges'],
                    ['payout_withdrawal', 'Payouts'],
                    ['payout_refund', 'Payout Refunds'],
                    ['referral_bonus', 'Referrals'],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`btn ${ledgerFilter === key ? 'btn-dark' : 'btn-outline'}`}
                      onClick={() => setLedgerFilter(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {filteredLedger.length === 0 ? (
                  <p style={{ color: '#6b7280', fontSize: 13 }}>No matching Captain wallet ledger entries found.</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Date &amp; Time</th>
                          <th>Captain</th>
                          <th>Category</th>
                          <th>Title &amp; Exact Reason</th>
                          <th>Delta</th>
                          <th>Balance After</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLedger.map((entry) => {
                          const isCredit = entry.tx_type === 'credit';
                          const amt = Number(entry.amount || 0);
                          const bal = Number(entry.balance_after || 0);
                          return (
                            <tr key={entry.id}>
                              <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                                {entry.created_at ? new Date(entry.created_at).toLocaleString() : '—'}
                              </td>
                              <td>
                                <span className="badge badge-yellow">{entry.captains?.captain_code || 'CAP'}</span>{' '}
                                <strong>{entry.captains?.profiles?.full_name || 'Captain'}</strong>
                                <div style={{ fontSize: 11, color: '#6b7280' }}>
                                  {entry.captains?.profiles?.phone || ''}
                                </div>
                              </td>
                              <td>
                                <span className={`badge ${isCredit ? 'badge-green' : amt === 0 ? 'badge-yellow' : 'badge-red'}`}>
                                  {String(entry.category || entry.tx_type || '').replace(/_/g, ' ').toUpperCase()}
                                </span>
                              </td>
                              <td style={{ maxWidth: 360 }}>
                                <strong style={{ fontSize: 13 }}>{entry.title}</strong>
                                <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2 }}>{entry.reason}</div>
                              </td>
                              <td style={{ fontWeight: 900, whiteSpace: 'nowrap', color: amt === 0 ? '#6b7280' : isCredit ? '#16a34a' : '#dc2626' }}>
                                {amt === 0 ? '₹0 (Pass)' : `${isCredit ? '+' : '-'}₹${amt}`}
                              </td>
                              <td style={{ fontWeight: 800, whiteSpace: 'nowrap', color: bal < 0 ? '#dc2626' : '#111827' }}>
                                {bal < 0 ? `-₹${Math.abs(bal)}` : `₹${bal}`}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          );
        })()}

        {/* 4C. ONLINE PAYMENT TRANSACTIONS RECONCILIATION (PAYU / CASHFREE / RAZORPAY) */}
        {tab === 'online_payments' && (() => {
          const filtered = onlineTxs.filter((tx) => {
            if (onlinePayFilter !== 'all' && tx.status !== onlinePayFilter) return false;
            const q = onlinePaySearch.trim().toLowerCase();
            if (!q) return true;
            return (
              (tx.order_ref || '').toLowerCase().includes(q) ||
              (tx.gateway || '').toLowerCase().includes(q) ||
              (tx.purpose || '').toLowerCase().includes(q) ||
              (tx.profiles?.phone || '').toLowerCase().includes(q) ||
              (tx.profiles?.full_name || '').toLowerCase().includes(q) ||
              (tx.captains?.captain_code || '').toLowerCase().includes(q)
            );
          });
          return (
            <div className="card">
              <h3 style={{ marginBottom: 8, fontSize: 16 }}>
                <CreditCard size={16} /> Online Gateway Transactions &amp; Live Sync ({filtered.length})
              </h3>
              <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10 }}>
                If a Passenger or Captain completed a PayU / Cashfree / Razorpay payment and it shows &quot;CREATED&quot;, click <strong>Check Gateway &amp; Sync</strong> to verify directly with PayU and credit their wallet immediately.
              </p>
              <SearchBar
                value={onlinePaySearch}
                onChange={setOnlinePaySearch}
                placeholder="Search Order Ref (GT...), gateway, user name, mobile or Captain ID..."
              />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                {[
                  ['all', 'All'],
                  ['created', 'Pending / Created'],
                  ['paid', 'Paid / Settled'],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={`btn ${onlinePayFilter === k ? 'btn-dark' : 'btn-outline'}`}
                    onClick={() => setOnlinePayFilter(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Order Ref</th>
                      <th>User / Role</th>
                      <th>Purpose</th>
                      <th>Gateway</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((tx) => (
                      <tr key={tx.id}>
                        <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                          {tx.created_at ? new Date(tx.created_at).toLocaleString() : '—'}
                        </td>
                        <td><strong>{tx.order_ref}</strong></td>
                        <td>
                          <strong>{tx.profiles?.full_name || 'User'}</strong>{' '}
                          {tx.captains?.captain_code ? <span className="badge badge-yellow">{tx.captains.captain_code}</span> : null}
                          <div style={{ fontSize: 11, color: '#6b7280' }}>{tx.profiles?.phone || ''}</div>
                        </td>
                        <td style={{ fontSize: 12 }}>{String(tx.purpose || '').replace(/_/g, ' ')}</td>
                        <td><span className="badge badge-gray">{String(tx.gateway || '').toUpperCase()}</span></td>
                        <td style={{ fontWeight: 900 }}>₹{tx.amount}</td>
                        <td>
                          <span className={`badge ${tx.status === 'paid' ? 'badge-green' : 'badge-yellow'}`}>
                            {String(tx.status || '').toUpperCase()}
                          </span>
                        </td>
                        <td>
                          {tx.status !== 'paid' ? (
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={verifyingOrderRef === tx.order_ref}
                              onClick={() => verifyOnlineTxNow(tx.order_ref)}
                            >
                              {verifyingOrderRef === tx.order_ref ? 'Checking...' : 'Check Gateway & Sync'}
                            </button>
                          ) : (
                            <span style={{ fontSize: 11, color: '#16a34a', fontWeight: 700 }}>
                              Synced {tx.gateway_payment_id ? `(${tx.gateway_payment_id})` : '✓'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {/* 4D. STATE / DISTRICT / CITY / VILLAGE PERMISSIONS, GOVT BANS & EXPLORER */}
        {tab === 'regions' && (() => {
          const q = regionSearch.trim().toLowerCase();
          const activeGeo = geoLookup && geoLookup.query === q ? geoLookup : null;
          const geoTokens = activeGeo
            ? [
                activeGeo.pincode,
                activeGeo.district,
                activeGeo.city,
                activeGeo.village,
                activeGeo.state,
                ...(activeGeo.villages || []).slice(0, 15),
              ]
                .map((x) => String(x || '').trim().toLowerCase())
                .filter((x) => x.length >= 3)
            : [];

          const matchesTextOrGeo = (haystackFields, latVal, lngVal) => {
            if (!q) return { matched: true, distKm: null };
            const hay = haystackFields
              .map((x) => String(x || '').toLowerCase())
              .join(' ');
            if (hay.includes(q)) {
              const dist =
                activeGeo && latVal != null && lngVal != null
                  ? calcKmBetween(latVal, lngVal, activeGeo.lat, activeGeo.lng)
                  : null;
              return { matched: true, distKm: dist };
            }
            if (geoTokens.some((tok) => hay.includes(tok))) {
              const dist =
                activeGeo && latVal != null && lngVal != null
                  ? calcKmBetween(latVal, lngVal, activeGeo.lat, activeGeo.lng)
                  : null;
              return { matched: true, distKm: dist };
            }
            if (activeGeo && activeGeo.lat != null && activeGeo.lng != null && latVal != null && lngVal != null) {
              const dist = calcKmBetween(latVal, lngVal, activeGeo.lat, activeGeo.lng);
              if (dist !== null && dist <= 35) {
                return { matched: true, distKm: dist };
              }
            }
            return { matched: false, distKm: null };
          };

          const matchingRegions = serviceRegions.filter((r) =>
            matchesTextOrGeo(
              [r.state, r.district, r.city, r.village_area, r.pincode, r.ban_reason],
              r.lat,
              r.lng
            ).matched
          );

          const matchingCaptains = captains
            .map((c) => {
              const m = matchesTextOrGeo(
                [
                  c.state,
                  c.district,
                  c.city,
                  c.village_area,
                  c.pincode,
                  c.captain_code,
                  c.profiles?.full_name,
                  c.profiles?.phone,
                ],
                c.current_lat,
                c.current_lng
              );
              return m.matched ? { ...c, _searchDistKm: m.distKm } : null;
            })
            .filter(Boolean);

          const matchingPassengers = profiles.filter((p) => {
            if (p.role === 'admin') return false;
            return matchesTextOrGeo([
              p.state,
              p.district,
              p.city,
              p.village_area,
              p.pincode,
              p.full_name,
              p.phone,
            ]).matched;
          });

          return (
            <>
              <div className="card">
                <h3 style={{ marginBottom: 8, fontSize: 16 }}>
                  <Globe size={16} /> Search Any State, District, City, Village or Pincode
                </h3>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <SearchBar
                      value={regionSearch}
                      onChange={setRegionSearch}
                      placeholder="Type Pincode (206122 / 209715), Village (Faridapur), City (Auraiya / Sikandra), District, State or Captain ID..."
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ marginTop: 0, height: 40, whiteSpace: 'nowrap' }}
                    disabled={geoLoading || regionSearch.trim().length < 3}
                    onClick={() => resolveGeoQuery(regionSearch, false)}
                  >
                    {geoLoading ? 'Searching...' : 'Geo Search'}
                  </button>
                </div>
                {geoError && (
                  <p style={{ fontSize: 12, color: '#b45309', marginBottom: 10 }}>{geoError}</p>
                )}
                {activeGeo && (
                  <div
                    style={{
                      background: '#f0fdf4',
                      border: '1px solid #86efac',
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <div style={{ fontSize: 12.5 }}>
                      <strong style={{ color: '#166534' }}>
                        <MapPin size={14} /> Resolved Location: {activeGeo.district || activeGeo.city || activeGeo.query}, {activeGeo.state || 'India'}
                        {activeGeo.pincode ? ` (PIN ${activeGeo.pincode})` : ''}
                      </strong>
                      {activeGeo.villages.length > 0 && (
                        <div style={{ fontSize: 11.5, color: '#15803d', marginTop: 3 }}>
                          Villages / Post Offices: {activeGeo.villages.slice(0, 8).join(', ')}
                          {activeGeo.villages.length > 8 ? ` +${activeGeo.villages.length - 8} more` : ''}
                        </div>
                      )}
                      {activeGeo.lat != null && (
                        <div style={{ fontSize: 11, color: '#4b5563', marginTop: 2 }}>
                          GPS Center: {activeGeo.lat.toFixed(4)}, {activeGeo.lng.toFixed(4)} (Showing matching City/District + Captains within 35 km)
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-dark"
                      onClick={() => {
                        if (activeGeo.state) setRegState(activeGeo.state);
                        if (activeGeo.district) setRegDistrict(activeGeo.district);
                        if (activeGeo.city) setRegCity(activeGeo.city);
                        if (activeGeo.village) setRegVillage(activeGeo.village);
                        if (activeGeo.pincode) setRegPincode(activeGeo.pincode);
                        if (activeGeo.lat != null && activeGeo.lng != null) {
                          setRegLat(activeGeo.lat.toFixed(4));
                          setRegLng(activeGeo.lng.toFixed(4));
                        }
                        setBannerMsg('Area coordinates & details filled into Ban/Permission form!');
                      }}
                    >
                      Use in Ban / Permission Form
                    </button>
                  </div>
                )}
                <div className="grid-4" style={{ marginBottom: 0 }}>
                  <div className="card" style={{ marginBottom: 0, background: '#f8fafc' }}>
                    <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 700 }}>Configured Rules</div>
                    <div className="kpi-value">{matchingRegions.length}</div>
                  </div>
                  <div className="card" style={{ marginBottom: 0, background: '#fef2f2' }}>
                    <div style={{ fontSize: 11, color: '#dc2626', fontWeight: 700 }}>Restricted / Banned Zones</div>
                    <div className="kpi-value" style={{ color: '#dc2626' }}>{matchingRegions.filter((r) => !r.is_allowed).length}</div>
                  </div>
                  <div className="card" style={{ marginBottom: 0, background: '#f0fdf4' }}>
                    <div style={{ fontSize: 11, color: '#16a34a', fontWeight: 700 }}>Captains in Area</div>
                    <div className="kpi-value" style={{ color: '#16a34a' }}>{matchingCaptains.length}</div>
                  </div>
                  <div className="card" style={{ marginBottom: 0, background: '#eff6ff' }}>
                    <div style={{ fontSize: 11, color: '#2563eb', fontWeight: 700 }}>Users in Area</div>
                    <div className="kpi-value" style={{ color: '#2563eb' }}>{matchingPassengers.length}</div>
                  </div>
                </div>
              </div>

              <div className="grid-2">
                <form className="card" onSubmit={addServiceRegionRule}>
                  <h3 style={{ marginBottom: 10, fontSize: 15 }}>Add State / City / Village App Permission or Ban</h3>
                  <div className="grid-2">
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700 }}>Region Level</label>
                      <select className="input" value={regLevel} onChange={(e) => setRegLevel(e.target.value)}>
                        <option value="village">Village / Town / Area</option>
                        <option value="city">City</option>
                        <option value="district">District</option>
                        <option value="state">State</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700 }}>App Permission Status</label>
                      <select
                        className="input"
                        value={regAllowed ? 'allow' : 'ban'}
                        onChange={(e) => setRegAllowed(e.target.value === 'allow')}
                      >
                        <option value="ban">RESTRICTED / BANNED (Block Rides &amp; Duty)</option>
                        <option value="allow">ALLOWED / PERMITTED</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700 }}>State</label>
                      <input className="input" placeholder="e.g. Uttar Pradesh" value={regState} onChange={(e) => setRegState(e.target.value)} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700 }}>District</label>
                      <input className="input" placeholder="e.g. Kanpur Dehat" value={regDistrict} onChange={(e) => setRegDistrict(e.target.value)} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700 }}>City / Tehsil</label>
                      <input className="input" placeholder="e.g. Sikandra / Auraiya" value={regCity} onChange={(e) => setRegCity(e.target.value)} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700 }}>Village / Area Name</label>
                      <input className="input" placeholder="e.g. Faridapur / Kasolar" value={regVillage} onChange={(e) => setRegVillage(e.target.value)} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700 }}>Pincode (Optional — click Fill to auto-detect)</label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input className="input" placeholder="e.g. 206122" value={regPincode} onChange={(e) => setRegPincode(e.target.value)} />
                        <button
                          type="button"
                          className="btn btn-outline"
                          disabled={geoLoading || !(regPincode || regVillage || regCity)}
                          onClick={() => resolveGeoQuery(regPincode || regVillage || regCity || regDistrict, true)}
                        >
                          Fill
                        </button>
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700 }}>GPS Radius (km, Optional)</label>
                      <input type="number" step="0.5" className="input" value={regRadius} onChange={(e) => setRegRadius(e.target.value)} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700 }}>Optional Center Lat</label>
                      <input className="input" placeholder="26.4650" value={regLat} onChange={(e) => setRegLat(e.target.value)} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700 }}>Optional Center Lng</label>
                      <input className="input" placeholder="79.5150" value={regLng} onChange={(e) => setRegLng(e.target.value)} />
                    </div>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Optionally Block Specific Vehicles Only (or leave unchecked to block ALL when Banned)</label>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                      {['bike', 'e_rickshaw', 'auto', 'cab_non_ac', 'cab', 'cab_suv'].map((v) => (
                        <label key={v} style={{ fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <input
                            type="checkbox"
                            checked={regBlockedVehs.includes(v)}
                            onChange={(e) => {
                              if (e.target.checked) setRegBlockedVehs([...regBlockedVehs, v]);
                              else setRegBlockedVehs(regBlockedVehs.filter((x) => x !== v));
                            }}
                          />
                          {v.toUpperCase()}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div style={{ height: 8 }} />
                  <label style={{ fontSize: 11, fontWeight: 700 }}>Ban / Notice Message (Shown to Passenger &amp; Captain App)</label>
                  <input
                    className="input"
                    placeholder="e.g. Service temporarily paused due to local Govt / RTO order."
                    value={regBanReason}
                    onChange={(e) => setRegBanReason(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
                    Save Region Permission / Ban Rule
                  </button>
                </form>

                <div className="card">
                  <h3 style={{ marginBottom: 10, fontSize: 15 }}>Active Area Permissions &amp; Govt Restrictions ({matchingRegions.length})</h3>
                  {matchingRegions.length === 0 ? (
                    <p style={{ fontSize: 12, color: '#6b7280' }}>No restriction rules configured yet. All regions are currently permitted.</p>
                  ) : (
                    matchingRegions.map((r) => (
                      <div key={r.id} style={{ padding: '10px 0', borderBottom: '1px solid #e5e7eb' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <div>
                            <span className={`badge ${r.is_allowed ? 'badge-green' : 'badge-red'}`}>
                              {r.is_allowed ? 'PERMITTED' : 'BANNED / RESTRICTED'}
                            </span>{' '}
                            <span className="badge badge-gray">{String(r.region_level || 'city').toUpperCase()}</span>{' '}
                            <strong>{[r.village_area, r.city, r.district, r.state].filter(Boolean).join(', ')}</strong>
                            {r.pincode ? ` (${r.pincode})` : ''}
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button type="button" className={`btn ${r.is_allowed ? 'btn-red' : 'btn-green'}`} onClick={() => toggleServiceRegionAllowed(r)}>
                              {r.is_allowed ? 'Ban Area' : 'Allow Area'}
                            </button>
                            <button type="button" className="btn btn-outline" onClick={() => deleteServiceRegionRule(r.id)}>
                              Delete
                            </button>
                          </div>
                        </div>
                        {!r.is_allowed && r.ban_reason && (
                          <div style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>{r.ban_reason}</div>
                        )}
                        {Array.isArray(r.blocked_vehicles) && r.blocked_vehicles.length > 0 && (
                          <div style={{ fontSize: 11, color: '#4b5563', marginTop: 2 }}>
                            Restricted Vehicles: <strong>{r.blocked_vehicles.join(', ').toUpperCase()}</strong>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="card">
                <h3 style={{ marginBottom: 8, fontSize: 15 }}>
                  Captains &amp; Users in Matching Village / City / State ({matchingCaptains.length} Captains • {matchingPassengers.length} Users)
                </h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Role / ID</th>
                        <th>Name &amp; Mobile</th>
                        <th>Village / City / District / State</th>
                        <th>Vehicle / Duty</th>
                        <th>Status / Wallet</th>
                      </tr>
                    </thead>
                    <tbody>
                      {matchingCaptains.slice(0, 80).map((c) => (
                        <tr key={`cap-${c.id}`}>
                          <td><span className="badge badge-yellow">{c.captain_code}</span> CAPTAIN</td>
                          <td>
                            <strong>{c.profiles?.full_name || 'Captain'}</strong>
                            <div style={{ fontSize: 11, color: '#6b7280' }}>{c.profiles?.phone || '-'}</div>
                          </td>
                          <td style={{ fontSize: 12 }}>
                            {[c.village_area, c.city, c.district, c.state, c.pincode].filter(Boolean).join(', ') || '—'}
                            {c._searchDistKm != null && (
                              <div style={{ fontSize: 11, color: '#2563eb', fontWeight: 700 }}>
                                {c._searchDistKm} km from searched location
                              </div>
                            )}
                          </td>
                          <td style={{ fontSize: 12 }}>{c.vehicle_category} • {c.duty_status}</td>
                          <td style={{ fontWeight: 700 }}>{c.kyc_status} • ₹{c.prepaid_wallet}</td>
                        </tr>
                      ))}
                      {matchingPassengers.slice(0, 60).map((p) => (
                        <tr key={`usr-${p.id}`}>
                          <td><span className="badge badge-gray">USER</span></td>
                          <td>
                            <strong>{p.full_name || 'Passenger'}</strong>
                            <div style={{ fontSize: 11, color: '#6b7280' }}>{p.phone || '-'}</div>
                          </td>
                          <td style={{ fontSize: 12 }}>
                            {[p.village_area, p.city, p.district, p.state, p.pincode].filter(Boolean).join(', ') || '—'}
                          </td>
                          <td style={{ fontSize: 12 }}>Passenger</td>
                          <td style={{ fontWeight: 700 }}>₹{p.wallet_balance || 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          );
        })()}

        {/* 5. INACTIVE CAPTAINS (24h / 2 Days / 1 Week / 1 Month) */}
        {tab === 'inactive' && (
          <div className="card">
            <h3 style={{ marginBottom: 8, fontSize: 16 }}>
              <Clock size={16} /> Off-Duty / Inactive Captains Follow-Up
            </h3>
            <SearchBar value={inactiveSearch} onChange={setInactiveSearch} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {[
                [24, '24 Hours+ Off-Duty'],
                [48, '2 Days+ Off-Duty'],
                [168, '1 Week+ Off-Duty'],
                [720, '1 Month+ Off-Duty'],
              ].map(([hrs, lbl]) => (
                <button
                  key={hrs}
                  className={`btn ${inactiveHours === hrs ? 'btn-dark' : 'btn-outline'}`}
                  onClick={() => setInactiveHours(hrs)}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID / Captain</th>
                    <th>Vehicle</th>
                    <th>Offline Duration</th>
                    <th>Wallet</th>
                    <th>Support Call</th>
                  </tr>
                </thead>
                <tbody>
                  {inactiveCaptains.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <span className="badge badge-yellow">{c.captain_code}</span> <strong>{c.profiles?.full_name || 'Captain'}</strong>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>{c.profiles?.phone}</div>
                      </td>
                      <td>{c.vehicle_category} • {c.vehicle_number}</td>
                      <td>
                        <span className="badge badge-red">{formatOfflineDuration(c.last_online_at || c.updated_at)}</span>
                      </td>
                      <td>₹{c.prepaid_wallet}</td>
                      <td>
                        <a className="btn btn-primary" href={`tel:${c.profiles?.phone || ''}`}>
                          <Phone size={13} /> Call
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. INCOMPLETE CAPTAIN ACCOUNTS */}
        {tab === 'incomplete' && (
          <div className="card">
            <h3 style={{ marginBottom: 8, fontSize: 16 }}>
              <UserX size={16} /> Incomplete Captain Onboarding Accounts ({incompleteCaptains.length})
            </h3>
            <SearchBar value={incompleteSearch} onChange={setIncompleteSearch} placeholder="Search unfinished Captain name, city, step or mobile number..." />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Mobile Number</th>
                    <th>City</th>
                    <th>DOB</th>
                    <th>Onboarding Step</th>
                    <th>Joined</th>
                    <th>Support Call</th>
                  </tr>
                </thead>
                <tbody>
                  {incompleteCaptains.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.full_name || 'Not Entered Yet'}</strong></td>
                      <td>{p.phone}</td>
                      <td>{p.city || '-'}</td>
                      <td>{p.dob || '-'}</td>
                      <td><span className="badge badge-yellow">{p.onboarding_stage || 'started'}</span></td>
                      <td>{p.created_at ? new Date(p.created_at).toLocaleString() : '-'}</td>
                      <td>
                        <a className="btn btn-primary" href={`tel:${p.phone}`}>
                          <Phone size={13} /> Call
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6B. PARCEL DELIVERIES & SCHEDULED RIDES */}
        {tab === 'parcels' && (
          <div className="grid-2">
            <div className="card">
              <h3 style={{ marginBottom: 10, fontSize: 16 }}>
                <Package size={16} /> Multi-Vehicle Parcel Deliveries ({parcelOrders.length})
              </h3>
              {parcelOrders.length === 0 ? (
                <p style={{ color: '#6b7280', fontSize: 13 }}>No parcel orders booked yet.</p>
              ) : (
                parcelOrders.map((r) => (
                  <div key={r.id} style={{ borderBottom: '1px solid #e5e7eb', padding: '10px 0', fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>{r.ride_code} • {String(r.vehicle_category || '').toUpperCase()} ({r.parcel_weight_kg || 0} kg)</strong>
                      <span className={`badge ${r.status === 'completed' ? 'badge-green' : 'badge-yellow'}`}>{r.status}</span>
                    </div>
                    <div style={{ color: '#4b5563', marginTop: 4 }}>{r.pickup_name} → {r.drop_name} ({r.distance_km} km • ₹{r.final_fare})</div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                      Sender: {r.sender_name || r.passenger?.full_name || '-'} ({r.sender_phone || r.passenger?.phone || '-'}) • Receiver: {r.receiver_name || '-'} ({r.receiver_phone || '-'}) • Payer: {String(r.parcel_payer || 'sender').toUpperCase()}
                    </div>
                    {r.parcel_description && <div style={{ fontSize: 12, marginTop: 2 }}>Note: {r.parcel_description}</div>}
                    {r.parcel_photo_url && (
                      <button type="button" className="btn btn-outline" style={{ marginTop: 6 }} onClick={() => setPreviewPhoto({ label: `Parcel ${r.ride_code}`, url: r.parcel_photo_url })}>
                        View Pickup Packet Photo
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 10, fontSize: 16 }}>
                <CalendarClock size={16} /> Scheduled Future Rides ({scheduledRides.length})
              </h3>
              {scheduledRides.length === 0 ? (
                <p style={{ color: '#6b7280', fontSize: 13 }}>No scheduled rides queued.</p>
              ) : (
                scheduledRides.map((r) => (
                  <div key={r.id} style={{ borderBottom: '1px solid #e5e7eb', padding: '10px 0', fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>{r.ride_code} • {r.scheduled_for ? new Date(r.scheduled_for).toLocaleString() : 'Scheduled'}</strong>
                      <span className="badge badge-yellow">{r.status}</span>
                    </div>
                    <div style={{ color: '#4b5563', marginTop: 4 }}>{r.pickup_name} → {r.drop_name} (₹{r.final_fare})</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>Passenger: {r.passenger?.full_name || '-'} ({r.passenger?.phone || '-'})</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 6C. TELEGRAM-STYLE EMOTIONAL PUSH BROADCASTS */}
        {tab === 'broadcasts' && (
          <div className="grid-2">
            <form className="card" onSubmit={handleSendBroadcast}>
              <h3 style={{ marginBottom: 8, fontSize: 16 }}>
                <Bell size={16} /> Send Telegram-Style Rich Notification Broadcast
              </h3>
              <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10 }}>
                Delivers expandable BigText notifications with Hindi/Hinglish text &amp; emojis directly to GoTurant Captain and Passenger phones.
              </p>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setBcTarget('captain');
                    setBcTitle('GoTurant Salute Captain ❤️');
                    setBcBody('Aaj aapne bahut kaam kiya, aap bahut bahadur ho ❤️\nThoda aaram kijiye aur parivar ke saath waqt bitaiye — kal fir nayi shuruat hogi!');
                  }}
                >
                  Captain Emotional Template
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setBcTarget('passenger');
                    setBcTitle('GoTurant Family Ride ❤️😄');
                    setBcBody('Aaj ek ride family ke saath kar lo, ghar walon ka dil khush kar do ❤️😄\nZero Surge ke saath sabse sasta aur surakshit safar!');
                  }}
                >
                  Passenger Family Template
                </button>
              </div>

              <label style={{ fontSize: 12, fontWeight: 700 }}>Target Audience</label>
              <select className="input" value={bcTarget} onChange={(e) => setBcTarget(e.target.value)}>
                <option value="all">All Captains + All Passengers</option>
                <option value="captain">All Captains</option>
                <option value="on_duty_captains">On-Duty Captains Only</option>
                <option value="inactive_captains">Inactive Captains</option>
                <option value="passenger">All Passengers</option>
                <option value="single">Single User (Mobile Number)</option>
              </select>

              {bcTarget === 'single' && (
                <>
                  <div style={{ height: 8 }} />
                  <label style={{ fontSize: 12, fontWeight: 700 }}>Target Phone Number</label>
                  <input className="input" placeholder="+919876543210" value={bcPhone} onChange={(e) => setBcPhone(e.target.value)} required />
                </>
              )}

              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Notification Title (with Emojis)</label>
              <input className="input" required placeholder="e.g. GoTurant Captain ❤️" value={bcTitle} onChange={(e) => setBcTitle(e.target.value)} />

              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Multi-line Hindi / Hinglish Message</label>
              <textarea
                className="input"
                rows={4}
                required
                placeholder="Write heartfelt message with emojis..."
                value={bcBody}
                onChange={(e) => setBcBody(e.target.value)}
              />

              {(bcTitle || bcBody) && (
                <div style={{ marginTop: 10, padding: 12, borderRadius: 14, background: '#18181b', color: '#fff' }}>
                  <div style={{ fontSize: 10, color: '#ffc107', fontWeight: 700, marginBottom: 4 }}>NOTIFICATION PREVIEW</div>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>{bcTitle}</div>
                  <div style={{ fontSize: 13, color: '#e4e4e7', whiteSpace: 'pre-line', marginTop: 4 }}>{bcBody}</div>
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }} disabled={sendingBroadcast}>
                <Send size={14} /> {sendingBroadcast ? 'Sending...' : 'Send Notification Broadcast'}
              </button>
            </form>

            <div className="card">
              <h3 style={{ marginBottom: 10, fontSize: 16 }}>Sent Broadcast History ({broadcasts.length})</h3>
              {broadcasts.length === 0 ? (
                <p style={{ color: '#6b7280', fontSize: 13 }}>No broadcasts sent yet.</p>
              ) : (
                broadcasts.map((b) => (
                  <div key={b.id} style={{ borderBottom: '1px solid #e5e7eb', padding: '10px 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>{b.title}</strong>
                      <span className="badge badge-yellow">{String(b.target_role).toUpperCase()}</span>
                    </div>
                    <div style={{ fontSize: 13, color: '#374151', whiteSpace: 'pre-line', marginTop: 4 }}>{b.body}</div>
                    <div style={{ fontSize: 11, color: '#6b7280', marginTop: 4 }}>
                      {new Date(b.created_at).toLocaleString()} {b.target_phone ? `• ${b.target_phone}` : ''}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 7. CAPTAIN HISTORY SEARCH */}
        {tab === 'captain_history' && (
          <div className="card">
            <h3 style={{ marginBottom: 8, fontSize: 16 }}>Captain Earnings &amp; Ride History Search</h3>
            <SearchBar value={capHistSearch} onChange={setCapHistSearch} placeholder="Enter Captain Unique ID (GT-1001) or Mobile Number..." />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ride</th>
                    <th>Captain</th>
                    <th>Route</th>
                    <th>Payment</th>
                    <th>Fare</th>
                    <th>Comm</th>
                    <th>Wallet Delta</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rides
                    .filter((r) => {
                      const q = capHistSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (r.captains?.captain_code || '').toLowerCase().includes(q) ||
                        (r.captains?.profiles?.phone || '').toLowerCase().includes(q) ||
                        (r.captains?.profiles?.full_name || '').toLowerCase().includes(q) ||
                        (r.ride_code || '').toLowerCase().includes(q)
                      );
                    })
                    .map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.ride_code}</strong></td>
                        <td>
                          {r.captains?.captain_code || '-'} • {r.captains?.profiles?.full_name || '-'}
                          <div style={{ fontSize: 11, color: '#6b7280' }}>{r.captains?.profiles?.phone || ''}</div>
                        </td>
                        <td>{r.pickup_name} → {r.drop_name} ({r.distance_km}km)</td>
                        <td>
                          <span className={`badge ${r.payment_method === 'cash' ? 'badge-yellow' : 'badge-green'}`}>
                            {String(r.payment_method).toUpperCase()}
                          </span>
                        </td>
                        <td>₹{r.final_fare}</td>
                        <td>₹{r.commission_amount}</td>
                        <td style={{ fontWeight: 800, color: (r.captain_wallet_delta || 0) >= 0 ? '#16a34a' : '#dc2626' }}>
                          {(r.captain_wallet_delta || 0) >= 0 ? '+' : ''}₹{r.captain_wallet_delta || 0}
                        </td>
                        <td>{r.status}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 8. PASSENGER HISTORY SEARCH */}
        {tab === 'passenger_history' && (
          <div className="card">
            <h3 style={{ marginBottom: 8, fontSize: 16 }}>Passenger Accounts &amp; Ride History</h3>
            <SearchBar value={passHistSearch} onChange={setPassHistSearch} placeholder="Search Passenger mobile number, name, or referral code..." />
            <div className="table-wrap" style={{ marginBottom: 16 }}>
              <table>
                <thead>
                  <tr>
                    <th>Passenger</th>
                    <th>Mobile</th>
                    <th>Wallet</th>
                    <th>Referral Code</th>
                    <th>Referred By</th>
                    <th>Total Rides</th>
                  </tr>
                </thead>
                <tbody>
                  {passengersList.map((p) => {
                    const count = rides.filter((r) => r.passenger_id === p.id && r.status === 'completed').length;
                    return (
                      <tr key={p.id}>
                        <td><strong>{p.full_name || 'Passenger'}</strong></td>
                        <td>{p.phone}</td>
                        <td style={{ fontWeight: 800, color: '#16a34a' }}>₹{p.wallet_balance || 0}</td>
                        <td><span className="badge badge-yellow">{p.referral_code || '-'}</span></td>
                        <td>{p.referred_by_code || '-'} {p.referral_bonus_credited ? '✓ Credited' : ''}</td>
                        <td>{count}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <h4 style={{ marginBottom: 8, fontSize: 14 }}>Matching Passenger Rides</h4>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ride</th>
                    <th>Passenger</th>
                    <th>Route</th>
                    <th>Fare</th>
                    <th>Payment</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rides
                    .filter((r) => {
                      const q = passHistSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (r.passenger?.phone || '').toLowerCase().includes(q) ||
                        (r.passenger?.full_name || '').toLowerCase().includes(q) ||
                        (r.ride_code || '').toLowerCase().includes(q)
                      );
                    })
                    .map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.ride_code}</strong></td>
                        <td>{r.passenger?.full_name || 'Passenger'} ({r.passenger?.phone || '-'})</td>
                        <td>{r.pickup_name} → {r.drop_name}</td>
                        <td>₹{r.final_fare}</td>
                        <td>{String(r.payment_method).toUpperCase()}</td>
                        <td>{r.status}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 9. LOCAL PLACES */}
        {tab === 'places' && (
          <div className="grid-2">
            <form className="card" onSubmit={addLocalPlace}>
              <h3 style={{ marginBottom: 10, fontSize: 16 }}>Add Local Village / Landmark</h3>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Place Name *</label>
              <input className="input" placeholder="e.g. Chandra Shekhar Park" value={placeName} onChange={(e) => setPlaceName(e.target.value)} />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Area / Village</label>
              <input className="input" value={placeArea} onChange={(e) => setPlaceArea(e.target.value)} />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>City</label>
              <input className="input" value={placeCity} onChange={(e) => setPlaceCity(e.target.value)} />
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 12, fontWeight: 700 }}>Latitude *</label>
                  <input className="input" placeholder="26.4650" value={placeLat} onChange={(e) => setPlaceLat(e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 12, fontWeight: 700 }}>Longitude *</label>
                  <input className="input" placeholder="79.5150" value={placeLng} onChange={(e) => setPlaceLng(e.target.value)} />
                </div>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 13 }}>
                <input type="checkbox" checked={placePopular} onChange={(e) => setPlacePopular(e.target.checked)} />
                Show in Home Popular Places
              </label>
              <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>Add Place</button>
            </form>

            <div className="card">
              <h3 style={{ marginBottom: 10, fontSize: 16 }}>Saved Landmarks ({localPlaces.length})</h3>
              <SearchBar value={placeSearch} onChange={setPlaceSearch} placeholder="Search local places..." />
              {localPlaces
                .filter((pl) => {
                  const q = placeSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (pl.name || '').toLowerCase().includes(q) || (pl.area || '').toLowerCase().includes(q);
                })
                .map((pl) => (
                  <div key={pl.id} style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: 10, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>{pl.name}</strong> {pl.is_popular && <span className="badge badge-yellow">Popular</span>}
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{pl.area}, {pl.city} ({pl.lat}, {pl.lng})</div>
                    </div>
                    <button className="btn btn-red" onClick={() => deleteLocalPlace(pl.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 10. SUPPORT TICKETS & CUSTOMER/CAPTAIN FEEDBACK */}
        {tab === 'support' && (
          <div className="card">
            <h3 style={{ marginBottom: 10, fontSize: 16 }}>Support Tickets &amp; App Feedback</h3>
            <SearchBar value={supportSearch} onChange={setSupportSearch} placeholder="Search ticket topic, feedback or phone..." />
            {tickets
              .filter((t) => {
                const q = supportSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  (t.user_phone || '').toLowerCase().includes(q) ||
                  (t.topic || '').toLowerCase().includes(q) ||
                  (t.description || '').toLowerCase().includes(q)
                );
              })
              .map((t) => {
                const isFeedback = (t.topic || '').toLowerCase().includes('feedback');
                return (
                  <div key={t.id} style={{ border: isFeedback ? '1px solid #facc15' : '1px solid #e5e7eb', background: isFeedback ? '#fefce8' : '#fff', borderRadius: 12, padding: 12, marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div>
                      <strong>{t.topic}</strong> — {t.user_phone} ({t.user_role})
                      <div style={{ fontSize: 13, marginTop: 4 }}>{t.description}</div>
                      {t.admin_note && <div style={{ fontSize: 12, color: '#16a34a', marginTop: 4 }}>Note: {t.admin_note}</div>}
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      {isFeedback && <span className="badge badge-yellow">Feedback</span>}
                      <span className={`badge ${t.status === 'resolved' ? 'badge-green' : 'badge-yellow'}`}>{t.status}</span>
                      {t.status === 'open' && (
                        <button className="btn btn-green" onClick={() => resolveTicket(t.id)}>Resolve</button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {tab === 'live_radar' && (
          <LiveRadarTab
            captains={captains}
            rides={rides}
            localPlaces={localPlaces}
            promos={promos}
            campaigns={campaigns}
            adminTier={adminTier}
            togglePromo={togglePromo}
            toggleCampaign={toggleCampaign}
          />
        )}

        {(tab === 'dispatch_fraud' || tab === 'quests_city_pricing' || tab === 'gst_analytics') && (
          <BusinessOpsTabs
            tab={tab}
            adminTier={adminTier}
            rides={rides}
            captains={captains}
            profiles={profiles}
            onlineTxs={onlineTxs}
            payouts={payouts}
            incentives={incentives}
            campaigns={campaigns}
            cityPricing={cityPricing}
            manualAssignRide={manualAssignRide}
            applyCaptainStrike={applyCaptainStrike}
            togglePassengerCodBlock={togglePassengerCodBlock}
            createCampaign={createCampaign}
            toggleCampaign={toggleCampaign}
            deleteCampaign={deleteCampaign}
            upsertCityPricing={upsertCityPricing}
            toggleCityPricing={toggleCityPricing}
            deleteCityPricing={deleteCityPricing}
          />
        )}

        {/* 11. OWNER VAULT (LOCKED OUT FOR STAFF) */}
        {tab === 'owner_vault' && adminTier === 'owner' && (
          <OwnerVault
            pricing={pricing}
            updatePricingField={updatePricingField}
            toggleSubscriptionMode={toggleSubscriptionMode}
            toggleParcelMode={toggleParcelMode}
            promos={promos}
            addPromo={addPromo}
            togglePromo={togglePromo}
            newPromoCode={newPromoCode}
            setNewPromoCode={setNewPromoCode}
            newPromoDiscount={newPromoDiscount}
            setNewPromoDiscount={setNewPromoDiscount}
            newPromoMax={newPromoMax}
            setNewPromoMax={setNewPromoMax}
            settingsForm={settingsForm}
            setSettingsForm={handleSettingsChange}
            saveOwnerSettings={saveOwnerSettings}
            secretStatus={secretStatus}
            secretInputs={secretInputs}
            setSecretInputs={setSecretInputs}
            supabaseUrl={cfgUrl}
            adminUsers={adminUsers}
            updateAdminTier={updateAdminTier}
            createStaffProfile={createStaffProfile}
          />
        )}

        {previewPhoto && (
          <div
            onClick={() => setPreviewPhoto(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.78)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
              zIndex: 9999,
            }}
          >
            <div className="card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640, width: '100%', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong>{previewPhoto.label}</strong>
                <div style={{ display: 'flex', gap: 8 }}>
                  <a className="btn btn-outline" href={previewPhoto.url} target="_blank" rel="noreferrer">
                    <ExternalLink size={14} /> Open Original
                  </a>
                  <button className="btn btn-red" onClick={() => setPreviewPhoto(null)}>Close</button>
                </div>
              </div>
              <img
                src={previewPhoto.url}
                alt={previewPhoto.label}
                style={{ width: '100%', maxHeight: '72vh', objectFit: 'contain', borderRadius: 12, background: '#111' }}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
