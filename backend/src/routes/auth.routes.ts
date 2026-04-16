import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { supabaseAnon } from '../config/supabase';
import { requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

function isSupabaseNetworkError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  if (err.message.includes('fetch failed')) return true;
  let c: unknown = (err as { cause?: unknown }).cause;
  for (let i = 0; i < 5 && c; i++) {
    if (c instanceof Error) {
      if (c.message.includes('ENOTFOUND') || c.message.includes('ECONNREFUSED')) return true;
      c = (c as { cause?: unknown }).cause;
    } else {
      break;
    }
  }
  return false;
}

function respondAuthCatch(res: Response, err: unknown, logPrefix: string): void {
  console.error(logPrefix, err);
  if (isSupabaseNetworkError(err)) {
    res.status(503).json({
      error:
        'No se pudo conectar con Supabase. Revisa SUPABASE_URL y las claves en backend/.env (Supabase → Project Settings → API).',
    });
    return;
  }
  res.status(500).json({ error: 'Internal server error' });
}

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  full_name: z.string().min(2),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

const refreshSchema = z.object({
  refresh_token: z.string(),
});

// POST /api/auth/register
router.post('/register', validate(registerSchema), async (req: Request, res: Response) => {
  try {
    const { email, password, full_name } = req.body;

    const { data, error } = await supabaseAnon.auth.signUp({
      email,
      password,
      options: {
        data: { full_name },
        emailRedirectTo: `${process.env.FRONTEND_URL}/auth/callback`,
      },
    });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    if (data.session) {
      res.status(201).json({
        message: 'User registered.',
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        user: {
          id: data.user!.id,
          email: data.user!.email,
          full_name: data.user!.user_metadata?.full_name,
        },
      });
      return;
    }

    res.status(201).json({
      message: 'User registered. Check your email to confirm.',
      user: { id: data.user?.id, email: data.user?.email },
    });
  } catch (err) {
    respondAuthCatch(res, err, 'POST /auth/register error:');
  }
});

// POST /api/auth/login
router.post('/login', validate(loginSchema), async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const { data, error } = await supabaseAnon.auth.signInWithPassword({ email, password });

    if (error || !data.session) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    res.status(200).json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      user: {
        id: data.user.id,
        email: data.user.email,
        full_name: data.user.user_metadata?.full_name,
      },
    });
  } catch (err) {
    respondAuthCatch(res, err, 'POST /auth/login error:');
  }
});

// POST /api/auth/logout
router.post('/logout', requireAuth, async (req: Request, res: Response) => {
  try {
    const { error } = await supabaseAnon.auth.signOut();

    if (error) throw error;

    res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    respondAuthCatch(res, err, 'POST /auth/logout error:');
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req: Request, res: Response) => {
  res.status(200).json({ user: req.user });
});

// POST /api/auth/refresh
router.post('/refresh', validate(refreshSchema), async (req: Request, res: Response) => {
  try {
    const { refresh_token } = req.body;

    const { data, error } = await supabaseAnon.auth.refreshSession({ refresh_token });

    if (error || !data.session) {
      res.status(401).json({ error: 'Invalid or expired refresh token' });
      return;
    }

    res.status(200).json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
  } catch (err) {
    respondAuthCatch(res, err, 'POST /auth/refresh error:');
  }
});

export default router;
