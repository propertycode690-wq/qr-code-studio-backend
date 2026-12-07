import { authenticateAdmin, getAuthenticatedAdmin } from '../services/authService.js';

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const result = await authenticateAdmin({ email, password });

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function me(req, res, next) {
  try {
    const admin = await getAuthenticatedAdmin(req.user.id);

    return res.status(200).json({
      success: true,
      message: 'Authenticated administrator retrieved.',
      data: { user: admin },
    });
  } catch (error) {
    return next(error);
  }
}
