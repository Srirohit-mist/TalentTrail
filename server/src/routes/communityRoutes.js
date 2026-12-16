import express from 'express';
import { ShowcasePost } from '../models/Catalog.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', optionalAuth, async (req, res) => {
  try {
    const { category = 'All', search = '' } = req.query;
    const filter = {};
    if (category && category !== 'All') filter.category = category;
    if (search) {
      const rx = new RegExp(String(search), 'i');
      filter.$or = [{ title: rx }, { summary: rx }, { authorName: rx }, { techStack: rx }];
    }
    const posts = await ShowcasePost.find(filter)
      .sort({ featured: -1, upvotesCount: -1, createdAt: -1 })
      .limit(40)
      .lean();

    const uid = req.user?._id?.toString();
    const mapped = posts.map((p) => ({
      ...p,
      hasUpvoted: uid ? (p.upvotedBy || []).some((id) => id.toString() === uid) : false,
    }));
    res.json({ posts: mapped });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const { title, category = 'AI Build', summary, techStack = [], repoUrl = '', demoUrl = '' } = req.body;
    if (!title?.trim() || !summary?.trim()) {
      return res.status(400).json({ error: 'Title and project summary are required.' });
    }
    const post = await ShowcasePost.create({
      userId: req.user._id,
      authorName: req.user.name,
      authorCollege: req.user.college || `${req.user.city || 'India'} Institute`,
      authorCity: req.user.city || 'Bengaluru',
      authorRole: req.user.preferences?.targetRole || 'Tech Student',
      title: title.trim(),
      category,
      summary: summary.trim(),
      techStack: Array.isArray(techStack)
        ? techStack
        : String(techStack)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      repoUrl,
      demoUrl,
      upvotesCount: 1,
      upvotedBy: [req.user._id],
    });
    res.status(201).json({ post: { ...post.toObject(), hasUpvoted: true } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/upvote', requireAuth, async (req, res) => {
  try {
    const post = await ShowcasePost.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Showcase post not found.' });
    const uid = req.user._id.toString();
    const idx = post.upvotedBy.findIndex((id) => id.toString() === uid);
    let hasUpvoted = false;
    if (idx >= 0) {
      post.upvotedBy.splice(idx, 1);
      post.upvotesCount = Math.max(0, (post.upvotesCount || 1) - 1);
    } else {
      post.upvotedBy.push(req.user._id);
      post.upvotesCount = (post.upvotesCount || 0) + 1;
      hasUpvoted = true;
    }
    await post.save();
    res.json({ postId: post._id, upvotesCount: post.upvotesCount, hasUpvoted });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/comment', requireAuth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'Comment text is required.' });
    const post = await ShowcasePost.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Showcase post not found.' });
    post.comments.push({
      authorName: req.user.name,
      text: text.trim(),
      createdAt: new Date(),
    });
    await post.save();
    res.status(201).json({ comments: post.comments });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
