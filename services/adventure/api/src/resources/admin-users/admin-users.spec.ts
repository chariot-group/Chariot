jest.mock('@keycloak/keycloak-admin-client', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({})),
}));

import { BadGatewayException, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type UserRepresentation from '@keycloak/keycloak-admin-client/lib/defs/userRepresentation';
import { IS_ADMIN_KEY } from '@/common/decorators/is-admin.decorator';
import { AdminUsersController } from '@/resources/admin-users/admin-users.controller';
import { AdminUsersService } from '@/resources/admin-users/admin-users.service';
import {
  csvCell,
  filterDirectory,
  mergeDirectory,
  parseDirectoryQuery,
  sortDirectory,
  toNewsletterCsv,
} from '@/resources/admin-users/admin-users.utils';

const ALICE = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const BOB = 'b1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const CARL = 'c1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

const keycloakUsers: UserRepresentation[] = [
  {
    id: ALICE,
    username: 'alice',
    email: 'alice@example.com',
    firstName: 'Alice',
    lastName: 'Martin',
    emailVerified: true,
    createdTimestamp: Date.parse('2026-01-01T00:00:00Z'),
  },
  {
    id: BOB,
    username: 'bob',
    email: 'bob@example.com',
    firstName: 'Bob',
    lastName: 'Durand',
    emailVerified: false,
    createdTimestamp: Date.parse('2026-03-01T00:00:00Z'),
    attributes: { locale: ['en'] },
  },
  {
    id: CARL,
    username: 'carl',
    email: 'carl@example.com',
    emailVerified: true,
    createdTimestamp: Date.parse('2026-02-01T00:00:00Z'),
  },
  { id: 'svc', username: 'service-account-payment' },
];

const accounts = [
  {
    keycloakId: ALICE,
    preferredLocale: 'fr',
    newsletterOptIn: true,
    newsletterConsentAt: new Date('2026-01-02T00:00:00Z'),
    lastLoginAt: new Date('2026-11-01T00:00:00Z'),
    lastSeenAt: new Date('2026-11-02T00:00:00Z'),
  },
  {
    keycloakId: BOB,
    newsletterOptIn: true,
    newsletterConsentAt: new Date('2026-03-02T00:00:00Z'),
    lastLoginAt: new Date('2026-12-01T00:00:00Z'),
    lastSeenAt: null,
  },
];

describe('FR-admin-user-directory — directory helpers', () => {
  const rows = mergeDirectory(keycloakUsers, accounts);

  it('nominal: merges Keycloak identity with the Chariot account', () => {
    expect(rows.map((r) => r.keycloakId)).toEqual([ALICE, BOB, CARL]);
    expect(rows[0]).toMatchObject({
      displayName: 'Alice Martin',
      emailVerified: true,
      hasAccount: true,
      newsletterOptIn: true,
      locale: 'fr',
      registeredAt: '2026-01-01T00:00:00.000Z',
      lastSeenAt: '2026-11-02T00:00:00.000Z',
    });
    expect(rows[1].locale).toBe('en');
  });

  it('edge: a Keycloak user without Chariot account appears with empty fields', () => {
    expect(rows[2]).toMatchObject({
      displayName: 'carl',
      hasAccount: false,
      newsletterOptIn: false,
      lastLoginAt: null,
      lastSeenAt: null,
    });
  });

  it('nominal: search on e-mail, first name and Keycloak ID, case-insensitive', () => {
    const base = { verified: 'all', newsletter: 'all' } as const;
    expect(filterDirectory(rows, { ...base, search: 'ALICE@EX' })).toHaveLength(
      1,
    );
    expect(filterDirectory(rows, { ...base, search: 'bo' })[0].keycloakId).toBe(
      BOB,
    );
    expect(
      filterDirectory(rows, { ...base, search: CARL.slice(0, 8) })[0]
        .keycloakId,
    ).toBe(CARL);
    expect(filterDirectory(rows, { ...base, search: 'nobody' })).toEqual([]);
  });

  it('nominal: verified and newsletter filters', () => {
    expect(
      filterDirectory(rows, {
        search: '',
        verified: 'no',
        newsletter: 'all',
      }).map((r) => r.username),
    ).toEqual(['bob']);
    expect(
      filterDirectory(rows, {
        search: '',
        verified: 'yes',
        newsletter: 'no',
      }).map((r) => r.username),
    ).toEqual(['carl']);
  });

  it('nominal: sorts by registration date both ways', () => {
    expect(
      sortDirectory(rows, 'registeredAt', 'desc').map((r) => r.username),
    ).toEqual(['bob', 'carl', 'alice']);
    expect(
      sortDirectory(rows, 'registeredAt', 'asc').map((r) => r.username),
    ).toEqual(['alice', 'carl', 'bob']);
  });

  it('edge: empty dates sort last in both directions', () => {
    expect(
      sortDirectory(rows, 'lastSeenAt', 'desc').map((r) => r.username),
    ).toEqual(['alice', 'bob', 'carl']);
    expect(
      sortDirectory(rows, 'lastLoginAt', 'asc').map((r) => r.username),
    ).toEqual(['alice', 'bob', 'carl']);
  });

  it('edge: invalid query values fall back to defaults and limit is capped', () => {
    expect(
      parseDirectoryQuery({
        sort: 'email',
        order: 'up',
        page: '-2',
        limit: '9999',
        verified: 'maybe',
      }),
    ).toEqual({
      search: '',
      verified: 'all',
      newsletter: 'all',
      sort: 'registeredAt',
      order: 'desc',
      page: 1,
      limit: 100,
    });
  });

  it('nominal: CSV contains exactly the opted-in accounts', () => {
    const csv = toNewsletterCsv(rows);
    expect(
      csv.startsWith(
        '﻿email;prenom;nom;langue;date_consentement;email_verifie\r\n',
      ),
    ).toBe(true);
    const lines = csv.trim().split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe(
      'alice@example.com;Alice;Martin;fr;2026-01-02T00:00:00.000Z;oui',
    );
    expect(lines[2]).toContain('bob@example.com');
    expect(csv).not.toContain('carl');
  });

  it('edge: CSV escapes formula-like values, separators and quotes', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('+33')).toBe("'+33");
    expect(csvCell('a;b')).toBe('"a;b"');
    expect(csvCell(null)).toBe('');
  });
});

