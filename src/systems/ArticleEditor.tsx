import { useState, useEffect } from 'react'

export default function ArticleEditorPage({ mode = 'create' }: { mode?: 'create' | 'edit' }) {
  const [tab, setTab] = useState<'content' | 'seo' | 'settings'>('content')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [categories, setCategories] = useState<any[]>([])
  const [status, setStatus] = useState('DRAFT')
  const [pinned, setPinned] = useState(false)
  const [aiStatus, setAiStatus] = useState<'idle' | 'processing' | 'done'>('idle')
  const [featuredImage, setFeaturedImage] = useState('')

  useEffect(() => {
    // Fetch categories to populate the UI
    const fetchCategories = async () => {
      try {
        const token = localStorage.getItem('adminToken');
        const res = await fetch('/api/admin/categories', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setCategories(data || []);
          if (data.length > 0) setCategoryId(data[0].id);
        }
      } catch (e) {
        console.error('Failed to fetch categories', e);
      }
    };
    fetchCategories();
  }, []);

  const handlePublish = async (overrideStatus?: string) => {
    if (!title.trim()) {
      alert('Title is required');
      return;
    }
    if (!categoryId) {
      alert('Category is required');
      return;
    }

    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch('/api/admin/articles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          slug: title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
          excerpt: '',
          content: body,
          status: overrideStatus || status,
          categoryId: categoryId,
          featuredImage,
        })
      });
      if (res.ok) {
        alert('Article Saved!');
        setTitle('');
        setBody('');
      } else {
        const errorData = await res.json().catch(() => ({}));
        alert(`Error saving article: ${errorData.error || 'Unknown error'}`);
      }
    } catch (e) {
      console.error(e);
      alert('Error saving article');
    }
  }

  function runAI() {
    setAiStatus('processing')
    setTimeout(() => setAiStatus('done'), 2000)
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
      {/* Editor */}
      <div className="xl:col-span-2 space-y-4">
        <input type="text" placeholder="Article title…" value={title} onChange={e => setTitle(e.target.value)}
          className="w-full text-lg font-bold bg-zinc-950 border border-zinc-800 rounded-sm px-4 py-3 text-white placeholder-zinc-700 outline-none focus:border-zinc-600 transition-colors" />

        <div className="bg-zinc-950 border border-zinc-800 rounded-sm">
          <div className="flex items-center gap-0.5 px-3 py-2 border-b border-zinc-900 flex-wrap gap-y-1">
            {['B', 'I', 'U', '—', 'H1', 'H2', '❝', '≡', '⚯', '🔗', '◎'].map(t => (
              <button key={t} className="w-8 h-7 text-xs text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-sm transition-colors">{t}</button>
            ))}
            <div className="ml-auto">
              <button onClick={runAI}
                className={`text-[10px] font-mono px-2.5 py-1.5 rounded-sm transition-colors border ${
                  aiStatus === 'processing' ? 'bg-yellow-950 text-yellow-400 border-yellow-900' :
                  aiStatus === 'done' ? 'bg-green-950 text-green-400 border-green-900' :
                  'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border-zinc-700'
                }`}>
                {aiStatus === 'processing' ? '⟳ Rewriting…' : aiStatus === 'done' ? '✓ AI Done' : '✦ AI Rewrite'}
              </button>
            </div>
          </div>
          <textarea value={body} onChange={e => setBody(e.target.value)}
            placeholder="Write your article content… Or paste the original article and use AI Rewrite to generate a unique version."
            className="w-full min-h-[360px] bg-transparent px-4 py-4 text-sm text-zinc-200 placeholder-zinc-700 outline-none resize-none leading-7" />
        </div>

        {/* Metadata tabs */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-sm">
          <div className="flex border-b border-zinc-900">
            {(['content', 'seo', 'settings'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-4 py-2.5 text-xs font-medium capitalize transition-colors ${tab === t ? 'text-white border-b-2 border-white' : 'text-zinc-500 hover:text-zinc-300'}`}>
                {t === 'seo' ? 'SEO' : t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <div className="p-4 space-y-3">
            {tab === 'content' && (
              <>
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">Excerpt</label>
                  <textarea rows={3} className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 outline-none focus:border-zinc-600 resize-none placeholder-zinc-700 transition-colors" placeholder="Short summary for article previews and social sharing…" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">Tags (comma separated)</label>
                  <input type="text" className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 outline-none focus:border-zinc-600 transition-colors" placeholder="Bitcoin, ETF, Institutional, Bull Run" />
                </div>
              </>
            )}
            {tab === 'seo' && (
              <>
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">SEO Title</label>
                  <input type="text" defaultValue={title} className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 outline-none focus:border-zinc-600 transition-colors" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">URL Slug</label>
                  <input type="text" defaultValue={title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')} className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 font-mono outline-none focus:border-zinc-600 transition-colors" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">Original Source URL (if RSS/AI rewrite)</label>
                  <input type="url" className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 font-mono outline-none focus:border-zinc-600 transition-colors" placeholder="https://original-article-url.com" />
                </div>
              </>
            )}
            {tab === 'settings' && (
              <div className="space-y-3">
                {[
                  ['Enable Comments', true],
                  ['Feature in Newsletter', false],
                  ['Breaking News', false],
                  ["Editor's Pick", false],
                  ['AI Enhanced', false],
                ].map(([label, val]) => (
                  <label key={String(label)} className="flex items-center justify-between cursor-pointer">
                    <span className="text-xs text-zinc-300">{String(label)}</span>
                    <input type="checkbox" defaultChecked={Boolean(val)} className="accent-white w-4 h-4" />
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="space-y-4">
        {/* Publish */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-sm p-4 space-y-3">
          <div className="text-white font-semibold text-sm">Publish</div>
          <div>
            <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">Status</label>
            <select value={status} onChange={e => setStatus(e.target.value as typeof status)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 outline-none focus:border-zinc-600 transition-colors">
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="SCHEDULED">Scheduled</option>
            </select>
          </div>
          {status === 'SCHEDULED' && (
            <div>
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">Publish Date & Time</label>
              <input type="datetime-local" className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 outline-none focus:border-zinc-600 transition-colors" />
            </div>
          )}
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-xs text-zinc-300">Pin as featured</span>
            <input type="checkbox" checked={pinned} onChange={() => setPinned(!pinned)} className="accent-white w-4 h-4" />
          </label>
          <div className="flex gap-2 pt-1">
            <button 
              onClick={() => { setStatus('DRAFT'); handlePublish('DRAFT'); }}
              className="flex-1 py-2 text-xs font-medium text-zinc-400 border border-zinc-700 rounded-sm hover:border-zinc-500 hover:text-zinc-200 transition-colors">
              Save Draft
            </button>
            <button 
              onClick={() => handlePublish()}
              className="flex-1 py-2 text-xs font-semibold bg-white text-black rounded-sm hover:bg-zinc-200 transition-colors">
              {status === 'SCHEDULED' ? 'Schedule' : mode === 'edit' ? 'Update' : 'Publish'}
            </button>
          </div>
        </div>

        {/* Category */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-sm p-4">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-3">Category</div>
          <div className="space-y-1.5">
            {categories.map(c => (
              <label key={c.id} className="flex items-center gap-2 cursor-pointer group">
                <input type="radio" name="cat" value={c.id} checked={categoryId === c.id} onChange={() => setCategoryId(c.id)} className="accent-white" />
                <span className={`text-xs transition-colors ${categoryId === c.id ? 'text-white font-medium' : 'text-zinc-400 group-hover:text-zinc-200'}`}>{c.name}</span>
              </label>
            ))}
            {categories.length === 0 && <div className="text-zinc-500 text-xs">No categories found.</div>}
          </div>
        </div>

        {/* Cover image */}
        <div className="bg-zinc-950 border border-zinc-800 rounded-sm p-4">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-3">Cover Image URL</div>
          <input type="url" value={featuredImage} onChange={e => setFeaturedImage(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-zinc-200 outline-none focus:border-zinc-600 transition-colors mb-3" placeholder="https://..." />
          {featuredImage ? (
            <img src={featuredImage} alt="Cover Preview" className="w-full h-32 object-cover rounded-sm bg-zinc-900" />
          ) : (
            <div className="border-2 border-dashed border-zinc-800 rounded-sm p-6 text-center hover:border-zinc-600 cursor-pointer transition-colors">
              <div className="text-zinc-600 text-2xl mb-2">◎</div>
              <div className="text-zinc-500 text-xs">No cover image</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
