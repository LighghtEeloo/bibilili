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
    in
    {
      packages = forAllSystems (pkgs:
        let
          bibilili-cache = pkgs.rustPlatform.buildRustPackage {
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
              mainProgram = "bibilili-cache";
            };
          };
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
    };
}
