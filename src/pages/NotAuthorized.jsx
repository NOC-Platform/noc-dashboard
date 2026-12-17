import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export default function NotAuthorized({ reason = 'forbidden', title, description }) {
  const navigate = useNavigate();

  const copy = {
    forbidden: {
      title: title || 'Access restricted',
      description:
        description ||
        'Your account does not have permission to view this page. If you believe this is a mistake, contact your administrator.',
    },
    disabled: {
      title: title || 'Module not available',
      description:
        description ||
        'This feature has been disabled for your workspace. Ask your administrator to enable it or upgrade your plan.',
    },
    role: {
      title: title || 'Wrong workspace',
      description:
        description ||
        'You are signed in as a different role. Use the correct dashboard for your account.',
    },
  };

  const content = copy[reason] || copy.forbidden;

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
        <ShieldAlert size={30} />
      </div>
      <h1 className="mt-5 text-2xl font-bold text-gray-900 dark:text-white">{content.title}</h1>
      <p className="mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">{content.description}</p>
      <div className="mt-6 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
        >
          <ArrowLeft size={15} /> Go back
        </button>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Return home
        </Link>
      </div>
    </div>
  );
}