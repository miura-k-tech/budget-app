import { useState, useEffect } from "react";
import dayjs from "dayjs";
import "dayjs/locale/ja";
dayjs.locale("ja");

const CATEGORIES = ["食費", "交通費", "娯楽", "日用品", "医療", "通信", "その他"];
const CAT_COLORS = {
  食費: "#FF6B6B", 交通費: "#4ECDC4", 娯楽: "#FFE66D",
  日用品: "#A8E6CF", 医療: "#FF8B94", 通信: "#C3B1E1", その他: "#B0BEC5",
};

function loadData(key, def) {
  try { return JSON.parse(localStorage.getItem(key)) ?? def; } catch { return def; }
}
function saveData(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

export default function App() {
  const [records, setRecords] = useState(() => loadData("records", []));
  const [templates, setTemplates] = useState(() => loadData("templates", []));
  const [screen, setScreen] = useState("home");
  const [currentMonth, setCurrentMonth] = useState(dayjs());
  const [selectedDay, setSelectedDay] = useState(null);
  const [form, setForm] = useState({ type: "expense", amount: "", category: "食費", note: "", date: dayjs().format("YYYY-MM-DD"), templateId: "" });
  const [templateForm, setTemplateForm] = useState({ name: "", amount: "" });
  const [toast, setToast] = useState("");

  useEffect(() => saveData("records", records), [records]);
  useEffect(() => saveData("templates", templates), [templates]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2000); };

  const monthRecords = records.filter(r => dayjs(r.date).format("YYYY-MM") === currentMonth.format("YYYY-MM"));
  const totalIncome = monthRecords.filter(r => r.type === "income").reduce((s, r) => s + r.amount, 0);
  const totalExpense = monthRecords.filter(r => r.type === "expense").reduce((s, r) => s + r.amount, 0);
  const balance = totalIncome - totalExpense;

  const daysInMonth = currentMonth.daysInMonth();
  const startDay = currentMonth.startOf("month").day();
  const calCells = Array(startDay).fill(null).concat(Array.from({ length: daysInMonth }, (_, i) => i + 1));
  while (calCells.length % 7 !== 0) calCells.push(null);

  const dayData = (day) => {
    if (!day) return null;
    const dateStr = currentMonth.date(day).format("YYYY-MM-DD");
    const recs = records.filter(r => r.date === dateStr);
    const inc = recs.filter(r => r.type === "income").reduce((s, r) => s + r.amount, 0);
    const exp = recs.filter(r => r.type === "expense").reduce((s, r) => s + r.amount, 0);
    return { dateStr, inc, exp, recs };
  };

  const handleSave = () => {
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) { showToast("金額を入力してください"); return; }
    const newRecord = { id: Date.now(), type: form.type, amount: Number(form.amount), category: form.type === "expense" ? form.category : "収入", note: form.note, date: form.date };
    setRecords(prev => [...prev, newRecord]);
    setForm({ type: "expense", amount: "", category: "食費", note: "", date: dayjs().format("YYYY-MM-DD"), templateId: "" });
    showToast("保存しました！");
    setScreen("home");
  };

  const handleTemplateSelect = (t) => {
    setForm(f => ({ ...f, type: "income", amount: String(t.amount), note: t.name, templateId: t.id }));
  };

  const handleAddTemplate = () => {
    if (!templateForm.name || !templateForm.amount) { showToast("名前と金額を入力してください"); return; }
    setTemplates(prev => [...prev, { id: Date.now(), name: templateForm.name, amount: Number(templateForm.amount) }]);
    setTemplateForm({ name: "", amount: "" });
    showToast("登録しました！");
  };

  const deleteRecord = (id) => { setRecords(prev => prev.filter(r => r.id !== id)); showToast("削除しました"); };
  const deleteTemplate = (id) => { setTemplates(prev => prev.filter(t => t.id !== id)); };

  const catSummary = CATEGORIES.map(cat => ({
    cat, total: monthRecords.filter(r => r.type === "expense" && r.category === cat).reduce((s, r) => s + r.amount, 0)
  })).filter(c => c.total > 0);

  const today = dayjs().format("YYYY-MM-DD");
  const isToday = (day) => currentMonth.date(day).format("YYYY-MM-DD") === today;
  return (
    <div style={styles.app}>
      {toast && <div style={styles.toast}>{toast}</div>}

      <div style={styles.header}>
        <span style={styles.headerTitle}>💴 収支管理</span>
        <button style={styles.addBtn} onClick={() => setScreen("input")}>＋ 記録</button>
      </div>

      {screen === "home" && (
        <div style={styles.content}>
          <div style={styles.monthNav}>
            <button style={styles.navBtn} onClick={() => setCurrentMonth(m => m.subtract(1, "month"))}>‹</button>
            <span style={styles.monthLabel}>{currentMonth.format("YYYY年M月")}</span>
            <button style={styles.navBtn} onClick={() => setCurrentMonth(m => m.add(1, "month"))}>›</button>
          </div>
          <div style={styles.cards}>
            <div style={{ ...styles.card, background: "linear-gradient(135deg,#43e97b,#38f9d7)" }}>
              <div style={styles.cardLabel}>収入</div>
              <div style={styles.cardAmount}>¥{totalIncome.toLocaleString()}</div>
            </div>
            <div style={{ ...styles.card, background: "linear-gradient(135deg,#f093fb,#f5576c)" }}>
              <div style={styles.cardLabel}>支出</div>
              <div style={styles.cardAmount}>¥{totalExpense.toLocaleString()}</div>
            </div>
            <div style={{ ...styles.card, background: balance >= 0 ? "linear-gradient(135deg,#4facfe,#00f2fe)" : "linear-gradient(135deg,#f7971e,#ffd200)", gridColumn: "span 2" }}>
              <div style={styles.cardLabel}>収支差額</div>
              <div style={{ ...styles.cardAmount, fontSize: 22 }}>{balance >= 0 ? "+" : ""}¥{balance.toLocaleString()}</div>
            </div>
          </div>
          <div style={styles.calendar}>
            {["日","月","火","水","木","金","土"].map(d => (
              <div key={d} style={{ ...styles.calHead, color: d==="日"?"#f5576c":d==="土"?"#4facfe":"#888" }}>{d}</div>
            ))}
            {calCells.map((day, i) => {
              const data = dayData(day);
              return (
                <div key={i} style={{ ...styles.calCell, ...(day && isToday(day) ? styles.calToday : {}), ...(day ? { cursor:"pointer" } : {}) }}
                  onClick={() => { if (day) { setSelectedDay(data); setScreen("detail"); } }}>
                  {day && (
                    <>
                      <span style={{ ...styles.calDay, color: i%7===0?"#f5576c":i%7===6?"#4facfe":"#333" }}>{day}</span>
                      {data.inc > 0 && <div style={styles.calInc}>+{(data.inc/1000).toFixed(0)}k</div>}
                      {data.exp > 0 && <div style={styles.calExp}>-{(data.exp/1000).toFixed(0)}k</div>}
                    </>
                  )}
                </div>
              );
            })}
          </div>
          {catSummary.length > 0 && (
            <div style={styles.section}>
              <div style={styles.sectionTitle}>カテゴリ別支出</div>
              {catSummary.sort((a,b) => b.total-a.total).map(({ cat, total }) => (
                <div key={cat} style={styles.catRow}>
                  <div style={{ ...styles.catDot, background: CAT_COLORS[cat] }} />
                  <span style={styles.catName}>{cat}</span>
                  <div style={styles.catBarWrap}>
                    <div style={{ ...styles.catBar, width: `${Math.min(100,(total/totalExpense)*100)}%`, background: CAT_COLORS[cat] }} />
                  </div>
                  <span style={styles.catAmount}>¥{total.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {screen === "input" && (
        <div style={styles.content}>
          <div style={styles.screenHeader}>
            <button style={styles.backBtn} onClick={() => setScreen("home")}>← 戻る</button>
            <span style={styles.screenTitle}>収支を記録</span>
          </div>
          <div style={styles.toggle}>
            <button style={{ ...styles.toggleBtn, ...(form.type==="expense"?styles.toggleActive:{}) }} onClick={() => setForm(f => ({ ...f, type:"expense" }))}>支出</button>
            <button style={{ ...styles.toggleBtn, ...(form.type==="income"?styles.toggleActiveIncome:{}) }} onClick={() => setForm(f => ({ ...f, type:"income" }))}>収入</button>
          </div>
          {form.type === "income" && templates.length > 0 && (
            <div style={styles.section}>
              <div style={styles.sectionTitle}>バイト先から選ぶ</div>
              <div style={styles.templateGrid}>
                {templates.map(t => (
                  <button key={t.id} style={{ ...styles.templateChip, ...(form.templateId===t.id?styles.templateChipActive:{}) }}
                    onClick={() => handleTemplateSelect(t)}>
                    <span>{t.name}</span>
                    <span style={{ fontSize:11, opacity:0.8 }}>¥{t.amount.toLocaleString()}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {form.type === "expense" && (
            <div style={styles.section}>
              <div style={styles.sectionTitle}>カテゴリ</div>
              <div style={styles.catGrid}>
                {CATEGORIES.map(cat => (
                  <button key={cat} style={{ ...styles.catChip, background: form.category===cat?CAT_COLORS[cat]:"#f5f5f5", color: form.category===cat?"#fff":"#555", fontWeight: form.category===cat?700:400 }}
                    onClick={() => setForm(f => ({ ...f, category:cat }))}>
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div style={styles.section}>
            <div style={styles.sectionTitle}>金額</div>
            <div style={styles.amountWrap}>
              <span style={styles.yen}>¥</span>
              <input style={styles.amountInput} type="number" placeholder="0" value={form.amount}
                onChange={e => setForm(f => ({ ...f, amount:e.target.value }))} inputMode="numeric" />
            </div>
          </div>
          <div style={styles.section}>
            <div style={styles.sectionTitle}>日付</div>
            <input style={styles.dateInput} type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date:e.target.value }))} />
          </div>
          <div style={styles.section}>
            <div style={styles.sectionTitle}>メモ（任意）</div>
            <input style={styles.noteInput} type="text" placeholder="メモを入力..." value={form.note}
              onChange={e => setForm(f => ({ ...f, note:e.target.value }))} />
          </div>
          <button style={styles.saveBtn} onClick={handleSave}>保存する</button>
        </div>
      )}

      {screen === "detail" && selectedDay && (
        <div style={styles.content}>
          <div style={styles.screenHeader}>
            <button style={styles.backBtn} onClick={() => setScreen("home")}>← 戻る</button>
            <span style={styles.screenTitle}>{dayjs(selectedDay.dateStr).format("M月D日（ddd）")}</span>
          </div>
          <div style={styles.daySummary}>
            <span style={{ color:"#43e97b" }}>収入 ¥{selectedDay.inc.toLocaleString()}</span>
            <span style={{ color:"#f5576c" }}>支出 ¥{selectedDay.exp.toLocaleString()}</span>
          </div>
          {selectedDay.recs.length === 0 && <div style={styles.empty}>この日の記録はありません</div>}
          {selectedDay.recs.map(r => (
            <div key={r.id} style={styles.recRow}>
              <div style={{ ...styles.recDot, background: r.type==="income"?"#43e97b":CAT_COLORS[r.category]||"#ccc" }} />
              <div style={styles.recInfo}>
                <span style={styles.recCat}>{r.category}</span>
                {r.note && <span style={styles.recNote}>{r.note}</span>}
              </div>
              <span style={{ ...styles.recAmount, color: r.type==="income"?"#43e97b":"#f5576c" }}>
                {r.type==="income"?"+":"-"}¥{r.amount.toLocaleString()}
              </span>
              <button style={styles.delBtn} onClick={() => { deleteRecord(r.id); setSelectedDay(d => ({ ...d, recs:d.recs.filter(x=>x.id!==r.id), inc:r.type==="income"?d.inc-r.amount:d.inc, exp:r.type==="expense"?d.exp-r.amount:d.exp })); }}>✕</button>
            </div>
          ))}
        </div>
      )}

      {screen === "settings" && (
        <div style={styles.content}>
          <div style={styles.screenHeader}>
            <button style={styles.backBtn} onClick={() => setScreen("home")}>← 戻る</button>
            <span style={styles.screenTitle}>バイト先テンプレート</span>
          </div>
          <div style={styles.section}>
            <div style={styles.sectionTitle}>新規登録</div>
            <input style={styles.noteInput} placeholder="バイト先名（例：カフェA）" value={templateForm.name}
              onChange={e => setTemplateForm(f => ({ ...f, name:e.target.value }))} />
            <div style={{ height:8 }} />
            <div style={styles.amountWrap}>
              <span style={styles.yen}>¥</span>
              <input style={styles.amountInput} type="number" placeholder="日給" value={templateForm.amount}
                onChange={e => setTemplateForm(f => ({ ...f, amount:e.target.value }))} inputMode="numeric" />
            </div>
            <button style={{ ...styles.saveBtn, marginTop:12 }} onClick={handleAddTemplate}>登録する</button>
          </div>
          <div style={styles.section}>
            <div style={styles.sectionTitle}>登録済みテンプレート</div>
            {templates.length === 0 && <div style={styles.empty}>まだ登録がありません</div>}
            {templates.map(t => (
              <div key={t.id} style={styles.recRow}>
                <div style={{ ...styles.recDot, background:"#4facfe" }} />
                <div style={styles.recInfo}><span style={styles.recCat}>{t.name}</span></div>
                <span style={styles.recAmount}>¥{t.amount.toLocaleString()}</span>
                <button style={styles.delBtn} onClick={() => deleteTemplate(t.id)}>✕</button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={styles.bottomNav}>
        <button style={{ ...styles.navItem, ...(screen==="home"?styles.navItemActive:{}) }} onClick={() => setScreen("home")}>
          <span style={styles.navIcon}>🏠</span><span style={styles.navLabel}>ホーム</span>
        </button>
        <button style={{ ...styles.navItem, ...(screen==="input"?styles.navItemActive:{}) }} onClick={() => setScreen("input")}>
          <span style={styles.navIcon}>＋</span><span style={styles.navLabel}>記録</span>
        </button>
        <button style={{ ...styles.navItem, ...(screen==="settings"?styles.navItemActive:{}) }} onClick={() => setScreen("settings")}>
          <span style={styles.navIcon}>⚙️</span><span style={styles.navLabel}>設定</span>
        </button>
      </div>
    </div>
  );
}

const styles = {
  app: { maxWidth:430, margin:"0 auto", minHeight:"100vh", background:"#f8f9fa", fontFamily:"'Hiragino Sans','Noto Sans JP',sans-serif", position:"relative", paddingBottom:70 },
  header: { background:"linear-gradient(135deg,#1a1a2e,#16213e)", padding:"16px 20px", display:"flex", justifyContent:"space-between", alignItems:"center", position:"sticky", top:0, zIndex:100 },
  headerTitle: { color:"#fff", fontSize:18, fontWeight:700 },
  addBtn: { background:"linear-gradient(135deg,#43e97b,#38f9d7)", border:"none", borderRadius:20, padding:"8px 16px", fontSize:14, fontWeight:700, cursor:"pointer", color:"#1a1a2e" },
  toast: { position:"fixed", top:70, left:"50%", transform:"translateX(-50%)", background:"#333", color:"#fff", padding:"10px 24px", borderRadius:24, fontSize:14, zIndex:999, boxShadow:"0 4px 20px rgba(0,0,0,0.3)" },
  content: { padding:"16px 16px 0" },
  monthNav: { display:"flex", alignItems:"center", justifyContent:"center", gap:24, marginBottom:16 },
  navBtn: { background:"none", border:"none", fontSize:24, cursor:"pointer", color:"#555", padding:"4px 8px" },
  monthLabel: { fontSize:18, fontWeight:700, color:"#1a1a2e" },
  cards: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 },
  card: { borderRadius:16, padding:"14px 16px", color:"#fff" },
  cardLabel: { fontSize:12, opacity:0.85, marginBottom:4 },
  cardAmount: { fontSize:18, fontWeight:700 },
  calendar: { display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:2, background:"#fff", borderRadius:16, padding:10, marginBottom:16, boxShadow:"0 2px 12px rgba(0,0,0,0.06)" },
  calHead: { textAlign:"center", fontSize:11, fontWeight:700, padding:"4px 0" },
  calCell: { borderRadius:8, padding:"4px 2px", minHeight:48, display:"flex", flexDirection:"column", alignItems:"center", gap:1 },
  calToday: { background:"linear-gradient(135deg,#667eea22,#764ba222)", outline:"2px solid #667eea" },
  calDay: { fontSize:12, fontWeight:600 },
  calInc: { fontSize:9, color:"#43e97b", fontWeight:700, background:"#e8fdf2", borderRadius:4, padding:"1px 3px", width:"100%", textAlign:"center" },
  calExp: { fontSize:9, color:"#f5576c", fontWeight:700, background:"#fdeef0", borderRadius:4, padding:"1px 3px", width:"100%", textAlign:"center" },
  section: { background:"#fff", borderRadius:16, padding:16, marginBottom:12, boxShadow:"0 2px 8px rgba(0,0,0,0.05)" },
  sectionTitle: { fontSize:13, fontWeight:700, color:"#888", marginBottom:10, textTransform:"uppercase", letterSpacing:1 },
  catRow: { display:"flex", alignItems:"center", gap:8, marginBottom:8 },
  catDot: { width:10, height:10, borderRadius:"50%", flexShrink:0 },
  catName: { fontSize:13, color:"#333", width:50, flexShrink:0 },
  catBarWrap: { flex:1, height:6, background:"#f0f0f0", borderRadius:3, overflow:"hidden" },
  catBar: { height:"100%", borderRadius:3, transition:"width 0.4s" },
  catAmount: { fontSize:13, fontWeight:600, color:"#333", width:70, textAlign:"right" },
  screenHeader: { display:"flex", alignItems:"center", gap:12, marginBottom:16 },
  backBtn: { background:"none", border:"none", fontSize:16, cursor:"pointer", color:"#667eea", fontWeight:600 },
  screenTitle: { fontSize:18, fontWeight:700, color:"#1a1a2e" },
  toggle: { display:"flex", background:"#f0f0f0", borderRadius:12, padding:4, marginBottom:16 },
  toggleBtn: { flex:1, border:"none", background:"none", padding:"10px", borderRadius:10, fontSize:15, fontWeight:600, cursor:"pointer", color:"#999" },
  toggleActive: { background:"linear-gradient(135deg,#f093fb,#f5576c)", color:"#fff" },
  toggleActiveIncome: { background:"linear-gradient(135deg,#43e97b,#38f9d7)", color:"#fff" },
  templateGrid: { display:"flex", flexWrap:"wrap", gap:8 },
  templateChip: { display:"flex", flexDirection:"column", alignItems:"center", border:"2px solid #e0e0e0", borderRadius:12, padding:"8px 14px", cursor:"pointer", background:"#fff", fontSize:13, fontWeight:600, color:"#333", gap:2 },
  templateChipActive: { border:"2px solid #4facfe", background:"#e8f4ff", color:"#4facfe" },
  catGrid: { display:"flex", flexWrap:"wrap", gap:8 },
  catChip: { border:"none", borderRadius:20, padding:"8px 16px", fontSize:13, cursor:"pointer", transition:"all 0.15s" },
  amountWrap: { display:"flex", alignItems:"center", background:"#f8f9fa", borderRadius:12, padding:"4px 16px" },
  yen: { fontSize:20, fontWeight:700, color:"#333", marginRight:4 },
  amountInput: { flex:1, border:"none", background:"none", fontSize:28, fontWeight:700, color:"#1a1a2e", outline:"none", padding:"8px 0" },
  dateInput: { width:"100%", border:"1px solid #e0e0e0", borderRadius:10, padding:"10px 12px", fontSize:15, outline:"none", boxSizing:"border-box" },
  noteInput: { width:"100%", border:"1px solid #e0e0e0", borderRadius:10, padding:"10px 12px", fontSize:15, outline:"none", boxSizing:"border-box" },
  saveBtn: { width:"100%", background:"linear-gradient(135deg,#667eea,#764ba2)", border:"none", borderRadius:14, padding:"16px", fontSize:16, fontWeight:700, color:"#fff", cursor:"pointer" },
  daySummary: { display:"flex", justifyContent:"space-around", background:"#fff", borderRadius:16, padding:14, marginBottom:12, fontWeight:700, fontSize:15 },
  recRow: { display:"flex", alignItems:"center", gap:10, background:"#fff", borderRadius:12, padding:"12px 14px", marginBottom:8, boxShadow:"0 1px 6px rgba(0,0,0,0.05)" },
  recDot: { width:10, height:10, borderRadius:"50%", flexShrink:0 },
  recInfo: { flex:1, display:"flex", flexDirection:"column", gap:2 },
  recCat: { fontSize:14, fontWeight:600, color:"#333" },
  recNote: { fontSize:12, color:"#999" },
  recAmount: { fontSize:15, fontWeight:700 },
  delBtn: { background:"none", border:"none", color:"#ccc", fontSize:14, cursor:"pointer", padding:4 },
  empty: { textAlign:"center", color:"#bbb", padding:"20px 0", fontSize:14 },
  bottomNav: { position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:430, background:"#fff", borderTop:"1px solid #f0f0f0", display:"flex", justifyContent:"space-around", padding:"8px 0", zIndex:100 },
  navItem: { display:"flex", flexDirection:"column", alignItems:"center", gap:2, background:"none", border:"none", cursor:"pointer", padding:"4px 20px" },
  navItemActive: { color:"#667eea" },
  navIcon: { fontSize:20 },
  navLabel: { fontSize:11, fontWeight:600, color:"#999" },
};