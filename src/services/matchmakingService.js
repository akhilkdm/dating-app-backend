const User = require("../models/User");
const Match = require("../models/Match");

const calculateAge = (dob) => {
  return new Date().getFullYear() - new Date(dob).getFullYear();
};

const calculateDistance = (coords1, coords2) => {
  if (!coords1 || !coords2) return null;

  const [lon1, lat1] = coords1;
  const [lon2, lat2] = coords2;

  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const findPotentialMatches = async (userId, page = 1, limit = 10) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new Error("User not found");
  }

  const age = calculateAge(user.DOB);
  console.log("age==", age);

  const preferences = user.preferences;
  console.log("preferences==", preferences);

  // Build query for potential matches
  const query = {
    _id: { $ne: userId },
    isVerified: true,
    DOB: {
      $gte: new Date(
        new Date().setFullYear(
          new Date().getFullYear() - preferences.ageRange.max
        )
      ),
      $lte: new Date(
        new Date().setFullYear(
          new Date().getFullYear() - preferences.ageRange.min
        )
      ),
    },
  };

  // Gender filter
  if (preferences.gender !== "any") {
    query.gender = preferences.gender;
  }

  // Exclude already liked/disliked users
  const excludedUsers = [
    ...user.likes.map((like) => like.userId),
    ...user.dislikes.map((dislike) => dislike.userId),
    ...user.matches.map((match) => match.userId),
  ];
  query._id.$nin = excludedUsers;

  // Location-based search
  if (user.location && user.location.coordinates) {
    query.location = {
      $near: {
        $geometry: {
          type: "Point",
          coordinates: user.location.coordinates,
        },
        $maxDistance: preferences.maxDistance * 1000, // Convert to meters
      },
    };
  }

  const skip = (page - 1) * limit;

  const potentialMatches = await User.find(query)
    .select("name profilePicture gender DOB travelInterests location isOnline")
    .skip(skip)
    .limit(limit)
    .lean();

  console.log("potentialMatches===", potentialMatches);

  return potentialMatches.map((match) => ({
    ...match,
    age: calculateAge(match.DOB),
    distance: calculateDistance(
      user.location.coordinates,
      match.location.coordinates
    ),
  }));
};

const createMatch = async (user1Id, user2Id) => {
  const existingMatch = await Match.findOne({
    users: { $all: [user1Id, user2Id] },
  });

  if (existingMatch) {
    return existingMatch;
  }

  const match = new Match({
    users: [user1Id, user2Id],
  });

  await match.save();

  // Update both users' matches
  await User.findByIdAndUpdate(user1Id, {
    $push: { matches: { userId: user2Id } },
  });

  await User.findByIdAndUpdate(user2Id, {
    $push: { matches: { userId: user1Id } },
  });

  return match;
};

module.exports = {
  findPotentialMatches,
  createMatch,
  calculateAge,
  calculateDistance,
};
