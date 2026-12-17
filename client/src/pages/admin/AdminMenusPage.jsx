import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useSite } from '../../context/SiteContext';

export default function AdminMenusPage() {
  const { refreshSite } = useSite();
  const [menus, setMenus] = useState({ header: [], footer: [] });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiFetch('/api/admin/settings').then((res) => {
      if (res.config?.menus) setMenus(res.config.menus);
    });
  }, []);

  function addHeaderItem() {
    setMenus((m) => ({
      ...m,
      header: [...m.header, { id: `m-${Date.now()}`, label: 'New Link', url: '/', external: false, children: [] }],
    }));
  }

  function addSubItem(parentIdx) {
    setMenus((m) => {
      const header = m.header.map((item, idx) =>
        idx === parentIdx
          ? { ...item, children: [...(item.children || []), { id: `s-${Date.now()}`, label: 'Sub-item', url: '/blog', external: false }] }
          : item
      );
      return { ...m, header };
    });
  }

  async function saveMenus() {
    await apiFetch('/api/admin/settings/menus', { method: 'PUT', body: JSON.stringify({ value: menus }) });
    await refreshSite();
    setMsg('Navigation menus updated.');
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Menu Builder</h1>
          <p className="text-sm text-slate-500">Build multi-level header dropdowns and footer links.</p>
        </div>
        <button onClick={saveMenus} className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2">
          <Save className="w-4 h-4" /> Save Menus
        </button>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-500 text-sm">{msg}</div>}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Header Navigation</h2>
          <button onClick={addHeaderItem} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add Top Item
          </button>
        </div>

        {menus.header.map((item, idx) => (
          <div key={item.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="grid sm:grid-cols-12 gap-2 items-center">
              <input
                value={item.label}
                onChange={(e) => {
                  const header = [...menus.header];
                  header[idx] = { ...header[idx], label: e.target.value };
                  setMenus({ ...menus, header });
                }}
                placeholder="Label"
                className="sm:col-span-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm"
              />
              <input
                value={item.url}
                onChange={(e) => {
                  const header = [...menus.header];
                  header[idx] = { ...header[idx], url: e.target.value };
                  setMenus({ ...menus, header });
                }}
                placeholder="/path or https://..."
                className="sm:col-span-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-sm font-mono"
              />
              <div className="sm:col-span-3 flex items-center justify-end gap-2">
                <button onClick={() => addSubItem(idx)} className="text-xs text-blue-500 font-semibold">+ Submenu</button>
                <button
                  onClick={() => setMenus({ ...menus, header: menus.header.filter((_, i) => i !== idx) })}
                  className="p-1.5 text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {item.children?.length > 0 && (
              <div className="pl-6 space-y-2 border-l-2 border-slate-200 dark:border-slate-700">
                {item.children.map((sub, sIdx) => (
                  <div key={sub.id} className="grid sm:grid-cols-12 gap-2 items-center">
                    <input
                      value={sub.label}
                      onChange={(e) => {
                        const header = [...menus.header];
                        const children = [...header[idx].children];
                        children[sIdx] = { ...children[sIdx], label: e.target.value };
                        header[idx] = { ...header[idx], children };
                        setMenus({ ...menus, header });
                      }}
                      className="sm:col-span-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1 text-xs"
                    />
                    <input
                      value={sub.url}
                      onChange={(e) => {
                        const header = [...menus.header];
                        const children = [...header[idx].children];
                        children[sIdx] = { ...children[sIdx], url: e.target.value };
                        header[idx] = { ...header[idx], children };
                        setMenus({ ...menus, header });
                      }}
                      className="sm:col-span-6 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1 text-xs font-mono"
                    />
                    <button
                      onClick={() => {
                        const header = [...menus.header];
                        header[idx] = { ...header[idx], children: header[idx].children.filter((_, i) => i !== sIdx) };
                        setMenus({ ...menus, header });
                      }}
                      className="sm:col-span-2 text-rose-500 justify-self-end"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
