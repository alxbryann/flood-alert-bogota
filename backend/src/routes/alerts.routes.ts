import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { CreateAlertDTO, UpdateAlertDTO, ApiResponse, Alert } from '../types';

const router = Router();

const createAlertSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(2000),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  location: z.string().min(2).max(200),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

const updateAlertSchema = createAlertSchema.partial().extend({
  active: z.boolean().optional(),
});

// GET /api/alerts/mine — authenticated user's alerts (before / and /:id)
router.get('/mine', requireAuth, async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('alerts')
      .select('*')
      .eq('created_by', req.user!.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.status(200).json({ data: data as Alert[] });
  } catch (err) {
    console.error('GET /alerts/mine error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/alerts/active — must be registered before /:id to avoid route conflict
router.get('/active', async (req: Request, res: Response) => {
  try {
    const severityOrder = ['critical', 'high', 'medium', 'low'];

    const { data, error } = await supabaseAdmin
      .from('alerts')
      .select('*')
      .eq('active', true)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw error;

    const sorted = (data as Alert[]).sort((a, b) => {
      return severityOrder.indexOf(a.severity) - severityOrder.indexOf(b.severity);
    });

    res.status(200).json({ data: sorted });
  } catch (err) {
    console.error('GET /alerts/active error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/alerts
router.get('/', async (req: Request, res: Response) => {
  try {
    const { severity, active, limit = '50', offset = '0' } = req.query;

    let query = supabaseAdmin.from('alerts').select('*', { count: 'exact' });

    if (severity) {
      query = query.eq('severity', severity as string);
    }
    if (active !== undefined) {
      query = query.eq('active', active === 'true');
    }

    query = query
      .order('created_at', { ascending: false })
      .range(Number(offset), Number(offset) + Number(limit) - 1);

    const { data, error, count } = await query;

    if (error) throw error;

    res.status(200).json({ data: data as Alert[], total: count ?? 0 });
  } catch (err) {
    console.error('GET /alerts error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/alerts/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('alerts')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error || !data) {
      res.status(404).json({ error: 'Alert not found' });
      return;
    }

    res.status(200).json({ data: data as Alert });
  } catch (err) {
    console.error('GET /alerts/:id error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/alerts
router.post('/', requireAuth, validate(createAlertSchema), async (req: Request, res: Response) => {
  try {
    const body: CreateAlertDTO = req.body;

    const { data, error } = await supabaseAdmin
      .from('alerts')
      .insert({ ...body, created_by: req.user!.id })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({ data: data as Alert });
  } catch (err) {
    console.error('POST /alerts error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/alerts/:id
router.put('/:id', requireAuth, validate(updateAlertSchema), async (req: Request, res: Response) => {
  try {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('alerts')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (fetchError || !existing) {
      res.status(404).json({ error: 'Alert not found' });
      return;
    }

    const userMeta = req.user!.user_metadata;
    const isAdmin = userMeta?.role === 'admin';

    if (existing.created_by !== req.user!.id && !isAdmin) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const body: UpdateAlertDTO = req.body;

    const { data, error } = await supabaseAdmin
      .from('alerts')
      .update({ ...body, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    res.status(200).json({ data: data as Alert });
  } catch (err) {
    console.error('PUT /alerts/:id error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/alerts/:id — soft delete
router.delete('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('alerts')
      .select('created_by')
      .eq('id', req.params.id)
      .single();

    if (fetchError || !existing) {
      res.status(404).json({ error: 'Alert not found' });
      return;
    }

    if (existing.created_by !== req.user!.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const { error } = await supabaseAdmin
      .from('alerts')
      .update({ active: false, updated_at: new Date().toISOString() })
      .eq('id', req.params.id);

    if (error) throw error;

    res.status(200).json({ message: 'Alert deactivated' });
  } catch (err) {
    console.error('DELETE /alerts/:id error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
