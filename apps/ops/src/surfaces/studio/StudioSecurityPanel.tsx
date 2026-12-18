import React, { useState } from 'react';
import {
  KeyRound,
  Plus,
  Shield,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import type {
  IrModelAccessDto,
  IrModelSummaryDto,
  IrRuleDto,
  OrganizationDto,
  ResGroupDto,
  ResUserDto,
} from '@craft/contract';
import { apiClient } from '../../lib/apiClient';

export interface StudioSecurityPanelProps {
  organizations: OrganizationDto[];
  users: ResUserDto[];
  groups: ResGroupDto[];
  accessRules: IrModelAccessDto[];
  recordRules: IrRuleDto[];
  irModels: IrModelSummaryDto[];
  onUsersChange: React.Dispatch<React.SetStateAction<ResUserDto[]>>;
  onAccessRulesChange: React.Dispatch<React.SetStateAction<IrModelAccessDto[]>>;
  onRecordRulesChange: React.Dispatch<React.SetStateAction<IrRuleDto[]>>;
  onRefreshAll: () => Promise<void>;
  onError: (message: string | null) => void;
}

export const StudioSecurityPanel: React.FC<StudioSecurityPanelProps> = ({
  organizations,
  users,
  groups,
  accessRules,
  recordRules,
  irModels,
  onUsersChange,
  onAccessRulesChange,
  onRecordRulesChange,
  onRefreshAll,
  onError,
}) => {
  const [newUserOpen, setNewUserOpen] = useState(false);
  const [newLogin, setNewLogin] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newGroupXmlId, setNewGroupXmlId] = useState(
    groups[0]?.xmlId ?? 'group_finance',
  );
  const [newAllowedCompanies, setNewAllowedCompanies] = useState<string[]>(() =>
    organizations.map((org) => org.id),
  );
  const [creating, setCreating] = useState(false);

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editGroups, setEditGroups] = useState<string[]>([]);
  const [editCompanies, setEditCompanies] = useState<string[]>([]);
  const [savingUser, setSavingUser] = useState(false);

  const [resetNotice, setResetNotice] = useState<{
    user: string;
    tempPass?: string;
  } | null>(null);

  const [newRuleOpen, setNewRuleOpen] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleModel, setNewRuleModel] = useState(irModels[0]?.model ?? '');
  const [newRuleGroup, setNewRuleGroup] = useState(groups[0]?.xmlId ?? '');
  const [newRuleDomain, setNewRuleDomain] = useState(
    '[["company_id", "in", ["company_id"]]]',
  );
  const [newRulePerms, setNewRulePerms] = useState({
    permRead: true,
    permWrite: true,
    permCreate: true,
    permUnlink: true,
  });
  const [creatingRule, setCreatingRule] = useState(false);

  const availableCompanyIds =
    organizations.length > 0
      ? organizations
      : [
          {
            id: 'rocksoul-dx',
            name: 'RockSoul DX Co.',
            tagline: '',
            revenueBase: 0,
            revenueGrowth: 0,
            customersBase: 0,
            customersGrowth: 0,
            utilizationBase: 0,
            utilizationGrowth: 0,
            throughputBase: 0,
            throughputGrowth: 0,
          },
        ];

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogin.trim() || !newName.trim()) return;
    const selectedCompanies =
      newAllowedCompanies.length > 0
        ? newAllowedCompanies
        : availableCompanyIds.map((c) => c.id);

    setCreating(true);
    onError(null);
    try {
      await apiClient.createUser({
        login: newLogin.trim(),
        name: newName.trim(),
        email: newLogin.trim(),
        password: newPassword.trim().length >= 8 ? newPassword.trim() : undefined,
        companyId: selectedCompanies[0],
        allowedCompanyIds: selectedCompanies,
        groupXmlIds: [newGroupXmlId || groups[0]?.xmlId || 'group_finance'],
      });
      setNewLogin('');
      setNewName('');
      setNewPassword('');
      setNewUserOpen(false);
      await onRefreshAll();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to create user.');
    } finally {
      setCreating(false);
    }
  };

  const handleResetPassword = async (user: ResUserDto) => {
    onError(null);
    try {
      const res = await apiClient.resetUserPassword(user.id);
      setResetNotice({ user: user.login, tempPass: res.tempPassword });
      await onRefreshAll();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Unable to reset user password.',
      );
    }
  };

  const handleToggleUserActive = async (user: ResUserDto) => {
    onError(null);
    try {
      const updated = await apiClient.toggleUserActive(user.id, !user.active);
      onUsersChange((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u)),
      );
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Unable to toggle user active status.',
      );
    }
  };

  const handleSaveUserEdit = async (userId: string) => {
    if (editGroups.length === 0 || editCompanies.length === 0) {
      onError(
        'A user must belong to at least one security group and one company.',
      );
      return;
    }
    setSavingUser(true);
    onError(null);
    try {
      const updated = await apiClient.updateUser(userId, {
        groupXmlIds: editGroups,
        allowedCompanyIds: editCompanies,
        companyId: editCompanies[0],
      });
      onUsersChange((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u)),
      );
      setEditingUserId(null);
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Unable to update user access controls.',
      );
    } finally {
      setSavingUser(false);
    }
  };

  const handleToggleAcl = async (
    acl: IrModelAccessDto,
    field: 'permRead' | 'permWrite' | 'permCreate' | 'permUnlink',
  ) => {
    onError(null);
    try {
      const updated = await apiClient.updateAccessControl(acl.id, {
        permRead: acl.permRead,
        permWrite: acl.permWrite,
        permCreate: acl.permCreate,
        permUnlink: acl.permUnlink,
        [field]: !acl[field],
      });
      onAccessRulesChange((prev) =>
        prev.map((a) => (a.id === updated.id ? updated : a)),
      );
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Unable to update ACL permission.',
      );
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetModel = newRuleModel || irModels[0]?.model || '';
    if (!newRuleName.trim() || !targetModel || !newRuleDomain.trim()) return;
    setCreatingRule(true);
    onError(null);
    try {
      try {
        JSON.parse(newRuleDomain);
      } catch {
        throw new Error(
          'Invalid JSON domain. Example: [["company_id", "in", ["company_id"]]]',
        );
      }
      await apiClient.createRule({
        name: newRuleName.trim(),
        model: targetModel,
        domainJson: newRuleDomain.trim(),
        groupsJson: newRuleGroup.trim()
          ? JSON.stringify([newRuleGroup.trim()])
          : '[]',
        global: !newRuleGroup.trim(),
        active: true,
        ...newRulePerms,
      });
      setNewRuleName('');
      setNewRuleOpen(false);
      await onRefreshAll();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Unable to create record rule.',
      );
    } finally {
      setCreatingRule(false);
    }
  };

  const handleToggleRuleActive = async (rule: IrRuleDto) => {
    onError(null);
    try {
      const updated = await apiClient.updateRule(rule.id, {
        active: !rule.active,
      });
      onRecordRulesChange((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r)),
      );
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Unable to toggle rule status.',
      );
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    onError(null);
    try {
      await apiClient.deleteRule(ruleId);
      onRecordRulesChange((prev) => prev.filter((r) => r.id !== ruleId));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete rule.');
    }
  };

  return (
    <div className="space-y-6">
      {resetNotice && (
        <div
          role="status"
          className="p-3 rounded-lg bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-accent-telemetry)]/50 text-xs text-[var(--craft-text-primary)] flex items-center justify-between gap-2"
        >
          <div>
            <span className="font-semibold">
              Temporary password generated for {resetNotice.user}:{' '}
            </span>
            <code className="font-mono bg-[var(--craft-surface-canvas)] px-2 py-0.5 rounded text-[var(--craft-accent-primary)] font-bold select-all ml-1">
              {resetNotice.tempPass}
            </code>
          </div>
          <button
            type="button"
            aria-label="Dismiss password notice"
            onClick={() => setResetNotice(null)}
            className="text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* res.users Directory */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users
              className="w-4 h-4 text-[var(--craft-accent-telemetry)]"
              aria-hidden="true"
            />
            <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
              res.users Directory ({users.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setNewUserOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 chamfer-sm bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add User</span>
          </button>
        </div>

        {newUserOpen && (
          <form
            onSubmit={handleCreateUser}
            className="p-3.5 rounded-lg border border-[color:var(--craft-accent-telemetry)]/45 bg-[var(--craft-surface-elevated)] space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 items-end">
              <div>
                <label
                  htmlFor="new-user-login"
                  className="block text-[11px] text-[var(--craft-text-secondary)] mb-1"
                >
                  Email / Login
                </label>
                <input
                  id="new-user-login"
                  type="email"
                  required
                  value={newLogin}
                  onChange={(e) => setNewLogin(e.target.value)}
                  placeholder="controller@rocksoul.io"
                  className="w-full px-2.5 py-1.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="new-user-name"
                  className="block text-[11px] text-[var(--craft-text-secondary)] mb-1"
                >
                  Full Name
                </label>
                <input
                  id="new-user-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Sara Chen"
                  className="w-full px-2.5 py-1.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="new-user-password"
                  className="block text-[11px] text-[var(--craft-text-secondary)] mb-1"
                >
                  Password (min 8)
                </label>
                <input
                  id="new-user-password"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-2.5 py-1.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
                />
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label
                    htmlFor="new-user-group"
                    className="block text-[11px] text-[var(--craft-text-secondary)] mb-1"
                  >
                    Primary Group
                  </label>
                  <select
                    id="new-user-group"
                    value={newGroupXmlId}
                    onChange={(e) => setNewGroupXmlId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
                  >
                    {groups.map((g) => (
                      <option key={g.id} value={g.xmlId}>
                        {g.xmlId}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-3 py-1.5 chamfer-sm bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] text-xs font-bold"
                >
                  {creating ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>

            <div>
              <div className="font-mono text-[10.5px] text-[var(--craft-text-secondary)] mb-1.5">
                Allowed Organizations (Dynamic Multi-Company Scope)
              </div>
              <div className="flex flex-wrap gap-2">
                {availableCompanyIds.map((org) => {
                  const checked = newAllowedCompanies.includes(org.id);
                  return (
                    <label
                      key={org.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-canvas)] text-[11px] text-[var(--craft-text-primary)] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setNewAllowedCompanies((prev) =>
                            checked
                              ? prev.filter((id) => id !== org.id)
                              : [...prev, org.id],
                          )
                        }
                      />
                      <span className="font-mono">{org.id}</span>
                      {org.name && (
                        <span className="text-[var(--craft-text-secondary)]">
                          ({org.name})
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          </form>
        )}

        <div className="overflow-x-auto rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] font-mono text-[11px] text-[var(--craft-text-secondary)]">
                <th scope="col" className="px-3.5 py-2.5">
                  Name &amp; Login
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Security Groups
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Allowed Organizations
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Status
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--craft-border-subtle)]">
              {users.map((u) => {
                const isEditing = editingUserId === u.id;
                const isActive = u.active !== false;
                return (
                  <React.Fragment key={u.id}>
                    <tr
                      className={
                        !isActive
                          ? 'opacity-65 bg-[var(--craft-surface-elevated)]/40'
                          : ''
                      }
                    >
                      <td className="px-3.5 py-2.5">
                        <div className="font-semibold text-[var(--craft-text-primary)] flex items-center gap-1.5">
                          <span>{u.name}</span>
                          {!isActive && (
                            <span className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-accent-critical)]/45 text-[var(--craft-accent-critical)] font-mono text-[10px]">
                              Inactive
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--craft-text-secondary)]">
                          {u.login}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[11px] text-[var(--craft-accent-telemetry)]">
                        {u.groupXmlIds.join(', ')}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[11px] text-[var(--craft-text-primary)]">
                        {u.allowedCompanyIds.join(', ')}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[11px]">
                        <span
                          className={
                            isActive
                              ? 'text-[var(--craft-accent-positive)]'
                              : 'text-[var(--craft-text-muted)]'
                          }
                        >
                          {isActive ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleResetPassword(u)}
                            className="px-2 py-1 rounded border border-[color:var(--craft-accent-warning)]/45 bg-[var(--craft-surface-elevated)] text-[var(--craft-accent-warning)] text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <KeyRound className="w-3 h-3" aria-hidden="true" />
                            <span>Reset Pass</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleUserActive(u)}
                            className={`px-2 py-1 rounded border text-[11px] font-semibold inline-flex items-center gap-1 ${
                              isActive
                                ? 'border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-accent-critical)]'
                                : 'border-[color:var(--craft-accent-positive)]/50 bg-[var(--craft-surface-elevated)] text-[var(--craft-accent-positive)]'
                            }`}
                          >
                            {isActive ? (
                              <UserX className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <UserCheck className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>{isActive ? 'Deactivate' : 'Activate'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditing) {
                                setEditingUserId(null);
                              } else {
                                setEditingUserId(u.id);
                                setEditGroups([...u.groupXmlIds]);
                                setEditCompanies([...u.allowedCompanyIds]);
                              }
                            }}
                            className="px-2.5 py-1 rounded border border-[color:var(--craft-accent-telemetry)]/50 bg-[var(--craft-surface-elevated)] text-[var(--craft-accent-telemetry)] text-[11px] font-semibold"
                          >
                            {isEditing ? 'Close' : 'Edit Groups'}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {isEditing && (
                      <tr className="bg-[var(--craft-surface-elevated)]">
                        <td colSpan={5} className="px-4 py-3 space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <div className="font-mono text-[10.5px] text-[var(--craft-text-secondary)] mb-1.5">
                                res.groups Membership (Many2many)
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {groups.map((g) => {
                                  const checked = editGroups.includes(g.xmlId);
                                  return (
                                    <label
                                      key={g.id}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-canvas)] text-[11px] text-[var(--craft-text-primary)] cursor-pointer"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() =>
                                          setEditGroups((prev) =>
                                            checked
                                              ? prev.filter((x) => x !== g.xmlId)
                                              : [...prev, g.xmlId],
                                          )
                                        }
                                      />
                                      <span className="font-mono">{g.xmlId}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                            <div>
                              <div className="font-mono text-[10.5px] text-[var(--craft-text-secondary)] mb-1.5">
                                Allowed Organizations (ir.rule)
                              </div>
                              <div
                                className="flex flex-wrap gap-2"
                                data-testid={`allowed-companies-${u.id}`}
                              >
                                {availableCompanyIds.map((org) => {
                                  const checked = editCompanies.includes(org.id);
                                  return (
                                    <label
                                      key={org.id}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-canvas)] text-[11px] text-[var(--craft-text-primary)] cursor-pointer"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() =>
                                          setEditCompanies((prev) =>
                                            checked
                                              ? prev.filter((x) => x !== org.id)
                                              : [...prev, org.id],
                                          )
                                        }
                                      />
                                      <span className="font-mono">{org.id}</span>
                                      {org.name && (
                                        <span className="text-[var(--craft-text-secondary)]">
                                          · {org.name}
                                        </span>
                                      )}
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingUserId(null)}
                              className="px-3 py-1 rounded text-xs text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={savingUser}
                              onClick={() => void handleSaveUserEdit(u.id)}
                              className="px-3.5 py-1 chamfer-sm bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] text-xs font-bold"
                            >
                              {savingUser ? 'Saving...' : 'Save Access'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ir.rule Record Rules */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shield
              className="w-4 h-4 text-[var(--craft-accent-primary)]"
              aria-hidden="true"
            />
            <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
              ir.rule Multi-Company Record Rules ({recordRules.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setNewRuleOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 chamfer-sm bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Record Rule</span>
          </button>
        </div>

        {newRuleOpen && (
          <form
            onSubmit={handleCreateRule}
            className="p-3.5 rounded-lg border border-[color:var(--craft-accent-telemetry)]/45 bg-[var(--craft-surface-elevated)] space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="new-rule-name"
                  className="block text-[11px] text-[var(--craft-text-secondary)] mb-1"
                >
                  Rule Name
                </label>
                <input
                  id="new-rule-name"
                  type="text"
                  required
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  placeholder="Organization Company Isolation"
                  className="w-full px-2.5 py-1.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="new-rule-model"
                  className="block text-[11px] text-[var(--craft-text-secondary)] mb-1"
                >
                  Target Model
                </label>
                <select
                  id="new-rule-model"
                  value={newRuleModel || irModels[0]?.model || ''}
                  onChange={(e) => setNewRuleModel(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
                >
                  {irModels.map((m) => (
                    <option key={m.id} value={m.model}>
                      {m.model} ({m.addonName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="new-rule-group"
                  className="block text-[11px] text-[var(--craft-text-secondary)] mb-1"
                >
                  Security Group
                </label>
                <select
                  id="new-rule-group"
                  value={newRuleGroup}
                  onChange={(e) => setNewRuleGroup(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
                >
                  <option value="">Global (All Groups)</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.xmlId}>
                      {g.xmlId}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="new-rule-domain"
                className="block text-[11px] text-[var(--craft-text-secondary)] mb-1"
              >
                Domain Expression (JSON Array)
              </label>
              <input
                id="new-rule-domain"
                type="text"
                required
                value={newRuleDomain}
                onChange={(e) => setNewRuleDomain(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs font-mono text-[var(--craft-accent-telemetry)]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[color:var(--craft-border-subtle)]">
              <div className="flex flex-wrap items-center gap-3">
                {(
                  ['permRead', 'permWrite', 'permCreate', 'permUnlink'] as const
                ).map((p) => (
                  <label
                    key={p}
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--craft-text-primary)] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={newRulePerms[p]}
                      onChange={(e) =>
                        setNewRulePerms((prev) => ({
                          ...prev,
                          [p]: e.target.checked,
                        }))
                      }
                    />
                    <span>{p.replace('perm', '')}</span>
                  </label>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNewRuleOpen(false)}
                  className="px-3 py-1 rounded text-xs text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingRule}
                  className="px-3.5 py-1 chamfer-sm bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] text-xs font-bold"
                >
                  {creatingRule ? 'Creating...' : 'Create Rule'}
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {recordRules.map((r) => (
            <div
              key={r.id}
              className={`p-3 rounded-lg bg-[var(--craft-surface-base)] border text-xs space-y-2 ${
                r.active
                  ? 'border-[color:var(--craft-border-subtle)]'
                  : 'border-[color:var(--craft-border-subtle)] opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-[var(--craft-text-primary)]">
                    {r.name}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--craft-accent-telemetry)]">
                    {r.model} {r.global ? '· Global' : `· ${r.groupsJson}`}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleToggleRuleActive(r)}
                    className={`px-2 py-0.5 rounded border text-[10.5px] font-mono font-semibold ${
                      r.active
                        ? 'bg-[var(--craft-surface-elevated)] border-[color:var(--craft-accent-positive)]/50 text-[var(--craft-accent-positive)]'
                        : 'bg-[var(--craft-surface-elevated)] border-[color:var(--craft-border-default)] text-[var(--craft-text-secondary)]'
                    }`}
                  >
                    {r.active ? 'Active' : 'Disabled'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete rule ${r.name}`}
                    onClick={() => void handleDeleteRule(r.id)}
                    className="p-1 text-[var(--craft-text-muted)] hover:text-[var(--craft-accent-critical)] transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="p-2 rounded bg-[var(--craft-surface-canvas)] font-mono text-[11px] text-[var(--craft-accent-primary)] overflow-x-auto">
                {r.domainJson}
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--craft-text-secondary)]">
                <span>Perms:</span>
                <span
                  className={
                    r.permRead
                      ? 'text-[var(--craft-accent-positive)] font-bold'
                      : 'text-[var(--craft-text-muted)]'
                  }
                >
                  R
                </span>
                <span
                  className={
                    r.permWrite
                      ? 'text-[var(--craft-accent-positive)] font-bold'
                      : 'text-[var(--craft-text-muted)]'
                  }
                >
                  W
                </span>
                <span
                  className={
                    r.permCreate
                      ? 'text-[var(--craft-accent-positive)] font-bold'
                      : 'text-[var(--craft-text-muted)]'
                  }
                >
                  C
                </span>
                <span
                  className={
                    r.permUnlink
                      ? 'text-[var(--craft-accent-positive)] font-bold'
                      : 'text-[var(--craft-text-muted)]'
                  }
                >
                  U
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ir.model.access Matrix */}
      <div className="space-y-2">
        <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
          ir.model.access Matrix ({accessRules.length})
        </h2>
        <div className="overflow-x-auto rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] max-h-[420px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] font-mono text-[11px] text-[var(--craft-text-secondary)]">
                <th scope="col" className="px-3.5 py-2">
                  Model
                </th>
                <th scope="col" className="px-3.5 py-2">
                  Group
                </th>
                <th scope="col" className="px-3 py-2 text-center">
                  Read
                </th>
                <th scope="col" className="px-3 py-2 text-center">
                  Write
                </th>
                <th scope="col" className="px-3 py-2 text-center">
                  Create
                </th>
                <th scope="col" className="px-3 py-2 text-center">
                  Unlink
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--craft-border-subtle)]">
              {accessRules.map((acl) => (
                <tr key={acl.id}>
                  <td className="px-3.5 py-2 font-mono text-[var(--craft-text-primary)]">
                    {acl.model}
                  </td>
                  <td className="px-3.5 py-2 font-mono text-[var(--craft-accent-telemetry)]">
                    {acl.groupXmlId}
                  </td>
                  {(
                    ['permRead', 'permWrite', 'permCreate', 'permUnlink'] as const
                  ).map((f) => (
                    <td key={f} className="px-3 py-2 text-center">
                      <input
                        type="checkbox"
                        aria-label={`${acl.model} ${acl.groupXmlId} ${f.replace('perm', '')}`}
                        checked={acl[f]}
                        onChange={() => void handleToggleAcl(acl, f)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
