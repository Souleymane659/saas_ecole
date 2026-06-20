const bcrypt = require('bcryptjs');
const db = require('./config/db.js');

async function updateAdmin() {
  try {
    const newEmail = 'admin1';
    const newPassword = '6565@.Com';
    
    // Hash le mot de passe
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // Met à jour l'admin dans la base
    const query = 'UPDATE utilisateurs SET email = ?, mot_de_passe = ? WHERE role = "admin" LIMIT 1';
    const result = await db.query(query, [newEmail, hashedPassword]);
    
    console.log('✅ Admin mis à jour avec succès!');
    console.log(`Email: ${newEmail}`);
    console.log(`Mot de passe: ${newPassword}`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  }
}

updateAdmin();
