import { simpleGit, type SimpleGit } from "simple-git";
import type { DiffFile } from "./types.js";

export class GitHelper {
  private git: SimpleGit;

  constructor(cwd?: string) {
    this.git = simpleGit(cwd ?? process.cwd());
  }

  async isRepo(): Promise<boolean> {
    try {
      await this.git.revparse(["--is-inside-work-tree"]);
      return true;
    } catch {
      return false;
    }
  }

  async getCurrentBranch(): Promise<string> {
    const branch = await this.git.revparse(["--abbrev-ref", "HEAD"]);
    return branch.trim();
  }

  async getDiffSince(base: string): Promise<string> {
    return this.git.diff([`${base}...HEAD`]);
  }

  async getHeadCommit(): Promise<string> {
    return (await this.git.revparse(["HEAD"])).trim();
  }

  async getStagedDiff(): Promise<string> {
    return this.git.diff(["--cached"]);
  }

  async getStagedFiles(): Promise<string[]> {
    const result = await this.git.diff(["--cached", "--name-only"]);
    return result
      .trim()
      .split("\n")
      .filter((f) => f.length > 0);
  }

  async getUnpushedDiff(): Promise<string> {
    const branch = await this.getCurrentBranch();
    // Check if remote tracking branch exists
    const hasRemote = await this.hasRemoteBranch(branch);
    if (hasRemote) {
      return this.git.diff([`origin/${branch}...HEAD`]);
    }
    // No remote — diff last 5 commits or from root
    try {
      return await this.git.diff(["HEAD~5...HEAD"]);
    } catch {
      // Less than 5 commits — diff from root
      return this.git.diff(["HEAD"]);
    }
  }

  async getUnpushedFiles(): Promise<string[]> {
    const branch = await this.getCurrentBranch();
    const hasRemote = await this.hasRemoteBranch(branch);
    try {
      const ref = hasRemote ? `origin/${branch}...HEAD` : "HEAD~5...HEAD";
      const result = await this.git.diff([ref, "--name-only"]);
      return result
        .trim()
        .split("\n")
        .filter((f) => f.length > 0);
    } catch {
      return [];
    }
  }

  private async hasRemoteBranch(branch: string): Promise<boolean> {
    try {
      await this.git.revparse([`origin/${branch}`]);
      return true;
    } catch {
      return false;
    }
  }

  async getFileContent(filePath: string): Promise<string> {
    try {
      return await this.git.show([`HEAD:${filePath}`]);
    } catch {
      return "";
    }
  }

  async getStagedFileContent(filePath: string): Promise<string> {
    try {
      return await this.git.show([`:${filePath}`]);
    } catch {
      return "";
    }
  }

  parseDiff(diffText: string): DiffFile[] {
    const files: DiffFile[] = [];
    const fileDiffs = diffText.split("diff --git ");

    for (const fileDiff of fileDiffs) {
      if (!fileDiff.trim()) continue;

      const pathMatch = fileDiff.match(/a\/(.+?) b\/(.+)/);
      if (!pathMatch) continue;

      const path = pathMatch[2];
      const additions: string[] = [];
      const deletions: string[] = [];

      for (const line of fileDiff.split("\n")) {
        if (line.startsWith("+") && !line.startsWith("+++")) {
          additions.push(line.slice(1));
        } else if (line.startsWith("-") && !line.startsWith("---")) {
          deletions.push(line.slice(1));
        }
      }

      files.push({
        path,
        additions: additions.join("\n"),
        deletions: deletions.join("\n"),
        patch: fileDiff,
      });
    }

    return files;
  }

  async stageFiles(files: string[]): Promise<void> {
    await this.git.add(files);
  }

  async getRecentCommits(count = 5): Promise<string[]> {
    const log = await this.git.log({ maxCount: count });
    return log.all.map((c) => `${c.hash.slice(0, 7)} ${c.message}`);
  }
}
