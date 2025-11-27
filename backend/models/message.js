import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  }
}, {
  timestamps: true
});

// Populate sender when querying
messageSchema.pre('find', function(next) {
  this.populate('sender', 'username');
  next();
});

messageSchema.pre('findOne', function(next) {
  this.populate('sender', 'username');
  next();
});

export default mongoose.model('Message', messageSchema);