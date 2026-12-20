{
  description = "Local cache companion service for the Bibilili browser extension";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
  };

  outputs = { self, nixpkgs }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "aarch64-darwin"
        "x86_64-darwin"
      ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
      cargoToml = builtins.fromTOML (builtins.readFile ./bibilili-cache/Cargo.toml);

      mkBibililiCache = pkgs:
        pkgs.rustPlatform.buildRustPackage {
          pname = cargoToml.package.name;
          version = cargoToml.package.version;
          src = ./bibilili-cache;
          cargoLock.lockFile = ./bibilili-cache/Cargo.lock;
          nativeBuildInputs = [ pkgs.makeWrapper ];
          postInstall = ''
            wrapProgram $out/bin/bibilili-cache \
              --prefix PATH : ${pkgs.lib.makeBinPath [ pkgs.yt-dlp pkgs.ffmpeg ]}
          '';
          doInstallCheck = true;
          installCheckPhase = ''
            runHook preInstallCheck
            grep -Fq "${pkgs.yt-dlp}/bin" "$out/bin/bibilili-cache"
            grep -Fq "${pkgs.ffmpeg}/bin" "$out/bin/bibilili-cache"
            "$out/bin/bibilili-cache" --help | grep -Fq "bibilili-cache ${cargoToml.package.version}"
            token="$("$out/bin/bibilili-cache" token --data-dir "$TMPDIR/nix-install-check")"
            test "''${#token}" -eq 64
            runHook postInstallCheck
          '';
          meta = {
            description = cargoToml.package.description;
            homepage = "https://github.com/LighghtEeloo/bibilili";
            license = pkgs.lib.licenses.mit;
            platforms = pkgs.lib.platforms.unix;
            mainProgram = "bibilili-cache";
          };
        };

      homeModule =
        { config, lib, pkgs, ... }:
        let
          cfg = config.services.bibilili-cache;
          defaultPackage =
            self.packages.${pkgs.stdenv.hostPlatform.system}.bibilili-cache
              or (mkBibililiCache pkgs);
          execArgs =
            [
              (lib.getExe cfg.package)
              "serve"
              "--port"
              (toString cfg.port)
            ]
            ++ lib.optionals (cfg.dataDir != null) [
              "--data-dir"
              cfg.dataDir
            ];
          systemdExecStart = builtins.replaceStrings [ "%" ] [ "%%" ] (lib.escapeShellArgs execArgs);
        in
        {
          options.services.bibilili-cache = {
            enable = lib.mkEnableOption "Bibilili local cache companion service";

            package = lib.mkOption {
              type = lib.types.package;
              default = defaultPackage;
              defaultText = lib.literalExpression "inputs.bibilili.packages.\${pkgs.stdenv.hostPlatform.system}.bibilili-cache";
              description = "The bibilili-cache package to run.";
            };

            port = lib.mkOption {
              type = lib.types.ints.between 1024 65535;
              default = 47123;
              description = "Loopback TCP port on 127.0.0.1 for the local cache HTTP API.";
            };

            dataDir = lib.mkOption {
              type = lib.types.nullOr lib.types.str;
              default = null;
              example = "/home/user/.local/share/bibilili-cache";
              description = "Optional data directory override for the pairing token, config, and queue.";
            };
          };

          config = lib.mkIf cfg.enable (lib.mkMerge [
            (lib.mkIf pkgs.stdenv.hostPlatform.isLinux {
              systemd.user.services.bibilili-cache = {
                Unit = {
                  Description = "Bibilili local cache service";
                  After = [ "network.target" ];
                };
                Service = {
                  Type = "simple";
                  ExecStart = systemdExecStart;
                  Restart = "on-failure";
                  RestartSec = 3;
                };
                Install = {
                  WantedBy = [ "default.target" ];
                };
              };
            })

            (lib.mkIf pkgs.stdenv.hostPlatform.isDarwin {
              launchd.agents.bibilili-cache = {
                enable = true;
                config = {
                  ProgramArguments = execArgs;
                  RunAtLoad = true;
                  KeepAlive = true;
                };
              };
            })
          ]);
        };
    in
    {
      overlays.default = final: _prev: {
        bibilili-cache = mkBibililiCache final;
      };

      packages = forAllSystems (pkgs:
        let
          bibilili-cache = mkBibililiCache pkgs;
        in
        {
          inherit bibilili-cache;
          default = bibilili-cache;
        }
      );

      apps = forAllSystems (pkgs: {
        default = {
          type = "app";
          program = "${self.packages.${pkgs.stdenv.hostPlatform.system}.bibilili-cache}/bin/bibilili-cache";
        };
      });

      checks = forAllSystems (pkgs:
        let
          overlayPkg = (pkgs.extend self.overlays.default).bibilili-cache;
          expectedBin = pkgs.lib.getExe self.packages.${pkgs.stdenv.hostPlatform.system}.bibilili-cache;
          evaluatedHome = pkgs.lib.evalModules {
            modules = [
              homeModule
              {
                options = {
                  systemd.user.services = pkgs.lib.mkOption {
                    type = pkgs.lib.types.attrsOf pkgs.lib.types.anything;
                    default = { };
                  };
                  launchd.agents = pkgs.lib.mkOption {
                    type = pkgs.lib.types.attrsOf pkgs.lib.types.anything;
                    default = { };
                  };
                };
                config = {
                  _module.args = { inherit pkgs; };
                  services.bibilili-cache = {
                    enable = true;
                    port = 47125;
                    dataDir = "/var/lib/bibilili-cache";
                  };
                };
              }
            ];
          };
          expectedArgs = [
            expectedBin
            "serve"
            "--port"
            "47125"
            "--data-dir"
            "/var/lib/bibilili-cache"
          ];
          homeCheckOk =
            if pkgs.stdenv.hostPlatform.isLinux then
              evaluatedHome.config.systemd.user.services.bibilili-cache.Service.ExecStart
              == pkgs.lib.escapeShellArgs expectedArgs
            else
              evaluatedHome.config.launchd.agents.bibilili-cache.config.ProgramArguments
              == expectedArgs;
        in
        {
          bibilili-cache = overlayPkg;
          home-module =
            assert homeCheckOk;
            pkgs.runCommand "bibilili-cache-home-module-check" { } "touch $out";
        }
      );

      homeModules.default = homeModule;
      homeManagerModules.default = homeModule;
    };
}
