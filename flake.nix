{
  description = "Local cache companion service for the Bibilili browser extension";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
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
          meta = {
            description = cargoToml.package.description;
            homepage = "https://github.com/LighghtEeloo/bibilili";
            license = pkgs.lib.licenses.mit;
            mainProgram = "bibilili-cache";
          };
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

      checks = forAllSystems (pkgs: {
        bibilili-cache = self.packages.${pkgs.stdenv.hostPlatform.system}.bibilili-cache;
      });

      homeManagerModules.default =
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
            (lib.mkIf pkgs.stdenv.isLinux {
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

            (lib.mkIf pkgs.stdenv.isDarwin {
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
    };
}
