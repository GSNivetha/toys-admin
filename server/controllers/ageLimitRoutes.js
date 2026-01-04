import { db } from "../config/firebase.js";

const collectionName = "age_limits";

// GET ALL AGE LIMITS
export const getAgeLimits = async (req, res) => {
  try {
    const snapshot = await db.collection(collectionName).get();
    const list = snapshot.docs.map(doc => ({
      age_limit: doc.id,       // document ID as age_limit
      ...doc.data(),
    }));
    res.status(200).json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ADD AGE LIMIT
export const addAgeLimit = async (req, res) => {
  try {
    const  age_limit  = req.body.age;
    // console.log("Adding age limit:", age_limit);
    if (!age_limit) return res.status(400).json({ error: "Age limit is required" });

    const docRef = db.collection(collectionName).doc(age_limit);
    const docSnap = await docRef.get();

    if (docSnap.exists) {
      return res.status(409).json({ error: "Duplicate Entry" });
    }

    await docRef.set({
      created_at: new Date(),
      updated_at: new Date(),
    });

    res.status(201).json({ message: "Created successfully", age_limit });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// UPDATE AGE LIMIT
export const updateAgeLimit = async (req, res) => {
  try {
    const  old_age_limit  =  req.params.id;  // current doc ID
    const  age_limit  = req.body.age;


    // console.log("Updating age limit from:", old_age_limit, "to:", age_limit);

    if (!age_limit) return res.status(400).json({ error: "Age limit is required" });

    // Check for duplicate
    if (age_limit !== old_age_limit) {
      const newDoc = db.collection(collectionName).doc(age_limit);
      const snap = await newDoc.get();
      if (snap.exists) return res.status(409).json({ error: "Duplicate Entry" });
    }

    // Update: Firestore doesn't allow changing document ID directly
    if (age_limit !== old_age_limit) {
      // Copy old data to new doc
      const oldDoc = db.collection(collectionName).doc(old_age_limit);
      const oldSnap = await oldDoc.get();
      if (!oldSnap.exists) return res.status(404).json({ error: "Original age limit not found" });

      await db.collection(collectionName).doc(age_limit).set({
        ...oldSnap.data(),
        updated_at: new Date(),
      });

      // Delete old doc
      await oldDoc.delete();
    } else {
      await db.collection(collectionName).doc(age_limit).update({
        updated_at: new Date(),
      });
    }

    res.status(200).json({ message: "Updated successfully", age_limit });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE AGE LIMIT
export const deleteAgeLimit = async (req, res) => {
  try {
    const { id } = req.params;  // this is the doc ID
    await db.collection(collectionName).doc(id).delete();

    res.status(200).json({ message: "Deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
