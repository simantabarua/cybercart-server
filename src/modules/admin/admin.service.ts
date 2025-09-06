import { IUser } from "../user/user.interface";
import { Role } from "../user/user.interface";
import AppError from "../../errorHelper/AppError";
import { StatusCodes } from "http-status-codes";
import { QueryBuilder } from "../../utils/QueryBuilder";
import User from "../user/user.model";
import { JwtPayload } from "jsonwebtoken";

const getAllUsers = async (query: Record<string, string>) => {
  const builder = new QueryBuilder<IUser>(User.find(), query)
    .filter()
    .search(["name", "email"])
    .sort()
    .fields()
    .paginate();

  const data = await builder.build();
  const meta = await builder.getMeta();

  return { meta, data };
};

export const updateUserInfo = async (
  userId: string,
  payload: Partial<IUser>,
  decodedToken: JwtPayload
) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError("User not found", StatusCodes.NOT_FOUND);
  }

  if (user.isDeleted) {
    throw new AppError("User is deleted", StatusCodes.BAD_REQUEST);
  }

  const requesterId = decodedToken.id;
  const requesterRole = decodedToken.role;
  const isSelfUpdate = requesterId === userId;
  const isPrivileged =
    requesterRole === Role.ADMIN || requesterRole === Role.SUPER_ADMIN;

  if (payload.role) {
    if (!isPrivileged) {
      throw new AppError("Unauthorized to change roles", StatusCodes.FORBIDDEN);
    }

    if (isSelfUpdate) {
      throw new AppError(
        "You cannot change your own role",
        StatusCodes.FORBIDDEN
      );
    }

    if (requesterRole === Role.ADMIN && payload.role === Role.SUPER_ADMIN) {
      throw new AppError(
        "Admins cannot assign Super Admin role",
        StatusCodes.FORBIDDEN
      );
    }
  }

  const updatedUser = await User.findByIdAndUpdate(userId, payload, {
    new: true,
    runValidators: true,
  });

  if (!updatedUser) {
    throw new AppError(
      "Failed to update user",
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }

  const safeUser = updatedUser.toObject();
  delete safeUser.password;

  return safeUser;
};

const deleteUser = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", StatusCodes.NOT_FOUND);
  }

  await User.findByIdAndDelete(userId);
};
const getAllUsersStats = async () => {
  const totalUsers = await User.countDocuments({});
  const totalRiders = await User.countDocuments({ role: Role.RIDER });
  const totalDrivers = await User.countDocuments({ role: Role.DRIVER });
  const totalAdmins = await User.countDocuments({ role: Role.ADMIN });
  const activeUsers = await User.countDocuments({
    isDeleted: false,
    isSuspend: false,
  });

  return [
    { title: "Total Users", value: totalUsers },
    { title: "Total Riders", value: totalRiders },
    { title: "Total Drivers", value: totalDrivers },
    { title: "Total Admins", value: totalAdmins },
    { title: "Active Users", value: activeUsers },
  ];
};
const getAdminDashboardStats = async () => {
  const stats = await getAllUsersStats();
  return stats;
};

export const AdminService = {
  getAllUsers,
  updateUserInfo,
  deleteUser,
  getAdminDashboardStats,
};
