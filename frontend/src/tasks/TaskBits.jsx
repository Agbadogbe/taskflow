import { Space, Tag, Tooltip, Typography } from 'antd';
import { ClockCircleOutlined, ExclamationCircleFilled } from '@ant-design/icons';
import { PRIORITY, STATUS } from '../lib/labels';
import { dueLabel, formatDate } from '../lib/dates';

export function StatusTag({ status }) {
  const s = STATUS[status];
  return <Tag color={s.color}>{s.label}</Tag>;
}

export function PriorityTag({ priority }) {
  const p = PRIORITY[priority];
  return (
    <Tag color={p.color} variant="outlined">
      {p.label}
    </Tag>
  );
}

/** Échéance avec repère visuel : rouge si en retard, orange si aujourd'hui ou demain. */
export function DueDate({ task, compact = false }) {
  if (!task.dueDate) return <Typography.Text type="secondary">Sans échéance</Typography.Text>;
  const hint = dueLabel(task.dueDate, task.status);
  const soon = hint === "aujourd'hui" || hint === 'demain';
  const type = task.overdue ? 'danger' : soon ? 'warning' : undefined;
  const icon = task.overdue ? <ExclamationCircleFilled /> : <ClockCircleOutlined />;
  return (
    <Tooltip title={hint ? `Échéance ${hint}` : null}>
      <Typography.Text type={type} strong={task.overdue} style={{ whiteSpace: 'nowrap' }}>
        <Space size={4}>
          {icon}
          {formatDate(task.dueDate)}
          {!compact && task.overdue && <span>· en retard</span>}
        </Space>
      </Typography.Text>
    </Tooltip>
  );
}

export function TagList({ tags }) {
  if (!tags?.length) return null;
  return (
    <Space size={[4, 4]} wrap>
      {tags.map((t) => (
        <Tag key={t} variant="filled">
          #{t}
        </Tag>
      ))}
    </Space>
  );
}
