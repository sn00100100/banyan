const mongoose = require('mongoose');
const { Schema } = mongoose;
const options = { timestamps: true, strict: 'throw' };

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  loginEnabled: { type: Boolean, default: false },
  passwordHash: { type: String, select: false }
}, options);

userSchema.index({ email: 1 }, { unique: true });

const contactSchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  relationship: { type: String, enum: ['friend', 'family', 'colleague', 'other'], required: true },
  city: { type: String, required: true },
  birthday: Date,
  followUpAt: Date,

  bondScore: { type: Number, default: 0 },
  stage: {type: String, enum: ['Seed', 'Sprout', 'Tree', 'Grove', 'Banyan'], default: 'Seed'},
  owes: { type: Boolean, default: false},
  lastInteractionAt: Date
}, options);

const favorSchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  contact: { type: Schema.Types.ObjectId, ref: 'Contact', required: true, index: true },
  direction: { type: String, enum: ['given', 'received'], required: true },
  size: { type: String, enum: ['small', 'medium', 'large'], required: true },
  note: { type: String, maxlength: 2000 },
  occurredAt: { type: Date, required: true }
}, options);

const scoringWeightsSchema = new Schema({
  small: { type: Number, default: 1, min: 0 },
  medium: { type: Number, default: 3, min: 0 },
  large: { type: Number, default: 5, min: 0 },
  decayPerWeek: { type: Number, default: 2, min: 0 }
}, options);

// real time: notify the owner whenever a contact or favor is saved or deleted
function addChangeHooks(schema, modelName) {
  // remember if this is a new doc, because isNew is already false in post('save')
  schema.pre('save', function () {
    this.$locals.wasNew = this.isNew;
  });

  schema.post('save', function (doc){
    const { notifyChange } = require('../changeNotifier');
    notifyChange(modelName, doc.$locals.wasNew ? 'created' : 'updated', doc);
  });

  schema.post('deleteOne', {document: true, query: false}, function (){
    const { notifyChange } = require('../changeNotifier');
    notifyChange(modelName, 'deleted', this)
  });
}

addChangeHooks(contactSchema, 'Contact');
addChangeHooks(favorSchema, 'Favor');

module.exports = {
  User: mongoose.models.User || mongoose.model('User', userSchema),
  Contact: mongoose.models.Contact || mongoose.model('Contact', contactSchema),
  Favor: mongoose.models.Favor || mongoose.model('Favor', favorSchema),
  ScoringWeights: mongoose.models.ScoringWeights || mongoose.model('ScoringWeights', scoringWeightsSchema)
};