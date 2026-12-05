import { getTestData, isAdmin } from '@/lib/db';
import { authServer } from '@/lib/auth/guard';
import { notFound } from 'next/navigation';

export default async function HomePage() {
  const session = await authServer(true);
  if (!session || !await isAdmin(session)) notFound();

  let data: Awaited<ReturnType<typeof getTestData>>;
  try {
    data = await getTestData();
  } catch (error) {
    console.error(error);
    return (
      <div className="p-8 text-red-600">
        <p className="text-xl font-bold">Connection Failed</p>
      </div>
    );
  }

  return (
    <div className="p-8 font-sans">
      <p className="text-3xl font-title font-semibold mb-4">Test Table Contents</p>

      {data.length === 0 ? (
        <p>No records found</p>
      ) : (
        <div className="overflow-x-auto font-mono">
          <table className="min-w-full border">
            <thead className="bg-gray-100">
              <tr>
                {Object.keys(data[0]).map((key) => (
                  <th key={key} className="border p-2 text-left">
                    {key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, idx) => (
                <tr key={idx}>
                  {Object.values(row).map((val, i) => (
                    <td key={i} className="border p-2">
                      {String(val)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
