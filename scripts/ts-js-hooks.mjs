// Resolve hook: when a relative "./x.js" import has no such file, try "./x.ts".
export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (error?.code === "ERR_MODULE_NOT_FOUND" && /^\.{1,2}\/.+\.js$/.test(specifier))
      return nextResolve(specifier.replace(/\.js$/, ".ts"), context);
    throw error;
  }
}
