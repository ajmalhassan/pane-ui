import { readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import postcss from "postcss";

const packageDir = fileURLToPath(
  new URL("../packages/react/", import.meta.url),
);

function text(node) {
  return node?.getText().replace(/\s+/g, " ");
}

function byName(first, second) {
  return first < second ? -1 : first > second ? 1 : 0;
}

function referenceName(node) {
  if (ts.isTypeReferenceNode(node)) return text(node.typeName);
  if (ts.isImportTypeNode(node)) return text(node.qualifier);
}

function intersectionParts(node) {
  return ts.isIntersectionTypeNode(node) ? node.types : [node];
}

export function generateApiManifest() {
  const pkg = JSON.parse(
    readFileSync(resolve(packageDir, "package.json"), "utf8"),
  );
  const entryPath = resolve(packageDir, pkg.types);
  const dist = dirname(entryPath);
  const program = ts.createProgram([entryPath], {
    module: ts.ModuleKind.NodeNext,
    strict: true,
    skipLibCheck: true,
    types: [],
  });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(entryPath);
  const module = source && checker.getSymbolAtLocation(source);
  if (!module)
    throw new Error(
      `Build ${pkg.name} declarations before generating the API manifest.`,
    );

  const isLocal = (node) =>
    node.getSourceFile().fileName.startsWith(dist + sep);
  const display = ts.displayPartsToString;
  const typeString = (type, site) =>
    checker.typeToString(type, site, ts.TypeFormatFlags.NoTruncation);
  const clientFiles = new Map();

  function isClient(declaration) {
    const path = declaration
      .getSourceFile()
      .fileName.replace(/\.d\.ts$/, ".js");
    if (!clientFiles.has(path)) {
      const runtime = readFileSync(path, "utf8");
      clientFiles.set(path, /^["']use client["'];/.test(runtime));
    }
    return clientFiles.get(path);
  }

  function documentation(symbol) {
    const description = display(symbol.getDocumentationComment(checker));
    const defaultTag = symbol
      .getJsDocTags(checker)
      .find(({ name }) => name === "default" || name === "defaultValue");
    return {
      description: description || undefined,
      default: defaultTag && display(defaultTag.text),
    };
  }

  // Keep the authored types of library props and omit the expanded React DOM surface.
  function describeProps(type, site, rootName) {
    const props = [];
    const nativeTypes = new Set();
    for (const prop of checker.getPropertiesOfType(type)) {
      if (prop.name === "ref") continue;
      const declarations = prop.getDeclarations() ?? [];
      const local = declarations.filter(isLocal);
      if (!local.length) {
        for (const declaration of declarations) {
          const owner = declaration.parent;
          if (ts.isInterfaceDeclaration(owner))
            nativeTypes.add(owner.name.text);
        }
        continue;
      }

      const [declaration] = local;
      const owner = declaration.parent;
      const ownerName = ts.isInterfaceDeclaration(owner)
        ? owner.name.text
        : undefined;
      const required = !(prop.flags & ts.SymbolFlags.Optional);
      const propTypes = new Set(
        local
          .filter((entry) => ts.isPropertySignature(entry))
          .map((entry) => text(entry.type))
          .filter(Boolean),
      );
      props.push({
        name: prop.name,
        type: propTypes.size
          ? [...propTypes].join(" | ")
          : typeString(checker.getTypeOfSymbolAtLocation(prop, site), site),
        required,
        inheritedFrom: ownerName === rootName ? undefined : ownerName,
        ...documentation(prop),
      });
    }
    return {
      props: props.sort((first, second) => byName(first.name, second.name)),
      nativeProps: nativeTypes.size
        ? { inheritedFrom: [...nativeTypes].sort(byName) }
        : undefined,
    };
  }

  const exports = Object.create(null);
  for (const exported of checker
    .getExportsOfModule(module)
    .sort((first, second) => byName(first.name, second.name))) {
    const symbol =
      exported.flags & ts.SymbolFlags.Alias
        ? checker.getAliasedSymbol(exported)
        : exported;
    const declaration =
      symbol.valueDeclaration ?? symbol.getDeclarations()?.[0];
    if (!declaration)
      throw new Error(`Missing declaration for ${exported.name}`);

    const declaredIn = relative(dist, declaration.getSourceFile().fileName)
      .split(sep)
      .join("/");
    if (!isLocal(declaration))
      throw new Error(
        `Expected a declaration inside dist for ${exported.name}`,
      );
    const common = { declaredIn, ...documentation(symbol) };

    if (!(symbol.flags & ts.SymbolFlags.Value)) {
      exports[exported.name] = {
        kind: "type",
        ...common,
        declaration: declaration.getText(),
      };
      continue;
    }

    const valueType = checker.getTypeOfSymbolAtLocation(symbol, declaration);
    const callable = valueType.getCallSignatures();
    const annotation = declaration.type;
    const forwardRef =
      annotation && referenceName(annotation) === "ForwardRefExoticComponent";
    const renderFunction =
      callable.length > 0 &&
      /^[A-Z]/.test(exported.name) &&
      annotation &&
      referenceName(annotation) === "JSX.Element";
    if (forwardRef || renderFunction) {
      const typeNode = forwardRef
        ? annotation.typeArguments[0]
        : declaration.parameters[0]?.type;
      const parts = typeNode ? intersectionParts(typeNode) : [];
      const refPart = parts.find(
        (part) => referenceName(part) === "RefAttributes",
      );
      const propsParts = parts.filter((part) => part !== refPart);
      const parameter = callable[0]?.getParameters()[0];
      const propsType =
        parameter && checker.getTypeOfSymbolAtLocation(parameter, declaration);

      exports[exported.name] = {
        kind: "component",
        ...common,
        client: isClient(declaration),
        propsType: propsParts.map(text).join(" & ") || undefined,
        ref: text(refPart?.typeArguments[0]),
        ...(propsType
          ? describeProps(
              propsType,
              declaration,
              propsParts.length === 1
                ? referenceName(propsParts[0])
                : undefined,
            )
          : { props: [] }),
        propVariants: propsType?.isUnion()
          ? propsType.types.map(
              (variant) => describeProps(variant, declaration).props,
            )
          : undefined,
      };
    } else if (callable.length) {
      exports[exported.name] = {
        kind: "function",
        ...common,
        client: isClient(declaration),
        signatures: callable.map((signature) =>
          checker.signatureToString(
            signature,
            declaration,
            ts.TypeFormatFlags.NoTruncation,
          ),
        ),
      };
    } else {
      exports[exported.name] = {
        kind: "value",
        ...common,
        client: isClient(declaration),
        type: typeString(valueType, declaration),
      };
    }
  }

  // Expose the same base values a Theme applies, without duplicating the CSS.
  const themeDefaults = {};
  const sheet = postcss.parse(
    readFileSync(resolve(dist, "styles.css"), "utf8"),
  );
  sheet.walkRules(":where(.wp-theme)", (rule) => {
    if (rule.parent?.type !== "root") return;
    rule.walkDecls(/^--wp-/, ({ prop, value }) => {
      themeDefaults[prop] = value;
    });
  });
  return {
    schemaVersion: 1,
    themeDefaults,
    package: pkg.name,
    version: pkg.version,
    styles: Object.keys(pkg.exports)
      .filter((name) => name.endsWith(".css"))
      .sort(byName)
      .map((name) => `${pkg.name}/${name.slice(2)}`),
    exports,
  };
}

export function writeApiManifest() {
  writeFileSync(resolve(packageDir, "dist/api.json"), serializeManifest());
}

function serializeManifest() {
  return JSON.stringify(generateApiManifest(), null, 2) + "\n";
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  if (process.argv.includes("--stdout"))
    process.stdout.write(serializeManifest());
  else writeApiManifest();
}
