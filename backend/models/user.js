import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  }
}, {
  timestamps: true
});

// SIMPLE password hashing that WORKS
userSchema.pre('save', async function() {
  try {
    // Only hash if password is modified or new
    if (!this.isModified('password')) return;

    console.log('🔐 Hashing password...');
    const saltRounds = 10;
    this.password = await bcrypt.hash(this.password, saltRounds);
    console.log('✅ Password hashed successfully');
  } catch (error) {
    console.error('❌ Password hashing error:', error);
    throw error;
  }
});

// SIMPLE password comparison that WORKS
userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    console.log('🔑 Comparing passwords...');
    console.log('Candidate password:', candidatePassword);
    console.log('Stored hash:', this.password);
    
    const isMatch = await bcrypt.compare(candidatePassword, this.password);
    console.log('Password match result:', isMatch);
    
    return isMatch;
  } catch (error) {
    console.error('❌ Password comparison error:', error);
    return false;
  }
};

// Remove password when converting to JSON
userSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

export default mongoose.model('User', userSchema);