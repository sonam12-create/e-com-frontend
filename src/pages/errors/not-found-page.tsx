import { Link } from 'react-router';

import { StatusPage } from '@/components/status-page';
import { Button } from '@/components/ui/button';

export function NotFoundPage({ what = 'page' }: { what?: string }) {
  return (
    <StatusPage
      eyebrow="404"
      title={`We couldn't find that ${what}`}
      actions={
        <>
          <Button asChild>
            <Link to="/shop">Browse the shop</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Go to the home page</Link>
          </Button>
        </>
      }
    >
      It may have been moved, taken off sale, or the link has a typo.
    </StatusPage>
  );
}

export default NotFoundPage;
