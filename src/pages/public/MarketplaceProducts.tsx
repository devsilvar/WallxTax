import { useEffect, useState } from 'react';
import api from '@/lib/axios.ts';

interface Product { id:string; name:string; slug?:string; price:number|string; compareAtPrice?:number|string|null; imageUrl?:string|null; images?:string[]|null; category?:string|null; description?:string|null; }
export default function MarketplaceProducts(){
 const [items,setItems]=useState<Product[]>([]); const [search,setSearch]=useState(''); const [loading,setLoading]=useState(true); const [error,setError]=useState<string|null>(null);
 useEffect(()=>{ let alive=true; setLoading(true);
  api.get('/marketplace/products',{params:{page:1,limit:24,...(search?{search}:{})}}).then(r=>{ if(!alive)return; const d=r.data; setItems(d.products||d.items||d.data||[]);}).catch(()=>alive&&setError('Could not load products.')).finally(()=>alive&&setLoading(false));
  return ()=>{alive=false}; },[search]);
 return (<main className="mx-auto max-w-6xl px-4 py-10"><h1 className="text-3xl font-bold">Marketplace</h1>
 <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search products…" className="mt-6 w-full rounded-lg border px-4 py-3" aria-label="Search products"/>
 {loading?<p className="mt-8 text-gray-500">Loading…</p>:error?<p className="mt-8 text-red-600">{error}</p>:!items.length?<p className="mt-8 text-gray-500">No products found.</p>:
 <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map(p=>{const img=p.imageUrl||p.images?.[0]; return (<a key={p.id} href={p.slug?`/marketplace/products/${p.slug}`:'#'} className="rounded-xl border bg-white overflow-hidden hover:shadow">{img?<img src={img} alt={p.name} className="h-48 w-full object-cover"/>:null}<div className="p-4"><h2 className="font-semibold">{p.name}</h2><p className="mt-1 text-primary-700 font-bold">{p.price}</p>{p.category?<p className="text-xs text-gray-500">{p.category}</p>:null}</div></a>);})}</div>}</main>);
}
