import { supabase, supabaseKey, supabaseUrl } from './supabase.js';

const authListeners = new Set();
let authState = {
  session: null,
  user: null,
  profile: null,
  loading: true,
};
let authInitialized = false;
let recoveryMode = false;
let authUI;
let googleEnabled = null;

const ROLE_LABELS = {
  user: 'Usuario',
  admin: 'Administrador',
  super_admin: 'Superadministrador',
};

export function getAuthState() {
  return authState;
}

export function getRoleLabel(role) {
  return ROLE_LABELS[role] || 'Usuario';
}

export function onAuthChange(listener) {
  authListeners.add(listener);
  listener(authState);
  return () => authListeners.delete(listener);
}

function emitAuthChange() {
  authListeners.forEach((listener) => listener(authState));
}

function siteUrl() {
  return `${window.location.origin}${window.location.pathname}`;
}

function fallbackProfile(user) {
  return {
    id: user.id,
    email: user.email || '',
    display_name:
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      (user.email ? user.email.split('@')[0] : ''),
    role: 'user',
    ranking_visible: false,
  };
}

async function loadProfile(user) {
  if (!supabase || !user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, display_name, role, ranking_visible')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    console.error('No se pudo leer el perfil:', error);
    return fallbackProfile(user);
  }

  return data || fallbackProfile(user);
}

