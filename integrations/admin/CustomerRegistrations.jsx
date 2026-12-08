import RegistrationDetail from './RegistrationDetail';
import './CustomerRegistrations.css';
import PageListHeader from './components/PageListHeader';
import StatusFilterGroup from './components/StatusFilterGroup';
import StatusBadge from './components/StatusBadge';
import { formatPhone } from './utils/formatPhone';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Form,
  Input,
  Modal,
  DatePicker,
  Select,
  Tabs,
  Tooltip,
  Space,
  Table,
  Typography,
} from 'antd';
import {
  EnvironmentOutlined,
  ReloadOutlined,
  ExportOutlined,
  UnorderedListOutlined,
  FileTextOutlined,
  FullscreenOutlined,
  ClearOutlined,
} from '@ant-design/icons';

const { Text } = Typography;
async function api(path, method = 'GET', body) {
  const hostname = window.location.hostname;
  if (!['127.0.0.1', 'localhost'].includes(hostname))
    throw new Error('Use the local admin at http://127.0.0.1:8771.');
  let response;
  try {
    response = await fetch(`http://${hostname}:8787/api/admin/${path}`, {
      method,
      credentials: 'include',
      cache: 'no-store',
      headers:
        body === undefined ? undefined : { 'Content-Type': 'application/json' },
      ...(method !== 'GET' && body !== undefined
        ? { body: JSON.stringify(body) }
        : {}),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new Error(
      'Cannot reach the local API. Start npm run dev:api in the mobile project.',
    );
  }
  const data = await response.json();
  if (!response.ok)
    throw Object.assign(new Error(data.error || 'Request failed.'), {
      status: response.status,
    });
  return data;
}
const statusLabel = (value) => value.charAt(0).toUpperCase() + value.slice(1);
const statusTag = (value) => <StatusBadge status={statusLabel(value)} />;
const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Phnom_Penh',
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(value))
    : '—';

export default function CustomerRegistrations() {
  const { message } = App.useApp();
  const [customers, setCustomers] = useState([]);
  const [authenticated, setAuthenticated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('pending');
  const [selectedId, setSelectedId] = useState(null);
  const [review, setReview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const [dateRange, setDateRange] = useState(null);
  const [sort, setSort] = useState('newest');
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20 });
  const selected = customers.find((c) => c.id === selectedId);
  const reload = useCallback(async () => {
    setBusy(true);
    try {
      let data;
      try {
        data = await api('registrations');
      } catch (failure) {
        if (failure.status !== 401) throw failure;
        await api('login', 'POST', {});
        data = await api('registrations');
      }
      setCustomers(data.customers);
      setAuthenticated(true);
      setError('');
    } catch (failure) {
      if (failure.status === 401) {
        setAuthenticated(false);
        setCustomers([]);
        setSelectedId(null);
        setReview(null);
      } else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    const initial = window.setTimeout(() => {
      void reload();
    }, 0);
    return () => window.clearTimeout(initial);
  }, [reload]);
  useEffect(() => {
    if (!authenticated) return;
    const timer = window.setInterval(() => {
      void reload();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [authenticated, reload]);
  const matchingCustomers = customers.filter((customer) => {
    const searchMatch =
      `${customer.userId || ''} ${customer.name} ${customer.shopName || ''} ${customer.phone}`
        .toLowerCase()
        .includes(query.trim().toLowerCase());
    const submittedDay = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Phnom_Penh',
    }).format(new Date(customer.createdAt));
    return (
      searchMatch &&
      (!dateRange ||
        (submittedDay >= dateRange[0].format('YYYY-MM-DD') &&
          submittedDay <= dateRange[1].format('YYYY-MM-DD')))
    );
  });
  const rows = matchingCustomers
    .filter((customer) => filter === 'all' || customer.status === filter)
    .sort((a, b) =>
      sort === 'oldest'
        ? a.createdAt.localeCompare(b.createdAt)
        : b.createdAt.localeCompare(a.createdAt),
    );
  const resetPage = () =>
    setPagination((current) => ({ ...current, current: 1 }));
  const exportCsv = () => {
    const cell = (value) => {
      let text = String(value ?? '');
      if (/^[=+@\-\t\r]/.test(text)) text = `'${text}`;
      return `"${text.replaceAll('"', '""')}"`;
    };
    const values = [
      [
        'User ID',
        'Shop Name',
        'Owner',
        'Phone',
        'Submitted',
        'Latitude',
        'Longitude',
        'Status',
      ],
      ...rows.map((customer) => [
        customer.userId,
        customer.shopName,
        customer.name,
        customer.phone,
        formatDate(customer.createdAt),
        customer.location?.lat,
        customer.location?.lng,
        statusLabel(customer.status),
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob(
        ['\uFEFF' + values.map((row) => row.map(cell).join(',')).join('\r\n')],
        { type: 'text/csv;charset=utf-8' },
      ),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'app-registrations.csv';
    link.click();
    URL.revokeObjectURL(url);
    message.success('Registration list exported');
  };
  const reviewCustomer = async (values) => {
    if (!review || submitting) return;
    setSubmitting(true);
    try {
      await api(`registrations/${review.customer.id}/review`, 'POST', {
        status: review.status,
        reason: values.reason,
      });
      message.success(
        review.status === 'approved'
          ? 'Customer approved. They can now log in and shop.'
          : 'Registration rejected.',
      );
      setReview(null);
      await reload();
    } catch (failure) {
      message.error(failure.message);
      if (failure.status === 409) {
        setReview(null);
        await reload();
      }
    } finally {
      setSubmitting(false);
    }
  };
  const openDetails = (id) => {
    setSelectedId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const openReview = (customer, status) => {
    form.resetFields();
    setReview({ customer, status });
  };

  return (
    <div>
      <PageListHeader title="App Registrations">
        <Space wrap>
          <Button
            icon={<ExportOutlined />}
            onClick={exportCsv}
            disabled={!rows.length}
          >
            Export
          </Button>
          <Button
            type="primary"
            icon={<ReloadOutlined />}
            loading={busy}
            onClick={reload}
          >
            Reload
          </Button>
        </Space>
      </PageListHeader>
      <div className="workbar">
        <Tabs
          className="workspace-tabs"
          type="editable-card"
          hideAdd
          activeKey={selected ? `registration:${selected.id}` : 'registrations'}
          onChange={(key) => {
            if (key === 'registrations') setSelectedId(null);
          }}
          onEdit={(_, action) => {
            if (action === 'remove') setSelectedId(null);
          }}
          items={[
            {
              key: 'registrations',
              label: 'App Registrations',
              icon: <UnorderedListOutlined />,
              closable: false,
            },
            ...(selected
              ? [
                  {
                    key: `registration:${selected.id}`,
                    label: selected.userId || selected.shopName,
                    icon: <FileTextOutlined />,
                    closable: true,
                  },
                ]
              : []),
          ]}
        />
        <Tooltip title="Toggle fullscreen">
          <Button
            type="text"
            aria-label="Toggle fullscreen"
            icon={<FullscreenOutlined />}
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await document.documentElement.requestFullscreen();
              } catch {
                message.info('Fullscreen is unavailable in this preview.');
              }
            }}
          />
        </Tooltip>
      </div>
      {selected ? (
        <RegistrationDetail
          customer={selected}
          error={error}
          submitting={submitting}
          onReview={openReview}
          onBack={() => {
            setSelectedId(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : (
        <div className="leads-page">
          {error && (
            <Alert
              type="error"
              title={error}
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}
          {
            <Card className="lead-list-card">
              <div className="lead-filters registration-filters">
                <div className="registration-filter-field registration-search-filter">
                  <Input.Search
                    placeholder="Shop, owner, ID or phone"
                    aria-label="Search registrations"
                    allowClear
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      resetPage();
                    }}
                  />
                </div>
                <div className="registration-filter-field registration-date-filter">
                  <DatePicker.RangePicker
                    aria-label="Submission date range"
                    value={dateRange}
                    onChange={(value) => {
                      setDateRange(value);
                      resetPage();
                    }}
                    format="DD MMM YYYY"
                    placeholder={['Submitted from', 'Submitted to']}
                  />
                </div>
                <div className="registration-filter-field registration-sort-filter">
                  <Select
                    aria-label="Sort registrations"
                    value={sort}
                    onChange={(value) => {
                      setSort(value);
                      resetPage();
                    }}
                    options={[
                      { value: 'newest', label: 'Newest first' },
                      { value: 'oldest', label: 'Oldest first' },
                    ]}
                  />
                </div>
                <Tooltip title="Clear filters">
                  <Button
                    aria-label="Clear registration filters"
                    icon={<ClearOutlined />}
                    onClick={() => {
                      setQuery('');
                      setFilter('all');
                      setDateRange(null);
                      setSort('newest');
                      resetPage();
                    }}
                  />
                </Tooltip>
              </div>
              <StatusFilterGroup
                value={filter === 'all' ? 'All' : statusLabel(filter)}
                onChange={(value) => {
                  setFilter(value.toLowerCase());
                  resetPage();
                }}
                statuses={['Pending', 'Approved', 'Rejected']}
                records={matchingCustomers.map((customer) => ({
                  ...customer,
                  status: statusLabel(customer.status),
                }))}
                label="Registration status"
              />
              <Table
                className="lead-reference-table"
                size="small"
                rowKey="id"
                loading={busy}
                dataSource={rows}
                scroll={{ x: 1450 }}
                pagination={{
                  ...pagination,
                  showSizeChanger: true,
                  pageSizeOptions: [10, 20, 50],
                  onChange: (current, pageSize) =>
                    setPagination({ current, pageSize }),
                  showTotal: (total, range) =>
                    `${range[0]}–${range[1]} of ${total} registrations`,
                }}
                locale={{
                  emptyText: (
                    <Empty description="No matching customer registrations" />
                  ),
                }}
                columns={[
                  {
                    title: 'User ID',
                    dataIndex: 'userId',
                    width: 140,
                    onCell: () => ({ style: { paddingLeft: 28 } }),
                    onHeaderCell: () => ({ style: { paddingLeft: 28 } }),
                    render: (value, row) => (
                      <Button
                        type="link"
                        className="lead-prospect-code"
                        onClick={() => openDetails(row.id)}
                      >
                        {value || '—'}
                      </Button>
                    ),
                  },
                  {
                    title: 'Owner',
                    dataIndex: 'name',
                    render: (value, row) => (
                      <Button
                        type="link"
                        style={{ padding: 0 }}
                        onClick={() => openDetails(row.id)}
                      >
                        {value}
                      </Button>
                    ),
                  },
                  {
                    title: 'Shop Name',
                    dataIndex: 'shopName',
                    width: 220,
                    render: (value, row) => (
                      <Button
                        type="link"
                        className="lead-name"
                        onClick={() => openDetails(row.id)}
                      >
                        {value || '—'}
                      </Button>
                    ),
                  },
                  {
                    title: 'Phone',
                    dataIndex: 'phone',
                    width: 180,
                    render: (value) =>
                      value ? (
                        <Text
                          copyable={{
                            text: value,
                            tooltips: ['Copy phone number', 'Copied'],
                          }}
                          style={{ whiteSpace: 'nowrap' }}
                        >
                          <Typography.Link
                            className="lead-phone"
                            href={`tel:${value}`}
                          >
                            {formatPhone(value)}
                          </Typography.Link>
                        </Text>
                      ) : (
                        '—'
                      ),
                  },
                  {
                    title: 'Location',
                    dataIndex: 'address',
                    width: 320,
                    render: (value, row) => {
                      const lat = row.location?.lat;
                      const lng = row.location?.lng;
                      const hasCoordinates =
                        Number.isFinite(lat) &&
                        Number.isFinite(lng) &&
                        Math.abs(lat) <= 90 &&
                        Math.abs(lng) <= 180;
                      const address =
                        typeof value === 'string' ? value.trim() : '';
                      const hasAddress =
                        address &&
                        !/^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(
                          address,
                        );
                      const mapQuery = hasCoordinates
                        ? `${lat},${lng}`
                        : address;
                      return (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 10,
                          }}
                        >
                          <Text
                            style={{
                              flex: 1,
                              minWidth: 0,
                              whiteSpace: 'normal',
                              overflowWrap: 'anywhere',
                              lineHeight: 1.5,
                            }}
                          >
                            {hasAddress ? address : 'Address not provided'}
                          </Text>
                          {mapQuery && (
                            <Tooltip title="Open in Google Maps">
                              <Button
                                type="text"
                                icon={
                                  <EnvironmentOutlined
                                    style={{ color: '#B49A00' }}
                                  />
                                }
                                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open map for ${row.shopName || row.name}`}
                                style={{ flexShrink: 0 }}
                              />
                            </Tooltip>
                          )}
                        </div>
                      );
                    },
                  },
                  {
                    title: 'Submitted',
                    dataIndex: 'createdAt',
                    render: formatDate,
                  },
                  { title: 'Status', dataIndex: 'status', render: statusTag },
                  {
                    title: 'Action',
                    width: 110,
                    render: (_, row) => (
                      <Button
                        size="small"
                        type="primary"
                        onClick={() => openDetails(row.id)}
                      >
                        Review
                      </Button>
                    ),
                  },
                ]}
              />
            </Card>
          }
        </div>
      )}
      <Modal
        title={
          review?.status === 'approved'
            ? 'Approve registration?'
            : 'Reject registration?'
        }
        open={Boolean(review)}
        onCancel={() => {
          if (!submitting) setReview(null);
        }}
        confirmLoading={submitting}
        okText={review?.status === 'approved' ? 'Approve' : 'Reject'}
        okButtonProps={{ danger: review?.status === 'rejected' }}
        onOk={() => form.submit()}
      >
        <p>
          {review?.customer.name} · {review?.customer.phone}
        </p>
        <Form form={form} layout="vertical" onFinish={reviewCustomer}>
          {review?.status === 'rejected' ? (
            <Form.Item
              name="reason"
              label="Reason"
              rules={[
                {
                  required: true,
                  whitespace: true,
                  max: 500,
                  message: 'Enter a reason (up to 500 characters).',
                },
              ]}
            >
              <Input.TextArea rows={3} maxLength={500} />
            </Form.Item>
          ) : (
            <p>
              This customer will be able to log in and shop in the mobile app.
            </p>
          )}
        </Form>
      </Modal>
    </div>
  );
}
