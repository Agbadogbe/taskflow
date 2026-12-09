import { Button, Result } from 'antd';
import { Link } from 'react-router-dom';

/** Affiche une erreur de chargement : 404 explicite, sinon message + bouton « Réessayer ». */
export default function LoadError({ error, onRetry, backTo = '/', backLabel = 'Retour au tableau de bord' }) {
  if (error?.status === 404) {
    return (
      <Result
        status="404"
        title="Introuvable"
        subTitle={error.message}
        extra={
          <Link to={backTo}>
            <Button type="primary">{backLabel}</Button>
          </Link>
        }
      />
    );
  }
  return (
    <Result
      status="warning"
      title="Le chargement a échoué"
      subTitle={error?.message}
      extra={onRetry && <Button onClick={onRetry}>Réessayer</Button>}
    />
  );
}
