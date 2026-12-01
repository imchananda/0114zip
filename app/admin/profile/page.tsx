'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  UserCircle,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Camera,
  Trash2,
  Instagram,
  Twitter,
  Music2,
  Globe,
  Facebook,
  Sparkles,
  Save,
  X,
} from 'lucide-react';

interface ActorProfile {
  id: string; // 'namtan' | 'film' | 'lunar'
  nickname: string;
  nickname_th: string;
  full_name: string;
  full_name_th: string;
  birth_date: string;
  birth_date_th: string;
  birth_place: string;
  birth_place_th: string;
  education: string;
  education_th: string;
  instagram: string;
  twitter: string;
  tiktok: string;
  weibo: string;
  facebook: string;
  photo_url?: string | null;
}

const DEFAULT_PROFILES: ActorProfile[] = [
  {
    id: 'namtan',
    nickname: 'Namtan',
    nickname_th: 'น้ำตาล',
    full_name: 'Tipnaree Weerawatnodom',
    full_name_th: 'ทิพนารี วีรวัฒโนดม',
    birth_date: 'July 1, 1996',
    birth_date_th: '1 กรกฎาคม 2539',
    birth_place: 'Bangkok, Thailand',
    birth_place_th: 'กรุงเทพมหานคร ประเทศไทย',
    education: 'Srinakharinwirot University (Faculty of Fine Arts)',
    education_th: 'มหาวิทยาลัยศรีนครินทรวิโรฒ (คณะศิลปกรรมศาสตร์)',
    instagram: 'namtan.tipnaree',
    twitter: 'NamtanTipnaree',
    tiktok: 'namtantipnaree',
    weibo: '',
    facebook: '',
  },
  {
    id: 'film',
    nickname: 'Film',
    nickname_th: 'ฟิล์ม',
    full_name: 'Rachanun Mahawan',
    full_name_th: 'รชานันท์ มหาวรรณ์',
    birth_date: 'July 14, 2000',
    birth_date_th: '14 กรกฎาคม 2543',
    birth_place: 'Bangkok, Thailand',
    birth_place_th: 'กรุงเทพมหานคร ประเทศไทย',
    education: "King Mongkut's University of Technology Thonburi",
    education_th: 'มหาวิทยาลัยเทคโนโลยีพระจอมเกล้าธนบุรี',
    instagram: 'fr.racha',
    twitter: 'filmrachanun',
    tiktok: 'fr.racha99',
    weibo: '',
    facebook: '',
  },
  {
    id: 'lunar',
    nickname: 'Lunar',
    nickname_th: 'ลูน่า',
    full_name: 'Lunar Official Mascot',
    full_name_th: 'ลูน่า (มาสคอตประจำด้อม Lunar)',
    birth_date: '',
    birth_date_th: '',
    birth_place: 'GMMTV',
    birth_place_th: 'GMMTV',
    education: '',
    education_th: '',
    instagram: '',
    twitter: '',
    tiktok: '',
    weibo: '',
    facebook: '',
  },
];

function getAccentHeaderClass(id: string): string {
  if (id === 'namtan') return 'bg-namtan-primary/15';
  if (id === 'film') return 'bg-film-primary/15';
  return 'bg-nf-gradient-subtle';
}

function getAvatarBadgeClass(id: string): string {
  if (id === 'namtan') return 'bg-namtan-primary text-deep-dark';
  if (id === 'film') return 'bg-film-primary text-deep-dark';
  return 'bg-nf-gradient text-deep-dark';
}

