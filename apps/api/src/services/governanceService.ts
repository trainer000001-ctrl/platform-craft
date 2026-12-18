import {
  EnterpriseGovernanceOverview,
  GateRunReport,
} from '@craft/contract';
import {
  buildEnterpriseOverview,
  buildWorkspaceCorpusOverview,
  runFastGovernanceGate,
} from '../../../../tools/lib/governanceEngine';

export class GovernanceService {
  private readonly workspaceRoot: string;

  constructor(workspaceRoot = process.cwd()) {
    this.workspaceRoot = workspaceRoot;
  }

  getEnterpriseOverview(): EnterpriseGovernanceOverview {
    return buildEnterpriseOverview(this.workspaceRoot);
  }

  getWorkspaceCorpusOverview() {
    return buildWorkspaceCorpusOverview(this.workspaceRoot);
  }

  runFastGate(): GateRunReport {
    return runFastGovernanceGate(this.workspaceRoot);
  }
}

export const governanceService = new GovernanceService();
