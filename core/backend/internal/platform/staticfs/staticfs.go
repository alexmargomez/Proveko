package staticfs

import (
	"io/fs"
	"os"
	"path/filepath"
	"runtime"
	"strings"
)

func repoPublicDir() string {
	_, file, _, ok := runtime.Caller(0)
	if !ok {
		return "public"
	}
	return filepath.Clean(filepath.Join(filepath.Dir(file), "..", "..", "..", "..", "public"))
}

func Resolve() fs.FS {
	for _, key := range []string{"PUBLIC_DIR", "LIVE_STATIC_DIR"} {
		if v := strings.TrimSpace(os.Getenv(key)); v != "" {
			if info, err := os.Stat(v); err == nil && info.IsDir() {
				return os.DirFS(v)
			}
		}
	}
	for _, candidate := range []string{"/app/public", "public", "../public", repoPublicDir()} {
		if info, err := os.Stat(candidate); err == nil && info.IsDir() {
			return os.DirFS(candidate)
		}
	}
	return os.DirFS(repoPublicDir())
}
