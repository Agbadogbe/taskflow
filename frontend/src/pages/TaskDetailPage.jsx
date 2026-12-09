import { useState } from 'react';
import { App, Button, Card, Col, Descriptions, Empty, Flex, Form, Input, Row, Select, Skeleton, Typography } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useApi } from '../lib/useApi';
import { formatDateTime } from '../lib/dates';
import { STATUS, toOptions } from '../lib/labels';
import { showApiError } from '../lib/forms';
import { useTasks } from '../tasks/TaskContext';
import { DueDate, PriorityTag, StatusTag, TagList } from '../tasks/TaskBits';
import PageHeader from '../components/PageHeader';
import LoadError from '../components/LoadError';

function Comments({ taskId }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [sending, setSending] = useState(false);
  const { data, reload } = useApi(() => api.comments(taskId), [taskId]);

  const send = async ({ body }) => {
    setSending(true);
    try {
      await api.addComment(taskId, { body });
      form.resetFields();
      reload();
    } catch (err) {
      showApiError(err, { form, message });
    } finally {
      setSending(false);
    }
  };

  return (
    <Card title="Commentaires">
      {!data ? (
        <Skeleton active paragraph={{ rows: 2 }} />
      ) : data.items.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Aucun commentaire." />
      ) : (
        data.items.map((c) => (
          <div key={c.id} className="comment">
            <Typography.Text strong>{c.author.name}</Typography.Text>{' '}
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {formatDateTime(c.createdAt)}
            </Typography.Text>
            <Typography.Paragraph style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{c.body}</Typography.Paragraph>
          </div>
        ))
      )}
      <Form form={form} onFinish={send} style={{ marginTop: 16 }}>
        <Form.Item
          name="body"
          rules={[
            { required: true, whitespace: true, message: 'Le commentaire est vide.' },
            { max: 2000, message: 'Un commentaire ne peut pas dépasser 2000 caractères.' },
          ]}
        >
          <Input.TextArea rows={3} placeholder="Ajouter un commentaire…" />
        </Form.Item>
        <Button htmlType="submit" loading={sending}>
          Publier
        </Button>
      </Form>
    </Card>
  );
}

export default function TaskDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { version, openForm, confirmDelete, setStatus } = useTasks();
  const { data, error, reload } = useApi(() => api.task(id), [id, version]);

  if (error) return <LoadError error={error} onRetry={reload} backTo="/tasks" backLabel="Retour aux tâches" />;
  if (!data) return <Skeleton active />;
  const task = data.task;
  const { canEdit, canDelete } = task.permissions;

  return (
    <>
      <PageHeader
        back={
          <Button type="link" icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} style={{ paddingLeft: 0 }}>
            Retour
          </Button>
        }
        title={task.title}
        extra={
          <>
            <Button icon={<EditOutlined />} disabled={!canEdit} onClick={() => openForm({ task })}>
              Modifier
            </Button>
            <Button
              danger
              icon={<DeleteOutlined />}
              disabled={!canDelete}
              onClick={() => confirmDelete(task, { onDeleted: () => navigate('/tasks', { replace: true }) })}
            >
              Supprimer
            </Button>
          </>
        }
      />
      {!canEdit && (
        <Typography.Paragraph type="secondary">
          Lecture seule : seuls le créateur, le responsable ou un administrateur du projet peuvent modifier cette tâche.
        </Typography.Paragraph>
      )}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={15}>
          <Flex vertical gap={16}>
            <Card title="Description">
              {task.description ? (
                <Typography.Paragraph style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{task.description}</Typography.Paragraph>
              ) : (
                <Typography.Text type="secondary">Pas de description.</Typography.Text>
              )}
            </Card>
            <Comments taskId={task.id} />
          </Flex>
        </Col>
        <Col xs={24} lg={9}>
          <Card title="Détails">
            <Descriptions column={1} size="small" colon={false} styles={{ label: { width: 120 } }}>
              <Descriptions.Item label="Statut">
                {canEdit ? (
                  <Select
                    value={task.status}
                    options={toOptions(STATUS)}
                    onChange={(s) => setStatus(task, s)}
                    style={{ width: 140 }}
                    aria-label="Changer le statut"
                  />
                ) : (
                  <StatusTag status={task.status} />
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Priorité">
                <PriorityTag priority={task.priority} />
              </Descriptions.Item>
              <Descriptions.Item label="Échéance">
                <DueDate task={task} />
              </Descriptions.Item>
              <Descriptions.Item label="Projet">
                {task.project ? <Link to={`/projects/${task.project.id}`}>{task.project.name}</Link> : 'Tâche personnelle'}
              </Descriptions.Item>
              <Descriptions.Item label="Responsable">{task.assignee?.name ?? 'Non attribuée'}</Descriptions.Item>
              <Descriptions.Item label="Créée par">{task.creator.name}</Descriptions.Item>
              <Descriptions.Item label="Étiquettes">
                {task.tags.length ? <TagList tags={task.tags} /> : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Créée le">{formatDateTime(task.createdAt)}</Descriptions.Item>
              <Descriptions.Item label="Modifiée le">{formatDateTime(task.updatedAt)}</Descriptions.Item>
              {task.completedAt && <Descriptions.Item label="Terminée le">{formatDateTime(task.completedAt)}</Descriptions.Item>}
            </Descriptions>
          </Card>
        </Col>
      </Row>
    </>
  );
}
