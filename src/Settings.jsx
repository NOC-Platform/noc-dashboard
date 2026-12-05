import Layout from './Layout';
export default function Settings() {
  const isDark = document.documentElement.classList.contains('dark');
  return (
    <Layout role="admin">
      <h1 className={`text-3xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>System Settings</h1>
      <div className={`p-6 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <h2 className="text-xl font-bold mb-4">Account Profile</h2>
        <p className="text-gray-500 mb-4">Logged in as tech1@testisp.com</p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1 opacity-70">Company Name</label>
            <input type="text" value="Test ISP" readOnly className={`w-full p-2 rounded border ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-300'}`} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 opacity-70">Account Type</label>
            <input type="text" value="Enterprise Admin" readOnly className={`w-full p-2 rounded border ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-300'}`} />
          </div>
        </div>
      </div>
    </Layout>
  );
}