export async function refreshAuthState() {
  if (!supabase) {
    authState = { session: null, user: null, profile: null, loading: false };
    emitAuthChange();
    return;
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const user = session?.user || null;
  const profile = user ? await loadProfile(user) : null;

  authState = { session, user, profile, loading: false };
  emitAuthChange();
}

function translateAuthError(message = '') {
  const text = String(message);
  if (/invalid login credentials/i.test(text)) return 'Correo o contraseña incorrectos.';
  if (/email not confirmed/i.test(text)) return 'Confirma tu correo antes de iniciar sesión.';
  if (/user already registered/i.test(text)) return 'Ya existe una cuenta con ese correo.';
  if (/password should be at least/i.test(text)) return 'La contraseña es demasiado corta.';
  if (/rate limit/i.test(text)) return 'Demasiados intentos. Espera unos minutos.';
  if (/provider is not enabled/i.test(text)) return 'El inicio de sesión con Google no está configurado todavía.';
  return text || 'No se pudo completar la operación.';
}

function setStatus(element, message, state = 'info') {
  if (!element) return;
  element.textContent = message;
  element.dataset.state = state;
}

function setupAuthDialog() {
  const dialog = document.getElementById('auth-dialog');
  if (!dialog) return;

  const title = document.getElementById('auth-dialog-title');
  const closeButton = document.getElementById('auth-close');
  const guest = document.getElementById('auth-guest');
  const userPanel = document.getElementById('auth-user');
  const resetPanel = document.getElementById('auth-reset');
  const status = document.getElementById('auth-status');
  const profileStatus = document.getElementById('profile-status');
  const resetStatus = document.getElementById('reset-status');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const resetForm = document.getElementById('reset-password-form');
  const profileForm = document.getElementById('profile-form');
  const googleButton = document.getElementById('google-auth');
  const forgotButton = document.getElementById('forgot-password');
  const logoutButton = document.getElementById('logout-button');
  const loginTab = document.querySelector('[data-auth-tab="login"]');
  const registerTab = document.querySelector('[data-auth-tab="register"]');
  const loginPanel = document.getElementById('login-form');
  const registerPanel = document.getElementById('register-form');
  const userEmail = document.getElementById('auth-user-email');
  const userRole = document.getElementById('auth-user-role');
  const displayName = document.getElementById('profile-display-name');
  const rankingVisible = document.getElementById('profile-ranking-visible');
  const adminLink = document.getElementById('auth-admin-link');
  const googleNote = document.getElementById('auth-google-note');

  authUI = {
    dialog,
    title,
    guest,
    userPanel,
    resetPanel,
    status,
    profileStatus,
    resetStatus,
    loginForm,
    registerForm,
    resetForm,
    profileForm,
    adminLink,
    googleNote,
    loginTab,
    registerTab,
    loginPanel,
    registerPanel,
  };

  const setAuthTab = (tab) => {
    const isRegister = tab === 'register';
    if (loginTab) loginTab.setAttribute('aria-selected', String(!isRegister));
    if (registerTab) registerTab.setAttribute('aria-selected', String(isRegister));
    if (loginPanel) loginPanel.hidden = isRegister;
    if (registerPanel) registerPanel.hidden = !isRegister;
    if (title) title.textContent = isRegister ? 'Crea tu cuenta' : 'Accede a tu cuenta';
    setStatus(status, '');
  };

  const showGuest = (tab = 'login') => {
    if (guest) guest.hidden = false;
    if (userPanel) userPanel.hidden = true;
    if (resetPanel) resetPanel.hidden = true;
    setAuthTab(tab);
  };

  const showUser = () => {
    if (guest) guest.hidden = true;
    if (userPanel) userPanel.hidden = false;
    if (resetPanel) resetPanel.hidden = true;
    if (title) title.textContent = 'Mi cuenta';
    if (userEmail) userEmail.textContent = authState.profile?.email || authState.user?.email || '';
    if (userRole) userRole.textContent = getRoleLabel(authState.profile?.role);
    if (displayName) displayName.value = authState.profile?.display_name || '';
    if (rankingVisible) rankingVisible.checked = Boolean(authState.profile?.ranking_visible);
    if (adminLink) adminLink.hidden = !['admin', 'super_admin'].includes(authState.profile?.role);
    setStatus(profileStatus, '');
  };

  const showReset = () => {
    if (guest) guest.hidden = true;
    if (userPanel) userPanel.hidden = true;
    if (resetPanel) resetPanel.hidden = false;
    if (title) title.textContent = 'Cambia tu contraseña';
    setStatus(resetStatus, '');
  };

  const closeAuthDialog = () => {
    if (dialog.open) dialog.close();
  };

  const openAuthDialog = (tab = 'login') => {
    if (!dialog.open) dialog.showModal();
    if (authState.user) showUser();
    else showGuest(tab);
  };

  document.querySelectorAll('[data-auth-open]').forEach((button) => {
    button.addEventListener('click', () => {
      const mobileMenu = document.getElementById('mobile-menu');
      const mobileToggle = document.getElementById('mobile-menu-toggle');
      if (mobileMenu && !mobileMenu.hidden) mobileToggle?.click();
      openAuthDialog(button.dataset.authMode || 'login');
    });
  });

  loginTab?.addEventListener('click', () => setAuthTab('login'));
  registerTab?.addEventListener('click', () => setAuthTab('register'));
  closeButton?.addEventListener('click', closeAuthDialog);

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeAuthDialog();
  });

  loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!supabase) return;

    const email = (document.getElementById('login-email')?.value || '').trim().toLowerCase();
    const password = document.getElementById('login-password')?.value || '';

    setStatus(status, 'Entrando…');

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setStatus(status, translateAuthError(error.message), 'error');
      return;
    }

    loginForm.reset();
    closeAuthDialog();
  });

  registerForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!supabase) return;

    const name = (document.getElementById('register-name')?.value || '').trim();
    const email = (document.getElementById('register-email')?.value || '').trim().toLowerCase();
    const password = document.getElementById('register-password')?.value || '';
    const confirm = document.getElementById('register-password-confirm')?.value || '';
    const consent = document.getElementById('register-consent')?.checked;

    if (name.length < 2) {
      setStatus(status, 'Escribe tu nombre completo.', 'error');
      return;
    }
    if (password.length < 8) {
      setStatus(status, 'La contraseña debe tener al menos 8 caracteres.', 'error');
      return;
    }
    if (password !== confirm) {
      setStatus(status, 'Las contraseñas no coinciden.', 'error');
      return;
    }
    if (!consent) {
      setStatus(status, 'Debes aceptar el uso de tus datos para crear la cuenta.', 'error');
      return;
    }

    setStatus(status, 'Creando tu cuenta…');

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: siteUrl(),
      },
    });

    if (error) {
      setStatus(status, translateAuthError(error.message), 'error');
      return;
    }

    if (data.session) {
      registerForm.reset();
      closeAuthDialog();
      return;
    }

    registerForm.reset();
    setStatus(
      status,
      'Te enviamos un correo de verificación. Revisa tu bandeja y confirma tu cuenta para entrar.',
      'success'
    );
  });

  googleButton?.addEventListener('click', async () => {
    if (!supabase) {
      setStatus(status, 'El inicio de sesión no está configurado. Falta conectar Supabase.', 'error');
      return;
    }

    if (googleEnabled === false) {
      setStatus(status, 'Google aún no está configurado. Falta habilitar el proveedor en Supabase.', 'error');
      return;
    }

    setStatus(status, 'Abriendo Google…');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: siteUrl() },
    });

    if (error) {
      setStatus(status, translateAuthError(error.message), 'error');
    }
  });

  forgotButton?.addEventListener('click', async () => {
    if (!supabase) return;

    const email = (document.getElementById('login-email')?.value || '').trim().toLowerCase();
    if (!email) {
      setStatus(status, 'Escribe tu correo para enviarte el enlace de recuperación.', 'error');
      return;
    }

    setStatus(status, 'Enviando enlace…');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: siteUrl(),
    });

    if (error) {
      setStatus(status, translateAuthError(error.message), 'error');
      return;
    }

    setStatus(status, 'Si el correo está registrado, recibirás un enlace para cambiar tu contraseña.', 'success');
  });

  resetForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!supabase) return;

    const password = document.getElementById('reset-password')?.value || '';
    const confirm = document.getElementById('reset-password-confirm')?.value || '';

    if (password.length < 8) {
      setStatus(resetStatus, 'La contraseña debe tener al menos 8 caracteres.', 'error');
      return;
    }
    if (password !== confirm) {
      setStatus(resetStatus, 'Las contraseñas no coinciden.', 'error');
      return;
    }

    setStatus(resetStatus, 'Guardando contraseña…');
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setStatus(resetStatus, translateAuthError(error.message), 'error');
      return;
    }

    resetForm.reset();
    recoveryMode = false;
    closeAuthDialog();
  });

  profileForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!supabase || !authState.user) return;

    const name = (displayName?.value || '').trim();
    if (name.length < 2) {
      setStatus(profileStatus, 'El nombre debe tener al menos 2 caracteres.', 'error');
      return;
    }

    setStatus(profileStatus, 'Guardando…');
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: name,
        ranking_visible: Boolean(rankingVisible?.checked),
      })
      .eq('id', authState.user.id);

    if (error) {
      setStatus(profileStatus, 'No se pudo guardar el perfil. Inténtalo de nuevo.', 'error');
      return;
    }

    await refreshAuthState();
    setStatus(profileStatus, 'Perfil actualizado.', 'success');
  });

  adminLink?.addEventListener('click', () => closeAuthDialog());

  logoutButton?.addEventListener('click', async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    closeAuthDialog();
  });

  if (recoveryMode) showReset();

  window.OTACE_AUTH = {
    open: openAuthDialog,
    close: closeAuthDialog,
    showReset,
  };
  if (recoveryMode) openAuthDialog();
}

