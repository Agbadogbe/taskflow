import { useState } from 'react';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { rules } from '../lib/forms';
import Logo from '../components/Logo';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    setError(null);
    setLoading(true);
    try {
      await login(values);
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <Card className="auth-card">
        <div style={{ marginBottom: 24 }}>
          <Logo />
        </div>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          Connexion
        </Typography.Title>
        <Typography.Paragraph type="secondary">Retrouvez vos tâches et celles de votre équipe.</Typography.Paragraph>
        {error && <Alert type="error" title={error} showIcon style={{ marginBottom: 16 }} role="alert" />}
        <Form layout="vertical" noValidate onFinish={onFinish} requiredMark={false} onValuesChange={() => error && setError(null)}>
          <Form.Item name="email" label="Adresse e-mail" rules={[rules.required("L'adresse e-mail est obligatoire."), rules.email]}>
            <Input prefix={<MailOutlined />} type="email" autoComplete="email" placeholder="nom@domaine.fr" size="large" />
          </Form.Item>
          <Form.Item name="password" label="Mot de passe" rules={[{ required: true, message: 'Le mot de passe est obligatoire.' }]}>
            <Input.Password prefix={<LockOutlined />} autoComplete="current-password" size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={loading}>
            Se connecter
          </Button>
        </Form>
        <Typography.Paragraph style={{ marginTop: 20, marginBottom: 0, textAlign: 'center' }}>
          Pas encore de compte ? <Link to="/register">Créer un compte</Link>
        </Typography.Paragraph>
      </Card>
    </div>
  );
}
