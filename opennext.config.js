/** @type {import('@opennextjs/aws').OpenNextConfig} */
module.exports = {
  default: {
    override: {
      wrapper: "aws-lambda-streaming",
    },
  },
};
