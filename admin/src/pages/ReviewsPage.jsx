import React, { useEffect, useState } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { api, formatDate } from '../api';
import { PageHeader, Loading, Empty, useToast } from '../components/ui';

export default function ReviewsPage() {
  const toast = useToast();
  const [list, setList] = useState(null);

  useEffect(() => {
    api.reviews().then((r) => setList(r.reviews)).catch((e) => toast(e.message, 'error'));
  }, [toast]);

  const remove = async (r) => {
    if (!window.confirm(`Delete this review by ${r.userName}? The product rating will be recalculated.`)) return;
    try {
      await api.deleteReview(r.id);
      setList((l) => l.filter((x) => x.id !== r.id));
      toast('Review deleted');
    } catch (err) { toast(err.message, 'error'); }
  };

  if (!list) return <Loading />;

  return (
    <>
      <PageHeader title="Product Reviews" subtitle="Reviews customers left on product pages. Delete spam or inappropriate ones." />
      <div className="stack">
        {[...list].reverse().map((r) => (
          <article key={r.id} className="card inquiry">
            <div className="inquiry-head">
              <div>
                <span className="stars">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={14} fill={i < r.rating ? 'currentColor' : 'none'} />)}</span>
                <strong> {r.userName}</strong>
                <div className="muted small">{r.productName} · {formatDate(r.createdAt)}</div>
              </div>
              <button className="icon-btn danger" title="Delete" onClick={() => remove(r)}><Trash2 size={15} /></button>
            </div>
            <p className="inquiry-body">{r.comment}</p>
          </article>
        ))}
        {!list.length && <Empty>No reviews yet.</Empty>}
      </div>
    </>
  );
}
