import LoadError from '../components/LoadError';

export default function NotFoundPage() {
  return <LoadError error={{ status: 404, message: "Cette page n'existe pas." }} />;
}
