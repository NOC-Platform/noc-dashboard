import Layout from './Layout';
export default function Customers() {
  const isDark = document.documentElement.classList.contains('dark');
  return (
    <Layout role="admin">
      <h1 className={`text-3xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>Customer Directory</h1>
      <div className={`p-8 rounded-xl border text-center ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <p className="text-gray-500 font-medium">Customer management module coming in Phase 3.</p>
      </div>
    </Layout>
  );
}