import { adminAuth, db } from '../lib/firebase.admin';

async function deleteUserTrips(email: string) {
  if (!adminAuth || !db) {
    console.error('Firebase admin not configured');
    return;
  }

  try {
    // Get user by email
    const userRecord = await adminAuth.getUserByEmail(email);
    const userId = userRecord.uid;
    console.log(`Found user ID for ${email}: ${userId}`);

    // Get all trips for this user
    const tripsSnapshot = await db.collection('trips').where('userId', '==', userId).get();
    
    if (tripsSnapshot.empty) {
      console.log('No trips found for this user');
      return;
    }

    console.log(`Found ${tripsSnapshot.size} trips to delete`);

    // Delete all trips
    const batch = db.batch();
    tripsSnapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });

    await batch.commit();
    console.log(`Successfully deleted ${tripsSnapshot.size} trips for ${email}`);
  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
      console.error(`User with email ${email} not found`);
    } else {
      console.error('Error deleting user trips:', error);
    }
    throw error;
  }
}

// Run the script
const email = 'ermelynpadalapat@gmail.com';
deleteUserTrips(email)
  .then(() => {
    console.log('Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Script failed:', error);
    process.exit(1);
  });
