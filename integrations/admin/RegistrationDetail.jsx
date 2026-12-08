import React, { useEffect, useRef } from 'react';
import {
  Alert,
  App,
  Avatar,
  Button,
  Card,
  Descriptions,
  Space,
  Tabs,
  Typography,
} from 'antd';
import {
  AuditOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  CopyOutlined,
  EnvironmentOutlined,
  ExportOutlined,
  FileTextOutlined,
  ShopOutlined,
  UserOutlined,
} from '@ant-design/icons';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import StatusBadge from './components/StatusBadge';
import { formatPhone } from './utils/formatPhone';

const { Title, Text } = Typography;
const date = (value) =>
  value
    ? new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Phnom_Penh',
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(value))
    : '—';
const statusName = (value) => value.charAt(0).toUpperCase() + value.slice(1);

function RegistrationMap({ location, shopName }) {
  const node = useRef(null);
  const lat = location?.lat,
    lng = location?.lng;
  useEffect(() => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const map = L.map(node.current, { scrollWheelZoom: false }).setView(
      [lat, lng],
      16,
    );
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    const icon = L.divIcon({
      className: 'customer-map-pin-wrapper',
      html: '<svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M15 1C7.3 1 1 7.3 1 15c0 10 14 24 14 24s14-14 14-24C29 7.3 22.7 1 15 1Z" fill="#B49A00" stroke="white" stroke-width="2"/><circle cx="15" cy="14" r="5" fill="white"/></svg>',
      iconSize: [30, 40],
      iconAnchor: [15, 40],
    });
    L.marker([lat, lng], {
      icon,
      title: shopName,
      alt: `Location for ${shopName}`,
    }).addTo(map);
    L.control.scale({ imperial: false }).addTo(map);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(node.current);
    return () => {
      observer.disconnect();
      map.remove();
    };
  }, [lat, lng, shopName]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng))
    return (
      <div className="lead-map-empty">
        <EnvironmentOutlined />
        <Text type="secondary">No location recorded.</Text>
      </div>
    );
  return (
    <div
      ref={node}
      className="lead-interactive-map"
      aria-label={`Location map for ${shopName}`}
    />
  );
}

