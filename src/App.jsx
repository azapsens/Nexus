import React, { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { NexusLogo } from './components/NexusLogo';
import {
  Plus, Trash2, Copy, Check, ExternalLink, Download,
  LogOut, ArrowLeft, ShieldCheck, Mail, Lock, Loader2, CheckCircle2, FileText
} from 'lucide-react';

const FIELD_TYPES = [
  { value: 'short_text', label: 'Kısa Metin' },
  { value: 'long_text', label: 'Uzun Metin (Paragraf)' },
  { value: 'email', label: 'E-posta Adresi' },
  { value: 'number', label: 'Sayı' },
  { value: 'single_choice', label: 'Tekli Seçim (Radio)' },
  { value: 'multi_choice', label: 'Çoklu Seçim (Checkbox)' },
  { value: 'select', label: 'Açılır Liste (Dropdown)' },
  { value: 'date', label: 'Tarih' },
];

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const urlParams = new URLSearchParams(window.location.search);
  const publicFormId = urlParams.get('f');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#38BDF8] animate-spin" />
      </div>
    );
  }

  if (publicFormId) return <PublicFormView formId={publicFormId} session={session} />;
  if (!session) return <AuthScreen title="Nexus Yönetim Paneli" subtitle="Formlarını oluştur, paylaş ve yanıtları tek merkezde topla." />;
  return <Dashboard session={session} />;
}

