import { X, Bell, CheckCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { Notification } from '@/lib/types';

export function NotificationsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setLoading(true);
    (async () => {
      const { data } = await supabase
        .from('notifications')
        .select('id, user_id, title, body, is_read, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(30);
      setItems((data as Notification[]) ?? []);
      setLoading(false);
      // mark all read
      await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    })();
  }, [open, user]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm animate-fadeUp" onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[80vh] overflow-hidden rounded-2xl border border-white/10 bg-ink-850 shadow-card animate-fadeUp flex flex-col">
        <div className="flex items-center justify-between border-b border-white/8 px-4 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-neon-orange" />
            <span className="font-display text-lg font-bold text-white">الإشعارات</span>
          </div>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-slate-300 hover:bg-white/10" aria-label="إغلاق">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-2">
          {loading ? (
            <div className="py-10 text-center text-slate-400 text-sm">جاري التحميل...</div>
          ) : items.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCheck className="mx-auto h-10 w-10 text-slate-600" />
              <p className="mt-3 text-sm text-slate-400">لا توجد إشعارات</p>
            </div>
          ) : (
            items.map((n) => (
              <div key={n.id} className="rounded-xl border border-white/8 bg-ink-900/50 p-3">
                <div className="flex items-start gap-2">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-neon-orange" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-white">{n.title}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{n.body}</div>
                    <div className="mt-1 text-[10px] text-slate-500">
                      {new Date(n.created_at).toLocaleDateString('ar', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
