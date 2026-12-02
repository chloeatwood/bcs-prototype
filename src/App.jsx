import { HashRouter, Route, Routes } from 'react-router-dom';
import { StoreProvider } from './store.jsx';
import Layout from './ui/Layout.jsx';
import { Fees, Home, NotFound, Search } from './pages/Home.jsx';
import { Forgot, Register, SignIn } from './pages/Auth.jsx';
import { RoomAddons, RoomDetails, RoomListing } from './pages/Rooms.jsx';
import { ClassCatalog, ClassDetails } from './pages/Classes.jsx';
import { RideRequest, ShuttleTimetable, TransportChoice } from './pages/Transport.jsx';
import { CareCatalog, CareRequest, CaregiverSelect } from './pages/Care.jsx';
import { VolunteerCaregiver, VolunteerDriver, VolunteerHub, VolunteerSubmitted, VolunteerTeach } from './pages/Volunteer.jsx';
import { DonateAmount, DonateEntry, DonateThanks, DonationHistory } from './pages/Donations.jsx';
import { PackageChoose, PackageDetails } from './pages/Packages.jsx';
import { Checkout, Confirmation, Receipt } from './pages/Checkout.jsx';
import { Account } from './pages/Account.jsx';
import { Admin, Staff } from './pages/Staff.jsx';

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="search" element={<Search />} />
            <Route path="fees" element={<Fees />} />
            <Route path="signin" element={<SignIn />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot" element={<Forgot />} />
            <Route path="account" element={<Account />} />

            <Route path="rooms" element={<RoomListing />} />
            <Route path="rooms/:id" element={<RoomDetails />} />
            <Route path="rooms/:id/addons" element={<RoomAddons />} />

            <Route path="classes" element={<ClassCatalog />} />
            <Route path="classes/:id" element={<ClassDetails />} />

            <Route path="transport" element={<TransportChoice />} />
            <Route path="transport/ride" element={<RideRequest />} />
            <Route path="transport/shuttle" element={<ShuttleTimetable />} />

            <Route path="care" element={<CareCatalog />} />
            <Route path="care/request" element={<CareRequest />} />
            <Route path="care/caregiver" element={<CaregiverSelect />} />

            <Route path="volunteer" element={<VolunteerHub />} />
            <Route path="volunteer/teach" element={<VolunteerTeach />} />
            <Route path="volunteer/drive" element={<VolunteerDriver />} />
            <Route path="volunteer/care" element={<VolunteerCaregiver />} />
            <Route path="volunteer/submitted/:ref" element={<VolunteerSubmitted />} />

            <Route path="donate" element={<DonateEntry />} />
            <Route path="donate/amount" element={<DonateAmount />} />
            <Route path="donate/thanks/:ref" element={<DonateThanks />} />
            <Route path="donate/history" element={<DonationHistory />} />

            <Route path="packages" element={<PackageChoose />} />
            <Route path="packages/:id" element={<PackageDetails />} />

            <Route path="checkout" element={<Checkout />} />
            <Route path="confirmation/:ref" element={<Confirmation />} />
            <Route path="receipt/:ref" element={<Receipt />} />

            <Route path="staff" element={<Staff />} />
            <Route path="admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </StoreProvider>
  );
}
