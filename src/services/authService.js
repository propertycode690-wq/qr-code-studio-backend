import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { findUserByEmail, findUserById } from '../models/userModel.js';

function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export async function authenticateAdmin({ email, password }) {
  if (!env.jwt.secret) {
    throw createHttpError('JWT configuration is missing on the server.', 500);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await findUserByEmail(normalizedEmail);

  if (!user) {
    throw createHttpError('Invalid email or password.', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    throw createHttpError('Invalid email or password.', 401);
  }

  const token = jwt.sign(
    { id: user.id, email: user.email },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  };
}

export async function getAuthenticatedAdmin(userId) {
  const user = await findUserById(userId);
  if (!user) {
    throw createHttpError('Administrator account not found.', 401);
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    created_at: user.created_at,
  };
}
