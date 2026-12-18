import { homedir } from "node:os";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  adoptDefinitionForWork,
  authorizeSkillPlan,
  hash,
  readSkillProject,
  saveSkillDefinition,
  selectSkillDefinition,
  skillMetadataPath,
} from "voidra";
import { configureSkillInstructions } from "./init.ts";
import { installedSkillInventory } from "./skill-inventory.ts";
import {
  findSkillRules,
  promoteSkillAnswer,
  revokeSkillRule,
} from "./skill-memory.ts";
import {
  beginSkillStage,
  finishSkillStage,
  reconcileSkillWork,
  recoverSkillStage,
} from "./skill-stage.ts";

export async function runSkillRuntime(
  args: string[],
  cwd: string,
  discoverOwner: () => Promise<number>,
) {
  const [verb, ...rest] = args;
  if (!verb || verb === "--help" || verb === "help")
    return "skill start --id ID --revision HASH [--owner PID] [--input JSON_PATH_ARRAY]; finish --token TOKEN --input JSON_REPORT; recover --token TOKEN; authorize --id ID --revision HASH [--by USER | --basis AUTO_REASON]; setup; inventory --client codex|claude; memory-list; memory-revoke --id RULE --by USER; memory-promote --id ID --question ID --input SCOPE; workflow-show; workflow-save --revision HASH --input DEFINITION; workflow-adopt --id ID --revision HASH --workflow HASH --step STEP; reconcile --id ID --revision HASH. All accept --project DIR.";

  const { values } = parseArgs({
    args: rest,
    strict: true,
    options: {
      project: { type: "string" },
      client: { type: "string" },
      workflow: { type: "string" },
      step: { type: "string" },
      id: { type: "string" },
      revision: { type: "string" },
      input: { type: "string" },
      by: { type: "string" },
      owner: { type: "string" },
      token: { type: "string" },
      question: { type: "string" },
      basis: { type: "string" },
    },
  });
  const root = resolve(cwd, values.project ?? ".");
  const requireFlag = (key: keyof typeof values) => {
    const value = values[key];
    if (!value) throw new Error(`Supply --${key}`);
    return value;
  };
  const input = (): unknown => JSON.parse(requireFlag("input"));
  const by = values.by ?? "Coding agent";
  if (verb === "start") {
    const raw = values.input === undefined ? [] : input();
    if (!Array.isArray(raw) || raw.some((path) => typeof path !== "string"))
      throw new Error("Expected an array of source paths");
    return beginSkillStage(
      root,
      requireFlag("id"),
      requireFlag("revision"),
      values.owner ? Number(values.owner) : await discoverOwner(),
      raw,
    );
  }
  if (verb === "finish")
    return finishSkillStage(root, requireFlag("token"), by, input());
  if (verb === "recover")
    return recoverSkillStage(root, requireFlag("token"), by);
  if (verb === "authorize") {
    if (!values.basis && !values.by)
      throw new Error("Supply the person's identity for an explicit approval");
    return authorizeSkillPlan(
      root,
      requireFlag("id"),
      requireFlag("revision"),
      by,
      values.basis,
    );
  }
  if (verb === "setup")
    return { paths: await configureSkillInstructions(root) };
  if (verb === "inventory") {
    const client = requireFlag("client");
    if (client !== "codex" && client !== "claude")
      throw new Error("Specify codex or claude");
    return installedSkillInventory(root, homedir(), client);
  }
  if (verb === "memory-list") {
    const project = await readSkillProject(root);
    return findSkillRules(
      homedir(),
      project.metadata?.project.id ?? "",
      values.question,
    );
  }
  if (verb === "memory-revoke")
    return revokeSkillRule(homedir(), requireFlag("id"), requireFlag("by"));
  if (verb === "memory-promote")
    return promoteSkillAnswer(
      root,
      homedir(),
      requireFlag("id"),
      requireFlag("question"),
      input(),
    );
  if (verb === "workflow-show") {
    const project = await readSkillProject(root);
    return {
      definition: selectSkillDefinition(project.metadata?.skillWorkflow),
      revision: hash(project.files.get(skillMetadataPath) ?? ""),
    };
  }
  if (verb === "reconcile")
    return reconcileSkillWork(
      root,
      requireFlag("id"),
      requireFlag("revision"),
      by,
    );
  if (verb === "workflow-adopt")
    return adoptDefinitionForWork(
      root,
      requireFlag("id"),
      requireFlag("revision"),
      requireFlag("workflow"),
      requireFlag("step"),
      by,
    );
  if (verb === "workflow-save")
    return saveSkillDefinition(root, requireFlag("revision"), input());
  throw new Error(
    "Use skill start, finish, recover, authorize, memory-list, memory-promote, workflow-show or workflow-save",
  );
}
