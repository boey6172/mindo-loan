import { getModels } from '../models/index.js';
import { themeFor } from '../themeDefaults.js';
import { ADMIN_CODE, MODULE_KEYS } from './modules.js';

export async function ensureRole(code, name, areas) {
  const { Role, RoleModule } = getModels();
  let role = await Role.findOne({ where: { code } });
  if (!role) role = await Role.findOne({ where: { name } });
  if (!role) {
    role = await Role.create({ name, code, isSystem: false });
  } else {
    role.name = name;
    role.code = code;
    await role.save();
  }
  await RoleModule.destroy({ where: { roleId: role.id } });
  if (areas.length) {
    await RoleModule.bulkCreate(areas.map((moduleKey) => ({ roleId: role.id, moduleKey })));
  }
  return role;
}

export async function ensureAdminRole() {
  const { Role, RoleModule } = getModels();
  const [role] = await Role.findOrCreate({
    where: { code: ADMIN_CODE },
    defaults: { name: 'Admin', isSystem: true },
  });
  const existing = await RoleModule.findAll({ where: { roleId: role.id } });
  const have = new Set(existing.map((row) => row.moduleKey));
  for (const key of MODULE_KEYS) {
    if (!have.has(key)) await RoleModule.create({ roleId: role.id, moduleKey: key });
  }
  return role;
}

export async function loadAccount(userId) {
  const { User, Role, RoleModule } = getModels();
  const user = await User.findByPk(userId, {
    include: [{ model: Role, include: [{ model: RoleModule }] }],
  });
  if (!user) return null;
  const areas = user.Role?.isSystem
    ? [...MODULE_KEYS]
    : (user.Role?.RoleModules || []).map((row) => row.moduleKey);
  return { user, role: user.Role, areas };
}

export function presentAccount(user, role, areas) {
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    phone: user.phone || '',
    theme: themeFor(user),
    role: role ? {
      id: role.id,
      name: role.name,
      system: Boolean(role.isSystem),
      areas,
    } : null,
  };
}
