import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const sourceDirectories = [
    "api",
    "app",
    "components",
    "config",
    "context",
    "hooks",
    "landing",
    "pages",
    "utils",
];
const extensions = ["", ".js", ".jsx", ".ts", ".tsx", ".json", ".css", ".scss"];

function sourceFiles(directory: string): string[] {
    if (!fs.existsSync(directory)) return [];
    return fs
        .readdirSync(directory, { withFileTypes: true })
        .flatMap((entry) => {
            const filename = path.join(directory, entry.name);
            return entry.isDirectory()
                ? sourceFiles(filename)
                : /\.[jt]sx?$/.test(entry.name)
                ? [filename]
                : [];
        });
}

function existingModule(filename: string): boolean {
    return (
        extensions.some((extension) => {
            const candidate = filename + extension;
            return fs.existsSync(candidate) && fs.statSync(candidate).isFile();
        }) ||
        extensions
            .slice(1)
            .some((extension) =>
                fs.existsSync(path.join(filename, "index" + extension))
            )
    );
}

const missingImports: string[] = [];
const missingAssets: string[] = [];

for (const filename of sourceDirectories.flatMap((directory) =>
    sourceFiles(path.join(root, directory))
)) {
    const source = ts.createSourceFile(
        filename,
        fs.readFileSync(filename, "utf8"),
        ts.ScriptTarget.Latest,
        true
    );
    const relative = path.relative(root, filename);
    const visit = (node: ts.Node) => {
        let specifier: string | undefined;
        if (
            (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
            node.moduleSpecifier &&
            ts.isStringLiteral(node.moduleSpecifier)
        ) {
            specifier = node.moduleSpecifier.text;
        } else if (
            ts.isCallExpression(node) &&
            node.arguments[0] &&
            ts.isStringLiteral(node.arguments[0]) &&
            (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
                (ts.isIdentifier(node.expression) &&
                    node.expression.text === "require"))
        ) {
            specifier = node.arguments[0].text;
        }
        if (specifier?.startsWith(".") || specifier?.startsWith("/")) {
            const target = specifier.startsWith("/")
                ? path.join(root, specifier)
                : path.resolve(path.dirname(filename), specifier);
            if (!existingModule(target))
                missingImports.push(`${relative}: ${specifier}`);
        }
        if (
            ts.isStringLiteral(node) ||
            ts.isNoSubstitutionTemplateLiteral(node)
        ) {
            const asset = node.text.split(/[?#]/)[0];
            if (
                asset.startsWith("/") &&
                !asset.startsWith("//") &&
                /\.(svg|png|jpe?g|ico|webp|gif)$/.test(asset) &&
                !asset.startsWith("/public/") &&
                !fs.existsSync(path.join(root, "public", asset))
            ) {
                missingAssets.push(`${relative}: ${asset}`);
            }
        }
        ts.forEachChild(node, visit);
    };
    visit(source);
}

describe("local imports and static assets", () => {
    it("resolves every relative application import, including lazy imports", () => {
        expect(missingImports).toEqual([]);
    });

    it("preserves public images referenced by application URLs", () => {
        expect(missingAssets).toEqual([]);
    });

    it("preserves installable PWA icons and the browser's implicit favicon", () => {
        const manifest = JSON.parse(
            fs.readFileSync(path.join(root, "public/manifest.json"), "utf8")
        );
        expect(manifest.icons.length).toBeGreaterThan(0);
        for (const icon of manifest.icons) {
            expect(
                fs.existsSync(path.join(root, "public", icon.src)),
                icon.src
            ).toBe(true);
        }
        expect(fs.existsSync(path.join(root, "public/favicon.ico"))).toBe(true);
    });
});
