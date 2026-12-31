// The catalog JSON files are very large (tens of thousands of records).
// Treat JSON imports as opaque values so the TypeScript compiler does not
// attempt to infer literal types for the entire dataset; call sites already
// cast to the domain interfaces. Webpack/Next still load and bundle the
// JSON normally at build time.
declare module "*.json" {
  const value: unknown;
  export default value;
}
