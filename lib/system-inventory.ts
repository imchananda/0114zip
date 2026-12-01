export type RouteGroup = 'public_page' | 'admin_page' | 'public_api' | 'admin_api';

export type InventoryItem = {
  path: string;
  label: string;
  group: RouteGroup;
  auth: 'Public' | 'User' | 'Admin/Mod' | 'Admin Only';
  description: string;
  /** Safe to probe with HTTP GET from the monitor UI */
  testableGet?: boolean;
  /** Sample concrete path when route has dynamic segments */
  samplePath?: string;
};

export const SYSTEM_INVENTORY: InventoryItem[] = [
  // ── Public Pages ──────────────────────────────────────────────────────────
  { path: '/th', label: 'Home (TH)', group: 'public_page', auth: 'Public', description: 'หน้าแรกภาษาไทย (Magazine Showcase)', testableGet: true },
  { path: '/en', label: 'Home (EN)', group: 'public_page', auth: 'Public', description: 'หน้าแรกภาษาอังกฤษ', testableGet: true },
  { path: '/th/works', label: 'Works Archive', group: 'public_page', auth: 'Public', description: 'คลังผลงานทั้งหมด (ซีรีส์/หนัง/วาไรตี้/เพลง/โฆษณา)', testableGet: true },
  { path: '/th/artist/namtan', label: 'Artist: Namtan', group: 'public_page', auth: 'Public', description: 'หน้าประวัติและผลงานของน้ำตาล', testableGet: true },
  { path: '/th/artist/film', label: 'Artist: Film', group: 'public_page', auth: 'Public', description: 'หน้าประวัติและผลงานของฟิล์ม', testableGet: true },
  { path: '/th/artist/lunar', label: 'Mascot: Lunar', group: 'public_page', auth: 'Public', description: 'หน้ามาสคอตประจำด้อม Lunar', testableGet: true },
  { path: '/th/schedule', label: 'Schedule', group: 'public_page', auth: 'Public', description: 'ตารางงานรวมอัตโนมัติ', testableGet: true },
  { path: '/th/timeline', label: 'Timeline', group: 'public_page', auth: 'Public', description: 'เส้นทางผลงานตั้งแต่อดีตถึงปัจจุบัน', testableGet: true },
  { path: '/th/awards', label: 'Awards', group: 'public_page', auth: 'Public', description: 'รวมรางวัลและเกียรติยศ', testableGet: true },
  { path: '/th/stats', label: 'Stats & EMV', group: 'public_page', auth: 'Public', description: 'สถิติผู้ติดตามและกราฟ EMV', testableGet: true },
  { path: '/th/community', label: 'Community', group: 'public_page', auth: 'Public', description: 'กระดานพูดคุยแฟนคลับ', testableGet: true },
  { path: '/th/community/leaderboard', label: 'Leaderboard', group: 'public_page', auth: 'Public', description: 'อันดับคะแนนสมาชิก', testableGet: true },
  { path: '/th/challenges', label: 'Challenges', group: 'public_page', auth: 'Public', description: 'กิจกรรมและภารกิจแฟนคลับ', testableGet: true },
  { path: '/th/engage/links', label: 'Engage Links', group: 'public_page', auth: 'Public', description: 'รวมลิงก์โซเชียลและโปรเจกต์', testableGet: true },
  { path: '/th/engage/media', label: 'Engage Media', group: 'public_page', auth: 'Public', description: 'แฮชแท็กและสื่อโปรโมต', testableGet: true },
  { path: '/th/profile', label: 'Member Profile', group: 'public_page', auth: 'User', description: 'โปรไฟล์สมาชิกที่ล็อกอิน', testableGet: true },
  { path: '/th/notifications', label: 'Notifications', group: 'public_page', auth: 'User', description: 'กล่องแจ้งเตือนสมาชิก', testableGet: true },
  { path: '/th/auth/login', label: 'Login', group: 'public_page', auth: 'Public', description: 'เข้าสู่ระบบ (Username + Password)', testableGet: true },
  { path: '/th/auth/register', label: 'Register', group: 'public_page', auth: 'Public', description: 'สมัครสมาชิก (Username + Turnstile)', testableGet: true },

  // ── Admin Pages (4 Pillars) ───────────────────────────────────────────────
  { path: '/admin/dashboard', label: 'Dashboard', group: 'admin_page', auth: 'Admin/Mod', description: '1. ภาพรวมสถิติและทราฟฟิก', testableGet: true },
  { path: '/admin/profile', label: 'Profiles (2+1)', group: 'admin_page', auth: 'Admin/Mod', description: '2. ประวัติ น้ำตาล · ฟิล์ม · ลูน่า', testableGet: true },
  { path: '/admin/social-stats', label: 'Live Stats', group: 'admin_page', auth: 'Admin/Mod', description: '2. สถิติโซเชียลปัจจุบัน', testableGet: true },
  { path: '/admin/social-stats/snapshots', label: 'Follower History', group: 'admin_page', auth: 'Admin/Mod', description: '2. ประวัติยอดผู้ติดตามรายวัน', testableGet: true },
  { path: '/admin/social-stats/ig-posts', label: 'IG Posts & EMV', group: 'admin_page', auth: 'Admin/Mod', description: '2. บันทึกโพสต์ IG และ EMV', testableGet: true },
  { path: '/admin/content', label: 'Works & Series', group: 'admin_page', auth: 'Admin/Mod', description: '3. ผลงาน (Series/Film/Variety/Music/CF)', testableGet: true },
  { path: '/admin/brands', label: 'Brands & CF', group: 'admin_page', auth: 'Admin/Mod', description: '3. แบรนด์และพรีเซนเตอร์', testableGet: true },
  { path: '/admin/fashion', label: 'Fashions', group: 'admin_page', auth: 'Admin/Mod', description: '3. แฟชั่นและนิตยสาร', testableGet: true },
  { path: '/admin/awards', label: 'Awards', group: 'admin_page', auth: 'Admin/Mod', description: '3. รางวัล', testableGet: true },
  { path: '/admin/timeline', label: 'Timeline', group: 'admin_page', auth: 'Admin/Mod', description: '3. ไทม์ไลน์ประวัติศาสตร์', testableGet: true },
  { path: '/admin/schedule', label: 'Schedule', group: 'admin_page', auth: 'Admin/Mod', description: '3. ปฏิทินงานรวมอัตโนมัติ', testableGet: true },
  { path: '/admin/media', label: 'Media & Tags', group: 'admin_page', auth: 'Admin/Mod', description: '3. สื่อและแฮชแท็ก', testableGet: true },
  { path: '/admin/challenges', label: 'Challenges', group: 'admin_page', auth: 'Admin/Mod', description: '4. จัดการกิจกรรม', testableGet: true },
  { path: '/admin/prizes', label: 'Prizes', group: 'admin_page', auth: 'Admin/Mod', description: '4. ของรางวัล', testableGet: true },
  { path: '/admin/notifications', label: 'Alerts', group: 'admin_page', auth: 'Admin/Mod', description: '4. ส่งแจ้งเตือนสมาชิก', testableGet: true },
  { path: '/admin/hero-slides', label: 'Hero Banner', group: 'admin_page', auth: 'Admin/Mod', description: '4. สไลด์หน้าปก', testableGet: true },
  { path: '/admin/live-dashboard', label: 'Live Dashboard', group: 'admin_page', auth: 'Admin Only', description: '4. ตั้งค่า Live Bento', testableGet: true },
  { path: '/admin/banners', label: 'Banners', group: 'admin_page', auth: 'Admin Only', description: '4. แบนเนอร์หน้าย่อย', testableGet: true },
  { path: '/admin/footer', label: 'Footer', group: 'admin_page', auth: 'Admin Only', description: '4. ส่วนท้ายเว็บ', testableGet: true },
  { path: '/admin/floating-artist-selector', label: 'Floating Artist', group: 'admin_page', auth: 'Admin Only', description: '4. ตัวสลับศิลปินลอย', testableGet: true },
  { path: '/admin/homepage-builder', label: 'Page Builder', group: 'admin_page', auth: 'Admin Only', description: '4. จัดลำดับและเปิด/ปิด Section', testableGet: true },
  { path: '/admin/users', label: 'Users', group: 'admin_page', auth: 'Admin Only', description: '4. จัดการสมาชิกและสิทธิ์', testableGet: true },
  { path: '/admin/settings', label: 'Settings', group: 'admin_page', auth: 'Admin Only', description: '4. ตั้งค่าเว็บและ Maintenance', testableGet: true },
  { path: '/admin/monitor', label: 'System Monitor', group: 'admin_page', auth: 'Admin Only', description: '4. ตรวจสอบสถาปัตยกรรมและสถานะระบบ', testableGet: true },

  // ── Public APIs ───────────────────────────────────────────────────────────
  { path: '/api/works', label: 'GET /api/works', group: 'public_api', auth: 'Public', description: 'ดึงรายการผลงาน (Pagination + Filter)', testableGet: true },
  { path: '/api/schedule', label: 'GET /api/schedule', group: 'public_api', auth: 'Public', description: 'ดึงตารางงานรวมสาธารณะ', testableGet: true },
  { path: '/api/awards', label: 'GET /api/awards', group: 'public_api', auth: 'Public', description: 'ดึงข้อมูลรางวัล', testableGet: true },
  { path: '/api/brands', label: 'GET /api/brands', group: 'public_api', auth: 'Public', description: 'ดึงข้อมูลแบรนด์', testableGet: true },
  { path: '/api/media', label: 'GET /api/media', group: 'public_api', auth: 'Public', description: 'ดึงข้อมูลสื่อและแฮชแท็ก', testableGet: true },
  { path: '/api/timeline', label: 'GET /api/timeline', group: 'public_api', auth: 'Public', description: 'ดึงข้อมูลไทม์ไลน์', testableGet: true },
  { path: '/api/stats', label: 'GET /api/stats', group: 'public_api', auth: 'Public', description: 'ดึงสถิติภาพรวม', testableGet: true },
  { path: '/api/social-stats', label: 'GET /api/social-stats', group: 'public_api', auth: 'Public', description: 'ดึงสถิติโซเชียล', testableGet: true },
  { path: '/api/engagement', label: 'GET /api/engagement', group: 'public_api', auth: 'Public', description: 'ดึงข้อมูล Snapshots + IG Posts + Brands', testableGet: true },
  { path: '/api/analytics', label: 'POST /api/analytics', group: 'public_api', auth: 'Public', description: 'บันทึก Page View (Rate Limited + Zod)' },
  { path: '/api/auth/register', label: 'POST /api/auth/register', group: 'public_api', auth: 'Public', description: 'สมัครสมาชิก Username + Turnstile' },
  { path: '/api/auth/login', label: 'POST /api/auth/login', group: 'public_api', auth: 'Public', description: 'เข้าสู่ระบบ Username/Email' },

  // ── Admin APIs ────────────────────────────────────────────────────────────
  { path: '/api/admin/monitor', label: 'GET /api/admin/monitor', group: 'admin_api', auth: 'Admin Only', description: 'ตรวจสุขภาพ DB, Auth, Storage, Redis, Env', testableGet: true },
  { path: '/api/admin/analytics?days=7', label: 'GET /api/admin/analytics', group: 'admin_api', auth: 'Admin/Mod', description: 'สถิติผู้เข้าชม (1 Consolidated Query)', testableGet: true },
  { path: '/api/admin/content?summary=true', label: 'GET /api/admin/content', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการผลงาน (รองรับ ?summary=true)', testableGet: true },
  { path: '/api/admin/profile', label: 'GET/PUT/POST /api/admin/profile', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการประวัติ & อัปโหลดรูป (2+1)', testableGet: true },
  { path: '/api/admin/schedule', label: 'GET /api/admin/schedule', group: 'admin_api', auth: 'Admin/Mod', description: 'รวมตารางงานฝั่ง Admin', testableGet: true },
  { path: '/api/admin/brand-collabs', label: 'CRUD /api/admin/brand-collabs', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการแบรนด์', testableGet: true },
  { path: '/api/admin/fashion-events', label: 'CRUD /api/admin/fashion-events', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการงานแฟชั่น', testableGet: true },
  { path: '/api/admin/awards', label: 'CRUD /api/admin/awards', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการรางวัล', testableGet: true },
  { path: '/api/admin/timeline', label: 'CRUD /api/admin/timeline', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการไทม์ไลน์', testableGet: true },
  { path: '/api/admin/media', label: 'CRUD /api/admin/media', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการ Media Posts', testableGet: true },
  { path: '/api/admin/media-events', label: 'CRUD /api/admin/media-events', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการ Media Events', testableGet: true },
  { path: '/api/admin/hashtags', label: 'CRUD /api/admin/hashtags', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการชุดแฮชแท็ก', testableGet: true },
  { path: '/api/admin/follower-snapshots', label: 'CRUD /api/admin/follower-snapshots', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการ Follower Snapshots', testableGet: true },
  { path: '/api/admin/ig-posts', label: 'CRUD /api/admin/ig-posts', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการ IG Posts & EMV', testableGet: true },
  { path: '/api/admin/challenges', label: 'CRUD /api/admin/challenges', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการ Challenges', testableGet: true },
  { path: '/api/admin/prizes', label: 'CRUD /api/admin/prizes', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการของรางวัล', testableGet: true },
  { path: '/api/admin/notifications', label: 'GET/POST /api/admin/notifications', group: 'admin_api', auth: 'Admin/Mod', description: 'Broadcast แจ้งเตือนสมาชิก', testableGet: true },
  { path: '/api/admin/hero-slides', label: 'CRUD /api/admin/hero-slides', group: 'admin_api', auth: 'Admin/Mod', description: 'จัดการสไลด์หน้าแรก', testableGet: true },
  { path: '/api/admin/settings', label: 'GET/PUT /api/admin/settings', group: 'admin_api', auth: 'Admin Only', description: 'ตั้งค่าเว็บไซต์ (เฉพาะ Admin)', testableGet: true },
  { path: '/api/admin/users', label: 'GET/PUT/DELETE /api/admin/users', group: 'admin_api', auth: 'Admin Only', description: 'จัดการสมาชิก (เฉพาะ Admin)', testableGet: true },
  { path: '/api/admin/upload', label: 'POST/DELETE /api/admin/upload', group: 'admin_api', auth: 'Admin/Mod', description: 'อัปโหลดรูปภาพ (Magic Bytes)' },
  { path: '/api/admin/revalidate', label: 'POST /api/admin/revalidate', group: 'admin_api', auth: 'Admin Only', description: 'Webhook ล้าง Cache' },
];