export default function AdminProfilePage() {
  const [profiles, setProfiles] = useState<ActorProfile[]>(DEFAULT_PROFILES);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/profile')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setProfiles(
            DEFAULT_PROFILES.map((def) => {
              const found = data.find((d: ActorProfile) => d.id === def.id);
              return found ? { ...def, ...found } : def;
            })
          );
        }
      })
      .catch(console.error);
  }, []);

  const handleSave = async (updated: ActorProfile): Promise<string | null> => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        const saved = (await res.json()) as ActorProfile;
        setProfiles((prev) => prev.map((p) => (p.id === saved.id ? { ...p, ...saved } : p)));
        setEditingId(null);
        setSaveNotice({ type: 'success', text: 'บันทึกข้อมูลเรียบร้อยแล้ว!' });
        return null;
      } else {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        const errMsg = errBody.error || `เกิดข้อผิดพลาดในการบันทึก (${res.status})`;
        setSaveNotice({ type: 'error', text: errMsg });
        return errMsg;
      }
    } catch {
      const errMsg = 'เกิดข้อผิดพลาดในการเชื่อมต่อ';
      setSaveNotice({ type: 'error', text: errMsg });
      return errMsg;
    } finally {
      setSaving(false);
      setTimeout(() => setSaveNotice(null), 4000);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 pb-4 border-b border-[var(--color-border)] gap-4">
        <div className="flex flex-col gap-1.5">
          <Link
            href="/admin/dashboard"
            className="text-sm font-medium text-muted hover:text-primary transition-colors inline-flex items-center gap-1.5 w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="font-display text-2xl font-normal text-primary flex items-center gap-2.5">
            <UserCircle className="w-6 h-6 text-accent" />
            <span>จัดการข้อมูลศิลปิน &amp; มาสคอต (2+1 Profile Editor)</span>
          </h1>
          <p className="text-sm text-muted">แก้ไขชื่อ, ประวัติส่วนตัว, การศึกษา และ Social Media ของน้ำตาล ฟิล์ม และลูน่า</p>
        </div>
      </div>

      {saveNotice && (
        <div
          role="status"
          className={`mb-6 px-4 py-3 rounded-2xl border text-sm flex items-center gap-2.5 ${
            saveNotice.type === 'success'
              ? 'bg-namtan-primary/10 border-namtan-primary/30 text-primary'
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}
        >
          {saveNotice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-namtan-primary shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{saveNotice.text}</span>
        </div>
      )}

      {/* Profile Cards (2 Artists + 1 Mascot) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {profiles.map((profile) => (
          <div
            key={profile.id}
            className="bg-surface rounded-2xl border border-[var(--color-border)] overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-lg"
          >
            <div>
              <div className={`p-5 border-b border-[var(--color-border)] ${getAccentHeaderClass(profile.id)}`}>
                <div className="flex items-center gap-4">
                  <div
                    className={`w-14 h-14 rounded-full flex items-center justify-center text-xl font-display font-semibold overflow-hidden shrink-0 ${getAvatarBadgeClass(
                      profile.id
                    )}`}
                  >
                    {profile.photo_url ? (
                      <Image
                        src={profile.photo_url}
                        alt={profile.nickname}
                        width={56}
                        height={56}
                        unoptimized
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      profile.nickname_th[0] || profile.nickname[0]
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-xl text-primary truncate">
                      {profile.nickname_th} / {profile.nickname}
                    </h2>
                    <p className="text-xs text-muted mt-0.5 truncate">{profile.full_name_th || profile.full_name}</p>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <InfoRow
                  label="วันเกิด"
                  value={profile.birth_date_th || profile.birth_date ? `${profile.birth_date_th} (${profile.birth_date})` : '-'}
                />
                <InfoRow label="สถานที่ / สังกัด" value={profile.birth_place_th || profile.birth_place} />
                <InfoRow label="การศึกษา / รายละเอียด" value={profile.education_th || profile.education} />

                <div className="pt-3 mt-3 border-t border-[var(--color-border)] flex flex-wrap gap-3 text-xs text-muted">
                  {profile.instagram && (
                    <span className="inline-flex items-center gap-1.5">
                      <Instagram className="w-3.5 h-3.5 text-accent" /> @{profile.instagram}
                    </span>
                  )}
                  {profile.twitter && (
                    <span className="inline-flex items-center gap-1.5">
                      <Twitter className="w-3.5 h-3.5 text-accent" /> @{profile.twitter}
                    </span>
                  )}
                  {profile.tiktok && (
                    <span className="inline-flex items-center gap-1.5">
                      <Music2 className="w-3.5 h-3.5 text-accent" /> @{profile.tiktok}
                    </span>
                  )}
                  {profile.weibo && (
                    <span className="inline-flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-accent" /> {profile.weibo}
                    </span>
                  )}
                  {profile.facebook && (
                    <span className="inline-flex items-center gap-1.5">
                      <Facebook className="w-3.5 h-3.5 text-accent" /> {profile.facebook}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="px-5 pb-5 pt-2">
              <button
                type="button"
                onClick={() => setEditingId(profile.id)}
                className="w-full py-2.5 bg-panel hover:bg-[var(--color-border)] rounded-xl text-sm font-medium transition-colors text-primary inline-flex items-center justify-center gap-2"
              >
                <Pencil className="w-4 h-4" />
                <span>แก้ไขประวัติ {profile.nickname_th}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Modal */}
      {editingId && (
        <EditProfileModal
          profile={profiles.find((p) => p.id === editingId)!}
          onClose={() => setEditingId(null)}
          onSave={handleSave}
          saving={saving}
        />
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-[10px] text-muted uppercase tracking-wider block mb-0.5">{label}</span>
      <span className="text-sm text-primary">{value || '-'}</span>
    </div>
  );
}

function EditProfileModal({
  profile,
  onClose,
  onSave,
  saving,
}: {
  profile: ActorProfile;
  onClose: () => void;
  onSave: (p: ActorProfile) => Promise<string | null>;
  saving: boolean;
}) {
  const [form, setForm] = useState({ ...profile });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setUploadMsg('ไฟล์ต้องมีขนาดไม่เกิน 4 MB');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setUploadMsg('');
  };

  const handleSave = async () => {
    setUploadMsg('');
    if (!photoFile) {
      const saveErr = await onSave(form);
      if (saveErr) setUploadMsg(saveErr);
      return;
    }
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', photoFile);
      formData.append('artistId', form.id);

      const res = await fetch('/api/admin/profile', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errText = await res.text();
        let errMessage = `อัปโหลดรูปภาพล้มเหลว (${res.status})`;
        try {
          const parsed = JSON.parse(errText) as { error?: string };
          if (parsed.error) errMessage = parsed.error;
        } catch {
          if (res.status === 413) errMessage = 'ไฟล์ใหญ่เกินขีดจำกัดเซิร์ฟเวอร์ (สูงสุด 4 MB)';
        }
        throw new Error(errMessage);
      }

      const result = await res.json();
      setUploading(false);
      const saveErr = await onSave({ ...form, photo_url: result.url });
      if (saveErr) setUploadMsg(saveErr);
    } catch (err: unknown) {
      setUploadMsg((err instanceof Error ? err.message : 'Error') || 'เกิดข้อผิดพลาดในการอัปโหลด');
      setUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-surface rounded-2xl border border-[var(--color-border)] p-6 max-h-[90vh] overflow-y-auto shadow-2xl"
      >
        <div className="flex items-center justify-between mb-6 border-b border-[var(--color-border)] pb-3">
          <h2 className="font-display text-lg font-normal text-primary inline-flex items-center gap-2">
            <Pencil className="w-4 h-4 text-accent" />
            <span>แก้ไขประวัติส่วนตัว — {profile.nickname_th}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-panel transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Photo Upload Section ── */}
        <div className="mb-6 p-4 bg-panel rounded-2xl border border-[var(--color-border)]">
          <p className="text-xs text-muted uppercase tracking-wider font-medium mb-4">รูปภาพศิลปิน / มาสคอต</p>
          <div className="flex items-center gap-5">
            <div className="w-24 h-24 rounded-xl overflow-hidden shrink-0 border-2 border-[var(--color-border)] bg-black/20 flex items-center justify-center">
              {previewUrl ? (
                <Image src={previewUrl} alt="preview" width={96} height={96} unoptimized className="w-full h-full object-cover object-top" />
              ) : form.photo_url ? (
                <Image src={form.photo_url} alt={form.nickname} width={96} height={96} unoptimized className="w-full h-full object-cover object-top" />
              ) : (
                <Sparkles className="w-7 h-7 text-muted" />
              )}
            </div>

            <div className="flex flex-col gap-2">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                ref={photoInputRef}
                onChange={handlePhotoChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="px-4 py-2 border border-[var(--color-border)] rounded-xl text-sm bg-surface hover:bg-[var(--color-border)] transition-colors inline-flex items-center gap-2 text-primary"
              >
                <Camera className="w-4 h-4" />
                <span>เลือกรูปภาพ</span>
              </button>
              {photoFile && <p className="text-xs text-namtan-primary">{photoFile.name}</p>}
              {form.photo_url && !photoFile && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, photo_url: null }))}
                  className="text-xs text-red-400 hover:text-red-300 text-left inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ลบรูปปัจจุบัน (กดบันทึกเพื่อยืนยัน)</span>
                </button>
              )}
              <p className="text-xs text-muted">รองรับ JPG, PNG, WebP, GIF · สัดส่วน 3:4 · ไม่เกิน 4 MB</p>
              {uploadMsg && <p className="text-xs text-red-400">{uploadMsg}</p>}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SectionTitle>ชื่อที่ใช้แสดง</SectionTitle>
          <Field label="ชื่อเล่น (EN)">
            <input value={form.nickname || ''} onChange={(e) => setForm((f) => ({ ...f, nickname: e.target.value }))} className="input-field" />
          </Field>
          <Field label="ชื่อเล่น (TH)">
            <input value={form.nickname_th || ''} onChange={(e) => setForm((f) => ({ ...f, nickname_th: e.target.value }))} className="input-field" />
          </Field>
          <Field label="ชื่อเต็ม (EN)">
            <input value={form.full_name || ''} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} className="input-field" />
          </Field>
          <Field label="ชื่อเต็ม (TH)">
            <input value={form.full_name_th || ''} onChange={(e) => setForm((f) => ({ ...f, full_name_th: e.target.value }))} className="input-field" />
          </Field>

          <SectionTitle>วันเกิด / สถานที่เกิด</SectionTitle>
          <Field label="วันเกิด (EN)">
            <input value={form.birth_date || ''} onChange={(e) => setForm((f) => ({ ...f, birth_date: e.target.value }))} className="input-field" />
          </Field>
          <Field label="วันเกิด (TH)">
            <input value={form.birth_date_th || ''} onChange={(e) => setForm((f) => ({ ...f, birth_date_th: e.target.value }))} className="input-field" />
          </Field>
          <Field label="สถานที่เกิด / สังกัด (EN)">
            <input value={form.birth_place || ''} onChange={(e) => setForm((f) => ({ ...f, birth_place: e.target.value }))} className="input-field" />
          </Field>
          <Field label="สถานที่เกิด / สังกัด (TH)">
            <input value={form.birth_place_th || ''} onChange={(e) => setForm((f) => ({ ...f, birth_place_th: e.target.value }))} className="input-field" />
          </Field>

          <SectionTitle>การศึกษา / รายละเอียดเพิ่มเติม</SectionTitle>
          <Field label="ประวัติการศึกษา / รายละเอียด (EN)">
            <textarea value={form.education || ''} onChange={(e) => setForm((f) => ({ ...f, education: e.target.value }))} className="input-field min-h-[60px]" />
          </Field>
          <Field label="ประวัติการศึกษา / รายละเอียด (TH)">
            <textarea value={form.education_th || ''} onChange={(e) => setForm((f) => ({ ...f, education_th: e.target.value }))} className="input-field min-h-[60px]" />
          </Field>

          <SectionTitle>Social Media</SectionTitle>
          <Field label="Instagram (ID/Username)">
            <div className="flex">
              <span className="px-3 py-2 bg-black/20 border border-[var(--color-border)] border-r-0 rounded-l-lg text-muted text-sm">@</span>
              <input value={form.instagram || ''} onChange={(e) => setForm((f) => ({ ...f, instagram: e.target.value }))} className="input-field !rounded-l-none" />
            </div>
          </Field>
          <Field label="X / Twitter (ID/Username)">
            <div className="flex">
              <span className="px-3 py-2 bg-black/20 border border-[var(--color-border)] border-r-0 rounded-l-lg text-muted text-sm">@</span>
              <input value={form.twitter || ''} onChange={(e) => setForm((f) => ({ ...f, twitter: e.target.value }))} className="input-field !rounded-l-none" />
            </div>
          </Field>
          <Field label="TikTok (ID/Username)">
            <div className="flex">
              <span className="px-3 py-2 bg-black/20 border border-[var(--color-border)] border-r-0 rounded-l-lg text-muted text-sm">@</span>
              <input value={form.tiktok || ''} onChange={(e) => setForm((f) => ({ ...f, tiktok: e.target.value }))} className="input-field !rounded-l-none" />
            </div>
          </Field>
          <Field label="Weibo (ID/Username/Link)">
            <div className="flex">
              <span className="px-3 py-2 bg-black/20 border border-[var(--color-border)] border-r-0 rounded-l-lg text-muted flex items-center">
                <Globe className="w-4 h-4" />
              </span>
              <input value={form.weibo || ''} onChange={(e) => setForm((f) => ({ ...f, weibo: e.target.value }))} className="input-field !rounded-l-none" placeholder="Username หรือ Link โปรไฟล์" />
            </div>
          </Field>
          <Field label="Facebook (ID/Username/Link)">
            <div className="flex">
              <span className="px-3 py-2 bg-black/20 border border-[var(--color-border)] border-r-0 rounded-l-lg text-muted flex items-center">
                <Facebook className="w-4 h-4" />
              </span>
              <input value={form.facebook || ''} onChange={(e) => setForm((f) => ({ ...f, facebook: e.target.value }))} className="input-field !rounded-l-none" placeholder="Username หรือ Link โปรไฟล์" />
            </div>
          </Field>
        </div>

        <div className="flex gap-3 mt-8 pt-4 border-t border-[var(--color-border)]">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-panel text-muted rounded-xl hover:bg-[var(--color-border)] transition-colors font-medium"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || uploading}
            className="flex-1 py-2.5 bg-namtan-primary text-deep-dark rounded-xl hover:bg-namtan-secondary disabled:opacity-50 transition-colors font-semibold inline-flex items-center justify-center gap-2"
          >
            {saving || uploading ? (
              <>
                <div className="w-4 h-4 border-2 border-deep-dark/30 border-t-deep-dark rounded-full animate-spin" />
                <span>{uploading ? 'กำลังอัปโหลดรูป...' : 'กำลังบันทึก...'}</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>บันทึก</span>
              </>
            )}
          </button>
        </div>
      </div>

      <style jsx>{`
        .input-field {
          width: 100%;
          padding: 0.5rem 0.75rem;
          background: var(--color-panel);
          border: 1px solid var(--color-border);
          border-radius: 0.5rem;
          color: var(--color-text-primary);
          font-size: 0.875rem;
          outline: none;
          transition: border-color 0.2s;
        }
        .input-field:focus {
          border-color: var(--namtan-teal);
        }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] text-muted mb-1 font-medium uppercase tracking-wider">{label}</label>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="col-span-1 md:col-span-2 mt-4 mb-1">
      <h3 className="text-sm font-medium text-primary/80">{children}</h3>
    </div>
  );
}
