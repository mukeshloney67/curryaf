/** SQL files are bundled as text by scripts/build-local.mjs. */
declare module "*.sql" {
  const text: string;
  export default text;
}
