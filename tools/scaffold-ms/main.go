package main

import (
	"flag"
	"fmt"
	"os"
	"os/exec"
)

func main() {
	name := flag.String("name", "", "microservice name")
	title := flag.String("title", "", "display title")
	icon := flag.String("icon", "", "service icon")
	flag.Parse()

	if *name == "" {
		fmt.Println("Use the official CLI: ./proveko create --microservice new \"<name>\" [--title \"...\"] [--icon \"...\"]")
		os.Exit(1)
	}
	args := []string{"create", "--microservice", "new", *name}
	if *title != "" {
		args = append(args, "--title", *title)
	}
	if *icon != "" {
		args = append(args, "--icon", *icon)
	}
	cmd := exec.Command("./proveko", args...)
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr
	if err := cmd.Run(); err != nil {
		fmt.Fprintf(os.Stderr, "delegate to ./proveko failed: %v\n", err)
		os.Exit(1)
	}
}