export default function RegistrationDetail({
  customer,
  onReview,
  submitting,
  error,
}) {
  const { message } = App.useApp();
  const mapUrl = customer.location
    ? `https://www.google.com/maps/search/?api=1&query=${customer.location.lat},${customer.location.lng}`
    : null;
  const entries = [
    {
      event: 'Registration submitted',
      at: customer.createdAt,
      actor: customer.name,
      description: 'Submitted from the customer mobile app.',
    },
    ...(customer.history || []).map((entry) => ({
      event: `Registration ${entry.status}`,
      at: entry.at,
      actor: entry.actor,
      description: entry.reason || 'Customer account approved for shopping.',
    })),
  ].reverse();
  return (
    <div className="lead-detail-page">
      {error && (
        <Alert
          type="error"
          title={error}
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}
      <Card className="lead-profile">
        <div className="lead-profile-layout">
          <Space size={18} align="start">
            <Avatar
              size={72}
              shape="square"
              className="lead-shop-avatar"
              icon={<ShopOutlined />}
            />
            <div>
              <Title level={3}>{customer.shopName || customer.name}</Title>
              <Space wrap size={12}>
                <Text type="secondary" copyable>
                  {customer.userId || customer.id}
                </Text>
                <StatusBadge status={statusName(customer.status)} />
              </Space>
            </div>
          </Space>
          {customer.status === 'pending' && (
            <Space wrap>
              <Button
                danger
                icon={<CloseOutlined />}
                disabled={submitting}
                onClick={() => onReview(customer, 'rejected')}
              >
                Reject
              </Button>
              <Button
                type="primary"
                icon={<AuditOutlined />}
                disabled={submitting}
                onClick={() => onReview(customer, 'approved')}
              >
                Approve
              </Button>
            </Space>
          )}
        </div>
      </Card>
      <Tabs
        key={customer.userId || customer.id}
        className="lead-detail-tabs"
        defaultActiveKey="details"
        items={[
          {
            key: 'details',
            label: 'Details',
            icon: <ShopOutlined />,
            children: (
              <>
                <Card
                  title="Owner & contact information"
                  className="lead-detail-card"
                >
                  <Descriptions
                    column={{ xs: 1, sm: 2, lg: 3 }}
                    items={[
                      {
                        key: 'name',
                        label: 'Owner name',
                        children: customer.name,
                      },
                      {
                        key: 'phone',
                        label: 'Phone',
                        children: (
                          <Text copyable={{ text: customer.phone }}>
                            <Typography.Link
                              className="lead-phone"
                              href={`tel:${customer.phone}`}
                            >
                              {formatPhone(customer.phone)}
                            </Typography.Link>
                          </Text>
                        ),
                      },
                    ]}
                  />
                </Card>
                <Card
                  title={
                    <Space>
                      <ShopOutlined />
                      Shop information
                    </Space>
                  }
                  className="lead-detail-card"
                >
                  <Descriptions
                    column={{ xs: 1, sm: 2, lg: 3 }}
                    items={[
                      {
                        key: 'shop',
                        label: 'Shop Name',
                        children: customer.shopName || '—',
                      },
                      {
                        key: 'source',
                        label: 'Registration source',
                        children: 'Customer mobile app',
                      },
                      {
                        key: 'status',
                        label: 'Status',
                        children: (
                          <StatusBadge status={statusName(customer.status)} />
                        ),
                      },
                      {
                        key: 'submitted',
                        label: 'Submitted',
                        children: date(customer.createdAt),
                      },
                      {
                        key: 'reviewed',
                        label: 'Reviewed',
                        children: date(customer.reviewedAt),
                      },
                    ]}
                  />
                </Card>
                {customer.rejectionReason && (
                  <Alert
                    type="warning"
                    title="Review reason"
                    description={customer.rejectionReason}
                    showIcon
                    style={{ marginBottom: 16, whiteSpace: 'pre-wrap' }}
                  />
                )}
                <Card
                  title={
                    <Space>
                      <EnvironmentOutlined />
                      Address
                    </Space>
                  }
                  className="lead-detail-card"
                >
                  <Descriptions
                    column={{ xs: 1, sm: 2, lg: 3 }}
                    items={[
                      {
                        key: 'address',
                        label: 'Full address',
                        span: 3,
                        children: customer.address || '—',
                      },
                      {
                        key: 'lat',
                        label: 'Latitude',
                        children: customer.location?.lat.toFixed(6) ?? '—',
                      },
                      {
                        key: 'lng',
                        label: 'Longitude',
                        children: customer.location?.lng.toFixed(6) ?? '—',
                      },
                    ]}
                  />
                </Card>
                <Card
                  title={
                    <Space>
                      <EnvironmentOutlined />
                      Shop location
                    </Space>
                  }
                  className="lead-detail-card"
                  extra={
                    mapUrl && (
                      <Space wrap>
                        <Button
                          icon={<CopyOutlined />}
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(mapUrl);
                              message.success('Address link copied');
                            } catch {
                              message.error('Could not copy address link.');
                            }
                          }}
                        >
                          Copy address link
                        </Button>
                        <Button
                          icon={<ExportOutlined />}
                          href={mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Open in Google Maps
                        </Button>
                      </Space>
                    )
                  }
                >
                  <RegistrationMap
                    location={customer.location}
                    shopName={customer.shopName || customer.name}
                  />
                </Card>
              </>
            ),
          },
          {
            key: 'activity',
            label: `Activity Log (${entries.length})`,
            icon: <ClockCircleOutlined />,
            children: (
              <Card className="lead-activity-card">
                <ol className="lead-activity-list">
                  {entries.map((entry, index) => (
                    <li key={`${entry.at}-${index}`}>
                      <span className="lead-activity-dot" aria-hidden="true" />
                      <Text strong className="lead-activity-event">
                        {entry.event}
                      </Text>
                      <div className="lead-activity-date">
                        <CalendarOutlined />
                        <Text>{date(entry.at)}</Text>
                      </div>
                      <div className="lead-activity-actor">
                        <UserOutlined />
                        <Text>
                          By: <Text strong>{entry.actor}</Text>
                        </Text>
                      </div>
                      <div className="lead-activity-description">
                        <FileTextOutlined />
                        <Text>{entry.description}</Text>
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
}
