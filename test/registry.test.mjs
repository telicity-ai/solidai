// @vitest-environment node
import { expect, test } from "vitest"
import { check, registry } from "../scripts/registry.mjs"

const shipped = registry().items
const [probe] = registry("test/fixture").items
test("설치 시험 항목은 배포하지 않는다", () => {
  expect(shipped.map((item) => item.name)).not.toContain("probe")
  check([...shipped, probe])
})
test.each([
  ["name", "core"],
  ["description", " "],
  ["registryDependencies", []],
  ["dependencies", []],
])("%s 오류를 찾는다", (field, value) => {
  expect(() => check([...shipped, { ...probe, [field]: value }])).toThrow(field)
})
test("여러 줄 타입과 하위 경로, 동적 import를 검사한다", () => {
  const source =
    "import type {\nA\n} from '@org/pkg/a'; export * from 'lib'; import('lazy')"
  const dependencies = ["@org/pkg@2", "lib", "lazy"]
  check([{ ...probe, dependencies }], () => source)
  for (const name of dependencies)
    expect(() =>
      check(
        [{ ...probe, dependencies: dependencies.filter((d) => d !== name) }],
        () => source,
      ),
    ).toThrow("dependencies")
})
test("Solid는 의존성에 적지 않는다", () => {
  const source = "import 'solid-js'; import '@solidjs/web'"
  check([{ ...probe, dependencies: [] }], () => source)
  for (const name of ["solid-js", "solid-js@2", "@solidjs/web"])
    expect(() =>
      check([{ ...probe, dependencies: [name] }], () => source),
    ).toThrow("must not list Solid")
})
