import { useState } from 'react';
import { Button, Card, Col, Empty, Flex, Progress, Row, Skeleton, Tag, Typography } from 'antd';
import { CalendarOutlined, PlusOutlined, TeamOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useApi } from '../lib/useApi';
import { formatDate } from '../lib/dates';
import { ROLE } from '../lib/labels';
import { useTasks } from '../tasks/TaskContext';
import ProjectFormModal from '../projects/ProjectFormModal';
import PageHeader from '../components/PageHeader';
import LoadError from '../components/LoadError';

function ProjectCard({ project }) {
  const navigate = useNavigate();
  const s = project.stats;
  const total = s.todo + s.inProgress + s.done;
  return (
    <Card hoverable className="project-card" style={{ height: '100%' }} onClick={() => navigate(`/projects/${project.id}`)}>
      <Flex justify="space-between" align="start" gap={8}>
        <Typography.Title level={5} style={{ margin: 0 }}>
          {project.name}
        </Typography.Title>
        <Tag color={project.myRole === 'admin' ? 'blue' : 'default'}>{ROLE[project.myRole]}</Tag>
      </Flex>
      <Typography.Paragraph type="secondary" ellipsis={{ rows: 2 }} style={{ margin: 0, minHeight: 44 }}>
        {project.description || 'Pas de description.'}
      </Typography.Paragraph>
      <Progress
        percent={total ? Math.round((s.done / total) * 100) : 0}
        size="small"
        format={() => `${s.done}/${total}`}
      />
      <Flex gap={16} wrap style={{ fontSize: 13 }}>
        <Typography.Text type="secondary">
          <TeamOutlined /> {s.members} membre{s.members > 1 ? 's' : ''}
        </Typography.Text>
        {project.endDate && (
          <Typography.Text type="secondary">
            <CalendarOutlined /> fin le {formatDate(project.endDate)}
          </Typography.Text>
        )}
        {s.overdue > 0 && <Typography.Text type="danger">{s.overdue} en retard</Typography.Text>}
      </Flex>
    </Card>
  );
}

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { version } = useTasks();
  const [creating, setCreating] = useState(false);
  const { data, error, reload } = useApi(() => api.projects(), [version]);

  return (
    <>
      <PageHeader
        title="Projets"
        subtitle="Regroupez les tâches et partagez-les avec votre équipe."
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
            Nouveau projet
          </Button>
        }
      />
      {error ? (
        <LoadError error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton active />
      ) : data.items.length === 0 ? (
        <Card>
          <Empty description="Vous ne faites partie d’aucun projet.">
            <Button type="primary" onClick={() => setCreating(true)}>
              Créer mon premier projet
            </Button>
          </Empty>
        </Card>
      ) : (
        <Row gutter={[16, 16]}>
          {data.items.map((p) => (
            <Col key={p.id} xs={24} md={12} xl={8}>
              <ProjectCard project={p} />
            </Col>
          ))}
        </Row>
      )}
      <ProjectFormModal open={creating} onClose={() => setCreating(false)} onSaved={(p) => navigate(`/projects/${p.id}`)} />
    </>
  );
}
