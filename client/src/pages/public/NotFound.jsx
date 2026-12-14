import { ButtonLink } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/States.jsx';
import { FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16">
      <EmptyState icon={FileQuestion} title="Page not found" action={<ButtonLink to="/">CivicSense</ButtonLink>}>
        The page you are looking for does not exist.
      </EmptyState>
    </div>
  );
}
