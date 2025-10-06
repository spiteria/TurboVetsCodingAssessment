// Uncomment this line to use CSS modules
import styles from './app.module.css';
import { useEffect, useState } from 'react';
import { createTask, deleteTask, listTasks, login, register, updateTask } from './api';
import { TaskDTO } from 'libs';

type View = 'auth' | 'tasks';

export function App() {
  const [view, setView] = useState<View>('auth');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tasks, setTasks] = useState<TaskDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  async function auth(action: 'login' | 'register') {
    setError(null); setLoading(true);
    try {
      if (action === 'login') await login(email, password); else await register(email, password);
      setView('tasks');
    } catch (e: any) { setError(e.response?.data?.error || 'Auth failed'); }
    finally { setLoading(false); }
  }

  async function refresh() {
    setLoading(true);
    try { setTasks(await listTasks()); } catch (e: any) { setError(e.response?.data?.error || 'Load failed'); }
    finally { setLoading(false); }
  }

  useEffect(() => { if (view==='tasks') refresh(); }, [view]);

  async function addTask() {
    if (!newTitle.trim()) return; setLoading(true);
    try { await createTask(newTitle, newDesc); setNewTitle(''); setNewDesc(''); await refresh(); }
    finally { setLoading(false); }
  }

  async function toggleStatus(t: TaskDTO) {
    const next = t.status === 'pending' ? 'in_progress' : t.status === 'in_progress' ? 'done' : 'pending';
    await updateTask(t.id, { status: next });
    await refresh();
  }

  async function remove(t: TaskDTO) { await deleteTask(t.id); await refresh(); }

  return (
    <div className={styles['container']}>
      <h1>Task Management</h1>
      {error && <p style={{color:'red'}}>{error}</p>}
      {view === 'auth' && (
        <div>
          <input placeholder='email' value={email} onChange={e=>setEmail(e.target.value)} />
          <input type='password' placeholder='password' value={password} onChange={e=>setPassword(e.target.value)} />
          <button disabled={loading} onClick={()=>auth('login')}>Login</button>
          <button disabled={loading} onClick={()=>auth('register')}>Register</button>
        </div>
      )}
      {view === 'tasks' && (
        <div>
          <div style={{marginBottom:'1rem'}}>
            <input placeholder='Title' value={newTitle} onChange={e=>setNewTitle(e.target.value)} />
            <input placeholder='Description' value={newDesc} onChange={e=>setNewDesc(e.target.value)} />
            <button onClick={addTask}>Add Task</button>
            <button onClick={refresh}>Refresh</button>
          </div>
          {loading && <p>Loading...</p>}
          <ul>
            {tasks.map(t => (
              <li key={t.id} style={{marginBottom:'.5rem'}}>
                <strong>{t.title}</strong> - {t.status} <br />
                {t.description}
                <div>
                  <button onClick={()=>toggleStatus(t)}>Next Status</button>
                  <button onClick={()=>remove(t)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default App;
