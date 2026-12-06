
const crypto = require('crypto');

function generateOtp() {
    return crypto.randomInt(100000, 1000000).toString();
}

function hashOtp(otp) {
    return crypto
        .createHash('sha256')
        .update(otp)
        .digest('hex');
}

module.exports = {
    generateOtp,
    hashOtp,
};
