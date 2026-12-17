import { Router } from 'express';
import pool from '../db.js';

const router = Router();

// CRM Leads
router.get('/leads', async (req, res) => {
  try {
    const { status } = req.query;
    const params = [];
    let where = '';
    if (status && status !== 'all') {
      params.push(status);
      where = 'WHERE status = $1';
    }
    const { rows } = await pool.query(
      `SELECT * FROM crm_leads ${where} ORDER BY created_at DESC`,
      params
    );
    res.json({ leads: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load leads' });
  }
});

router.patch('/leads/:id', async (req, res) => {
  try {
    const { status, notes } = req.body || {};
    const { rows } = await pool.query(
      `UPDATE crm_leads
       SET status = COALESCE($1, status),
           notes = COALESCE($2, notes),
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [status || null, notes !== undefined ? notes : null, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Lead not found' });
    res.json({ lead: rows[0] });
  } catch {
    res.status(500).json({ error: 'Failed to update lead' });
  }
});

router.delete('/leads/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM crm_leads WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete lead' });
  }
});

// Newsletter Subscribers
router.get('/subscribers', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM newsletter_subscribers ORDER BY created_at DESC'
    );
    res.json({ subscribers: rows });
  } catch {
    res.status(500).json({ error: 'Failed to fetch subscribers' });
  }
});

router.delete('/subscribers/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM newsletter_subscribers WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to remove subscriber' });
  }
});

// Comment Moderation
router.get('/comments', async (req, res) => {
  try {
    const { status } = req.query;
    const params = [];
    let where = '';
    if (status && status !== 'all') {
      params.push(status);
      where = 'WHERE c.status = $1';
    }
    const { rows } = await pool.query(
      `SELECT c.*, p.title AS post_title, p.slug AS post_slug
       FROM comments c
       JOIN posts p ON p.id = c.post_id
       ${where}
       ORDER BY c.created_at DESC`,
      params
    );
    res.json({ comments: rows });
  } catch (err) {
    console.error('Admin comments error:', err);
    res.status(500).json({ error: 'Failed to load comments' });
  }
});

router.patch('/comments/:id', async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['pending', 'approved', 'spam'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const { rows } = await pool.query(
      'UPDATE comments SET status = $1 WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    res.json({ comment: rows[0] });
  } catch {
    res.status(500).json({ error: 'Failed to update comment' });
  }
});

router.delete('/comments/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM comments WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

export default router;
