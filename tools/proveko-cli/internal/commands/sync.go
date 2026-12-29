package commands

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

func RunSync(root string, args []string) error {
	var serviceFilter string
	sdkOnly := false
	for i := 0; i < len(args); i++ {
		switch args[i] {
		case "--service":
			if i+1 < len(args) {
				i++
				serviceFilter = strings.TrimSpace(args[i])
			}
		case "--sdk-only":
			sdkOnly = true
		}
	}

	builderScript := os.Getenv("PROVEKO_MFE_BUILDER")
	if builderScript == "" {
		candidate := filepath.Clean(filepath.Join(root, "..", "..", "scriptsIA", "build_proveko_mfes.mjs"))
		if _, err := os.Stat(candidate); err == nil {
			builderScript = candidate
		}
	}
	if builderScript != "" {
		cmdArgs := []string{builderScript}
		if sdkOnly {
			cmdArgs = append(cmdArgs, "--sdk-only")
		} else if serviceFilter != "" {
			cmdArgs = append(cmdArgs, serviceFilter)
		}
		cmd := exec.Command("node", cmdArgs...)
		cmd.Dir = root
		cmd.Stdout = os.Stdout
		cmd.Stderr = os.Stderr
		if err := cmd.Run(); err != nil {
			return fmt.Errorf("sync MFE bundles failed: %w", err)
		}
	}

	if !sdkOnly && serviceFilter == "" {
		shellDir := filepath.Join(root, "core", "frontend-shell")
		if _, err := os.Stat(filepath.Join(shellDir, "package.json")); err == nil {
			cmd := exec.Command("npm", "run", "build")
			cmd.Dir = shellDir
			cmd.Stdout = os.Stdout
			cmd.Stderr = os.Stderr
			if err := cmd.Run(); err != nil {
				return fmt.Errorf("build core/frontend-shell failed: %w", err)
			}
		}
	}

	fmt.Println("[ok] sync completed")
	return nil
}
