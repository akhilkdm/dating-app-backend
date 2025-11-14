const Joi = require('joi');

const registerValidation = Joi.object({
  email: Joi.string().email().required(),
  name: Joi.string().min(2).max(50).optional(),
  phone: Joi.string().pattern(/^\+?[\d\s-()]+$/).optional(),
  gender: Joi.string().valid('male', 'female', 'other').optional(),
  DOB: Joi.date().max('now').optional(),
  travelInterests: Joi.array().items(Joi.string()).optional(),
  location: Joi.object({
    type: Joi.string().valid('Point').default('Point'),
    coordinates: Joi.array().items(Joi.number()).length(2).required()
  }).optional()
});

const otpValidation = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).required()
});

const loginValidation = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).required()
});

const googleLoginValidation = Joi.object({
  token: Joi.string().required()
});

module.exports = {
  registerValidation,
  otpValidation,
  loginValidation,
  googleLoginValidation
};