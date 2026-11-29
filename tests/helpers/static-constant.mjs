import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

// Inspect private literal tables without exporting them from production or
// copying their values into tests. Unsupported expressions fail explicitly.
export function staticConstant(filename, name) {
  const source = ts.createSourceFile(filename, readFileSync(filename, "utf8"), ts.ScriptTarget.Latest, true);
  const declarations = source.statements.filter(ts.isVariableStatement)
    .flatMap(statement => [...statement.declarationList.declarations]);
  const declaration = declarations.find(node => ts.isIdentifier(node.name) && node.name.text === name);
  assert.ok(declaration?.initializer, `${filename}: missing ${name}`);
  function literal(node) {
    if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return literal(node.expression);
    if (ts.isStringLiteral(node)) return node.text;
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (node.kind === ts.SyntaxKind.NullKeyword) return null;
    if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
    if (ts.isObjectLiteralExpression(node)) return Object.fromEntries(node.properties.map(property => {
      assert.ok(ts.isPropertyAssignment(property) && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)), `${name}: expected literal property`);
      return [property.name.text, literal(property.initializer)];
    }));
    assert.fail(`${filename}: ${name} contains a non-literal expression: ${node.getText(source)}`);
  }
  return literal(declaration.initializer);
}
