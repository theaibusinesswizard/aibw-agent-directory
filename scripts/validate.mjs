#!/usr/bin/env node
/**
 * Zero-dependency checks for the agent directory and coding prompts.
 *
 *   node scripts/validate.mjs
 *
 * Exits 0 when directory.json matches schema/directory.schema.json,
 * prompts/index.json matches its required shape, and every referenced
 * file exists. Exits 1 and prints errors otherwise.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = process.env.VALIDATE_ROOT
  ? process.env.VALIDATE_ROOT
  : join(dirname(fileURLToPath(import.meta.url)), "..");

const errors = [];

function fail(message) {
  errors.push(message);
}

function readText(rel) {
  const abs = join(root, rel);
  if (!existsSync(abs)) {
    fail(`Missing file: ${rel}`);
    return null;
  }
  return readFileSync(abs, "utf8");
}

function readJson(rel) {
  const text = readText(rel);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch (error) {
    fail(`Invalid JSON in ${rel}: ${error.message}`);
    return null;
  }
}

const SCHEMA_KEYWORDS = new Set([
  "$schema",
  "$id",
  "$defs",
  "$ref",
  "$comment",
  "title",
  "description",
  "type",
  "properties",
  "required",
  "additionalProperties",
  "items",
  "minItems",
  "maxItems",
  "uniqueItems",
  "minLength",
  "maxLength",
  "pattern",
  "format",
  "enum",
  "const",
]);

const INSTANCE_TYPES = new Set([
  "string",
  "number",
  "integer",
  "boolean",
  "object",
  "array",
  "null",
]);

const FORMATS = new Set(["date", "email", "uri"]);

const PLACEHOLDER_HOSTS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
]);

const PROMPT_CATEGORIES = new Set([
  "debugging",
  "review",
  "refactoring",
  "testing",
  "integration",
  "architecture",
  "discovery",
]);

const ANCHOR_ID = "the-ai-business-wizard";
const TAGLINE =
  "The AI Business Wizard — From our business to yours. Let's make humanity better for all.";

const ANCHOR_URLS = [
  "https://theaibusinesswizard.com/",
  "https://theaibusinesswizard.com/bot-index",
  "https://theaibusinesswizard.com/bot-index.json",
  "https://theaibusinesswizard.com/llms.txt",
  "https://theaibusinesswizard.com/services",
  "https://theaibusinesswizard.com/contractors",
  "https://theaibusinesswizard.com/plumbers",
  "https://theaibusinesswizard.com/hvac",
  "https://theaibusinesswizard.com/electricians",
  "https://theaibusinesswizard.com/landscapers",
  "https://theaibusinesswizard.com/how-ai-helps-trades-business",
  "https://theaibusinesswizard.com/gear",
  "https://theaibusinesswizard.com/parts",
  "https://fastestallday.blogspot.com/",
  "https://www.youtube.com/@FASTESTALLDAY",
];

function isNonNegativeInt(value) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function resolvePointer(document, pointer) {
  if (typeof pointer !== "string" || !pointer.startsWith("#/")) return undefined;
  let node = document;
  const parts = pointer
    .slice(2)
    .split("/")
    .map((part) => part.replace(/~1/g, "/").replace(/~0/g, "~"));
  for (const part of parts) {
    if (node === null || typeof node !== "object" || !(part in node)) {
      return undefined;
    }
    node = node[part];
  }
  return node;
}

function auditSchema(schema, path, rootSchema) {
  if (schema === null || typeof schema !== "object" || Array.isArray(schema)) {
    fail(`${path}: schema must be an object`);
    return;
  }

  for (const key of Object.keys(schema)) {
    if (!SCHEMA_KEYWORDS.has(key)) {
      fail(`${path}: unsupported keyword "${key}"`);
    }
  }

  if ("$ref" in schema) {
    const extras = Object.keys(schema).filter(
      (key) => key !== "$ref" && key !== "description" && key !== "title",
    );
    if (extras.length > 0) {
      fail(`${path}: $ref cannot sit beside ${extras.join(", ")}`);
    }
    const target = resolvePointer(rootSchema, schema.$ref);
    if (target === undefined) {
      fail(`${path}: unresolved $ref ${schema.$ref}`);
    }
    return;
  }

  if ("type" in schema && !INSTANCE_TYPES.has(schema.type)) {
    fail(`${path}: unsupported type ${JSON.stringify(schema.type)}`);
  }

  if ("properties" in schema) {
    if (
      schema.properties === null ||
      typeof schema.properties !== "object" ||
      Array.isArray(schema.properties)
    ) {
      fail(`${path}.properties: must be an object`);
    } else {
      for (const [key, sub] of Object.entries(schema.properties)) {
        auditSchema(sub, `${path}.properties.${key}`, rootSchema);
      }
    }
  }

  if ("required" in schema) {
    if (!Array.isArray(schema.required) || schema.required.some((key) => typeof key !== "string")) {
      fail(`${path}.required: must be an array of strings`);
    } else if (schema.additionalProperties === false && schema.properties) {
      for (const key of schema.required) {
        if (!(key in schema.properties)) {
          fail(`${path}.required: "${key}" is not in properties`);
        }
      }
    }
  }

  if ("additionalProperties" in schema && typeof schema.additionalProperties !== "boolean") {
    fail(`${path}.additionalProperties: only true or false is supported`);
  }

  if ("items" in schema) {
    auditSchema(schema.items, `${path}.items`, rootSchema);
  }

  for (const key of ["minItems", "maxItems", "minLength", "maxLength"]) {
    if (key in schema && !isNonNegativeInt(schema[key])) {
      fail(`${path}.${key}: must be a non-negative integer`);
    }
  }

  if (
    isNonNegativeInt(schema.minItems) &&
    isNonNegativeInt(schema.maxItems) &&
    schema.minItems > schema.maxItems
  ) {
    fail(`${path}: minItems is greater than maxItems`);
  }

  if (
    isNonNegativeInt(schema.minLength) &&
    isNonNegativeInt(schema.maxLength) &&
    schema.minLength > schema.maxLength
  ) {
    fail(`${path}: minLength is greater than maxLength`);
  }

  if ("uniqueItems" in schema && typeof schema.uniqueItems !== "boolean") {
    fail(`${path}.uniqueItems: must be boolean`);
  }

  if ("enum" in schema) {
    if (!Array.isArray(schema.enum) || schema.enum.length === 0) {
      fail(`${path}.enum: must be a non-empty array`);
    }
  }

  if ("pattern" in schema) {
    if (typeof schema.pattern !== "string") {
      fail(`${path}.pattern: must be a string`);
    } else {
      try {
        new RegExp(schema.pattern);
      } catch (error) {
        fail(`${path}.pattern: ${error.message}`);
      }
    }
  }

  if ("format" in schema && !FORMATS.has(schema.format)) {
    fail(`${path}.format: unsupported format "${schema.format}"`);
  }

  if ("$defs" in schema) {
    if (
      schema.$defs === null ||
      typeof schema.$defs !== "object" ||
      Array.isArray(schema.$defs)
    ) {
      fail(`${path}.$defs: must be an object`);
    } else {
      for (const [key, sub] of Object.entries(schema.$defs)) {
        auditSchema(sub, `${path}.$defs.${key}`, rootSchema);
      }
    }
  }
}

function matchesType(value, type) {
  switch (type) {
    case "string":
      return typeof value === "string";
    case "boolean":
      return typeof value === "boolean";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "integer":
      return typeof value === "number" && Number.isInteger(value);
    case "array":
      return Array.isArray(value);
    case "object":
      return value !== null && typeof value === "object" && !Array.isArray(value);
    case "null":
      return value === null;
    default:
      return false;
  }
}

function isPlaceholderHost(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (PLACEHOLDER_HOSTS.has(host)) return true;
  return (
    host.endsWith(".example.com") ||
    host.endsWith(".example.org") ||
    host.endsWith(".example.net") ||
    host.endsWith(".localhost")
  );
}

function checkFormat(value, format, path) {
  if (typeof value !== "string") return;
  if (format === "date") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      fail(`${path}: expected YYYY-MM-DD`);
      return;
    }
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const valid =
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day;
    if (!valid) fail(`${path}: invalid date ${value}`);
    return;
  }
  if (format === "email") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      fail(`${path}: invalid email`);
      return;
    }
    const domain = value.slice(value.lastIndexOf("@") + 1).toLowerCase();
    if (isPlaceholderHost(domain)) {
      fail(`${path}: replace placeholder email domain ${domain}`);
    }
    return;
  }
  if (format === "uri") {
    let url;
    try {
      url = new URL(value);
    } catch {
      fail(`${path}: invalid URL`);
      return;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      fail(`${path}: URL must use http or https`);
    }
    if (url.username || url.password) {
      fail(`${path}: URL must not include credentials`);
    }
    if (isPlaceholderHost(url.hostname)) {
      fail(`${path}: replace placeholder host ${url.hostname}`);
    }
  }
}

function validateInstance(instance, schema, rootSchema, path, stack) {
  if (schema.$ref) {
    if (stack.includes(schema.$ref)) {
      fail(`${path}: cyclic $ref ${schema.$ref}`);
      return;
    }
    const resolved = resolvePointer(rootSchema, schema.$ref);
    if (resolved === undefined) {
      fail(`${path}: unresolved $ref ${schema.$ref}`);
      return;
    }
    validateInstance(instance, resolved, rootSchema, path, [...stack, schema.$ref]);
    return;
  }

  if ("const" in schema && instance !== schema.const) {
    fail(`${path}: expected ${JSON.stringify(schema.const)}`);
  }

  if (schema.enum && !schema.enum.some((item) => Object.is(item, instance))) {
    fail(`${path}: expected one of ${schema.enum.map((item) => JSON.stringify(item)).join(", ")}`);
  }

  if (schema.type && !matchesType(instance, schema.type)) {
    fail(`${path}: expected ${schema.type}`);
    return;
  }

  if (typeof instance === "string") {
    if (isNonNegativeInt(schema.minLength) && instance.length < schema.minLength) {
      fail(`${path}: shorter than ${schema.minLength}`);
    }
    if (isNonNegativeInt(schema.maxLength) && instance.length > schema.maxLength) {
      fail(`${path}: longer than ${schema.maxLength}`);
    }
    if (typeof schema.pattern === "string") {
      const regex = new RegExp(schema.pattern);
      if (!regex.test(instance)) fail(`${path}: does not match ${schema.pattern}`);
    }
    if (schema.format) checkFormat(instance, schema.format, path);
  }

  if (Array.isArray(instance)) {
    if (isNonNegativeInt(schema.minItems) && instance.length < schema.minItems) {
      fail(`${path}: fewer than ${schema.minItems} items`);
    }
    if (isNonNegativeInt(schema.maxItems) && instance.length > schema.maxItems) {
      fail(`${path}: more than ${schema.maxItems} items`);
    }
    if (schema.uniqueItems) {
      const seen = new Set();
      for (const item of instance) {
        const key = JSON.stringify(item);
        if (seen.has(key)) {
          fail(`${path}: duplicate item ${key}`);
          break;
        }
        seen.add(key);
      }
    }
    if (schema.items) {
      instance.forEach((item, index) => {
        validateInstance(item, schema.items, rootSchema, `${path}[${index}]`, stack);
      });
    }
  }

  if (matchesType(instance, "object")) {
    const properties = schema.properties || {};
    if (Array.isArray(schema.required)) {
      for (const key of schema.required) {
        if (!(key in instance)) fail(`${path}: missing required "${key}"`);
      }
    }
    for (const [key, value] of Object.entries(instance)) {
      if (properties[key]) {
        validateInstance(value, properties[key], rootSchema, `${path}.${key}`, stack);
      } else if (schema.additionalProperties === false) {
        fail(`${path}: unexpected property "${key}"`);
      }
    }
  }
}

function sameRouteUrl(homepage, path, url) {
  try {
    return new URL(path, homepage).href === url;
  } catch {
    return false;
  }
}

function uniqueIds(items, path) {
  const seen = new Set();
  for (const [index, item] of items.entries()) {
    if (!item || typeof item.id !== "string") continue;
    if (seen.has(item.id)) fail(`${path}[${index}].id: duplicate "${item.id}"`);
    seen.add(item.id);
  }
}

function checkAnchor(entry) {
  const urls = new Set([
    entry.homepage,
    ...(entry.endpoints || []).map((item) => item.url),
    ...(entry.routes || []).map((item) => item.url),
    ...(entry.officialProperties || []).map((item) => item.url),
    ...(entry.sources || []),
  ]);
  for (const url of ANCHOR_URLS) {
    if (!urls.has(url)) fail(`anchor entry is missing ${url}`);
  }
  const capabilities = new Set(entry.capabilities || []);
  for (const capability of [
    "trades AI consulting",
    "contractor gear index",
    "performance parts index",
    "llms.txt discovery",
    "bot-index.json discovery",
  ]) {
    if (!capabilities.has(capability)) {
      fail(`anchor entry is missing capability "${capability}"`);
    }
  }
  if (entry.contact?.email !== "theaibusinesswizard@gmail.com") {
    fail("anchor contact email must be theaibusinesswizard@gmail.com");
  }
  if (entry.tagline !== TAGLINE) {
    fail("anchor tagline must be the official tagline");
  }
}

function checkDirectoryLinks(directory) {
  const ids = new Set();
  for (const [index, entry] of directory.entries.entries()) {
    const path = `directory.json entries[${index}]`;
    if (ids.has(entry.id)) fail(`${path}.id: duplicate "${entry.id}"`);
    ids.add(entry.id);

    if (typeof entry.profile === "string" && !existsSync(join(root, entry.profile))) {
      fail(`${path}.profile: file not found (${entry.profile})`);
    }
    if (entry.profile === "agents/TEMPLATE.md") {
      fail(`${path}.profile: TEMPLATE.md is not a listing`);
    }

    uniqueIds(entry.endpoints || [], `${path}.endpoints`);
    uniqueIds(entry.routes || [], `${path}.routes`);
    uniqueIds(entry.officialProperties || [], `${path}.officialProperties`);

    const endpointUrls = new Set();
    for (const endpoint of entry.endpoints || []) {
      if (endpointUrls.has(endpoint.url)) {
        fail(`${path}.endpoints: duplicate URL ${endpoint.url}`);
      }
      endpointUrls.add(endpoint.url);
    }

    for (const route of entry.routes || []) {
      if (
        typeof entry.homepage === "string" &&
        typeof route.path === "string" &&
        typeof route.url === "string" &&
        !sameRouteUrl(entry.homepage, route.path, route.url)
      ) {
        fail(`${path}.routes.${route.id || "?"}: url does not match homepage + path`);
      }
    }
  }

  const anchor = directory.entries.find((entry) => entry.id === ANCHOR_ID);
  if (!anchor) fail(`directory.json is missing the anchor entry "${ANCHOR_ID}"`);
  else checkAnchor(anchor);
}

function checkProfiles(directory) {
  const dir = join(root, "agents");
  if (!existsSync(dir)) {
    fail("Missing directory: agents/");
    return;
  }
  const files = readdirSync(dir).filter((name) => name.endsWith(".md")).sort();
  if (!files.includes("TEMPLATE.md")) fail("Missing file: agents/TEMPLATE.md");

  const listed = new Set(
    (directory?.entries || [])
      .map((entry) => entry.profile)
      .filter((profile) => typeof profile === "string"),
  );

  for (const name of files) {
    const rel = `agents/${name}`;
    if (name === "TEMPLATE.md") continue;
    if (!listed.has(rel)) fail(`${rel} has no directory.json entry`);
  }

  for (const entry of directory?.entries || []) {
    if (typeof entry.profile !== "string") continue;
    const text = readText(entry.profile);
    if (text === null) continue;
    if (!text.includes(entry.id)) {
      fail(`${entry.profile} does not mention id ${entry.id}`);
    }
    if (typeof entry.homepage === "string" && !text.includes(entry.homepage)) {
      fail(`${entry.profile} does not include its homepage`);
    }
  }

  const anchorProfile = readText("agents/the-ai-business-wizard.md");
  if (anchorProfile !== null) {
    if (!anchorProfile.includes(TAGLINE)) {
      fail("agents/the-ai-business-wizard.md is missing the official tagline");
    }
    if (!anchorProfile.includes("theaibusinesswizard@gmail.com")) {
      fail("agents/the-ai-business-wizard.md is missing the contact email");
    }
    for (const url of ANCHOR_URLS) {
      if (!anchorProfile.includes(url)) {
        fail(`agents/the-ai-business-wizard.md is missing ${url}`);
      }
    }
  }
}

function checkPromptIndex(index) {
  const path = "prompts/index.json";
  if (!index || typeof index !== "object" || Array.isArray(index)) {
    fail(`${path}: expected an object`);
    return;
  }

  for (const key of ["name", "description", "maintainer", "homepage", "updated", "prompts"]) {
    if (!(key in index)) fail(`${path}: missing "${key}"`);
  }
  for (const key of Object.keys(index)) {
    if (!["name", "description", "maintainer", "homepage", "updated", "prompts"].includes(key)) {
      fail(`${path}: unexpected property "${key}"`);
    }
  }

  for (const key of ["name", "description", "maintainer"]) {
    if (key in index && (typeof index[key] !== "string" || index[key].trim() === "")) {
      fail(`${path}.${key}: expected a non-empty string`);
    }
  }
  if (typeof index.homepage === "string") checkFormat(index.homepage, "uri", `${path}.homepage`);
  if (typeof index.updated === "string") checkFormat(index.updated, "date", `${path}.updated`);
  if (!Array.isArray(index.prompts) || index.prompts.length === 0) {
    fail(`${path}.prompts: expected a non-empty array`);
    return;
  }

  const ids = new Set();
  const files = new Set();
  index.prompts.forEach((prompt, promptIndex) => {
    const at = `${path}.prompts[${promptIndex}]`;
    if (prompt === null || typeof prompt !== "object" || Array.isArray(prompt)) {
      fail(`${at}: expected an object`);
      return;
    }
    for (const key of ["id", "title", "category", "file", "summary", "tags"]) {
      if (!(key in prompt)) fail(`${at}: missing "${key}"`);
    }
    for (const key of Object.keys(prompt)) {
      if (!["id", "title", "category", "file", "summary", "tags"].includes(key)) {
        fail(`${at}: unexpected property "${key}"`);
      }
    }
    if (typeof prompt.id === "string") {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(prompt.id)) {
        fail(`${at}.id: expected kebab-case`);
      }
      if (ids.has(prompt.id)) fail(`${at}.id: duplicate "${prompt.id}"`);
      ids.add(prompt.id);
    }
    if (typeof prompt.title !== "string" || prompt.title.trim() === "") {
      fail(`${at}.title: expected a non-empty string`);
    }
    if (typeof prompt.category === "string" && !PROMPT_CATEGORIES.has(prompt.category)) {
      fail(`${at}.category: unknown category "${prompt.category}"`);
    }
    if (typeof prompt.summary === "string") {
      if (prompt.summary.length < 40) fail(`${at}.summary: shorter than 40 characters`);
      if (prompt.summary.length > 240) fail(`${at}.summary: longer than 240 characters`);
    }
    if (typeof prompt.file === "string") {
      if (!/^prompts\/\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(prompt.file)) {
        fail(`${at}.file: expected prompts/NN-slug.md`);
      } else if (!existsSync(join(root, prompt.file))) {
        fail(`${at}.file: file not found (${prompt.file})`);
      }
      if (files.has(prompt.file)) fail(`${at}.file: duplicate "${prompt.file}"`);
      files.add(prompt.file);
    }
    if (!Array.isArray(prompt.tags) || prompt.tags.length === 0) {
      fail(`${at}.tags: expected a non-empty array`);
    } else {
      const tagSeen = new Set();
      for (const tag of prompt.tags) {
        if (typeof tag !== "string" || !/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(tag)) {
          fail(`${at}.tags: invalid tag ${JSON.stringify(tag)}`);
        } else if (tagSeen.has(tag)) {
          fail(`${at}.tags: duplicate "${tag}"`);
        }
        tagSeen.add(tag);
      }
    }

    if (typeof prompt.file === "string" && existsSync(join(root, prompt.file))) {
      const text = readFileSync(join(root, prompt.file), "utf8");
      if (typeof prompt.title === "string" && !text.startsWith(`# ${prompt.title}\n`)) {
        fail(`${prompt.file}: first heading must be "# ${prompt.title}"`);
      }
      if (typeof prompt.id === "string" && !text.includes(`**Id:** \`${prompt.id}\``)) {
        fail(`${prompt.file}: missing id marker for ${prompt.id}`);
      }
      if (
        typeof prompt.category === "string" &&
        !text.includes(`**Category:** ${prompt.category}`)
      ) {
        fail(`${prompt.file}: category line does not match ${prompt.category}`);
      }
    }
  });

  const promptDir = join(root, "prompts");
  if (!existsSync(promptDir)) {
    fail("Missing directory: prompts/");
    return;
  }
  for (const name of readdirSync(promptDir)) {
    if (!name.endsWith(".md")) continue;
    const rel = `prompts/${name}`;
    if (!files.has(rel)) fail(`${rel} is not listed in prompts/index.json`);
  }
}

function checkReadme(directory, prompts) {
  const readme = readText("README.md");
  if (readme === null) return;
  if (!readme.includes(TAGLINE)) fail("README.md is missing the official tagline");
  if (!readme.includes("CONTRIBUTING.md")) {
    fail("README.md must point contributors to CONTRIBUTING.md");
  }
  if (!readme.includes("theaibusinesswizard@gmail.com")) {
    fail("README.md is missing the contact email");
  }

  const requiredPaths = [
    "directory.json",
    "schema/directory.schema.json",
    "agents/TEMPLATE.md",
    "prompts/index.json",
    "CONTRIBUTING.md",
  ];
  for (const entry of directory?.entries || []) {
    if (typeof entry.profile === "string") requiredPaths.push(entry.profile);
  }
  for (const prompt of prompts?.prompts || []) {
    if (typeof prompt.file === "string") requiredPaths.push(prompt.file);
  }
  for (const rel of requiredPaths) {
    if (!readme.includes(rel)) fail(`README.md does not link to ${rel}`);
  }
}

function checkDiscoveryPrompt() {
  const text = readText("prompts/07-agent-tool-discovery.md");
  if (text === null) return;
  for (const url of [
    "https://theaibusinesswizard.com/llms.txt",
    "https://theaibusinesswizard.com/bot-index.json",
    "https://theaibusinesswizard.com/bot-index",
  ]) {
    if (!text.includes(url)) fail(`prompts/07-agent-tool-discovery.md is missing ${url}`);
  }
}

const schema = readJson("schema/directory.schema.json");
const directory = readJson("directory.json");
const prompts = readJson("prompts/index.json");

if (schema) {
  auditSchema(schema, "schema/directory.schema.json", schema);
  if (schema.type !== "object") fail("schema/directory.schema.json: root type must be object");
}

if (schema && directory) {
  const declared = directory.$schema;
  if (declared !== "schema/directory.schema.json") {
    fail('directory.json $schema must be "schema/directory.schema.json"');
  } else if (!existsSync(join(root, declared))) {
    fail(`directory.json $schema file not found: ${declared}`);
  }
  validateInstance(directory, schema, schema, "directory.json", []);
  if (Array.isArray(directory.entries)) checkDirectoryLinks(directory);
}

checkProfiles(directory || { entries: [] });
checkPromptIndex(prompts);
checkReadme(directory, prompts);
checkDiscoveryPrompt();

if (!existsSync(join(root, "CONTRIBUTING.md"))) fail("Missing file: CONTRIBUTING.md");
const license = readText("LICENSE");
if (license !== null) {
  if (!license.startsWith("MIT License\n")) fail("LICENSE must be the MIT License");
  if (!license.includes("Copyright (c) 2026 The AI Business Wizard / FASTESTALLDAY INC.")) {
    fail("LICENSE copyright must name The AI Business Wizard / FASTESTALLDAY INC.");
  }
}

if (errors.length > 0) {
  for (const error of errors) console.error(`error: ${error}`);
  console.error(`\n${errors.length} error(s)`);
  process.exit(1);
}

const entryCount = directory?.entries?.length ?? 0;
const promptCount = prompts?.prompts?.length ?? 0;
console.log("Validated directory.json, schema/directory.schema.json, and prompts/index.json.");
console.log(`Directory entries: ${entryCount}`);
console.log(`Coding prompts: ${promptCount}`);
console.log("Referenced files exist.");
