const Joi = require('joi');

const updateProfileValidation = Joi.object({
  name: Joi.string().min(2).max(50).optional(),
  travelInterests: Joi.array().items(Joi.string()).optional(),
  location: Joi.object({
    type: Joi.string().valid('Point').default('Point'),
    coordinates: Joi.array().items(Joi.number()).length(2).required()
  }).optional()
});

const preferencesValidation = Joi.object({
  gender: Joi.string().valid('male', 'female', 'any').optional(),
  ageRange: Joi.object({
    min: Joi.number().min(18).max(100),
    max: Joi.number().min(18).max(100)
  }).optional(),
  maxDistance: Joi.number().min(1).max(1000).optional()
});

module.exports = {
  updateProfileValidation,
  preferencesValidation
};