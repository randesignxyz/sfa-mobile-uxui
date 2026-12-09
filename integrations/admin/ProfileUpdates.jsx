import React, { useCallback, useEffect, useState } from 'react';
import { Alert, App, Button, Card, Descriptions, Input, Modal, Select, Space, Table, Tag, Typography } from 'antd';
import RequestLocationMap from './components/RequestLocationMap';
import PageListHeader from './components/PageListHeader';

export async function adminApi(path, method = 'GET', body) {
  const response = await fetch(`http://${window.location.hostname}:8787/api/admin/${path}`, {
    method, credentials: 'include', cache: 'no-store',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error || 'Request failed.'), { status: response.status });
  return data;
}
export async function authenticatedAdminApi(path) {
  try { return await adminApi(path); }
  catch (error) {
    if (error.status !== 401) throw error;
    await adminApi('login', 'POST', {});
    return adminApi(path);
  }
}
const labels = { addressLabel: 'Address name', addressProvince: 'Province', addressDistrict: 'District', addressCommune: 'Commune', addressVillage: 'Village', addressHouse: 'Home number', addressStreetNo: 'Street number', addressStreetName: 'Street name', image: 'Profile photo', address: 'Shipping address', latitude: 'Latitude', longitude: 'Longitude', phone: 'Phone', ownerEnglish: 'Owner name (English)', ownerKhmer: 'Owner name (Khmer)' };
const date = value => new Date(value).toLocaleString('en-GB', { timeZone: 'Asia/Phnom_Penh' });
export default function ProfileUpdates() {
  const { message } = App.useApp();
  const [requests, setRequests] = useState([]), [selectedId, setSelectedId] = useState(null);
  const [status, setStatus] = useState('pending'), [query, setQuery] = useState('');
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [saving, setSaving] = useState(false);
  const [decision, setDecision] = useState(null), [reason, setReason] = useState('');
  const [adjustment, setAdjustment] = useState(null);
  const selected = requests.find(r => r.id === selectedId);
  const adjustedLocation = adjustment?.requestId === selectedId ? adjustment.location : null;
  const displayedChanges = selected ? { ...(selected.appliedChanges || selected.changes), ...(adjustedLocation ? { latitude: String(adjustedLocation.lat), longitude: String(adjustedLocation.lng), ...('address' in selected.changes ? { address: `${adjustedLocation.lat.toFixed(6)}, ${adjustedLocation.lng.toFixed(6)}` } : {}) } : {}) } : {};
  const reload = useCallback(async () => {
    try { const data = await authenticatedAdminApi('profile-updates'); setRequests(data.requests); setError(''); }
    catch (failure) { setError(failure.message || 'Cannot reach the local API. Start npm run dev:api.'); }
  }, []);
  useEffect(() => { void reload(); const timer = setInterval(() => { void reload(); }, 5000); return () => clearInterval(timer); }, [reload]);
  const review = async () => {
    if (!selected || saving || (decision === 'rejected' && !reason.trim())) return;
    setSaving(true);
    try {
      await adminApi(`profile-updates/${selected.id}/review`, 'POST', { status: decision, reason, ...(decision === 'approved' && adjustedLocation ? { location: adjustedLocation } : {}) });
      message.success(decision === 'approved' ? 'Verified update applied to the customer.' : 'Update request rejected.');
      setDecision(null); setReason(''); setAdjustment(null); await reload();
    } catch (failure) { message.error(failure.message); await reload(); }
    finally { setSaving(false); }
  };
  const openRequest = id => { setSelectedId(id); setAdjustment(null); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const backToList = () => { setSelectedId(null); setDecision(null); setAdjustment(null); };
  const rows = requests.filter(r => (status === 'all' || r.status === status) && `${r.customerCode} ${r.customerName} ${r.shippingAddressLabel || ''}`.toLowerCase().includes(query.toLowerCase()));
  return <div>
    <PageListHeader title={selected ? 'Verify profile update' : 'Profile Updates'}>
      <Space wrap>
        {selected && <Button disabled={saving} onClick={backToList}>Back to requests</Button>}
        <Button loading={busy} onClick={async () => { setBusy(true); await reload(); setBusy(false); }}>Reload</Button>
        {selected?.status === 'pending' && <>
          <Button danger disabled={saving} onClick={() => { setReason(''); setDecision('rejected'); }}>Reject</Button>
          <Button type="primary" loading={saving} onClick={() => setDecision('approved')}>Verify and apply update</Button>
        </>}
      </Space>
    </PageListHeader>
    {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
    {!selected && <Card>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search placeholder="Customer code, name or shipping address" aria-label="Search profile updates" value={query} onChange={e => setQuery(e.target.value)} style={{ width: 340 }} />
        <Select aria-label="Request status" value={status} onChange={setStatus} style={{ width: 160 }} options={['pending','approved','rejected','all'].map(value => ({ value, label: value.charAt(0).toUpperCase() + value.slice(1) }))} />
      </Space>
      <Table rowKey="id" dataSource={rows} scroll={{ x: 900 }} columns={[
        { title: 'Customer', render: (_, r) => <Button type="link" onClick={() => openRequest(r.id)}>{r.customerCode} · {r.customerName}</Button> },
        { title: 'Shipping address', dataIndex: 'shippingAddressLabel' },
        { title: 'Submitted', dataIndex: 'createdAt', render: date },
        { title: 'Status', dataIndex: 'status', render: value => <Tag color={value === 'pending' ? 'gold' : value === 'approved' ? 'green' : 'red'}>{value}</Tag> },
        { title: 'Action', render: (_, r) => <Button onClick={() => openRequest(r.id)}>{r.status === 'pending' ? 'Verify request' : 'View'}</Button> },
      ]} />
    </Card>}
    {selected && <Card title={`${selected.customerCode} · ${selected.customerName}`}>
        <Descriptions column={1} items={[
          { key: 'customer', label: 'Customer', children: `${selected.customerCode} · ${selected.customerName}` },
          { key: 'address', label: 'Shipping address', children: selected.shippingAddressLabel || '—' },
          { key: 'reason', label: 'Reason for update', children: selected.reason },
          { key: 'status', label: 'Status', children: selected.status },
          ...(selected.reviewedAt ? [{ key: 'reviewed', label: 'Reviewed', children: `${date(selected.reviewedAt)} · ${selected.reviewedBy}` }, { key: 'reviewReason', label: 'Review reason', children: selected.reviewReason || '—' }] : []),
        ]} />
        <Table scroll={{ x: 600 }} pagination={false} rowKey="field" dataSource={Object.keys(selected.changes).map(field => ({ field, previous: selected.previous[field], requested: displayedChanges[field] }))} columns={[
          { title: 'Field', dataIndex: 'field', render: field => labels[field] || (field.startsWith('addressPhoto:') ? 'Address photo' : field) },
          { title: 'Current at submission', dataIndex: 'previous', render: (value, row) => (row.field === 'image' || row.field.startsWith('addressPhoto:')) && value ? <img src={value} alt="Profile photo" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 10 }} /> : value || 'Not provided' },
          ...(selected.adminAdjustedLocation ? [{ title: 'Mobile request', dataIndex: 'field', render: field => selected.changes[field] || 'Not provided' }] : []),
          { title: adjustedLocation || selected.adminAdjustedLocation ? 'Verified value' : 'Requested', dataIndex: 'requested', render: (value, row) => (row.field === 'image' || row.field.startsWith('addressPhoto:')) && value ? <img src={value} alt="Profile photo" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 10 }} /> : value || 'Not provided' },
        ]} />
        <RequestLocationMap previous={selected.previous} changes={displayedChanges} editable={selected.status === 'pending' && 'latitude' in selected.changes && !saving && !decision} onChange={location => setAdjustment({ requestId: selected.id, location })} />
        {adjustedLocation && <Space style={{ marginTop: 10 }}><Typography.Text>Admin-adjusted pin: {adjustedLocation.lat.toFixed(6)}, {adjustedLocation.lng.toFixed(6)}</Typography.Text><Button onClick={() => setAdjustment(null)}>Reset to mobile pin</Button></Space>}
    </Card>}
    <Modal title={decision === 'approved' ? 'Apply verified update?' : 'Reject update request?'} open={Boolean(decision)} confirmLoading={saving} onCancel={() => { if (!saving) setDecision(null); }} onOk={review} okText={decision === 'approved' ? 'Apply update' : 'Reject'} okButtonProps={{ danger: decision === 'rejected', disabled: decision === 'rejected' && !reason.trim() }}>
      {decision === 'rejected' ? <Input.TextArea aria-label="Rejection reason" placeholder="Reason for rejection" value={reason} maxLength={500} onChange={e => setReason(e.target.value)} /> : <p>The verified values, including any admin pin adjustment, will be saved to this customer’s selected shipping address. The mobile app will receive the approved changes.</p>}
    </Modal>
  </div>;
}
