// What bun test loads before each file of Utsushi's unit tests, by bunfig.toml: the count of the
// lines and branches that the file's tests run, written once its tests end, where UTSUSHI_COVERAGE
// names a folder, as instrument.ts says.
import { afterAll } from "bun:test";
import { count } from "./instrument";

afterAll(count());
