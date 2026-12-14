import { Brother, ExemptionGroup, LiturgicalRule } from '../types/liturgy';

export interface RuleAndExemptionScope {
  ruleOverrides?: Record<string, boolean>;
  customRules?: LiturgicalRule[];
  exemptionGroupOverrides?: Record<string, boolean>;
}

export const DEFAULT_EXEMPTION_GROUPS: ExemptionGroup[] = [
  {
    id: 'sacristans',
    title: 'Sacristans',
    description: 'Sacristanes exentos por defecto salvo que se desactive el grupo en este doc.',
    memberIds: [
      'hum-s2-luca-giacometti',
      'hum-s1-mateo-gonzalez',
      'hum-s1-diego-arriaga',
      'hum-s3-marceli-cempla',
    ],
    builtIn: true,
    defaultActive: true,
  },
  {
    id: 'organists',
    title: 'Organists',
    description: 'Organistas disponibles; activa su exención en esta hoja cuando toque.',
    memberIds: [
      'nov-h1-julian-coronado',
      'hum-s2-julian-herrera',
      'hum-s2-paul-seo',
      'hum-s15-andre-martins',
      'hum-s3-erick-meier',
      'nov-h2-elijah-kehn',
      'nov-h1-nicholas-reddy',
    ],
    builtIn: true,
    defaultActive: false,
  },
  {
    id: 'chantDirectors',
    title: 'Chant directors',
    description: 'Directores de canto; activa su exención cuando lo requiera la hoja.',
    memberIds: [
      'hum-s2-zachary-le-leux',
      'hum-s3-marceli-cempla',
      'hum-s2-danann-obrien',
    ],
    builtIn: true,
    defaultActive: false,
  },
];

export function migrateExemptionGroups(
  storedGroups: ExemptionGroup[] | null | undefined,
  legacyRoleGroups?: Partial<Record<'sacristans' | 'organists' | 'chantDirectors', string[]>>,
): ExemptionGroup[] {
  if (Array.isArray(storedGroups) && storedGroups.length > 0) {
    const byId = new Map(storedGroups.map((g) => [g.id, g]));
    const merged: ExemptionGroup[] = DEFAULT_EXEMPTION_GROUPS.map((def) => {
      const existing = byId.get(def.id);
      if (!existing) return def;
      return {
        ...def,
        ...existing,
        builtIn: true,
        memberIds: Array.isArray(existing.memberIds) ? existing.memberIds : def.memberIds,
      };
    });
    for (const g of storedGroups) {
      if (!DEFAULT_EXEMPTION_GROUPS.some((d) => d.id === g.id)) {
        merged.push({
          ...g,
          builtIn: false,
          defaultActive: g.defaultActive ?? true,
          memberIds: Array.isArray(g.memberIds) ? g.memberIds : [],
        });
      }
    }
    return merged;
  }

  return DEFAULT_EXEMPTION_GROUPS.map((def) => {
    const legacyKey = def.id as 'sacristans' | 'organists' | 'chantDirectors';
    const legacyIds = legacyRoleGroups?.[legacyKey];
    return {
      ...def,
      memberIds: Array.isArray(legacyIds) ? legacyIds : def.memberIds,
    };
  });
}

/**
 * Resolves effective rules for nested scopes (e.g. [folder, document] or [weeklySchedule]).
 * Inner scopes' customRules come first so inner rules take precedence in slot resolution,
 * and inner ruleOverrides override outer/global enabled states without mutating global rules.
 */
export function resolveEffectiveRules(
  globalRules: LiturgicalRule[],
  scopes: RuleAndExemptionScope[],
): LiturgicalRule[] {
  const resolveEnabled = (
    rule: LiturgicalRule,
    subsequentScopes: RuleAndExemptionScope[],
  ): boolean => {
    let enabled = rule.enabled;
    for (const sc of subsequentScopes) {
      const ov = sc.ruleOverrides?.[rule.id];
      if (ov !== undefined) {
        enabled = ov;
      }
    }
    return enabled;
  };

  const scopedCustoms: LiturgicalRule[] = [];
  for (let i = scopes.length - 1; i >= 0; i--) {
    const sc = scopes[i];
    const innerScopes = scopes.slice(i + 1);
    for (const cr of sc.customRules ?? []) {
      scopedCustoms.push({
        ...cr,
        enabled: resolveEnabled(cr, innerScopes),
      });
    }
  }

  const resolvedGlobal = globalRules.map((r) => ({
    ...r,
    enabled: resolveEnabled(r, scopes),
  }));

  return [...scopedCustoms, ...resolvedGlobal];
}

export function isExemptionGroupActiveForScopes(
  group: ExemptionGroup,
  scopes: RuleAndExemptionScope[],
): boolean {
  let active = group.defaultActive;
  for (const sc of scopes) {
    const ov = sc.exemptionGroupOverrides?.[group.id];
    if (ov !== undefined) {
      active = ov;
    }
  }
  return active;
}

/**
 * Computes the effective Brother[] for a given folder/document scope.
 * - Any brother belonging to an active ExemptionGroup in this scope is treated as excluded (`excludeFromAcolyte = true`).
 * - Any brother whose groups are explicitly disabled (`false`) in this scope (and not in another active group)
 *   is released for this scope even if globally `excludeFromAcolyte = true`.
 */
export function resolveEffectiveBrothers(
  brothers: Brother[],
  exemptionGroups: ExemptionGroup[],
  scopes: RuleAndExemptionScope[],
): Brother[] {
  const activeGroupIds = new Set(
    exemptionGroups
      .filter((g) => isExemptionGroupActiveForScopes(g, scopes))
      .map((g) => g.id),
  );
  const explicitOffGroupIds = new Set(
    exemptionGroups
      .filter((g) => {
        let explicitOff = false;
        for (const sc of scopes) {
          const ov = sc.exemptionGroupOverrides?.[g.id];
          if (ov === false) explicitOff = true;
          else if (ov === true) explicitOff = false;
        }
        return explicitOff && !activeGroupIds.has(g.id);
      })
      .map((g) => g.id),
  );

  return brothers.map((b) => {
    const memberGroups = exemptionGroups.filter((g) => g.memberIds.includes(b.id));
    if (memberGroups.length === 0) return b;

    const inAnyActiveGroup = memberGroups.some((g) => activeGroupIds.has(g.id));
    if (inAnyActiveGroup) {
      if (b.excludeFromAcolyte) return b;
      return { ...b, excludeFromAcolyte: true };
    }

    const releasedByExplicitOff = memberGroups.some((g) => explicitOffGroupIds.has(g.id));
    if (releasedByExplicitOff && b.excludeFromAcolyte) {
      return {
        ...b,
        excludeFromAcolyte: false,
      };
    }

    return b;
  });
}
