import { Router } from "express";
import { AuthRoutes } from "../modules/auth/auth.route";
import { UserRoutes } from "../modules/user/user.route";
import { AdminRoute } from "../modules/admin/admin.route";
import { PaymentRoute } from "../modules/payment/payment.route";
import { OtpRoute } from "../modules/otp/otp.route";

export const router = Router();

const moduleRoutes = [
  { path: "/user", route: UserRoutes },
  { path: "/auth", route: AuthRoutes },
  { path: "/admin", route: AdminRoute },
  { path: "/payment", route: PaymentRoute },
  { path: "/otp", route: OtpRoute },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});
