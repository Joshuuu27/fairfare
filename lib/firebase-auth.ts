import {
  type User,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  onAuthStateChanged as _onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from 'firebase/auth';

import { firebaseAuth } from './firebase.browser';

export function onAuthStateChanged(callback: (authUser: User | null) => void) {
  if (!firebaseAuth) return () => {};
  return _onAuthStateChanged(firebaseAuth, callback);
}

import { getAuth } from "firebase/auth";

async function retryOperation<T>(operation: () => Promise<T>, maxRetries = 3, delay = 1000): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error: any) {
      if (i === maxRetries - 1) throw error;
      if (error.code === 'auth/network-request-failed' || error.code === 'auth/too-many-requests') {
        console.log(`Retrying operation... Attempt ${i + 1}/${maxRetries}`);
        await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
      } else {
        throw error;
      }
    }
  }
  throw new Error('Max retries exceeded');
}

export async function signInWithGoogle() {
  return retryOperation(async () => {
    const provider = new GoogleAuthProvider();
    const auth = getAuth();

    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    return {
      uid: user.uid,
      idToken: await user.getIdToken(),
    };
  });
}

export async function signInWithFacebook() {
  return retryOperation(async () => {
    const provider = new FacebookAuthProvider();
    const auth = getAuth();
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    return {
      uid: user.uid,
      idToken: await user.getIdToken(),
    };
  });
}

export async function signInWithEmail(email: string, password: string) {
  return retryOperation(async () => {
    const auth = getAuth();
    const result = await signInWithEmailAndPassword(auth, email, password);
    const user = result.user;
    return {
      uid: user.uid,
      idToken: await user.getIdToken(),
    };
  });
}

export async function signUpWithEmail(email: string, password: string) {
  return retryOperation(async () => {
    const auth = getAuth();
    const result = await createUserWithEmailAndPassword(auth, email, password);
    const user = result.user;
    return {
      uid: user.uid,
      idToken: await user.getIdToken(),
    };
  });
}

export async function signOutWithGoogle() {
  try {
    if (firebaseAuth) {
      await firebaseAuth.signOut();
    }
  } catch (error) {
    console.error('Error signing out with Google', error);
  }
}