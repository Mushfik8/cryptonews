import { useState, useEffect, useRef } from 'react'

export default function MediaLibraryPage() {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchMedia();
  }, [search]);

  const fetchMedia = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const url = new URL('/api/admin/media', window.location.origin);
      if (search) url.searchParams.set('search', search);
      const res = await fetch(url.toString(), {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setImages(data.media || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const processFile = (file: File) => {
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64Url = ev.target?.result as string;
      try {
        const token = localStorage.getItem('adminToken');
        const res = await fetch('/api/admin/media/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            filename: file.name,
            url: base64Url,
            mimeType: file.type,
            size: file.size,
          })
        });
        if (res.ok) {
          fetchMedia(); // Refresh
        } else {
          alert('Upload failed');
        }
      } catch (e) {
        console.error(e);
        alert('Upload error');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this media?')) return;
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch(`/api/admin/media/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setImages(images.filter(img => img.id !== id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  function formatBytes(bytes: number, decimals = 2) {
    if (!+bytes) return '0 Bytes'
    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
  }

  return (
    <div className="space-y-4">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <input type="text" placeholder="Search media..." value={search} onChange={e => setSearch(e.target.value)}
            className="bg-zinc-900 border border-zinc-800 rounded-sm px-3 py-2 text-xs text-white outline-none focus:border-zinc-600 w-64 transition-colors" />
        </div>
        <button onClick={() => fileInputRef.current?.click()} className="text-xs font-semibold bg-white text-black px-4 py-2 rounded-sm hover:bg-zinc-200 transition-colors">
          Upload Files
        </button>
        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => { if (e.target.files && e.target.files[0]) processFile(e.target.files[0]); e.target.value = ''; }} />
      </div>

      {/* Drag & Drop Upload Zone */}
      <div 
        onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-sm p-12 flex flex-col items-center justify-center transition-colors cursor-pointer
          ${dragActive ? 'border-white bg-white/5' : 'border-zinc-800 hover:border-zinc-600 bg-zinc-950'}
        `}
      >
        <div className="text-4xl text-zinc-600 mb-3">⇪</div>
        <h3 className="text-white font-medium text-sm mb-1">Upload Media</h3>
        <p className="text-zinc-500 text-xs font-mono">Drag & drop images here, or click to browse</p>
        <p className="text-zinc-700 text-[10px] font-mono mt-3">Supports JPG, PNG, WebP (Max 10MB). Automatically compressed.</p>
        
        {uploading && (
          <div className="mt-4 text-green-400 font-mono text-xs animate-pulse">Uploading file...</div>
        )}
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="text-zinc-500 font-mono text-xs animate-pulse p-4">Loading media...</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {images.map(img => (
            <div key={img.id} className="group relative bg-zinc-950 border border-zinc-800 rounded-sm overflow-hidden hover:border-zinc-600 transition-colors cursor-pointer">
              <div className="aspect-square bg-zinc-900 relative">
                <img src={img.url} alt={img.filename} className="w-full h-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button className="bg-white text-black w-8 h-8 flex items-center justify-center rounded-sm hover:bg-zinc-200" title="Copy URL" onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(img.url); alert('URL copied!'); }}>▤</button>
                  <button className="bg-red-500 text-white w-8 h-8 flex items-center justify-center rounded-sm hover:bg-red-600" title="Delete" onClick={(e) => { e.stopPropagation(); handleDelete(img.id); }}>✕</button>
                </div>
              </div>
              <div className="p-2">
                <div className="text-xs text-white truncate mb-0.5">{img.filename}</div>
                <div className="text-[10px] text-zinc-500 font-mono flex justify-between">
                  <span>{formatBytes(img.size)}</span>
                </div>
              </div>
            </div>
          ))}
          {images.length === 0 && <div className="col-span-full text-zinc-500 font-mono text-xs p-4 text-center">No media found.</div>}
        </div>
      )}
    </div>
  )
}
