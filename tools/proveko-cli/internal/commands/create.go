package commands

import (
	"errors"
	"strings"
)

func RunCreate(root string, args []string) error {
	if len(args) == 0 {
		return errors.New("create requires one of: --microservice, --module, --migration")
	}
	for _, a := range args {
		switch {
		case a == "--microservice" || strings.HasPrefix(a, "--microservice="):
			return runCreateMicroservice(root, args)
		case a == "--module" || strings.HasPrefix(a, "--module="):
			return runCreateModule(root, args)
		case a == "--migration" || strings.HasPrefix(a, "--migration="):
			return runCreateMigration(root, args)
		}
	}
	return errors.New("create requires --microservice, --module, or --migration")
}
