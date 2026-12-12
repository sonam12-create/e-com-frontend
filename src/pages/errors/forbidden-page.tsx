import { Link } from 'react-router';

import { StatusPage } from '@/components/status-page';
import { Button } from '@/components/ui/button';

export function ForbiddenPage() {
  return (
    <StatusPage
      eyebrow="403"
      title="You don't have access to this"
      actions={
        <Button asChild>
          <Link to="/">Go to the home page</Link>
        </Button>
      }
    >
      Your account doesn't have the role this page needs. If you think it should, ask an
      administrator.
    </StatusPage>
  );
}
