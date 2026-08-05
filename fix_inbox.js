const fs = require('fs');
let code = fs.readFileSync('src/components/InboxView.tsx', 'utf8');

// add clients state
code = code.replace(
  'const [selectedClientId, setSelectedClientId] = useState<string | null>(null);',
  'const [selectedClientId, setSelectedClientId] = useState<string | null>(null);\n  const [clientData, setClientData] = useState<any[]>([]);'
);

// update fetchLogs to fetch clients
code = code.replace(
  'const fetchLogs = async () => {\n    try {',
  'const fetchLogs = async () => {\n    try {\n      const clientsRes = await fetch(\'/api/clients\');\n      const clientsJson = await clientsRes.json();\n      setClientData(clientsJson);'
);

// update activeClientName
code = code.replace(
  "const activeClientName = displayLogs.length > 0 ? (displayLogs[0].clientId) : '';",
  "const getClientName = (id: string) => clientData.find(c => c.id === id)?.name || id;\n  const activeClientName = displayLogs.length > 0 ? getClientName(displayLogs[0].clientId) : '';"
);

// update client list display
code = code.replace(
  '<span className="font-bold text-sm text-[#2D3748]">{c.clientId}</span>',
  '<span className="font-bold text-sm text-[#2D3748]">{getClientName(c.clientId)}</span>'
);

fs.writeFileSync('src/components/InboxView.tsx', code);
