let sequelize;

export function setSequelize(value) {
  sequelize = value;
}

export function getSequelize() {
  if (!sequelize) throw new Error('Database is not initialized.');
  return sequelize;
}
