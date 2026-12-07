const ROLES = { CUSTOMER: 'customer', PROVIDER: 'provider', ADMIN: 'admin' };

const STATUS = {
  REQUESTED: 'Requested',
  ACCEPTED: 'Accepted',
  ON_THE_WAY: 'On the way',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

// from -> { to: [roles allowed to perform the move] }
const TRANSITIONS = {
  [STATUS.REQUESTED]: {
    [STATUS.ACCEPTED]: [ROLES.PROVIDER],
    [STATUS.CANCELLED]: [ROLES.CUSTOMER, ROLES.ADMIN],
  },
  [STATUS.ACCEPTED]: {
    [STATUS.ON_THE_WAY]: [ROLES.PROVIDER],
    [STATUS.CANCELLED]: [ROLES.CUSTOMER, ROLES.PROVIDER, ROLES.ADMIN],
  },
  [STATUS.ON_THE_WAY]: {
    [STATUS.IN_PROGRESS]: [ROLES.PROVIDER],
    [STATUS.CANCELLED]: [ROLES.PROVIDER, ROLES.ADMIN],
  },
  [STATUS.IN_PROGRESS]: {
    [STATUS.COMPLETED]: [ROLES.PROVIDER],
    [STATUS.CANCELLED]: [ROLES.ADMIN],
  },
  [STATUS.COMPLETED]: {},
  [STATUS.CANCELLED]: {},
};

const ACTIVE_STATUSES = [STATUS.REQUESTED, STATUS.ACCEPTED, STATUS.ON_THE_WAY, STATUS.IN_PROGRESS];

const SLOTS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

const AREAS = [
  'Clifton', 'DHA', 'Gulshan-e-Iqbal', 'Gulistan-e-Johar', 'North Nazimabad', 'Nazimabad',
  'PECHS', 'Saddar', 'Malir', 'Korangi', 'Lyari', 'FB Area',
];

const DOC_TYPES = ['CNIC', 'Certificate', 'Other'];

module.exports = { ROLES, STATUS, TRANSITIONS, ACTIVE_STATUSES, SLOTS, AREAS, DOC_TYPES };
