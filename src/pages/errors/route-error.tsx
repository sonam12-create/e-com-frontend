import { isRouteErrorResponse, Link, useRouteError } from 'react-router';

import { ApiError } from '@/api/client';
import { StatusPage } from '@/components/status-page';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/errors';

import { ForbiddenPage } from './forbidden-page';
import { NotFoundPage } from './not-found-page';

/** Route error boundary: 404/403 get their pages, anything else a retry screen. */
export function RouteError() {
  const error = useRouteError();

  if ((isRouteErrorResponse(error) && error.status === 404) || isStatus(error, 404)) {
    return <NotFoundPage />;
  }
  if (isStatus(error, 403)) return <ForbiddenPage />;

  return (
    <StatusPage
      eyebrow="Error"
      title="This page didn't load"
      actions={
        <>
          <Button
            onClick={() => {
              window.location.reload();
            }}
          >
            Reload the page
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Go to the home page</Link>
          </Button>
        </>
      }
    >
      {errorMessage(error)}
    </StatusPage>
  );
}

const isStatus = (e: unknown, status: number) => e instanceof ApiError && e.status === status;

export default RouteError;
