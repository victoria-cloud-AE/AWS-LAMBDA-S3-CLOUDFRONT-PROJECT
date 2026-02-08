// /** @type {import('@opennextjs/aws').OpenNextConfig} */
// module.exports = {
//   buildCommand: 'npm run build'
//   imageOptimization: {
//     disabled: true
//   },
// }
/** @type {import('@opennextjs/aws').OpenNextConfig} */
module.exports = {
  // Disable image optimization to avoid mkdtemp ENOENT errors on Windows
  imageOptimization: {
    disabled: true
  },

  // Optional: you can add other OpenNext configs here
  // e.g., cache, headers, rewrites, etc.
};
