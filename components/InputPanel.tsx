import React, { useState, useRef } from 'react';
import { StoreLocation } from '../types';
import { MapPin, AlertCircle, CheckCircle, Loader2, Plus, Trash2, Search, Upload } from 'lucide-react';

interface InputPanelProps {
  stores: StoreLocation[];
  onAddAddresses: (addresses: string[]) => void;
  onSelectStore: (id: string) => void;
  onRemoveStore: (id: string) => void;
  onClearAll: () => void;
  selectedStoreId: string | null;
  isProcessing: boolean;
}

export const InputPanel: React.FC<InputPanelProps> = ({ 
  stores, 
  onAddAddresses, 
  onSelectStore,
  onRemoveStore,
  onClearAll,
  selectedStoreId,
  isProcessing
}) => {
  const [input, setInput] = useState("");
  const [activeTab, setActiveTab] = useState<'input' | 'list'>('input');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAdd = () => {
    if (!input.trim()) return;
    const lines = input.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    onAddAddresses(lines);
    setInput("");
    setActiveTab('list');
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) return;

      const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
      if (lines.length === 0) return;

      let addresses: string[] = [];
      const headerRow = lines[0].toLowerCase();
      const headerParts = headerRow.split(',');
      
      // Simple heuristic to find address column if headers exist
      const addressIdx = headerParts.findIndex(p => 
        p.includes('address') || p.includes('street') || p.includes('location') || p.includes('destination')
      );

      if (addressIdx >= 0 && lines.length > 1) {
        // Found a header, parse columns
        addresses = lines.slice(1).map(line => {
          const parts = line.split(',');
          // Basic handling: if commas exist, take the column. 
          // If not enough columns, fallback to whole line or empty
          return parts[addressIdx]?.trim() || '';
        }).filter(a => a.length > 0);
      } else {
        // No header found or single line, treat each line as an address string.
        // This supports simple txt files or single-column CSVs where user just pasted addresses.
        // We do NOT split by comma here to preserve "City, State" formatting in single column lists.
        addresses = lines.map(l => l.trim());
      }

      if (addresses.length > 0) {
        onAddAddresses(addresses);
        setActiveTab('list');
      }
      
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const successful = stores.filter(s => s.status === 'success').length;
  const failed = stores.filter(s => s.status === 'error').length;
  const pending = stores.filter(s => s.status === 'loading').length;

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200 shadow-xl z-10 md:w-96 w-full">
      <div className="p-6 border-b border-gray-200 bg-gradient-to-br from-slate-800 to-slate-900 text-white">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <MapPin className="text-blue-400" />
          Store Mapper
        </h1>
        <p className="text-slate-400 text-sm mt-1">Sales Team Verification Tool</p>
      </div>

      <div className="flex border-b border-gray-200">
        <button 
          onClick={() => setActiveTab('input')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'input' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          Add Stores
        </button>
        <button 
          onClick={() => setActiveTab('list')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'list' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          Store List ({stores.length})
        </button>
      </div>

      <div className="flex-1 overflow-hidden relative">
        {activeTab === 'input' ? (
          <div className="p-6 h-full overflow-y-auto flex flex-col">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Paste Addresses (One per line)
            </label>
            <textarea
              className="flex-1 w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-sm font-mono mb-4"
              placeholder="123 Main St, City, State&#10;456 Market Ave, San Francisco, CA&#10;..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            
            <div className="flex flex-col gap-3">
              <div className="flex gap-3">
                <button
                  onClick={handleAdd}
                  disabled={!input.trim() || isProcessing}
                  className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 px-4 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                  {isProcessing ? <Loader2 className="animate-spin" size={18} /> : <Plus size={18} />}
                  Add to Map
                </button>
                
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isProcessing}
                  className="flex items-center justify-center gap-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 py-2.5 px-4 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                  title="Upload CSV or TXT file"
                >
                   <Upload size={18} />
                   <span className="hidden sm:inline">Upload CSV</span>
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".csv,.txt"
                  className="hidden"
                />
              </div>
            </div>

            <p className="text-xs text-gray-500 mt-3 text-center">
              Powered by Gemini Maps Grounding
            </p>
          </div>
        ) : (
          <div className="flex flex-col h-full">
             <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex justify-between items-center text-xs text-gray-500">
               <div className="flex gap-3">
                 <span className="flex items-center gap-1"><CheckCircle size={12} className="text-green-500"/> {successful}</span>
                 <span className="flex items-center gap-1"><Loader2 size={12} className="text-blue-500"/> {pending}</span>
                 <span className="flex items-center gap-1"><AlertCircle size={12} className="text-red-500"/> {failed}</span>
               </div>
               {stores.length > 0 && (
                 <button onClick={onClearAll} className="text-red-600 hover:text-red-800 font-medium">Clear All</button>
               )}
             </div>
             
             <div className="flex-1 overflow-y-auto p-2 space-y-2">
               {stores.length === 0 && (
                 <div className="h-full flex flex-col items-center justify-center text-gray-400 text-sm p-8 text-center">
                   <Search size={48} className="mb-3 opacity-20" />
                   No stores added yet. Switch to the "Add Stores" tab to get started.
                 </div>
               )}
               
               {stores.map(store => (
                 <div 
                   key={store.id}
                   onClick={() => store.status === 'success' && onSelectStore(store.id)}
                   className={`p-3 rounded-lg border transition-all cursor-pointer group relative
                     ${store.status === 'loading' ? 'bg-blue-50 border-blue-100' : ''}
                     ${store.status === 'error' ? 'bg-red-50 border-red-100' : ''}
                     ${store.status === 'success' ? 'bg-white border-gray-200 hover:border-blue-300 hover:shadow-md' : ''}
                     ${selectedStoreId === store.id ? 'ring-2 ring-blue-500 border-transparent' : ''}
                   `}
                 >
                   <div className="flex justify-between items-start gap-2">
                     <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-bold px-1.5 py-0.5 rounded uppercase tracking-wider
                            ${store.status === 'success' ? 'bg-green-100 text-green-700' : ''}
                            ${store.status === 'error' ? 'bg-red-100 text-red-700' : ''}
                            ${store.status === 'loading' ? 'bg-blue-100 text-blue-700' : ''}
                            ${store.status === 'idle' ? 'bg-gray-100 text-gray-600' : ''}
                          `}>
                            {store.status}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-gray-900 truncate" title={store.originalAddress}>
                          {store.originalAddress}
                        </p>
                        {store.formattedAddress && store.formattedAddress !== store.originalAddress && (
                          <p className="text-xs text-gray-500 truncate mt-0.5">
                            📍 {store.formattedAddress}
                          </p>
                        )}
                        {store.errorMsg && (
                          <p className="text-xs text-red-600 mt-1">
                            {store.errorMsg}
                          </p>
                        )}
                     </div>
                     <button 
                       onClick={(e) => { e.stopPropagation(); onRemoveStore(store.id); }}
                       className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-opacity p-1"
                     >
                       <Trash2 size={16} />
                     </button>
                   </div>
                 </div>
               ))}
             </div>
          </div>
        )}
      </div>
    </div>
  );
};