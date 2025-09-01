const User = require('../models/User');
const Activity = require('../models/Activity');
const sendEmail = require('../utils/sendEmail');

const viewAllUsers = async (req, res) => {
  try {
    const users = await User.find({}, '-password').sort({ createdAt: -1 });
    res.status(200).json(users);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ message: 'Server error while fetching users.' });
  }
};

const searchUserByUsername = async (req, res) => {
  const { username } = req.query;

  if (!username) {
    return res.status(400).json({ message: 'Username query parameter is required.' });
  }

  try {
    const users = await User.find({
      username: { $regex: new RegExp(username, 'i') }
    }, '-password');

    res.status(200).json(users);
  } catch (err) {
    console.error('Error searching user:', err);
    res.status(500).json({ message: 'Server error while searching for users.' });
  }
};

const showActivitiesStatistics = async (req, res) => {
  try {
    // 1. Total number of activities
    const totalActivities = await Activity.countDocuments();

    // 2. Total number of attendees
    const totalAttendeesAgg = await Activity.aggregate([
      { $unwind: "$attendees" },
      { $group: { _id: null, count: { $sum: 1 } } }
    ]);
    const totalAttendees = totalAttendeesAgg[0]?.count || 0;

    // 3. Top 3 categories with the most attendees
    const topCategories = await Activity.aggregate([
      { $unwind: "$attendees" },
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 3 }
    ]);

    // 4. Top 10 activities by hits
    const topActivities = await Activity.find({})
      .sort({ hits: -1 })
      .limit(10)
      .select('title hits');

    // 5. Top 10 users who posted the most popular (by hits) activities
    const topOrganizers = await Activity.aggregate([
      { $group: { _id: "$organizer", totalHits: { $sum: "$hits" }, count: { $sum: 1 } } },
      { $sort: { totalHits: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "organizerDetails"
        }
      },
      {
        $unwind: "$organizerDetails"
      },
      {
        $project: {
          _id: 0,
          organizerId: "$organizerDetails._id",
          username: "$organizerDetails.username",
          totalHits: 1,
          postedActivities: "$count"
        }
      }
    ]);

    res.status(200).json({
      totalActivities,
      totalAttendees,
      topCategories,
      topActivities,
      topOrganizers
    });
  } catch (err) {
    console.error('Error gathering statistics:', err);
    res.status(500).json({ message: 'Server error while gathering statistics.' });
  }
};

const deleteActivity = async (req, res) => {
  const { id } = req.params;

  try {
    const activity = await Activity.findByIdAndDelete(id);
    if (!activity) {
      return res.status(404).json({ message: 'Activity not found.' });
    }

    res.status(200).json({ message: 'Activity deleted successfully.' });
  } catch (err) {
    console.error('Error deleting activity:', err);
    res.status(500).json({ message: 'Server error while deleting activity.' });
  }
};


const deleteUserAccount = async (req, res) => {
  const { id } = req.params;

  try {
    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await sendEmail({
      to: user.email,
      subject: 'تنبيه حذف الحساب',
      heading: `مرحبًا ${user.username}!`,
      body: `تم حذف حسابك من منصة إدارة الأنشطة والفعاليات بواسطة المشرف بسبب مخالفتك سياسة الموقع.`,
    });


    res.status(200).json({ message: 'User deleted and notified by email.' });
  } catch (err) {
    console.error('Error deleting user:', err);
    res.status(500).json({ message: 'Server error while deleting user.' });
  }
};

const viewActivities = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = 20;

  const {
    city,
    category,
    organizer,
    visibility,
    isPaid,
    startDateFrom,
    startDateTo,
  } = req.query;

  const filter = {};

  if (city) filter.city = city;
  if (category) filter.category = category;
  if (organizer) filter.organizer = organizer;
  if (visibility) filter.visibility = visibility;
  if (isPaid !== undefined) filter.isPaid = isPaid === 'true';

  if (startDateFrom || startDateTo) {
    filter.startDate = {};
    if (startDateFrom) filter.startDate.$gte = new Date(startDateFrom);
    if (startDateTo) filter.startDate.$lte = new Date(startDateTo);
  }

  try {
    const activities = await Activity.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const totalActivities = await Activity.countDocuments(filter);

    res.status(200).json({
      currentPage: page,
      totalPages: Math.ceil(totalActivities / limit),
      totalResults: totalActivities,
      filtersUsed: filter,
      activities,
    });
  } catch (err) {
    console.error('Error fetching filtered activities:', err);
    res.status(500).json({ message: 'Server error while fetching activities.' });
  }
};

module.exports = {
  viewAllUsers,
  searchUserByUsername,
  showActivitiesStatistics,
  deleteActivity,
  deleteUserAccount,
  viewActivities,
};