async function loadGoogleAvailability() {
  if (!supabase || !supabaseUrl || !supabaseKey) {
    googleEnabled = false;
    if (authUI?.googleNote) {
      authUI.googleNote.textContent = 'El inicio de sesión no está configurado. Falta conectar Supabase.';
    }
    return;
  }

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseKey },
    });
    const data = await response.json();
    googleEnabled = Boolean(data?.external?.google);
    if (authUI?.googleNote) {
      authUI.googleNote.textContent = googleEnabled
        ? ''
        : 'Google aún no está configurado. Falta habilitar el proveedor en Supabase.';
    }
  } catch (error) {
    console.error('No se pudo consultar la configuración de Auth:', error);
    googleEnabled = null;
  }
}

export async function initAuthUI() {
  if (authInitialized) return;
  authInitialized = true;

  setupAuthDialog();
  loadGoogleAvailability();

  if (supabase) {
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        recoveryMode = true;
        if (!authUI?.dialog?.open) authUI?.dialog?.showModal();
        authUI?.guest && (authUI.guest.hidden = true);
        if (authUI?.userPanel) authUI.userPanel.hidden = true;
        if (authUI?.resetPanel) authUI.resetPanel.hidden = false;
        if (authUI?.title) authUI.title.textContent = 'Cambia tu contraseña';
        setStatus(authUI?.resetStatus, '');
        return;
      }

      window.setTimeout(() => refreshAuthState(), 0);
    });
  }

  await refreshAuthState();
  applyAuthUI();
  onAuthChange(applyAuthUI);
}

function applyAuthUI() {
  const loggedIn = Boolean(authState.user);
  const isAdmin = authState.profile?.role === 'admin' || authState.profile?.role === 'super_admin';

  document.querySelectorAll('[data-auth-only]').forEach((element) => {
    element.hidden = !loggedIn;
  });

  document.querySelectorAll('[data-guest-only]').forEach((element) => {
    element.hidden = loggedIn;
  });

  document.querySelectorAll('[data-admin-only]').forEach((element) => {
    element.hidden = !isAdmin;
  });

  document.querySelectorAll('[data-admin-gate]').forEach((element) => {
    element.hidden = isAdmin;
  });

  document.querySelectorAll('[data-auth-label]').forEach((element) => {
    element.textContent = loggedIn ? 'Mi cuenta' : 'Entrar';
  });

  if (!authUI?.dialog) return;

  if (authState.loading) return;
  if (recoveryMode) return;

  if (authUI.dialog.open) {
    if (loggedIn) {
      authUI.guest.hidden = true;
      authUI.userPanel.hidden = false;
      authUI.resetPanel.hidden = true;
      authUI.title.textContent = 'Mi cuenta';
      document.getElementById('auth-user-email').textContent = authState.profile?.email || authState.user?.email || '';
      document.getElementById('auth-user-role').textContent = getRoleLabel(authState.profile?.role);
      document.getElementById('profile-display-name').value = authState.profile?.display_name || '';
      document.getElementById('profile-ranking-visible').checked = Boolean(authState.profile?.ranking_visible);
      const adminLink = document.getElementById('auth-admin-link');
      if (adminLink) adminLink.hidden = !['admin', 'super_admin'].includes(authState.profile?.role);
    } else {
      authUI.guest.hidden = false;
      authUI.userPanel.hidden = true;
      authUI.resetPanel.hidden = true;
      authUI.title.textContent = 'Accede a tu cuenta';
    }
  }
}
