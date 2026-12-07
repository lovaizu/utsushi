// What bun test loads before each file of Utsushi's unit tests, by bunfig.toml: the count of the
// lines and branches that the file's tests run, written once its tests end, where UTSUSHI_COVERAGE
// names a folder, as instrument.ts says; and each Solid component compiled as figma/solid.ts says,
// where the count doesn't load it first.
import { afterAll } from "bun:test";
import { plugin } from "bun";
import { SOLID } from "../../figma/solid";
import { count } from "./instrument";

afterAll(count());
plugin(SOLID);
