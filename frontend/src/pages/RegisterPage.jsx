import { useState } from 'react';
import { App, Button, Card, Form, Input, Typography } from 'antd';
import { LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { rules, showApiError } from '../lib/forms';
import Logo from '../components/Logo';

export default function RegisterPage() {
  const { register } = useAuth();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const onFinish = async ({ name, email, password }) => {
    setLoading(true);
    try {
      await register({ name, email, password });
      message.success('Compte créé, bienvenue sur TaskFlow !');
      navigate('/', { replace: true });
    } catch (err) {
      // 409 : adresse déjà utilisée, affichée sous le champ e-mail.
      if (err.code === 'EMAIL_TAKEN') form.setFields([{ name: 'email', errors: [err.message] }]);
      else showApiError(err, { form, message });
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
          Créer un compte
        </Typography.Title>
        <Form form={form} layout="vertical" noValidate onFinish={onFinish} requiredMark={false}>
          <Form.Item name="name" label="Nom" rules={[rules.required('Le nom est obligatoire.'), rules.max(100, 'Le nom')]}>
            <Input prefix={<UserOutlined />} autoComplete="name" placeholder="Prénom Nom" size="large" />
          </Form.Item>
          <Form.Item name="email" label="Adresse e-mail" rules={[rules.required("L'adresse e-mail est obligatoire."), rules.email]}>
            <Input prefix={<MailOutlined />} type="email" autoComplete="email" placeholder="nom@domaine.fr" size="large" />
          </Form.Item>
          <Form.Item
            name="password"
            label="Mot de passe"
            extra="8 caractères minimum."
            rules={[{ required: true, message: 'Le mot de passe est obligatoire.' }, rules.password]}
            hasFeedback
          >
            <Input.Password prefix={<LockOutlined />} autoComplete="new-password" size="large" />
          </Form.Item>
          <Form.Item
            name="confirm"
            label="Confirmer le mot de passe"
            dependencies={['password']}
            hasFeedback
            rules={[
              { required: true, message: 'Confirmez le mot de passe.' },
              ({ getFieldValue }) => ({
                validator: (_, value) =>
                  !value || getFieldValue('password') === value
                    ? Promise.resolve()
                    : Promise.reject(new Error('Les deux mots de passe ne correspondent pas.')),
              }),
            ]}
          >
            <Input.Password prefix={<LockOutlined />} autoComplete="new-password" size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block size="large" loading={loading}>
            Créer mon compte
          </Button>
        </Form>
        <Typography.Paragraph style={{ marginTop: 20, marginBottom: 0, textAlign: 'center' }}>
          Déjà inscrit ? <Link to="/login">Se connecter</Link>
        </Typography.Paragraph>
      </Card>
    </div>
  );
}
