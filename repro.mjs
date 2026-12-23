// Compares the jars Gradle resolves with the packages snyk-gradle-plugin reports.
// Exits with 0 when every jar is reported, and with 2 when any is missing.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { inspect } from 'snyk-gradle-plugin';

const root = import.meta.dirname;
const gradle = (...args) =>
  execFileSync('./gradlew', args, { cwd: root, encoding: 'utf8' });

const pkg = `${root}/node_modules/snyk-gradle-plugin/package.json`;
const plugin = JSON.parse(readFileSync(pkg)).version;
const [, version] = gradle('--version').match(/^Gradle ([\d.]+)/m);
console.log(`Gradle ${version}, snyk-gradle-plugin ${plugin}`);

let missing = 0;
for (const subProject of ['okhttp', 'mysql']) {
  const jars = gradle('-q', `:${subProject}:runtimeJars`)
    .split('\n')
    .filter((line) => line.startsWith('JAR '))
    .map((line) => line.slice(4))
    .sort();

  const { dependencyGraph } = await inspect(root, 'build.gradle', {
    subProject,
    'configuration-matching': '^runtimeClasspath$',
  });
  const reported = new Set(
    dependencyGraph.getDepPkgs().map((dep) => `${dep.name}:${dep.version}`),
  );
  const lost = jars.filter((jar) => !reported.has(jar));
  missing += lost.length;

  console.log(
    `\n${subProject}: Snyk reports ${jars.length - lost.length} of ${jars.length} jars`,
  );
  for (const jar of jars) {
    console.log(`  ${lost.includes(jar) ? 'MISSING ' : 'reported'}  ${jar}`);
  }
}
process.exitCode = missing ? 2 : 0;
