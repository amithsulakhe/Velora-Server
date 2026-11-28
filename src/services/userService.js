import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';
import { isObjectId } from '../utils/ids.js';
import { presentAddress } from './presenters.js';

export async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('Please log in before I can access your account.', 401, 'AUTH_REQUIRED');
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    addresses: user.addresses.map(presentAddress),
  };
}

export function defaultAddress(user) {
  if (!user?.addresses?.length) return null;
  return user.addresses.find((address) => address.isDefault) || user.addresses[0];
}

export async function getAddress(userId, addressId) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('Please log in before I can access your account.', 401, 'AUTH_REQUIRED');
  if (!addressId) {
    const address = defaultAddress(user);
    if (!address) throw new AppError('Add a delivery address before checkout.', 400, 'ADDRESS_REQUIRED');
    return address;
  }
  if (!isObjectId(String(addressId))) {
    throw new AppError('I could not find that address.', 404, 'ADDRESS_NOT_FOUND');
  }
  const address = user.addresses.id(addressId);
  if (!address) throw new AppError('I could not find that address.', 404, 'ADDRESS_NOT_FOUND');
  return address;
}

export async function updateProfile(userId, { name, phone }) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('Please log in before I can access your account.', 401, 'AUTH_REQUIRED');
  if (name) user.name = name.trim();
  if (phone != null) user.phone = String(phone).trim();
  await user.save();
  return getProfile(userId);
}

export async function addAddress(userId, input) {
  const required = ['name', 'phone', 'line1', 'city', 'state', 'pincode'];
  for (const field of required) {
    if (!input?.[field] || !String(input[field]).trim()) {
      throw new AppError(`Address ${field} is required.`, 400, 'ADDRESS_INVALID');
    }
  }
  if (!/^\d{6}$/.test(String(input.pincode))) {
    throw new AppError('Enter a 6-digit pincode.', 400, 'PINCODE_REQUIRED');
  }
  const user = await User.findById(userId);
  if (!user) throw new AppError('Please log in before I can access your account.', 401, 'AUTH_REQUIRED');
  const isFirst = user.addresses.length === 0;
  if (input.isDefault || isFirst) {
    user.addresses.forEach((address) => { address.isDefault = false; });
  }
  user.addresses.push({
    name: input.name.trim(),
    phone: String(input.phone).trim(),
    line1: input.line1.trim(),
    line2: (input.line2 || '').trim(),
    city: input.city.trim(),
    state: input.state.trim(),
    pincode: String(input.pincode).trim(),
    isDefault: Boolean(input.isDefault || isFirst),
  });
  await user.save();
  return getProfile(userId);
}

export async function removeAddress(userId, addressId) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('Please log in before I can access your account.', 401, 'AUTH_REQUIRED');
  const address = user.addresses.id(addressId);
  if (!address) throw new AppError('I could not find that address.', 404, 'ADDRESS_NOT_FOUND');
  const wasDefault = address.isDefault;
  address.deleteOne();
  if (wasDefault && user.addresses[0]) user.addresses[0].isDefault = true;
  await user.save();
  return getProfile(userId);
}
