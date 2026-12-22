#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NAME="roast-commits"
VERSION="$(node -p "require('$ROOT/package.json').version")"
TOPDIR="${HOME}/rpmbuild"
TARBALL="${TOPDIR}/SOURCES/${NAME}-${VERSION}.tar.gz"

command -v rpmbuild >/dev/null 2>&1 || { echo "rpmbuild not found (install: sudo dnf install rpm-build)"; exit 1; }

mkdir -p "${TOPDIR}"/{BUILD,RPMS,SOURCES,SPECS,SRPMS}
tar --transform "s,^,${NAME}-${VERSION}/," -czf "${TARBALL}" \
  -C "${ROOT}" bin src completions package.json LICENSE CHANGELOG.md README.md USAGE.md packaging/rpm/roast-commits.spec
cp "${ROOT}/packaging/rpm/roast-commits.spec" "${TOPDIR}/SPECS/"

rpmbuild -ba "${TOPDIR}/SPECS/roast-commits.spec" \
  --define "_topdir ${TOPDIR}" \
  --define "roast_version ${VERSION}"

echo
echo "Built RPMs:"
ls -1 "${TOPDIR}"/RPMS/noarch/${NAME}-${VERSION}-*.rpm
