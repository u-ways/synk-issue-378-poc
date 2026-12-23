# snyk-gradle-plugin skips the dependencies of a module that has no jar

Some modules publish no jar and only point to the module that has it. `snyk-gradle-plugin` skips such a module **and everything below it**, so real runtime jars are never scanned. Reported in [snyk-gradle-plugin#378](https://github.com/snyk/snyk-gradle-plugin/issues/378), with a fix in [#379](https://github.com/snyk/snyk-gradle-plugin/pull/379).

![Gradle resolves six jars, one with a High advisory. snyk-gradle-plugin reports none of them](docs/dependency-graph.png)

## Run it

You need Node.js 22 or later and Java 17 or later. You do not need a Snyk account.

```sh
npm ci
npm run repro
```

```text
Gradle 9.9.4, snyk-gradle-plugin 7.1.13

okhttp: Snyk reports 0 of 4 jars
  MISSING   com.squareup.okhttp3:okhttp-jvm:5.3.2
  MISSING   com.squareup.okio:okio-jvm:3.16.4
  MISSING   org.jetbrains.kotlin:kotlin-stdlib:2.2.21
  MISSING   org.jetbrains:annotations:13.0

mysql: Snyk reports 0 of 2 jars
  MISSING   com.google.protobuf:protobuf-java:3.21.9
  MISSING   com.mysql:mysql-connector-j:8.0.33
```

The second case hides a jar with a High advisory, [CVE-2023-22102](https://github.com/advisories/GHSA-m6vm-37g8-gqvh).

## Try the fix

This replaces the plugin's Gradle script with [the fixed one](https://github.com/u-ways/snyk-gradle-plugin/commit/a96646a5c0b09bdeb64523bec963d8244d618758):

```sh
npm run apply-fix
npm run repro
```

```text
Gradle 9.9.4, snyk-gradle-plugin 7.1.13

okhttp: Snyk reports 4 of 4 jars
  reported  com.squareup.okhttp3:okhttp-jvm:5.3.2
  reported  com.squareup.okio:okio-jvm:3.16.4
  reported  org.jetbrains.kotlin:kotlin-stdlib:2.2.21
  reported  org.jetbrains:annotations:13.0

mysql: Snyk reports 2 of 2 jars
  reported  com.google.protobuf:protobuf-java:3.21.9
  reported  com.mysql:mysql-connector-j:8.0.33
```

Run `npm ci` to go back to the published plugin.

## Cases

Each case is a project with one dependency.

| Case | Module without a jar | Points to | Gradle versions affected |
| :--- | :--- | :--- | :--- |
| [Kotlin Multiplatform](okhttp/build.gradle) | `com.squareup.okhttp3:okhttp:5.3.2` | `okhttp-jvm` | 6 and later |
| [Relocated](mysql/build.gradle) | `mysql:mysql-connector-java:8.0.33` | `com.mysql:mysql-connector-j` | All tested, from 4.10 |

Gradle 4 and 5 resolve `okhttp` to a jar, so that case passes there. The [Proof workflow](../../actions/workflows/proof.yml) runs both on Gradle 4.10 to 9.9.4, first with the published plugin and then with the fix.

[repro.mjs](repro.mjs) compares Gradle's runtime classpath with the graph from the plugin's own `inspect()`.

The diagram source is [docs/dependency-graph.drawio](docs/dependency-graph.drawio).
