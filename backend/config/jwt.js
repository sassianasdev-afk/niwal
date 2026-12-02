// Separate JWT secrets so an admin token can never be used as a barman token
// (and vice-versa). If the dedicated env vars are not set, we derive two
// distinct secrets from JWT_SECRET so isolation still works out of the box.
const baseSecret = () => process.env.JWT_SECRET || 'niwal-default-secret'

export const adminJwtSecret = () => process.env.ADMIN_JWT_SECRET || `${baseSecret()}:admin`

export const barmanJwtSecret = () => process.env.BARMAN_JWT_SECRET || `${baseSecret()}:barman`
