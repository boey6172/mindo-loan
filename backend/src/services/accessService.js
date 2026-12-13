import bcrypt from 'bcrypt';
import { loadAccount } from '../access/account.js';
import { MODULE_KEYS, MODULES, unknownModuleKeys } from '../access/modules.js';
import { httpError } from '../http.js';
import { getModels } from '../models/index.js';

function presentRole(role, areas) {
  return {
    id: role.id,
    name: role.name,
    system: Boolean(role.isSystem),
    areas: role.isSystem ? [...MODULE_KEYS] : areas,
  };
}

function roleAreas(role) {
  return role.isSystem ? [...MODULE_KEYS] : (role.RoleModules || []).map((row) => row.moduleKey);
}

export function listModules() {
  return MODULES;
}

export async function listRoles() {
  const { Role, RoleModule, User } = getModels();
  const roles = await Role.findAll({
    include: [{ model: RoleModule }],
    order: [['name', 'ASC']],
  });
  const users = await User.findAll({ attributes: ['id', 'roleId'] });
  return roles.map((role) => ({
    ...presentRole(role, roleAreas(role)),
    userCount: users.filter((user) => user.roleId === role.id).length,
  }));
}

function readName(value) {
  const name = String(value || '').trim();
  if (!name || name.length > 80) throw httpError(400, 'Role name must be 1 to 80 characters.');
  return name;
}

function readAreas(value) {
  if (!Array.isArray(value)) throw httpError(400, 'Choose the areas for this role.');
  const areas = [...new Set(value.map((key) => String(key)))];
  const unknown = unknownModuleKeys(areas);
  if (unknown.length) throw httpError(400, 'Choose an area from the list.');
  return areas;
}

async function replaceAreas(role, areas) {
  const { RoleModule } = getModels();
  await RoleModule.destroy({ where: { roleId: role.id } });
  if (areas.length) {
    await RoleModule.bulkCreate(areas.map((moduleKey) => ({ roleId: role.id, moduleKey })));
  }
}

export async function createRole(input) {
  const { Role } = getModels();
  const name = readName(input.name);
  const areas = readAreas(input.areas);
  const taken = await Role.findOne({ where: { name } });
  if (taken) throw httpError(400, 'That role name is already used.');
  const role = await Role.create({ name, isSystem: false, code: null });
  await replaceAreas(role, areas);
  return { id: role.id, name: role.name, system: false, areas, userCount: 0 };
}

export async function updateRole(actorId, roleId, input) {
  const { Role, RoleModule } = getModels();
  const account = await loadAccount(actorId);
  const role = await Role.findByPk(roleId, { include: [{ model: RoleModule }] });
  if (!role) throw httpError(404, 'Role not found.');
  const areas = readAreas(input.areas);
  if (role.isSystem) {
    const missing = MODULE_KEYS.filter((key) => !areas.includes(key));
    if (readName(input.name) !== role.name || missing.length) {
      throw httpError(400, 'The Admin role keeps every area.');
    }
    return { id: role.id, name: role.name, system: true, areas: [...MODULE_KEYS], userCount: undefined };
  }
  if (account?.role?.id === role.id && !areas.includes('users')) {
    throw httpError(400, 'You cannot remove your own access to users.');
  }
  const name = readName(input.name);
  const taken = await Role.findOne({ where: { name } });
  if (taken && taken.id !== role.id) throw httpError(400, 'That role name is already used.');
  role.name = name;
  await role.save();
  await replaceAreas(role, areas);
  const users = await getModels().User.count({ where: { roleId: role.id } });
  return { id: role.id, name: role.name, system: false, areas, userCount: users };
}

function readPerson(input) {
  const fullName = String(input.fullName || '').trim();
  if (!fullName || fullName.length > 120) throw httpError(400, 'Name must be 1 to 120 characters.');
  const phone = String(input.phone || '').trim();
  if (phone.length > 40) throw httpError(400, 'Contact number must be 40 characters or fewer.');
  return { fullName, phone: phone || null };
}

function presentUserRow(user, role) {
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    phone: user.phone || '',
    roleId: role.id,
    roleName: role.name,
  };
}

function readUsername(value) {
  const username = String(value || '').trim().toLowerCase();
  if (!/^[a-z0-9_]{3,32}$/.test(username)) {
    throw httpError(400, 'Username must be 3–32 characters and use letters, numbers, or underscores.');
  }
  return username;
}

async function requireRole(roleId) {
  const { Role } = getModels();
  const role = await Role.findByPk(roleId);
  if (!role) throw httpError(400, 'Choose a role.');
  return role;
}

export async function listUsers() {
  const { User, Role } = getModels();
  const users = await User.findAll({ include: [{ model: Role }], order: [['username', 'ASC']] });
  return users.map((user) => ({
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    phone: user.phone || '',
    roleId: user.roleId,
    roleName: user.Role?.name || '',
  }));
}

export async function createUser(input) {
  const { User } = getModels();
  const username = readUsername(input.username);
  const password = String(input.password || '');
  if (password.length < 10) throw httpError(400, 'Password must be at least 10 characters.');
  const role = await requireRole(input.roleId);
  const existing = await User.findOne({ where: { username } });
  if (existing) throw httpError(400, 'That username is already taken.');
  const person = readPerson(input);
  const user = await User.create({
    username,
    passwordHash: await bcrypt.hash(password, 12),
    fullName: person.fullName,
    phone: person.phone,
    roleId: role.id,
    theme: null,
  });
  return presentUserRow(user, role);
}

export async function updateUser(actorId, userId, input) {
  const { User } = getModels();
  const user = await User.findByPk(userId);
  if (!user) throw httpError(404, 'User not found.');
  const role = await requireRole(input.roleId);
  if (Number(actorId) === Number(user.id) && role.id !== user.roleId) {
    throw httpError(400, 'You cannot change your own role.');
  }
  const username = readUsername(input.username);
  const taken = await User.findOne({ where: { username } });
  if (taken && taken.id !== user.id) throw httpError(400, 'That username is already taken.');
  const person = readPerson(input);
  user.username = username;
  user.fullName = person.fullName;
  user.phone = person.phone;
  user.roleId = role.id;
  const password = String(input.password || '');
  if (password) {
    if (password.length < 10) throw httpError(400, 'Password must be at least 10 characters.');
    user.passwordHash = await bcrypt.hash(password, 12);
  }
  await user.save();
  return presentUserRow(user, role);
}
