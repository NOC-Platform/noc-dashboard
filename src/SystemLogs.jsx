import Layout from './Layout';
export default function SystemLogs() {
  const isDark = document.documentElement.classList.contains('dark');
  return (
    <Layout role="admin">
      <h1 className={`text-3xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>System Activity Logs</h1>
      <div className={`p-8 rounded-xl border text-center ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <p className="text-gray-500 font-medium">Audit trail coming soon.</p>
      </div>
    </Layout>
  );
}