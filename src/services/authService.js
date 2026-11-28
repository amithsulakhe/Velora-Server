import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';

function sign(user) {
  return jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone || '',
  };
}

export async function register({ name, email, password }) {
  if (!name?.trim() || !email?.trim() || !password) {
    throw new AppError('Name, email, and password are required.', 400, 'INVALID_INPUT');
  }
  if (password.length < 8) {
    throw new AppError('Use a password with at least 8 characters.', 400, 'WEAK_PASSWORD');
  }
  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) throw new AppError('An account with that email already exists.', 409, 'EMAIL_TAKEN');
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    passwordHash,
  });
  return { token: sign(user), user: publicUser(user) };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email: String(email || '').toLowerCase().trim() });
  if (!user) throw new AppError('Email or password is incorrect.', 401, 'INVALID_CREDENTIALS');
  const match = await bcrypt.compare(String(password || ''), user.passwordHash);
  if (!match) throw new AppError('Email or password is incorrect.', 401, 'INVALID_CREDENTIALS');
  return { token: sign(user), user: publicUser(user) };
}

export function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}
