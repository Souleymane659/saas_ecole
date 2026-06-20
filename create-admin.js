const bcrypt = require('bcryptjs');
const db = require('./config/db.js');

async function createAdmin() {
  try {
    const email = 'admin@ecole.com';
    const password = 'Ecole@2024';
    
    // Hash le mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Insère l'admin dans la base
    const query = 'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role, actif) VALUES (?, ?, ?, ?, ?, ?)';
    await db.query(query, ['Admin', 'Test', email, hashedPassword, 'admin', 1]);
    
    console.log('✅ Admin créé avec succès!');
    console.log(`Email: ${email}`);
    console.log(`Mot de passe: ${password}`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  }
}

createAdmin();
