import { Activity, Team, User, Workout } from '../models/index.js';
import { isValidObjectId } from 'mongoose';

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function notFound(message: string) {
  return Object.assign(new Error(message), { status: 404 });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw badRequest('Activity input is required');
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (
    typeof userId !== 'string'
    || !isValidObjectId(userId)
    || typeof teamId !== 'string'
    || !isValidObjectId(teamId)
  ) {
    throw badRequest('A valid userId and teamId are required');
  }

  if (typeof type !== 'string' || type.trim().length === 0) {
    throw badRequest('Activity type is required');
  }

  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw badRequest('Activity minutes must be a positive number');
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id').lean(),
    Team.findById(teamId).select('_id').lean(),
  ]);

  if (!user || !team) {
    throw badRequest('A valid existing user and team are required');
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw badRequest('Team input is required');
  }

  const { name, mascot, members } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw badRequest('Team name is required');
  }

  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw badRequest('Team mascot is required');
  }

  if (members !== undefined && !Array.isArray(members)) {
    throw badRequest('Team members must be an array');
  }

  const memberIds = (members as unknown[] | undefined)?.map(String) ?? [];
  if (memberIds.some((memberId) => !isValidObjectId(memberId))) {
    throw badRequest('Team members must contain valid user IDs');
  }

  if (memberIds.length > 0) {
    const foundMembers = await User.find({ _id: { $in: memberIds } }).select('_id').lean();
    if (foundMembers.length !== new Set(memberIds).size) {
      throw badRequest('Team members must reference existing users');
    }
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: [...new Set(memberIds)],
  });

  if (memberIds.length > 0) {
    await User.updateMany(
      { _id: { $in: memberIds } },
      { $set: { team: team._id } },
    );
  }

  return team;
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
  ]);

  const teams = await Team.find({
    _id: { $in: totals.map((total) => total._id) },
  }).lean();
  const teamNames = new Map(
    teams.map((team) => [team._id.toString(), team.name]),
  );

  return totals
    .map((total) => ({
      teamName: teamNames.get(total._id.toString()) ?? 'Unknown team',
      totalPoints: total.totalPoints,
    }))
    .sort((left, right) =>
      right.totalPoints - left.totalPoints
      || left.teamName.localeCompare(right.teamName),
    )
    .map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));
}

export async function suggestWorkouts(userEmail: string) {
  const email = decodeURIComponent(userEmail).trim();
  const user = await User.findOne({ email }).lean();
  if (!user) {
    throw notFound('User not found');
  }

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();

  const activityFocus = recentActivity?.type === 'run' || recentActivity?.type === 'cycle'
    ? 'endurance'
    : recentActivity?.type;
  const focus = activityFocus || user.fitnessGoal;

  const matching = await Workout.find({ focus }).lean();
  const workouts = matching.length > 0
    ? matching
    : await Workout.find().lean();
  const first = workouts[0];

  if (!first) {
    return [];
  }

  const reason = recentActivity
    ? `Based on your recent ${recentActivity.type} activity and ${focus} goal`
    : `Based on your ${focus} fitness goal`;

  return [{
    ...first,
    reason,
  }];
}

export { User };
