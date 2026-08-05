import fs from 'fs';
let code = fs.readFileSync('src/components/AIScribeView.tsx', 'utf8');

const uiReplacement = `        <div className="bg-white rounded-3xl border border-[#E8E1D5] p-6 shadow-sm flex flex-col h-full min-h-[400px]">
          <div className="flex items-center justify-between mb-4 border-b border-[#E8E1D5] pb-4">
            <h3 className="font-bold text-[#2D3748] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#134027]" /> Výstup Asistenta
            </h3>
            {soapNote && (
              <button onClick={() => showToast('Uložené', 'SOAP bol uložený do systému (Mock).')} className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer">
                <Save className="w-3.5 h-3.5" /> Uložiť do karty
              </button>
            )}
          </div>
          <div className="flex-1 bg-[#FAF8F5] rounded-xl border border-[#E8E1D5] p-6 overflow-y-auto max-w-none text-stone-700">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full text-stone-400 space-y-4">
                <Loader2 className="w-8 h-8 animate-spin text-[#134027]" />
                <p className="font-medium animate-pulse text-[#134027]">Spracovávam medicínsky záznam a copy...</p>
              </div>
            ) : soapNote ? (
              <div className="space-y-6">
                <div>
                  <h4 className="font-extrabold text-[#134027] mb-2 uppercase text-xs tracking-wider">Klinický SOAP Záznam</h4>
                  <div className="prose prose-sm max-w-none bg-white p-4 rounded-xl border border-[#E8E1D5]" dangerouslySetInnerHTML={{ __html: marked(soapNote) as string }} />
                </div>
                {socialVariants && socialVariants.length > 0 && (
                  <div>
                    <h4 className="font-extrabold text-indigo-700 mb-2 uppercase text-xs tracking-wider">Návrhy na Sociálne Siete</h4>
                    <div className="space-y-3">
                      {socialVariants.map((v: any, idx: number) => (
                        <div key={idx} className="bg-white p-4 rounded-xl border border-indigo-100 shadow-sm">
                          <span className="inline-block px-2 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded uppercase mb-2">{v.type}</span>
                          <p className="text-sm text-stone-700">{v.caption}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-stone-400">
                <p className="italic text-center">Zatiaľ žiadny prepis.<br/>Záznam sa objaví tu vo formáte SOAP.</p>
              </div>
            )}
          </div>
        </div>`;

code = code.replace(/<div className="bg-white rounded-3xl border border-\[#E8E1D5\] p-6 shadow-sm flex flex-col h-full min-h-\[400px\]">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*\);\s*\};/m, uiReplacement + "\n      </div>\n    </div>\n  );\n};");

fs.writeFileSync('src/components/AIScribeView.tsx', code);