describe('FR-admin-user-directory — AdminUsersService', () => {
  function lean<T>(value: T) {
    return { lean: () => ({ exec: jest.fn().mockResolvedValue(value) }) };
  }

  function build(
    keycloak: Partial<Record<'listAllUsers' | 'getUserById', jest.Mock>>,
  ) {
    const userModel = {
      find: jest.fn().mockReturnValue(lean(accounts)),
      findOne: jest.fn().mockReturnValue(lean(null)),
    };
    const feedbackModel = {
      find: jest.fn().mockReturnValue({ sort: () => lean([]) }),
    };
    const service = new AdminUsersService(
      keycloak as never,
      userModel as never,
      feedbackModel as never,
    );
    return { service, userModel };
  }

  const query = parseDirectoryQuery({ limit: '2' });

  it('nominal: paginates the sorted directory and reports the total', async () => {
    const listAllUsers = jest.fn().mockResolvedValue(keycloakUsers);
    const { service } = build({ listAllUsers });
    const page = await service.list(query);
    expect(page.pagination.totalItems).toBe(3);
    expect(page.data.map((r) => r.username)).toEqual(['bob', 'carl']);
    const page2 = await service.list({ ...query, page: 2 });
    expect(page2.data.map((r) => r.username)).toEqual(['alice']);
    // Keycloak listing reused from the cache
    expect(listAllUsers).toHaveBeenCalledTimes(1);
  });

  it('failure: Keycloak unavailable → 502', async () => {
    const { service } = build({
      listAllUsers: jest.fn().mockRejectedValue(new Error('ECONNREFUSED')),
    });
    await expect(service.list(query)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
    await expect(service.newsletterCsv()).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('nominal: detail of a user without Chariot account', async () => {
    const { service } = build({
      getUserById: jest.fn().mockResolvedValue(keycloakUsers[2]),
    });
    const detail = await service.detail(CARL);
    expect(detail).toMatchObject({
      keycloakId: CARL,
      hasAccount: false,
      balance: null,
      history: [],
      newsletterFeedback: [],
    });
  });

  it('failure: unknown user → 404, Keycloak error → 502', async () => {
    const notFound = build({
      getUserById: jest.fn().mockRejectedValue(new NotFoundException()),
    });
    await expect(notFound.service.detail(CARL)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    const down = build({
      getUserById: jest.fn().mockRejectedValue(new Error('timeout')),
    });
    await expect(down.service.detail(CARL)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('guard: every endpoint requires the admin role', () => {
    expect(new Reflector().get(IS_ADMIN_KEY, AdminUsersController)).toBe(true);
  });
});
