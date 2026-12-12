import type { ExampleId } from "@/examples/shared/catalog";
import { sourceFiles } from "@/lib/exampleSource";
import { CopySource } from "./CopySource";
import styles from "./site.module.css";
export async function ExampleSource({ example }: { example: ExampleId }) {
  const files = await sourceFiles(example);
  return (
    <section className={styles.source} id="source" aria-label="Example source">
      <h2>source files.</h2>
      <p>
        These are the files running in the gallery and the Vite starter.{" "}
        <a href={`/examples/${example}/source.md`}>
          Open setup and all files as Markdown ↗
        </a>
      </p>
      {files.map(({ name, code }) => (
        <details key={name}>
          <summary>Read the source · {name}</summary>
          <CopySource code={code} name={name} />
          <pre tabIndex={0}>
            <code>{code}</code>
          </pre>
        </details>
      ))}
    </section>
  );
}
