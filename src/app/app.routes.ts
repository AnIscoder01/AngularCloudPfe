import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';
import { HomeComponent } from './features/home/home.component';
import { MachinesComponent } from './features/vms/my-vms/machines.component';
import { NoclonedlistComponent } from './features/vms/clone-template/noclonedlist.component';
import { EditVmComponent } from './features/vms/edit-vm/edit-vm.component';
import { UsageComponent } from './features/usage/usage/usage.component';
import { ProfileComponent } from './features/profile/profile/profile.component';
import { PaymentSuccessComponent } from './features/payment/payment-success/payment-success.component';
import { DashboardComponent } from './features/admin/dashboard/dashboard.component';
import { ListvmComponent } from './features/admin/list-vms/listvm.component';
import { AdminUsersComponent } from './features/admin/users/admin-users.component';
import { AdminLogsComponent } from './features/admin/logs/admin-logs.component';
import { AdminTemplatesComponent } from './features/admin/templates/admin-templates.component';
import { FormateurDashboardComponent } from './features/formateur/formateur-dashboard.component';
import { formateurGuard } from './core/guards/formateur.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },

  // public routes
  { path: 'home',     component: HomeComponent },
  { path: 'login',    component: LoginComponent,    title: 'Login' },
  { path: 'register', component: RegisterComponent, title: 'Register' },

  // protected routes
  { path: 'machines',     component: MachinesComponent,     title: 'My VMs',    canActivate: [authGuard] },
  { path: 'noclonedlist', component: NoclonedlistComponent, title: 'Find VM',   canActivate: [authGuard] },
  { path: 'edit',         component: EditVmComponent,       title: 'Edit VM',   canActivate: [authGuard] },
  { path: 'usage',        component: UsageComponent,        title: 'My Usage',  canActivate: [authGuard] },
  { path: 'profile',      component: ProfileComponent,      title: 'Profile',   canActivate: [authGuard] },

  // admin only
  { path: 'listvm',      component: ListvmComponent,      title: 'All VMs',   canActivate: [adminGuard] },
  { path: 'dashboard',   component: DashboardComponent,   title: 'Dashboard', canActivate: [adminGuard] },
  { path: 'admin',       component: DashboardComponent,   title: 'Dashboard', canActivate: [adminGuard] },
  { path: 'admin/users', component: AdminUsersComponent,  title: 'Users',     canActivate: [adminGuard] },
  { path: 'admin/logs',      component: AdminLogsComponent,      title: 'Logs',      canActivate: [adminGuard] },
  { path: 'admin/templates', component: AdminTemplatesComponent, title: 'Templates', canActivate: [adminGuard] },

  { path: 'formateur', component: FormateurDashboardComponent, title: 'Formateur', canActivate: [formateurGuard] },

  { path: 'payment-success', component: PaymentSuccessComponent, canActivate: [authGuard] },
];
