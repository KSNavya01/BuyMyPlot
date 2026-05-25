import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcryptjs from 'bcryptjs';
import nodemailer from 'nodemailer';

const router = Router();

const SECRET_KEY = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const RESET_TOKEN_TTL = 30 * 60 * 1000;

interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  userType: 'seller' | 'buyer';
}

interface ResetToken {
  email: string;
  expiresAt: number;
}

let users: User[] = [];
const resetTokens: Record<string, ResetToken> = {};

const getTransporter = () => {
  if (
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  ) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  return nodemailer.createTransport({
    jsonTransport: true,
  });
};

const sendPasswordResetEmail = async (email: string, resetLink: string) => {
  const transporter = getTransporter();
  const from = process.env.EMAIL_FROM || 'no-reply@bymyplot.com';
  const mailOptions = {
    from,
    to: email,
    subject: 'ByMyPlot Password Reset',
    text: `Use this link to reset your password: ${resetLink}`,
    html: `<p>Use this link to reset your password:</p><p><a href="${resetLink}">${resetLink}</a></p>`,
  };

  const result = await transporter.sendMail(mailOptions);
  if ('message' in result || 'accepted' in result) {
    console.log('Password reset email transport result:', result);
  }
};

router.post('/signup', async (req: Request, res: Response) => {
  try {
    const { email, password, name, userType } = req.body;

    if (!email || !password || !name || !userType) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const hashedPassword = await bcryptjs.hash(password, 10);
    const newUser: User = {
      id: String(Date.now()),
      email: email.toLowerCase(),
      password: hashedPassword,
      name,
      userType,
    };

    users.push(newUser);

    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, userType: newUser.userType },
      SECRET_KEY,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: { id: newUser.id, email: newUser.email, name: newUser.name, userType: newUser.userType },
    });
  } catch (error) {
    res.status(500).json({ message: 'Error creating user', error });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isPasswordValid = await bcryptjs.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, userType: user.userType },
      SECRET_KEY,
      { expiresIn: '30d' }
    );

    res.status(200).json({
      message: 'Login successful',
      token,
      user: { id: user.id, email: user.email, name: user.name, userType: user.userType },
    });
  } catch (error) {
    res.status(500).json({ message: 'Error logging in', error });
  }
});

router.post('/forgot-password', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(404).json({ message: 'No account found with that email' });
    }

    const token = `reset-${Date.now()}-${Math.random().toString(36).substr(2, 8)}`;
  const frontendUrl = process.env.FRONTEND_URL || req.headers.origin || `${req.protocol}://${req.get('host')}`;
  const resetLink = `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
    resetTokens[token] = {
      email: user.email,
      expiresAt: Date.now() + RESET_TOKEN_TTL,
    };

    try {
      await sendPasswordResetEmail(user.email, resetLink);
      return res.status(200).json({ message: 'Password reset link sent to your email.', resetLink });
    } catch (mailError) {
      console.warn('Unable to send reset email. Reset link:', resetLink, mailError);
      return res.status(200).json({
        message: 'Password reset link generated. Unable to send email because SMTP is not configured. Use the reset link below or check server logs.',
        resetLink,
      });
    }
  } catch (error) {
    res.status(500).json({ message: 'Error sending reset link', error });
  }
});

// Accept explicit send request from clients that manage users locally
router.post('/send-reset', async (req: Request, res: Response) => {
  try {
    const { email, resetLink } = req.body;
    if (!email || !resetLink) {
      return res.status(400).json({ message: 'email and resetLink are required' });
    }

    try {
      await sendPasswordResetEmail(email, resetLink);
      return res.status(200).json({ message: 'Password reset link sent to email.' });
    } catch (err) {
      console.warn('send-reset: unable to send email, returning link in response', err);
      return res.status(200).json({
        message: 'Unable to send email (SMTP may not be configured). Provided reset link in response.',
        resetLink,
      });
    }
  } catch (error) {
    return res.status(500).json({ message: 'Error sending reset email', error });
  }
});

router.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({ message: 'Token and new password are required' });
    }

    const stored = resetTokens[token];
    if (!stored || stored.expiresAt < Date.now()) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired' });
    }

    const user = users.find(u => u.email.toLowerCase() === stored.email.toLowerCase());
    if (!user) {
      return res.status(404).json({ message: 'Account not found for this reset link' });
    }

    user.password = await bcryptjs.hash(password, 10);
    delete resetTokens[token];

    res.status(200).json({ message: 'Password has been reset successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error resetting password', error });
  }
});

export default router;
