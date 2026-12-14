import { ROLES } from '../config/constants.js';
import { signToken } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export async function register(req, res) {
  const { name, email, password, preferredLanguage, phone, smsOptIn } = req.body;
  const existing = await User.exists({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  // Public registration always creates citizens. Admin accounts are provisioned separately.
  const user = await User.create({
    name,
    email,
    password,
    preferredLanguage,
    phone: phone ?? undefined,
    smsOptIn: Boolean(phone && smsOptIn),
    role: ROLES.CITIZEN,
  });
  res.status(201).json({ token: signToken(user), user: user.toPublicJSON() });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email and wrong password, so accounts cannot be enumerated.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Incorrect email or password');
  }
  res.json({ token: signToken(user), user: user.toPublicJSON() });
}

export async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.notFound('User not found');
  res.json({ user: user.toPublicJSON() });
}

/** Language, mobile number and SMS opt-in. Removing the number also turns text messages off. */
export async function updatePreferences(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.notFound('User not found');
  const { preferredLanguage, phone, smsOptIn } = req.body;

  if (preferredLanguage !== undefined) user.preferredLanguage = preferredLanguage;
  if (phone !== undefined) user.phone = phone ?? undefined;
  if (smsOptIn !== undefined) user.smsOptIn = smsOptIn;
  if (!user.phone) {
    if (smsOptIn === true) throw ApiError.badRequest('Add a mobile number to receive text messages');
    user.smsOptIn = false;
  }

  await user.save();
  res.json({ user: user.toPublicJSON() });
}
