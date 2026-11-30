import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import { notifyInfo, notifySuccess } from "../../utils/alerts";
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";

const BrandHexEmblem = ({ className = "h-10 w-10" }: { className?: string }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M24 3L42 13.5V34.5L24 45L6 34.5V13.5L24 3Z"
      stroke="#B8863B"
      strokeWidth="2.4"
      fill="#FAF7F0"
    />
    <path
      d="M24 9L36.5 16.25V31.75L24 39L11.5 31.75V16.25L24 9Z"
      stroke="#0A1E40"
      strokeWidth="1.8"
    />
    <path
      d="M18 30V18L24 24L30 18V30"
      stroke="#B8863B"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const LoginPage = () => {
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handlePasswordKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.getModifierState) {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const cleanEmail = formData.email.trim().toLowerCase();
    const cleanPassword = formData.password.trim();

    const res = await loginUser(cleanEmail, cleanPassword);

    if (res.success) {
      notifySuccess("Welcome back! Signing you in...");
      if (res.softwareModules && res.softwareModules.length === 1) {
        const moduleCode = res.softwareModules[0].software_code;
        navigate(`/${moduleCode.toLowerCase().replace(/_/g, "-")}/dashboard`);
      } else {
        navigate("/modules");
      }
    } else {
      setError(
        res.message ||
          "Invalid email or password. Please verify your credentials and try again."
      );
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex w-full h-screen bg-[#E8EFF6] text-slate-800 z-50 overflow-hidden select-none">
      {/* LEFT PANEL — Editorial Showcase */}
      <div className="hidden lg:flex lg:w-[42%] relative flex-col justify-between overflow-hidden bg-gradient-to-b from-[#F3F7FB] via-[#EAF1F8] to-[#DCE7F2]">
        {/* Architectural / Enterprise Skyline Backdrop blended at bottom */}
        <div
          className="absolute inset-x-0 bottom-0 h-[55%] bg-cover bg-bottom opacity-80 pointer-events-none"
          style={{ backgroundImage: "url('/login-bg-light.png')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#F5F8FC] via-[#F5F8FC]/85 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-900/55 via-slate-900/20 to-transparent pointer-events-none" />

        {/* Top Brand + Editorial Headline */}
        <div className="relative z-10 p-10 xl:p-12 space-y-12">
          <div className="flex items-center gap-3">
            <BrandHexEmblem className="h-10 w-10 shrink-0" />
            <div>
              <p className="text-base font-bold tracking-[0.14em] text-[#0A1E40]">
                PIXANDCO ERP
              </p>
              <p className="text-[10px] font-semibold tracking-[0.22em] text-[#9A722E] uppercase">
                Enterprise Resource Cloud
              </p>
            </div>
          </div>

          <div className="space-y-4 max-w-sm">
            <h1 className="font-serif text-[42px] xl:text-[46px] leading-[1.12] tracking-tight text-[#0A1E40]">
              Operations
              <br />
              built for your
              <br />
              <span className="text-[#B8863B]">next move.</span>
            </h1>
            <div className="w-10 h-[2px] bg-[#B8863B]" />
            <p className="text-sm font-medium text-slate-600 tracking-wide">
              Secure. Intelligent. Forward Thinking.
            </p>
          </div>
        </div>

        {/* Bottom Industries Strip */}
        <div className="relative z-10 px-10 pb-7 pt-4">
          <p className="text-[11px] font-medium text-white/85 mb-2.5">
            Tailored for modern enterprises
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold tracking-wide text-white/95">
            <span>Manufacturing</span>
            <span className="text-white/40">•</span>
            <span>Retail</span>
            <span className="text-white/40">•</span>
            <span>Wholesale</span>
            <span className="text-white/40">•</span>
            <span>Consulting</span>
            <span className="text-white/40">•</span>
            <span>Construction</span>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL — Clean Alabaster Login Workspace */}
      <div className="flex-1 relative bg-[#FAF9F6] lg:rounded-l-[32px] lg:-ml-6 shadow-[-12px_0_40px_rgba(15,23,42,0.08)] flex flex-col justify-between overflow-y-auto px-6 sm:px-12 lg:px-16 py-8">
        {/* Subtle Geometric Watermark */}
        <svg
          className="pointer-events-none absolute right-0 top-0 h-80 w-80 opacity-[0.045] text-[#0A1E40]"
          viewBox="0 0 200 200"
          fill="none"
        >
          <path
            d="M100 10L178 55V145L100 190L22 145V55L100 10Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M100 40L152 70V130L100 160L48 130V70L100 40Z"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>

        {/* Top Spacer (No Language Selector) */}
        <div className="h-4 shrink-0" />

        {/* Centered Login Form */}
        <div className="w-full max-w-[380px] mx-auto my-auto py-6 relative z-10">
          <div className="text-center space-y-2 mb-7">
            <div className="flex justify-center mb-4 lg:hidden">
              <BrandHexEmblem className="h-11 w-11" />
            </div>
            <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#0A1E40]">
              Welcome back
            </h2>
            <p className="text-sm text-slate-500">
              Sign in to access your enterprise workspace
            </p>
            <div className="hidden lg:flex justify-center pt-3">
              <BrandHexEmblem className="h-11 w-11" />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="email" className="sr-only">
                Corporate Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Corporate Email / Username"
                  className="w-full h-12 pl-10 pr-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0A1E40] focus:ring-2 focus:ring-[#0A1E40]/10 transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  onKeyUp={handlePasswordKeyEvent}
                  placeholder="Password"
                  className="w-full h-12 pl-10 pr-11 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0A1E40] focus:ring-2 focus:ring-[#0A1E40]/10 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {capsLockOn && (
                <p className="mt-1.5 text-[11px] font-medium text-amber-600">
                  Caps Lock is currently turned on.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 mt-1 rounded-xl bg-[#0A1E40] hover:bg-[#132C57] text-white text-xs font-bold tracking-[0.12em] uppercase flex items-center justify-center gap-2.5 shadow-md shadow-[#0A1E40]/15 transition-all cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Access Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-slate-200" />
              <span className="mx-3 text-xs text-slate-400">or</span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <button
              type="button"
              onClick={() => navigate("/platform-admin/login")}
              className="w-full h-11 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Building2 className="h-4 w-4 text-[#0A1E40]" />
              <span>Platform Admin Portal</span>
            </button>
          </form>
        </div>

        {/* Bottom 4-Column Highlights + Footer */}
        <div className="w-full max-w-2xl mx-auto pt-4 relative z-10">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-200/80 text-[11px]">
            <div>
              <p className="font-bold text-[#0A1E40]">Inventory &amp; WMS</p>
              <p className="text-slate-500 mt-0.5 leading-snug">
                Streamline stock, batches &amp; warehouses
              </p>
            </div>
            <div>
              <p className="font-bold text-[#0A1E40]">Sales &amp; Billing</p>
              <p className="text-slate-500 mt-0.5 leading-snug">
                Invoicing, receipts &amp; print studio
              </p>
            </div>
            <div>
              <p className="font-bold text-[#0A1E40]">Finance &amp; GL</p>
              <p className="text-slate-500 mt-0.5 leading-snug">
                Ledger, journals &amp; financial reports
              </p>
            </div>
            <div>
              <p className="font-bold text-[#0A1E40]">Compliance &amp; QA</p>
              <p className="text-slate-500 mt-0.5 leading-snug">
                Protect and govern your business
              </p>
            </div>
          </div>

          <div className="pt-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>© {new Date().getFullYear()} PIXANDCO. All rights reserved.</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  notifyInfo("Contact your system administrator for security & access policies.")
                }
                className="hover:text-slate-600 cursor-pointer"
              >
                Security
              </button>
              <span>|</span>
              <button
                type="button"
                onClick={() => notifyInfo("Enterprise data is isolated per company tenant.")}
                className="hover:text-slate-600 cursor-pointer"
              >
                Privacy Policy
              </button>
              <span>|</span>
              <button
                type="button"
                onClick={() => notifyInfo("PIXANDCO Enterprise Resource Cloud Terms of Use.")}
                className="hover:text-slate-600 cursor-pointer"
              >
                Terms of Use
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
