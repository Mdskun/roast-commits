Name:           roast-commits
Version:        %{?roast_version}%{!?roast_version:0.2.0}
Release:        2%{?dist}
Summary:        Zero-dependency CLI that roasts shell commands and git commits

License:        MIT
URL:            https://github.com/Mdskun/roast-commits
Source0:        %{name}-%{version}.tar.gz
BuildArch:      noarch
BuildRequires:  nodejs >= 18
Requires:       nodejs >= 18
Requires:       git

%description
A zero-dependency Node.js CLI that roasts shell commands and git commits.
Includes command roasting, run-then-roast, shell hooks for bash/zsh, git history
and live watch modes, multi-provider LLM support with local fallback, and shell
completions.

%prep
%setup -q

%build
# no build step (plain ESM JavaScript)

%install
rm -rf %{buildroot}
mkdir -p %{buildroot}%{_libdir}/%{name}
mkdir -p %{buildroot}%{_bindir}
mkdir -p %{buildroot}%{_datadir}/bash-completion/completions
mkdir -p %{buildroot}%{_datadir}/zsh/site-functions
cp -r bin src completions package.json %{buildroot}%{_libdir}/%{name}/
case "%{_libdir}" in
  %{_prefix}/lib*) LIB_REL="../$(basename %{_libdir})/%{name}/bin/roast.js" ;;
  *) LIB_REL="%{_libdir}/%{name}/bin/roast.js" ;;
esac
ln -s "$LIB_REL" %{buildroot}%{_bindir}/roast
cp completions/roast.bash %{buildroot}%{_datadir}/bash-completion/completions/roast
cp completions/_roast %{buildroot}%{_datadir}/zsh/site-functions/_roast

%files
%license LICENSE
%doc README.md USAGE.md CHANGELOG.md
%{_libdir}/%{name}
%{_bindir}/roast
%{_datadir}/bash-completion/completions/roast
%{_datadir}/zsh/site-functions/_roast

%changelog
* Tue Dec 22 2026 Manthan D Soni <manthandsoni@gmail.com> - 0.2.0-2
- Ship only the `roast` executable (removed the `roast-commits` alias)
- Include USAGE.md in package docs

* Tue Dec 22 2026 Manthan D Soni <manthandsoni@gmail.com> - 0.2.0-1
- Generalized into a command roasting utility with bash/zsh hooks and completions
- Move git roasting under `roast git history` / `roast git live`

* Tue Dec 22 2026 Manthan D Soni <manthandsoni@gmail.com> - 0.1.0-1
- Initial package
