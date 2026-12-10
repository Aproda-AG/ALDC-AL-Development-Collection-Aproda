import * as vscode from "vscode";
import { extensionUpdateChecksEnabled, startupCheckIntervalHours, startupChecksEnabled } from "./config";
import { resetLocalData } from "./commands/resetData";
import { checkForLayerUpdates, markStartupCheckComplete, shouldRunStartupCheck } from "./startup/check";
import { sequenceStartupChecks } from "./startup/sequence";
import { Logger } from "./log";
import { initializeProject } from "./commands/initProject";
import { LayerSource } from "./source/layerSource";
import { asMessage, runDoctor } from "./setup/doctor";
import { offerInitialSetup, runSetupWizard } from "./setup/wizard";
import { registerReadAldcConfigurationTool } from "./agent/readAldcConfigurationTool";
import { registerBcqualityTool } from "./agent/bcqualityTool";
import { installOrUpdateBcquality } from "./bcquality/install";
import { resolveTargetRepo } from "./env/gitRoot";
import { reconcileBcquality, reconcileBcqualityOnStartup } from "./workspace/bcqualityRoot";
import { openGettingStarted, openWalkthrough } from "./commands/gettingStarted";
import { validateInstallation } from "./commands/validate";
import { showBcqualityStatus } from "./commands/bcqualityStatus";
import { checkForExtensionUpdates, shouldRunExtensionUpdateCheck } from "./commands/extensionUpdate";
import { hasInitializedAlProject, offerRepositoryInitialization } from "./startup/repositoryInitialization";
import { checkBcqualitySelfHeal } from "./startup/bcqualityHealth";
import { copyAdoCliSetupCommand } from "./commands/copyAdoCliSetupCommand";
import { copyRecommendedMcpServers } from "./commands/copyRecommendedMcpServers";
import { BcqualityStatusBar } from "./status/bcqualityStatusBar";
import { registerAlMcp } from "./alMcp/register";
import { isAlWorkspace } from "./workspace/alWorkspace";
import { registerExternalFileSystemProvider } from "./external/externalFileSystemProvider";
import { revealBcqualityClone } from "./commands/revealBcqualityClone";
import { warnInvalidExplicitCandidates } from "./bcquality/invalidExplicit";

