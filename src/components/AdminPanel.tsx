"use client";
import { useEffect, useState } from "react";
import { createClient } from "../lib/supabaseClient";

export default function AdminPanel({ user }: { user: any }) {
  const supabase = createClient();
  const [users, setUsers] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      // Fetch users (from a 'profiles' table or user_metadata)
      const { data: usersData, error: usersError } = await supabase.from("profiles").select("*");
      // Fetch all tasks
      const { data: tasksData, error: tasksError } = await supabase.from("tasks").select("*");
      if (usersError || tasksError) setError("Failed to fetch data");
      setUsers(usersData || []);
      setTasks(tasksData || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  if (loading) return <div>Loading admin panel...</div>;
  if (error) return <div className="text-red-500">{error}</div>;

  return (
    <div className="max-w-3xl mx-auto mt-10 p-6 bg-white rounded shadow">
      <h2 className="text-2xl font-bold mb-4">Admin Panel</h2>
      <h3 className="text-xl font-semibold mb-2">Users</h3>
      <table className="w-full mb-6 border">
        <thead>
          <tr className="bg-gray-100">
            <th className="p-2 border">Email</th>
            <th className="p-2 border">Role</th>
            <th className="p-2 border">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u: any) => (
            <tr key={u.id}>
              <td className="p-2 border">{u.email}</td>
              <td className="p-2 border">{u.role}</td>
              <td className="p-2 border">{/* Add actions like promote/demote/delete here */}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3 className="text-xl font-semibold mb-2">All Tasks</h3>
      <table className="w-full border">
        <thead>
          <tr className="bg-gray-100">
            <th className="p-2 border">Description</th>
            <th className="p-2 border">Status</th>
            <th className="p-2 border">User</th>
            <th className="p-2 border">Collector</th>
            <th className="p-2 border">Created</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((t: any) => (
            <tr key={t.id}>
              <td className="p-2 border">{t.description}</td>
              <td className="p-2 border">{t.status}</td>
              <td className="p-2 border">{t.user_id}</td>
              <td className="p-2 border">{t.collector_id || '-'}</td>
              <td className="p-2 border">{t.created_at}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
