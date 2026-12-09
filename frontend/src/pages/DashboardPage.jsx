import { useState } from 'react';
import { Card, Col, Empty, Flex, Progress, Row, Segmented, Skeleton, Typography } from 'antd';
import { CheckCircleOutlined, ClockCircleOutlined, ExclamationCircleOutlined, InboxOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useApi } from '../lib/useApi';
import { useTasks } from '../tasks/TaskContext';
import { DueDate, PriorityTag } from '../tasks/TaskBits';
import PageHeader from '../components/PageHeader';
import LoadError from '../components/LoadError';

function StatCard({ label, value, icon, to, tone }) {
  const navigate = useNavigate();
  return (
    <Card hoverable className={`stat-card ${tone ? `stat-card--${tone}` : ''}`} onClick={() => navigate(to)}>
      <Flex justify="space-between" align="start">
        <div>
          <Typography.Text type="secondary">{label}</Typography.Text>
          <div className="stat-value">{value}</div>
        </div>
        <span style={{ fontSize: 20, color: tone === 'danger' ? '#c8382f' : '#8a90a2' }}>{icon}</span>
      </Flex>
    </Card>
  );
}

function TaskMiniList({ tasks, empty }) {
  if (!tasks.length) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={empty} />;
  return (
    <Flex vertical>
      {tasks.map((t) => (
        <Link key={t.id} to={`/tasks/${t.id}`} className="comment" style={{ color: 'inherit' }}>
          <Flex justify="space-between" gap={12} align="center" wrap>
            <div style={{ minWidth: 0 }}>
              <Typography.Text strong ellipsis style={{ display: 'block' }}>
                {t.title}
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                {t.project?.name ?? 'Personnelle'} · {t.assignee?.name ?? 'Non attribuée'}
              </Typography.Text>
            </div>
            <Flex gap={8} align="center">
              <PriorityTag priority={t.priority} />
              <DueDate task={t} compact />
            </Flex>
          </Flex>
        </Link>
      ))}
    </Flex>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { version } = useTasks();
  const [scope, setScope] = useState('all');
  // `version` change après chaque création/modification : les indicateurs se rechargent.
  const { data, error, reload } = useApi(() => api.dashboard(scope), [scope, version]);

  if (error) return <LoadError error={error} onRetry={reload} />;
  const c = data?.counts;
  const mine = scope === 'mine' ? '&assigneeId=me' : '';
  const donePercent = c?.total ? Math.round((c.done / c.total) * 100) : 0;

  return (
    <>
      <PageHeader
        title={`Bonjour ${user?.name?.split(' ')[0] ?? ''}`}
        subtitle="Où en sont vos tâches aujourd’hui."
        extra={
          <Segmented
            value={scope}
            onChange={setScope}
            options={[
              { value: 'all', label: 'Toutes mes tâches' },
              { value: 'mine', label: 'Attribuées à moi' },
            ]}
          />
        }
      />
      {!data ? (
        <Skeleton active />
      ) : (
        <Flex vertical gap={16}>
          <Row gutter={[16, 16]}>
            <Col xs={12} lg={6}>
              <StatCard label="À faire" value={c.todo} icon={<InboxOutlined />} to={`/tasks?status=todo${mine}`} />
            </Col>
            <Col xs={12} lg={6}>
              <StatCard label="En cours" value={c.inProgress} icon={<ClockCircleOutlined />} to={`/tasks?status=in_progress${mine}`} />
            </Col>
            <Col xs={12} lg={6}>
              <StatCard label="Terminées" value={c.done} icon={<CheckCircleOutlined />} to={`/tasks?status=done${mine}`} />
            </Col>
            <Col xs={12} lg={6}>
              <StatCard
                label="En retard"
                value={c.overdue}
                icon={<ExclamationCircleOutlined />}
                to={`/tasks?overdue=true${mine}`}
                tone={c.overdue ? 'danger' : undefined}
              />
            </Col>
          </Row>

          <Card size="small">
            <Flex align="center" gap={16} wrap>
              <Typography.Text strong>Avancement</Typography.Text>
              <Progress percent={donePercent} style={{ flex: 1, minWidth: 180, margin: 0 }} />
              <Typography.Text type="secondary">
                {c.done} terminée{c.done > 1 ? 's' : ''} sur {c.total}
              </Typography.Text>
            </Flex>
          </Card>

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
              <Card
                title={
                  <Typography.Text type={c.overdue ? 'danger' : undefined} strong>
                    En retard ({c.overdue})
                  </Typography.Text>
                }
                extra={c.overdue > 0 && <Link to={`/tasks?overdue=true${mine}`}>Tout voir</Link>}
              >
                <TaskMiniList tasks={data.overdue} empty="Aucune tâche en retard." />
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card
                title={`À rendre sous ${data.dueSoonDays} jours (${c.dueSoon})`}
                extra={<Link to={`/tasks?sort=dueDate${mine}`}>Tout voir</Link>}
              >
                <TaskMiniList tasks={data.dueSoon} empty="Rien à rendre dans les prochains jours." />
              </Card>
            </Col>
          </Row>
        </Flex>
      )}
    </>
  );
}
