import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleLogin } from '@react-oauth/google';
import { Mail, Lock, User, Eye, EyeOff, ArrowRight, Sparkles, Building2 } from 'lucide-react';
import logo from '../assets/Logo.png';
import influencerAuthImg from '../assets/influencerAuth.jpg';
import brandAuthImg from '../assets/brandAuth.jpg';
import { registerInfluencerOrBrand, googleLogin, login } from '../src/api/auth';
import {
  setToken,
  setUserType as setStoredUserType,
  setRoleMismatchNotice,
  popSessionExpiredNotice,
  popSessionExpiredRestorePath,
  clearSessionExpiredRestorePath,
} from '../src/api/auth-storage';
import { getAccess, dashboardForUserType } from '../src/routing';
import { ApiError } from '../src/api/http';

function extractToken(res: unknown): string | undefined {
  if (!res || typeof res !== 'object') return undefined;
  const o = res as Record<string, unknown>;
  return (o.accessToken as string) ?? (o.token as string);
}

type UserType = 'influencer' | 'brand';
type AuthMode = 'login' | 'register';


export function AuthPage() {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [userType, setUserType] = useState<UserType>('influencer');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(() => popSessionExpiredNotice());
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  useEffect(() => {
    const expiredNotice = popSessionExpiredNotice();
    if (expiredNotice) {
      setSubmitError(expiredNotice);
    } else {
      // Normal visit to /auth: clear any stale restore path so regular logins always go to dashboard home
      clearSessionExpiredRestorePath();
    }

    const checkExpired = () => {
      const msg = popSessionExpiredNotice();
      if (msg) setSubmitError(msg);
    };
    window.addEventListener('popstate', checkExpired);
    return () => window.removeEventListener('popstate', checkExpired);
  }, []);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    fullName: '',
    brandName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const redirectToDashboard = (type: UserType) => {
    // Write to localStorage BEFORE dispatching popstate so resolveRoute sees the correct userType
    setStoredUserType(type);

    // If redirected due to idle token expiration while working, restore user to that exact page
    const restorePath = popSessionExpiredRestorePath();

    if (restorePath) {
      const access = getAccess(restorePath);
      if (
        (type === 'brand' && access === 'brand-only') ||
        (type === 'influencer' && access === 'influencer-only')
      ) {
        window.history.pushState({}, '', restorePath);
        window.dispatchEvent(new PopStateEvent('popstate'));
        return;
      }
    }

    // Default for all normal logins: Always navigate to the Dashboard Home page!
    const defaultPath = dashboardForUserType(type);
    window.history.pushState({}, '', defaultPath);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    if (isSubmitting) return;

    if (authMode === 'login') {
      const identifier = (formData.phone || formData.email).trim();
      if (!identifier || !formData.password) {
        setSubmitError('Please enter your email and password.');
        return;
      }
      setIsSubmitting(true);
      try {
        const res = await login({
          email: identifier,
          password: formData.password,
        });

        const user = (res as { user?: { userType?: string } }).user;
        const backendUserType = user?.userType;

        if (backendUserType === 'admin') {
          setSubmitError('This page is for influencers and brands only. Please use the admin portal.');
          return;
        }

        const token = extractToken(res);
        if (token) {
          setToken(token);
          const targetType: UserType =
            backendUserType === 'brand' || backendUserType === 'influencer'
              ? backendUserType
              : userType;

          if (
            (backendUserType === 'brand' || backendUserType === 'influencer') &&
            backendUserType !== userType
          ) {
            setRoleMismatchNotice({
              actualRole: backendUserType,
              attemptedRole: userType,
            });
          }

          redirectToDashboard(targetType);
        } else {
          redirectToDashboard(userType);
        }
      } catch (err) {
        setSubmitError(
          err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Login failed.'
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setSubmitError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Parameters<typeof registerInfluencerOrBrand>[0] = {
        email: formData.email.trim(),
        password: formData.password,
        userType,
      };
      if (userType === 'brand') {
        if (formData.fullName?.trim()) payload.fullName = formData.fullName.trim();
        if (formData.brandName?.trim()) payload.brandName = formData.brandName.trim();
      } else {
        if (formData.firstName?.trim()) payload.firstName = formData.firstName.trim();
        if (formData.lastName?.trim()) payload.lastName = formData.lastName.trim();
      }
      const res = await registerInfluencerOrBrand(payload);

      const token = extractToken(res);
      if (token) {
        const regUser = (res as { user?: { userType?: string } }).user;
        const regBackendType = regUser?.userType;

        if (regBackendType === 'admin') {
          setSubmitError('This page is for influencers and brands only. Please use the admin portal.');
          return;
        }

        setToken(token);
        redirectToDashboard(userType);
        return;
      }
      const message =
        typeof res === 'object' && res !== null && 'message' in res && typeof (res as { message?: unknown }).message === 'string'
          ? (res as { message: string }).message
          : 'Account created successfully. Please sign in.';

      setSubmitSuccess(message);
      setAuthMode('login');
      setFormData((prev) => ({
        ...prev,
        phone: prev.email || prev.phone,
        password: '',
        confirmPassword: '',
      }));
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
      } else if (err instanceof Error) {
        setSubmitError(err.message || 'Registration failed.');
      } else {
        setSubmitError('Registration failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: { credential?: string }) => {
    const idToken = credentialResponse.credential;
    if (!idToken) return;
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      const res = await googleLogin({ idToken, userType });
      const user = (res as { user?: { userType?: string } }).user;
      const backendUserType = user?.userType;

      if (backendUserType === 'admin') {
        setSubmitError('This page is for influencers and brands only. Please use the admin portal.');
        return;
      }

      const token = extractToken(res);
      if (token) setToken(token);
      const targetType: UserType =
        backendUserType === 'brand' || backendUserType === 'influencer' ? backendUserType : userType;

      if (
        (backendUserType === 'brand' || backendUserType === 'influencer') &&
        backendUserType !== userType
      ) {
        setRoleMismatchNotice({
          actualRole: backendUserType,
          attemptedRole: userType,
        });
      }

      redirectToDashboard(targetType);
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden bg-[rgb(var(--color-background-primary))]">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 90, 0],
            opacity: [0.1, 0.2, 0.1],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear"
          }}
          className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 blur-3xl"
        />
        <motion.div
          animate={{
            scale: [1.2, 1, 1.2],
            rotate: [90, 0, 90],
            opacity: [0.1, 0.2, 0.1],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear"
          }}
          className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-gradient-to-br from-purple-500 to-blue-600 blur-3xl"
        />
      </div>

      {/* Left Side - Modern Banner */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <AnimatePresence mode="wait">
          {userType === 'influencer' ? (
            <motion.div
              key="influencer-banner"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="w-full h-full relative flex flex-col justify-between p-12 overflow-hidden bg-[#7F6D5F]"
            >
              {/* Background Image: influencerAuth.jpg */}
              <img
                src={influencerAuthImg}
                alt="Collabiko Influencer"
                className="absolute inset-0 w-full h-full object-cover object-center select-none"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/20 pointer-events-none" />

              {/* Real Logo with Name */}
              <motion.a 
                href="/" 
                className="flex items-center gap-3 group relative z-10 w-fit"
                whileHover={{ scale: 1.02 }}
              >
                <div className="w-11 h-11 rounded-xl overflow-hidden shadow-lg border border-white/20 bg-white/10 backdrop-blur-md p-1 flex items-center justify-center group-hover:bg-white/20 transition-all">
                  <img src={logo} alt="Collabiko Logo" className="w-full h-full object-contain" />
                </div>
                <span className="text-2xl font-bold text-white drop-shadow-md">
                  Collabiko
                </span>
              </motion.a>

              {/* Bottom balance spacer */}
              <div className="relative z-10 h-10" />
            </motion.div>
          ) : (
            <motion.div
              key="brand-banner"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="w-full h-full relative flex flex-col justify-between p-12 overflow-hidden bg-[#77A1CB]"
            >
              {/* Background Image: brandAuth.jpg */}
              <img
                src={brandAuthImg}
                alt="Collabiko Brand"
                className="absolute inset-0 w-full h-full object-cover object-center select-none"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/20 pointer-events-none" />

              {/* Real Logo with Name */}
              <motion.a 
                href="/" 
                className="flex items-center gap-3 group relative z-10 w-fit"
                whileHover={{ scale: 1.02 }}
              >
                <div className="w-11 h-11 rounded-xl overflow-hidden shadow-lg border border-white/20 bg-white/10 backdrop-blur-md p-1.5 flex items-center justify-center group-hover:bg-white/20 transition-all">
                  <img src={logo} alt="Collabiko Logo" className="w-full h-full object-contain" />
                </div>
                <span className="text-2xl font-bold text-white drop-shadow-md">
                  Collabiko
                </span>
              </motion.a>

              {/* Bottom balance spacer */}
              <div className="relative z-10 h-10" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 relative z-10">
        <motion.div 
          className="w-full max-w-lg"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Mobile Logo */}
          <div className="lg:hidden flex justify-center mb-6">
            <a href="/" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl overflow-hidden border border-[rgb(var(--color-border-light))] bg-white p-1 flex items-center justify-center shadow-xs">
                <img src={logo} alt="Collabiko Logo" className="w-full h-full object-contain" />
              </div>
              <span className="text-2xl font-bold tracking-tight text-[rgb(var(--color-text-primary))]">
                Collabiko
              </span>
            </a>
          </div>
          {/* User Type Toggle - Influencer/Brand */}
          <motion.div 
            className="glass-card p-1.5 rounded-2xl mb-6 relative overflow-hidden border border-[rgb(var(--color-border-light))]"
            layout
          >
            {/* Animated Background Glow */}
            <motion.div
              className="absolute inset-0 opacity-30"
              animate={{
                background: userType === 'influencer' 
                  ? ['linear-gradient(90deg, rgba(0,0,255,0.4) 0%, rgba(139,92,246,0.4) 100%)', 'linear-gradient(90deg, rgba(139,92,246,0.4) 0%, rgba(236,72,153,0.4) 100%)', 'linear-gradient(90deg, rgba(0,0,255,0.4) 0%, rgba(139,92,246,0.4) 100%)']
                  : ['linear-gradient(90deg, rgba(139,92,246,0.4) 0%, rgba(236,72,153,0.4) 100%)', 'linear-gradient(90deg, rgba(236,72,153,0.4) 0%, rgba(249,115,22,0.4) 100%)', 'linear-gradient(90deg, rgba(139,92,246,0.4) 0%, rgba(236,72,153,0.4) 100%)']
              }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            />
            
            <div className="grid grid-cols-2 gap-2 relative">
              {/* Animated Slider */}
              <motion.div
                className="absolute inset-y-1.5 w-[calc(50%-4px)] rounded-xl shadow-2xl overflow-hidden"
                animate={{
                  x: userType === 'influencer' ? 6 : 'calc(100% + 2px)'
                }}
                transition={{ type: "spring", stiffness: 400, damping: 35 }}
              >
                <motion.div
                  className="w-full h-full"
                  animate={{
                    background: userType === 'influencer'
                      ? ['linear-gradient(135deg, #0000ff 0%, #8b5cf6 50%, #ec4899 100%)', 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 50%, #0000ff 100%)', 'linear-gradient(135deg, #0000ff 0%, #8b5cf6 50%, #ec4899 100%)']
                      : ['linear-gradient(135deg, #8b5cf6 0%, #ec4899 50%, #f97316 100%)', 'linear-gradient(135deg, #f97316 0%, #ec4899 50%, #8b5cf6 100%)', 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 50%, #f97316 100%)']
                  }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                />
                {/* Glow Effect */}
                <motion.div
                  className="absolute inset-0"
                  animate={{
                    boxShadow: userType === 'influencer'
                      ? ['0 0 25px rgba(0,0,255,0.6), 0 0 45px rgba(139,92,246,0.4)', '0 0 35px rgba(139,92,246,0.6), 0 0 55px rgba(236,72,153,0.4)', '0 0 25px rgba(0,0,255,0.6), 0 0 45px rgba(139,92,246,0.4)']
                      : ['0 0 25px rgba(139,92,246,0.6), 0 0 45px rgba(236,72,153,0.4)', '0 0 35px rgba(236,72,153,0.6), 0 0 55px rgba(249,115,22,0.4)', '0 0 25px rgba(139,92,246,0.6), 0 0 45px rgba(236,72,153,0.4)']
                  }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                />
              </motion.div>
              
              {/* Influencer Button */}
              <motion.button
                onClick={() => setUserType('influencer')}
                className={`relative z-10 py-4 px-6 rounded-xl font-bold transition-all duration-300 ${
                  userType === 'influencer' ? 'text-white' : 'text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-secondary))]'
                }`}
                whileHover={{ scale: userType === 'influencer' ? 1.02 : 1.01 }}
                whileTap={{ scale: 0.98 }}
              >
                <motion.div
                  className="flex items-center justify-center gap-2.5"
                  animate={userType === 'influencer' ? {
                    scale: [1, 1.05, 1],
                  } : {}}
                  transition={{ duration: 0.3 }}
                >
                  <Sparkles 
                    className={`w-5 h-5 ${userType === 'influencer' ? 'animate-pulse' : ''}`}
                  />
                  <span>Influencer</span>
                </motion.div>
              </motion.button>
              
              {/* Brand Button */}
              <motion.button
                onClick={() => setUserType('brand')}
                className={`relative z-10 py-4 px-6 rounded-xl font-bold transition-all duration-300 ${
                  userType === 'brand' ? 'text-white' : 'text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-secondary))]'
                }`}
                whileHover={{ scale: userType === 'brand' ? 1.02 : 1.01 }}
                whileTap={{ scale: 0.98 }}
              >
                <motion.div
                  className="flex items-center justify-center gap-2.5"
                  animate={userType === 'brand' ? {
                    scale: [1, 1.05, 1],
                  } : {}}
                  transition={{ duration: 0.3 }}
                >
                  <Building2 
                    className={`w-5 h-5 ${userType === 'brand' ? 'animate-pulse' : ''}`}
                  />
                  <span>Brand</span>
                </motion.div>
              </motion.button>
            </div>
          </motion.div>

          {/* Auth Mode Toggle - Login/Register */}
          <div className="text-center mb-8">
            <AnimatePresence mode="wait">
              <motion.h2 
                key={authMode}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.3 }}
                className="text-3xl font-bold text-[rgb(var(--color-text-primary))] mb-6"
              >
                {authMode === 'login' ? 'Welcome Back!' : 'Create Account'}
              </motion.h2>
            </AnimatePresence>
            
            {/* Vibrant Toggle Switch */}
            <motion.div 
              className="inline-flex items-center glass-card p-1.5 rounded-full shadow-lg border border-[rgb(var(--color-border-light))] relative overflow-hidden"
              layout
            >
              {/* Animated Background */}
              <motion.div
                className="absolute inset-0 opacity-20"
                animate={{
                  background: [
                    'linear-gradient(90deg, rgba(0,0,255,0.3) 0%, rgba(139,92,246,0.3) 100%)',
                    'linear-gradient(90deg, rgba(139,92,246,0.3) 0%, rgba(236,72,153,0.3) 100%)',
                    'linear-gradient(90deg, rgba(236,72,153,0.3) 0%, rgba(0,0,255,0.3) 100%)'
                  ]
                }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              />
              
              {/* Animated Slider */}
              <motion.div
                className="absolute top-1.5 bottom-1.5 rounded-full overflow-hidden"
                style={{
                  width: 'calc(50% - 6px)',
                }}
                animate={{
                  left: authMode === 'login' ? '6px' : 'calc(50% + 0px)'
                }}
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              >
                <motion.div
                  className="w-full h-full"
                  animate={{
                    background: [
                      'linear-gradient(135deg, #0000ff 0%, #8b5cf6 50%, #ec4899 100%)',
                      'linear-gradient(135deg, #8b5cf6 0%, #ec4899 50%, #f97316 100%)',
                      'linear-gradient(135deg, #ec4899 0%, #0000ff 50%, #8b5cf6 100%)',
                      'linear-gradient(135deg, #0000ff 0%, #8b5cf6 50%, #ec4899 100%)'
                    ]
                  }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                />
                {/* Glow Effect */}
                <motion.div
                  className="absolute inset-0"
                  animate={{
                    boxShadow: [
                      '0 0 20px rgba(0,0,255,0.5), 0 0 35px rgba(139,92,246,0.3)',
                      '0 0 25px rgba(139,92,246,0.5), 0 0 40px rgba(236,72,153,0.3)',
                      '0 0 30px rgba(236,72,153,0.5), 0 0 45px rgba(0,0,255,0.3)',
                      '0 0 20px rgba(0,0,255,0.5), 0 0 35px rgba(139,92,246,0.3)'
                    ]
                  }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                />
              </motion.div>
              
              <motion.button
                onClick={() => setAuthMode('login')}
                className={`relative z-10 px-12 py-3 rounded-full font-bold transition-all duration-300 flex-1 ${
                  authMode === 'login' ? 'text-white' : 'text-[rgb(var(--color-text-tertiary))]'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
              >
                <motion.span
                  className="block text-center"
                  animate={authMode === 'login' ? {
                    scale: [1, 1.05, 1],
                  } : {}}
                  transition={{ duration: 0.3 }}
                >
                  Login
                </motion.span>
              </motion.button>
              
              <motion.button
                onClick={() => setAuthMode('register')}
                className={`relative z-10 px-12 py-3 rounded-full font-bold transition-all duration-300 flex-1 ${
                  authMode === 'register' ? 'text-white' : 'text-[rgb(var(--color-text-tertiary))]'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
              >
                <motion.span
                  className="block text-center"
                  animate={authMode === 'register' ? {
                    scale: [1, 1.05, 1],
                  } : {}}
                  transition={{ duration: 0.3 }}
                >
                  Register
                </motion.span>
              </motion.button>
            </motion.div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={authMode}
                initial={{ opacity: 0, scale: 0.9, rotateX: 20, filter: "blur(10px)" }}
                animate={{ opacity: 1, scale: 1, rotateX: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 1.1, rotateX: -20, filter: "blur(10px)" }}
                transition={{ 
                  duration: 0.6,
                  ease: [0.4, 0, 0.2, 1]
                }}
                className="space-y-6"
              >
                {authMode === 'register' && userType === 'brand' && (
                  <>
                    <motion.div
                      initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                      animate={{ opacity: 1, height: "auto", marginBottom: 24 }}
                      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                      transition={{ duration: 0.4, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <label className="block text-sm font-medium text-[rgb(var(--color-text-secondary))] mb-2">
                        Full Name
                      </label>
                      <div className="relative group">
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl opacity-0 group-hover:opacity-20 blur transition-opacity"
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                        <input
                          type="text"
                          value={formData.fullName}
                          onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                          className="input-field w-full pl-9 relative z-10"
                          placeholder="John Doe"
                          required
                        />
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--color-text-tertiary))] z-20 pointer-events-none" />
                      </div>
                    </motion.div>
                    <motion.div
                      initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                      animate={{ opacity: 1, height: "auto", marginBottom: 24 }}
                      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                      transition={{ duration: 0.4, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <label className="block text-sm font-medium text-[rgb(var(--color-text-secondary))] mb-2">
                        Brand Name
                      </label>
                      <div className="relative group">
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl opacity-0 group-hover:opacity-20 blur transition-opacity"
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
                        />
                        <input
                          type="text"
                          value={formData.brandName}
                          onChange={(e) => setFormData({ ...formData, brandName: e.target.value })}
                          className="input-field w-full pl-9 relative z-10"
                          placeholder="Your company or brand"
                          required
                        />
                        <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--color-text-tertiary))] z-20 pointer-events-none" />
                      </div>
                    </motion.div>
                  </>
                )}
                {authMode === 'register' && userType === 'influencer' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                    animate={{ opacity: 1, height: "auto", marginBottom: 24 }}
                    exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                    transition={{ duration: 0.4, ease: "easeInOut" }}
                    className="grid grid-cols-2 gap-4 overflow-hidden"
                  >
                    <motion.div
                      initial={{ opacity: 0, x: -30, rotateY: -45 }}
                      animate={{ opacity: 1, x: 0, rotateY: 0 }}
                      transition={{ delay: 0.15, type: "spring", stiffness: 300, damping: 30 }}
                    >
                      <label className="block text-sm font-medium text-[rgb(var(--color-text-secondary))] mb-2">
                        First Name
                      </label>
                      <div className="relative group">
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl opacity-0 group-hover:opacity-20 blur transition-opacity"
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                        <input
                          type="text"
                          value={formData.firstName}
                          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                          className="input-field w-full pl-9 relative z-10"
                          placeholder="John"
                          required
                        />
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--color-text-tertiary))] z-20 pointer-events-none" />
                      </div>
                    </motion.div>
                    <motion.div
                      initial={{ opacity: 0, x: 30, rotateY: 45 }}
                      animate={{ opacity: 1, x: 0, rotateY: 0 }}
                      transition={{ delay: 0.2, type: "spring", stiffness: 300, damping: 30 }}
                    >
                      <label className="block text-sm font-medium text-[rgb(var(--color-text-secondary))] mb-2">
                        Last Name
                      </label>
                      <div className="relative group">
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl opacity-0 group-hover:opacity-20 blur transition-opacity"
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
                        />
                        <input
                          type="text"
                          value={formData.lastName}
                          onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                          className="input-field w-full pl-9 relative z-10"
                          placeholder="Doe"
                          required
                        />
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--color-text-tertiary))] z-20 pointer-events-none" />
                      </div>
                    </motion.div>
                  </motion.div>
                )}

                {/* Email / Phone */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: authMode === 'register' ? 0.25 : 0.15 }}
                >
                  <label className="block text-sm font-medium text-[rgb(var(--color-text-secondary))] mb-2">
                    {authMode === 'login' ? 'Email or Phone Number' : 'Email'}
                  </label>
                  <div className="relative group">
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-xl opacity-0 group-hover:opacity-20 blur transition-opacity"
                      animate={{
                        scale: [1, 1.05, 1],
                      }}
                      transition={{ duration: 2, repeat: Infinity, delay: 1 }}
                    />
                    <input
                      type={authMode === 'login' ? 'text' : 'email'}
                      value={authMode === 'login' ? formData.phone || formData.email : formData.email}
                      onChange={(e) => {
                        if (authMode === 'login') {
                          setFormData({ ...formData, phone: e.target.value });
                        } else {
                          setFormData({ ...formData, email: e.target.value });
                        }
                      }}
                      className="input-field w-full pl-9 relative z-10"
                      placeholder={authMode === 'login' ? 'email@example.com or +1234567890' : 'email@example.com'}
                      required
                    />
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--color-text-tertiary))] z-20 pointer-events-none" />
                  </div>
                </motion.div>

                {/* Password */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: authMode === 'register' ? 0.3 : 0.2 }}
                >
                  <label className="block text-sm font-medium text-[rgb(var(--color-text-secondary))] mb-2">
                    Password
                  </label>
                  <div className="relative group">
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-violet-500 to-purple-500 rounded-xl opacity-0 group-hover:opacity-20 blur transition-opacity"
                      animate={{
                        scale: [1, 1.05, 1],
                      }}
                      transition={{ duration: 2, repeat: Infinity, delay: 1.5 }}
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="input-field w-full pl-9 pr-9 relative z-10"
                      placeholder="••••••••"
                      required
                    />
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--color-text-tertiary))] z-20 pointer-events-none" />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-secondary))] transition-colors z-20"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </motion.div>

                {/* Confirm Password */}
                {authMode === 'register' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                    animate={{ opacity: 1, height: "auto", marginBottom: 0 }}
                    exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                    transition={{ duration: 0.4, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <motion.div
                      initial={{ opacity: 0, y: -20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.35 }}
                    >
                      <label className="block text-sm font-medium text-[rgb(var(--color-text-secondary))] mb-2">
                        Confirm Password
                      </label>
                      <div className="relative group">
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-r from-pink-500 to-rose-500 rounded-xl opacity-0 group-hover:opacity-20 blur transition-opacity"
                          animate={{
                            scale: [1, 1.05, 1],
                          }}
                          transition={{ duration: 2, repeat: Infinity, delay: 2 }}
                        />
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={formData.confirmPassword}
                          onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                          className="input-field w-full pl-9 pr-9 relative z-10"
                          placeholder="••••••••"
                          required={authMode === 'register'}
                        />
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--color-text-tertiary))] z-20 pointer-events-none" />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[rgb(var(--color-text-tertiary))] hover:text-[rgb(var(--color-text-secondary))] transition-colors z-20"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}

                {/* Forgot Password */}
                {authMode === 'login' && (
                  <motion.div 
                    className="flex justify-end"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <a
                      href="/forgot-password"
                      onClick={(e) => {
                        e.preventDefault();
                        window.history.pushState({}, '', '/forgot-password');
                        window.dispatchEvent(new PopStateEvent('popstate'));
                      }}
                      className="text-sm text-[rgb(var(--color-primary))] hover:underline"
                    >
                      Forgot password?
                    </a>
                  </motion.div>
                )}

                {/* Spacer for consistent layout */}
                <div className="h-2" />

                {(submitError || submitSuccess) && (
                  <div
                    className={`rounded-xl px-4 py-3 text-sm border ${
                      submitError
                        ? 'bg-red-500/10 text-red-600 border-red-500/20'
                        : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                    }`}
                    role={submitError ? 'alert' : 'status'}
                  >
                    {submitError ?? submitSuccess}
                  </div>
                )}

                {/* Submit Button */}
                <motion.button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 rounded-xl gradient-primary text-white font-bold hover:shadow-primary-glow-hover transition-all duration-200 flex items-center justify-center gap-2 group relative overflow-hidden disabled:opacity-60 disabled:cursor-not-allowed"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: authMode === 'register' ? 0.4 : 0.25 }}
                >
                  {/* Animated shine effect */}
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    animate={{
                      x: ['-100%', '200%']
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "linear"
                    }}
                  />
                  {/* Particle effects on hover */}
                  {[...Array(8)].map((_, i) => (
                    <motion.div
                      key={i}
                      className="absolute w-1 h-1 bg-white rounded-full opacity-0 group-hover:opacity-100"
                      style={{
                        top: `${Math.random() * 100}%`,
                        left: `${Math.random() * 100}%`,
                      }}
                      animate={{
                        y: [0, -30, 0],
                        opacity: [0, 1, 0],
                      }}
                      transition={{
                        duration: 1.5,
                        repeat: Infinity,
                        delay: i * 0.15,
                      }}
                    />
                  ))}
                  <span className="relative z-10">
                    {isSubmitting ? (authMode === 'login' ? 'Signing In...' : 'Creating Account...') : authMode === 'login' ? 'Sign In' : 'Create Account'}
                  </span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform relative z-10" />
                </motion.button>

                {/* Terms */}
                {authMode === 'register' && (
                  <motion.p 
                    className="text-xs text-center text-[rgb(var(--color-text-tertiary))]"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3, delay: 0.45 }}
                  >
                    By creating an account, you agree to our{' '}
                    <a href="#terms" className="text-[rgb(var(--color-primary))] hover:underline">
                      Terms of Service
                    </a>{' '}
                    and{' '}
                    <a href="#privacy" className="text-[rgb(var(--color-primary))] hover:underline">
                      Privacy Policy
                    </a>
                  </motion.p>
                )}
              </motion.div>
            </AnimatePresence>
          </form>

          {/* Social Login */}
          <div className="mt-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[rgb(var(--color-border-light))]"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-[rgb(var(--color-background-primary))] text-[rgb(var(--color-text-tertiary))]">
                  Or continue with
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-6">
              <motion.div className="relative group" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <button
                  type="button"
                  tabIndex={-1}
                  className="w-full py-3 px-4 rounded-xl border border-[rgb(var(--color-border-medium))] group-hover:border-[rgb(var(--color-primary))] transition-all duration-200 font-medium text-[rgb(var(--color-text-secondary))] group-hover:text-[rgb(var(--color-text-primary))] glass"
                >
                  Google
                </button>
                <div className="absolute inset-0 flex items-center justify-center opacity-0 cursor-pointer">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => setSubmitError('Google sign-in was cancelled or failed.')}
                    useOneTap={false}
                    theme="outline"
                    size="large"
                    text="signin_with"
                    shape="rectangular"
                    width={320}
                  />
                </div>
              </motion.div>
              {['Facebook', 'Apple'].map((provider) => (
                <motion.button
                  key={provider}
                  type="button"
                  disabled
                  className="py-3 px-4 rounded-xl border border-[rgb(var(--color-border-medium))] transition-all duration-200 font-medium text-[rgb(var(--color-text-tertiary))] opacity-60 cursor-not-allowed glass"
                >
                  {provider}
                </motion.button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}