function AuthScreen({ title, subtitle }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setError(error.message);
      else setMessage('Kayıt oluşturuldu! E-posta kutunu kontrol et veya doğrudan giriş yap.');
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError('E-posta veya şifre hatalı.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-[#111827] border border-slate-800 rounded-2xl p-8 shadow-2xl">
        <div className="flex justify-center mb-6"><NexusLogo size={44} lightText /></div>
        <h1 className="text-xl font-semibold text-white text-center">{title}</h1>
        <p className="text-sm text-slate-400 text-center mt-1 mb-6">{subtitle}</p>
        {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">{error}</div>}
        {message && <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs">{message}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">E-posta Adresi</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ornek@domain.com" className="w-full bg-[#0B0F19] border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#38BDF8]" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Şifre (En az 6 karakter)</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full bg-[#0B0F19] border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#38BDF8]" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="w-full py-2.5 rounded-xl font-medium text-sm text-white bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] hover:opacity-95 transition flex items-center justify-center gap-2 cursor-pointer">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {isSignUp ? 'Hesap Oluştur' : 'Giriş Yap'}
          </button>
        </form>
        <div className="mt-6 text-center">
          <button onClick={() => { setIsSignUp(!isSignUp); setError(null); setMessage(null); }} className="text-xs text-slate-400 hover:text-[#38BDF8] transition cursor-pointer">
            {isSignUp ? 'Zaten hesabın var mı? Giriş Yap' : 'Hesabın yok mu? E-posta ile Kayıt Ol'}
          </button>
        </div>
      </div>
    </div>
  );
}

function PublicFormView({ formId, session }) {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadForm() {
      const { data, error } = await supabase.from('forms').select('*').eq('id', formId).eq('status', 'active').single();
      if (error || !data) setError('Bu form bulunamadı veya şu anda yanıtlara kapalı.');
      else setForm(data);
      setLoading(false);
    }
    loadForm();
  }, [formId]);

  if (loading) return <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center"><Loader2 className="w-8 h-8 text-[#38BDF8] animate-spin" /></div>;
  if (error) return <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4 text-center"><NexusLogo size={40} /><p className="mt-6 text-slate-700 font-medium">{error}</p></div>;
  if (form.require_auth && !session) return <AuthScreen title={form.title} subtitle="Bu formu doldurmak ve doğrulamak için e-posta adresinle giriş yapmalısın." />;

  const handleMultiChoice = (fieldId, option) => {
    const current = answers[fieldId] || [];
    const updated = current.includes(option) ? current.filter((item) => item !== option) : [...current, option];
    setAnswers({ ...answers, [fieldId]: updated });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.kvkk_enabled && !kvkkAccepted) { alert('Devam etmek için KVKK aydınlatma metnini onaylamalısınız.'); return; }
    setSubmitting(true);
    const { error: insertError } = await supabase.from('responses').insert({
      form_id: form.id,
      respondent_id: session?.user?.id || null,
      respondent_email: session?.user?.email || answers._email || 'anonim',
      answers,
      kvkk_accepted_at: form.kvkk_enabled ? new Date().toISOString() : null,
    });
    setSubmitting(false);
    if (insertError) {
      alert(insertError.code === '23505' ? 'Bu formu daha önce doldurdunuz.' : 'Hata: ' + insertError.message);
      return;
    }
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900">Yanıtınız Alındı</h2>
          <p className="text-sm text-slate-500 mt-2">Katılımınız başarıyla kaydedildi. Teşekkür ederiz.</p>
          <div className="mt-8 pt-6 border-t border-slate-100 flex justify-center"><NexusLogo size={26} /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <NexusLogo size={32} />
          {session && (
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>{session.user.email}</span>
              <button onClick={() => supabase.auth.signOut()} className="text-slate-400 hover:text-red-500 cursor-pointer"><LogOut className="w-4 h-4" /></button>
            </div>
          )}
        </div>
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-[#38BDF8] via-[#3B82F6] to-[#8B5CF6]" />
          <div className="p-6 sm:p-8 border-b border-slate-100">
            <h1 className="text-2xl font-bold text-slate-900">{form.title}</h1>
            {form.description && <p className="text-sm text-slate-600 mt-2 whitespace-pre-line">{form.description}</p>}
          </div>
          <div className="p-6 sm:p-8 space-y-6">
            {form.fields.map((field) => (
              <div key={field.id} className="space-y-2">
                <label className="block text-sm font-medium text-slate-800">{field.label}{field.required && <span className="text-red-500 ml-1">*</span>}</label>
                {field.type === 'short_text' && <input type="text" required={field.required} value={answers[field.id] || ''} onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#3B82F6]" />}
                {field.type === 'long_text' && <textarea rows={4} required={field.required} value={answers[field.id] || ''} onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#3B82F6]" />}
                {(field.type === 'email' || field.type === 'number' || field.type === 'date') && <input type={field.type} required={field.required} value={answers[field.id] || ''} onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#3B82F6]" />}
                {field.type === 'select' && (
                  <select required={field.required} value={answers[field.id] || ''} onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:border-[#3B82F6]">
                    <option value="">Seçiniz...</option>
                    {(field.options || []).map((opt, idx) => <option key={idx} value={opt}>{opt}</option>)}
                  </select>
                )}
                {field.type === 'single_choice' && (
                  <div className="space-y-2">
                    {(field.options || []).map((opt, idx) => (
                      <label key={idx} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                        <input type="radio" name={field.id} required={field.required} checked={answers[field.id] === opt} onChange={() => setAnswers({ ...answers, [field.id]: opt })} className="accent-[#3B82F6]" />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                )}
                {field.type === 'multi_choice' && (
                  <div className="space-y-2">
                    {(field.options || []).map((opt, idx) => (
                      <label key={idx} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                        <input type="checkbox" checked={(answers[field.id] || []).includes(opt)} onChange={() => handleMultiChoice(field.id, opt)} className="accent-[#3B82F6]" />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {form.kvkk_enabled && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700"><ShieldCheck className="w-4 h-4 text-[#3B82F6]" /><span>KVKK Aydınlatma ve Açık Rıza Onayı</span></div>
                <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{form.kvkk_text}</p>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                  <input type="checkbox" required checked={kvkkAccepted} onChange={(e) => setKvkkAccepted(e.target.checked)} className="accent-[#3B82F6]" />
                  <span>Okudum, anladım ve kişisel verilerimin işlenmesini onaylıyorum.</span>
                </label>
              </div>
            )}
            <button type="submit" disabled={submitting} className="w-full py-3 rounded-xl font-medium text-sm text-white bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] hover:opacity-95 transition flex items-center justify-center gap-2 cursor-pointer">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Yanıtı Gönder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Dashboard({ session }) {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeForm, setActiveForm] = useState(null);
  const [activeTab, setActiveTab] = useState('builder');
  const [responses, setResponses] = useState([]);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => { fetchForms(); }, []);

  async function fetchForms() {
    setLoading(true);
    const { data, error } = await supabase.from('forms').select('*').order('updated_at', { ascending: false });
    if (!error && data) setForms(data);
    setLoading(false);
  }

  async function createNewForm() {
    const { data, error } = await supabase.from('forms').insert({
      owner_id: session.user.id,
      title: 'İsimsiz Form',
      description: '',
      status: 'draft',
      fields: [],
      kvkk_enabled: false,
      kvkk_text: '6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında, bu form aracılığıyla paylaştığınız veriler yalnızca ilgili süreç yönetimi amacıyla işlenecektir.',
      require_auth: true,
    }).select().single();
    if (!error && data) { setForms([data, ...forms]); setActiveForm(data); setActiveTab('builder'); }
  }

  async function saveActiveForm(updatedForm = activeForm) {
    if (!updatedForm) return;
    setSaving(true);
    const { data, error } = await supabase.from('forms').update({
      title: updatedForm.title,
      description: updatedForm.description,
      status: updatedForm.status,
      fields: updatedForm.fields,
      kvkk_enabled: updatedForm.kvkk_enabled,
      kvkk_text: updatedForm.kvkk_text,
      require_auth: updatedForm.require_auth,
    }).eq('id', updatedForm.id).select().single();
    setSaving(false);
    if (!error && data) { setActiveForm(data); setForms(forms.map((f) => (f.id === data.id ? data : f))); }
  }

  async function deleteForm(id) {
    if (!confirm('Bu formu ve tüm yanıtlarını silmek istediğinize emin misiniz?')) return;
    await supabase.from('forms').delete().eq('id', id);
    setForms(forms.filter((f) => f.id !== id));
    if (activeForm?.id === id) setActiveForm(null);
  }

  async function loadResponses(formId) {
    const { data } = await supabase.from('responses').select('*').eq('form_id', formId).order('submitted_at', { ascending: false });
    setResponses(data || []);
  }

  const copyShareLink = (formId) => {
    navigator.clipboard.writeText(`${window.location.origin}/?f=${formId}`);
    setCopiedId(formId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const exportCSV = () => {
    if (!activeForm || responses.length === 0) return;
    const headers = ['Katılımcı E-posta', 'Gönderim Tarihi', ...activeForm.fields.map((f) => f.label)];
    const rows = responses.map((r) => [
      r.respondent_email,
      new Date(r.submitted_at).toLocaleString('tr-TR'),
      ...activeForm.fields.map((f) => Array.isArray(r.answers[f.id]) ? r.answers[f.id].join('; ') : (r.answers[f.id] ?? '')),
    ]);
    const csvContent = '\uFEFF' + [headers, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${activeForm.title.toLowerCase().replace(/\s+/g, '_')}_yanitlar.csv`;
    link.click();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="bg-[#0B0F19] border-b border-slate-800 px-6 py-3.5 flex items-center justify-between">
        <button onClick={() => setActiveForm(null)} className="cursor-pointer"><NexusLogo size={34} lightText /></button>
        <div className="flex items-center gap-4">
          <span className="text-xs text-slate-400 hidden sm:inline">{session.user.email}</span>
          <button onClick={() => supabase.auth.signOut()} className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-slate-800/70 px-3 py-1.5 rounded-lg transition cursor-pointer">
            <LogOut className="w-3.5 h-3.5" /><span>Çıkış</span>
          </button>
        </div>
      </header>

      {!activeForm ? (
        <main className="max-w-5xl w-full mx-auto p-6 sm:p-8 flex-1">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Formlarım</h1>
              <p className="text-xs text-slate-500 mt-0.5">Tüm formlarını oluştur, yayına al ve yanıtları dışa aktar.</p>
            </div>
            <button onClick={createNewForm} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] hover:opacity-95 transition shadow-sm cursor-pointer">
              <Plus className="w-4 h-4" /><span>Yeni Form</span>
            </button>
          </div>
          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-7 h-7 text-[#3B82F6] animate-spin" /></div>
          ) : forms.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-14 text-center">
              <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-slate-800">Henüz form oluşturmadın</h3>
              <p className="text-xs text-slate-500 mt-1 mb-5">İlk formunu oluşturup saniyeler içinde e-posta doğrulamalı paylaşım linki alabilirsin.</p>
              <button onClick={createNewForm} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium text-white bg-[#0B0F19] hover:bg-slate-800 transition cursor-pointer">
                <Plus className="w-3.5 h-3.5" /><span>İlk Formu Oluştur</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {forms.map((f) => (
                <div key={f.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-300 transition shadow-sm">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${f.status === 'active' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : f.status === 'archived' ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                        {f.status === 'active' ? 'Yayında' : f.status === 'archived' ? 'Arşiv' : 'Taslak'}
                      </span>
                      <span className="text-[11px] text-slate-400">{f.fields.length} alan</span>
                    </div>
                    <h3 onClick={() => { setActiveForm(f); setActiveTab('builder'); }} className="font-semibold text-slate-900 hover:text-[#3B82F6] cursor-pointer line-clamp-1">{f.title}</h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 min-h-[32px]">{f.description || 'Açıklama eklenmemiş.'}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <button onClick={() => { setActiveForm(f); setActiveTab('builder'); }} className="text-xs font-medium text-slate-700 hover:text-[#3B82F6] cursor-pointer">Düzenle</button>
                    <div className="flex items-center gap-1.5">
                      {f.status === 'active' && (
                        <>
                          <button onClick={() => copyShareLink(f.id)} className="p-1.5 text-slate-500 hover:text-[#3B82F6] rounded-lg hover:bg-slate-50 cursor-pointer" title="Paylaşım Linkini Kopyala">
                            {copiedId === f.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                          </button>
                          <a href={`/?f=${f.id}`} target="_blank" rel="noreferrer" className="p-1.5 text-slate-500 hover:text-[#3B82F6] rounded-lg hover:bg-slate-50"><ExternalLink className="w-4 h-4" /></a>
                        </>
                      )}
                      <button onClick={() => deleteForm(f.id)} className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-slate-50 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      ) : (
        <div className="flex-1 flex flex-col">
          <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button onClick={() => setActiveForm(null)} className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"><ArrowLeft className="w-4 h-4" /></button>
              <input type="text" value={activeForm.title} onChange={(e) => setActiveForm({ ...activeForm, title: e.target.value })} className="font-semibold text-slate-900 text-sm sm:text-base bg-transparent border-b border-transparent focus:border-[#3B82F6] focus:outline-none px-1" />
            </div>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button onClick={() => setActiveTab('builder')} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${activeTab === 'builder' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>Oluşturucu</button>
              <button onClick={() => { setActiveTab('responses'); loadResponses(activeForm.id); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${activeTab === 'responses' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>Yanıtlar</button>
              <button onClick={() => setActiveTab('settings')} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${activeTab === 'settings' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>Ayarlar & KVKK</button>
            </div>
            <div className="flex items-center gap-2">
              <select value={activeForm.status} onChange={(e) => { const updated = { ...activeForm, status: e.target.value }; setActiveForm(updated); saveActiveForm(updated); }} className="text-xs border border-slate-300 rounded-xl px-2.5 py-2 bg-white font-medium">
                <option value="draft">Taslak</option>
                <option value="active">Yayında (Aktif)</option>
                <option value="archived">Arşiv</option>
              </select>
              {activeForm.status === 'active' && (
                <button onClick={() => copyShareLink(activeForm.id)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer">
                  {copiedId === activeForm.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}<span>Linki Kopyala</span>
                </button>
              )}
              <button onClick={() => saveActiveForm()} disabled={saving} className="px-4 py-2 rounded-xl text-xs font-medium text-white bg-[#0B0F19] hover:bg-slate-800 transition cursor-pointer">
                {saving ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </div>
          </div>

          {activeTab === 'builder' && (
            <div className="max-w-3xl w-full mx-auto p-6 space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <input type="text" value={activeForm.title} onChange={(e) => setActiveForm({ ...activeForm, title: e.target.value })} placeholder="Form Başlığı" className="w-full text-xl font-bold text-slate-900 focus:outline-none" />
                <textarea rows={2} value={activeForm.description || ''} onChange={(e) => setActiveForm({ ...activeForm, description: e.target.value })} placeholder="Katılımcılar için kısa açıklama ekleyin..." className="w-full text-sm text-slate-600 focus:outline-none resize-none" />
              </div>
              {activeForm.fields.map((field, index) => (
                <div key={field.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs font-bold text-slate-400">#{index + 1}</span>
                    <input type="text" value={field.label} onChange={(e) => { const updated = [...activeForm.fields]; updated[index].label = e.target.value; setActiveForm({ ...activeForm, fields: updated }); }} placeholder="Soru başlığı" className="flex-1 min-w-[200px] text-sm font-medium border-b border-slate-200 pb-1 focus:border-[#3B82F6] focus:outline-none" />
                    <select value={field.type} onChange={(e) => { const updated = [...activeForm.fields]; updated[index].type = e.target.value; if (['single_choice', 'multi_choice', 'select'].includes(e.target.value) && !updated[index].options) updated[index].options = ['Seçenek 1', 'Seçenek 2']; setActiveForm({ ...activeForm, fields: updated }); }} className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50">
                      {FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  {['single_choice', 'multi_choice', 'select'].includes(field.type) && (
                    <div className="pl-6 space-y-2">
                      {(field.options || []).map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <input type="text" value={opt} onChange={(e) => { const updated = [...activeForm.fields]; updated[index].options[optIdx] = e.target.value; setActiveForm({ ...activeForm, fields: updated }); }} className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 flex-1" />
                          <button onClick={() => { const updated = [...activeForm.fields]; updated[index].options.splice(optIdx, 1); setActiveForm({ ...activeForm, fields: updated }); }} className="text-slate-400 hover:text-red-500 text-xs cursor-pointer">Sil</button>
                        </div>
                      ))}
                      <button onClick={() => { const updated = [...activeForm.fields]; updated[index].options = [...(updated[index].options || []), `Seçenek ${(updated[index].options?.length || 0) + 1}`]; setActiveForm({ ...activeForm, fields: updated }); }} className="text-xs text-[#3B82F6] font-medium hover:underline cursor-pointer">+ Seçenek Ekle</button>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                      <input type="checkbox" checked={field.required} onChange={(e) => { const updated = [...activeForm.fields]; updated[index].required = e.target.checked; setActiveForm({ ...activeForm, fields: updated }); }} className="accent-[#3B82F6]" />
                      <span>Zorunlu alan</span>
                    </label>
                    <button onClick={() => setActiveForm({ ...activeForm, fields: activeForm.fields.filter((_, i) => i !== index) })} className="text-xs text-slate-400 hover:text-red-500 inline-flex items-center gap-1 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /><span>Alanı Sil</span></button>
                  </div>
                </div>
              ))}
              <button onClick={() => setActiveForm({ ...activeForm, fields: [...activeForm.fields, { id: `q_${Date.now()}`, type: 'short_text', label: 'Yeni Soru', required: false, placeholder: '' }] })} className="w-full py-3.5 border-2 border-dashed border-slate-300 rounded-2xl text-xs font-semibold text-slate-600 hover:border-[#3B82F6] hover:text-[#3B82F6] transition flex items-center justify-center gap-2 cursor-pointer">
                <Plus className="w-4 h-4" /><span>Yeni Soru Alanı Ekle</span>
              </button>
            </div>
          )}

          {activeTab === 'responses' && (
            <div className="max-w-5xl w-full mx-auto p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Gelen Yanıtlar ({responses.length})</h2>
                {responses.length > 0 && (
                  <button onClick={exportCSV} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer">
                    <Download className="w-3.5 h-3.5" /><span>CSV Olarak İndir</span>
                  </button>
                )}
              </div>
              {responses.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500">Bu forma henüz yanıt gelmedi. Form durumunu "Yayında (Aktif)" yapıp linkini paylaşabilirsin.</div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="p-3.5 font-semibold">Katılımcı E-posta</th>
                        <th className="p-3.5 font-semibold">Tarih</th>
                        {activeForm.fields.map((f) => <th key={f.id} className="p-3.5 font-semibold">{f.label}</th>)}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {responses.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50/60">
                          <td className="p-3.5 font-medium text-slate-900">{r.respondent_email}</td>
                          <td className="p-3.5 text-slate-500">{new Date(r.submitted_at).toLocaleString('tr-TR')}</td>
                          {activeForm.fields.map((f) => {
                            const val = r.answers[f.id];
                            return <td key={f.id} className="p-3.5 text-slate-700">{Array.isArray(val) ? val.join(', ') : (val || '-')}</td>;
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="max-w-2xl w-full mx-auto p-6 space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-bold text-slate-900">Erişim ve Doğrulama</h3>
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">Katılımcı E-posta Doğrulaması Zorunlu</p>
                    <p className="text-[11px] text-slate-500">Açık olduğunda katılımcılar formu doldurmak için e-posta ile giriş yapar.</p>
                  </div>
                  <input type="checkbox" checked={activeForm.require_auth} onChange={(e) => setActiveForm({ ...activeForm, require_auth: e.target.checked })} className="w-4 h-4 accent-[#3B82F6]" />
                </label>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">KVKK Aydınlatma & Açık Rıza Onayı</p>
                    <p className="text-[11px] text-slate-500">Yalnızca bu formun altında onay kutusu gösterir.</p>
                  </div>
                  <input type="checkbox" checked={activeForm.kvkk_enabled} onChange={(e) => setActiveForm({ ...activeForm, kvkk_enabled: e.target.checked })} className="w-4 h-4 accent-[#3B82F6]" />
                </label>
                {activeForm.kvkk_enabled && (
                  <textarea rows={4} value={activeForm.kvkk_text || ''} onChange={(e) => setActiveForm({ ...activeForm, kvkk_text: e.target.value })} className="w-full border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:border-[#3B82F6]" />
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