export function activate(context: vscode.ExtensionContext): void {
  const logger = new Logger();
  const layerSource = new LayerSource(context, logger);
  let startupCheck: Promise<void> | undefined;
  context.subscriptions.push(logger);
  registerBcqualityTool(context);
  const alMcpProvider = registerAlMcp(context, logger);
  registerReadAldcConfigurationTool(context, () => alMcpProvider.isStartRequested());
  // Unconditional (even with autoReconcile off): serving changes nothing on disk unless the user writes through it.
  const externalProvider = registerExternalFileSystemProvider(context, logger);

  const bcqualityStatusBar = new BcqualityStatusBar();
  let reconcileRunning = false;
  context.subscriptions.push(bcqualityStatusBar);
  context.subscriptions.push(vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration("aprodaAldc.bcquality") || event.affectsConfiguration("aprodaAldc.external")) {
      void bcqualityStatusBar.refresh();
    }
    if (event.affectsConfiguration("aprodaAldc.external.mount") || event.affectsConfiguration("aprodaAldc.bcquality.path")) {
      externalProvider.refresh();
      // Once per change; the guard stops a reconcile-triggered change from re-entering.
      if (!reconcileRunning) {
        reconcileRunning = true;
        void (async () => {
          try {
            const repositoryRoot = await resolveTargetRepo();
            if (repositoryRoot) {
              await reconcileBcqualityOnStartup(repositoryRoot, logger, () => externalProvider.refresh());
            } else {
              logger.info("Reconcile skipped after a settings change: no target repository resolved.");
            }
          } catch (error) {
            logger.error(asMessage(error));
          } finally {
            reconcileRunning = false;
            void bcqualityStatusBar.refresh();
          }
        })();
      }
    }
    if (event.affectsConfiguration("aprodaAldc.bcquality.path")) {
      void warnInvalidExplicitCandidates(logger, undefined, context.globalState);
    }
  }));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.revealBcqualityClone", (arg?: vscode.Uri) => revealBcqualityClone(externalProvider, arg)));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.revealExternalPath", (arg?: vscode.Uri) => revealBcqualityClone(externalProvider, arg)));
  context.subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(() => void bcqualityStatusBar.refresh()));

  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.showLog", () => logger.show()));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.doctor", () => runDoctor(context, logger, layerSource)));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.setup", async () => {
    if (await runSetupWizard(context, logger, layerSource)) {
      await offerRepositoryInitialization(context, logger, layerSource);
    }
  }));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.initProject", async () => {
    await initializeProject(layerSource, logger, false);
    // The toolkit (aldc.yaml, the AL MCP starter) may have appeared: let VS Code re-ask for the server definition.
    alMcpProvider.scheduleRefresh();
  }));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.previewChanges", () => initializeProject(layerSource, logger, true)));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.checkForUpdates", () => checkForLayerUpdates(context, logger, true)));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.checkExtensionUpdates", () => checkForExtensionUpdates(context, logger, true)));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.installBcQuality", async () => {
    try {
      const bcqualityRoot = await installOrUpdateBcquality(logger);
      const repositoryRoot = await resolveTargetRepo();
      if (bcqualityRoot && repositoryRoot) {
        await reconcileBcquality(repositoryRoot, bcqualityRoot, logger, () => externalProvider.refresh());
      }
    } catch (error) {
      logger.error(asMessage(error));
      void vscode.window.showErrorMessage(`Aproda ALDC BCQuality install failed: ${asMessage(error)}`, "Show Log").then((selection) => {
        if (selection === "Show Log") {
          logger.show();
        }
      });
    } finally {
      externalProvider.refresh();
      void bcqualityStatusBar.refresh();
    }
  }));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.showBcQualityStatus", () => showBcqualityStatus()));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.openWalkthrough", () => openWalkthrough()));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.gettingStarted", () => openGettingStarted()));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.validate", () => validateInstallation(logger)));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.copyAdoCliSetupCommand", () => copyAdoCliSetupCommand()));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.copyRecommendedMcpServers", () => copyRecommendedMcpServers()));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.resetData", () => resetLocalData(context, layerSource, logger, () => startupCheck)));
  context.subscriptions.push(vscode.commands.registerCommand("aprodaAldc.repairCache", async () => {
    try {
      await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: "Repairing Aproda ALDC toolkit cache" }, () => layerSource.repair());
      void vscode.window.showInformationMessage("Aproda ALDC toolkit cache is ready.");
    } catch (error) {
      logger.error(asMessage(error));
      void vscode.window.showErrorMessage(`Aproda ALDC cache repair failed: ${asMessage(error)}`, "Show Log").then((selection) => {
        if (selection === "Show Log") {
          logger.show();
        }
      });
    }
  }));

  logger.info("Aproda ALDC extension activated.");
  // Started here but awaited only by the layer check below: the status bar, self-heal and initial
  // setup must not wait on a notification the user may leave open.
  // The `.catch` is load-bearing, not decoration: a cancelled re-authentication inside
  // checkForExtensionUpdates' own retry path rejects after its error UI has already run.
  const extensionUpdateCheck = extensionUpdateChecksEnabled() && shouldRunExtensionUpdateCheck(context, startupCheckIntervalHours())
    ? checkForExtensionUpdates(context, logger, false).catch(() => undefined)
    : Promise.resolve();
  void startWorkspaceLifecycle();

  async function startWorkspaceLifecycle(): Promise<void> {
    const isAlProject = isAlWorkspace();
    const isInitializedProject = await hasInitializedAlProject();
    await vscode.commands.executeCommand("setContext", "aprodaAldc.isAlProject", isAlProject);
    bcqualityStatusBar.setVisible(isAlProject);
    if (isAlProject) {
      void bcqualityStatusBar.refresh();
      void warnInvalidExplicitCandidates(logger, undefined, context.globalState);
      void checkBcqualitySelfHeal(context);
    }
    const setupCompleted = await offerInitialSetup(context);
    if (!setupCompleted) {
      logger.info("Reconcile skipped: initial setup not completed (Get Started).");
      return;
    }
    if (isAlProject && !isInitializedProject) {
      logger.info("Reconcile skipped: AL project without ALDC initialization (aldc.yaml not found).");
      await offerRepositoryInitialization(context, logger, layerSource);
      return;
    }
    // Ordering, not a race: until now the correct order only held because the extension check happened
    // to be the shorter path. See sequenceStartupChecks for why it must hold.
    const repoRoot = isInitializedProject ? await resolveTargetRepo() : undefined;
    if (repoRoot) {
      await reconcileBcqualityOnStartup(repoRoot, logger, () => externalProvider.refresh());
    } else {
      logger.info(isInitializedProject
        ? "Reconcile skipped: no target repository resolved."
        : "Reconcile skipped: no initialized ALDC project in this window.");
    }
    startupCheck = sequenceStartupChecks(
      extensionUpdateCheck,
      () => isInitializedProject && !!repoRoot && startupChecksEnabled() && shouldRunStartupCheck(context, repoRoot, startupCheckIntervalHours()),
      () => checkForLayerUpdates(context, logger, false).finally(() => markStartupCheckComplete(context, repoRoot!))
    );
  }
}

export function deactivate(): void {
  // VS Code disposes subscriptions registered by activate.
}
