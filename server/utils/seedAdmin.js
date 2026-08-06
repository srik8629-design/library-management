const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

// Load env vars
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');
const Category = require('../models/Category');

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('Admin user already exists:', existingAdmin.email);
    } else {
      const admin = await User.create({
        name: 'Admin',
        email: 'admin@library.com',
        password: 'admin123',
        role: 'admin',
        phone: '9876543210',
        department: 'Administration'
      });
      console.log('✅ Admin user created:', admin.email);
      console.log('   Password: admin123');
    }

    // Seed default categories
    const defaultCategories = [
      { name: 'Fiction', description: 'Fictional literature including novels and short stories' },
      { name: 'Non-Fiction', description: 'Factual books including biographies and documentaries' },
      { name: 'Science', description: 'Scientific textbooks and research publications' },
      { name: 'Technology', description: 'Computer science, engineering, and tech books' },
      { name: 'Mathematics', description: 'Mathematics textbooks and reference books' },
      { name: 'History', description: 'Historical accounts and analysis' },
      { name: 'Literature', description: 'Classic and modern literary works' },
      { name: 'Arts', description: 'Fine arts, music, and performing arts' },
      { name: 'Business', description: 'Business, economics, and management books' },
      { name: 'Self-Help', description: 'Personal development and motivational books' },
      { name: 'Reference', description: 'Encyclopedias, dictionaries, and reference materials' },
      { name: 'Comics & Manga', description: 'Graphic novels, comics, and manga' }
    ];

    for (const cat of defaultCategories) {
      const existing = await Category.findOne({ name: cat.name });
      if (!existing) {
        await Category.create(cat);
        console.log(`✅ Category created: ${cat.name}`);
      }
    }

    console.log('\n🎉 Seed completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error.message);
    process.exit(1);
  }
};

seedAdmin();
