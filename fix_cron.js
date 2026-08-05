import fs from 'fs';
let code = fs.readFileSync('server.ts', 'utf8');

const newCron = `  cron.schedule('0 0 * * 0', async () => {
  if (!mockDB.monitoringState.isMonitoring) return;
  console.log('Running weekly competitor monitoring...');
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: ['Vytvor krátky fiktívny týždenný report o lokálnej veterinárnej konkurencii v Rimavskej Sobote. Zahrň 1-2 aktivity.']
    });
    mockDB.communicationsLog.unshift({
      id: 'l' + Date.now(),
      practiceId: 'p1',
      clientId: 'c1',
      automationId: 'auto_monitor',
      status: 'sent',
      timestamp: new Date().toISOString(),
      channel: 'email',
      messageContent: response.text || 'Report'
    } as any);
  } catch(e) { console.error(e); }
});`;

code = code.replace(/  cron\.schedule\('0 0 \* \* 0', async \(\) => \{[\s\S]*?\}\ as any\);\n\}\);/, newCron);
fs.writeFileSync('server.ts', code);
